"use client";

import { ForestLoader } from "@/components/shared/ForestLoader";
import { scorebookStyles } from "@/components/shared/scorebookTheme";
import { MAX_GUEST_NAME_LENGTH } from "@/helpers/participantDisplay";
import { useUpdateUsername } from "@/hooks/queries";
import { Button, IconButton, TextField } from "@radix-ui/themes";
import { Pencil } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export const AccountSection = () => {
  const { data: session, update } = useSession();
  const router = useRouter();
  const { mutateAsync, isPending } = useUpdateUsername();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const currentName = session?.user?.name ?? "";

  const startEditing = () => {
    setName(currentName);
    setError(null);
    setIsEditing(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed || isPending) return;
    if (trimmed === currentName) {
      setIsEditing(false);
      return;
    }
    setError(null);
    try {
      await mutateAsync({ name: trimmed });
      try {
        await update();
        router.refresh();
      } catch {
        window.location.reload();
      }
      setIsEditing(false);
    } catch {
      setError("Your name could not be saved. Please try again.");
    }
  };

  if (isEditing) {
    return (
      <form
        className="px-5 pb-4"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <TextField.Root
          value={name}
          disabled={isPending}
          autoFocus
          maxLength={MAX_GUEST_NAME_LENGTH}
          aria-label="Name"
          autoComplete="nickname"
          placeholder="Your name"
          className={scorebookStyles.field}
          onChange={(event) => setName(event.target.value)}
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <div className="mt-2 flex gap-2">
          <Button
            type="button"
            variant="surface"
            disabled={isPending}
            className={`${scorebookStyles.secondaryButton} flex-1!`}
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={!name.trim() || isPending}
            className={`${scorebookStyles.primaryButton} flex-1!`}
          >
            {isPending ? (
              <ForestLoader label="Saving name" size="sm" tone="light" />
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 pr-4 pb-4 pl-5">
      <span className="truncate text-lg font-semibold">
        {currentName || "Unnamed archer"}
      </span>
      <IconButton
        variant="ghost"
        aria-label="Edit name"
        className="h-11! w-11! shrink-0! text-muted-foreground! hover:bg-background! hover:text-foreground!"
        onClick={startEditing}
      >
        <Pencil aria-hidden="true" className="h-4.5 w-4.5" />
      </IconButton>
    </div>
  );
};
