"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AxiosError } from "axios";
import { FileSpreadsheet, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import {
  fetchBulkSellerListingUpload,
  uploadBulkSellerListings,
  type BulkListingUploadResponse,
} from "@/services/listings";

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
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
  return "The workbook could not be uploaded. Please try again.";
}

export default function SellerItemBulkUploadForm() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkListingUploadResponse | null>(null);
  const jobId = result?.job_id;
  const jobStatus = result?.job_status;

  useEffect(() => {
    if (!jobId || jobStatus !== "PROCESSING") return;

    let active = true;
    let timeoutId: number;
    const poll = async () => {
      try {
        const latest = await fetchBulkSellerListingUpload(jobId);
        if (!active) return;
        setResult(latest);
        setError(null);
        if (latest.job_status === "PROCESSING") {
          timeoutId = window.setTimeout(poll, 1500);
          return;
        }

        if (latest.failure_count > 0) {
          toast.error(
            `${latest.success_count} items imported; ${latest.failure_count} rows need attention.`,
          );
        } else {
          toast.success(
            `${latest.success_count} items imported as inactive. Add an image in Edit before activating.`,
          );
        }
      } catch (pollError) {
        if (!active) return;
        setError(`Could not check import progress: ${getErrorMessage(pollError)}`);
        timeoutId = window.setTimeout(poll, 5000);
      }
    };

    timeoutId = window.setTimeout(poll, 1500);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [jobId, jobStatus]);

  function handleFileChange(selectedFile: File | null) {
    setFile(selectedFile);
    setError(
      selectedFile && !selectedFile.name.toLowerCase().endsWith(".xlsx")
        ? "The listing importer supports .xlsx files only."
        : null,
    );
    setResult(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose an .xlsx workbook to upload.");
      return;
    }

    setIsUploading(true);
    setError(null);
    setResult(null);
    try {
      const response = await uploadBulkSellerListings(file);
      setResult(response);
      toast.success(
        `Import started. ${response.total_rows_detected} data rows detected.`,
      );
    } catch (uploadError) {
      const message = getErrorMessage(uploadError);
      setError(message);
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-background p-5 sm:p-7">
      <div className="max-w-2xl">
        <h2 className="text-lg font-semibold text-foreground">
          Upload an Excel workbook
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Use the sample template, fill in your items, then upload the{" "}
          <code className="rounded bg-surface px-1.5 py-0.5">.xlsx</code> file.
          Enter prices in your local currency; the currency column defaults to
          your shop currency when blank, and prices are converted to GBP on
          import. The importer reports row-level errors when processing
          finishes. Every imported item starts inactive. You can leave
          image_url blank, then add an image in Edit before setting that item
          to Active.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 max-w-2xl space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="seller-bulk-listings-file"
            className="block text-sm font-medium text-foreground"
          >
            Excel file
          </label>
          <input
            ref={fileInputRef}
            id="seller-bulk-listings-file"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) =>
              handleFileChange(event.target.files?.[0] ?? null)
            }
            disabled={isUploading}
            className="sr-only"
          />
          <div className="relative">
            <label
              htmlFor="seller-bulk-listings-file"
              className={`flex min-h-28 cursor-pointer items-center gap-4 rounded-2xl border border-dashed p-5 transition-colors ${
                isUploading
                  ? "cursor-not-allowed border-border bg-surface opacity-60"
                  : "border-primary/40 bg-primary/5 pr-14 hover:border-primary hover:bg-primary/10"
              }`}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-sm">
                {file ? (
                  <FileSpreadsheet size={20} aria-hidden="true" />
                ) : (
                  <Upload size={20} aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {file ? file.name : "Choose an Excel workbook"}
                </span>
                <span className="mt-1 block text-xs text-muted">
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(1)} MB · .xlsx`
                    : "Select a .xlsx file to upload"}
                </span>
              </span>
            </label>
            {file && !isUploading && (
              <button
                type="button"
                aria-label="Remove selected workbook"
                onClick={() => {
                  handleFileChange(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-background hover:text-foreground"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-tertiary/30 p-3 text-sm text-tertiary">
            {error}
          </p>
        )}

        {result && (
          <div
            role="status"
            className="space-y-2 rounded-xl border border-border bg-surface p-4 text-sm"
          >
            <p className="font-medium text-foreground">
              {result.job_status === "PROCESSING"
                ? "Importing your items"
                : result.job_status === "FAILED"
                  ? "Import finished with errors"
                  : result.job_status === "PARTIAL"
                    ? "Import finished with some row errors"
                    : "Import complete"}
            </p>
            {result.job_status === "PROCESSING" ? (
              <>
                <p className="text-muted">
                    Processing {result.total_rows_detected} rows. Row results will
                    appear when the import finishes.
                </p>
                <div
                    role="progressbar"
                    aria-label="Bulk listing import progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuetext={`Processing ${result.total_rows_detected} rows`}
                    className="h-2 overflow-hidden rounded-full bg-primary/15"
                >
                    <div className="h-full w-1/3 rounded-full bg-primary motion-safe:animate-[ayokah-bulk-upload-progress_1.5s_ease-in-out_infinite] motion-reduce:animate-none" />
                </div>
              </>
            ) : (
              <>
                <p className="text-muted">{result.message}</p>
                <p className="text-muted">
                    {result.total_rows_detected} data rows ·{" "}
                    {result.success_count} imported · {result.failure_count} failed
                </p>
              </>
            )}
            {result.job_status !== "PROCESSING" && result.success_count > 0 && (
              <p className="font-medium text-foreground">
                Imported items are inactive. Add an image in Edit before
                setting an item to Active.
              </p>
            )}
            {result.errors.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="font-medium text-tertiary">
                  Rows that need attention
                </p>
                <ul className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-border bg-background p-3 text-muted">
                  {result.errors.map((rowError, index) => (
                    <li key={`${index}-${rowError}`}>{rowError}</li>
                  ))}
                </ul>
              </div>
            )}
            {result.job_status !== "PROCESSING" && (
              <Link
                href="/seller/items"
                className="inline-flex min-h-10 items-center font-medium text-primary underline-offset-4 hover:underline"
              >
                Review imported items
              </Link>
            )}
          </div>
        )}

        <Button
          type="submit"
          loading={isUploading}
          disabled={!file || !!error || isUploading}
        >
          Upload items
        </Button>
      </form>
    </section>
  );
}
