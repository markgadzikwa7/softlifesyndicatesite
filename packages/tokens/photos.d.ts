export type PhotoKey = 'social' | 'fitness' | 'fashion' | 'auto' | 'wellness' | 'travel' | 'celebrate' | 'major' | 'friends' | 'dining' | 'couple' | 'wine' | 'winelands';
export interface Photo { id: string; alt: string; credit: string; page: string; focus: 'center' | 'top' }
export const photos: Record<PhotoKey, Photo>;
export function photoUrl(key: PhotoKey, w: number, h?: number): string;
export function photoSrcset(key: PhotoKey, ratio: number, widths?: number[]): string;
