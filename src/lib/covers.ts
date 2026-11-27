import heroLibraryHall from '../assets/images/hero_library_hall_1795768731516.jpg';
import coverFiction from '../assets/images/cover_literary_fiction_1795768731339.jpg';
import coverScience from '../assets/images/cover_science_cosmos_1795768731819.jpg';
import coverHistory from '../assets/images/cover_archipelago_history_1795768732229.jpg';
import coverComputing from '../assets/images/cover_computing_systems_1795768732647.jpg';
import type { CoverKey } from '../types';

export const HERO_LIBRARY_IMAGE = heroLibraryHall;

export const COVER_IMAGES: Record<CoverKey, string> = {
  fiction: coverFiction,
  science: coverScience,
  history: coverHistory,
  computing: coverComputing,
};

export function getCoverImage(coverKey: CoverKey): string {
  return COVER_IMAGES[coverKey] ?? coverFiction;
}
