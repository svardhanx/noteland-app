import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import Button from "../ui/button";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "../hooks/use-mutation";
import FieldError from "./Common/FieldError";
import type { Profile as ProfileData, ProfileFields } from "../types";
import { getMessage, isRecord } from "../utils/response";
import { authenticatedFetch } from "../utils/authenticatedFetch";

type ProfileResult = { profile: ProfileData; error?: never } | { profile?: never; error: string };

const profileFields: { name: keyof ProfileFields; label: string; type: string }[] = [
  { name: "name", label: "Name", type: "text" },
  { name: "email", label: "Email", type: "email" },
];

/**
 * Checks the account fields consumed by the profile page.
 * @param {unknown} profile - Profile data from the server.
 * @returns {boolean} Whether the data contains the required fields.
 */
function isValidProfile(profile: unknown): profile is ProfileData {
  return (
    isRecord(profile) &&
    typeof profile.id === "number" &&
    Number.isSafeInteger(profile.id) &&
    typeof profile.name === "string" &&
    typeof profile.email === "string"
  );
}

export default function Profile() {
  const [result, setResult] = useState<ProfileResult | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const { mutate, isLoading: isSaving } = useMutation();
  const { control, handleSubmit, reset } = useForm<ProfileFields>({
    defaultValues: { name: "", email: "" },
  });

  useEffect(() => {
    const controller = new AbortController();

    /**
     * Loads the current profile and discards results after leaving the page.
     * @returns {Promise<void>}
     */
    async function loadProfile(): Promise<void> {
      try {
        const response = await authenticatedFetch(apiEndPoints.ME, {
          signal: controller.signal,
        });
        if (response.ok === false) throw new Error("Profile request failed.");

        const details: unknown = await response.json();
        if (!isRecord(details) || details.success !== true || !isValidProfile(details.data)) {
          throw new Error("Invalid profile details.");
        }

        if (controller.signal.aborted === false) {
          setResult({ profile: details.data });
        }
      } catch (error) {
        if (controller.signal.aborted === false) {
          console.error("Error loading profile", error);
          setResult({ error: "Could not load your profile." });
        }
      }
    }

    loadProfile();
    return () => controller.abort();
  }, []);

  const profile = result?.profile;

  /**
   * Saves both profile fields, then displays the values returned by the server.
   * @param {{name: string, email: string}} details - Edited form values.
   * @returns {Promise<void>}
   */
  async function saveProfile(details: ProfileFields): Promise<void> {
    try {
      const saved = await mutate(apiEndPoints.ME, details, "PATCH");
      if (!isRecord(saved) || saved.success !== true || !isValidProfile(saved.data)) {
        throw new Error("Invalid profile details.");
      }
      setResult({ profile: saved.data });
      setIsEditing(false);
      toast.success("Profile updated.");
    } catch (error) {
      toast.error(getMessage(error));
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 sm:px-6 md:py-10">
      <section
        className="rounded-md bg-white p-5 text-heading sm:p-6"
        aria-labelledby="profile-heading"
      >
        <h2 id="profile-heading" className="mb-5 text-2xl font-bold">
          Profile
        </h2>
        {profile === undefined ? (
          <p role="status">{result?.error ?? "Loading profile…"}</p>
        ) : isEditing ? (
          <form onSubmit={handleSubmit(saveProfile)} className="flex flex-col gap-4">
            {profileFields.map(({ name, label, type }) => (
              <Controller
                key={name}
                name={name}
                control={control}
                rules={{
                  validate: (value) => value.trim() !== "" || `${label} is required.`,
                }}
                render={({ field, fieldState }) => (
                  <div>
                    <label htmlFor={`profile-${name}`} className="mb-1 block font-semibold">
                      {label}
                    </label>
                    <input
                      {...field}
                      id={`profile-${name}`}
                      type={type}
                      autoComplete={name}
                      disabled={isSaving}
                      aria-invalid={fieldState.invalid}
                      className="min-h-11 w-full rounded-md border border-sub-heading px-3 py-2 text-base"
                    />
                    {fieldState.error !== undefined && (
                      <FieldError message={fieldState.error.message} />
                    )}
                  </div>
                )}
              />
            ))}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setIsEditing(false)}
                className="min-h-11 rounded-md px-4 py-2 font-semibold hover:bg-black/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <Button type="submit" variant="info" isLoading={isSaving} className="min-h-11">
                Save changes
              </Button>
            </div>
          </form>
        ) : (
          <>
            <dl className="mb-5 space-y-3">
              {profileFields.map(({ name, label }) => (
                <div key={name}>
                  <dt className="font-semibold">{label}</dt>
                  <dd className="wrap-anywhere">{profile[name]}</dd>
                </div>
              ))}
            </dl>
            <Button
              variant="info"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => {
                reset({ name: profile.name, email: profile.email });
                setIsEditing(true);
              }}
            >
              Edit profile
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
