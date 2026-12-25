import { endRequestSession, getRequestSession, initializeAuth, isCurrentAuthVersion } from "../store/authStore";
import { isRecord } from "./response";

/** Lets an individual request stop waiting without aborting the shared refresh. */
function waitForRequest<T>(task: Promise<T>, signal: AbortSignal | null | undefined): Promise<T> {
  if (signal === undefined || signal === null) return task;
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
    void task.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}

/** Reads an authentication failure code without consuming the caller's response body. */
async function authFailure(response: Response): Promise<unknown> {
  if (response.status !== 401) return undefined;
  const body: unknown = await response.clone().json().catch(() => null);
  return isRecord(body) ? body.code : undefined;
}

/** Sends protected first-party requests and retries only an access-expired rejection before dispatch. */
export async function authenticatedFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const address = new URL(url, location.origin);
  if (address.origin !== location.origin || address.pathname.startsWith("/api/") === false) {
    throw new Error("Protected requests must use the Noteland API.");
  }
  init.signal?.throwIfAborted();
  const initial = await waitForRequest(getRequestSession(), init.signal);
  const send = (session: typeof initial) => {
    init.signal?.throwIfAborted();
    if (isCurrentAuthVersion(session.version) === false) throw new Error("Your sign-in changed. Please try again.");
    const headers = new Headers(init.headers);
    if (session.token !== undefined) headers.set("Authorization", `Bearer ${session.token}`);
    return fetch(address, { ...init, headers, credentials: session.token === undefined ? "same-origin" : "omit" });
  };

  let response = await send(initial);
  let code = await authFailure(response);
  if (code === "ACCESS_EXPIRED" && initial.token !== undefined && isCurrentAuthVersion(initial.version)) {
    const refreshed = await waitForRequest(getRequestSession(initial.token), init.signal);
    if (refreshed.version !== initial.version || refreshed.token === undefined) {
      throw new Error("Your sign-in changed. Please try again.");
    }
    response = await send(refreshed);
    code = await authFailure(response);
  }
  if (code === "SESSION_ENDED") endRequestSession(initial.version);
  if (initial.token === undefined && response.status === 401 && isCurrentAuthVersion(initial.version)) {
    void initializeAuth();
  }
  if (code !== "SESSION_ENDED" && isCurrentAuthVersion(initial.version) === false) {
    throw new Error("Your sign-in changed. Please try again.");
  }
  return response;
}
