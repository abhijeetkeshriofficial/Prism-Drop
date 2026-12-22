import { sound } from './audio';
import {
  BOARD_THEMES,
  GEM_PALETTES,
  getAdventureGoal,
  GRID_SIZE,
  PIECE_SHAPES,
} from './constants';
import type {
  AdventureGoal,
  BoardTheme,
  BoosterType,
  CellData,
  GameMode,
  GemId,
  HudSnapshot,
  PieceShape,
  ThemeId,
  TrayPiece,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  kind: 'shard' | 'spark' | 'frost';
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface BeamFx {
  x: number;
  y: number;
  width: number;
  height: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface LayoutMetrics {
  width: number;
  height: number;
  boardX: number;
  boardY: number;
  boardSize: number;
  cellSize: number;
  boardPad: number;
  dockX: number;
  dockY: number;
  dockW: number;
  dockH: number;
  slotW: number;
}

interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onVictory: (snapshot: HudSnapshot) => void;
  onBoosterConsumed: (booster: BoosterType) => void;
  onCoinsEarned: (coins: number) => void;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function shapeBounds(shape: PieceShape) {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of shape.cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

export class PrismGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private dpr = 1;
  private isRunning = false;
  private isPaused = false;
  private ended = false;

  // Game state
  private mode: GameMode = 'classic';
  private level = 1;
  private goal: AdventureGoal = getAdventureGoal(1);
  private theme: BoardTheme = BOARD_THEMES.sapphire;
  private grid: CellData[][] = [];
  private tray: TrayPiece[] = [];
  private nextPieceUid = 1;

  private score = 0;
  private bestScore = 0;
  private newBest = false;
  private combo = 0;
  private fever = 0; // 0..100
  private feverTurnsLeft = 0;
  private linesCleared = 0;
  private goalGemCollected = 0;
  private goalFrostBroken = 0;
  private revivedThisRun = false;
  private lastRunCoins = 0;
  private lastRunStars = 0;
  private piecesSinceClear = 0;

  // Booster & input state
  private activeBooster: BoosterType | null = null;
  private draggingIdx: number | null = null;
  private selectedIdx: number | null = null;
  private dragPointerId: number | null = null;
  private dragIsTouch = false;
  private dragX = 0;
  private dragY = 0;
  private hoverCell: { row: number; col: number } | null = null;
  private keyboardCursor: { row: number; col: number } | null = null;
  private lastClearCheckRows: number[] = [];
  private lastClearCheckCols: number[] = [];

  // Juice / FX
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private beams: BeamFx[] = [];
  private floatingTexts: FloatingText[] = [];
  private shakeMag = 0;
  private hitstopTimer = 0;
  private feverWaveAlpha = 0;

  // Cached layout
  private layout: LayoutMetrics = {
    width: 390,
    height: 600,
    boardX: 16,
    boardY: 12,
    boardSize: 358,
    cellSize: 42,
    boardPad: 10,
    dockX: 16,
    dockY: 390,
    dockW: 358,
    dockH: 130,
    slotW: 118,
  };

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.callbacks = callbacks;
    this.grid = this.createEmptyGrid();
    this.bindEvents();
  }

  private createEmptyGrid(): CellData[][] {
    const g: CellData[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: CellData[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        row.push({ gemId: 0, frost: 0, flash: 0 });
      }
      g.push(row);
    }
    return g;
  }

  public setTheme(themeId: ThemeId) {
    this.theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.sapphire;
  }

  public setBestScore(best: number) {
    this.bestScore = best;
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused) {
      this.draggingIdx = null;
      this.dragPointerId = null;
    }
  }

  public setActiveBooster(booster: BoosterType | null) {
    this.activeBooster = booster;
    if (booster !== null) {
      this.draggingIdx = null;
      this.selectedIdx = null;
      this.dragPointerId = null;
    }
    this.emitHud();
  }

  public startNewGame(mode: GameMode, level: number, bestScore: number) {
    this.mode = mode;
    this.level = Math.max(1, level);
    this.goal = getAdventureGoal(this.level);
    this.bestScore = bestScore;
    this.newBest = false;
    this.ended = false;
    this.isPaused = false;
    this.score = 0;
    this.combo = 0;
    this.fever = 0;
    this.feverTurnsLeft = 0;
    this.linesCleared = 0;
    this.goalGemCollected = 0;
    this.goalFrostBroken = 0;
    this.revivedThisRun = false;
    this.lastRunCoins = 0;
    this.lastRunStars = 0;
    this.piecesSinceClear = 0;
    this.activeBooster = null;
    this.draggingIdx = null;
    this.selectedIdx = null;
    this.hoverCell = null;
    this.keyboardCursor = null;
    this.particles = [];
    this.shockwaves = [];
    this.beams = [];
    this.floatingTexts = [];
    this.shakeMag = 0;
    this.hitstopTimer = 0;
    this.feverWaveAlpha = 0;

    this.grid = this.createEmptyGrid();

    if (mode === 'adventure') {
      this.seedAdventureBoard(this.goal);
    } else {
      // Seed 4 welcoming gems near center-corners for immediate visual allure
      this.seedClassicStarter();
    }

    this.dealTray();
    this.emitHud();
  }

  private seedClassicStarter() {
    const starter: Array<[number, number, GemId]> = [
      [3, 2, 4],
      [3, 3, 4],
      [4, 4, 2],
      [4, 5, 2],
    ];
    for (const [r, c, gem] of starter) {
      this.grid[r][c].gemId = gem;
    }
  }

  private seedAdventureBoard(goal: AdventureGoal) {
    const frostTarget = goal.targetFrostCount ?? 0;
    const rng = (min: number, max: number) =>
      Math.floor(Math.random() * (max - min + 1)) + min;

    // Symmetrical aesthetic gem pattern
    let placedFrost = 0;
    const candidates: Array<[number, number]> = [];
    for (let r = 1; r <= 6; r++) {
      for (let c = 1; c <= 6; c++) {
        if ((r === 2 || r === 5) && (c >= 1 && c <= 6)) {
          candidates.push([r, c]);
        } else if ((c === 2 || c === 5) && (r >= 2 && r <= 5)) {
          candidates.push([r, c]);
        }
      }
    }
    // Shuffle candidates
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = rng(0, i);
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const numSeeds = Math.min(candidates.length, Math.max(10, frostTarget + 4));
    for (let i = 0; i < numSeeds; i++) {
      const [r, c] = candidates[i];
      const gemId = (rng(1, 7) as GemId);
      const isFrost = placedFrost < frostTarget;
      this.grid[r][c] = {
        gemId,
        frost: isFrost ? 1 : 0,
        flash: 0.4,
      };
      if (isFrost) placedFrost++;
    }
  }

  public start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.resize();
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (!this.isRunning) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  public resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect.width));
    const height = Math.max(360, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    // Responsive layout for both mobile portrait and desktop wide screens
    const sidePad = Math.max(12, Math.min(28, width * 0.035));
    const topPad = 8;
    const bottomPad = 8;
    const gap = Math.max(10, Math.min(18, height * 0.022));

    const maxBoardByW = width - sidePad * 2;
    const minDockH = Math.max(96, Math.min(138, height * 0.22));
    const maxBoardByH = height - topPad - bottomPad - gap - minDockH;
    const boardSize = Math.floor(Math.max(230, Math.min(maxBoardByW, maxBoardByH, 520)));
    const boardPad = Math.max(7, Math.floor(boardSize * 0.026));
    const cellSize = (boardSize - boardPad * 2) / GRID_SIZE;

    const dockH = Math.floor(
      Math.max(92, Math.min(132, height - topPad - bottomPad - gap - boardSize))
    );
    const totalGroupH = boardSize + gap + dockH;
    const startY = Math.floor(topPad + Math.max(0, (height - topPad - bottomPad - totalGroupH) * 0.42));

    const boardX = Math.floor((width - boardSize) / 2);
    const boardY = startY;
    const dockW = boardSize;
    const dockX = boardX;
    const dockY = boardY + boardSize + gap;

    this.layout = {
      width,
      height,
      boardX,
      boardY,
      boardSize,
      cellSize,
      boardPad,
      dockX,
      dockY,
      dockW,
      dockH,
      slotW: dockW / 3,
    };
  }

  public shuffleTray(consumeBooster: boolean) {
    if (this.ended) return;
    if (consumeBooster) {
      this.callbacks.onBoosterConsumed('shuffle');
    }
    this.activeBooster = null;
    this.selectedIdx = null;
    this.draggingIdx = null;
    sound.shuffle();
    this.dealTray(true);
    this.spawnFloatingText(
      this.layout.dockX + this.layout.dockW / 2,
      this.layout.dockY + 12,
      'FRESH TRAY!',
      undefined,
      '#FFD074',
      20
    );
    this.emitHud();
  }

  public revive() {
    if (!this.ended) return;
    this.ended = false;
    this.revivedThisRun = true;
    this.isPaused = false;
    this.activeBooster = null;

    // Blast a generous 4×4 center zone clear for a triumphant comeback
    const cx = this.layout.boardX + this.layout.boardSize / 2;
    const cy = this.layout.boardY + this.layout.boardSize / 2;
    sound.beam();
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 10,
      maxRadius: this.layout.boardSize * 0.72,
      alpha: 0.95,
      color: '#F5C456',
      lineWidth: 8,
    });
    this.shakeMag = 10;
    this.hitstopTimer = 0.05;

    for (let r = 2; r <= 5; r++) {
      for (let c = 2; c <= 5; c++) {
        const cell = this.grid[r][c];
        if (cell.gemId !== 0) {
          this.spawnCellBurst(r, c, GEM_PALETTES[cell.gemId].base, 6);
          if (cell.frost > 0) {
            cell.frost = 0;
            this.goalFrostBroken++;
          }
          cell.gemId = 0;
          cell.flash = 0;
        }
      }
    }

    // Also refresh any unplaced tray pieces if still blocked
    if (!this.hasAnyValidMove()) {
      this.dealTray(true);
    }

    this.spawnFloatingText(cx, cy - 10, 'REVIVED!', 'Keep the streak alive', '#FFE08A', 28);
    this.emitHud();
  }

  private dealTray(forceEasy = false) {
    const pieces: TrayPiece[] = [];
    const tierMax =
      forceEasy || this.score < 900 ? 1 : this.score < 2600 ? 2 : 3;

    // Weighted pool
    const pool = PIECE_SHAPES.filter((s) => {
      if (forceEasy) return s.tier === 1 && s.cells.length <= 4;
      if (tierMax === 1) return s.tier <= 2 && s.cells.length <= 5;
      if (tierMax === 2) return s.tier <= 2 || Math.random() < 0.35;
      return true;
    });

    const gemChoices: GemId[] = [1, 2, 3, 4, 5, 6, 7];

    for (let i = 0; i < 3; i++) {
      let shape = pool[Math.floor(Math.random() * pool.length)];

      // Mercy rule: make the 3rd piece guaranteed playable if neither of the first two fits
      if (i === 2 || forceEasy) {
        const alreadyFits = pieces.some((p) => this.canFitAnywhere(p.shape));
        if (!alreadyFits) {
          const fitting = PIECE_SHAPES.filter((s) => this.canFitAnywhere(s));
          if (fitting.length > 0) {
            // Bias slightly toward smaller helpful shapes
            fitting.sort((a, b) => a.cells.length - b.cells.length);
            const pickRange = Math.min(fitting.length, 6);
            shape = fitting[Math.floor(Math.random() * pickRange)];
          }
        }
      }

      const gemId = gemChoices[Math.floor(Math.random() * gemChoices.length)];
      pieces.push({
        uid: this.nextPieceUid++,
        shape,
        gemId,
        placed: false,
        scaleAnim: 0.1,
      });
    }

    this.tray = pieces;
  }

  private canPlaceAt(shape: PieceShape, baseRow: number, baseCol: number): boolean {
    for (const [dr, dc] of shape.cells) {
      const r = baseRow + dr;
      const c = baseCol + dc;
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
      if (this.grid[r][c].gemId !== 0) return false;
    }
    return true;
  }

  private canFitAnywhere(shape: PieceShape): boolean {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.canPlaceAt(shape, r, c)) return true;
      }
    }
    return false;
  }

  private hasAnyValidMove(): boolean {
    return this.tray.some((p) => !p.placed && this.canFitAnywhere(p.shape));
  }

  private predictClears(shape: PieceShape, baseRow: number, baseCol: number) {
    const tempOccupied = new Set<string>();
    for (const [dr, dc] of shape.cells) {
      tempOccupied.add(`${baseRow + dr},${baseCol + dc}`);
    }
    const rows: number[] = [];
    const cols: number[] = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let full = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.grid[r][c].gemId === 0 && !tempOccupied.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) rows.push(r);
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.grid[r][c].gemId === 0 && !tempOccupied.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) cols.push(c);
    }

    return { rows, cols };
  }

  private placePiece(trayIdx: number, baseRow: number, baseCol: number): boolean {
    const piece = this.tray[trayIdx];
    if (!piece || piece.placed || this.ended) return false;
    if (!this.canPlaceAt(piece.shape, baseRow, baseCol)) {
      sound.invalid();
      return false;
    }

    for (const [dr, dc] of piece.shape.cells) {
      const r = baseRow + dr;
      const c = baseCol + dc;
      this.grid[r][c].gemId = piece.gemId;
      this.grid[r][c].flash = 1.0;
    }

    piece.placed = true;
    this.selectedIdx = null;
    this.draggingIdx = null;
    this.hoverCell = null;

    // Base placement points
    const mult = this.feverTurnsLeft > 0 ? 2 : 1;
    const placePts = piece.shape.cells.length * 10 * mult;
    this.score += placePts;

    // Track Adventure gem collection on placement too
    if (this.mode === 'adventure' && this.goal.targetGemId === piece.gemId) {
      this.goalGemCollected += piece.shape.cells.length;
    }

    sound.place(this.combo);
    this.resolveLinesAndCombos(baseRow, baseCol);

    if (this.feverTurnsLeft > 0) {
      this.feverTurnsLeft--;
    }

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.newBest = true;
    }

    // Check Adventure Victory first
    if (this.mode === 'adventure' && this.checkAdventureVictory()) {
      this.triggerVictory();
      return true;
    }

    // Refill tray when all 3 placed
    if (this.tray.every((p) => p.placed)) {
      this.dealTray();
    }

    // Check Game Over
    if (!this.hasAnyValidMove()) {
      this.triggerGameOver();
    } else {
      this.emitHud();
    }

    return true;
  }

  private resolveLinesAndCombos(originRow: number, originCol: number) {
    const fullRows: number[] = [];
    const fullCols: number[] = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      if (this.grid[r].every((cell) => cell.gemId !== 0)) {
        fullRows.push(r);
      }
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.grid[r][c].gemId === 0) {
          full = false;
          break;
        }
      }
      if (full) fullCols.push(c);
    }

    const totalLines = fullRows.length + fullCols.length;
    const center = this.cellCenter(originRow, originCol);

    if (totalLines === 0) {
      this.piecesSinceClear++;
      if (this.piecesSinceClear >= 3) {
        this.combo = 0;
      }
      return;
    }

    this.piecesSinceClear = 0;
    this.combo++;
    this.linesCleared += totalLines;

    const toClear = new Set<string>();
    for (const r of fullRows) {
      for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${r},${c}`);
    }
    for (const c of fullCols) {
      for (let r = 0; r < GRID_SIZE; r++) toClear.add(`${r},${c}`);
    }

    // Spawn luminous beam strips for cleared rows/cols
    for (const r of fullRows) {
      const y = this.layout.boardY + this.layout.boardPad + r * this.layout.cellSize;
      this.beams.push({
        x: this.layout.boardX + this.layout.boardPad,
        y,
        width: this.layout.cellSize * GRID_SIZE,
        height: this.layout.cellSize,
        life: 0.28,
        maxLife: 0.28,
        color: this.feverTurnsLeft > 0 ? '#FFE082' : '#F5C456',
      });
    }
    for (const c of fullCols) {
      const x = this.layout.boardX + this.layout.boardPad + c * this.layout.cellSize;
      this.beams.push({
        x,
        y: this.layout.boardY + this.layout.boardPad,
        width: this.layout.cellSize,
        height: this.layout.cellSize * GRID_SIZE,
        life: 0.28,
        maxLife: 0.28,
        color: this.feverTurnsLeft > 0 ? '#FFE082' : '#F5C456',
      });
    }

    let clearedGems = 0;
    toClear.forEach((key) => {
      const [r, c] = key.split(',').map(Number);
      const cell = this.grid[r][c];
      if (cell.gemId !== 0) {
        clearedGems++;
        this.spawnCellBurst(r, c, GEM_PALETTES[cell.gemId].base, totalLines >= 2 ? 7 : 5);
        if (cell.frost > 0) {
          cell.frost = 0;
          this.goalFrostBroken++;
          this.spawnCellBurst(r, c, '#BFEFFF', 8, 'frost');
        }
        cell.gemId = 0;
        cell.flash = 0;
      }
    });

    // Check Perfect Clear (entire board empty!)
    const boardEmpty = this.grid.every((row) => row.every((cell) => cell.gemId === 0));

    const feverMult = this.feverTurnsLeft > 0 ? 2 : 1;
    const lineBonus = [0, 100, 260, 480, 760, 1100][Math.min(5, totalLines)];
    const comboMult = 1 + (this.combo - 1) * 0.5;
    let pts = Math.round((lineBonus + clearedGems * 12) * comboMult * feverMult);
    if (boardEmpty) {
      pts += 500;
    }
    this.score += pts;

    // Coin trickle accumulated for clean end-of-run payout & 2x bonus multiplier
    const coinsGained = totalLines * 3 + (this.combo >= 3 ? this.combo * 2 : 0) + (boardEmpty ? 30 : 0);
    this.lastRunCoins += coinsGained;

    // Sound & tactile impact
    sound.clearLines(totalLines, this.combo);
    this.shakeMag = Math.min(12, 2.5 + totalLines * 2.2 + (this.combo >= 3 ? 2 : 0));
    if (totalLines >= 2 || boardEmpty) {
      this.hitstopTimer = Math.min(0.065, 0.032 + totalLines * 0.012);
    }

    this.shockwaves.push({
      x: center.x,
      y: center.y,
      radius: 12,
      maxRadius: this.layout.cellSize * (2.6 + totalLines * 0.9),
      alpha: 0.9,
      color: this.feverTurnsLeft > 0 ? '#FFE599' : '#F5C456',
      lineWidth: totalLines >= 2 ? 5 : 3,
    });

    const headline = boardEmpty
      ? 'PERFECT CLEAR!'
      : totalLines >= 4
        ? 'QUADRA!'
        : totalLines === 3
          ? 'TRIPLE!'
          : totalLines === 2
            ? 'DOUBLE!'
            : this.combo >= 2
              ? `COMBO ×${this.combo}`
              : `+${pts}`;
    const sub =
      boardEmpty || totalLines >= 2 || this.combo >= 2 ? `+${pts}` : undefined;
    this.spawnFloatingText(
      center.x,
      center.y - 8,
      headline,
      sub,
      this.feverTurnsLeft > 0 || boardEmpty ? '#FFE8A3' : '#FFFFFF',
      totalLines >= 2 || boardEmpty ? 28 : 22
    );

    // Fill Fever Prism Bar
    this.fever = Math.min(100, this.fever + totalLines * 22 + this.combo * 7);
    if (this.fever >= 100) {
      this.fever = 0;
      this.feverTurnsLeft = 4;
      this.feverWaveAlpha = 0.85;
      sound.fever();
      this.spawnFloatingText(
        this.layout.boardX + this.layout.boardSize / 2,
        this.layout.boardY + this.layout.boardSize / 2 - 26,
        'PRISM FEVER ×2',
        'Double score for 4 turns!',
        '#FFD966',
        26
      );
    }
  }

  private useBoosterAtCell(booster: BoosterType, row: number, col: number) {
    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;

    if (booster === 'hammer') {
      const cell = this.grid[row][col];
      if (cell.gemId === 0) {
        sound.invalid();
        return;
      }
      const color = GEM_PALETTES[cell.gemId].base;
      this.spawnCellBurst(row, col, color, 14);
      if (cell.frost > 0) {
        cell.frost = 0;
        this.goalFrostBroken++;
        this.spawnCellBurst(row, col, '#BFEFFF', 8, 'frost');
      }
      cell.gemId = 0;
      cell.flash = 0;
      this.score += 35;
      sound.hammer();
      this.shakeMag = 6;
      const pt = this.cellCenter(row, col);
      this.shockwaves.push({
        x: pt.x,
        y: pt.y,
        radius: 6,
        maxRadius: this.layout.cellSize * 1.8,
        alpha: 0.9,
        color: '#FFD074',
        lineWidth: 4,
      });
      this.spawnFloatingText(pt.x, pt.y, 'SMASH!', '+35', '#FFE08A', 22);
      this.callbacks.onBoosterConsumed('hammer');
      this.activeBooster = null;
    } else if (booster === 'beam') {
      sound.beam();
      this.shakeMag = 10;
      this.hitstopTimer = 0.05;
      const rowY = this.layout.boardY + this.layout.boardPad + row * this.layout.cellSize;
      const colX = this.layout.boardX + this.layout.boardPad + col * this.layout.cellSize;

      this.beams.push({
        x: this.layout.boardX + this.layout.boardPad,
        y: rowY,
        width: this.layout.cellSize * GRID_SIZE,
        height: this.layout.cellSize,
        life: 0.36,
        maxLife: 0.36,
        color: '#FFE082',
      });
      this.beams.push({
        x: colX,
        y: this.layout.boardY + this.layout.boardPad,
        width: this.layout.cellSize,
        height: this.layout.cellSize * GRID_SIZE,
        life: 0.36,
        maxLife: 0.36,
        color: '#FFE082',
      });

      let blasted = 0;
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = this.grid[row][c];
        if (cell.gemId !== 0) {
          this.spawnCellBurst(row, c, GEM_PALETTES[cell.gemId].base, 6);
          if (cell.frost > 0) {
            cell.frost = 0;
            this.goalFrostBroken++;
          }
          cell.gemId = 0;
          blasted++;
        }
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        const cell = this.grid[r][col];
        if (cell.gemId !== 0) {
          this.spawnCellBurst(r, col, GEM_PALETTES[cell.gemId].base, 6);
          if (cell.frost > 0) {
            cell.frost = 0;
            this.goalFrostBroken++;
          }
          cell.gemId = 0;
          blasted++;
        }
      }
      const bonus = 150 + blasted * 18;
      this.score += bonus;
      this.linesCleared += 2;
      const pt = this.cellCenter(row, col);
      this.spawnFloatingText(pt.x, pt.y, 'PRISM BEAM!', `+${bonus}`, '#FFE8A3', 26);
      this.callbacks.onBoosterConsumed('beam');
      this.activeBooster = null;
    }

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.newBest = true;
    }
    if (this.mode === 'adventure' && this.checkAdventureVictory()) {
      this.triggerVictory();
      return;
    }
    this.emitHud();
  }

  private checkAdventureVictory(): boolean {
    const scoreOk = this.score >= this.goal.targetScore;
    const gemOk =
      !this.goal.targetGemId ||
      (this.goal.targetGemCount ?? 0) === 0 ||
      this.goalGemCollected >= (this.goal.targetGemCount ?? 0);
    const frostOk =
      (this.goal.targetFrostCount ?? 0) === 0 ||
      this.goalFrostBroken >= (this.goal.targetFrostCount ?? 0);
    return scoreOk && gemOk && frostOk;
  }

  private triggerVictory() {
    this.ended = true;
    sound.victory();
    this.lastRunStars = this.combo >= 3 || this.score >= this.goal.targetScore * 1.4 ? 3 : 2;
    this.lastRunCoins += this.goal.rewardCoins;

    // Celebratory burst across center board
    for (let i = 0; i < 42; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 240;
      const cx = this.layout.boardX + this.layout.boardSize / 2;
      const cy = this.layout.boardY + this.layout.boardSize / 2;
      const gemPalette = GEM_PALETTES[((i % 7) + 1) as GemId];
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 80,
        size: 5 + Math.random() * 6,
        color: i % 3 === 0 ? '#FFE082' : gemPalette.light,
        alpha: 1,
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
        kind: 'shard',
      });
    }

    const snap = this.buildHudSnapshot();
    this.callbacks.onVictory(snap);
  }

  private triggerGameOver() {
    this.ended = true;
    sound.gameOver();
    this.lastRunCoins = Math.max(15, this.lastRunCoins + Math.floor(this.score / 80));
    this.lastRunStars = 0;
    const snap = this.buildHudSnapshot();
    this.callbacks.onGameOver(snap);
  }

  private buildHudSnapshot(): HudSnapshot {
    return {
      score: this.score,
      bestScore: this.bestScore,
      combo: this.combo,
      fever: this.fever,
      feverTurnsLeft: this.feverTurnsLeft,
      linesCleared: this.linesCleared,
      mode: this.mode,
      level: this.level,
      goalScore: this.goal.targetScore,
      goalGemId: this.goal.targetGemId,
      goalGemCollected: this.goalGemCollected,
      goalGemTarget: this.goal.targetGemCount ?? 0,
      goalFrostBroken: this.goalFrostBroken,
      goalFrostTarget: this.goal.targetFrostCount ?? 0,
      activeBooster: this.activeBooster,
      revivedThisRun: this.revivedThisRun,
      lastRunCoins: this.lastRunCoins,
      lastRunStars: this.lastRunStars,
      newBest: this.newBest,
      canContinue: !this.revivedThisRun,
    };
  }

  private emitHud() {
    this.callbacks.onHudChange(this.buildHudSnapshot());
  }

  private cellCenter(row: number, col: number) {
    return {
      x: this.layout.boardX + this.layout.boardPad + (col + 0.5) * this.layout.cellSize,
      y: this.layout.boardY + this.layout.boardPad + (row + 0.5) * this.layout.cellSize,
    };
  }

  private spawnCellBurst(
    row: number,
    col: number,
    color: string,
    count: number,
    kind: 'shard' | 'frost' = 'shard'
  ) {
    const { x, y } = this.cellCenter(row, col);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      const maxLife = 0.42 + Math.random() * 0.34;
      this.particles.push({
        x: x + (Math.random() - 0.5) * this.layout.cellSize * 0.4,
        y: y + (Math.random() - 0.5) * this.layout.cellSize * 0.4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        size: 3.5 + Math.random() * (this.layout.cellSize * 0.14),
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        kind,
      });
    }
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    subtext: string | undefined,
    color: string,
    size: number
  ) {
    const clampedX = Math.max(this.layout.boardX + 64, Math.min(this.layout.boardX + this.layout.boardSize - 64, x));
    this.floatingTexts.push({
      x: clampedX,
      y,
      vy: -56,
      text,
      subtext,
      color,
      size,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  // --- Update loop ---
  private update(dt: number) {
    this.elapsed += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Smooth pop-in for tray pieces
    for (const piece of this.tray) {
      if (piece.scaleAnim < 1) {
        piece.scaleAnim = Math.min(1, piece.scaleAnim + dt * 5.2);
      }
    }

    // Decay cell flashes
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.grid[r][c].flash > 0) {
          this.grid[r][c].flash = Math.max(0, this.grid[r][c].flash - dt * 4);
        }
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 430 * dt;
      p.rot += p.vrot * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * Math.min(1, dt * 11);
      s.alpha -= dt * 2.4;
      if (s.alpha <= 0.02) {
        this.shockwaves.splice(i, 1);
      }
    }

    // Beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) {
        this.beams.splice(i, 1);
      }
    }

    // Floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // Shake & Fever wave decay
    if (this.shakeMag > 0.1) {
      this.shakeMag *= Math.pow(0.04, dt);
    } else {
      this.shakeMag = 0;
    }

    if (this.feverWaveAlpha > 0) {
      this.feverWaveAlpha = Math.max(0, this.feverWaveAlpha - dt * 1.4);
    }
  }

  // --- Rendering ---
  private render() {
    const ctx = this.ctx;
    const { width, height, boardX, boardY, boardSize, cellSize, boardPad, dockX, dockY, dockW, dockH, slotW } = this.layout;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, width, height);

    // Subtle camera shake
    if (this.shakeMag > 0) {
      const sx = (Math.random() - 0.5) * this.shakeMag * 2;
      const sy = (Math.random() - 0.5) * this.shakeMag * 2;
      ctx.translate(sx, sy);
    }

    // 1. Board outer sculpted frame
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    roundedRect(ctx, boardX, boardY, boardSize, boardSize, 18);
    ctx.fillStyle = this.theme.boardFrame;
    ctx.fill();
    ctx.restore();

    roundedRect(ctx, boardX, boardY, boardSize, boardSize, 18);
    ctx.lineWidth = this.feverTurnsLeft > 0 ? 2.5 : 1.5;
    ctx.strokeStyle =
      this.feverTurnsLeft > 0
        ? `rgba(255, 214, 102, ${0.65 + Math.sin(this.elapsed * 8) * 0.25})`
        : this.theme.boardFrameBorder;
    ctx.stroke();

    // Inner recessed well
    const wellX = boardX + boardPad - 2;
    const wellY = boardY + boardPad - 2;
    const wellSize = boardSize - (boardPad - 2) * 2;
    roundedRect(ctx, wellX, wellY, wellSize, wellSize, 12);
    ctx.fillStyle = this.theme.boardWell;
    ctx.fill();

    // Compute predicted line clears for active preview
    this.lastClearCheckRows = [];
    this.lastClearCheckCols = [];
    const previewIdx = this.draggingIdx ?? this.selectedIdx;
    const activeTarget = this.hoverCell ?? this.keyboardCursor;
    let canPreviewPlace = false;
    if (
      previewIdx !== null &&
      this.tray[previewIdx] &&
      !this.tray[previewIdx].placed &&
      activeTarget !== null
    ) {
      canPreviewPlace = this.canPlaceAt(
        this.tray[previewIdx].shape,
        activeTarget.row,
        activeTarget.col
      );
      if (canPreviewPlace) {
        const pred = this.predictClears(
          this.tray[previewIdx].shape,
          activeTarget.row,
          activeTarget.col
        );
        this.lastClearCheckRows = pred.rows;
        this.lastClearCheckCols = pred.cols;
      }
    }

    // 2. Empty cells & placed gems
    const inset = Math.max(1.5, cellSize * 0.045);
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const x = boardX + boardPad + c * cellSize + inset;
        const y = boardY + boardPad + r * cellSize + inset;
        const s = cellSize - inset * 2;

        // Socket well
        roundedRect(ctx, x, y, s, s, Math.max(5, s * 0.19));
        ctx.fillStyle = this.theme.cellEmpty;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = this.theme.cellEmptyBorder;
        ctx.stroke();

        // Highlight rows/cols that WILL clear
        const willClear =
          this.lastClearCheckRows.includes(r) || this.lastClearCheckCols.includes(c);

        const cell = this.grid[r][c];
        if (cell.gemId !== 0) {
          this.drawGemTile(ctx, x, y, s, cell.gemId, cell.frost > 0, cell.flash, willClear);
        } else if (willClear) {
          roundedRect(ctx, x, y, s, s, Math.max(5, s * 0.19));
          ctx.fillStyle = `rgba(245, 196, 86, ${0.18 + Math.sin(this.elapsed * 10) * 0.06})`;
          ctx.fill();
        }
      }
    }

    // 3. Ghost placement preview on grid
    if (canPreviewPlace && previewIdx !== null && activeTarget !== null) {
      const piece = this.tray[previewIdx];
      const pal = GEM_PALETTES[piece.gemId];
      for (const [dr, dc] of piece.shape.cells) {
        const r = activeTarget.row + dr;
        const c = activeTarget.col + dc;
        const x = boardX + boardPad + c * cellSize + inset;
        const y = boardY + boardPad + r * cellSize + inset;
        const s = cellSize - inset * 2;

        ctx.save();
        ctx.globalAlpha = 0.44;
        this.drawGemTile(ctx, x, y, s, piece.gemId, false, 0, false);
        ctx.restore();

        roundedRect(ctx, x, y, s, s, Math.max(5, s * 0.19));
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = pal.rim;
        ctx.stroke();
      }
    }

    // 4. Booster targeting overlay
    if (this.activeBooster && this.hoverCell) {
      const { row, col } = this.hoverCell;
      if (this.activeBooster === 'beam') {
        const pulse = 0.28 + Math.sin(this.elapsed * 10) * 0.1;
        ctx.fillStyle = `rgba(255, 224, 130, ${pulse})`;
        ctx.fillRect(
          boardX + boardPad,
          boardY + boardPad + row * cellSize,
          cellSize * GRID_SIZE,
          cellSize
        );
        ctx.fillRect(
          boardX + boardPad + col * cellSize,
          boardY + boardPad,
          cellSize,
          cellSize * GRID_SIZE
        );
      } else if (this.activeBooster === 'hammer') {
        const x = boardX + boardPad + col * cellSize + inset;
        const y = boardY + boardPad + row * cellSize + inset;
        const s = cellSize - inset * 2;
        roundedRect(ctx, x - 2, y - 2, s + 4, s + 4, Math.max(6, s * 0.2));
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = this.grid[row][col].gemId !== 0 ? '#FFE082' : 'rgba(255,110,110,0.6)';
        ctx.stroke();
      }
    }

    // 5. Clear Beam FX
    for (const beam of this.beams) {
      const t = beam.life / beam.maxLife;
      ctx.save();
      ctx.globalAlpha = t * 0.85;
      roundedRect(ctx, beam.x, beam.y, beam.width, beam.height, 8);
      ctx.fillStyle = beam.color;
      ctx.fill();
      ctx.restore();
    }

    // 6. Fever Aura Wash
    if (this.feverWaveAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.feverWaveAlpha * 0.25;
      roundedRect(ctx, boardX, boardY, boardSize, boardSize, 18);
      ctx.fillStyle = '#FFD966';
      ctx.fill();
      ctx.restore();
    }

    // 7. Piece Tray Dock
    roundedRect(ctx, dockX, dockY, dockW, dockH, 16);
    ctx.fillStyle = this.theme.trayBg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.theme.trayBorder;
    ctx.stroke();

    // Soft slot dividers
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      const dx = dockX + slotW * i;
      ctx.beginPath();
      ctx.moveTo(dx, dockY + 14);
      ctx.lineTo(dx, dockY + dockH - 14);
      ctx.stroke();
    }

    for (let i = 0; i < this.tray.length; i++) {
      const piece = this.tray[i];
      if (piece.placed || i === this.draggingIdx) continue;

      const slotCx = dockX + slotW * (i + 0.5);
      const slotCy = dockY + dockH * 0.5;
      const canFit = this.canFitAnywhere(piece.shape);

      // Selected ring
      if (i === this.selectedIdx) {
        roundedRect(ctx, dockX + slotW * i + 6, dockY + 6, slotW - 12, dockH - 12, 12);
        ctx.fillStyle = 'rgba(245, 196, 86, 0.14)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(245, 196, 86, 0.65)';
        ctx.stroke();
      }

      const bounds = shapeBounds(piece.shape);
      const maxCellByW = (slotW - 20) / Math.max(bounds.cols, 2.6);
      const maxCellByH = (dockH - 20) / Math.max(bounds.rows, 2.6);
      const miniCell = Math.min(maxCellByW, maxCellByH, cellSize * 0.64);

      const ease = 1 - Math.pow(1 - piece.scaleAnim, 3);
      ctx.save();
      ctx.translate(slotCx, slotCy);
      ctx.scale(ease, ease);
      ctx.globalAlpha = canFit ? 1 : 0.36;
      const totalW = bounds.cols * miniCell;
      const totalH = bounds.rows * miniCell;
      for (const [dr, dc] of piece.shape.cells) {
        const px = -totalW / 2 + dc * miniCell + 1.2;
        const py = -totalH / 2 + dr * miniCell + 1.2;
        this.drawGemTile(ctx, px, py, miniCell - 2.4, piece.gemId, false, 0, false);
      }
      ctx.restore();
    }

    // 8. Shockwaves
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth;
      ctx.stroke();
      ctx.restore();
    }

    // 9. Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'frost') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.8, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.8, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        roundedRect(ctx, -p.size / 2, -p.size / 2, p.size, p.size, 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 10. Floating score & combo popups
    for (const ft of this.floatingTexts) {
      const a = Math.min(1, (ft.life / ft.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${ft.size}px Outfit, system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 12, 24, 0.82)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);

      if (ft.subtext) {
        ctx.font = `700 ${Math.max(13, Math.floor(ft.size * 0.56))}px Plus Jakarta Sans, sans-serif`;
        ctx.lineWidth = 3;
        ctx.strokeText(ft.subtext, ft.x, ft.y + ft.size * 0.78);
        ctx.fillStyle = '#FFE082';
        ctx.fillText(ft.subtext, ft.x, ft.y + ft.size * 0.78);
      }
      ctx.restore();
    }

    // 11. Active dragged piece rendered on top
    if (this.draggingIdx !== null && this.tray[this.draggingIdx]) {
      const piece = this.tray[this.draggingIdx];
      const bounds = shapeBounds(piece.shape);
      const dragCell = cellSize * 0.96;
      const totalW = bounds.cols * dragCell;
      const totalH = bounds.rows * dragCell;
      const drawX = this.dragX;
      const drawY = this.dragIsTouch ? this.dragY - Math.max(66, totalH * 0.65) : this.dragY;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 10;
      for (const [dr, dc] of piece.shape.cells) {
        const px = drawX - totalW / 2 + dc * dragCell + 1.5;
        const py = drawY - totalH / 2 + dr * dragCell + 1.5;
        this.drawGemTile(ctx, px, py, dragCell - 3, piece.gemId, false, 0.12, false);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawGemTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    gemId: GemId,
    frosted: boolean,
    flash: number,
    willClear: boolean
  ) {
    const pal = GEM_PALETTES[gemId];
    const r = Math.max(5, s * 0.22);

    // Base rich gradient
    const grad = ctx.createLinearGradient(x, y, x + s, y + s);
    grad.addColorStop(0, willClear ? pal.rim : pal.light);
    grad.addColorStop(0.42, pal.base);
    grad.addColorStop(1, pal.dark);

    roundedRect(ctx, x, y, s, s, r);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner bevel facet highlight
    const pad = Math.max(2.5, s * 0.14);
    const innerR = Math.max(3, r * 0.62);
    const innerGrad = ctx.createLinearGradient(x + pad, y + pad, x + s - pad, y + s - pad);
    innerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    innerGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.06)');
    innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
    roundedRect(ctx, x + pad, y + pad, s - pad * 2, s - pad * 2, innerR);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    // Crisp rim stroke
    roundedRect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, r);
    ctx.lineWidth = willClear ? 2 : 1;
    ctx.strokeStyle = willClear ? '#FFF3C4' : 'rgba(255, 255, 255, 0.28)';
    ctx.stroke();

    // Engraved geometric glyph for instant color-blind distinguishability
    const cx = x + s / 2;
    const cy = y + s / 2;
    const gs = s * 0.2;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    switch (pal.glyph) {
      case 'diamond':
        ctx.moveTo(cx, cy - gs);
        ctx.lineTo(cx + gs * 0.85, cy);
        ctx.lineTo(cx, cy + gs);
        ctx.lineTo(cx - gs * 0.85, cy);
        ctx.closePath();
        break;
      case 'hex':
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const px = cx + Math.cos(a) * gs;
          const py = cy + Math.sin(a) * gs;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        break;
      case 'star':
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? gs * 1.1 : gs * 0.46;
          const a = (Math.PI / 4) * i - Math.PI / 2;
          const px = cx + Math.cos(a) * rad;
          const py = cy + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        break;
      case 'drop':
        ctx.moveTo(cx, cy - gs);
        ctx.bezierCurveTo(cx + gs, cy - gs * 0.1, cx + gs, cy + gs, cx, cy + gs);
        ctx.bezierCurveTo(cx - gs, cy + gs, cx - gs, cy - gs * 0.1, cx, cy - gs);
        ctx.closePath();
        break;
      case 'triangle':
        ctx.moveTo(cx, cy - gs * 0.9);
        ctx.lineTo(cx + gs * 0.95, cy + gs * 0.75);
        ctx.lineTo(cx - gs * 0.95, cy + gs * 0.75);
        ctx.closePath();
        break;
      case 'circle':
        ctx.arc(cx, cy, gs * 0.78, 0, Math.PI * 2);
        break;
      case 'crown':
        ctx.moveTo(cx - gs, cy + gs * 0.65);
        ctx.lineTo(cx - gs, cy - gs * 0.45);
        ctx.lineTo(cx - gs * 0.35, cy + gs * 0.1);
        ctx.lineTo(cx, cy - gs * 0.75);
        ctx.lineTo(cx + gs * 0.35, cy + gs * 0.1);
        ctx.lineTo(cx + gs, cy - gs * 0.45);
        ctx.lineTo(cx + gs, cy + gs * 0.65);
        ctx.closePath();
        break;
    }
    ctx.fill();
    ctx.restore();

    // Small crisp top-left glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    roundedRect(ctx, x + s * 0.18, y + s * 0.15, s * 0.24, Math.max(2, s * 0.08), 4);
    ctx.fill();

    // Adventure Frost crystalline overlay
    if (frosted) {
      roundedRect(ctx, x + 1, y + 1, s - 2, s - 2, r);
      ctx.fillStyle = 'rgba(195, 238, 255, 0.36)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(220, 246, 255, 0.92)';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.2, y + s * 0.2);
      ctx.lineTo(x + s * 0.52, y + s * 0.52);
      ctx.moveTo(x + s * 0.8, y + s * 0.25);
      ctx.lineTo(x + s * 0.45, y + s * 0.78);
      ctx.stroke();
    }

    // Placement flash
    if (flash > 0.01) {
      roundedRect(ctx, x, y, s, s, r);
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, flash * 0.65)})`;
      ctx.fill();
    }
  }

  // --- Input handling ---
  private pointerPos(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private getCellFromPieceCenter(px: number, py: number, shape: PieceShape) {
    const bounds = shapeBounds(shape);
    const { boardX, boardY, boardPad, cellSize } = this.layout;
    const relX = px - (boardX + boardPad);
    const relY = py - (boardY + boardPad);
    const col = Math.round(relX / cellSize - bounds.cols / 2);
    const row = Math.round(relY / cellSize - bounds.rows / 2);

    if (
      row < -1 ||
      row > GRID_SIZE ||
      col < -1 ||
      col > GRID_SIZE
    ) {
      return null;
    }
    return {
      row: Math.max(0, Math.min(GRID_SIZE - bounds.rows, row)),
      col: Math.max(0, Math.min(GRID_SIZE - bounds.cols, col)),
    };
  }

  private getCellAtPoint(px: number, py: number) {
    const { boardX, boardY, boardPad, cellSize } = this.layout;
    const col = Math.floor((px - (boardX + boardPad)) / cellSize);
    const row = Math.floor((py - (boardY + boardPad)) / cellSize);
    if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
      return { row, col };
    }
    return null;
  }

  private getTrayIndexAtPoint(px: number, py: number): number | null {
    const { dockX, dockY, dockW, dockH, slotW } = this.layout;
    if (px >= dockX && px <= dockX + dockW && py >= dockY - 8 && py <= dockY + dockH + 8) {
      const idx = Math.floor((px - dockX) / slotW);
      if (idx >= 0 && idx < 3 && this.tray[idx] && !this.tray[idx].placed) {
        return idx;
      }
    }
    return null;
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.isPaused || this.ended) return;
    sound.unlock();
    const { x, y } = this.pointerPos(e);

    // Active booster targeting click
    if (this.activeBooster && this.activeBooster !== 'shuffle') {
      const cell = this.getCellAtPoint(x, y);
      if (cell) {
        this.useBoosterAtCell(this.activeBooster, cell.row, cell.col);
      }
      return;
    }

    // Check tray grab
    const trayIdx = this.getTrayIndexAtPoint(x, y);
    if (trayIdx !== null) {
      sound.pickup();
      this.draggingIdx = trayIdx;
      this.selectedIdx = trayIdx;
      this.dragPointerId = e.pointerId;
      this.dragIsTouch = e.pointerType === 'touch';
      this.dragX = x;
      this.dragY = y;
      this.keyboardCursor = null;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unsupported
      }
      this.updateHoverForDrag();
      return;
    }

    // Tap-to-place when a tray piece is already selected
    if (this.selectedIdx !== null && this.tray[this.selectedIdx] && !this.tray[this.selectedIdx].placed) {
      const cell = this.getCellFromPieceCenter(x, y, this.tray[this.selectedIdx].shape);
      if (cell) {
        this.placePiece(this.selectedIdx, cell.row, cell.col);
      }
    }
  };

  private updateHoverForDrag() {
    if (this.draggingIdx === null || !this.tray[this.draggingIdx]) {
      this.hoverCell = null;
      return;
    }
    const piece = this.tray[this.draggingIdx];
    const bounds = shapeBounds(piece.shape);
    const totalH = bounds.rows * this.layout.cellSize * 0.96;
    const targetY = this.dragIsTouch
      ? this.dragY - Math.max(66, totalH * 0.65)
      : this.dragY;
    this.hoverCell = this.getCellFromPieceCenter(this.dragX, targetY, piece.shape);
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (this.isPaused || this.ended) return;
    const { x, y } = this.pointerPos(e);

    if (this.activeBooster && this.activeBooster !== 'shuffle') {
      this.hoverCell = this.getCellAtPoint(x, y);
      return;
    }

    if (this.draggingIdx !== null && e.pointerId === this.dragPointerId) {
      this.dragX = x;
      this.dragY = y;
      this.updateHoverForDrag();
      return;
    }

    if (this.selectedIdx !== null && this.tray[this.selectedIdx] && !this.tray[this.selectedIdx].placed) {
      this.hoverCell = this.getCellFromPieceCenter(x, y, this.tray[this.selectedIdx].shape);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.draggingIdx === null || e.pointerId !== this.dragPointerId) return;
    const idx = this.draggingIdx;
    this.updateHoverForDrag();
    const cell = this.hoverCell;

    this.draggingIdx = null;
    this.dragPointerId = null;

    if (cell && this.tray[idx] && this.canPlaceAt(this.tray[idx].shape, cell.row, cell.col)) {
      this.placePiece(idx, cell.row, cell.col);
    } else {
      // Keep selected if it was a quick tap inside the dock
      const { x, y } = this.pointerPos(e);
      if (this.getTrayIndexAtPoint(x, y) !== idx) {
        this.hoverCell = null;
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isPaused || this.ended) return;
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      const idx = Number(e.key) - 1;
      if (this.tray[idx] && !this.tray[idx].placed) {
        sound.pickup();
        this.selectedIdx = idx;
        this.activeBooster = null;
        if (!this.keyboardCursor) this.keyboardCursor = { row: 3, col: 3 };
        this.emitHud();
      }
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
      if (this.selectedIdx === null) {
        const first = this.tray.findIndex((p) => !p.placed);
        if (first >= 0) this.selectedIdx = first;
      }
      if (!this.keyboardCursor) this.keyboardCursor = { row: 3, col: 3 };
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') this.keyboardCursor.row = Math.max(0, this.keyboardCursor.row - 1);
      if (e.key === 'ArrowDown' || k === 's') this.keyboardCursor.row = Math.min(GRID_SIZE - 1, this.keyboardCursor.row + 1);
      if (e.key === 'ArrowLeft' || k === 'a') this.keyboardCursor.col = Math.max(0, this.keyboardCursor.col - 1);
      if (e.key === 'ArrowRight' || k === 'd') this.keyboardCursor.col = Math.min(GRID_SIZE - 1, this.keyboardCursor.col + 1);
      this.hoverCell = { ...this.keyboardCursor };
      e.preventDefault();
      return;
    }

    if ((e.key === 'Enter' || e.key === ' ') && this.selectedIdx !== null && this.keyboardCursor) {
      e.preventDefault();
      this.placePiece(this.selectedIdx, this.keyboardCursor.row, this.keyboardCursor.col);
    }
  };

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);
  }

  private unbindEvents() {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
  }
}
