export interface RacketPhotoData {
  src400: string;
  src800: string;
  cutout: boolean;
  credit: string;
  page: string | null;
}

export type RacketPhotoSources = Pick<RacketPhotoData, "src400" | "src800" | "cutout">;

/** Keep the manifest URLs verbatim, including overrides and the 400-only fallback. */
export function photoSources(photo: RacketPhotoSources | null | undefined): RacketPhotoSources | null {
  if (!photo) return null;
  const { src400, src800, cutout } = photo;
  return { src400, src800, cutout };
}

export function formatImageCredit(credit: string): string {
  const trimmed = credit.trim();
  if (!trimmed) return "Image credit";
  return /^image\s*:/i.test(trimmed) ? trimmed : `Image: ${trimmed}`;
}
