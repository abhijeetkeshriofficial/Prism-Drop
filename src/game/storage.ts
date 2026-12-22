import type { PlayerSave } from './types';

const STORAGE_KEY = 'prism_drop_save_v1';

export function todayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_SAVE: PlayerSave = {
  bestScore: 0,
  totalLinesCleared: 0,
  highestCombo: 0,
  totalGamesPlayed: 0,
  adventureLevel: 1,
  coins: 120,
  gems: 100,
  boosters: {
    hammer: 2,
    beam: 1,
    shuffle: 2,
  },
  isPro: false,
  starterPurchased: false,
  unlockedThemes: ['sapphire'],
  activeTheme: 'sapphire',
  muted: false,
  dailyStreak: 0,
  lastDailyClaimDate: '',
  gamesSinceInterstitial: 0,
  adsShownCount: 0,
  adsPreventedByPro: 0,
  purchases: [],
};

export function loadSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, boosters: { ...DEFAULT_SAVE.boosters }, unlockedThemes: [...DEFAULT_SAVE.unlockedThemes], purchases: [] };
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      boosters: {
        ...DEFAULT_SAVE.boosters,
        ...(parsed.boosters ?? {}),
      },
      unlockedThemes: Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
        ? parsed.unlockedThemes
        : ['sapphire'],
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
    };
  } catch {
    return { ...DEFAULT_SAVE, boosters: { ...DEFAULT_SAVE.boosters }, unlockedThemes: [...DEFAULT_SAVE.unlockedThemes], purchases: [] };
  }
}

export function persistSave(save: PlayerSave): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues on restricted browsers
  }
}
