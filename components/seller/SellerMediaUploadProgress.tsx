import type { MediaUploadProgress } from "@/services/cloudinaryUploads";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface SellerMediaUploadProgressProps {
  progress: MediaUploadProgress;
  description?: string;
}

export default function SellerMediaUploadProgress({
  progress,
  description = "Uploads run one at a time for mobile connections. Keep this page open; completed files stay ready if you need to retry.",
}: SellerMediaUploadProgressProps) {
  const transferPercent = progress.transfer?.percent ?? null;
  const overallPercent =
    (progress.stage === "uploading" || progress.stage === "processing") &&
    transferPercent !== null
      ? ((progress.completedFiles + transferPercent / 100) /
          progress.totalFiles) *
        100
      : (progress.completedFiles / progress.totalFiles) * 100;
  const stageLabel =
    progress.stage === "preparing"
      ? "Preparing"
      : progress.stage === "processing"
        ? "Processing"
        : progress.stage === "complete"
          ? "Ready"
          : "Uploading";

  return (
    <div
      className="space-y-2 rounded-xl border border-border bg-surface p-3"
    >
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span
          role="status"
          aria-live="polite"
          className="font-medium text-foreground"
        >
          {stageLabel} {progress.label.toLowerCase()} {progress.currentFile} of{" "}
          {progress.totalFiles}
        </span>
        <span aria-live="off" className="text-muted">
          {progress.transfer ? (
            <>
              {formatBytes(progress.transfer.loadedBytes)}
              {progress.transfer.totalBytes !== null
                ? ` of ${formatBytes(progress.transfer.totalBytes)}`
                : " uploaded"}
              {transferPercent !== null
                ? ` (${Math.round(transferPercent)}%)`
                : ""}
            </>
          ) : (
            `${progress.completedFiles} of ${progress.totalFiles} ready`
          )}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${progress.label} upload progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(overallPercent)}
        className="h-2 overflow-hidden rounded-full bg-background"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${overallPercent}%` }}
        />
      </div>
      <p className="text-xs leading-5 text-muted">{description}</p>
    </div>
  );
}
