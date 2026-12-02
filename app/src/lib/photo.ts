export interface RacketPhotoData {
  src400: string;
  src800: string;
  cutout: boolean;
  credit: string;
  page: string | null;
}

export function formatImageCredit(credit: string): string {
  const trimmed = credit.trim();
  if (!trimmed) return "Image credit";
  return /^image\s*:/i.test(trimmed) ? trimmed : `Image: ${trimmed}`;
}
