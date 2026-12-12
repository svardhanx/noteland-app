import { create } from "zustand";
import { apiEndPoints } from "../utils/apiEndpoints";

export const useAuthStore = create((set) => ({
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

      const result = await res.json();
      if (result?.success !== true) throw new Error("Invalid session response.");

      const session = result.data;
      if (session === null) {
        set({ user: null, userLoggedIn: false });
        return;
      }

      if (typeof session !== "object" || Number.isSafeInteger(session.id) === false) {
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
