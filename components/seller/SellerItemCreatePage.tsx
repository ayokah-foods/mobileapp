"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { ArrowDownToLine, ArrowLeft, Download, PackagePlus } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { RadioGroup } from "@/components/common/Radio";
import SellerItemBulkUploadForm from "@/components/seller/SellerItemBulkUploadForm";
import SellerItemSingleForm from "@/components/seller/SellerItemSingleForm";
import {
  downloadSellerListingTemplate,
  downloadSellerListingsExport,
  fetchGlobalAttributes,
  type GlobalAttribute,
} from "@/services/listings";
import {
  fetchRootCategories,
  type RootCategory,
} from "@/services/categories";
import {
  getMySellerShop,
  type SellerShopResponse,
} from "@/services/sellerOnboarding";

type CreateMode = "single" | "bulk";
type DownloadMode = "template" | "export" | null;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "The request failed. Please try again.";
}

async function getDownloadErrorMessage(error: unknown): Promise<string> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const body: unknown = JSON.parse(await error.response.data.text());
      if (
        typeof body === "object" &&
        body !== null &&
        "detail" in body &&
        typeof body.detail === "string"
      ) {
        return body.detail;
      }
    } catch {
      return "The file could not be downloaded. Please try again.";
    }
  }
  return getErrorMessage(error);
}

function saveBlob(blob: Blob, filename: string) {
  if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") {
    throw new Error("File downloads are not available in this environment.");
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default function SellerItemCreatePage() {
  const [mode, setMode] = useState<CreateMode>("single");
  const [shop, setShop] = useState<SellerShopResponse | null>(null);
  const [shopLoading, setShopLoading] = useState(true);
  const [shopError, setShopError] = useState<string | null>(null);
  const [shopRetryKey, setShopRetryKey] = useState(0);
  const [categories, setCategories] = useState<RootCategory[]>([]);
  const [attributes, setAttributes] = useState<GlobalAttribute[]>([]);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [attributeError, setAttributeError] = useState<string | null>(null);
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [metadataRetryKey, setMetadataRetryKey] = useState(0);
  const [downloadMode, setDownloadMode] = useState<DownloadMode>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMySellerShop()
      .then((response) => {
        if (active) {
          setShop(response);
          setShopError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setShopError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setShopLoading(false);
      });

    return () => {
      active = false;
    };
  }, [shopRetryKey]);

  useEffect(() => {
    const controller = new AbortController();
    fetchGlobalAttributes(controller.signal)
      .then((items) =>
        setAttributes(items.filter((attribute) => attribute.is_active)),
      )
      .then(() => setAttributeError(null))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setAttributes([]);
          setAttributeError(getErrorMessage(error));
        }
      });
    return () => controller.abort();
  }, [metadataRetryKey]);

  useEffect(() => {
    if (!shop) return;
    const controller = new AbortController();
    Promise.resolve(fetchRootCategories(controller.signal, shop.shop_type))
      .then((categoryResult) => {
        if (controller.signal.aborted) return;
        setCategories(categoryResult);
        setCategoryError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategories([]);
          setCategoryError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setMetadataLoading(false);
      });

    return () => controller.abort();
  }, [metadataRetryKey, shop]);

  async function handleDownloadTemplate() {
    setDownloadMode("template");
    setDownloadError(null);
    try {
      const blob = await downloadSellerListingTemplate();
      saveBlob(blob, "ayokah_bulk_upload_template.xlsx");
      toast.success("Bulk upload template downloaded.");
    } catch (error) {
      const message = await getDownloadErrorMessage(error);
      setDownloadError(message);
      toast.error(message);
    } finally {
      setDownloadMode(null);
    }
  }

  async function handleDownloadExport() {
    setDownloadMode("export");
    setDownloadError(null);
    try {
      const { blob, filename } = await downloadSellerListingsExport();
      saveBlob(blob, filename);
      toast.success("Your item export is ready.");
    } catch (error) {
      const message = await getDownloadErrorMessage(error);
      setDownloadError(message);
      toast.error(message);
    } finally {
      setDownloadMode(null);
    }
  }

  function retryShop() {
    setShopLoading(true);
    setShopError(null);
    setShopRetryKey((current) => current + 1);
  }

  function retryMetadata() {
    setMetadataLoading(true);
    setMetadataRetryKey((current) => current + 1);
  }

  if (shopLoading || (shop && metadataLoading)) {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-border bg-background p-10 text-center text-sm text-muted"
      >
        Loading your shop details and item options…
      </section>
    );
  }

  if (!shop || shopError) {
    return (
      <section className="rounded-2xl border border-border bg-background p-6 text-center">
        <p role="alert" className="text-sm text-tertiary">
          {shopError ?? "Your shop details could not be loaded."}
        </p>
        <Button type="button" className="mt-4" onClick={retryShop}>
          Try again
        </Button>
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">
      <Link
        href="/seller/items"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Back to items
      </Link>

      <header className="flex flex-col gap-5 rounded-2xl border border-border bg-background p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <PackagePlus size={21} aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold text-foreground">
                Add new item
              </h1>
              <p className="mt-1 text-sm text-muted">
                {shop.shop_type === "product"
                  ? "Add a product to your shop."
                  : "Add a service to your shop."}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted">
            Your shop is set up for{" "}
            <span className="font-medium capitalize text-foreground">
              {shop.shop_type}s
            </span>
            . The item type and available fields follow your shop setup.
          </p>
        </div>

      </header>

      {categoryError && (
        <p role="alert" className="rounded-xl border border-tertiary/30 bg-background p-4 text-sm text-tertiary">
          Categories could not be loaded: {categoryError}
          <button
            type="button"
            onClick={retryMetadata}
            className="ml-2 font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </p>
      )}
      {attributeError && (
        <p role="alert" className="rounded-xl border border-tertiary/30 bg-background p-4 text-sm text-tertiary">
          Color and size options could not be loaded: {attributeError}
          <button
            type="button"
            onClick={retryMetadata}
            className="ml-2 font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </p>
      )}

      <section className="rounded-2xl border border-border bg-background p-4 sm:p-6">
        <RadioGroup
          name="listing-create-mode"
          label="Choose how to add items"
          value={mode}
          onChange={(value) => setMode(value as CreateMode)}
          className="gap-3 sm:flex-row sm:gap-8"
          options={[
            {
              value: "single",
              label: "Single item",
              description: "Fill in the details for one new item.",
            },
            {
              value: "bulk",
              label: "Bulk upload",
              description: "Import multiple items from an Excel workbook.",
            },
          ]}
        />
      </section>

      {mode === "single" ? (
        <SellerItemSingleForm
          shop={shop}
          categories={categories}
          attributes={attributes}
        />
      ) : (
        <>
          <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
            <div className="sm:flex sm:items-center sm:justify-between sm:gap-6">
              <div className="max-w-xl">
                <h2 className="text-lg font-semibold text-foreground">
                  Bulk upload tools
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Download the sample workbook to prepare multiple items, or
                  export your current shop listings.
                </p>
              </div>
              <div className="mt-4 grid gap-2 sm:mt-0 sm:min-w-80 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  loading={downloadMode === "template"}
                  disabled={downloadMode !== null}
                  onClick={() => void handleDownloadTemplate()}
                  className="text-sm"
                >
                  <Download size={17} aria-hidden="true" />
                  Download sample
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  loading={downloadMode === "export"}
                  disabled={downloadMode !== null}
                  onClick={() => void handleDownloadExport()}
                  className="text-sm"
                >
                  <ArrowDownToLine size={17} aria-hidden="true" />
                  Export items
                </Button>
              </div>
            </div>
            {downloadError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-tertiary/30 bg-background p-3 text-sm text-tertiary"
              >
                {downloadError}
              </p>
            )}
          </section>
          <SellerItemBulkUploadForm />
        </>
      )}
    </div>
  );
}
