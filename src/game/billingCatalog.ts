// Shared Google Play Billing SKU catalog (pure data, zero DOM/image imports)

export interface PlaySkuDefinition {
  productId: string;
  sku: string;
  type: 'inapp_non_consumable' | 'inapp_consumable';
  title: string;
  fallbackPriceLabel: string;
}

export const PLAY_SKU_CATALOG: Record<string, PlaySkuDefinition> = {
  pro_pass: {
    productId: 'pro_pass',
    sku: 'prismdrop_pro_pass',
    type: 'inapp_non_consumable',
    title: 'Prism Drop PRO',
    fallbackPriceLabel: '$4.99',
  },
  starter_bundle: {
    productId: 'starter_bundle',
    sku: 'prismdrop_starter_bundle',
    type: 'inapp_non_consumable',
    title: 'Starter Vault Bundle',
    fallbackPriceLabel: '$1.99',
  },
  gems_pouch: {
    productId: 'gems_pouch',
    sku: 'prismdrop_gems_pouch_120',
    type: 'inapp_consumable',
    title: 'Gem Pouch',
    fallbackPriceLabel: '$0.99',
  },
  gems_chest: {
    productId: 'gems_chest',
    sku: 'prismdrop_gems_chest_700',
    type: 'inapp_consumable',
    title: 'Gem Chest',
    fallbackPriceLabel: '$4.99',
  },
  gems_vault: {
    productId: 'gems_vault',
    sku: 'prismdrop_gems_vault_1600',
    type: 'inapp_consumable',
    title: 'Artisan Vault',
    fallbackPriceLabel: '$9.99',
  },
  gems_crown: {
    productId: 'gems_crown',
    sku: 'prismdrop_gems_crown_3600',
    type: 'inapp_consumable',
    title: 'Crown Cache',
    fallbackPriceLabel: '$19.99',
  },
};

export const PLAY_SKU_BY_ID: Record<string, PlaySkuDefinition> = Object.values(
  PLAY_SKU_CATALOG
).reduce<Record<string, PlaySkuDefinition>>((acc, item) => {
  acc[item.sku] = item;
  return acc;
}, {});

export const ANDROID_PACKAGE_RE =
  /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;

export function buildPlayStoreAppUrl(packageName: string | undefined | null): string | null {
  const cleaned = (packageName ?? '').trim();
  if (!cleaned || !ANDROID_PACKAGE_RE.test(cleaned)) return null;
  return `https://play.google.com/store/apps/details?id=${encodeURIComponent(cleaned)}`;
}
