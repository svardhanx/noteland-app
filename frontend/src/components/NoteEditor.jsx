import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import Button from "../ui/button";
import FieldError from "./Common/FieldError";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "../hooks/use-mutation";

const fieldClassName =
  "w-full rounded-lg bg-white px-3 py-2.5 leading-relaxed text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/**
 * Edits the note's title and content, then notifies the note view after saving.
 * @param {{note: {id: number, title: string, content: string}, onSaved: Function, onCancel: Function}} props - Note and editor callbacks.
 * @returns {import("react").JSX.Element} The edit form.
 */
export default function NoteEditor({ note, onSaved, onCancel }) {
  const [viewportHeight, setViewportHeight] = useState(null);
  const { mutate, isLoading, error } = useMutation();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { title: note.title, content: note.content } });

  useEffect(() => {
    const viewport = window.visualViewport;
    if (viewport === null || viewport === undefined) return;

    /**
     * Keeps the mobile form within the visible area when the keyboard opens.
     * @returns {void}
     */
    function updateViewportHeight() {
      setViewportHeight(viewport.height);
    }

    updateViewportHeight();
    viewport.addEventListener("resize", updateViewportHeight);
    return () => viewport.removeEventListener("resize", updateViewportHeight);
  }, []);

  /**
   * Saves both fields and leaves the draft open if the request fails.
   * @param {{title: string, content: string}} fields - The edit form values.
   * @returns {Promise<void>}
   */
  async function saveNote(fields) {
    if (isLoading === true) return;

    try {
      const result = await mutate(
        `${apiEndPoints.UPDATE_NOTE}${note.id}`,
        fields,
        "PUT",
      );
      toast.success(result?.message);
      onSaved();
    } catch (error) {
      console.error("Error updating the note", error);
    }
  }

  return (
    <form
      aria-labelledby="note-editor-heading"
      noValidate
      onSubmit={handleSubmit(saveNote)}
      style={
        viewportHeight === null
          ? undefined
          : { "--note-editor-viewport": `${viewportHeight}px` }
      }
      className="flex h-[calc(var(--note-editor-viewport,100dvh)-3.5rem)] min-h-0 flex-col text-white md:h-auto"
    >
      <div className="min-h-0 space-y-5 overflow-y-auto px-4 pt-6 pb-4 sm:px-6 md:overflow-visible md:pt-10">
        <h2 id="note-editor-heading" className="text-2xl font-bold md:text-3xl">
          Edit note
        </h2>
        <Controller
          control={control}
          name="title"
          rules={{ required: "Enter a title." }}
          render={({ field }) => (
            <div className="space-y-2">
              <label htmlFor="edit-note-title" className="block font-semibold">
                Title
              </label>
              <input
                {...field}
                type="text"
                id="edit-note-title"
                autoFocus
                required
                readOnly={isLoading}
                aria-invalid={errors.title !== undefined}
                aria-describedby={
                  errors.title !== undefined ? "edit-note-title-error" : undefined
                }
                className={fieldClassName}
              />
              {errors.title !== undefined && (
                <div
                  id="edit-note-title-error"
                  className="w-fit rounded bg-white px-2 py-1"
                >
                  <FieldError message={errors.title.message} />
                </div>
              )}
            </div>
          )}
        />
        <Controller
          control={control}
          name="content"
          rules={{ required: "Enter the note content." }}
          render={({ field }) => (
            <div className="space-y-2">
              <label htmlFor="edit-note-content" className="block font-semibold">
                Content
              </label>
              <textarea
                {...field}
                id="edit-note-content"
                required
                readOnly={isLoading}
                aria-invalid={errors.content !== undefined}
                aria-describedby={
                  errors.content !== undefined
                    ? "edit-note-content-error"
                    : undefined
                }
                className={`${fieldClassName} min-h-40 resize-y`}
                rows={12}
              />
              {errors.content !== undefined && (
                <div
                  id="edit-note-content-error"
                  className="w-fit rounded bg-white px-2 py-1"
                >
                  <FieldError message={errors.content.message} />
                </div>
              )}
            </div>
          )}
        />
      </div>
      <div className="shrink-0 space-y-3 border-t border-white/20 px-4 py-3 sm:px-6 md:py-4">
        {error !== null && (
          <p
            role="alert"
            className="rounded-md bg-white px-3 py-2 font-medium text-red-800"
          >
            {error}
          </p>
        )}
        <div className="flex gap-3 md:justify-end">
          <Button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            variant="error"
            className="min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:min-w-28 md:flex-none"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isLoading}
            className="min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:min-w-28 md:flex-none"
          >
            Update
          </Button>
        </div>
      </div>
    </form>
  );
}

NoteEditor.propTypes = {
  note: PropTypes.object.isRequired,
  onSaved: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};
