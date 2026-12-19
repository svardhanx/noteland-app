import { Navigate, Route, Routes } from "react-router";
import NoteView from "./NoteView";
import AllNotes from "./AllNotes";
import Profile from "./Profile";
import { useAuthStore } from "../store/authStore";

const MainSection = () => {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);
  const authChecked = useAuthStore((s) => s.authChecked);

  return (
    <main
      className="flex bg-secondary flex-auto min-h-0 mt-14"
      data-component="main-section"
    >
      {authChecked === false ? (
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
            element={userLoggedIn ? <NoteView /> : <AllNotes />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </main>
  );
};

export default MainSection;
