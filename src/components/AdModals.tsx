import { useEffect, useState } from 'react';
import { Crown, Play, ShieldCheck, VolumeX, X } from 'lucide-react';
import type { ActiveAdModal } from '../game/types';

interface BannerAdBarProps {
  isPro: boolean;
  onRemoveAds: () => void;
}

const BANNER_COPY = [
  {
    title: 'Sky Forge Kingdoms',
    subtitle: 'Free Strategy RPG · 4.8★ on Play',
    cta: 'Install',
  },
  {
    title: 'Nordic Trail Run',
    subtitle: 'Endless Alpine Dash · Play Free',
    cta: 'Open',
  },
  {
    title: 'Cafe Match Studio',
    subtitle: 'Relaxing Puzzle · 10M+ Players',
    cta: 'Play',
  },
];

export function BannerAdBar({ isPro, onRemoveAds }: BannerAdBarProps) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (isPro) return;
    const t = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % BANNER_COPY.length);
    }, 9000);
    return () => window.clearInterval(t);
  }, [isPro]);

  // STRICT RULE: Zero ads ever show to PRO users
  if (isPro) return null;

  const creative = BANNER_COPY[idx];

  return (
    <div
      className="w-full h-10 shrink-0 bg-[#0A0F1D] border-t border-white/10 px-3 flex items-center justify-between gap-2 text-xs z-20"
      role="region"
      aria-label="Sponsored advertisement"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[10px] font-semibold tracking-wide text-amber-300/90 border border-amber-300/35 px-1.5 py-0.5 rounded shrink-0">
          Ad
        </span>
        <div className="min-w-0 truncate">
          <span className="font-semibold text-slate-200">{creative.title}</span>
          <span className="text-slate-400 hidden sm:inline"> · {creative.subtitle}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onRemoveAds}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Crown className="w-3 h-3" />
          <span>No Ads</span>
        </button>
      </div>
    </div>
  );
}

interface AdPlayerOverlayProps {
  ad: ActiveAdModal | null;
  isPro: boolean;
  onComplete: (ad: ActiveAdModal) => void;
  onClose: () => void;
  onUpgradePro: () => void;
}

export function AdPlayerOverlay({
  ad,
  isPro,
  onComplete,
  onClose,
  onUpgradePro,
}: AdPlayerOverlayProps) {
  const duration = ad?.type === 'rewarded' ? 5 : 3;
  const [remaining, setRemaining] = useState(duration);

  useEffect(() => {
    if (!ad || isPro) return;
    setRemaining(duration);
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [ad, duration, isPro]);

  // Double guard: NEVER render ads when user owns PRO
  if (!ad || isPro) return null;

  const progress = ((duration - remaining) / duration) * 100;
  const ready = remaining === 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/95 flex flex-col items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={ad.type === 'rewarded' ? 'Rewarded video ad' : 'Interstitial ad'}
    >
      {/* Top ad bar */}
      <div className="w-full max-w-md flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="border border-amber-300/40 text-amber-300 font-semibold px-1.5 py-0.5 rounded text-[10px]">
            Ad Preview
          </span>
          <span className="tabular-nums">
            {ready
              ? ad.type === 'rewarded'
                ? 'Reward ready'
                : 'Close available'
              : `${remaining}s remaining`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (ready) {
              if (ad.type === 'rewarded') onComplete(ad);
              else onClose();
            }
          }}
          disabled={!ready}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            ready
              ? 'bg-white text-slate-950 hover:bg-slate-200 cursor-pointer'
              : 'bg-white/10 text-slate-400 cursor-not-allowed'
          }`}
          aria-label={ready ? 'Close ad' : 'Wait to close ad'}
        >
          {ready ? (
            <>
              <X className="w-3.5 h-3.5" />
              <span>{ad.type === 'rewarded' ? 'Claim' : 'Close'}</span>
            </>
          ) : (
            <span className="tabular-nums">{remaining}s</span>
          )}
        </button>
      </div>

      {/* Simulated Mobile Video Creative */}
      <div className="w-full max-w-md rounded-2xl bg-[#111A2E] border border-white/10 overflow-hidden shadow-2xl">
        <div className="relative h-56 bg-gradient-to-br from-[#192848] via-[#13203B] to-[#0D1528] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center mb-4">
            <Play className="w-7 h-7 text-amber-300 fill-amber-300/30" />
          </div>
          <h3 className="font-display text-2xl font-bold text-white tracking-tight">
            {ad.type === 'rewarded' ? 'Sponsored Video Reward' : 'Sponsor Showcase'}
          </h3>
          <p className="text-sm text-slate-300 mt-1.5 max-w-xs">
            {ad.type === 'rewarded'
              ? `Finish watching to unlock: ${ad.rewardLabel ?? ad.title}`
              : 'Upgrade to Prism Drop PRO to skip all ads permanently.'}
          </p>

          <div className="absolute top-3 right-3 text-slate-400">
            <VolumeX className="w-4 h-4" />
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-1.5 w-full bg-white/10">
          <div
            className="h-full bg-amber-400 transition-[width] duration-700 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Actions */}
        <div className="p-4 flex flex-col gap-2.5">
          {ad.type === 'rewarded' && (
            <button
              type="button"
              disabled={!ready}
              onClick={() => onComplete(ad)}
              className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors ${
                ready
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed'
              }`}
            >
              {ready
                ? `Claim ${ad.rewardLabel ?? 'Reward'}`
                : `Unlocking reward in ${remaining}s...`}
            </button>
          )}

          <button
            type="button"
            onClick={onUpgradePro}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-amber-400/30 text-amber-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Remove All Ads Forever · Go PRO ($4.99)</span>
          </button>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 mt-4 text-center">
        Demo AdMob interstitial/rewarded slot · Replaced by native SDK on Play Store launch
      </p>
    </div>
  );
}
