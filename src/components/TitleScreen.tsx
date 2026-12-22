import { useState } from 'react';
import {
  Crown,
  Gift,
  Play,
  ShieldCheck,
  ShoppingBag,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSET_PATHS } from '../game/constants';
import { todayDateString } from '../game/storage';
import type { GameMode, PlayerSave } from '../game/types';

interface TitleScreenProps {
  save: PlayerSave;
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onOpenStore: (tab?: 'upgrade' | 'gems' | 'boosters' | 'themes') => void;
  onOpenDaily: () => void;
  onOpenStats: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  save,
  selectedMode,
  onSelectMode,
  onStart,
  onOpenStore,
  onOpenDaily,
  onOpenStats,
  onToggleMute,
}: TitleScreenProps) {
  const [heroErr, setHeroErr] = useState(false);
  const dailyReady = save.lastDailyClaimDate !== todayDateString();

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-[#09101E]">
      {/* Key-Art Full-Viewport Backdrop */}
      {!heroErr ? (
        <img
          src={ASSET_PATHS.titleArt}
          alt="Prism Drop jewel blocks key art"
          referrerPolicy="no-referrer"
          onError={() => setHeroErr(true)}
          className="absolute inset-0 w-full h-full object-cover object-center sm:object-right"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#13203A] via-[#0B1222] to-[#080D18]" />
      )}

      {/* Measured Scrim for Guaranteed WCAG AA Text Legibility */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#070D1A]/95 via-[#070D1A]/78 to-[#070D1A]/35"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#070D1A]/95 via-transparent to-[#070D1A]/45"
        aria-hidden="true"
      />

      {/* Top quiet utility bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-4 sm:px-8 sm:pt-6">
        <div className="flex items-center gap-3 text-xs font-medium text-slate-200 tabular-nums">
          <span>Best {save.bestScore.toLocaleString()}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>{save.gems.toLocaleString()} Gems</span>
          <span aria-hidden="true" className="text-slate-500 hidden sm:inline">·</span>
          <span className="hidden sm:inline">{save.coins.toLocaleString()} Coins</span>
        </div>

        <div className="flex items-center gap-2">
          {save.isPro ? (
            <button
              type="button"
              onClick={() => onOpenStore('upgrade')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-semibold cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>PRO Ad-Free</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenStore('upgrade')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/18 hover:bg-amber-400/28 border border-amber-400/45 text-amber-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Remove Ads</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            className="w-9 h-9 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
            aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Center Left Hero Title Lockup & Controls */}
      <div className="relative z-10 flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 max-w-xl">
        {/* Bespoke SVG Title Lockup */}
        <div className="mb-5">
          <svg
            viewBox="0 0 360 112"
            className="w-64 sm:w-80 lg:w-96 h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)]"
            role="img"
            aria-label="Prism Drop"
          >
            <defs>
              <linearGradient id="prismGemA" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFE08A" />
                <stop offset="50%" stopColor="#E59A24" />
                <stop offset="100%" stopColor="#9A5B08" />
              </linearGradient>
              <linearGradient id="prismGemB" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF9AA8" />
                <stop offset="100%" stopColor="#C82841" />
              </linearGradient>
              <linearGradient id="prismGemC" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8EC5FF" />
                <stop offset="100%" stopColor="#1D5FC2" />
              </linearGradient>
              <linearGradient id="titleMetal" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="65%" stopColor="#E6EDF7" />
                <stop offset="100%" stopColor="#B8C7DE" />
              </linearGradient>
              <linearGradient id="titleGold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFE9A8" />
                <stop offset="100%" stopColor="#E0A12B" />
              </linearGradient>
            </defs>

            {/* Faceted Prism Mark */}
            <g transform="translate(8, 12)">
              <polygon points="34,0 64,20 52,60 16,60 4,20" fill="url(#prismGemC)" opacity="0.95" />
              <polygon points="34,0 64,20 34,36" fill="url(#prismGemA)" />
              <polygon points="4,20 34,0 34,36" fill="url(#prismGemB)" />
              <polygon points="16,60 34,36 52,60" fill="#FFE08A" opacity="0.88" />
              <polygon points="4,20 34,36 16,60" fill="#1C54AC" opacity="0.7" />
              <polygon points="34,0 64,20 52,60 16,60 4,20" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
            </g>

            {/* Wordmark */}
            <text
              x="86"
              y="55"
              fontFamily="Outfit, system-ui, sans-serif"
              fontSize="48"
              fontWeight="800"
              letterSpacing="-1.2"
              fill="url(#titleMetal)"
            >
              PRISM
            </text>
            <text
              x="88"
              y="98"
              fontFamily="Outfit, system-ui, sans-serif"
              fontSize="40"
              fontWeight="800"
              letterSpacing="5.5"
              fill="url(#titleGold)"
            >
              DROP
            </text>
          </svg>
        </div>

        <p className="text-sm sm:text-base text-slate-300 max-w-sm leading-relaxed mb-6">
          Place faceted jewel blocks, chain combo clears, and ignite Prism Fever across Endless and Adventure levels.
        </p>

        {/* Mode Segmented Selector */}
        <div className="inline-flex p-1 rounded-xl bg-[#0D1629]/90 border border-white/10 mb-4 self-start">
          <button
            type="button"
            onClick={() => onSelectMode('classic')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              selectedMode === 'classic'
                ? 'bg-white text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Classic Endless
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('adventure')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              selectedMode === 'adventure'
                ? 'bg-white text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Adventure Lv. {save.adventureLevel}
          </button>
        </div>

        {/* Primary Play CTA */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-sm">
          <button
            type="button"
            onClick={onStart}
            className="flex-1 py-4 px-8 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-lg flex items-center justify-center gap-2.5 shadow-[0_10px_30px_rgba(245,196,86,0.28)] transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>Play</span>
          </button>
        </div>

        {/* Quiet Secondary Icon Row */}
        <div className="flex items-center gap-2.5 mt-5">
          <button
            type="button"
            onClick={() => onOpenStore('upgrade')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            <span>Store</span>
          </button>
          <button
            type="button"
            onClick={onOpenDaily}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Gift className={`w-4 h-4 ${dailyReady ? 'text-amber-300' : 'text-slate-300'}`} />
            <span>{dailyReady ? 'Daily Gift' : 'Daily'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>Records</span>
          </button>
        </div>
      </div>

      {/* Single flat control hint line */}
      <div className="relative z-10 px-6 pb-5 sm:px-12 lg:px-16 text-xs text-slate-400">
        Drag or tap to place · 1–3 select piece · Arrows move · Enter drop · Esc pause
      </div>
    </div>
  );
}
