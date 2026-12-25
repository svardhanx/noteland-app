export type NoteFields = {
  title: string;
  content: string;
};

export type Note = NoteFields & {
  id: number;
  pinned: boolean;
};

export type Task = {
  id: number;
  noteId: number;
  taskName: string;
  completed: boolean | null;
};

export type NoteDetails = Note & { tasks: Task[] };

export type ProfileFields = { name: string; email: string };

export type Profile = ProfileFields & { id: number };

export type LoginUser = Profile & {
  createdAt: string | null;
  updatedAt: string | null;
  isLoggedIn: boolean;
};
