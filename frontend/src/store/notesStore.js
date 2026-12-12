import { create } from "zustand";

export const useNotesStore = create((set) => ({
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
