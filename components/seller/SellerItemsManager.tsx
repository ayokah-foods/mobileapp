"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import SellerItemActionDialog, {
  type SellerItemActionSubmission,
} from "@/components/seller/SellerItemActionDialog";
import type { MediaUploadProgress } from "@/services/cloudinaryUploads";
import SellerItemsTable, {
  type SellerItemAction,
} from "@/components/seller/SellerItemsTable";
import { saveSellerGoogleProduct } from "@/services/googleMerchant";
import {
  saveSellerMetaCatalogProduct,
} from "@/services/metaCatalog";
import {
  deleteSellerListing,
  fetchGlobalAttributes,
  fetchSellerListings,
  patchSellerListing,
  uploadSellerListingImageFiles,
  uploadSellerListingVideo,
  updateSellerListingMedia,
  updateSellerListingAttributes,
  updateSellerListingStock,
  type UploadedSellerListingImage,
  type GlobalAttribute,
  type SellerListing,
  type SellerCatalogChannel,
  type SellerListingStatus,
} from "@/services/listings";

export type SellerItemsMode = "overview" | "items" | "stock" | "variants";

interface SellerItemsManagerProps {
  mode: SellerItemsMode;
}

const pageCopy: Record<
  SellerItemsMode,
  { heading: string; description: string }
> = {
  overview: {
    heading: "Your items",
    description: "A quick look at the latest items in your shop.",
  },
  items: {
    heading: "All items",
    description: "",
  },
  stock: {
    heading: "Stock management",
    description: "Keep listing quantities accurate and spot low stock.",
  },
  variants: {
    heading: "Item variations",
    description: "Manage type-specific options and prices for each item.",
  },
};

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) =>
          typeof item === "object" &&
          item !== null &&
          "msg" in item &&
          typeof item.msg === "string"
            ? item.msg
            : null,
        )
        .filter((message): message is string => message !== null);
      if (messages.length > 0) return messages.join(" ");
    }
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export default function SellerItemsManager({ mode }: SellerItemsManagerProps) {
  const isOverview = mode === "overview";
  const limit = 10;
  const [items, setItems] = useState<SellerListing[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [status, setStatus] = useState<SellerListingStatus | "">("");
  const [listingType, setListingType] = useState<"product" | "service" | "">("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeAction, setActiveAction] = useState<SellerItemAction | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savingCatalogChannel, setSavingCatalogChannel] = useState<{
    listingId: number;
    channel: SellerCatalogChannel;
  } | null>(null);
  const [uploadProgress, setUploadProgress] =
    useState<MediaUploadProgress | null>(null);
  const [uploadedMediaImages, setUploadedMediaImages] = useState<
    Map<File, UploadedSellerListingImage>
  >(() => new Map());
  const [attributes, setAttributes] = useState<GlobalAttribute[] | null>(null);
  const [attributesLoading, setAttributesLoading] = useState(false);
  const [attributesError, setAttributesError] = useState<string | null>(null);

  const offset = isOverview ? 0 : (page - 1) * limit;
  const copy = pageCopy[mode];

  useEffect(() => {
    const notice = sessionStorage.getItem("seller-item-create-notice");
    const noticeType = sessionStorage.getItem(
      "seller-item-create-notice-type",
    );
    if (!notice) return;

    sessionStorage.removeItem("seller-item-create-notice");
    sessionStorage.removeItem("seller-item-create-notice-type");
    if (noticeType === "error") {
      toast.error(notice, { duration: 10000 });
    } else {
      toast.success(notice);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchSellerListings(
      {
        limit,
        offset,
        search: isOverview ? undefined : searchTerm || undefined,
        status: isOverview || !status ? undefined : status,
        listingType: isOverview || !listingType ? undefined : listingType,
      },
      controller.signal,
    )
      .then((response) => {
        setItems(response.items);
        setTotal(response.total);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setItems([]);
          setTotal(0);
          setLoadError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [isOverview, listingType, offset, reloadKey, searchTerm, status]);

  useEffect(() => {
    if (isOverview) return;
    const timeoutId = window.setTimeout(() => setSearchTerm(search.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [isOverview, search]);

  const closeAction = useCallback(() => {
    setActiveAction(null);
    setUploadProgress(null);
    setUploadedMediaImages(new Map());
  }, []);

  async function loadAttributes() {
    if (attributes !== null) return;
    setAttributesLoading(true);
    setAttributesError(null);
    try {
      const loadedAttributes = await fetchGlobalAttributes();
      setAttributes(loadedAttributes.filter((attribute) => attribute.is_active));
    } catch (error) {
      const message = getErrorMessage(error);
      setAttributesError(message);
      toast.error(`Could not load variation options: ${message}`);
    } finally {
      setAttributesLoading(false);
    }
  }

  function openAction(action: SellerItemAction) {
    setUploadProgress(null);
    setUploadedMediaImages(new Map());
    setActiveAction(action);
    if (action.type === "variants" && attributes === null) {
      void loadAttributes();
    }
  }

  async function submitAction(submission: SellerItemActionSubmission) {
    if (!activeAction) return;

    setIsSaving(true);
    setUploadProgress(null);
    try {
      const listingId = activeAction.listing.id;
      if (submission.type === "edit") {
        await patchSellerListing(listingId, {
          ...submission.payload,
        });
        toast.success("Item updated.");
      } else if (submission.type === "media") {
        const newImageFiles = submission.images.flatMap((entry) =>
          entry.file ? [entry.file] : [],
        );
        const uploadedImages =
          newImageFiles.length > 0
            ? await uploadSellerListingImageFiles(newImageFiles, {
                uploadedImages: newImageFiles.map(
                  (file) => uploadedMediaImages.get(file) ?? null,
                ),
                onImageUploaded: (index, uploaded) => {
                  const file = newImageFiles[index];
                  if (file) {
                    setUploadedMediaImages((current) =>
                      new Map(current).set(file, uploaded),
                    );
                  }
                },
                onProgress: setUploadProgress,
              })
            : [];
        let nextUploadedImage = 0;
        const images = submission.images.map((entry) => {
          if (!entry.file) return entry.image;
          const uploaded = uploadedImages[nextUploadedImage++];
          return {
            ...entry.image,
            url: uploaded.url,
            public_id: uploaded.public_id,
          };
        });

        const uploadedVideo = submission.videoFile
          ? await uploadSellerListingVideo(listingId, submission.videoFile, {
              onProgress: setUploadProgress,
            })
          : null;
        await updateSellerListingMedia(listingId, {
          images,
          video_url: uploadedVideo?.url ?? submission.videoUrl,
          video_public_id:
            uploadedVideo?.public_id ?? submission.videoPublicId,
        });
        toast.success("Item media updated.");
      } else if (submission.type === "stock") {
        await updateSellerListingStock(
          listingId,
          submission.adjustment,
          submission.note ?? undefined,
        );
        toast.success("Stock updated.");
      } else if (submission.type === "variants") {
        await updateSellerListingAttributes(
          listingId,
          submission.attributes,
          submission.variant_prices,
        );
        toast.success("Variations updated.");
      } else {
        await deleteSellerListing(listingId);
        toast.success("Item deleted.");
      }

      setActiveAction(null);
      setUploadedMediaImages(new Map());
      if (submission.type === "delete" && items.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
      setIsLoading(true);
      setReloadKey((current) => current + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUploadProgress(null);
      setIsSaving(false);
    }
  }

  async function toggleCatalogChannel(
    listingId: number,
    channel: SellerCatalogChannel,
    enabled: boolean,
  ) {
    const listing =
      items.find((item) => item.id === listingId) ??
      (activeAction?.listing.id === listingId ? activeAction.listing : null);
    if (!listing) {
      throw new Error("The selected item is no longer available. Refresh and try again.");
    }

    setSavingCatalogChannel({ listingId, channel });
    try {
      let updates: Partial<SellerListing> = {};
      switch (channel) {
        case "google": {
          const updated = await saveSellerGoogleProduct(listingId, {
            google_enabled: enabled,
          });
          updates = {
            google_enabled: updated.google_enabled,
            google_status: updated.google_status,
          };
          break;
        }
        case "meta": {
          const updated = await saveSellerMetaCatalogProduct(listingId, {
            meta_enabled: enabled,
            brand: listing.meta_brand,
            gtin: listing.meta_gtin,
            mpn: listing.meta_mpn,
            condition: listing.meta_condition,
            google_product_category: listing.google_product_category,
            age_group: listing.age_group,
          });
          updates = {
            meta_enabled: updated.meta_enabled,
            meta_status: updated.meta_status,
            meta_brand: updated.brand,
            meta_gtin: updated.gtin,
            meta_mpn: updated.mpn,
            meta_condition: updated.condition,
            google_product_category: updated.google_product_category,
            age_group: updated.age_group,
          };
          break;
        }
      }

      const applyUpdates = (current: SellerListing) =>
        current.id === listingId ? { ...current, ...updates } : current;
      setItems((current) => current.map(applyUpdates));
      setActiveAction((current) =>
        current?.listing.id === listingId
          ? {
              ...current,
              listing: { ...current.listing, ...updates },
            }
          : current,
      );
      toast.success(
        `${channel[0]?.toUpperCase()}${channel.slice(1)} selection updated.`,
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    } finally {
      setSavingCatalogChannel(null);
    }
  }

  return (
    <>
      <SellerItemsTable
        mode={mode}
        heading={copy.heading}
        description={copy.description}
        items={items}
        total={total}
        limit={limit}
        page={page}
        isLoading={isLoading}
        error={loadError}
        search={search}
        status={status}
        listingType={listingType}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
          setIsLoading(value.trim() !== searchTerm);
        }}
        onStatusChange={(value) => {
          setStatus(value);
          setPage(1);
          setIsLoading(true);
        }}
        onTypeChange={(value) => {
          setListingType(value);
          setPage(1);
          setIsLoading(true);
        }}
        onPageChange={(nextPage) => {
          setPage(nextPage);
          setIsLoading(true);
        }}
        onRetry={() => {
          setLoadError(null);
          setIsLoading(true);
          setReloadKey((current) => current + 1);
        }}
        onAction={openAction}
        savingCatalogChannel={savingCatalogChannel}
        onCatalogToggle={toggleCatalogChannel}
      />
      {activeAction && (
        <SellerItemActionDialog
          key={`${activeAction.type}-${activeAction.listing.id}`}
          action={activeAction}
          attributes={attributes}
          attributesLoading={attributesLoading}
          attributesError={attributesError}
          isSaving={isSaving}
          uploadProgress={uploadProgress}
          onClose={closeAction}
          onSubmit={submitAction}
          savingCatalogChannel={
            savingCatalogChannel?.listingId === activeAction.listing.id
              ? savingCatalogChannel.channel
              : null
          }
          onCatalogToggle={toggleCatalogChannel}
        />
      )}
    </>
  );
}
