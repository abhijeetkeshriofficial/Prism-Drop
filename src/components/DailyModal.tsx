import { Check, Gift, X } from 'lucide-react';
import { DAILY_REWARDS } from '../game/constants';
import { todayDateString } from '../game/storage';
import type { PlayerSave } from '../game/types';

interface DailyModalProps {
  open: boolean;
  save: PlayerSave;
  onClose: () => void;
  onClaim: () => void;
}

export function DailyModal({ open, save, onClose, onClaim }: DailyModalProps) {
  if (!open) return null;

  const today = todayDateString();
  const claimedToday = save.lastDailyClaimDate === today;
  const activeDay = claimedToday
    ? ((save.dailyStreak - 1) % 7) + 1
    : (save.dailyStreak % 7) + 1;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#050811]/85 flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Daily rewards"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#111A2E] border border-white/12 p-5 shadow-2xl animate-modal-pop">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 flex items-center justify-center text-amber-300">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                Daily Streak
              </h2>
              <p className="text-xs text-slate-400">
                Day {activeDay} of 7{save.isPro ? ' · 2× PRO Coin Bonus' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-slate-200 cursor-pointer"
            aria-label="Close daily rewards"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {DAILY_REWARDS.map((r) => {
            const isPast = claimedToday ? r.day <= activeDay : r.day < activeDay;
            const isCurrent = !claimedToday && r.day === activeDay;
            const spanClass = r.day === 7 ? 'col-span-2' : '';
            return (
              <div
                key={r.day}
                className={`${spanClass} rounded-xl border p-2.5 text-center transition-colors ${
                  isCurrent
                    ? 'bg-amber-400/18 border-amber-400/70'
                    : isPast
                      ? 'bg-emerald-500/10 border-emerald-400/30 opacity-80'
                      : 'bg-[#162138] border-white/8'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-300">Day {r.day}</div>
                <div className="font-display text-sm font-bold text-white mt-1 tabular-nums">
                  +{save.isPro ? r.coins * 2 : r.coins}
                </div>
                <div className="text-[11px] text-amber-300 tabular-nums">+{r.gems} Gems</div>
                {isPast && (
                  <div className="mt-1 flex justify-center">
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={claimedToday}
          onClick={onClaim}
          className={`w-full py-3 rounded-xl font-display font-bold text-sm transition-colors ${
            claimedToday
              ? 'bg-white/10 text-slate-400 cursor-not-allowed'
              : 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
          }`}
        >
          {claimedToday ? 'Claimed Today — Come Back Tomorrow' : `Claim Day ${activeDay} Reward`}
        </button>
      </div>
    </div>
  );
}
