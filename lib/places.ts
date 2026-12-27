import districtsRaw from '@/data/locations.json';
export type District = {
  id: string; name: string; county: string; parent?: string; game: { x: number; y: number };
  total: number; stats: Record<string, number>; topCategories: { name: string; count: number }[];
  highlights?: Record<string, string[] | undefined>; missions?: string[];
};
export const districts = districtsRaw as unknown as District[];
