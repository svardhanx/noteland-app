import { Navigate, Route, Routes } from "react-router";
import NewNote from "./NewNote";
import NoteView from "./NoteView";
import AllNotes from "./AllNotes";
import { useAuthStore } from "../store/authStore";

const MainSection = () => {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);

  return (
    <main
      className="flex bg-secondary flex-auto min-h-0 mt-14"
      data-component="main-section"
    >
      <NewNote />
      <Routes>
        <Route path="/" element={<AllNotes />} />
        <Route
          path="/note/:id"
          element={userLoggedIn ? <NoteView /> : <AllNotes />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  );
};

export default MainSection;
