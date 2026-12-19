import { create } from "zustand";
import type { LoginUser } from "../types";
import { apiEndPoints } from "../utils/apiEndpoints";
import { isRecord } from "../utils/response";

type AuthUser = { id: number } | LoginUser | null | undefined;

type AuthStore = {
  user: AuthUser;
  userLoggedIn: boolean;
  authChecked: boolean;
  authenticating: boolean;
  openLoginComponent: boolean;
  openSignUpComponent: boolean;
  setAuthenticating: (value: boolean) => void;
  setOpenLoginComponent: (value: boolean) => void;
  setOpenSignUpComponent: (value: boolean) => void;
  setUser: (value: AuthUser) => void;
  setUserLoggedIn: (value: boolean) => void;
  initializeAuth: () => Promise<void>;
  logout: () => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  userLoggedIn: false,
  authChecked: false,
  authenticating: false,
  openLoginComponent: false,
  openSignUpComponent: false,

  setAuthenticating: (val) => set({ authenticating: val }),
  setOpenLoginComponent: (val) => set({ openLoginComponent: val }),
  setOpenSignUpComponent: (val) => set({ openSignUpComponent: val }),
  setUser: (val) => set({ user: val }),
  setUserLoggedIn: (val) => set({ userLoggedIn: val }),

  initializeAuth: async () => {
    try {
      const res = await fetch(apiEndPoints.SESSION, { credentials: "include" });

      if (res.ok === false) {
        throw new Error(`Session request failed (${res.status}).`);
      }

      const result: unknown = await res.json();
      if (!isRecord(result) || result.success !== true) {
        throw new Error("Invalid session response.");
      }

      const session = result.data;
      if (session === null) {
        set({ user: null, userLoggedIn: false });
        return;
      }

      if (
        !isRecord(session) ||
        typeof session.id !== "number" ||
        Number.isSafeInteger(session.id) === false
      ) {
        throw new Error("Invalid session account.");
      }

      set({ user: { id: session.id }, userLoggedIn: true });
    } catch (err) {
      console.error("Error initializing authentication", err);
      set({ user: null, userLoggedIn: false });
    } finally {
      set({ authChecked: true });
    }
  },

  logout: () => set({ user: null, userLoggedIn: false }),
}));
