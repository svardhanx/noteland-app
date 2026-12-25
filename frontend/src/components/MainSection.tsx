import { Navigate, Route, Routes } from "react-router";
import NoteView from "./NoteView";
import AllNotes from "./AllNotes";
import Profile from "./Profile";
import { initializeAuth, useAuthStore } from "../store/authStore";
import Button from "../ui/button";

const MainSection = () => {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);
  const authChecked = useAuthStore((s) => s.authChecked);
  const authUnavailable = useAuthStore((s) => s.authUnavailable);

  return (
    <main
      className="flex bg-secondary flex-auto min-h-0 mt-14"
      data-component="main-section"
    >
      {authChecked === false && authUnavailable ? (
        <div className="m-auto flex flex-col items-center gap-3 p-4 text-center" role="status">
          <p>Could not restore your session. Check your connection and try again.</p>
          <Button onClick={() => void initializeAuth()}>Retry</Button>
        </div>
      ) : authChecked === false ? (
        <AllNotes />
      ) : (
        <Routes>
          <Route path="/" element={<AllNotes />} />
          <Route
            path="/profile"
            element={userLoggedIn ? <Profile /> : <Navigate to="/" replace />}
          />
          <Route
            path="/note/:id"
            element={userLoggedIn ? <NoteView /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </main>
  );
};

export default MainSection;
