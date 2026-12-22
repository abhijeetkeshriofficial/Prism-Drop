import { useEffect, useRef } from 'react';
import { PrismGameEngine } from '../game/engine';
import type { BoosterType, GameMode, HudSnapshot, ThemeId } from '../game/types';

interface BoardCanvasProps {
  mode: GameMode;
  level: number;
  bestScore: number;
  themeId: ThemeId;
  paused: boolean;
  activeBooster: BoosterType | null;
  engineRef: React.MutableRefObject<PrismGameEngine | null>;
  onHudChange: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onVictory: (snapshot: HudSnapshot) => void;
  onBoosterConsumed: (booster: BoosterType) => void;
  onCoinsEarned: (coins: number) => void;
}

export function BoardCanvas({
  mode,
  level,
  bestScore,
  themeId,
  paused,
  activeBooster,
  engineRef,
  onHudChange,
  onGameOver,
  onVictory,
  onBoosterConsumed,
  onCoinsEarned,
}: BoardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cbRef = useRef({
    onHudChange,
    onGameOver,
    onVictory,
    onBoosterConsumed,
    onCoinsEarned,
  });
  cbRef.current = {
    onHudChange,
    onGameOver,
    onVictory,
    onBoosterConsumed,
    onCoinsEarned,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new PrismGameEngine(canvas, {
      onHudChange: (s) => cbRef.current.onHudChange(s),
      onGameOver: (s) => cbRef.current.onGameOver(s),
      onVictory: (s) => cbRef.current.onVictory(s),
      onBoosterConsumed: (b) => cbRef.current.onBoosterConsumed(b),
      onCoinsEarned: (c) => cbRef.current.onCoinsEarned(c),
    });
    engineRef.current = engine;
    engine.setTheme(themeId);
    engine.startNewGame(mode, level, bestScore);
    engine.start();

    const ro = new ResizeObserver(() => engine.resize());
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => {
      ro.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
    // Keep engine lifecycle bound once per game mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setTheme(themeId);
  }, [themeId, engineRef]);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused, engineRef]);

  useEffect(() => {
    engineRef.current?.setActiveBooster(activeBooster);
  }, [activeBooster, engineRef]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <canvas
        ref={canvasRef}
        className="game-canvas-touch block w-full h-full cursor-pointer"
        aria-label="Prism Drop 8 by 8 puzzle board"
      />
    </div>
  );
}
