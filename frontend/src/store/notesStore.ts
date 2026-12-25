import { create } from "zustand";
import type { NOTE_VIEW_KINDS } from "../utils/constants";

type NoteViewKind = "" | (typeof NOTE_VIEW_KINDS)[keyof typeof NOTE_VIEW_KINDS];

type ActionItem = {
  title?: string;
  leftButtonName?: string;
  rightButtonName?: string;
  fn?: (() => void | Promise<void>) | null;
  isPending?: boolean;
};

type NotesStore = {
  noteViewKind: NoteViewKind;
  openTaskDialog: boolean;
  openActionItemPopup: boolean;
  actionItemHelperData: ActionItem | null;
  setNoteViewKind: (value: NoteViewKind) => void;
  setOpenTaskDialog: (value: boolean) => void;
  setOpenActionItemPopup: (value: boolean) => void;
  setActionItemHelperData: (value: ActionItem | null) => void;
  resetNoteView: () => void;
};

export const useNotesStore = create<NotesStore>((set) => ({
  noteViewKind: "",
  openTaskDialog: false,
  openActionItemPopup: false,
  actionItemHelperData: null,

  setNoteViewKind: (val) => set({ noteViewKind: val }),
  setOpenTaskDialog: (val) => set({ openTaskDialog: val }),
  setOpenActionItemPopup: (val) => set({ openActionItemPopup: val }),
  setActionItemHelperData: (val) => set({ actionItemHelperData: val }),

  resetNoteView: () =>
    set({
      noteViewKind: "",
      openTaskDialog: false,
      openActionItemPopup: false,
      actionItemHelperData: null,
    }),
}));
