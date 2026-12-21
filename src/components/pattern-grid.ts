import { css, html, LitElement } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';
import { isLightColor } from '../lib/color.ts';
import type { DecodedPattern } from '../lib/pattern.ts';

export type GridMode = 'view' | 'paint' | 'stitch';

/** Detail of `cells` events: stitch indexes touched by the pointer, and whether a stroke just began. */
export interface CellsDetail {
  cells: number[];
  start: boolean;
}

/**
 * Cross-stitch chart drawn on a canvas, with optional symbols and a 10-stitch guide grid.
 * In paint and stitch modes, pointer strokes fire `cells` events and `stroke-end` when done.
 * The parent may change `pattern.cells` in place and call `redraw()`.
 */
@customElement('pattern-grid')
export class PatternGrid extends LitElement {
  @property({ attribute: false }) pattern!: DecodedPattern;
  /** Pixels per stitch. `null` = fit the whole pattern into the available space. */
  @property({ attribute: false }) cellSize: number | null = null;
  @property({ type: Boolean }) showSymbols = false;
  @property() mode: GridMode = 'view';
  /** Palette slot to emphasise; other colours are faded. */
  @property({ type: Number }) highlight: number | null = null;
  /** Optional per-stitch "done" test, for progress tracking. */
  @property({ attribute: false }) isDone: ((i: number) => boolean) | null = null;

  @query('canvas') canvas!: HTMLCanvasElement;

  private lastCell = -1;
  private resizeObserver = new ResizeObserver(() => {
    if (this.cellSize === null) this.redraw();
  });

  connectedCallback() {
    super.connectedCallback();
    this.resizeObserver.observe(this);
  }

  disconnectedCallback() {
    this.resizeObserver.disconnect();
    super.disconnectedCallback();
  }

  /** The cell size actually drawn: the explicit one, or the one that fits. */
  get effectiveCellSize(): number {
    if (this.cellSize !== null) return this.cellSize;
    if (!this.pattern) return 12;
    // Room inside the host: its width minus the canvas margins, and at most 70% of the viewport height.
    const width = Math.max(50, this.clientWidth - 18);
    const height = Math.max(50, window.innerHeight * 0.7 - 18);
    return Math.max(1, Math.min(width / this.pattern.width, height / this.pattern.height, 40));
  }

  static styles = css`
    :host {
      display: block;
      overflow: auto;
      background: #fff;
      border-radius: 8px;
      max-height: 70vh;
    }
    canvas {
      display: block;
      margin: 8px;
    }
    :host([mode='paint']) canvas,
    :host([mode='stitch']) canvas {
      cursor: crosshair;
      touch-action: none;
    }
  `;

  render() {
    return html`<canvas @pointerdown=${this.onDown} @pointermove=${this.onMove} @pointerup=${this.onUp}
      @pointercancel=${this.onUp}></canvas>`;
  }

  updated() {
    this.setAttribute('mode', this.mode);
    this.redraw();
  }

  /** The chart as a PNG blob, for download or sharing. */
  toBlob(): Promise<Blob | null> {
    return new Promise((resolve) => this.canvas.toBlob(resolve, 'image/png'));
  }

  private cellAt(e: PointerEvent): number {
    const rect = this.canvas.getBoundingClientRect();
    const size = this.effectiveCellSize;
    const x = Math.floor((e.clientX - rect.left) / size);
    const y = Math.floor((e.clientY - rect.top) / size);
    if (x < 0 || y < 0 || x >= this.pattern.width || y >= this.pattern.height) return -1;
    return y * this.pattern.width + x;
  }

  private emit(cells: number[], start: boolean) {
    this.dispatchEvent(new CustomEvent<CellsDetail>('cells', { detail: { cells, start } }));
  }

  private onDown(e: PointerEvent) {
    if (this.mode === 'view' || e.button !== 0) return;
    const cell = this.cellAt(e);
    if (cell < 0) return;
    this.canvas.setPointerCapture(e.pointerId);
    this.lastCell = cell;
    this.emit([cell], true);
    e.preventDefault();
  }

  private onMove(e: PointerEvent) {
    if (this.lastCell < 0) return;
    const cell = this.cellAt(e);
    if (cell < 0 || cell === this.lastCell) return;
    // Fill the gap between pointer samples so fast strokes leave no holes.
    const w = this.pattern.width;
    const [x0, y0, x1, y1] = [this.lastCell % w, Math.floor(this.lastCell / w), cell % w, Math.floor(cell / w)];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    const cells: number[] = [];
    for (let s = 1; s <= steps; s++) {
      cells.push(Math.round(y0 + ((y1 - y0) * s) / steps) * w + Math.round(x0 + ((x1 - x0) * s) / steps));
    }
    this.lastCell = cell;
    this.emit(cells, false);
  }

  private onUp() {
    if (this.lastCell < 0) return;
    this.lastCell = -1;
    this.dispatchEvent(new Event('stroke-end'));
  }

  redraw() {
    const { pattern, showSymbols, highlight, isDone } = this;
    if (!pattern || !this.canvas) return;
    const cellSize = this.effectiveCellSize;
    // Cell edges on whole pixels, so fractional (fitted) sizes stay crisp and seamless.
    const at = (i: number) => Math.round(i * cellSize);

    const dpr = window.devicePixelRatio || 1;
    const w = at(pattern.width);
    const h = at(pattern.height);
    const canvas = this.canvas;
    if (canvas.width !== (w + 1) * dpr || canvas.height !== (h + 1) * dpr) {
      canvas.width = (w + 1) * dpr;
      canvas.height = (h + 1) * dpr;
      canvas.style.width = `${w + 1}px`;
      canvas.style.height = `${h + 1}px`;
    }

    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0.5, 0.5);
    ctx.clearRect(-1, -1, w + 2, h + 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(cellSize * 0.6)}px system-ui, sans-serif`;

    const colors = pattern.threads.map((t) => t.hex);
    const ink = colors.map((c) => (isLightColor(c) ? '#000' : '#fff'));
    const symbols = showSymbols && cellSize >= 8;

    for (let y = 0; y < pattern.height; y++) {
      const py = at(y);
      const ch = at(y + 1) - py;
      for (let x = 0; x < pattern.width; x++) {
        const i = y * pattern.width + x;
        const slot = pattern.cells[i];
        const px = at(x);
        const cw = at(x + 1) - px;
        ctx.fillStyle = colors[slot];
        ctx.fillRect(px, py, cw, ch);
        if (symbols) {
          ctx.fillStyle = ink[slot];
          ctx.fillText(pattern.symbols[slot], px + cw / 2, py + ch / 2 + 1);
        }
        const faded = highlight !== null && slot !== highlight;
        const done = isDone?.(i) ?? false;
        if (faded || done) {
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillRect(px, py, cw, ch);
        }
        if (done && cellSize >= 6) {
          ctx.strokeStyle = 'rgba(0,0,0,0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px + 2, py + 2);
          ctx.lineTo(px + cw - 2, py + ch - 2);
          ctx.moveTo(px + cw - 2, py + 2);
          ctx.lineTo(px + 2, py + ch - 2);
          ctx.stroke();
        }
      }
    }

    // Thin lines per stitch (only when cells are big enough to see them), heavier every 10 stitches.
    const line = (i: number, vertical: boolean) => {
      const major = i % 10 === 0;
      if (!major && cellSize < 4) return;
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(at(i), 0);
        ctx.lineTo(at(i), h);
      } else {
        ctx.moveTo(0, at(i));
        ctx.lineTo(w, at(i));
      }
      ctx.strokeStyle = major ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.2)';
      ctx.lineWidth = major ? 1 : 0.5;
      ctx.stroke();
    };
    for (let x = 0; x <= pattern.width; x++) line(x, true);
    for (let y = 0; y <= pattern.height; y++) line(y, false);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, w, h);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'pattern-grid': PatternGrid;
  }
}
