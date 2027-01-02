"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  PackagePlus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { RadioGroup } from "@/components/common/Radio";
import SellerItemBulkUploadForm from "@/components/seller/SellerItemBulkUploadForm";
import SellerItemSingleForm from "@/components/seller/SellerItemSingleForm";
import {
  downloadSellerListingTemplate,
  fetchBulkSellerListingUpload,
  cancelAvilaRemainingImport,
  fetchGlobalAttributes,
  startAvilaRemainingImport,
  startAvilaAiEnrichment,
  type BulkListingUploadResponse,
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
import { getAuthSession } from "@/services/authSession";

type CreateMode = "single" | "bulk";
type DownloadMode = "template" | null;
const AVILA_JOB_STORAGE_KEY = "ayokah:avila-import-job-id";
const AVILA_JOB_STARTED_AT_STORAGE_KEY =
  "ayokah:avila-import-job-started-at";
const AVILA_AI_JOB_STORAGE_KEY = "ayokah:avila-ai-enrichment-job-id";
const AVILA_AI_JOB_STARTED_AT_STORAGE_KEY =
  "ayokah:avila-ai-enrichment-job-started-at";
const MAX_RESUMABLE_JOB_AGE_MS = 2 * 60 * 1000; // 2 minutes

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
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [avilaImporting, setAvilaImporting] = useState(false);
  const [avilaResult, setAvilaResult] =
    useState<BulkListingUploadResponse | null>(null);
  const [avilaError, setAvilaError] = useState<string | null>(null);
  const [avilaAiResult, setAvilaAiResult] =
    useState<BulkListingUploadResponse | null>(null);
  const [avilaAiError, setAvilaAiError] = useState<string | null>(null);
  const [avilaAiImporting, setAvilaAiImporting] = useState(false);

  useEffect(() => {
    const savedJobId = window.sessionStorage.getItem(AVILA_JOB_STORAGE_KEY);
    const savedStartedAt = Number(
      window.sessionStorage.getItem(AVILA_JOB_STARTED_AT_STORAGE_KEY),
    );
    const jobId = Number(savedJobId);
    if (
      !Number.isInteger(jobId) ||
      jobId <= 0 ||
      !Number.isFinite(savedStartedAt) ||
      savedStartedAt <= 0 ||
      Date.now() - savedStartedAt > MAX_RESUMABLE_JOB_AGE_MS
    ) {
      window.sessionStorage.removeItem(AVILA_JOB_STORAGE_KEY);
      window.sessionStorage.removeItem(AVILA_JOB_STARTED_AT_STORAGE_KEY);
      return;
    }

    let active = true;
    void fetchBulkSellerListingUpload(jobId)
      .then((result) => {
        if (!active) return;
        setAvilaResult(result);
        if (result.job_status !== "PROCESSING") {
          window.sessionStorage.removeItem(AVILA_JOB_STORAGE_KEY);
          window.sessionStorage.removeItem(AVILA_JOB_STARTED_AT_STORAGE_KEY);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          if (axios.isAxiosError(error) && error.response?.status === 404) {
            window.sessionStorage.removeItem(AVILA_JOB_STORAGE_KEY);
            window.sessionStorage.removeItem(AVILA_JOB_STARTED_AT_STORAGE_KEY);
          }
          setAvilaError(
            `Could not resume the Avila import: ${getErrorMessage(error)}`,
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const savedJobId = window.sessionStorage.getItem(AVILA_AI_JOB_STORAGE_KEY);
    const savedStartedAt = Number(
      window.sessionStorage.getItem(AVILA_AI_JOB_STARTED_AT_STORAGE_KEY),
    );
    const jobId = Number(savedJobId);
    if (
      !Number.isInteger(jobId) ||
      jobId <= 0 ||
      !Number.isFinite(savedStartedAt) ||
      savedStartedAt <= 0 ||
      Date.now() - savedStartedAt > MAX_RESUMABLE_JOB_AGE_MS
    ) {
      window.sessionStorage.removeItem(AVILA_AI_JOB_STORAGE_KEY);
      window.sessionStorage.removeItem(AVILA_AI_JOB_STARTED_AT_STORAGE_KEY);
      return;
    }
    let active = true;
    void fetchBulkSellerListingUpload(jobId)
      .then((result) => {
        if (active) setAvilaAiResult(result);
      })
      .catch((error: unknown) => {
        if (active) {
          setAvilaAiError(
            `Could not resume Avila AI enrichment: ${getErrorMessage(error)}`,
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getAuthSession()
      .then((session) => {
        if (active) setCurrentUserId(session?.user?.id ?? null);
      })
      .catch(() => {
        if (active) setCurrentUserId(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (
      !avilaResult ||
      avilaResult.job_status !== "PROCESSING"
    ) {
      return;
    }

    let active = true;
    let timeoutId: number;
    const poll = async () => {
      try {
        const latest = await fetchBulkSellerListingUpload(avilaResult.job_id);
        if (!active) return;
        setAvilaResult(latest);
        setAvilaError(null);
        if (latest.job_status === "PROCESSING") {
          timeoutId = window.setTimeout(poll, 1500);
          return;
        }
        window.sessionStorage.removeItem(AVILA_JOB_STORAGE_KEY);
        window.sessionStorage.removeItem(AVILA_JOB_STARTED_AT_STORAGE_KEY);
        if (latest.failure_count > 0) {
          toast.error(
            `${latest.success_count} items imported; ${latest.failure_count} rows need attention.`,
          );
        } else {
          toast.success(
            `${latest.success_count} remaining Avila items imported as inactive.`,
          );
        }
      } catch (error) {
        if (!active) return;
        setAvilaError(`Could not check import progress: ${getErrorMessage(error)}`);
        timeoutId = window.setTimeout(poll, 5000);
      }
    };

    timeoutId = window.setTimeout(poll, 1500);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [avilaResult]);

  useEffect(() => {
    if (
      !avilaAiResult ||
      avilaAiResult.job_status !== "PROCESSING"
    ) {
      return;
    }
    let active = true;
    let timeoutId: number;
    const poll = async () => {
      try {
        const latest = await fetchBulkSellerListingUpload(avilaAiResult.job_id);
        if (!active) return;
        setAvilaAiResult(latest);
        setAvilaAiError(null);
        if (latest.job_status === "PROCESSING") {
          timeoutId = window.setTimeout(poll, 1500);
          return;
        }
        window.sessionStorage.removeItem(AVILA_AI_JOB_STORAGE_KEY);
        window.sessionStorage.removeItem(AVILA_AI_JOB_STARTED_AT_STORAGE_KEY);
        if (latest.failure_count > 0) {
          toast.error(
            `${latest.success_count} items refined; ${latest.failure_count} rows need attention.`,
          );
        } else {
          toast.success(`${latest.success_count} Avila items refined.`);
        }
      } catch (error) {
        if (!active) return;
        setAvilaAiError(
          `Could not check AI progress: ${getErrorMessage(error)}`,
        );
        timeoutId = window.setTimeout(poll, 5000);
      }
    };
    timeoutId = window.setTimeout(poll, 1500);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [avilaAiResult]);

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
      const { blob, filename } = await downloadSellerListingTemplate();
      saveBlob(blob, filename);
      toast.success("Bulk upload template downloaded.");
    } catch (error) {
      const message = await getDownloadErrorMessage(error);
      setDownloadError(message);
      toast.error(message);
    } finally {
      setDownloadMode(null);
    }
  }

  async function handleAvilaImport() {
    setAvilaImporting(true);
    setAvilaError(null);
    setAvilaResult(null);
    try {
      const result = await startAvilaRemainingImport();
      window.sessionStorage.setItem(
        AVILA_JOB_STORAGE_KEY,
        String(result.job_id),
      );
      window.sessionStorage.setItem(
        AVILA_JOB_STARTED_AT_STORAGE_KEY,
        String(Date.now()),
      );
      setAvilaResult(result);
      toast.success(
        `Avila import started. ${result.total_rows_detected} remaining rows detected.`,
      );
    } catch (error) {
      const message = getErrorMessage(error);
      setAvilaError(message);
      toast.error(message);
    } finally {
      setAvilaImporting(false);
    }

  }

  async function handleAvilaCancel() {
    const jobId = avilaResult?.job_id;
    if (!jobId) return;
    setAvilaImporting(true);
    setAvilaError(null);
    try {
      const result = await cancelAvilaRemainingImport(jobId);
      setAvilaResult(result);
      if (result.job_status === "CANCELLED") {
        window.sessionStorage.removeItem(AVILA_JOB_STORAGE_KEY);
        window.sessionStorage.removeItem(AVILA_JOB_STARTED_AT_STORAGE_KEY);
      }

      toast.success("Cancellation requested.");
    } catch (error) {
      const message = getErrorMessage(error);
      setAvilaError(message);
      toast.error(message);
    } finally {
      setAvilaImporting(false);
    }
  }

  async function handleAvilaAiEnrichment() {
    setAvilaAiImporting(true);
    setAvilaAiError(null);
    try {
      const result = await startAvilaAiEnrichment();
      window.sessionStorage.setItem(
        AVILA_AI_JOB_STORAGE_KEY,
        String(result.job_id),
      );
      window.sessionStorage.setItem(
        AVILA_AI_JOB_STARTED_AT_STORAGE_KEY,
        String(Date.now()),
      );
      setAvilaAiResult(result);
      toast.success("Avila AI enrichment started.");
    } catch (error) {
      const message = getErrorMessage(error);
      setAvilaAiError(message);
      toast.error(message);
    } finally {
      setAvilaAiImporting(false);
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
        </div>

      </header>

      {currentUserId === 202 && (
        <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-lg font-semibold text-foreground">
                Import
              </h2>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {avilaResult?.job_status === "PROCESSING" && (
                  <Button
                    type="button"
                    variant="outline"
                    // disabled={
                    //   avilaImporting ||
                    //   avilaAiResult?.job_status === "PROCESSING" ||
                    //   avilaResult.cancel_requested === true
                    // }
                    onClick={() => void handleAvilaCancel()}
                    className="shrink-0 text-sm"
                  >
                    Cancel import
                  </Button>
                )}
              <Button
                type="button"
                variant="secondary"
                loading={avilaImporting}
                disabled={
                  avilaImporting ||
                  avilaAiResult?.job_status === "PROCESSING" ||
                  (avilaResult?.job_status === "PROCESSING" &&
                    avilaResult.current_step !== "Waiting for import worker.")
                }
                onClick={() => void handleAvilaImport()}
                className="shrink-0 text-sm"
              >
                <RefreshCw size={17} aria-hidden="true" />
                Import Avila items
              </Button>
              <Button
                type="button"
                variant="outline"
                loading={avilaAiImporting}
                disabled={
                  avilaAiImporting ||
                  avilaAiResult?.job_status === "PROCESSING" ||
                  avilaResult?.job_status === "PROCESSING"
                }
                onClick={() => void handleAvilaAiEnrichment()}
                className="shrink-0 text-sm"
              >
                <Sparkles size={17} aria-hidden="true" />
                AI refine Avila items
              </Button>
            </div>
          </div>
          {avilaError && (
            <p role="alert" className="mt-4 text-sm text-tertiary">
              {avilaError}
            </p>
          )}
          {avilaResult && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-border bg-background p-4 text-sm"
            >
              <p className="font-medium text-foreground">
                {avilaResult.job_status === "PROCESSING"
                  ? "Importing remaining Avila items"
                  : avilaResult.job_status === "CANCELLED"
                    ? "Avila import cancelled"
                  : avilaResult.job_status === "FAILED"
                    ? "Avila import finished with errors"
                    : avilaResult.job_status === "PARTIAL"
                      ? "Avila import finished with some row errors"
                      : "Avila import complete"}
              </p>
              <p className="mt-1 text-muted">
                {avilaResult.job_status === "PROCESSING"
                  ? `Processing ${avilaResult.total_rows_detected} rows.`
                  : `${avilaResult.total_rows_detected} rows · ${avilaResult.success_count} imported · ${avilaResult.failure_count} failed`}
              </p>
              {avilaResult.job_status === "PROCESSING" && (
                <div className="mt-4 space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-3 text-xs text-muted">
                      <span>{avilaResult.current_step ?? "Waiting for import worker."}</span>
                      <span>{avilaResult.progress_percent ?? 0}%</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Avila import progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={avilaResult.progress_percent ?? 0}
                      className="h-2 overflow-hidden rounded-full bg-primary/15"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-300"
                        style={{
                          width: `${avilaResult.progress_percent ?? 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  {(avilaResult.progress_log?.length ?? 0) > 0 && (
                    <div>
                      <p className="text-xs font-medium text-foreground">
                        Live activity
                      </p>
                      <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border bg-surface p-3 text-xs text-muted">
                        {[...(avilaResult.progress_log ?? [])]
                          .reverse()
                          .map((entry, index) => (
                          <li key={`${index}-${entry}`}>{entry}</li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              {avilaResult.errors.length > 0 && (
                <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto rounded-lg border border-border bg-surface p-3 text-muted">
                  {avilaResult.errors.map((error, index) => (
                    <li key={`${index}-${error}`}>{error}</li>
                  ))}
                </ul>
              )}
              {avilaAiError && (
                <p role="alert" className="mt-4 text-sm text-tertiary">
                  {avilaAiError}
                </p>
              )}
              {avilaAiResult && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-border bg-background p-4 text-sm"
                >
                  <p className="font-medium text-foreground">
                    {avilaAiResult.job_status === "PROCESSING"
                      ? "AI refining all Avila items"
                      : avilaAiResult.job_status === "FAILED"
                        ? "Avila AI enrichment finished with errors"
                        : avilaAiResult.job_status === "PARTIAL"
                          ? "Avila AI enrichment finished with some row errors"
                          : "Avila AI enrichment complete"}
                  </p>
                  <p className="mt-1 text-muted">
                    {avilaAiResult.job_status === "PROCESSING"
                      ? `Processed ${avilaAiResult.processed_rows ?? 0} of ${avilaAiResult.total_rows_detected} rows.`
                      : `${avilaAiResult.success_count} refined · ${avilaAiResult.failure_count} failed`}
                  </p>
                  {avilaAiResult.job_status === "PROCESSING" && (
                    <div className="mt-3 space-y-3">
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-3 text-xs text-muted">
                          <span>
                            {avilaAiResult.current_step ??
                              "Waiting for AI worker."}
                          </span>
                          <span>
                            {avilaAiResult.progress_percent ?? 0}%
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label="Avila AI refinement progress"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={
                            avilaAiResult.progress_percent ?? 0
                          }
                          className="h-2 overflow-hidden rounded-full bg-primary/15"
                        >
                          <div
                            className="h-full rounded-full bg-primary transition-[width] duration-300"
                            style={{
                              width: `${avilaAiResult.progress_percent ?? 0}%`,
                            }}
                          />
                        </div>
                      </div>
                      {(avilaAiResult.progress_log?.length ?? 0) > 0 && (
                        <div
                          className="text-xs text-muted"
                          aria-live="polite"
                        >
                          <p className="font-medium text-foreground">
                            Live activity
                          </p>
                          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border bg-surface p-3">
                            {[...(avilaAiResult.progress_log ?? [])]
                              .reverse()
                              .map((entry, index) => (
                                <li key={`${index}-${entry}`}>{entry}</li>
                              ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              {avilaResult.job_status !== "PROCESSING" &&
                avilaResult.success_count > 0 && (
                  <Link
                    href="/seller/items"
                    className="mt-3 inline-flex min-h-10 items-center font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Review imported items
                  </Link>
                )}
            </div>
          )}
        </section>
      )}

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
                  Download the sample workbook to prepare multiple items.
                </p>
              </div>
              <div className="mt-4 sm:mt-0 sm:min-w-80">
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
