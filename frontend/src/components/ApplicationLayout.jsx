import { useEffect } from "react";
import { useMatch } from "react-router";
import Header from "./Header";
import LoginComponent from "./Auth/LoginComponent";
import SignUpComponent from "./Auth/SignUpComponent";
import NewNoteIcon from "./NewNoteIcon";
import WarningToastComponent from "../toasts/WarningToastComponent";
import MainSection from "./MainSection";
import { useAuthStore } from "../store/authStore";
import { useNotesStore } from "../store/notesStore";

export default function ApplicationLayout() {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);
  const authChecked = useAuthStore((s) => s.authChecked);

  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  const newNote = useNotesStore((s) => s.newNote);
  const isHome = Boolean(useMatch("/"));
  const fetchNotes = useNotesStore((s) => s.fetchNotes);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (!userLoggedIn || !isHome) return;
    fetchNotes();
  }, [fetchNotes, isHome, userLoggedIn]);

  if (!authChecked) return null;

  return (
    <>
      <div className="flex flex-col min-h-dvh relative overflow-hidden">
        <Header />
        <MainSection />
        <LoginComponent />
        <SignUpComponent />
      </div>
      <WarningToastComponent />
      {userLoggedIn && isHome && !newNote && <NewNoteIcon />}
    </>
  );
}
