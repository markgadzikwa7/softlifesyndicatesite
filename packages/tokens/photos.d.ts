export type PhotoKey = 'fitness' | 'fashion' | 'auto' | 'wellness' | 'travel' | 'major' | 'phone' | 'safari' | 'car' | 'friends' | 'dining' | 'couple' | 'wine' | 'winelands';
/** Unsplash photo (`id` + `page`) or self-hosted illustration (`local`). */
export interface Photo { id?: string; local?: string; widths?: number[]; wm?: string; license?: string; licenseUrl?: string; alt: string; credit: string; page?: string; focus: 'center' | 'top' }
export const photos: Record<PhotoKey, Photo>;
export function photoUrl(key: PhotoKey, w: number, h?: number): string;
export function photoSrcset(key: PhotoKey, ratio: number, widths?: number[]): string;
