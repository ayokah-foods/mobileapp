"use client";

import { useState } from "react";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import {
  deleteUser,
  messageUser,
  setUserActive,
} from "@/services/adminPeople";

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : fallback;
}

export function AccountToggle({
  userId,
  isActive,
  emailVerified,
  onChanged,
}: {
  userId: number;
  isActive: boolean;
  emailVerified: boolean;
  onChanged: () => void;
}) {
  const status = useMutation({
    mutationFn: () => setUserActive(userId, !isActive),
    onSuccess: (result) => {
      toast.success(
        result.email_verified_now
          ? "Account activated and email marked as verified."
          : result.is_active
            ? "Account activated."
            : "Account deactivated.",
      );
      onChanged();
    },
    onError: (error) => toast.error(errorText(error, "Could not change the status.")),
  });
  return (
    <div className="flex items-center gap-3">
      <p className="hidden max-w-60 text-right text-xs text-muted sm:block">
        {isActive
          ? "Deactivating stops this person from signing in."
          : emailVerified
            ? "Activating lets this person sign in again."
            : "Activating also marks their email as verified."}
      </p>
      <Button
        variant={isActive ? "outline" : "primary"}
        loading={status.isPending}
        onClick={() => status.mutate()}
      >
        {isActive ? "Deactivate" : "Activate"}
      </Button>
    </div>
  );
}

interface Props {
  userId: number;
  isActive: boolean;
  emailVerified: boolean;
  hasPhone: boolean;
  canDelete: boolean;
  showAccount?: boolean;
  onChanged: () => void;
  onDeleted: () => void;
}

export function UserActionsPanel({
  userId,
  isActive,
  emailVerified,
  hasPhone,
  canDelete,
  showAccount = true,
  onChanged,
  onDeleted,
}: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const status = useMutation({
    mutationFn: () => setUserActive(userId, !isActive),
    onSuccess: (result) => {
      toast.success(
        result.email_verified_now
          ? "Account activated and email marked as verified."
          : result.is_active
            ? "Account activated."
            : "Account deactivated.",
      );
      onChanged();
    },
    onError: (error) => toast.error(errorText(error, "Could not change the status.")),
  });

  const remove = useMutation({
    mutationFn: () => deleteUser(userId),
    onSuccess: () => {
      toast.success("Account deleted.");
      onDeleted();
    },
    onError: (error) => {
      setConfirmDelete(false);
      toast.error(errorText(error, "Could not delete the account."));
    },
  });

  const send = useMutation({
    mutationFn: () =>
      messageUser(userId, {
        channel,
        subject: channel === "email" ? subject.trim() : undefined,
        body: body.trim(),
      }),
    onSuccess: () => {
      toast.success(channel === "email" ? "Email sent." : "SMS sent.");
      setBody("");
      setSubject("");
    },
    onError: (error) => toast.error(errorText(error, "The message could not be sent.")),
  });

  const canSend =
    body.trim().length > 0 &&
    (channel === "sms" ? hasPhone : subject.trim().length > 0);

  return (
    <div className="space-y-5">
      {showAccount ? (
      <section className="rounded-2xl border border-border bg-background p-5">
        <h3 className="font-heading text-lg font-bold">Account</h3>
        <p className="mt-2 text-sm text-muted">
          {isActive
            ? "Deactivating stops this person from signing in."
            : emailVerified
              ? "Activating lets this person sign in again."
              : "Activating also marks their email as verified."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            variant={isActive ? "outline" : "primary"}
            loading={status.isPending}
            onClick={() => status.mutate()}
          >
            {isActive ? "Deactivate" : "Activate"}
          </Button>
          {canDelete ? (
            confirmDelete ? (
              <>
                <Button
                  variant="outline"
                  loading={remove.isPending}
                  onClick={() => remove.mutate()}
                  className="!border-stock-low !text-stock-low"
                >
                  Yes, delete permanently
                </Button>
                <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Keep account
                </Button>
              </>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
                Delete…
              </Button>
            )
          ) : null}
        </div>
        {confirmDelete ? (
          <p className="mt-3 text-sm text-stock-low">
            Their personal details are erased and they can no longer sign in.
            Order records are kept for bookkeeping. This can’t be undone.
          </p>
        ) : null}
      </section>
      ) : null}

      <section className="rounded-2xl border border-border bg-background p-5">
        <h3 className="font-heading text-lg font-bold">Send a message</h3>
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSend) send.mutate();
          }}
        >
          <SelectDropdown
            aria-label="Channel"
            value={channel}
            onChange={(event) => setChannel(event.target.value as "email" | "sms")}
            options={[
              { label: "Email", value: "email" },
              { label: hasPhone ? "SMS" : "SMS (no phone on file)", value: "sms" },
            ]}
          />
          {channel === "email" ? (
            <TextInput
              aria-label="Subject"
              placeholder="Subject"
              maxLength={150}
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          ) : null}
          <TextArea
            aria-label="Message"
            placeholder="Write your message"
            maxLength={1000}
            rows={4}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <Button type="submit" loading={send.isPending} disabled={!canSend}>
            Send {channel === "email" ? "email" : "SMS"}
          </Button>
        </form>
      </section>
    </div>
  );
}
