import { create } from "zustand";
import { apiEndPoints } from "../utils/apiEndpoints";
import { postSession, readBrowserSession, SessionRequestError, type BrowserSession } from "../utils/sessionApi";
import { useNotesStore } from "./notesStore";

const BROWSER_KEY = "noteland.auth.browser";
const ATTEMPT_KEY = "noteland.auth.refreshAttempt";
const LOGOUT_KEY = "noteland.auth.pendingLogout";
const LOGIN_EVENT_KEY = "noteland.auth.login";
const REFRESH_LEAD_MS = 30_000;

let activeSession: BrowserSession | null = null;
let version = 0;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let refreshing: { version: number; result: Promise<void> } | undefined;
let tabQueue: Promise<unknown> = Promise.resolve();
const memoryCoordination = new Map<string, string>();

type AuthStore = {
  userLoggedIn: boolean;
  authChecked: boolean;
  authUnavailable: boolean;
  logoutPending: boolean;
  openLoginComponent: boolean;
  openSignUpComponent: boolean;
  setOpenLoginComponent: (value: boolean) => void;
  setOpenSignUpComponent: (value: boolean) => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  userLoggedIn: false,
  authChecked: false,
  authUnavailable: false,
  logoutPending: false,
  openLoginComponent: false,
  openSignUpComponent: false,
  setOpenLoginComponent: (openLoginComponent) => set({ openLoginComponent }),
  setOpenSignUpComponent: (openSignUpComponent) => set({ openSignUpComponent }),
}));

/** Reads a noncredential coordination key, even in browsers that disable storage. */
function readCoordination(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return memoryCoordination.get(key) ?? null;
  }
}

/** Shares noncredential tab coordination data. Access tokens never enter browser storage. */
function writeCoordination(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    if (value === null) memoryCoordination.delete(key);
    else memoryCoordination.set(key, value);
  }
}

/** Serializes operations that change the refresh cookie across supporting browser tabs. */
async function withAuthLock<T>(action: () => Promise<T>): Promise<T> {
  if (navigator.locks !== undefined) return await navigator.locks.request("noteland.auth", action);
  const result = tabQueue.then(action);
  tabQueue = result.catch(() => undefined);
  return result;
}

/** Clears the current auth generation and pending user-interface actions. */
function clearSession(checked: boolean, logoutPending = false): void {
  version++;
  activeSession = null;
  clearTimeout(refreshTimer);
  useNotesStore.getState().resetNoteView();
  useAuthStore.setState({ userLoggedIn: false, authChecked: checked, authUnavailable: false, logoutPending });
}

/** Schedules refresh in the foreground and retries a temporary failure without changing the view. */
function scheduleRefresh(delay: number): void {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    if (document.visibilityState !== "hidden") void resumeAuth();
  }, Math.max(0, delay));
}

/** Installs a validated session and invalidates requests from another account or browser session. */
function installSession(session: BrowserSession): void {
  const prior = activeSession;
  if (prior !== null && (prior.userId !== session.userId ||
      ("sessionId" in prior && (!("sessionId" in session) || prior.sessionId !== session.sessionId)))) {
    clearSession(false);
  }
  activeSession = session;
  useAuthStore.setState({ userLoggedIn: true, authChecked: true, authUnavailable: false, logoutPending: false });
  if ("token" in session) {
    const refreshAt = session.accessUntil < session.sessionUntil - 1000
      ? session.accessUntil - REFRESH_LEAD_MS
      : session.accessUntil;
    scheduleRefresh(Math.max(100, refreshAt - Date.now()));
  }
}

/** Waits briefly for a competing request to finish setting the browser's shared cookie. */
async function requestRefresh(headers: HeadersInit, requestVersion: number): Promise<unknown> {
  for (const delay of [0, 150, 350, 750]) {
    if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay));
    if (requestVersion !== version) return null;
    try {
      return await postSession(apiEndPoints.SESSION_REFRESH, headers);
    } catch (error) {
      if (!(error instanceof SessionRequestError && error.code === "REFRESH_CONFLICT")) throw error;
    }
  }
  throw new SessionRequestError("The session is still refreshing. Please try again.", 409, "REFRESH_CONFLICT");
}

/** Shares one refresh promise in this tab and preserves the attempt ID after an interrupted response. */
function refreshAccess(): Promise<void> {
  if (refreshing?.version === version) return refreshing.result;
  const requestVersion = version;
  const result = withAuthLock(async () => {
    if (requestVersion !== version || readCoordination(LOGOUT_KEY) !== null) return;
    const browser = readCoordination(BROWSER_KEY) ?? crypto.randomUUID();
    const attempt = readCoordination(ATTEMPT_KEY) ?? crypto.randomUUID();
    writeCoordination(BROWSER_KEY, browser);
    writeCoordination(ATTEMPT_KEY, attempt);
    const headers: Record<string, string> = { "X-Noteland-Browser": browser, "X-Noteland-Refresh-Attempt": attempt };
    if (activeSession !== null && "token" in activeSession) headers["X-Noteland-Modern"] = "1";

    try {
      const data = await requestRefresh(headers, requestVersion);
      if (requestVersion !== version || readCoordination(LOGOUT_KEY) !== null) return;
      const session = readBrowserSession(data);
      if (readCoordination(ATTEMPT_KEY) === attempt) writeCoordination(ATTEMPT_KEY, null);
      installSession(session);
    } catch (error) {
      if (requestVersion !== version || readCoordination(LOGOUT_KEY) !== null) return;
      if (error instanceof SessionRequestError && error.status === 401 && error.code === "SESSION_ENDED") {
        if (readCoordination(ATTEMPT_KEY) === attempt) writeCoordination(ATTEMPT_KEY, null);
        clearSession(true);
        return;
      }
      throw error;
    }
  });
  refreshing = { version: requestVersion, result };
  const finish = () => {
    if (refreshing?.result === result) refreshing = undefined;
  };
  void result.then(finish, finish);
  return result;
}

/** Restores a session or leaves the initial view available to retry after an outage. */
export async function initializeAuth(): Promise<void> {
  if (readCoordination(LOGOUT_KEY) !== null) {
    clearSession(true, true);
    return;
  }
  const requestVersion = version;
  try {
    await refreshAccess();
  } catch {
    if (requestVersion !== version) return;
    if (activeSession === null) useAuthStore.setState({ authUnavailable: true });
    scheduleRefresh(5000);
  }
}

/** Signs in through the versioned contract and tells the other tabs to restore its new session. */
export async function signIn(credentials: { email: string; password: string }): Promise<void> {
  const requestVersion = ++version;
  await withAuthLock(async () => {
    if (requestVersion !== version) throw new Error("Your sign-in changed. Please try again.");
    const session = readBrowserSession(await postSession(apiEndPoints.SESSION_LOGIN, undefined, credentials));
    if (requestVersion !== version) throw new Error("Your sign-in changed. Please try again.");
    writeCoordination(LOGOUT_KEY, null);
    writeCoordination(ATTEMPT_KEY, null);
    installSession(session);
    writeCoordination(LOGIN_EVENT_KEY, crypto.randomUUID());
  });
}

/** Signs out locally while a failed server-side revocation remains available to retry. */
export async function signOut(): Promise<void> {
  const pending = readCoordination(LOGOUT_KEY) ?? crypto.randomUUID();
  writeCoordination(LOGOUT_KEY, pending);
  clearSession(true, true);
  await withAuthLock(async () => {
    if (readCoordination(LOGOUT_KEY) !== pending) return;
    await postSession(apiEndPoints.SESSION_LOGOUT);
    if (readCoordination(LOGOUT_KEY) !== pending) return;
    writeCoordination(ATTEMPT_KEY, null);
    writeCoordination(LOGOUT_KEY, null);
    useAuthStore.setState({ logoutPending: false });
  });
}

/** Refreshes after returning to the foreground, or retries sign-out upon reconnection. */
export async function resumeAuth(): Promise<void> {
  if (readCoordination(LOGOUT_KEY) !== null) {
    await signOut().catch(() => undefined);
    return;
  }
  const state = useAuthStore.getState();
  const session = activeSession;
  const now = Date.now();
  if (session !== null && "token" in session && session.sessionUntil <= now) {
    clearSession(true);
    return;
  }
  if (state.authChecked === false || (session !== null && "token" in session &&
    session.accessUntil - now <= REFRESH_LEAD_MS)) {
    await initializeAuth();
  }
}

/** Connects same-browser tab changes and recovery events to the auth state. */
export function observeAuth(): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === LOGOUT_KEY) {
      if (event.newValue !== null) clearSession(true, true);
      else useAuthStore.setState({ logoutPending: false });
    }
    if (event.key === LOGIN_EVENT_KEY && event.newValue !== null) {
      clearSession(false);
      void initializeAuth();
    }
  };
  const onResume = () => {
    if (document.visibilityState !== "hidden") void resumeAuth();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("online", onResume);
  document.addEventListener("visibilitychange", onResume);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("online", onResume);
    document.removeEventListener("visibilitychange", onResume);
  };
}

/** Gets the current access token, refreshing if it is missing or about to expire. */
export async function getRequestSession(expiredToken?: string) {
  const requestVersion = version;
  const current = activeSession;
  if (current === null && useAuthStore.getState().authChecked) throw new Error("Please sign in again.");
  if (current === null || ("token" in current && (current.token === expiredToken ||
      current.accessUntil <= Date.now()))) {
    await refreshAccess();
  }
  if (requestVersion !== version || activeSession === null) throw new Error("Please sign in again.");
  return { version, token: "token" in activeSession ? activeSession.token : undefined };
}

/** Handles a terminal API response for the still-current session only. */
export function endRequestSession(requestVersion: number): void {
  if (requestVersion === version) clearSession(true);
}

/** Checks whether a pending request still belongs to the current authentication state. */
export function isCurrentAuthVersion(requestVersion: number): boolean {
  return requestVersion === version;
}
