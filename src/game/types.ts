export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export type GameMode = 'classic' | 'adventure';

export type BoosterType = 'hammer' | 'beam' | 'shuffle';

export type ThemeId = 'sapphire' | 'marble' | 'emerald' | 'royal_gold';

export type GemId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type GemGlyph =
  | 'diamond'
  | 'hex'
  | 'star'
  | 'drop'
  | 'triangle'
  | 'circle'
  | 'crown';

export interface GemPalette {
  id: GemId;
  name: string;
  base: string;
  light: string;
  dark: string;
  rim: string;
  glyph: GemGlyph;
}

export interface BoardTheme {
  id: ThemeId;
  name: string;
  description: string;
  gemCost: number;
  proIncluded: boolean;
  bgOuter: string;
  bgInner: string;
  boardFrame: string;
  boardFrameBorder: string;
  boardWell: string;
  cellEmpty: string;
  cellEmptyBorder: string;
  trayBg: string;
  trayBorder: string;
  accent: string;
  accentText: string;
}

export interface PieceShape {
  id: string;
  cells: Array<[number, number]>; // [row, col]
  tier: 1 | 2 | 3; // 1 easy, 2 standard, 3 tricky
}

export interface TrayPiece {
  uid: number;
  shape: PieceShape;
  gemId: GemId;
  placed: boolean;
  scaleAnim: number; // 0..1 pop-in
}

export interface CellData {
  gemId: GemId | 0;
  frost: number; // 0 = normal, 1 = frosted (Adventure mode)
  flash: number; // 0..1 placement/clear flash
}

export interface AdventureGoal {
  level: number;
  title: string;
  targetScore: number;
  targetGemId?: GemId;
  targetGemCount?: number;
  targetFrostCount?: number;
  rewardCoins: number;
  rewardGems: number;
}

export interface HudSnapshot {
  score: number;
  bestScore: number;
  combo: number;
  fever: number; // 0..100
  feverTurnsLeft: number;
  linesCleared: number;
  movesLeft?: number;
  mode: GameMode;
  level: number;
  goalScore: number;
  goalGemId?: GemId;
  goalGemCollected: number;
  goalGemTarget: number;
  goalFrostBroken: number;
  goalFrostTarget: number;
  activeBooster: BoosterType | null;
  revivedThisRun: boolean;
  lastRunCoins: number;
  lastRunStars: number;
  newBest: boolean;
  canContinue: boolean;
}

export interface PurchaseRecord {
  id: string;
  productId: string;
  label: string;
  price: string;
  timestamp: number;
}

export interface PlayerSave {
  bestScore: number;
  totalLinesCleared: number;
  highestCombo: number;
  totalGamesPlayed: number;
  adventureLevel: number;
  coins: number;
  gems: number;
  boosters: Record<BoosterType, number>;
  isPro: boolean;
  starterPurchased: boolean;
  unlockedThemes: ThemeId[];
  activeTheme: ThemeId;
  muted: boolean;
  dailyStreak: number;
  lastDailyClaimDate: string; // YYYY-MM-DD
  gamesSinceInterstitial: number;
  adsShownCount: number;
  adsPreventedByPro: number;
  purchases: PurchaseRecord[];
}

export type AdRewardKind =
  | 'revive'
  | 'double_coins'
  | 'free_coins'
  | 'booster_hammer'
  | 'booster_beam'
  | 'booster_shuffle';

export interface ActiveAdModal {
  type: 'rewarded' | 'interstitial';
  rewardKind?: AdRewardKind;
  title: string;
  rewardLabel?: string;
}

export interface StoreProduct {
  id: string;
  category: 'upgrade' | 'gems' | 'boosters';
  title: string;
  subtitle: string;
  priceLabel: string; // "$4.99" or "80 Gems"
  currency: 'usd' | 'gems';
  gemPrice?: number;
  tag?: string;
  grants: {
    pro?: boolean;
    starter?: boolean;
    gems?: number;
    coins?: number;
    boosters?: Partial<Record<BoosterType, number>>;
    theme?: ThemeId;
  };
}
