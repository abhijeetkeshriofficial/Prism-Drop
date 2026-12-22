import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Gem,
  Hammer,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Shuffle,
  X,
  Zap,
} from 'lucide-react';
import type { BillingStatus } from '../game/billing';
import { PLAY_SKU_CATALOG } from '../game/billingCatalog';
import { ASSET_PATHS, BOARD_THEMES, STORE_PRODUCTS } from '../game/constants';
import type { PlayerSave, StoreProduct, ThemeId } from '../game/types';

interface StoreModalProps {
  open: boolean;
  initialTab?: 'upgrade' | 'gems' | 'boosters' | 'themes';
  save: PlayerSave;
  billingStatus: BillingStatus;
  purchasingProductId: string | null;
  playRedirectProduct: StoreProduct | null;
  onDismissPlayRedirect: () => void;
  onClose: () => void;
  onPurchaseProduct: (product: StoreProduct) => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onBuyTheme: (themeId: ThemeId) => void;
  onRestorePurchases: () => void;
  onWatchAdForCoins: () => void;
  onClaimProBonusCoins: () => void;
}

export function StoreModal({
  open,
  initialTab = 'upgrade',
  save,
  billingStatus,
  purchasingProductId,
  playRedirectProduct,
  onDismissPlayRedirect,
  onClose,
  onPurchaseProduct,
  onSelectTheme,
  onBuyTheme,
  onRestorePurchases,
  onWatchAdForCoins,
  onClaimProBonusCoins,
}: StoreModalProps) {
  const [tab, setTab] = useState<'upgrade' | 'gems' | 'boosters' | 'themes'>(initialTab);
  const [crownError, setCrownError] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setCopiedSku(false);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const isPlayNative = billingStatus.environment !== 'web_browser';

  const getDisplayPrice = (product: StoreProduct) => {
    if (product.currency === 'gems') return product.priceLabel;
    return billingStatus.localizedPrices[product.id] ?? product.priceLabel;
  };

  const tabs: Array<{ id: typeof tab; label: string }> = [
    { id: 'upgrade', label: 'PRO' },
    { id: 'gems', label: 'Gems' },
    { id: 'boosters', label: 'Boosters' },
    { id: 'themes', label: 'Themes' },
  ];

  const handleProductClick = (product: StoreProduct) => {
    if (purchasingProductId) return;
    if (product.grants.pro && save.isPro) return;
    if (product.grants.starter && save.starterPurchased) return;
    onPurchaseProduct(product);
  };

  const handleCopySku = async (sku: string) => {
    try {
      await navigator.clipboard.writeText(sku);
      setCopiedSku(true);
      window.setTimeout(() => setCopiedSku(false), 1800);
    } catch {
      setCopiedSku(false);
    }
  };

  const redirectSkuDef = playRedirectProduct
    ? PLAY_SKU_CATALOG[playRedirectProduct.id]
    : undefined;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#050811]/85 flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Prism Drop Store"
    >
      <div className="relative w-full max-w-lg max-h-[88vh] rounded-2xl bg-[#111A2E] border border-white/12 shadow-2xl flex flex-col overflow-hidden animate-modal-pop">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/8 shrink-0">
          <div>
            <h2 className="font-display text-xl font-bold text-white leading-tight">Store</h2>
            <p className="text-xs text-slate-400">
              {save.gems.toLocaleString()} Gems · {save.coins.toLocaleString()} Coins
              {save.isPro ? ' · PRO Active' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
            aria-label="Close store"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Billing connection notice */}
        {!isPlayNative && (
          <div className="mx-5 mt-3 rounded-xl bg-amber-400/10 border border-amber-400/25 px-3 py-2 flex items-start gap-2 text-[11px] text-amber-100/90 shrink-0">
            <AlertCircle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Real-money purchases never auto-unlock in a web browser. They require Google Play Billing inside the installed Android app and server-side receipt verification.
            </span>
          </div>
        )}

        {/* Segmented Tabs */}
        <div className="px-5 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0B1222]">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="modal-scroll px-5 pb-5 pt-2 flex flex-col gap-3 flex-1">
          {tab === 'upgrade' && (
            <>
              {/* Hero PRO Card */}
              <div className="rounded-2xl bg-gradient-to-br from-[#231D14] via-[#1B1822] to-[#111A2E] border border-amber-400/40 p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#1A150E] border border-amber-400/35 shrink-0 flex items-center justify-center">
                    {!crownError ? (
                      <img
                        src={ASSET_PATHS.proCrown}
                        alt="Prism Drop PRO Crown"
                        referrerPolicy="no-referrer"
                        onError={() => setCrownError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Crown className="w-8 h-8 text-amber-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-white leading-tight">
                      Prism Drop PRO
                    </h3>
                    <p className="text-xs text-amber-200/90 mt-0.5">
                      One-time Google Play purchase · Lifetime Ad-Free
                    </p>
                  </div>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-200">
                  <li className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Zero banner & video ads forever</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Gem className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>+500 Gems & 500 Coins bonus</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Exclusive Royal Obsidian theme</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>1 free instant Revive every run</span>
                  </li>
                </ul>

                {save.isPro ? (
                  <div className="w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-sm font-semibold flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>PRO Active · All Ads Permanently Removed</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={purchasingProductId !== null}
                    onClick={() => handleProductClick(STORE_PRODUCTS[0])}
                    className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {purchasingProductId === STORE_PRODUCTS[0].id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Opening Google Play...</span>
                      </>
                    ) : (
                      <span>
                        Buy on Google Play · {getDisplayPrice(STORE_PRODUCTS[0])}
                      </span>
                    )}
                  </button>
                )}
              </div>

              {/* Starter Bundle */}
              {(() => {
                const starter = STORE_PRODUCTS[1];
                const busy = purchasingProductId === starter.id;
                return (
                  <div className="rounded-xl bg-[#162138] border border-white/10 p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-amber-300 font-medium">80% Value · One-Time</p>
                      <h4 className="font-display text-base font-bold text-white">
                        {starter.title}
                      </h4>
                      <p className="text-xs text-slate-300 mt-0.5">{starter.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      disabled={save.starterPurchased || purchasingProductId !== null}
                      onClick={() => handleProductClick(starter)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                        save.starterPurchased
                          ? 'bg-white/10 text-slate-400 cursor-not-allowed'
                          : 'bg-white text-slate-950 hover:bg-amber-100 cursor-pointer disabled:opacity-60'
                      }`}
                    >
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{save.starterPurchased ? 'Owned' : getDisplayPrice(starter)}</span>
                    </button>
                  </div>
                );
              })()}

              {/* Free reward row */}
              <div className="rounded-xl bg-[#0D1629] border border-white/8 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-white">
                    {save.isPro ? 'PRO Instant Coin Gift' : 'Watch Ad for Free Coins'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {save.isPro
                      ? 'Claim +60 Coins instantly with no video ad'
                      : 'Short 5s video · Instant +60 Coins'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={save.isPro ? onClaimProBonusCoins : onWatchAdForCoins}
                  className="px-3.5 py-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {save.isPro ? <Crown className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{save.isPro ? 'Claim +60' : 'Watch +60'}</span>
                </button>
              </div>
            </>
          )}

          {tab === 'gems' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STORE_PRODUCTS.filter((p) => p.category === 'gems').map((product) => {
                const busy = purchasingProductId === product.id;
                return (
                  <div
                    key={product.id}
                    className="rounded-xl bg-[#162138] border border-white/10 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <Gem className="w-5 h-5 text-sky-300" />
                        {product.tag && (
                          <span className="text-[11px] font-medium text-amber-300">
                            {product.tag}
                          </span>
                        )}
                      </div>
                      <h4 className="font-display text-base font-bold text-white">
                        {product.title}
                      </h4>
                      <p className="text-xs text-slate-300 mt-0.5">{product.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      disabled={purchasingProductId !== null}
                      onClick={() => handleProductClick(product)}
                      className="w-full py-2.5 rounded-lg bg-white hover:bg-amber-100 disabled:opacity-60 text-slate-950 text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{getDisplayPrice(product)}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'boosters' && (
            <div className="flex flex-col gap-2.5">
              {STORE_PRODUCTS.filter((p) => p.category === 'boosters').map((product) => {
                const canAfford = save.gems >= (product.gemPrice ?? 0);
                const icon = product.id.includes('hammer') ? (
                  <Hammer className="w-5 h-5 text-amber-300" />
                ) : product.id.includes('beam') ? (
                  <Zap className="w-5 h-5 text-sky-300" />
                ) : (
                  <Shuffle className="w-5 h-5 text-emerald-300" />
                );
                return (
                  <div
                    key={product.id}
                    className="rounded-xl bg-[#162138] border border-white/10 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#0B1222] flex items-center justify-center shrink-0">
                        {icon}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display text-sm font-bold text-white">
                          {product.title}
                        </h4>
                        <p className="text-xs text-slate-300 truncate">{product.subtitle}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleProductClick(product)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                          : 'bg-white/10 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {product.priceLabel}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'themes' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.values(BOARD_THEMES).map((theme) => {
                const owned =
                  save.unlockedThemes.includes(theme.id) ||
                  (theme.proIncluded && save.isPro);
                const active = save.activeTheme === theme.id;
                return (
                  <div
                    key={theme.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-[#1A2742] border-amber-400/60'
                        : 'bg-[#162138] border-white/10'
                    }`}
                  >
                    <div>
                      <div
                        className="h-12 rounded-lg mb-2.5 border flex items-center justify-center gap-1.5"
                        style={{
                          background: `linear-gradient(135deg, ${theme.boardFrame}, ${theme.boardWell})`,
                          borderColor: theme.boardFrameBorder,
                        }}
                      >
                        <span
                          className="w-5 h-5 rounded"
                          style={{ background: theme.accent }}
                        />
                        <span
                          className="w-5 h-5 rounded"
                          style={{ background: theme.cellEmpty }}
                        />
                        <span
                          className="w-5 h-5 rounded"
                          style={{ background: theme.accent, opacity: 0.5 }}
                        />
                      </div>
                      <h4 className="font-display text-sm font-bold text-white">
                        {theme.name}
                      </h4>
                      <p className="text-xs text-slate-300 mt-0.5">{theme.description}</p>
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onSelectTheme(theme.id)}
                        className={`w-full py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                            : 'bg-white text-slate-950 hover:bg-slate-200'
                        }`}
                      >
                        {active ? 'Equipped' : 'Equip'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={save.gems < theme.gemCost}
                        onClick={() => onBuyTheme(theme.id)}
                        className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                          save.gems >= theme.gemCost
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-white/10 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {theme.proIncluded ? 'PRO or ' : ''}
                        {theme.gemCost} Gems
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer Restore & Billing State */}
          <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2 text-xs text-slate-400">
            <button
              type="button"
              onClick={onRestorePurchases}
              className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Restore Purchases</span>
            </button>
            <span className="truncate">
              {isPlayNative
                ? billingStatus.serverVerificationReady
                  ? 'Google Play Verified'
                  : 'Play Billing Connected'
                : 'Google Play App Required'}
            </span>
          </div>
        </div>

        {/* Google Play Checkout Required Sheet (never grants items without real payment) */}
        {playRedirectProduct && (
          <div className="absolute inset-0 z-50 bg-[#050811]/85 flex items-end justify-center p-3 animate-fade-in">
            <div className="w-full rounded-2xl bg-[#162138] border border-amber-400/35 p-5 shadow-2xl animate-sheet-rise flex flex-col gap-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-amber-300">
                    Google Play Payment Required
                  </p>
                  <h3 className="font-display text-lg font-bold text-white mt-0.5">
                    {playRedirectProduct.title}
                  </h3>
                </div>
                <span className="font-display text-xl font-bold text-white tabular-nums shrink-0">
                  {getDisplayPrice(playRedirectProduct)}
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                This purchase was <span className="font-semibold text-white">not unlocked</span> because standard web browsers cannot charge Google Play Billing directly. Install and open Prism Drop from Google Play on Android to complete payment securely.
              </p>

              {redirectSkuDef && (
                <div className="rounded-xl bg-[#0D1629] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="text-slate-400">Play Console SKU: </span>
                    <span className="font-mono text-slate-100">{redirectSkuDef.sku}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopySku(redirectSkuDef.sku)}
                    className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/8 hover:bg-white/15 text-slate-200 shrink-0 cursor-pointer"
                  >
                    {copiedSku ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-300" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {!billingStatus.serverVerificationReady && (
                <p className="text-[11px] text-amber-200/85">
                  Server setup note: configure <span className="font-mono">GOOGLE_PLAY_PACKAGE_NAME</span> and <span className="font-mono">GOOGLE_PLAY_SERVICE_ACCOUNT_JSON</span> in environment secrets to verify live receipts.
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onDismissPlayRedirect}
                  className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Close
                </button>
                {billingStatus.playStoreUrl ? (
                  <a
                    href={billingStatus.playStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-[1.5] py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>Open Google Play</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <div className="flex-[1.5] py-3 px-3 rounded-xl bg-white/8 text-slate-300 text-xs font-medium text-center">
                    Set <span className="font-mono">VITE_PLAY_STORE_PACKAGE_NAME</span> to enable Play Store link
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
