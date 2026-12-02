export function cloudinaryThumbnail(
  url: string | null | undefined,
  width: number,
  quality = "auto:eco",
): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (
      parsed.hostname !== "res.cloudinary.com" ||
      !parsed.pathname.includes("/upload/")
    ) {
      return url;
    }
    const transformation = `c_fill,w_${width},q_${quality},f_auto`;
    parsed.pathname = parsed.pathname.replace(
      "/upload/",
      `/upload/${transformation}/`,
    );
    return parsed.toString();
  } catch {
    return url;
  }
}
