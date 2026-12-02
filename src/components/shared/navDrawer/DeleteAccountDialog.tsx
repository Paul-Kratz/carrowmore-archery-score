"use client";

import { ForestLoader } from "@/components/shared/ForestLoader";
import {
  scorebookStyles,
  scorebookTheme,
} from "@/components/shared/scorebookTheme";
import { AlertDialog, Button, TextField } from "@radix-ui/themes";
import { useState } from "react";

type DeleteAccountDialogProps = {
  userName: string | null;
  isDeleting?: boolean;
  open: boolean;
  error?: string | null;
  onConfirm: () => Promise<void> | void;
  onOpenChange: (open: boolean) => void;
};

export function DeleteAccountDialog({
  userName,
  isDeleting = false,
  open,
  error,
  onConfirm,
  onOpenChange,
}: DeleteAccountDialogProps) {
  const [confirmText, setConfirmText] = useState("");
  const requiredText = userName?.trim() || "DELETE";
  const isConfirmed = userName?.trim()
    ? confirmText.trim().toLowerCase() === requiredText.toLowerCase()
    : confirmText.trim() === requiredText;

  if (!open) return null;

  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Content
        style={scorebookTheme}
        className={scorebookStyles.dialog}
        maxWidth="420px"
      >
        <div className={scorebookStyles.dialogHeader}>
          <AlertDialog.Title className={scorebookStyles.dialogTitle}>
            Delete your account?
          </AlertDialog.Title>
        </div>
        <AlertDialog.Description className={scorebookStyles.description}>
          This permanently deletes your account and your solo shoots. In shoots
          with other archers, your scores stay on the scorecard under your name
          as a guest entry. This cannot be undone.
        </AlertDialog.Description>
        <label className="mt-5 block">
          <span className="mb-2 block text-sm font-semibold">
            Type <span className="font-bold">{requiredText}</span> to confirm
          </span>
          <TextField.Root
            value={confirmText}
            disabled={isDeleting}
            autoComplete="off"
            placeholder={requiredText}
            className={scorebookStyles.field}
            onChange={(event) => setConfirmText(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-800">
            {error}
          </p>
        )}
        <div className="mt-6 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
          <AlertDialog.Cancel>
            <Button
              disabled={isDeleting}
              variant="surface"
              className={scorebookStyles.secondaryButton}
            >
              Cancel
            </Button>
          </AlertDialog.Cancel>
          <Button
            disabled={!isConfirmed || isDeleting}
            onClick={onConfirm}
            color="red"
            className={scorebookStyles.dangerButton}
          >
            {isDeleting ? (
              <ForestLoader label="Deleting account" size="sm" tone="light" />
            ) : (
              "Delete account"
            )}
          </Button>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
