import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  Gem,
  Hammer,
  Home,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Shuffle,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AdPlayerOverlay, BannerAdBar } from './components/AdModals';
import { BoardCanvas } from './components/BoardCanvas';
import { DailyModal } from './components/DailyModal';
import { StatsModal } from './components/StatsModal';
import { StoreModal } from './components/StoreModal';
import { TitleScreen } from './components/TitleScreen';
import { sound } from './game/audio';
import {
  fetchBillingStatus,
  restoreRealPlayPurchases,
  startRealPlayPurchase,
  type BillingStatus,
} from './game/billing';
import {
  ASSET_PATHS,
  BOARD_THEMES,
  BOOSTER_GEM_COST,
  DAILY_REWARDS,
  GEM_PALETTES,
  REVIVE_GEM_COST,
  STORE_PRODUCTS,
} from './game/constants';
import type { PrismGameEngine } from './game/engine';
import { loadSave, persistSave, todayDateString } from './game/storage';
import type {
  ActiveAdModal,
  BoosterType,
  GameMode,
  GameScreen,
  HudSnapshot,
  PlayerSave,
  StoreProduct,
  ThemeId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  bestScore: 0,
  combo: 0,
  fever: 0,
  feverTurnsLeft: 0,
  linesCleared: 0,
  mode: 'classic',
  level: 1,
  goalScore: 450,
  goalGemCollected: 0,
  goalGemTarget: 0,
  goalFrostBroken: 0,
  goalFrostTarget: 0,
  activeBooster: null,
  revivedThisRun: false,
  lastRunCoins: 0,
  lastRunStars: 0,
  newBest: false,
  canContinue: true,
};

export default function App() {
  const [save, setSave] = useState<PlayerSave>(() => {
    const loaded = loadSave();
    sound.setMuted(loaded.muted);
    return loaded;
  });
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('classic');
  const [hud, setHud] = useState<HudSnapshot>({ ...INITIAL_HUD, bestScore: save.bestScore });
  const [activeBooster, setActiveBooster] = useState<BoosterType | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [storeTab, setStoreTab] = useState<'upgrade' | 'gems' | 'boosters' | 'themes'>('upgrade');
  const [dailyOpen, setDailyOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [activeAd, setActiveAd] = useState<ActiveAdModal | null>(null);
  const [doubleClaimedThisRun, setDoubleClaimedThisRun] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [backdropErr, setBackdropErr] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [billingStatus, setBillingStatus] = useState<BillingStatus>({
    environment: 'web_browser',
    serverVerificationReady: false,
    playStoreUrl: null,
    localizedPrices: {},
  });
  const [purchasingProductId, setPurchasingProductId] = useState<string | null>(null);
  const [playRedirectProduct, setPlayRedirectProduct] = useState<StoreProduct | null>(null);

  const engineRef = useRef<PrismGameEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchBillingStatus().then((status) => {
      if (active) setBillingStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateSave = useCallback((updater: (prev: PlayerSave) => PlayerSave) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSave(next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const openStore = useCallback((tab: 'upgrade' | 'gems' | 'boosters' | 'themes' = 'upgrade') => {
    sound.button();
    setStoreTab(tab);
    setStoreOpen(true);
  }, []);

  const toggleMute = useCallback(() => {
    updateSave((prev) => {
      const nextMuted = !prev.muted;
      sound.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, [updateSave]);

  const startGame = useCallback(
    (targetMode?: GameMode) => {
      sound.unlock();
      sound.button();
      const m = targetMode ?? mode;
      setMode(m);
      setActiveBooster(null);
      setDoubleClaimedThisRun(false);
      setHud({
        ...INITIAL_HUD,
        mode: m,
        level: save.adventureLevel,
        bestScore: save.bestScore,
      });
      setGameKey((k) => k + 1);
      setScreen('PLAYING');
    },
    [mode, save.adventureLevel, save.bestScore]
  );

  // Triggered strictly when !isPro; tracks ads blocked when user IS pro!
  const maybeShowInterstitial = useCallback(() => {
    if (save.isPro) {
      updateSave((prev) => ({ ...prev, adsPreventedByPro: prev.adsPreventedByPro + 1 }));
      return;
    }
    const nextCount = save.gamesSinceInterstitial + 1;
    if (nextCount >= 2) {
      updateSave((prev) => ({
        ...prev,
        gamesSinceInterstitial: 0,
        adsShownCount: prev.adsShownCount + 1,
      }));
      setActiveAd({
        type: 'interstitial',
        title: 'Sponsor Showcase',
      });
    } else {
      updateSave((prev) => ({ ...prev, gamesSinceInterstitial: nextCount }));
    }
  }, [save.gamesSinceInterstitial, save.isPro, updateSave]);

  const handleRestart = useCallback(() => {
    sound.button();
    maybeShowInterstitial();
    startGame(mode);
  }, [maybeShowInterstitial, mode, startGame]);

  const handleNextLevel = useCallback(() => {
    sound.button();
    maybeShowInterstitial();
    setActiveBooster(null);
    setDoubleClaimedThisRun(false);
    setHud({
      ...INITIAL_HUD,
      mode: 'adventure',
      level: save.adventureLevel,
      bestScore: save.bestScore,
    });
    setGameKey((k) => k + 1);
    setScreen('PLAYING');
  }, [maybeShowInterstitial, save.adventureLevel, save.bestScore]);

  // Global keyboard shortcuts for Title / Pause / Resume
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (storeOpen || dailyOpen || statsOpen || activeAd) {
        if (e.key === 'Escape' && !activeAd) {
          setStoreOpen(false);
          setDailyOpen(false);
          setStatsOpen(false);
        }
        return;
      }
      if (screen === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
      } else if (screen === 'PLAYING' && e.key === 'Escape') {
        if (activeBooster) {
          setActiveBooster(null);
        } else {
          setScreen('PAUSED');
        }
      } else if (screen === 'PAUSED' && e.key === 'Escape') {
        setScreen('PLAYING');
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeAd, activeBooster, dailyOpen, screen, startGame, statsOpen, storeOpen, toggleMute]);

  // Engine callbacks
  const handleHudChange = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
    setActiveBooster(snapshot.activeBooster);
  }, []);

  const handleCoinsEarned = useCallback(
    (coins: number) => {
      updateSave((prev) => ({ ...prev, coins: prev.coins + coins }));
    },
    [updateSave]
  );

  const handleBoosterConsumed = useCallback(
    (booster: BoosterType) => {
      updateSave((prev) => ({
        ...prev,
        boosters: {
          ...prev.boosters,
          [booster]: Math.max(0, prev.boosters[booster] - 1),
        },
      }));
      setActiveBooster(null);
    },
    [updateSave]
  );

  const handleGameOver = useCallback(
    (snapshot: HudSnapshot) => {
      setHud(snapshot);
      setActiveBooster(null);
      setScreen('GAME_OVER');
      updateSave((prev) => ({
        ...prev,
        bestScore: Math.max(prev.bestScore, snapshot.score),
        highestCombo: Math.max(prev.highestCombo, snapshot.combo),
        totalLinesCleared: prev.totalLinesCleared + snapshot.linesCleared,
        totalGamesPlayed: prev.totalGamesPlayed + 1,
        coins: prev.coins + snapshot.lastRunCoins,
      }));
    },
    [updateSave]
  );

  const handleVictory = useCallback(
    (snapshot: HudSnapshot) => {
      setHud(snapshot);
      setActiveBooster(null);
      setScreen('VICTORY');
      updateSave((prev) => ({
        ...prev,
        bestScore: Math.max(prev.bestScore, snapshot.score),
        highestCombo: Math.max(prev.highestCombo, snapshot.combo),
        totalLinesCleared: prev.totalLinesCleared + snapshot.linesCleared,
        totalGamesPlayed: prev.totalGamesPlayed + 1,
        adventureLevel: prev.adventureLevel + 1,
        coins: prev.coins + snapshot.lastRunCoins,
        gems: prev.gems + (15 + Math.min(45, snapshot.level * 3)),
      }));
    },
    [updateSave]
  );

  // Booster button click
  const handleBoosterPress = (booster: BoosterType) => {
    sound.unlock();
    if (screen !== 'PLAYING') return;

    const count = save.boosters[booster];
    if (count > 0) {
      if (booster === 'shuffle') {
        engineRef.current?.shuffleTray(true);
        return;
      }
      sound.button();
      setActiveBooster((curr) => (curr === booster ? null : booster));
      return;
    }

    // Out of boosters -> buy with Gems, or watch Rewarded Ad (only non-PRO)
    const cost = BOOSTER_GEM_COST[booster];
    if (save.gems >= cost) {
      sound.coin();
      updateSave((prev) => ({
        ...prev,
        gems: prev.gems - cost,
        boosters: { ...prev.boosters, [booster]: prev.boosters[booster] + 1 },
      }));
      showToast(`+1 ${booster === 'beam' ? 'Prism Beam' : booster[0].toUpperCase() + booster.slice(1)} unlocked`);
    } else if (!save.isPro) {
      setActiveAd({
        type: 'rewarded',
        rewardKind:
          booster === 'hammer'
            ? 'booster_hammer'
            : booster === 'beam'
              ? 'booster_beam'
              : 'booster_shuffle',
        title: `Free ${booster}`,
        rewardLabel: `+1 ${booster === 'beam' ? 'Prism Beam' : booster[0].toUpperCase() + booster.slice(1)}`,
      });
    } else {
      openStore('boosters');
    }
  };

  // Rewarded ad completion
  const handleAdComplete = (ad: ActiveAdModal) => {
    setActiveAd(null);
    sound.purchase();
    updateSave((prev) => ({ ...prev, adsShownCount: prev.adsShownCount + 1 }));

    switch (ad.rewardKind) {
      case 'revive':
        setScreen('PLAYING');
        engineRef.current?.revive();
        showToast('Revived! Center board cleared');
        break;
      case 'double_coins':
        setDoubleClaimedThisRun(true);
        updateSave((prev) => ({ ...prev, coins: prev.coins + hud.lastRunCoins }));
        showToast(`+${hud.lastRunCoins} bonus coins claimed!`);
        break;
      case 'free_coins':
        updateSave((prev) => ({ ...prev, coins: prev.coins + 60 }));
        showToast('+60 free coins claimed!');
        break;
      case 'booster_hammer':
        updateSave((prev) => ({ ...prev, boosters: { ...prev.boosters, hammer: prev.boosters.hammer + 1 } }));
        showToast('+1 Hammer earned!');
        break;
      case 'booster_beam':
        updateSave((prev) => ({ ...prev, boosters: { ...prev.boosters, beam: prev.boosters.beam + 1 } }));
        showToast('+1 Prism Beam earned!');
        break;
      case 'booster_shuffle':
        updateSave((prev) => ({ ...prev, boosters: { ...prev.boosters, shuffle: prev.boosters.shuffle + 1 } }));
        showToast('+1 Shuffle earned!');
        break;
    }
  };

  const applyVerifiedProductGrant = useCallback(
    (product: StoreProduct, orderId?: string) => {
      sound.purchase();
      updateSave((prev) => {
        const nextThemes =
          product.grants.theme && !prev.unlockedThemes.includes(product.grants.theme)
            ? [...prev.unlockedThemes, product.grants.theme]
            : prev.unlockedThemes;

        return {
          ...prev,
          isPro: prev.isPro || Boolean(product.grants.pro),
          starterPurchased: prev.starterPurchased || Boolean(product.grants.starter),
          gems:
            prev.gems -
            (product.currency === 'gems' ? product.gemPrice ?? 0 : 0) +
            (product.grants.gems ?? 0),
          coins: prev.coins + (product.grants.coins ?? 0),
          boosters: {
            hammer: prev.boosters.hammer + (product.grants.boosters?.hammer ?? 0),
            beam: prev.boosters.beam + (product.grants.boosters?.beam ?? 0),
            shuffle: prev.boosters.shuffle + (product.grants.boosters?.shuffle ?? 0),
          },
          unlockedThemes: nextThemes,
          activeTheme: product.grants.theme ?? prev.activeTheme,
          purchases: [
            {
              id: orderId ?? `${Date.now()}`,
              productId: product.id,
              label: product.title,
              price: billingStatus.localizedPrices[product.id] ?? product.priceLabel,
              timestamp: Date.now(),
            },
            ...prev.purchases,
          ],
        };
      });

      if (product.grants.pro) {
        setActiveAd(null);
        showToast('PRO verified! All ads permanently removed');
      } else {
        showToast(`Unlocked ${product.title}`);
      }
    },
    [billingStatus.localizedPrices, showToast, updateSave]
  );

  // Store purchase handler — real-money items require verified Google Play payment
  const handlePurchaseProduct = async (product: StoreProduct) => {
    if (product.currency === 'gems') {
      if ((product.gemPrice ?? 0) > save.gems) {
        showToast('Not enough Gems');
        return;
      }
      applyVerifiedProductGrant(product);
      return;
    }

    setPurchasingProductId(product.id);
    const outcome = await startRealPlayPurchase(product.id);
    setPurchasingProductId(null);

    if (outcome.ok) {
      applyVerifiedProductGrant(product, outcome.orderId);
      return;
    }

    if (outcome.requiresPlayApp) {
      // Never grant unpaid items in a standard browser — show Play Store redirect sheet
      setPlayRedirectProduct(product);
      return;
    }

    if (outcome.error) {
      showToast(outcome.error);
    }
  };

  const handleBuyTheme = (themeId: ThemeId) => {
    const theme = BOARD_THEMES[themeId];
    if (!theme || save.gems < theme.gemCost) return;
    sound.purchase();
    updateSave((prev) => ({
      ...prev,
      gems: prev.gems - theme.gemCost,
      unlockedThemes: prev.unlockedThemes.includes(themeId)
        ? prev.unlockedThemes
        : [...prev.unlockedThemes, themeId],
      activeTheme: themeId,
    }));
    showToast(`${theme.name} equipped`);
  };

  const handleSelectTheme = (themeId: ThemeId) => {
    sound.button();
    updateSave((prev) => ({ ...prev, activeTheme: themeId }));
  };

  const handleRestorePurchases = async () => {
    sound.button();
    const outcome = await restoreRealPlayPurchases();
    if (!outcome.ok) {
      showToast(outcome.error ?? 'Could not restore Google Play purchases.');
      return;
    }

    if (outcome.restoredProductIds.length === 0) {
      showToast(outcome.error ?? 'No prior Google Play purchases found.');
      return;
    }

    let restoredCount = 0;
    for (const productId of outcome.restoredProductIds) {
      const product = STORE_PRODUCTS.find((p) => p.id === productId);
      if (!product) continue;
      if (product.grants.pro && !save.isPro) {
        applyVerifiedProductGrant(product);
        restoredCount++;
      } else if (product.grants.starter && !save.starterPurchased) {
        applyVerifiedProductGrant(product);
        restoredCount++;
      }
    }

    if (restoredCount > 0) {
      showToast(`Restored ${restoredCount} verified Google Play purchase(s).`);
    } else {
      showToast('All verified Google Play purchases are already active.');
    }
  };

  const handleClaimDaily = () => {
    const today = todayDateString();
    if (save.lastDailyClaimDate === today) return;
    const reward = DAILY_REWARDS[save.dailyStreak % 7];
    const coinsToAdd = save.isPro ? reward.coins * 2 : reward.coins;
    sound.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + coinsToAdd,
      gems: prev.gems + reward.gems,
      boosters: reward.booster
        ? { ...prev.boosters, [reward.booster]: prev.boosters[reward.booster] + 1 }
        : prev.boosters,
      dailyStreak: prev.dailyStreak + 1,
      lastDailyClaimDate: today,
    }));
    showToast(`Claimed +${coinsToAdd} Coins & +${reward.gems} Gems!`);
  };

  const handleReviveWithGems = () => {
    if (save.gems < REVIVE_GEM_COST) {
      openStore('gems');
      return;
    }
    sound.purchase();
    updateSave((prev) => ({ ...prev, gems: prev.gems - REVIVE_GEM_COST }));
    setScreen('PLAYING');
    engineRef.current?.revive();
    showToast('Revived!');
  };

  const handleReviveProFree = () => {
    sound.purchase();
    updateSave((prev) => ({ ...prev, adsPreventedByPro: prev.adsPreventedByPro + 1 }));
    setScreen('PLAYING');
    engineRef.current?.revive();
    showToast('Free PRO Revive activated!');
  };

  const handleShareScore = async () => {
    const text = `I scored ${save.bestScore.toLocaleString()} in Prism Drop (Lv. ${save.adventureLevel} · Best Combo ×${save.highestCombo})! Can you beat it?`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Score copied to clipboard!');
    } catch {
      showToast('Best score ready to share');
    }
  };

  const activeTheme = BOARD_THEMES[save.activeTheme] ?? BOARD_THEMES.sapphire;

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 35%, ${activeTheme.bgInner}, ${activeTheme.bgOuter})`,
      }}
    >
      {screen === 'TITLE_MENU' ? (
        <TitleScreen
          save={save}
          selectedMode={mode}
          onSelectMode={setMode}
          onStart={() => startGame(mode)}
          onOpenStore={openStore}
          onOpenDaily={() => {
            sound.button();
            setDailyOpen(true);
          }}
          onOpenStats={() => {
            sound.button();
            setStatsOpen(true);
          }}
          onToggleMute={toggleMute}
        />
      ) : (
        <>
          {/* Soft atmospheric background art behind gameplay */}
          {!backdropErr && (
            <img
              src={ASSET_PATHS.backdrop}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setBackdropErr(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
            />
          )}

          {/* Top Perimeter HUD (clean, zero backdrop-filter over canvas) */}
          <header className="relative z-10 w-full max-w-xl mx-auto px-3 sm:px-5 pt-2.5 pb-1 shrink-0 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.button();
                    setScreen('PAUSED');
                  }}
                  className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/14 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                  aria-label="Pause game"
                >
                  <Pause className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openStore('upgrade')}
                  className="h-10 px-3 rounded-xl bg-white/8 hover:bg-white/14 flex items-center gap-1.5 text-xs font-bold text-white transition-colors cursor-pointer tabular-nums shrink-0"
                  aria-label="Open store"
                >
                  <Gem className="w-3.5 h-3.5 text-sky-300" />
                  <span>{save.gems.toLocaleString()}</span>
                </button>
              </div>

              {/* Center Score Cluster */}
              <div className="text-center min-w-0">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-none tabular-nums tracking-tight">
                  {hud.score.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums flex items-center justify-center gap-1.5">
                  <span>Best {hud.bestScore.toLocaleString()}</span>
                  {hud.combo >= 2 && (
                    <>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span className="text-amber-300 font-semibold">×{hud.combo}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openStore('upgrade')}
                  className={`h-10 px-2.5 rounded-xl flex items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                    save.isPro
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                      : 'bg-amber-400/18 text-amber-200 border border-amber-400/35 hover:bg-amber-400/28'
                  }`}
                  aria-label={save.isPro ? 'PRO Ad-Free Active' : 'Remove Ads with PRO'}
                >
                  {save.isPro ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <>
                      <Crown className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">PRO</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/14 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                  aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
                >
                  {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Fever Meter & Adventure Goal Row */}
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 shrink-0 tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                <span>{hud.feverTurnsLeft > 0 ? `×2 (${hud.feverTurnsLeft})` : `${Math.round(hud.fever)}%`}</span>
              </div>
              <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-200 ${
                    hud.feverTurnsLeft > 0 ? 'bg-amber-300' : 'bg-amber-400/85'
                  }`}
                  style={{
                    width: `${hud.feverTurnsLeft > 0 ? (hud.feverTurnsLeft / 4) * 100 : hud.fever}%`,
                  }}
                />
              </div>
              {hud.mode === 'adventure' && (
                <div className="text-[11px] font-semibold text-slate-200 whitespace-nowrap tabular-nums shrink-0">
                  Lv.{hud.level}
                  {hud.goalFrostTarget > 0
                    ? ` · Frost ${Math.min(hud.goalFrostBroken, hud.goalFrostTarget)}/${hud.goalFrostTarget}`
                    : hud.goalGemId && hud.goalGemTarget > 0
                      ? ` · ${GEM_PALETTES[hud.goalGemId].name} ${Math.min(hud.goalGemCollected, hud.goalGemTarget)}/${hud.goalGemTarget}`
                      : ` · Goal ${hud.goalScore}`}
                </div>
              )}
            </div>
          </header>

          {/* Main Isolated 60fps Canvas Playfield */}
          <main className="relative z-10 flex-1 min-h-0 w-full">
            <BoardCanvas
              key={gameKey}
              mode={mode}
              level={save.adventureLevel}
              bestScore={save.bestScore}
              themeId={save.activeTheme}
              paused={screen !== 'PLAYING' || storeOpen || dailyOpen || statsOpen || Boolean(activeAd)}
              activeBooster={activeBooster}
              engineRef={engineRef}
              onHudChange={handleHudChange}
              onGameOver={handleGameOver}
              onVictory={handleVictory}
              onBoosterConsumed={handleBoosterConsumed}
              onCoinsEarned={handleCoinsEarned}
            />
          </main>

          {/* Compact Booster Action Rail (44px+ mobile thumb targets) */}
          <div className="relative z-10 w-full max-w-md mx-auto px-3 pb-2 shrink-0 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'hammer' as const, label: 'Hammer', icon: Hammer },
                { id: 'beam' as const, label: 'Beam', icon: Zap },
                { id: 'shuffle' as const, label: 'Shuffle', icon: Shuffle },
              ]
            ).map((b) => {
              const Icon = b.icon;
              const count = save.boosters[b.id];
              const isSelected = activeBooster === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleBoosterPress(b.id)}
                  className={`h-11 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer active:scale-[0.97] ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-[#121D34]/90 hover:bg-[#192846] text-white border-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{b.label}</span>
                  <span
                    className={`tabular-nums text-[11px] font-bold ${
                      isSelected ? 'text-slate-900' : count > 0 ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {count > 0 ? count : '+'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Discreet Banner Ad — PERMANENTLY REMOVED when save.isPro === true */}
          <BannerAdBar isPro={save.isPro} onRemoveAds={() => openStore('upgrade')} />
        </>
      )}

      {/* Active Booster Hint Line */}
      {screen === 'PLAYING' && activeBooster && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-bold shadow-lg pointer-events-none">
          {activeBooster === 'hammer'
            ? 'Tap any gem to smash it'
            : 'Tap any square to fire Prism Beam'}
        </div>
      )}

      {/* PAUSED Modal */}
      {screen === 'PAUSED' && (
        <div
          className="fixed inset-0 z-30 bg-[#050811]/80 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Game paused"
        >
          <div className="w-full max-w-xs rounded-2xl bg-[#111A2E] border border-white/12 p-5 shadow-2xl animate-modal-pop flex flex-col gap-3">
            <h2 className="font-display text-2xl font-bold text-white text-center">Paused</h2>
            <p className="text-xs text-slate-400 text-center tabular-nums">
              Score {hud.score.toLocaleString()} · Best {hud.bestScore.toLocaleString()}
            </p>
            <button
              type="button"
              onClick={() => setScreen('PLAYING')}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={() => openStore('upgrade')}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-200 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{save.isPro ? 'Store & Themes' : 'Store · Remove Ads'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.button();
                setScreen('TITLE_MENU');
              }}
              className="w-full py-2.5 rounded-xl text-slate-300 hover:text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      )}

      {/* VICTORY Modal (Adventure Mode) */}
      {screen === 'VICTORY' && (
        <div
          className="fixed inset-0 z-30 bg-[#050811]/85 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Level complete"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#111A2E] border border-amber-400/35 p-6 shadow-2xl animate-modal-pop text-center flex flex-col gap-4">
            <div>
              <div className="flex justify-center gap-2 mb-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-8 h-8 ${
                      s <= hud.lastRunStars
                        ? 'text-amber-300 fill-amber-300'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white">
                Level {hud.level} Complete
              </h2>
              <p className="text-xs text-slate-300 mt-1 tabular-nums">
                Score {hud.score.toLocaleString()} · +{hud.lastRunCoins} Coins
              </p>
            </div>

            {!doubleClaimedThisRun && (
              <button
                type="button"
                onClick={() => {
                  if (save.isPro) {
                    sound.coin();
                    setDoubleClaimedThisRun(true);
                    updateSave((prev) => ({ ...prev, coins: prev.coins + hud.lastRunCoins }));
                    showToast(`PRO 2× Bonus: +${hud.lastRunCoins} Coins!`);
                  } else {
                    setActiveAd({
                      type: 'rewarded',
                      rewardKind: 'double_coins',
                      title: 'Double Coins',
                      rewardLabel: `+${hud.lastRunCoins} Extra Coins`,
                    });
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {save.isPro ? <Crown className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {save.isPro
                    ? `Claim PRO 2× Coins (+${hud.lastRunCoins})`
                    : `Watch Ad for 2× Coins (+${hud.lastRunCoins})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNextLevel}
              className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base cursor-pointer"
            >
              Next Level ({save.adventureLevel})
            </button>

            <button
              type="button"
              onClick={() => setScreen('TITLE_MENU')}
              className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER Modal */}
      {screen === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-30 bg-[#050811]/85 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Game over"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#111A2E] border border-white/12 p-6 shadow-2xl animate-modal-pop text-center flex flex-col gap-3.5">
            <div>
              {hud.newBest && (
                <p className="text-xs font-semibold text-amber-300 mb-1">New Best Score</p>
              )}
              <h2 className="font-display text-2xl font-extrabold text-white">Out of Moves</h2>
              <div className="font-display text-4xl font-extrabold text-amber-300 mt-1 tabular-nums">
                {hud.score.toLocaleString()}
              </div>
              <p className="text-xs text-slate-400 mt-1 tabular-nums">
                Best {hud.bestScore.toLocaleString()} · {hud.linesCleared} Lines · +{hud.lastRunCoins} Coins
              </p>
            </div>

            {/* Revive Options */}
            {hud.canContinue && (
              <div className="rounded-xl bg-[#0D1629] border border-white/8 p-3 flex flex-col gap-2">
                {save.isPro ? (
                  <button
                    type="button"
                    onClick={handleReviveProFree}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Free PRO Revive (Clear 4×4)</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveAd({
                          type: 'rewarded',
                          rewardKind: 'revive',
                          title: 'Revive',
                          rewardLabel: 'Blast 4×4 center & keep playing',
                        })
                      }
                      className="w-full py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/45 text-amber-200 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-amber-200/40" />
                      <span>Watch Ad · Revive</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReviveWithGems}
                      className="w-full py-2 rounded-lg bg-white/8 hover:bg-white/14 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Gem className="w-3.5 h-3.5 text-sky-300" />
                      <span>Revive for {REVIVE_GEM_COST} Gems</span>
                    </button>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleRestart}
              className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>

            <div className="flex items-center justify-center gap-4 text-xs text-slate-300 pt-1">
              {!save.isPro && (
                <button
                  type="button"
                  onClick={() => openStore('upgrade')}
                  className="text-amber-300 hover:text-amber-200 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>Go Ad-Free</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setScreen('TITLE_MENU')}
                className="hover:text-white cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <StoreModal
        open={storeOpen}
        initialTab={storeTab}
        save={save}
        billingStatus={billingStatus}
        purchasingProductId={purchasingProductId}
        playRedirectProduct={playRedirectProduct}
        onDismissPlayRedirect={() => setPlayRedirectProduct(null)}
        onClose={() => {
          setPlayRedirectProduct(null);
          setStoreOpen(false);
        }}
        onPurchaseProduct={handlePurchaseProduct}
        onSelectTheme={handleSelectTheme}
        onBuyTheme={handleBuyTheme}
        onRestorePurchases={handleRestorePurchases}
        onWatchAdForCoins={() => {
          setStoreOpen(false);
          setActiveAd({
            type: 'rewarded',
            rewardKind: 'free_coins',
            title: 'Free Coins',
            rewardLabel: '+60 Coins',
          });
        }}
        onClaimProBonusCoins={() => {
          sound.coin();
          updateSave((prev) => ({
            ...prev,
            coins: prev.coins + 60,
            adsPreventedByPro: prev.adsPreventedByPro + 1,
          }));
          showToast('PRO Gift: +60 Coins claimed with zero ads!');
        }}
      />

      <DailyModal
        open={dailyOpen}
        save={save}
        onClose={() => setDailyOpen(false)}
        onClaim={handleClaimDaily}
      />

      <StatsModal
        open={statsOpen}
        save={save}
        onClose={() => setStatsOpen(false)}
        onShare={handleShareScore}
        onOpenPro={() => {
          setStatsOpen(false);
          openStore('upgrade');
        }}
      />

      {/* Simulated Ad Player — Strictly bypassed & unmounted whenever save.isPro === true */}
      <AdPlayerOverlay
        ad={activeAd}
        isPro={save.isPro}
        onComplete={handleAdComplete}
        onClose={() => setActiveAd(null)}
        onUpgradePro={() => {
          setActiveAd(null);
          openStore('upgrade');
        }}
      />

      {/* Lightweight Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-950/95 border border-amber-400/40 text-white text-xs font-semibold shadow-2xl animate-sheet-rise whitespace-nowrap pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
