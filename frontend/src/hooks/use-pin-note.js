import { toast } from "react-toastify";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "./use-mutation";

/**
 * Shares the pin mutation and refresh behavior between cards and the note view.
 * @param {Function} onSaved - Refreshes the notes after a successful change.
 * @returns {{setPinned: (id: number, pinned: boolean) => Promise<void>, isPinning: boolean}}
 */
export function usePinNote(onSaved) {
  const { mutate, isLoading: isPinning } = useMutation();

  /**
   * Sets the requested pin state and reports the result.
   * @param {number} id - The note ID.
   * @param {boolean} pinned - The requested pin state.
   * @returns {Promise<void>}
   */
  async function setPinned(id, pinned) {
    if (isPinning === true) return;

    try {
      const result = await mutate(
        `${apiEndPoints.PIN_NOTE}${id}/pin`,
        { pinned },
        "PATCH",
      );
      if (
        result?.success !== true ||
        result.data?.id !== id ||
        result.data.pinned !== pinned
      ) {
        throw new Error("Invalid pin response.");
      }
      onSaved();
      toast.success(pinned === true ? "Note pinned." : "Note unpinned.");
    } catch (error) {
      console.error("Error updating note pin", error);
      toast.error(
        pinned === true ? "Could not pin the note." : "Could not unpin the note.",
      );
    }
  }

  return { setPinned, isPinning };
}
