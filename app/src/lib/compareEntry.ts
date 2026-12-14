import { photoSources, type RacketPhotoSources } from "./photo";

export interface CompareEntry {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  photo: RacketPhotoSources | null;
}

// The tray is mounted on every route. Keep its projection separate from quiz and search code.
export function toCompareEntry({ id, brand, model, year, photo }: CompareEntry): CompareEntry {
  return { id, brand, model, year, photo: photoSources(photo) };
}
