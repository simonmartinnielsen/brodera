import { css, html, LitElement, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { t } from '../lib/i18n.ts';
import { loadImage } from '../lib/image.ts';
import { shared } from '../styles.ts';
import type { Crop, Rotation } from '../types.ts';

const FULL: Crop = { x: 0, y: 0, width: 1, height: 1 };
const MIN = 0.05;
const ASPECTS = [
  { key: 'free', ratio: null },
  { key: '1:1', ratio: 1 },
  { key: '4:3', ratio: 4 / 3 },
  { key: '3:4', ratio: 3 / 4 },
] as const;

type Drag = { mode: 'move' | 'nw' | 'ne' | 'sw' | 'se'; startX: number; startY: number; start: Crop };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface CropChange {
  rotation: Rotation;
  crop: Crop | null;
}

/**
 * Rotate in quarter turns and drag a crop rectangle over the photo.
 * Fires `crop-change` with { rotation, crop } when the user lets go.
 */
@customElement('crop-editor')
export class CropEditor extends LitElement {
  @property() src = '';
  @property({ type: Number }) rotation: Rotation = 0;
  @property({ attribute: false }) crop: Crop | null = null;

  @state() private box: Crop = FULL;
  @state() private aspect: (typeof ASPECTS)[number]['key'] = 'free';
  @query('canvas') private canvas!: HTMLCanvasElement;

  private bitmap: ImageBitmap | null = null;
  private drag: Drag | null = null;

  static styles = [
    shared,
    css`
      .stage {
        display: flex;
        justify-content: center;
        overflow: hidden;
        border-radius: 12px;
        background: var(--surface-2);
      }
      .frame {
        position: relative;
        touch-action: none;
        user-select: none;
      }
      canvas {
        display: block;
        max-width: 100%;
        max-height: 50vh;
      }
      .box {
        position: absolute;
        box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.5);
        outline: 2px solid #fff;
        cursor: move;
        background-image:
          linear-gradient(to right, transparent calc(33.33% - 0.5px), rgb(255 255 255 / 0.5) 0 calc(33.33% + 0.5px), transparent 0 calc(66.66% - 0.5px), rgb(255 255 255 / 0.5) 0 calc(66.66% + 0.5px), transparent 0),
          linear-gradient(to bottom, transparent calc(33.33% - 0.5px), rgb(255 255 255 / 0.5) 0 calc(33.33% + 0.5px), transparent 0 calc(66.66% - 0.5px), rgb(255 255 255 / 0.5) 0 calc(66.66% + 0.5px), transparent 0);
      }
      .handle {
        position: absolute;
        width: 22px;
        height: 22px;
        border: 3px solid #fff;
      }
      .nw { left: -4px; top: -4px; border-right: none; border-bottom: none; cursor: nwse-resize; }
      .ne { right: -4px; top: -4px; border-left: none; border-bottom: none; cursor: nesw-resize; }
      .sw { left: -4px; bottom: -4px; border-right: none; border-top: none; cursor: nesw-resize; }
      .se { right: -4px; bottom: -4px; border-left: none; border-top: none; cursor: nwse-resize; }
      .tools {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      .tools button {
        padding: 8px 12px;
        font-size: 14px;
      }
      .tools button.active {
        background: var(--accent);
        color: #fff;
      }
      .tools .spacer {
        flex: 1;
      }
    `,
  ];

  protected async willUpdate(changed: PropertyValues<this>) {
    if (changed.has('crop')) this.box = this.crop ?? FULL;
    if (changed.has('src') && this.src) {
      this.bitmap?.close();
      this.bitmap = await createImageBitmap(await loadImage(this.src));
      this.draw();
    }
  }

  protected updated(changed: PropertyValues<this>) {
    if (changed.has('rotation')) this.draw();
  }

  private draw() {
    const b = this.bitmap;
    if (!b || !this.canvas) return;
    const quarter = this.rotation === 90 || this.rotation === 270;
    const w = quarter ? b.height : b.width;
    const h = quarter ? b.width : b.height;
    const scale = Math.min(1, 900 / Math.max(w, h));
    this.canvas.width = Math.round(w * scale);
    this.canvas.height = Math.round(h * scale);
    const ctx = this.canvas.getContext('2d')!;
    ctx.setTransform(scale, 0, 0, scale, (w * scale) / 2, (h * scale) / 2);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.drawImage(b, -b.width / 2, -b.height / 2);
    // Keep the overlay matched to the canvas's new aspect ratio.
    this.requestUpdate();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.bitmap?.close();
    this.bitmap = null;
  }

  private emit(rotation: Rotation, crop: Crop | null) {
    const full = crop && crop.x <= 0.001 && crop.y <= 0.001 && crop.width >= 0.999 && crop.height >= 0.999;
    this.dispatchEvent(new CustomEvent<CropChange>('crop-change', { detail: { rotation, crop: full ? null : crop } }));
  }

  private rotate() {
    // A crop drawn on the old orientation no longer fits: start over.
    this.box = FULL;
    this.emit(((this.rotation + 90) % 360) as Rotation, null);
  }

  /** Width/height ratio of the photo as displayed. */
  private get photoRatio() {
    return this.canvas?.height ? this.canvas.width / this.canvas.height : 1;
  }

  private setAspect(key: (typeof ASPECTS)[number]['key']) {
    this.aspect = key;
    const ratio = ASPECTS.find((a) => a.key === key)!.ratio;
    if (!ratio) return;
    // Largest centred box with this aspect ratio.
    let width = 1;
    let height = this.photoRatio / ratio;
    if (height > 1) {
      width = ratio / this.photoRatio;
      height = 1;
    }
    this.box = { x: (1 - width) / 2, y: (1 - height) / 2, width, height };
    this.emit(this.rotation, this.box);
  }

  private onDown(e: PointerEvent) {
    const target = e.target as HTMLElement;
    const mode = (target.dataset.mode as Drag['mode'] | undefined) ?? null;
    if (!mode) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.drag = { mode, startX: e.clientX, startY: e.clientY, start: { ...this.box } };
    e.preventDefault();
  }

  private onMove(e: PointerEvent) {
    const d = this.drag;
    if (!d) return;
    const rect = this.canvas.getBoundingClientRect();
    const dx = (e.clientX - d.startX) / rect.width;
    const dy = (e.clientY - d.startY) / rect.height;
    const s = d.start;
    if (d.mode === 'move') {
      this.box = { ...s, x: clamp(s.x + dx, 0, 1 - s.width), y: clamp(s.y + dy, 0, 1 - s.height) };
      return;
    }
    let left = s.x;
    let top = s.y;
    let right = s.x + s.width;
    let bottom = s.y + s.height;
    if (d.mode.includes('w')) left = clamp(left + dx, 0, right - MIN);
    if (d.mode.includes('e')) right = clamp(right + dx, left + MIN, 1);
    if (d.mode.includes('n')) top = clamp(top + dy, 0, bottom - MIN);
    if (d.mode.includes('s')) bottom = clamp(bottom + dy, top + MIN, 1);
    const ratio = ASPECTS.find((a) => a.key === this.aspect)!.ratio;
    if (ratio) {
      // Keep the aspect ratio by adjusting height from width, anchored at the fixed edge.
      const height = ((right - left) * this.photoRatio) / ratio;
      if (d.mode.includes('n')) top = Math.max(0, bottom - height);
      else bottom = Math.min(1, top + height);
    }
    this.box = { x: left, y: top, width: right - left, height: bottom - top };
  }

  private onUp() {
    if (!this.drag) return;
    this.drag = null;
    this.emit(this.rotation, this.box);
  }

  render() {
    const b = this.box;
    const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
    return html`
      <div class="stage">
        <div class="frame" @pointerdown=${this.onDown} @pointermove=${this.onMove} @pointerup=${this.onUp} @pointercancel=${this.onUp}>
        <canvas></canvas>
        <div class="box" data-mode="move" style="left:${pct(b.x)};top:${pct(b.y)};width:${pct(b.width)};height:${pct(b.height)}">
          ${(['nw', 'ne', 'sw', 'se'] as const).map((m) => html`<div class="handle ${m}" data-mode=${m}></div>`)}
        </div>
        </div>
      </div>
      <div class="tools">
        ${ASPECTS.map(
          (a) => html`<button class=${this.aspect === a.key ? 'active' : ''} @click=${() => this.setAspect(a.key)}>
            ${a.key === 'free' ? t('crop.free') : a.key}
          </button>`,
        )}
        <span class="spacer"></span>
        <button @click=${() => {
          this.aspect = 'free';
          this.box = FULL;
          this.emit(this.rotation, null);
        }}>${t('crop.reset')}</button>
        <button @click=${this.rotate} title=${t('crop.rotate')}>↻ ${t('crop.rotate')}</button>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'crop-editor': CropEditor;
  }
}
