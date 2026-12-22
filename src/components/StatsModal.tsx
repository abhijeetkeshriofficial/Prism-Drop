import { Share2, ShieldCheck, Trophy, X } from 'lucide-react';
import type { PlayerSave } from '../game/types';

interface StatsModalProps {
  open: boolean;
  save: PlayerSave;
  onClose: () => void;
  onShare: () => void;
  onOpenPro: () => void;
}

export function StatsModal({ open, save, onClose, onShare, onOpenPro }: StatsModalProps) {
  if (!open) return null;

  const stats = [
    { label: 'Best Score', value: save.bestScore.toLocaleString() },
    { label: 'Adventure Level', value: `Lv. ${save.adventureLevel}` },
    { label: 'Highest Combo', value: `×${save.highestCombo}` },
    { label: 'Lines Cleared', value: save.totalLinesCleared.toLocaleString() },
    { label: 'Games Played', value: save.totalGamesPlayed.toLocaleString() },
    { label: 'Purchases', value: save.purchases.length.toString() },
  ];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#050811]/85 flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Player stats"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#111A2E] border border-white/12 p-5 shadow-2xl animate-modal-pop">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 flex items-center justify-center text-amber-300">
              <Trophy className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-white">Records</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-slate-200 cursor-pointer"
            aria-label="Close stats"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-xl bg-[#162138] border border-white/8 p-3"
            >
              <div className="text-xs text-slate-400">{s.label}</div>
              <div className="font-display text-xl font-bold text-white mt-0.5 tabular-nums">
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* Ad-Free Status */}
        <div className="rounded-xl bg-[#0D1629] border border-white/8 p-3.5 mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck
              className={`w-5 h-5 shrink-0 ${save.isPro ? 'text-emerald-300' : 'text-slate-400'}`}
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">
                {save.isPro ? 'PRO Ad-Free Active' : 'Standard Free Tier'}
              </div>
              <div className="text-xs text-slate-400 tabular-nums">
                {save.isPro
                  ? `${save.adsPreventedByPro} ads blocked permanently`
                  : `${save.adsShownCount} ads shown so far`}
              </div>
            </div>
          </div>
          {!save.isPro && (
            <button
              type="button"
              onClick={onOpenPro}
              className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer"
            >
              Go PRO
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onShare}
          className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/16 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>Share Best Score</span>
        </button>
      </div>
    </div>
  );
}
