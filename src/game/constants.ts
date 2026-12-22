import type {
  AdventureGoal,
  BoardTheme,
  GemId,
  GemPalette,
  PieceShape,
  StoreProduct,
} from './types';

export const GRID_SIZE = 8;

// Distinct high-contrast jewel palette with unique engraved glyph shapes (100% color-blind safe)
export const GEM_PALETTES: Record<GemId, GemPalette> = {
  1: {
    id: 1,
    name: 'Ruby',
    base: '#E14458',
    light: '#FF8A98',
    dark: '#8E1E31',
    rim: '#FFC4CB',
    glyph: 'diamond',
  },
  2: {
    id: 2,
    name: 'Amber',
    base: '#E59A24',
    light: '#FFD074',
    dark: '#8F5707',
    rim: '#FFF0C2',
    glyph: 'hex',
  },
  3: {
    id: 3,
    name: 'Emerald',
    base: '#1CA976',
    light: '#74E8BC',
    dark: '#0C5C40',
    rim: '#C8FBE7',
    glyph: 'star',
  },
  4: {
    id: 4,
    name: 'Sapphire',
    base: '#2D7FE8',
    light: '#86BEFF',
    dark: '#14448C',
    rim: '#CBE3FF',
    glyph: 'drop',
  },
  5: {
    id: 5,
    name: 'Amethyst',
    base: '#8D5CE2',
    light: '#C6A6FF',
    dark: '#4F2896',
    rim: '#E7DAFF',
    glyph: 'triangle',
  },
  6: {
    id: 6,
    name: 'Turquoise',
    base: '#1E9EB5',
    light: '#7EE2F2',
    dark: '#0D5566',
    rim: '#CBF5FC',
    glyph: 'circle',
  },
  7: {
    id: 7,
    name: 'Citrine',
    base: '#D97236',
    light: '#FFAE7A',
    dark: '#873A11',
    rim: '#FFD9C0',
    glyph: 'crown',
  },
};

export const BOARD_THEMES: Record<string, BoardTheme> = {
  sapphire: {
    id: 'sapphire',
    name: 'Midnight Sapphire',
    description: 'Deep indigo stone tray with warm brass inlays',
    gemCost: 0,
    proIncluded: false,
    bgOuter: '#09101E',
    bgInner: '#13203A',
    boardFrame: '#16233E',
    boardFrameBorder: 'rgba(218, 178, 98, 0.34)',
    boardWell: '#0E172A',
    cellEmpty: '#1A2742',
    cellEmptyBorder: 'rgba(255, 255, 255, 0.05)',
    trayBg: 'rgba(18, 29, 51, 0.72)',
    trayBorder: 'rgba(218, 178, 98, 0.22)',
    accent: '#E8B647',
    accentText: '#1A1305',
  },
  marble: {
    id: 'marble',
    name: 'Slate & Ivory',
    description: 'Architectural charcoal marble with platinum seams',
    gemCost: 250,
    proIncluded: false,
    bgOuter: '#14171D',
    bgInner: '#242933',
    boardFrame: '#2A303C',
    boardFrameBorder: 'rgba(226, 232, 240, 0.26)',
    boardWell: '#181C24',
    cellEmpty: '#252B36',
    cellEmptyBorder: 'rgba(255, 255, 255, 0.06)',
    trayBg: 'rgba(34, 39, 49, 0.76)',
    trayBorder: 'rgba(226, 232, 240, 0.18)',
    accent: '#E2E8F0',
    accentText: '#0F172A',
  },
  emerald: {
    id: 'emerald',
    name: 'Jade Courtyard',
    description: 'Botanical dark malachite board with antique gold',
    gemCost: 400,
    proIncluded: false,
    bgOuter: '#081814',
    bgInner: '#112E26',
    boardFrame: '#13342B',
    boardFrameBorder: 'rgba(212, 175, 92, 0.36)',
    boardWell: '#0B201A',
    cellEmpty: '#15382E',
    cellEmptyBorder: 'rgba(255, 255, 255, 0.05)',
    trayBg: 'rgba(15, 42, 35, 0.74)',
    trayBorder: 'rgba(212, 175, 92, 0.24)',
    accent: '#D8B256',
    accentText: '#102018',
  },
  royal_gold: {
    id: 'royal_gold',
    name: 'Royal Obsidian',
    description: 'Exclusive PRO gilded obsidian frame with amber sheen',
    gemCost: 600,
    proIncluded: true,
    bgOuter: '#0C0A09',
    bgInner: '#1C1712',
    boardFrame: '#241D15',
    boardFrameBorder: 'rgba(245, 196, 86, 0.56)',
    boardWell: '#130F0B',
    cellEmpty: '#221B13',
    cellEmptyBorder: 'rgba(245, 196, 86, 0.08)',
    trayBg: 'rgba(28, 22, 16, 0.80)',
    trayBorder: 'rgba(245, 196, 86, 0.34)',
    accent: '#F5C456',
    accentText: '#1C1406',
  },
};

export const PIECE_SHAPES: PieceShape[] = [
  // Tier 1: Friendly builders
  { id: 'dot', cells: [[0, 0]], tier: 1 },
  { id: 'h2', cells: [[0, 0], [0, 1]], tier: 1 },
  { id: 'v2', cells: [[0, 0], [1, 0]], tier: 1 },
  { id: 'h3', cells: [[0, 0], [0, 1], [0, 2]], tier: 1 },
  { id: 'v3', cells: [[0, 0], [1, 0], [2, 0]], tier: 1 },
  { id: 'sq2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], tier: 1 },
  { id: 'c3_tl', cells: [[0, 0], [0, 1], [1, 0]], tier: 1 },
  { id: 'c3_tr', cells: [[0, 0], [0, 1], [1, 1]], tier: 1 },
  { id: 'c3_bl', cells: [[0, 0], [1, 0], [1, 1]], tier: 1 },
  { id: 'c3_br', cells: [[0, 1], [1, 0], [1, 1]], tier: 1 },

  // Tier 2: Satisfying tactical pieces
  { id: 'h4', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], tier: 2 },
  { id: 'v4', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], tier: 2 },
  { id: 't_up', cells: [[0, 1], [1, 0], [1, 1], [1, 2]], tier: 2 },
  { id: 't_dn', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], tier: 2 },
  { id: 't_lf', cells: [[0, 1], [1, 0], [1, 1], [2, 1]], tier: 2 },
  { id: 't_rt', cells: [[0, 0], [1, 0], [1, 1], [2, 0]], tier: 2 },
  { id: 'l4_a', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], tier: 2 },
  { id: 'l4_b', cells: [[0, 1], [1, 1], [2, 0], [2, 1]], tier: 2 },
  { id: 's4', cells: [[0, 1], [0, 2], [1, 0], [1, 1]], tier: 2 },
  { id: 'z4', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], tier: 2 },
  { id: 'rect23', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], tier: 2 },
  { id: 'rect32', cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], tier: 2 },

  // Tier 3: High-tension combo finishers
  { id: 'h5', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], tier: 3 },
  { id: 'v5', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], tier: 3 },
  { id: 'big_l_a', cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], tier: 3 },
  { id: 'big_l_b', cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], tier: 3 },
  { id: 'sq3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], tier: 3 },
  { id: 'diag2', cells: [[0, 0], [1, 1]], tier: 2 },
  { id: 'diag3', cells: [[0, 0], [1, 1], [2, 2]], tier: 3 },
];

export const DAILY_REWARDS = [
  { day: 1, coins: 80, gems: 15, label: '80 Coins + 15 Gems' },
  { day: 2, coins: 120, gems: 20, label: '120 Coins + 20 Gems' },
  { day: 3, coins: 150, gems: 25, booster: 'hammer' as const, label: '1 Hammer + 25 Gems' },
  { day: 4, coins: 200, gems: 35, label: '200 Coins + 35 Gems' },
  { day: 5, coins: 260, gems: 40, booster: 'shuffle' as const, label: '1 Shuffle + 40 Gems' },
  { day: 6, coins: 350, gems: 60, booster: 'beam' as const, label: '1 Beam + 60 Gems' },
  { day: 7, coins: 600, gems: 120, booster: 'beam' as const, label: 'Jackpot: 120 Gems + Beam' },
];

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'pro_pass',
    category: 'upgrade',
    title: 'Prism Drop PRO',
    subtitle: 'Remove all banner, video & interstitial ads forever. Includes Royal Obsidian skin, +500 Gems & 1 free Revive every run.',
    priceLabel: '$4.99',
    currency: 'usd',
    tag: 'One-Time',
    grants: {
      pro: true,
      gems: 500,
      coins: 500,
      boosters: { hammer: 2, beam: 2, shuffle: 2 },
      theme: 'royal_gold',
    },
  },
  {
    id: 'starter_bundle',
    category: 'upgrade',
    title: 'Starter Vault Bundle',
    subtitle: 'Best first-play boost: 400 Gems, 3 Hammers, 2 Prism Beams & 2 Shuffles.',
    priceLabel: '$1.99',
    currency: 'usd',
    tag: '80% Value',
    grants: {
      starter: true,
      gems: 400,
      coins: 300,
      boosters: { hammer: 3, beam: 2, shuffle: 2 },
    },
  },
  {
    id: 'gems_pouch',
    category: 'gems',
    title: 'Gem Pouch',
    subtitle: '120 Gems for quick revives & boosters',
    priceLabel: '$0.99',
    currency: 'usd',
    grants: { gems: 120 },
  },
  {
    id: 'gems_chest',
    category: 'gems',
    title: 'Gem Chest',
    subtitle: '700 Gems (includes 100 bonus gems)',
    priceLabel: '$4.99',
    currency: 'usd',
    tag: 'Popular',
    grants: { gems: 700 },
  },
  {
    id: 'gems_vault',
    category: 'gems',
    title: 'Artisan Vault',
    subtitle: '1,600 Gems (includes 400 bonus gems)',
    priceLabel: '$9.99',
    currency: 'usd',
    grants: { gems: 1600 },
  },
  {
    id: 'gems_crown',
    category: 'gems',
    title: 'Crown Cache',
    subtitle: '3,600 Gems + 2 Prism Beams',
    priceLabel: '$19.99',
    currency: 'usd',
    tag: 'Best Value',
    grants: { gems: 3600, boosters: { beam: 2 } },
  },
  {
    id: 'boost_hammer_3',
    category: 'boosters',
    title: 'Hammer Pack (×3)',
    subtitle: 'Shatter any single obstructing jewel',
    priceLabel: '90 Gems',
    currency: 'gems',
    gemPrice: 90,
    grants: { boosters: { hammer: 3 } },
  },
  {
    id: 'boost_beam_3',
    category: 'boosters',
    title: 'Prism Beam Pack (×3)',
    subtitle: 'Clear an entire row and column at once',
    priceLabel: '160 Gems',
    currency: 'gems',
    gemPrice: 160,
    grants: { boosters: { beam: 3 } },
  },
  {
    id: 'boost_shuffle_3',
    category: 'boosters',
    title: 'Shuffle Pack (×3)',
    subtitle: 'Deal 3 fresh guaranteed-playable pieces',
    priceLabel: '75 Gems',
    currency: 'gems',
    gemPrice: 75,
    grants: { boosters: { shuffle: 3 } },
  },
  {
    id: 'boost_all_combo',
    category: 'boosters',
    title: 'Master Kit',
    subtitle: '2 Hammers · 2 Beams · 2 Shuffles',
    priceLabel: '190 Gems',
    currency: 'gems',
    gemPrice: 190,
    tag: 'Save 20%',
    grants: { boosters: { hammer: 2, beam: 2, shuffle: 2 } },
  },
];

export const REVIVE_GEM_COST = 50;

export const BOOSTER_GEM_COST = {
  hammer: 35,
  beam: 60,
  shuffle: 30,
};

export function getAdventureGoal(level: number): AdventureGoal {
  const safeLevel = Math.max(1, Math.floor(level));
  const targetScore = 450 + (safeLevel - 1) * 280;
  const gemCycle: GemId[] = [1, 4, 3, 2, 5, 6, 7];
  const targetGemId = gemCycle[(safeLevel - 1) % gemCycle.length];
  const hasFrost = safeLevel >= 2;
  const targetFrostCount = hasFrost ? Math.min(18, 4 + Math.floor((safeLevel - 1) * 1.4)) : 0;
  const targetGemCount = Math.min(28, 10 + (safeLevel - 1) * 2);

  return {
    level: safeLevel,
    title: hasFrost ? `Crack ${targetFrostCount} Frost & Score` : `Collect ${targetGemCount} ${GEM_PALETTES[targetGemId].name}`,
    targetScore,
    targetGemId: hasFrost && safeLevel % 2 === 0 ? undefined : targetGemId,
    targetGemCount: hasFrost && safeLevel % 2 === 0 ? 0 : targetGemCount,
    targetFrostCount,
    rewardCoins: 60 + safeLevel * 20,
    rewardGems: 15 + Math.min(45, safeLevel * 3),
  };
}

export const ASSET_PATHS = {
  backdrop: '/src/assets/images/prism_backdrop_night_1797703244840.jpg',
  titleArt: '/src/assets/images/prism_title_art_1797703247066.jpg',
  proCrown: '/src/assets/images/prism_pro_crown_1797703247770.jpg',
};
