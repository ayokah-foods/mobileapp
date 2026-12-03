"use client";

import axios from "axios";
import Image from "next/image";
import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { StatusPill, humanise } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import {
  createAdminAttribute,
  createAdminCategory,
  deleteAdminAttribute,
  deleteAdminCategory,
  fetchAdminAttributes,
  fetchAdminCategories,
  updateAdminAttribute,
  updateAdminCategory,
  uploadAdminCategoryImage,
  type AdminAttribute,
  type AdminCategory,
  type AttributeListingType,
  type AttributePayload,
  type CatalogListingType,
  type CategoryPayload,
} from "@/services/adminCatalog";

const CATEGORY_PAGE_SIZE = 10;

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  if (typeof detail === "string") return detail;
  return error instanceof Error && error.message ? error.message : fallback;
}

function DeleteConfirmation({
  title,
  message,
  loading,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="catalog-delete-title"
        className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl"
      >
        <h3 id="catalog-delete-title" className="font-heading text-lg font-bold">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant="tertiary" loading={loading} onClick={onConfirm}>
            Delete permanently
          </Button>
        </div>
      </section>
    </div>
  );
}

interface CategoryEditor {
  name: string;
  description: string;
  type: CatalogListingType;
  parent_id: string;
  is_active: boolean;
  is_featured: boolean;
  display_order: string;
  icon_url: string;
  icon_public_id: string;
  banner_url: string;
  banner_public_id: string;
}

function emptyCategory(type: CatalogListingType): CategoryEditor {
  return {
    name: "",
    description: "",
    type,
    parent_id: "",
    is_active: true,
    is_featured: false,
    display_order: "0",
    icon_url: "",
    icon_public_id: "",
    banner_url: "",
    banner_public_id: "",
  };
}

function categoryPayload(value: CategoryEditor): CategoryPayload {
  return {
    name: value.name.trim(),
    description: value.description.trim() || null,
    type: value.type,
    parent_id: value.parent_id ? Number(value.parent_id) : null,
    is_active: value.is_active,
    is_featured: value.is_featured,
    display_order: Number(value.display_order),
    icon_url: value.icon_url.trim() || null,
    icon_public_id: value.icon_public_id.trim() || null,
    banner_url: value.banner_url.trim() || null,
    banner_public_id: value.banner_public_id.trim() || null,
  };
}

type CategoryImageFieldName = "icon" | "banner";

function CategoryImagePreview({
  label,
  url,
  isBanner,
  disabled,
  onRemove,
}: {
  label: string;
  url: string;
  isBanner?: boolean;
  disabled: boolean;
  onRemove: () => void;
}) {
  const [unavailable, setUnavailable] = useState(false);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-border bg-surface ${
        isBanner ? "aspect-[16/5] w-full" : "aspect-square w-36"
      }`}
    >
      {unavailable ? (
        <span className="flex h-full items-center justify-center p-2 text-center text-xs text-muted">
          Preview unavailable
        </span>
      ) : (
        <Image
          src={url}
          alt={`${label} preview`}
          fill
          unoptimized
          sizes={isBanner ? "(max-width: 640px) 100vw, 600px" : "144px"}
          className="object-cover"
          onError={() => setUnavailable(true)}
        />
      )}
      <button
        type="button"
        aria-label={`Remove ${label.toLowerCase()}`}
        disabled={disabled}
        onClick={onRemove}
        className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full bg-background/95 text-foreground shadow-sm transition-colors hover:text-tertiary disabled:opacity-50"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function CategoryImageField({
  label,
  url,
  isBanner,
  uploading,
  disabled,
  error,
  onUpload,
  onRemove,
}: {
  label: string;
  url: string;
  isBanner?: boolean;
  uploading: boolean;
  disabled: boolean;
  error?: string;
  onUpload: (file: File) => void;
  onRemove: () => void;
}) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) onUpload(file);
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <label
        className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm font-semibold transition-colors ${
          disabled
            ? "cursor-not-allowed border-border bg-surface opacity-60"
            : "border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10"
        }`}
      >
        <input
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,image/heic,image/heif,image/avif"
          disabled={disabled}
          onChange={handleChange}
          className="sr-only"
        />
        {uploading ? (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent"
          />
        ) : (
          <Upload className="size-4 text-primary" aria-hidden="true" />
        )}
        {uploading ? "Uploading image…" : url ? "Replace image" : "Choose image"}
      </label>
      <p className="text-xs text-muted">
        Upload, review the preview, then save the category. Maximum 8 MB.
      </p>
      {error ? (
        <p role="alert" className="text-xs font-medium text-tertiary">
          {error}
        </p>
      ) : null}
      {url ? (
        <CategoryImagePreview
          key={url}
          label={label}
          url={url}
          isBanner={isBanner}
          disabled={disabled}
          onRemove={onRemove}
        />
      ) : null}
    </div>
  );
}

interface FlatCategory {
  category: AdminCategory;
  depth: number;
  parentName: string;
}

function flattenCategories(
  categories: AdminCategory[],
  depth = 0,
  parentName = "Top level",
): FlatCategory[] {
  return categories.flatMap((category) => [
    { category, depth, parentName },
    ...flattenCategories(category.children ?? [], depth + 1, category.name),
  ]);
}

function categoryDescendantIds(category: AdminCategory): number[] {
  return [
    category.id,
    ...(category.children ?? []).flatMap(categoryDescendantIds),
  ];
}

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [type, setType] = useState<CatalogListingType>("product");
  const [search, setSearch] = useState("");
  const [parentTrail, setParentTrail] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<CategoryEditor | null>(null);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [uploadingImage, setUploadingImage] =
    useState<CategoryImageFieldName | null>(null);
  const [imageUploadErrors, setImageUploadErrors] = useState<
    Partial<Record<CategoryImageFieldName, string>>
  >({});
  const categoryQueryKey = ["admin-catalog-categories", type];
  const categoriesQuery = useQuery({
    queryKey: categoryQueryKey,
    queryFn: () => fetchAdminCategories(type),
  });
  const refreshCategories = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-catalog-categories"] });
  const create = useMutation({
    mutationFn: createAdminCategory,
    onSuccess: async () => {
      toast.success("Category created.");
      closeEditor();
      await refreshCategories();
    },
    onError: (error) => toast.error(errorText(error, "Could not create category.")),
  });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CategoryPayload }) =>
      updateAdminCategory(id, payload),
    onSuccess: async () => {
      toast.success("Category updated.");
      closeEditor();
      await refreshCategories();
    },
    onError: (error) => toast.error(errorText(error, "Could not update category.")),
  });
  const remove = useMutation({
    mutationFn: deleteAdminCategory,
    onSuccess: async () => {
      toast.success("Category deleted.");
      setDeleteTarget(null);
      setPage(1);
      await refreshCategories();
    },
    onError: (error) => toast.error(errorText(error, "Could not delete category.")),
  });

  const allRows = useMemo(
    () => flattenCategories(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );
  const categoriesById = useMemo(
    () => new Map(allRows.map(({ category }) => [category.id, category])),
    [allRows],
  );
  const selectedPath = useMemo(
    () =>
      parentTrail
        .map((id) => categoriesById.get(id))
        .filter((category): category is AdminCategory => Boolean(category)),
    [categoriesById, parentTrail],
  );
  const currentParent = selectedPath.at(-1);
  const currentRows = useMemo(
    () => {
      const currentCategories = currentParent
        ? currentParent.children ?? []
        : categoriesQuery.data ?? [];
      return currentCategories.map((category) => ({
        category,
        depth: 0,
        parentName: currentParent?.name ?? "Top level",
      }));
    },
    [categoriesQuery.data, currentParent],
  );
  const filteredRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return currentRows;
    return currentRows.filter(({ category }) =>
      [category.name, category.slug, category.description ?? ""]
        .join(" ")
        .toLocaleLowerCase()
        .includes(term),
    );
  }, [currentRows, search]);
  const rows = useMemo(() => {
    const start = (page - 1) * CATEGORY_PAGE_SIZE;
    return filteredRows.slice(start, start + CATEGORY_PAGE_SIZE);
  }, [filteredRows, page]);

  function setCategoryImage(
    field: CategoryImageFieldName,
    image: { url: string; public_id: string } | null,
  ) {
    const urlKey = field === "icon" ? "icon_url" : "banner_url";
    const publicIdKey =
      field === "icon" ? "icon_public_id" : "banner_public_id";
    setEditor((current) =>
      current
        ? {
            ...current,
            [urlKey]: image?.url ?? "",
            [publicIdKey]: image?.public_id ?? "",
          }
        : current,
    );
  }

  async function uploadCategoryImage(field: CategoryImageFieldName, file: File) {
    setImageUploadErrors((current) => ({ ...current, [field]: undefined }));
    setUploadingImage(field);
    try {
      const image = await uploadAdminCategoryImage(file);
      setCategoryImage(field, image);
      toast.success(`${field === "icon" ? "Icon" : "Banner"} uploaded. Preview it before saving.`);
    } catch (error) {
      const message = errorText(error, "Could not upload category image.");
      setImageUploadErrors((current) => ({ ...current, [field]: message }));
      toast.error(message);
    } finally {
      setUploadingImage(null);
    }
  }

  function startCreate() {
    setEditing(null);
    setImageUploadErrors({});
    const next = emptyCategory(type);
    if (currentParent) next.parent_id = String(currentParent.id);
    setEditor(next);
  }

  function closeEditor() {
    setEditing(null);
    setEditor(null);
    setImageUploadErrors({});
  }

  function startEdit(category: AdminCategory) {
    setEditing(category);
    setImageUploadErrors({});
    setEditor({
      name: category.name,
      description: category.description ?? "",
      type: category.type,
      parent_id: category.parent_id === null ? "" : String(category.parent_id),
      is_active: category.is_active,
      is_featured: category.is_featured,
      display_order: String(category.display_order),
      icon_url: category.icon_url ?? "",
      icon_public_id: category.icon_public_id ?? "",
      banner_url: category.banner_url ?? "",
      banner_public_id: category.banner_public_id ?? "",
    });
  }

  function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploadingImage) {
      toast.error("Wait for the category image upload to finish before saving.");
      return;
    }
    if (!editor) return;
    const payload = categoryPayload(editor);
    if (editing) update.mutate({ id: editing.id, payload });
    else create.mutate(payload);
  }

  const blockedParents = new Set(
    editing ? categoryDescendantIds(editing) : [],
  );
  const parentOptions = [
    { label: "Top level", value: "" },
    ...allRows
      .filter(
        ({ category }) =>
          category.type === (editor?.type ?? type) &&
          !blockedParents.has(category.id),
      )
      .map(({ category, depth }) => ({
        label: `${"— ".repeat(depth)}${category.name}`,
        value: String(category.id),
      })),
  ];
  const columns: DataTableColumn<FlatCategory>[] = [
    {
      key: "category",
      header: "Category",
      primary: true,
      cell: ({ category }) => (
        <button
          type="button"
          disabled={Boolean(uploadingImage)}
          className="flex min-h-10 items-center gap-2 text-left font-medium hover:text-primary"
          aria-label={`View child categories of ${category.name}`}
          onClick={() => {
            setParentTrail((current) => [...current, category.id]);
            setPage(1);
            setSearch("");
          }}
        >
          <span>{category.name}</span>
          <span className="text-xs font-normal text-muted">/{category.slug}</span>
          <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
        </button>
      ),
    },
    { key: "parent", header: "Parent", cell: (row) => row.parentName },
    {
      key: "type",
      header: "Type",
      cell: ({ category }) => <span className="capitalize">{category.type}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: ({ category }) => (
        <StatusPill status={category.is_active ? "active" : "inactive"} />
      ),
    },
    {
      key: "featured",
      header: "Featured",
      cell: ({ category }) => (category.is_featured ? "Yes" : "No"),
    },
    {
      key: "order",
      header: "Order",
      cell: ({ category }) => category.display_order,
    },
    {
      key: "actions",
      header: "Actions",
      cell: ({ category }) => (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="min-h-9 px-3 text-sm"
            disabled={Boolean(uploadingImage)}
            onClick={() => startEdit(category)}
          >
            Edit
          </Button>
          <Button
            variant="tertiary"
            className="min-h-9 px-3 text-sm"
            disabled={Boolean(uploadingImage)}
            onClick={() => setDeleteTarget(category)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold">Categories</h2>
          <p className="text-sm text-muted">
            Manage product and service categories. Select a parent category to view its children.
          </p>
        </div>
        <Button onClick={startCreate} disabled={Boolean(uploadingImage)}>
          Add category
        </Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <TextInput
          aria-label="Search categories"
          placeholder="Search categories at this level"
          value={search}
          disabled={Boolean(uploadingImage)}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <SelectDropdown
          aria-label="Category listing type"
          value={type}
          disabled={Boolean(uploadingImage)}
          onChange={(event) => {
            setType(event.target.value as CatalogListingType);
            setParentTrail([]);
            setPage(1);
            setSearch("");
            closeEditor();
          }}
          options={[
            { label: "Product categories", value: "product" },
            { label: "Service categories", value: "service" },
          ]}
        />
      </div>

      <nav
        aria-label="Category hierarchy"
        className="flex flex-wrap items-center gap-1 text-sm"
      >
        <Button
          variant={selectedPath.length ? "ghost" : "outline"}
          className="min-h-10 px-3"
          disabled={Boolean(uploadingImage)}
          aria-current={selectedPath.length ? undefined : "page"}
          onClick={() => {
            setParentTrail([]);
            setPage(1);
            setSearch("");
          }}
        >
          Parent categories
        </Button>
        {selectedPath.map((category, index) => (
          <div key={category.id} className="flex items-center gap-1">
            <ChevronRight className="size-4 text-muted" aria-hidden="true" />
            <Button
              variant={index === selectedPath.length - 1 ? "outline" : "ghost"}
              className="min-h-10 px-3"
              disabled={Boolean(uploadingImage)}
              aria-current={
                index === selectedPath.length - 1 ? "page" : undefined
              }
              onClick={() => {
                setParentTrail((current) => current.slice(0, index + 1));
                setPage(1);
                setSearch("");
              }}
            >
              {category.name}
            </Button>
          </div>
        ))}
      </nav>

      {editor ? (
        <section className="rounded-2xl border border-border bg-background p-4 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-lg font-bold">
                {editing ? "Edit category" : "Create category"}
              </h3>
              <p className="text-sm text-muted">
                Deleting a parent permanently deletes its child categories.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="min-h-10 px-3"
              disabled={Boolean(uploadingImage)}
              onClick={closeEditor}
            >
              Close
            </Button>
          </div>
          <form className="space-y-4" onSubmit={submitCategory}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Name"
                required
                minLength={2}
                maxLength={100}
                value={editor.name}
                onChange={(event) =>
                  setEditor((current) =>
                    current ? { ...current, name: event.target.value } : current,
                  )
                }
              />
              <SelectDropdown
                label="Listing type"
                value={editor.type}
                disabled={Boolean(uploadingImage)}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          type: event.target.value as CatalogListingType,
                          parent_id: "",
                        }
                      : current,
                  )
                }
                options={[
                  { label: "Product", value: "product" },
                  { label: "Service", value: "service" },
                ]}
              />
              <SelectDropdown
                label="Parent category"
                value={editor.parent_id}
                disabled={Boolean(uploadingImage)}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, parent_id: event.target.value }
                      : current,
                  )
                }
                options={parentOptions}
              />
              <TextInput
                label="Display order"
                type="number"
                min={0}
                step={1}
                required
                value={editor.display_order}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, display_order: event.target.value }
                      : current,
                  )
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <CategoryImageField
                label="Category icon"
                url={editor.icon_url}
                uploading={uploadingImage === "icon"}
                disabled={
                  Boolean(uploadingImage) || create.isPending || update.isPending
                }
                error={imageUploadErrors.icon}
                onUpload={(file) => void uploadCategoryImage("icon", file)}
                onRemove={() => setCategoryImage("icon", null)}
              />
              <CategoryImageField
                label="Category banner"
                url={editor.banner_url}
                isBanner
                uploading={uploadingImage === "banner"}
                disabled={
                  Boolean(uploadingImage) || create.isPending || update.isPending
                }
                error={imageUploadErrors.banner}
                onUpload={(file) => void uploadCategoryImage("banner", file)}
                onRemove={() => setCategoryImage("banner", null)}
              />
            </div>
            <TextArea
              label="Description"
              maxLength={2000}
              value={editor.description}
              onChange={(event) =>
                setEditor((current) =>
                  current
                    ? { ...current, description: event.target.value }
                    : current,
                )
              }
            />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Checkbox
                label="Category is active"
                checked={editor.is_active}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, is_active: event.target.checked }
                      : current,
                  )
                }
              />
              <Checkbox
                label="Feature this category"
                checked={editor.is_featured}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, is_featured: event.target.checked }
                      : current,
                  )
                }
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                disabled={Boolean(uploadingImage)}
                loading={create.isPending || update.isPending}
              >
                {editing ? "Save category" : "Create category"}
              </Button>
              <Button
                variant="outline"
                type="button"
                disabled={Boolean(uploadingImage)}
                onClick={closeEditor}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <DataTable
        caption={currentParent ? `${currentParent.name} child categories` : "Parent categories"}
        columns={columns}
        rows={rows}
        getRowKey={({ category }) => category.id}
        isLoading={categoriesQuery.isFetching}
        error={categoriesQuery.error ? "Categories could not be loaded." : null}
        onRetry={() => void categoriesQuery.refetch()}
        emptyMessage={
          currentParent
            ? "This category has no child categories matching this search."
            : "No parent categories match this search."
        }
        pagination={{
          page,
          limit: CATEGORY_PAGE_SIZE,
          total: filteredRows.length,
          onPageChange: setPage,
        }}
      />

      {deleteTarget ? (
        <DeleteConfirmation
          title="Delete category?"
          message={`This permanently deletes “${deleteTarget.name}”${
            deleteTarget.children?.length
              ? " and all nested child categories"
              : ""
          }. Listings will remain, but lose this category. This cannot be undone.`}
          loading={remove.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => remove.mutate(deleteTarget.id)}
        />
      ) : null}
    </div>
  );
}

interface AttributeEditor {
  name: string;
  values: string;
  listing_type: AttributeListingType;
  is_required: boolean;
  is_active: boolean;
}

function emptyAttribute(): AttributeEditor {
  return {
    name: "",
    values: "",
    listing_type: "both",
    is_required: false,
    is_active: true,
  };
}

function attributePayload(value: AttributeEditor): AttributePayload {
  return {
    name: value.name.trim(),
    values: [...new Set(value.values.split(/[,\n]/).map((part) => part.trim()).filter(Boolean))],
    listing_type: value.listing_type,
    is_required: value.is_required,
    is_active: value.is_active,
  };
}

export function AdminAttributesPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [listingType, setListingType] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [editor, setEditor] = useState<AttributeEditor | null>(null);
  const [editing, setEditing] = useState<AdminAttribute | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminAttribute | null>(null);
  const attributesQueryKey = [
    "admin-catalog-attributes",
    search,
    listingType,
    activeFilter,
  ];
  const attributesQuery = useQuery({
    queryKey: attributesQueryKey,
    queryFn: () =>
      fetchAdminAttributes({
        search,
        listingType: listingType
          ? (listingType as AttributeListingType)
          : undefined,
        isActive: activeFilter ? activeFilter === "true" : undefined,
      }),
  });
  const refreshAttributes = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-catalog-attributes"] });
  const create = useMutation({
    mutationFn: createAdminAttribute,
    onSuccess: async () => {
      toast.success("Attribute created.");
      setEditor(null);
      setEditing(null);
      await refreshAttributes();
    },
    onError: (error) => toast.error(errorText(error, "Could not create attribute.")),
  });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AttributePayload }) =>
      updateAdminAttribute(id, payload),
    onSuccess: async () => {
      toast.success("Attribute updated.");
      setEditor(null);
      setEditing(null);
      await refreshAttributes();
    },
    onError: (error) => toast.error(errorText(error, "Could not update attribute.")),
  });
  const remove = useMutation({
    mutationFn: deleteAdminAttribute,
    onSuccess: async () => {
      toast.success("Attribute deleted.");
      setDeleteTarget(null);
      await refreshAttributes();
    },
    onError: (error) => toast.error(errorText(error, "Could not delete attribute.")),
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  function startCreate() {
    setEditing(null);
    setEditor(emptyAttribute());
  }

  function startEdit(attribute: AdminAttribute) {
    setEditing(attribute);
    setEditor({
      name: attribute.name,
      values: attribute.values.join(", "),
      listing_type: attribute.listing_type,
      is_required: attribute.is_required,
      is_active: attribute.is_active,
    });
  }

  function submitAttribute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    const payload = attributePayload(editor);
    if (editing) update.mutate({ id: editing.id, payload });
    else create.mutate(payload);
  }

  const columns: DataTableColumn<AdminAttribute>[] = [
    {
      key: "name",
      header: "Attribute",
      primary: true,
      cell: (attribute) => (
        <div>
          <p className="font-medium">{attribute.name}</p>
          <p className="text-xs text-muted">{attribute.slug}</p>
        </div>
      ),
    },
    {
      key: "listing_type",
      header: "Applies to",
      cell: (attribute) => humanise(attribute.listing_type),
    },
    {
      key: "values",
      header: "Values",
      cell: (attribute) =>
        attribute.values.length ? (
          <span className="block max-w-sm whitespace-normal text-sm">
            {attribute.values.join(", ")}
          </span>
        ) : (
          <span className="text-muted">No predefined values</span>
        ),
    },
    {
      key: "required",
      header: "Required",
      cell: (attribute) => (
        <StatusPill status={attribute.is_required ? "required" : "optional"} />
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (attribute) => (
        <StatusPill status={attribute.is_active ? "active" : "inactive"} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (attribute) => (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="min-h-9 px-3 text-sm"
            onClick={() => startEdit(attribute)}
          >
            Edit
          </Button>
          <Button
            variant="tertiary"
            className="min-h-9 px-3 text-sm"
            onClick={() => setDeleteTarget(attribute)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold">Attributes</h2>
          <p className="text-sm text-muted">
            Manage shared product and service attributes and their selectable values.
          </p>
        </div>
        <Button onClick={startCreate}>Add attribute</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <TextInput
          aria-label="Search attributes"
          placeholder="Search attribute name"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <SelectDropdown
          aria-label="Filter attributes by listing type"
          value={listingType}
          onChange={(event) => setListingType(event.target.value)}
          options={[
            { label: "All listing types", value: "" },
            { label: "Product", value: "product" },
            { label: "Service", value: "service" },
            { label: "Both", value: "both" },
          ]}
        />
        <SelectDropdown
          aria-label="Filter attributes by status"
          value={activeFilter}
          onChange={(event) => setActiveFilter(event.target.value)}
          options={[
            { label: "All statuses", value: "" },
            { label: "Active", value: "true" },
            { label: "Inactive", value: "false" },
          ]}
        />
      </div>

      {editor ? (
        <section className="rounded-2xl border border-border bg-background p-4 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-lg font-bold">
                {editing ? "Edit attribute" : "Create attribute"}
              </h3>
              <p className="text-sm text-muted">
                Separate predefined values with commas or new lines.
              </p>
            </div>
            <Button
              variant="ghost"
              className="min-h-10 px-3"
              onClick={() => setEditor(null)}
            >
              Close
            </Button>
          </div>
          <form className="space-y-4" onSubmit={submitAttribute}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Name"
                required
                maxLength={100}
                value={editor.name}
                onChange={(event) =>
                  setEditor((current) =>
                    current ? { ...current, name: event.target.value } : current,
                  )
                }
              />
              <SelectDropdown
                label="Applies to"
                value={editor.listing_type}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          listing_type: event.target.value as AttributeListingType,
                        }
                      : current,
                  )
                }
                options={[
                  { label: "Products", value: "product" },
                  { label: "Services", value: "service" },
                  { label: "Both", value: "both" },
                ]}
              />
            </div>
            <TextArea
              label="Predefined values"
              rows={3}
              value={editor.values}
              onChange={(event) =>
                setEditor((current) =>
                  current ? { ...current, values: event.target.value } : current,
                )
              }
            />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Checkbox
                label="Required for listings"
                checked={editor.is_required}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, is_required: event.target.checked }
                      : current,
                  )
                }
              />
              <Checkbox
                label="Attribute is active"
                checked={editor.is_active}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, is_active: event.target.checked }
                      : current,
                  )
                }
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={create.isPending || update.isPending}>
                {editing ? "Save attribute" : "Create attribute"}
              </Button>
              <Button variant="outline" type="button" onClick={startCreate}>
                Cancel
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <DataTable
        caption="Global attributes"
        columns={columns}
        rows={attributesQuery.data ?? []}
        getRowKey={(attribute) => attribute.id}
        isLoading={attributesQuery.isFetching}
        error={attributesQuery.error ? "Attributes could not be loaded." : null}
        onRetry={() => void attributesQuery.refetch()}
        emptyMessage="No attributes match these filters."
      />

      {deleteTarget ? (
        <DeleteConfirmation
          title="Delete attribute?"
          message={`“${deleteTarget.name}” will be permanently deleted. This cannot be undone.`}
          loading={remove.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => remove.mutate(deleteTarget.id)}
        />
      ) : null}
    </div>
  );
}
