"use client";

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import {
  fetchAdminNotificationDevices,
  sendAdminNotification,
  type AdminNotificationBroadcastResult,
  type AdminNotificationDevice,
} from "@/services/adminPlatform";

const DEVICE_PAGE_SIZE = 50;

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  if (typeof detail === "string") return detail;
  return error instanceof Error && error.message ? error.message : fallback;
}

function dateText(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function deviceName(deviceType: AdminNotificationDevice["device_type"]) {
  return (
    {
      web: "Web browser",
      ios: "iPhone or iPad",
      android: "Android",
      unknown: "Other device",
    }[deviceType] ?? "Other device"
  );
}

export function AdminNotificationsPage() {
  const queryClient = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sendResult, setSendResult] =
    useState<AdminNotificationBroadcastResult | null>(null);
  const devicesQuery = useQuery({
    queryKey: ["admin-notification-devices", offset],
    queryFn: () => fetchAdminNotificationDevices(DEVICE_PAGE_SIZE, offset),
  });
  const sendNotification = useMutation({
    mutationFn: () => sendAdminNotification({ title: title.trim(), body: body.trim() }),
    onSuccess: async (result) => {
      setSendResult(result);
      if (result.targeted === 0) {
        toast.error("No devices are registered for notifications yet.");
      } else if (result.failed === 0) {
        toast.success(`Notification sent to ${result.sent} devices.`);
      } else {
        toast.error(
          `Sent to ${result.sent} of ${result.targeted} devices. ${result.failed} could not be reached.`,
        );
      }
      await queryClient.invalidateQueries({
        queryKey: ["admin-notification-devices"],
      });
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not send this notification.")),
  });

  function submitNotification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSendResult(null);
    sendNotification.mutate();
  }

  const columns: DataTableColumn<AdminNotificationDevice>[] = [
    {
      key: "device",
      header: "Device",
      primary: true,
      cell: (device) => (
        <span className="font-semibold">{deviceName(device.device_type)}</span>
      ),
    },
    {
      key: "registered",
      header: "Registered",
      cell: (device) =>
        device.registered_at ? dateText(device.registered_at) : "Not available",
    },
    {
      key: "last-seen",
      header: "Last active",
      cell: (device) =>
        device.last_seen_at ? dateText(device.last_seen_at) : "Not available",
    },
  ];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">Business settings</p>
        <h2 className="font-heading text-2xl font-bold text-foreground">
          Notifications
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-muted">
          Send an update to everyone who has allowed notifications on their
          device. Device tokens are kept private.
        </p>
      </header>

      <section className="rounded-2xl border border-border p-5 sm:p-6">
        <h3 className="font-heading text-lg font-bold">Write an update</h3>
        <p className="mt-1 text-sm text-muted">
          This will go to all registered devices, not just the devices shown
          below.
        </p>
        <form onSubmit={submitNotification} className="mt-5 max-w-2xl space-y-4">
          <TextInput
            label="Title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="A short heading"
            maxLength={100}
            required
          />
          <TextArea
            label="Message"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write the message people will see"
            maxLength={500}
            rows={4}
            showCount
            required
          />
          {sendNotification.isError && (
            <p role="alert" className="text-sm text-tertiary">
              {errorText(
                sendNotification.error,
                "Could not send this notification. Please try again.",
              )}
            </p>
          )}
          <Button
            type="submit"
            loading={sendNotification.isPending}
            disabled={!title.trim() || !body.trim()}
          >
            {sendNotification.isPending ? "Sending..." : "Send to all devices"}
          </Button>
        </form>

        {sendResult && (
          <div
            role={sendResult.failed > 0 ? "alert" : "status"}
            className={`mt-5 rounded-xl border p-4 text-sm ${
              sendResult.failed > 0
                ? "border-tertiary/30 bg-tertiary/5"
                : "border-primary/30 bg-primary/5"
            }`}
          >
            <p className="font-semibold">
              {sendResult.targeted === 0
                ? "No devices were available to receive this notification."
                : `Sent to ${sendResult.sent} of ${sendResult.targeted} devices.`}
            </p>
            {sendResult.failed > 0 && (
              <p className="mt-1">
                {sendResult.failed} devices could not be reached. Try again
                later or contact support if this continues.
              </p>
            )}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h3 className="font-heading text-lg font-bold">
            Devices with notifications turned on
          </h3>
          <p className="mt-1 text-sm text-muted">
            {devicesQuery.data
              ? `${devicesQuery.data.total} registered ${
                  devicesQuery.data.total === 1 ? "device" : "devices"
                }`
              : "Registered devices"}
          </p>
        </div>
        <DataTable
          columns={columns}
          rows={devicesQuery.data?.items ?? []}
          getRowKey={(device) => device.id}
          isLoading={devicesQuery.isLoading || devicesQuery.isFetching}
          error={
            devicesQuery.error
              ? errorText(devicesQuery.error, "Could not load registered devices.")
              : null
          }
          onRetry={() => void devicesQuery.refetch()}
          emptyMessage="No devices have turned on notifications yet."
          caption="Devices with notifications turned on"
          pagination={
            devicesQuery.data
              ? {
                  page: Math.floor(offset / DEVICE_PAGE_SIZE) + 1,
                  limit: DEVICE_PAGE_SIZE,
                  total: devicesQuery.data.total,
                  onPageChange: (page) =>
                    setOffset((page - 1) * DEVICE_PAGE_SIZE),
                }
              : undefined
          }
        />
      </section>
    </section>
  );
}
