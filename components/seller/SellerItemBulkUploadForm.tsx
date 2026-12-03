"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AxiosError } from "axios";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { TextInput } from "@/components/common/TextInput";
import {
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
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkListingUploadResponse | null>(null);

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
      if (response.total_rows_detected > 0) {
        toast.success(
          `Upload accepted. ${response.total_rows_detected} data rows detected.`,
        );
      } else {
        toast.error("The workbook was accepted, but no data rows were detected.");
      }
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
          The import runs in the background; row-level processing errors are not
          returned by the current API.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 max-w-2xl space-y-5">
        <TextInput
          label="Excel file"
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(event) => {
            const selectedFile = event.target.files?.[0] ?? null;
            setFile(selectedFile);
            setError(
              selectedFile && !selectedFile.name.toLowerCase().endsWith(".xlsx")
                ? "The listing importer supports .xlsx files only."
                : null,
            );
            setResult(null);
          }}
          disabled={isUploading}
          helperText={
            file
              ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB`
              : "Excel workbook (.xlsx)"
          }
        />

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
              {result.total_rows_detected > 0
                ? "Upload accepted for processing"
                : "No data rows detected"}
            </p>
            <p className="text-muted">{result.message}</p>
            <p className="text-muted">
              {result.total_rows_detected} data rows · Status: {result.job_status}
            </p>
            {result.total_rows_detected > 0 && (
              <Link
                href="/seller/items"
                className="inline-flex min-h-10 items-center font-medium text-primary underline-offset-4 hover:underline"
              >
                View items
              </Link>
            )}
          </div>
        )}

        <Button
        hidden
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
