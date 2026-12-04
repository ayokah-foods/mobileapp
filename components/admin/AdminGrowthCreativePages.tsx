"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate } from "@/components/admin/AdminOrdersPage";
import {
  GrowthDeleteConfirmation,
  GrowthDetail,
} from "@/components/admin/AdminGrowthParts";
import { StatusPill } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import SellerMediaUploadProgress from "@/components/seller/SellerMediaUploadProgress";
import {
  adminAnnouncementBanners,
  adminAuthPromoSlides,
  adminHeroBanners,
  uploadAdminGrowthImage,
  type AnnouncementBanner,
  type AnnouncementBannerPayload,
  type AuthPromoSlide,
  type AuthPromoSlidePayload,
  type HeroBanner,
  type HeroBannerPayload,
} from "@/services/adminGrowth";
import type {
  MediaUploadProgress,
  UploadTransferProgress,
} from "@/services/cloudinaryUploads";

type CreativeKind = "hero-banners" | "announcement-banners" | "auth-promo-slides";
type CreativeRecord =
  | { kind: "hero-banners"; item: HeroBanner }
  | { kind: "announcement-banners"; item: AnnouncementBanner }
  | { kind: "auth-promo-slides"; item: AuthPromoSlide };

interface CreativeFormState {
  title: string;
  subtitle: string;
  cta_label: string;
  link_url: string;
  image_alt: string;
  image_url: string;
  image_mobile_url: string;
  sort_order: string;
  is_visible: boolean;
  starts_at: string;
  ends_at: string;
  headline: string;
  headline_highlight: string;
  message: string;
  cta_url: string;
  description: string;
}

const KIND_TITLES: Record<CreativeKind, string> = {
  "hero-banners": "Hero banners",
  "announcement-banners": "Announcement banners",
  "auth-promo-slides": "Auth promo slides",
};

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  if (typeof detail === "string") return detail;
  return error instanceof Error && error.message ? error.message : fallback;
}

function toLocalDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function formFromRecord(record: CreativeRecord | null): CreativeFormState {
  const common: CreativeFormState = {
    title: "",
    subtitle: "",
    cta_label: "",
    link_url: "",
    image_alt: "",
    image_url: "",
    image_mobile_url: "",
    sort_order: "0",
    is_visible: false,
    starts_at: "",
    ends_at: "",
    headline: "",
    headline_highlight: "",
    message: "",
    cta_url: "",
    description: "",
  };
  if (!record) return common;
  if (record.kind === "hero-banners") {
    return {
      ...common,
      title: record.item.title,
      subtitle: record.item.subtitle ?? "",
      cta_label: record.item.cta_label ?? "",
      link_url: record.item.link_url ?? "",
      image_alt: record.item.image_alt,
      image_url: record.item.image_url,
      image_mobile_url: record.item.image_mobile_url ?? "",
      sort_order: String(record.item.sort_order),
      is_visible: record.item.is_visible,
      starts_at: toLocalDateTime(record.item.starts_at),
      ends_at: toLocalDateTime(record.item.ends_at),
    };
  }
  if (record.kind === "announcement-banners") {
    return {
      ...common,
      headline: record.item.headline,
      headline_highlight: record.item.headline_highlight,
      message: record.item.message,
      cta_label: record.item.cta_label,
      cta_url: record.item.cta_url,
      image_url: record.item.image_url ?? "",
      image_mobile_url: record.item.image_mobile_url ?? "",
      is_visible: record.item.is_visible,
    };
  }
  return {
    ...common,
    title: record.item.title,
    description: record.item.description ?? "",
    image_alt: record.item.image_alt,
    image_url: record.item.image_url,
    image_mobile_url: record.item.image_mobile_url ?? "",
    sort_order: String(record.item.sort_order),
    is_visible: record.item.is_visible,
  };
}

async function listCreatives(kind: CreativeKind): Promise<CreativeRecord[]> {
  if (kind === "hero-banners") {
    return (await adminHeroBanners.list()).map((item) => ({
      kind,
      item,
    }));
  }
  if (kind === "announcement-banners") {
    return (await adminAnnouncementBanners.list()).map((item) => ({
      kind,
      item,
    }));
  }
  return (await adminAuthPromoSlides.list()).map((item) => ({
    kind,
    item,
  }));
}

async function setVisible(record: CreativeRecord, visible: boolean) {
  if (record.kind === "hero-banners") {
    return adminHeroBanners.setVisibility(record.item.id, visible);
  }
  if (record.kind === "announcement-banners") {
    return adminAnnouncementBanners.setVisibility(record.item.id, visible);
  }
  return adminAuthPromoSlides.setVisibility(record.item.id, visible);
}

async function deleteCreative(record: CreativeRecord) {
  if (record.kind === "hero-banners") {
    return adminHeroBanners.delete(record.item.id);
  }
  if (record.kind === "announcement-banners") {
    return adminAnnouncementBanners.delete(record.item.id);
  }
  return adminAuthPromoSlides.delete(record.item.id);
}

async function saveCreative(
  kind: CreativeKind,
  id: number | null,
  form: CreativeFormState,
) {
  if (kind === "hero-banners") {
    const payload: HeroBannerPayload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      cta_label: form.cta_label.trim() || null,
      link_url: form.link_url.trim() || null,
      image_alt: form.image_alt.trim(),
      image_url: form.image_url.trim(),
      image_mobile_url: form.image_mobile_url.trim() || null,
      sort_order: Number(form.sort_order),
      is_visible: form.is_visible,
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
    };
    return id
      ? adminHeroBanners.update(id, payload)
      : adminHeroBanners.create(payload);
  }
  if (kind === "announcement-banners") {
    const payload: AnnouncementBannerPayload = {
      headline: form.headline.trim(),
      headline_highlight: form.headline_highlight.trim(),
      message: form.message.trim(),
      cta_label: form.cta_label.trim(),
      cta_url: form.cta_url.trim(),
      image_url: form.image_url.trim() || null,
      image_mobile_url: form.image_mobile_url.trim() || null,
      is_visible: form.is_visible,
    };
    return id
      ? adminAnnouncementBanners.update(id, payload)
      : adminAnnouncementBanners.create(payload);
  }
  const payload: AuthPromoSlidePayload = {
    title: form.title.trim(),
    description: form.description.trim() || null,
    image_url: form.image_url.trim(),
    image_mobile_url: form.image_mobile_url.trim() || null,
    sort_order: Number(form.sort_order),
    is_visible: form.is_visible,
  };
  return id
    ? adminAuthPromoSlides.update(id, payload)
    : adminAuthPromoSlides.create(payload);
}

function displayTitle(record: CreativeRecord) {
  if (record.kind === "announcement-banners") {
    return record.item.headline;
  }
  return record.item.title;
}

function CreativeImageField({
  label,
  kind,
  variant,
  value,
  onChange,
}: {
  label: string;
  kind: CreativeKind;
  variant: "desktop" | "mobile";
  value: string;
  onChange: (value: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] =
    useState<MediaUploadProgress | null>(null);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress({
      label,
      currentFile: 1,
      totalFiles: 1,
      completedFiles: 0,
      stage: "preparing",
      transfer: null,
    });
    try {
      const uploaded = await uploadAdminGrowthImage(
        kind,
        variant,
        file,
        (transfer: UploadTransferProgress) =>
          setUploadProgress({
            label,
            currentFile: 1,
            totalFiles: 1,
            completedFiles: 0,
            stage: "uploading",
            transfer,
          }),
      );
      onChange(uploaded.url);
      setUploadProgress({
        label,
        currentFile: 1,
        totalFiles: 1,
        completedFiles: 1,
        stage: "complete",
        transfer: {
          loadedBytes: file.size,
          totalBytes: file.size,
          percent: 100,
        },
      });
      toast.success(`${label} uploaded.`);
    } catch (error) {
      setUploadProgress(null);
      toast.error(errorText(error, `Could not upload ${label.toLowerCase()}.`));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      {value ? (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center text-sm font-medium text-primary underline"
        >
          View current {label.toLowerCase()}
        </a>
      ) : (
        <p className="text-sm text-muted">No image uploaded yet.</p>
      )}
      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-surface has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
        <ImagePlus className="size-4" aria-hidden="true" />
        {uploading ? "Uploading…" : `Upload ${label.toLowerCase()}`}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif"
          className="sr-only"
          disabled={uploading}
          onChange={upload}
        />
      </label>
      {uploadProgress ? (
        <SellerMediaUploadProgress
          progress={uploadProgress}
          description="Keep this page open while the image uploads. Progress is shown as the file transfers, which can take longer on a slow mobile connection."
        />
      ) : null}
    </div>
  );
}

function CreativeEditor({
  kind,
  record,
  saving,
  onCancel,
  onSubmit,
}: {
  kind: CreativeKind;
  record: CreativeRecord | null;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (form: CreativeFormState) => void;
}) {
  const [form, setForm] = useState(() => formFromRecord(record));
  const [formError, setFormError] = useState<string | null>(null);

  function setField<K extends keyof CreativeFormState>(
    key: K,
    value: CreativeFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const sortOrder = Number(form.sort_order);
    if (
      kind !== "announcement-banners" &&
      (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 10_000)
    ) {
      setFormError("Sort order must be a whole number between 0 and 10,000.");
      return;
    }
    if (
      kind === "hero-banners" &&
      form.starts_at &&
      form.ends_at &&
      new Date(form.starts_at) >= new Date(form.ends_at)
    ) {
      setFormError("The end date must be after the start date.");
      return;
    }
    try {
      if (kind === "hero-banners") {
        if (!form.image_url.trim()) {
          setFormError("Add a desktop image URL or upload an image.");
          return;
        }
      } else if (kind === "auth-promo-slides" && !form.image_url.trim()) {
        setFormError("Add a desktop image URL or upload an image.");
        return;
      }
      if (
        (form.starts_at && Number.isNaN(new Date(form.starts_at).getTime())) ||
        (form.ends_at && Number.isNaN(new Date(form.ends_at).getTime()))
      ) {
        setFormError("Choose valid schedule dates.");
        return;
      }
      onSubmit(form);
    } catch (error) {
      setFormError(errorText(error, "Check the form values and try again."));
    }
  }

  return (
    <GrowthDetail
      title={`${record ? "Edit" : "Create"} ${KIND_TITLES[kind].toLowerCase().replace(/s$/, "")}`}
    >
      <form onSubmit={submit} className="space-y-5">
        {kind === "hero-banners" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Title"
                value={form.title}
                onChange={(event) => setField("title", event.target.value)}
                minLength={2}
                maxLength={120}
                required
              />
              <TextInput
                label="Subtitle (optional)"
                value={form.subtitle}
                onChange={(event) => setField("subtitle", event.target.value)}
                maxLength={240}
              />
              <TextInput
                label="Call-to-action label (optional)"
                value={form.cta_label}
                onChange={(event) => setField("cta_label", event.target.value)}
                maxLength={30}
              />
              <TextInput
                label="Link URL (optional)"
                value={form.link_url}
                onChange={(event) => setField("link_url", event.target.value)}
                placeholder="/items or https://example.com"
                maxLength={500}
              />
              <TextInput
                label="Image alt text"
                value={form.image_alt}
                onChange={(event) => setField("image_alt", event.target.value)}
                minLength={2}
                maxLength={160}
                required
              />
              <TextInput
                label="Sort order"
                type="number"
                min={0}
                max={10_000}
                step={1}
                value={form.sort_order}
                onChange={(event) => setField("sort_order", event.target.value)}
                required
              />
              <TextInput
                label="Starts at (optional)"
                type="datetime-local"
                value={form.starts_at}
                onChange={(event) => setField("starts_at", event.target.value)}
              />
              <TextInput
                label="Ends at (optional)"
                type="datetime-local"
                value={form.ends_at}
                onChange={(event) => setField("ends_at", event.target.value)}
              />
            </div>
            <CreativeImageField
              label="Desktop image"
              kind={kind}
              variant="desktop"
              value={form.image_url}
              onChange={(value) => setField("image_url", value)}
            />
            <CreativeImageField
              label="Mobile image (optional)"
              kind={kind}
              variant="mobile"
              value={form.image_mobile_url}
              onChange={(value) => setField("image_mobile_url", value)}
            />
          </>
        ) : null}
        {kind === "announcement-banners" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Headline"
                value={form.headline}
                onChange={(event) => setField("headline", event.target.value)}
                minLength={2}
                maxLength={120}
                required
              />
              <TextInput
                label="Highlighted headline text"
                value={form.headline_highlight}
                onChange={(event) =>
                  setField("headline_highlight", event.target.value)
                }
                minLength={1}
                maxLength={40}
                required
              />
              <TextInput
                label="CTA label"
                value={form.cta_label}
                onChange={(event) => setField("cta_label", event.target.value)}
                minLength={1}
                maxLength={30}
                required
              />
              <TextInput
                label="CTA URL"
                value={form.cta_url}
                onChange={(event) => setField("cta_url", event.target.value)}
                placeholder="/items or https://example.com"
                maxLength={500}
                required
              />
            </div>
            <TextArea
              label="Message"
              value={form.message}
              onChange={(event) => setField("message", event.target.value)}
              rows={3}
              minLength={2}
              maxLength={240}
              required
            />
            <CreativeImageField
              label="Desktop image (optional)"
              kind={kind}
              variant="desktop"
              value={form.image_url}
              onChange={(value) => setField("image_url", value)}
            />
            <CreativeImageField
              label="Mobile image (optional)"
              kind={kind}
              variant="mobile"
              value={form.image_mobile_url}
              onChange={(value) => setField("image_mobile_url", value)}
            />
          </>
        ) : null}
        {kind === "auth-promo-slides" ? (
          <>
            <CreativeImageField
              label="Desktop image"
              kind={kind}
              variant="desktop"
              value={form.image_url}
              onChange={(value) => setField("image_url", value)}
            />
            <CreativeImageField
              label="Mobile image (optional)"
              kind={kind}
              variant="mobile"
              value={form.image_mobile_url}
              onChange={(value) => setField("image_mobile_url", value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Title"
                value={form.title}
                onChange={(event) => setField("title", event.target.value)}
                minLength={2}
                maxLength={120}
                helperText="This is also used as the image alt text."
                required
              />
              <TextInput
                label="Sort order"
                type="number"
                min={0}
                max={10_000}
                step={1}
                value={form.sort_order}
                onChange={(event) => setField("sort_order", event.target.value)}
                required
              />
            </div>
            <TextArea
              label="Description (optional)"
              value={form.description}
              onChange={(event) => setField("description", event.target.value)}
              rows={3}
              maxLength={280}
              helperText="Leave blank to show only the image and title."
            />
          </>
        ) : null}
        <Checkbox
          label="Visible to customers"
          checked={form.is_visible}
          onChange={(event) => setField("is_visible", event.target.checked)}
        />
        {formError ? (
          <p role="alert" className="text-sm font-medium text-tertiary">
            {formError}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {record ? "Save changes" : "Create"}
          </Button>
        </div>
      </form>
    </GrowthDetail>
  );
}

function CreativeManager({ kind }: { kind: CreativeKind }) {
  const [editor, setEditor] = useState<CreativeRecord | null | undefined>(
    undefined,
  );
  const [deleteTarget, setDeleteTarget] = useState<CreativeRecord | null>(null);
  const queryClient = useQueryClient();
  const queryKey = ["admin-growth-creatives", kind];
  const query = useQuery({
    queryKey,
    queryFn: () => listCreatives(kind),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: ({
      id,
      form,
    }: {
      id: number | null;
      form: CreativeFormState;
    }) => saveCreative(kind, id, form),
    onSuccess: async () => {
      toast.success(`${KIND_TITLES[kind]} saved.`);
      setEditor(undefined);
      await refresh();
    },
    onError: (error) => toast.error(errorText(error, "Could not save this creative.")),
  });
  const visibility = useMutation({
    mutationFn: ({
      record,
      visible,
    }: {
      record: CreativeRecord;
      visible: boolean;
    }) => setVisible(record, visible),
    onSuccess: async (_result, variables) => {
      toast.success(variables.visible ? "Creative is now visible." : "Creative hidden.");
      await refresh();
    },
    onError: (error) =>
      toast.error(errorText(error, "Could not update visibility.")),
  });
  const remove = useMutation({
    mutationFn: deleteCreative,
    onSuccess: async () => {
      toast.success(`${KIND_TITLES[kind]} deleted.`);
      setDeleteTarget(null);
      await refresh();
    },
    onError: (error) => toast.error(errorText(error, "Could not delete this creative.")),
  });

  const columns: DataTableColumn<CreativeRecord>[] = [
    {
      key: "creative",
      header: "Creative",
      primary: true,
      cell: (record) => (
        <div>
          <p className="font-semibold">{displayTitle(record)}</p>
          <p className="text-xs text-muted">
            {record.kind === "hero-banners"
              ? record.item.subtitle || "Hero banner"
              : record.kind === "announcement-banners"
                ? record.item.message
                : record.item.description}
          </p>
        </div>
      ),
    },
    {
      key: "image",
      header: "Image",
      cell: (record) => {
        const url =
          record.kind === "announcement-banners"
            ? record.item.image_url
            : record.item.image_url;
        return url ? (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            View image
          </a>
        ) : (
          "No image"
        );
      },
    },
    {
      key: "order",
      header: "Order / schedule",
      cell: (record) =>
        record.kind === "announcement-banners"
          ? "—"
          : record.kind === "hero-banners"
            ? `${record.item.sort_order} · ${formatDate(record.item.starts_at)}`
            : String(record.item.sort_order),
    },
    {
      key: "visibility",
      header: "Visibility",
      cell: (record) => (
        <StatusPill status={record.item.is_visible ? "visible" : "hidden"} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (record) => (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-9 px-3 text-xs"
            onClick={() => setEditor(record)}
          >
            <Pencil className="size-3.5" aria-hidden="true" /> Edit
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-9 px-3 text-xs"
            loading={visibility.isPending}
            onClick={() =>
              visibility.mutate({
                record,
                visible: !record.item.is_visible,
              })
            }
          >
            {record.item.is_visible ? "Hide" : "Show"}
          </Button>
          <Button
            type="button"
            variant="tertiary"
            className="min-h-9 px-3 text-xs"
            onClick={() => setDeleteTarget(record)}
          >
            <Trash2 className="size-3.5" aria-hidden="true" /> Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold">
              {KIND_TITLES[kind]}
            </h2>
            <p className="text-sm text-muted">
              Create, update, publish, and remove customer-facing {KIND_TITLES[kind].toLowerCase()}.
            </p>
          </div>
          <Button type="button" onClick={() => setEditor(null)}>
            <Plus className="size-4" aria-hidden="true" /> New
          </Button>
        </header>
        {editor !== undefined ? (
          <CreativeEditor
            key={editor ? `${editor.kind}-${editor.item.id}` : "new"}
            kind={kind}
            record={editor}
            saving={save.isPending}
            onCancel={() => setEditor(undefined)}
            onSubmit={(form) =>
              save.mutate({ id: editor?.item.id ?? null, form })
            }
          />
        ) : null}
        <DataTable
          columns={columns}
          rows={query.data ?? []}
          getRowKey={(record) => record.item.id}
          isLoading={query.isFetching}
          error={query.error ? `Could not load ${KIND_TITLES[kind].toLowerCase()}.` : null}
          onRetry={() => void query.refetch()}
          emptyMessage={`No ${KIND_TITLES[kind].toLowerCase()} have been created.`}
          caption={KIND_TITLES[kind]}
        />
      </div>
      {deleteTarget ? (
        <GrowthDeleteConfirmation
          title={`Delete ${KIND_TITLES[kind].toLowerCase()}?`}
          message={`Delete “${displayTitle(deleteTarget)}” permanently?`}
          loading={remove.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => remove.mutate(deleteTarget)}
        />
      ) : null}
    </>
  );
}

export function AdminHeroBannersPage() {
  return <CreativeManager kind="hero-banners" />;
}

export function AdminAnnouncementBannersPage() {
  return <CreativeManager kind="announcement-banners" />;
}

export function AdminAuthPromoSlidesPage() {
  return <CreativeManager kind="auth-promo-slides" />;
}
