import { buildPlayStoreAppUrl, PLAY_SKU_CATALOG } from './billingCatalog';

// Official Digital Goods API (Google Play Billing via TWA / Chrome Android)
interface DigitalGoodsItemDetails {
  itemId: string;
  title?: string;
  description?: string;
  price?: {
    currency: string;
    value: string;
  };
}

interface DigitalGoodsPurchaseDetails {
  itemId: string;
  purchaseToken: string;
}

interface DigitalGoodsService {
  getDetails: (itemIds: string[]) => Promise<DigitalGoodsItemDetails[]>;
  listPurchases: () => Promise<DigitalGoodsPurchaseDetails[]>;
  consume?: (purchaseToken: string) => Promise<void>;
}

interface AndroidBillingBridge {
  purchase: (sku: string) => Promise<string | { purchaseToken?: string; sku?: string; error?: string }>;
  restorePurchases?: () => Promise<Array<{ sku: string; purchaseToken: string }>>;
  getLocalizedPrices?: (skusJson: string) => Promise<string>;
}

declare global {
  interface Window {
    getDigitalGoodsService?: (serviceProvider: string) => Promise<DigitalGoodsService>;
    AndroidBilling?: AndroidBillingBridge;
  }
}

export type BillingEnvironment = 'play_digital_goods' | 'android_bridge' | 'web_browser';

export interface BillingStatus {
  environment: BillingEnvironment;
  serverVerificationReady: boolean;
  playStoreUrl: string | null;
  localizedPrices: Record<string, string>; // keyed by productId
}

export interface PurchaseOutcome {
  ok: boolean;
  requiresPlayApp?: boolean;
  canceled?: boolean;
  error?: string;
  orderId?: string;
  sku?: string;
  productId?: string;
}

export interface RestoreOutcome {
  ok: boolean;
  requiresPlayApp?: boolean;
  restoredProductIds: string[];
  error?: string;
}

const GOOGLE_PLAY_BILLING_METHOD = 'https://play.google.com/billing';

let cachedService: DigitalGoodsService | null = null;

async function getDigitalGoodsServiceSafe(): Promise<DigitalGoodsService | null> {
  if (typeof window === 'undefined' || typeof window.getDigitalGoodsService !== 'function') {
    return null;
  }
  if (cachedService) return cachedService;
  try {
    const svc = await window.getDigitalGoodsService(GOOGLE_PLAY_BILLING_METHOD);
    cachedService = svc;
    return svc;
  } catch {
    return null;
  }
}

export async function fetchBillingStatus(): Promise<BillingStatus> {
  let serverVerificationReady = false;
  let serverPlayStoreUrl: string | null = null;

  try {
    const res = await fetch('/api/billing/status', { method: 'GET' });
    if (res.ok) {
      const data = (await res.json()) as {
        serverVerificationReady?: boolean;
        playStoreUrl?: string | null;
      };
      serverVerificationReady = Boolean(data.serverVerificationReady);
      serverPlayStoreUrl = typeof data.playStoreUrl === 'string' ? data.playStoreUrl : null;
    }
  } catch {
    serverVerificationReady = false;
  }

  const envPlayUrl = buildPlayStoreAppUrl(import.meta.env.VITE_PLAY_STORE_PACKAGE_NAME);
  const playStoreUrl = envPlayUrl ?? serverPlayStoreUrl;

  const localizedPrices: Record<string, string> = {};
  const skus = Object.values(PLAY_SKU_CATALOG).map((p) => p.sku);

  // Check native Android bridge first (Capacitor / Kotlin WebView wrapper)
  if (typeof window !== 'undefined' && window.AndroidBilling) {
    try {
      if (typeof window.AndroidBilling.getLocalizedPrices === 'function') {
        const raw = await window.AndroidBilling.getLocalizedPrices(JSON.stringify(skus));
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const def of Object.values(PLAY_SKU_CATALOG)) {
          if (typeof parsed[def.sku] === 'string' && parsed[def.sku]) {
            localizedPrices[def.productId] = parsed[def.sku];
          }
        }
      }
    } catch {
      // Fallback to catalog display prices
    }
    return {
      environment: 'android_bridge',
      serverVerificationReady,
      playStoreUrl,
      localizedPrices,
    };
  }

  // Check official Google Play Digital Goods API (Installed TWA from Play Store)
  const svc = await getDigitalGoodsServiceSafe();
  if (svc) {
    try {
      const details = await svc.getDetails(skus);
      for (const detail of details) {
        const match = Object.values(PLAY_SKU_CATALOG).find((d) => d.sku === detail.itemId);
        if (match && detail.price?.currency && detail.price?.value) {
          try {
            localizedPrices[match.productId] = new Intl.NumberFormat(undefined, {
              style: 'currency',
              currency: detail.price.currency,
            }).format(Number(detail.price.value));
          } catch {
            localizedPrices[match.productId] = `${detail.price.currency} ${detail.price.value}`;
          }
        }
      }
    } catch {
      // Keep fallback labels
    }
    return {
      environment: 'play_digital_goods',
      serverVerificationReady,
      playStoreUrl,
      localizedPrices,
    };
  }

  return {
    environment: 'web_browser',
    serverVerificationReady,
    playStoreUrl,
    localizedPrices,
  };
}

async function verifyPurchaseWithServer(sku: string, purchaseToken: string): Promise<PurchaseOutcome> {
  try {
    const res = await fetch('/api/billing/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku, purchaseToken }),
    });
    const data = (await res.json()) as {
      verified?: boolean;
      error?: string;
      orderId?: string;
      productId?: string;
      sku?: string;
    };
    if (!res.ok || !data.verified) {
      return {
        ok: false,
        error: data.error ?? 'Server could not verify this Google Play purchase.',
      };
    }
    return {
      ok: true,
      orderId: data.orderId,
      productId: data.productId,
      sku: data.sku,
    };
  } catch {
    return {
      ok: false,
      error: 'Network error while verifying purchase with the server.',
    };
  }
}

export async function startRealPlayPurchase(productId: string): Promise<PurchaseOutcome> {
  const def = PLAY_SKU_CATALOG[productId];
  if (!def) {
    return { ok: false, error: 'This product is not configured in Google Play.' };
  }

  // Path 1: Native Android BillingClient bridge
  if (typeof window !== 'undefined' && window.AndroidBilling) {
    try {
      const raw = await window.AndroidBilling.purchase(def.sku);
      const parsed =
        typeof raw === 'string'
          ? (JSON.parse(raw) as { purchaseToken?: string; error?: string })
          : raw;
      if (!parsed?.purchaseToken) {
        return {
          ok: false,
          canceled: !parsed?.error,
          error: parsed?.error ?? 'Purchase was canceled on Google Play.',
        };
      }
      return await verifyPurchaseWithServer(def.sku, parsed.purchaseToken);
    } catch {
      return {
        ok: false,
        canceled: true,
        error: 'Google Play purchase was canceled or failed to launch.',
      };
    }
  }

  // Path 2: Official Digital Goods API + Payment Request API (TWA from Google Play)
  const svc = await getDigitalGoodsServiceSafe();
  if (svc && typeof window.PaymentRequest === 'function') {
    try {
      const details = await svc.getDetails([def.sku]);
      const item = details[0];
      if (!item?.price) {
        return {
          ok: false,
          error: `Product "${def.sku}" was not found in Google Play Console.`,
        };
      }

      const request = new PaymentRequest(
        [
          {
            supportedMethods: GOOGLE_PLAY_BILLING_METHOD,
            data: { sku: def.sku },
          },
        ],
        {
          total: {
            label: item.title || def.title,
            amount: {
              currency: item.price.currency,
              value: item.price.value,
            },
          },
        }
      );

      const response = await request.show();
      const responseDetails = response.details as { purchaseToken?: string } | undefined;
      const purchaseToken = responseDetails?.purchaseToken;

      if (!purchaseToken) {
        await response.complete('fail');
        return { ok: false, error: 'Google Play did not return a purchase token.' };
      }

      const verification = await verifyPurchaseWithServer(def.sku, purchaseToken);
      if (!verification.ok) {
        await response.complete('fail');
        return verification;
      }

      await response.complete('success');
      if (def.type === 'inapp_consumable' && typeof svc.consume === 'function') {
        try {
          await svc.consume(purchaseToken);
        } catch {
          // Server already consumed via Android Publisher API
        }
      }
      return verification;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const canceled = /abort|cancel/i.test(msg);
      return {
        ok: false,
        canceled,
        error: canceled
          ? 'Payment canceled.'
          : 'Google Play Store checkout could not be completed on this device.',
      };
    }
  }

  // Path 3: Standard web browser — NEVER fake or confirm payment!
  return {
    ok: false,
    requiresPlayApp: true,
    error:
      'Real Google Play payments can only be completed inside the installed Android app from Google Play.',
  };
}

export async function restoreRealPlayPurchases(): Promise<RestoreOutcome> {
  let rawPurchases: Array<{ sku: string; purchaseToken: string }> = [];

  if (
    typeof window !== 'undefined' &&
    window.AndroidBilling &&
    typeof window.AndroidBilling.restorePurchases === 'function'
  ) {
    try {
      rawPurchases = await window.AndroidBilling.restorePurchases();
    } catch {
      return { ok: false, restoredProductIds: [], error: 'Failed to query Google Play purchases.' };
    }
  } else {
    const svc = await getDigitalGoodsServiceSafe();
    if (!svc) {
      return {
        ok: false,
        requiresPlayApp: true,
        restoredProductIds: [],
        error: 'Open Prism Drop from Google Play on Android to restore real purchases.',
      };
    }
    try {
      const list = await svc.listPurchases();
      rawPurchases = list.map((p) => ({ sku: p.itemId, purchaseToken: p.purchaseToken }));
    } catch {
      return { ok: false, restoredProductIds: [], error: 'Could not reach Google Play purchase history.' };
    }
  }

  if (rawPurchases.length === 0) {
    return {
      ok: true,
      restoredProductIds: [],
      error: 'No prior Google Play purchases found for this account.',
    };
  }

  try {
    const res = await fetch('/api/billing/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ purchases: rawPurchases }),
    });
    const data = (await res.json()) as {
      verified?: boolean;
      restored?: Array<{ productId: string }>;
      error?: string;
    };
    if (!res.ok || !data.verified) {
      return {
        ok: false,
        restoredProductIds: [],
        error: data.error ?? 'Could not verify restored purchases.',
      };
    }
    return {
      ok: true,
      restoredProductIds: (data.restored ?? []).map((r) => r.productId),
      error: data.error,
    };
  } catch {
    return {
      ok: false,
      restoredProductIds: [],
      error: 'Network error while verifying restored purchases.',
    };
  }
}
