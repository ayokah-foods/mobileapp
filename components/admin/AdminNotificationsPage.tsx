"use client";

import axios from "axios";
import Link from "next/link";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ChangeEvent, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import {
  ADMIN_NOTIFICATION_IMAGE_MAX_BYTES,
  fetchAdminNotificationDevices,
  sendAdminNotification,
  uploadAdminNotificationImage,
  type AdminNotificationBroadcastResult,
  type AdminNotificationDevice,
} from "@/services/adminPlatform";

const DEVICE_PAGE_SIZE = 25;

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  if (typeof detail === "string") return detail;
  return error instanceof Error && error.message ? error.message : fallback;
}

function dateText(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function readImageDimensions(
  file: File,
): Promise<{ width: number; height: number }> {
  const imageUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error("Could not read the image dimensions."));
        return;
      }
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("Could not read this image. Choose a JPG or PNG file."));
    };
    image.src = imageUrl;
  });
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

function userProfileHref(device: AdminNotificationDevice) {
  if (device.user_id == null) return null;
  if (device.user_role === "seller") {
    return `/admin/people/sellers/${device.user_id}`;
  }
  if (device.user_role === "customer") {
    return `/admin/people/customers/${device.user_id}`;
  }
  return null;
}

export function AdminNotificationsPage() {
  const queryClient = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageUploadError, setImageUploadError] = useState("");
  const [sendResult, setSendResult] =
    useState<AdminNotificationBroadcastResult | null>(null);
  const devicesQuery = useQuery({
    queryKey: ["admin-notification-devices", offset],
    queryFn: () => fetchAdminNotificationDevices(DEVICE_PAGE_SIZE, offset),
  });
  const sendNotification = useMutation({
    mutationFn: () =>
      sendAdminNotification({
        title: title.trim(),
        body: body.trim(),
        ...(imageUrl ? { image_url: imageUrl } : {}),
      }),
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

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (file.size > ADMIN_NOTIFICATION_IMAGE_MAX_BYTES) {
      const message = "Notification images must be no larger than 1 MB.";
      setImageUploadError(message);
      toast.error(message);
      return;
    }

    setImageUrl(null);
    setImageDimensions(null);
    setImageUploadError("");
    setImageUploading(true);
    try {
      const dimensions = await readImageDimensions(file);
      const uploaded = await uploadAdminNotificationImage(file);
      setImageUrl(uploaded.url);
      setImageDimensions(dimensions);
      toast.success("Image added to the notification.");
    } catch (error) {
      const message = errorText(error, "Could not upload this image.");
      setImageUploadError(message);
      toast.error(message);
    } finally {
      setImageUploading(false);
    }
  }

  function removeImage() {
    setImageUrl(null);
    setImageDimensions(null);
    setImageUploadError("");
  }

  const columns: DataTableColumn<AdminNotificationDevice>[] = [
    {
      key: "user",
      header: "User",
      cell: (device) => {
        const href = userProfileHref(device);
        const name = device.user_name ?? "Not linked to an account";
        return href ? (
          <Link
            href={href}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {name}
          </Link>
        ) : (
          <span>{name}</span>
        );
      },
    },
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
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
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
          <div className="space-y-2">
            <label
              htmlFor="notification-image"
              className="block text-sm font-medium text-foreground"
            >
              Image (optional)
            </label>
            <input
              id="notification-image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              disabled={imageUploading || sendNotification.isPending}
              className="block w-full max-w-xl rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold file:text-foreground disabled:opacity-60"
            />
            <p className="text-xs text-muted">
              Choose an image up to 1 MB. Image dimensions will be checked
              and shown before you send.
            </p>
            {imageUploading && (
              <p role="status" className="text-sm text-muted">
                Checking and uploading image...
              </p>
            )}
            {imageUploadError && (
              <p role="alert" className="text-sm text-tertiary">
                {imageUploadError}
              </p>
            )}
            {imageUrl && imageDimensions && (
              <div className="flex flex-wrap items-start gap-4 rounded-xl border border-border p-3">
                <div className="relative h-36 w-56 overflow-hidden rounded-lg bg-surface">
                  <Image
                    src={imageUrl}
                    alt="Notification image preview"
                    fill
                    sizes="224px"
                    unoptimized
                    className="object-contain"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    Image size: {imageDimensions.width} ×{" "}
                    {imageDimensions.height} px
                  </p>
                  <button
                    type="button"
                    onClick={removeImage}
                    disabled={sendNotification.isPending}
                    className="text-sm font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-60"
                  >
                    Remove image
                  </button>
                </div>
              </div>
            )}
          </div>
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
            disabled={!title.trim() || !body.trim() || imageUploading}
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
    </div>
  );
}
