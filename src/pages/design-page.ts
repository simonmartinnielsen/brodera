import { css, html, LitElement } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import type { CellsDetail, GridMode, PatternGrid } from '../components/pattern-grid.ts';
import type { ThreadPicker } from '../components/thread-picker.ts';
import { icons } from '../icons.ts';
import { FABRIC_COUNT, finishedSizeCm } from '../lib/fabric.ts';
import { formatNumber, t } from '../lib/i18n.ts';
import {
  addThread,
  bytesToBase64,
  clonePattern,
  type DecodedPattern,
  decodePattern,
  encodePattern,
  swapThread,
} from '../lib/pattern.ts';
import { generateInWorker } from '../lib/pattern-client.ts';
import { decodeProgress, doneCounts, isDone, progressFraction, setDone } from '../lib/progress.ts';
import { back, navigate } from '../lib/router.ts';
import { StoreController } from '../lib/store-controller.ts';
import { showToast } from '../lib/toast.ts';
import { shared } from '../styles.ts';
import { DEFAULT_SETTINGS, type Design } from '../types.ts';
import '../components/pattern-grid.ts';
import '../components/color-legend.ts';
import '../components/thread-picker.ts';
import '../components/design-tabs.ts';

type ViewMode = 'original' | 'pattern';

@customElement('design-page')
export class DesignPage extends LitElement {
  @property() designId = '';

  @state() private viewMode: ViewMode = 'pattern';
  @state() private processing = false;
  @state() private error = '';
  @state() private showSymbols = false;
  /** Pixels per stitch; null = fit the whole pattern on screen (the default). */
  @state() private cellSize: number | null = null;
  @state() private legendOpen = false;
  @state() private draft: { name: string; description: string } | null = null;

  @state() private gridMode: GridMode = 'view';
  @state() private highlight: number | null = null;
  @state() private activeSlot = 0;
  @state() private saving = false;

  @query('pattern-grid') private grid?: PatternGrid;
  @query('thread-picker') private picker!: ThreadPicker;

  /** Editable copy of the pattern while in paint mode. */
  private working: DecodedPattern | null = null;
  /** Editable progress while in stitch mode. */
  private stitchBits: Uint8Array | null = null;
  private stitchValue = true;
  private progressCache: { key: string | null; n: number; bits: Uint8Array } | null = null;
  private saveTimer?: ReturnType<typeof setTimeout>;

  private data = new StoreController(this);
  private processedFor = '';

  static styles = [
    shared,
    css`
      .image {
        position: relative;
        background: var(--surface);
        border-radius: 12px;
        overflow: hidden;
        margin-bottom: 16px;
        min-height: 120px;
      }
      .image img {
        display: block;
        width: 100%;
        max-height: 60vh;
        object-fit: contain;
        image-rendering: pixelated;
      }
      .overlay {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        background: color-mix(in srgb, var(--bg) 70%, transparent);
      }
      .settings .row {
        display: flex;
        justify-content: space-between;
        padding: 6px 0;
      }
      .settings .row span:last-child {
        font-weight: 600;
      }
      .toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }
      .toolbar .actions,
      .toolbar .zoom {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .toolbar .zoom {
        flex-wrap: nowrap;
      }
      .toolbar button,
      .toolbar a.button {
        padding: 8px 12px;
        font-size: 14px;
      }
      .symbols {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin: 8px 0 16px;
        font-size: 14px;
      }
      details.threads {
        margin-top: 16px;
        background: var(--surface);
        border-radius: 12px;
      }
      details.threads summary {
        cursor: pointer;
        padding: 14px 16px;
        font-weight: 600;
        list-style: none;
        display: flex;
        justify-content: space-between;
      }
      details.threads summary::-webkit-details-marker {
        display: none;
      }
      details.threads summary::after {
        content: '▾';
        transition: transform 0.15s;
      }
      details.threads[open] summary::after {
        transform: rotate(180deg);
      }
      details.threads color-legend {
        padding: 0 8px 8px;
      }
      .meta {
        font-size: 14px;
        color: var(--muted);
        margin-bottom: 12px;
      }
      .error {
        color: var(--danger);
        margin-bottom: 12px;
      }
      .description {
        white-space: pre-wrap;
        line-height: 1.5;
      }
      pattern-grid {
        margin-bottom: 16px;
      }
      .progress {
        height: 6px;
        border-radius: 3px;
        background: var(--surface-2);
        margin-bottom: 12px;
        overflow: hidden;
      }
      .progress div {
        height: 100%;
        background: var(--success);
      }
      .hint {
        font-size: 14px;
        margin: 0 0 8px;
      }
      .description-section {
        margin-top: 24px;
      }
      @media (min-width: 900px) {
        .side details.threads {
          margin-top: 16px;
        }
        .layout .main .image img {
          max-height: 75vh;
        }
      }
      .details-form {
        margin-bottom: 16px;
      }
      .form-buttons {
        display: flex;
        gap: 12px;
        justify-content: flex-end;
      }
    `,
  ];

  private get design(): Design | null {
    return this.data.store.get(this.designId);
  }

  protected willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has('designId')) {
      // The Original tab links here with ?view=original.
      this.viewMode = new URLSearchParams(location.search).get('view') === 'original' ? 'original' : 'pattern';
      this.cellSize = null;
      this.legendOpen = false;
      this.processedFor = '';
      this.error = '';
      this.draft = null;
      this.gridMode = 'view';
      this.highlight = null;
      this.working = null;
      this.stitchBits = null;
      void this.data.store.fetch(this.designId);
    }
  }

  protected updated() {
    // Generate the first pattern the first time a new design is opened.
    const d = this.design;
    if (d && !d.pattern && !this.processing && this.processedFor !== d.id) {
      this.processedFor = d.id;
      void this.process(d);
    }
  }

  private async process(d: Design) {
    this.processing = true;
    try {
      const settings = { ...DEFAULT_SETTINGS, ...d.settings };
      const result = await generateInWorker(await this.data.store.photo(d.id), settings);
      await this.data.store.savePattern(d.id, settings, result.pattern, result.preview);
    } catch (err) {
      console.error('Pattern generation failed:', err);
      this.error = t('design.generateFailed');
      this.viewMode = 'original';
    } finally {
      this.processing = false;
    }
  }

  private async deleteDesign() {
    const d = this.design;
    if (!d) return;
    await this.data.store.remove(d.id);
    navigate('/');
    showToast({
      message: t('design.deleted', { name: d.name }),
      durationMs: 8000,
      action: {
        label: t('design.undo'),
        run: async () => {
          try {
            await this.data.store.restore(d.id);
          } catch {
            showToast({ message: t('design.restoreFailed') });
          }
        },
      },
    });
  }

  // Save pending edits as soon as the page is hidden (tab closed, app switched): the browser
  // may stop the page before the debounced save runs.
  private onHidden = (e: Event) => {
    if (e.type === 'pagehide' || document.visibilityState === 'hidden') void this.flushEdits();
  };

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('visibilitychange', this.onHidden);
    window.addEventListener('pagehide', this.onHidden);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('visibilitychange', this.onHidden);
    window.removeEventListener('pagehide', this.onHidden);
    void this.flushEdits();
  }

  // --- Painting -----------------------------------------------------------

  private startPainting() {
    const d = this.design;
    if (!d?.pattern) return;
    this.working = clonePattern(decodePattern(d.pattern));
    this.activeSlot = this.highlight ?? 0;
    this.highlight = null;
    this.legendOpen = true; // threads are picked from the legend
    this.gridMode = 'paint';
  }

  private async stopPainting() {
    await this.flushEdits();
    this.working = null;
    this.gridMode = 'view';
  }

  private onCells(e: CustomEvent<CellsDetail>) {
    const { cells, start } = e.detail;
    if (this.gridMode === 'paint' && this.working) {
      for (const i of cells) this.working.cells[i] = this.activeSlot;
    } else if (this.gridMode === 'stitch' && this.stitchBits) {
      // A stroke ticks stitches off, or clears them if it starts on a done stitch.
      if (start) this.stitchValue = !isDone(this.stitchBits, cells[0]);
      for (const i of cells) setDone(this.stitchBits, i, this.stitchValue);
      this.requestUpdate();
    }
    this.grid?.redraw();
  }

  // --- Progress -------------------------------------------------------------

  /** Current progress bits: the live copy while stitching, otherwise decoded from the design. */
  private progressBits(d: Design, cellCount: number): Uint8Array {
    if (this.stitchBits) return this.stitchBits;
    const c = this.progressCache;
    if (c && c.key === d.progress && c.n === cellCount) return c.bits;
    const bits = decodeProgress(d.progress, cellCount);
    this.progressCache = { key: d.progress, n: cellCount, bits };
    return bits;
  }

  private startStitching() {
    const d = this.design;
    if (!d?.pattern) return;
    this.stitchBits = this.progressBits(d, d.pattern.width * d.pattern.height).slice();
    this.gridMode = 'stitch';
  }

  private async stopStitching() {
    await this.flushEdits();
    this.stitchBits = null;
    this.gridMode = 'view';
  }

  private scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.flushEdits(), 800);
  }

  private async flushEdits() {
    clearTimeout(this.saveTimer);
    const d = this.design;
    if (!d || (!this.working && !this.stitchBits)) return;
    this.saving = true;
    try {
      if (this.working) {
        // Painting keeps the pattern size, so progress carries over.
        await this.data.store.update(d.id, {
          pattern: { ...encodePattern(this.working), edited: true },
          progress: d.progress,
        });
      } else if (this.stitchBits) {
        await this.data.store.update(d.id, { progress: bytesToBase64(this.stitchBits) });
      }
    } catch (err) {
      this.error = t('design.saveFailed', { error: err instanceof Error ? err.message : String(err) });
    } finally {
      this.saving = false;
    }
  }

  private async addPaintThread() {
    const thread = await this.picker.open(t('picker.add'));
    if (!thread || !this.working) return;
    this.activeSlot = addThread(this.working, thread.id);
    this.requestUpdate();
  }

  private async swapPaintThread(slot: number) {
    const w = this.working;
    if (!w) return;
    const thread = await this.picker.open(t('picker.swap', { id: w.threads[slot].id }));
    if (!thread) return;
    swapThread(w, slot, thread.id);
    this.requestUpdate();
    this.grid?.redraw();
    this.scheduleSave();
  }

  private onLegendSelect(e: CustomEvent<number>) {
    if (this.gridMode === 'paint') this.activeSlot = e.detail;
    else this.highlight = this.highlight === e.detail ? null : e.detail;
  }

  private startEditing() {
    const d = this.design;
    if (d) this.draft = { name: d.name, description: d.description };
  }

  private async saveDetails(e: Event) {
    e.preventDefault();
    const d = this.design;
    if (!d || !this.draft) return;
    if (!this.draft.name.trim()) {
      this.error = t('new.needName');
      return;
    }
    try {
      await this.data.store.update(d.id, { name: this.draft.name.trim(), description: this.draft.description.trim() });
      this.draft = null;
      this.error = '';
    } catch (err) {
      this.error = t('design.saveFailed', { error: err instanceof Error ? err.message : String(err) });
    }
  }

  private renderDetailsForm() {
    const draft = this.draft!;
    return html`
      <form class="card details-form" @submit=${this.saveDetails}>
        <label class="field">
          <span>${t('design.name')}</span>
          <input type="text" maxlength="100" .value=${draft.name}
            @input=${(e: Event) => {
              this.draft = { ...draft, name: (e.target as HTMLInputElement).value };
            }} />
        </label>
        <label class="field">
          <span>${t('design.description')}</span>
          <textarea maxlength="2000" .value=${draft.description}
            @input=${(e: Event) => {
              this.draft = { ...this.draft!, description: (e.target as HTMLTextAreaElement).value };
            }}></textarea>
        </label>
        <div class="form-buttons">
          <button type="button" @click=${() => {
            this.draft = null;
          }}>${t('common.cancel')}</button>
          <button class="primary" type="submit">${t('common.save')}</button>
        </div>
      </form>
    `;
  }

  private async downloadPattern() {
    const d = this.design;
    const blob = await this.grid?.toBlob();
    if (!d || !blob) return;
    const fileName = `${d.name.replace(/[^\w\- ]+/g, '').trim() || 'pattern'}-pattern.png`;
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t('design.patternFile', { name: d.name }) });
        return;
      } catch (err) {
        if ((err as DOMException).name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  render() {
    const d = this.design;
    if (!d) {
      return this.data.store.isFetching(this.designId)
        ? html`<div class="center"><div class="spinner"></div></div>`
        : html`<div class="center"><p>${t('design.notFound')}</p><button class="primary" @click=${() => navigate('/')}>${t('common.goBack')}</button></div>`;
    }

    const settings = { ...DEFAULT_SETTINGS, ...d.settings };
    const size = d.pattern
      ? `${formatNumber(finishedSizeCm(d.pattern.width, settings.fabric), 1)} × ${formatNumber(finishedSizeCm(d.pattern.height, settings.fabric), 1)} cm`
      : '–';
    const mode = this.viewMode === 'pattern' && !d.pattern ? 'original' : this.viewMode;

    return html`
      <div class="page">
        <div class="header">
          <button class="link" title=${t('common.back')} @click=${() => back()}>${icons.back()}</button>
          <h1>${d.name}</h1>
          <button class="link" title=${t('design.edit')} @click=${this.startEditing}>${icons.pencil(20)}</button>
          <button class="danger" title=${t('design.delete')} @click=${this.deleteDesign}>${icons.trash(22)}</button>
        </div>

        ${this.draft ? this.renderDetailsForm() : null}
        <div class="layout">
          <div class="main">
            <design-tabs .designId=${d.id} .active=${mode}
              .patternLabel=${this.processing ? t('design.processing') : ''}></design-tabs>
            ${this.error ? html`<div class="error" role="alert">${this.error}</div>` : null}
            ${mode === 'pattern' ? this.renderPattern(d) : this.renderImage(d)}
          </div>

          <div class="side">
            <div class="card settings">
              <div class="row"><span>${t('design.width')}</span><span>${t('design.stitchesN', { n: settings.widthStitches })}</span></div>
              <div class="row"><span>${t('design.maxColors')}</span><span>${settings.maxColors}</span></div>
              <div class="row"><span>${t('design.fabric')}</span><span>Aida ${FABRIC_COUNT[settings.fabric]} · ${size}</span></div>
              <div class="row"><span>${t('design.grayscale')}</span><span>${settings.grayscale ? t('design.on') : t('design.off')}</span></div>
            </div>

            ${mode === 'pattern' ? this.renderLegend(d) : null}

            ${
              d.description
                ? html`<div class="section description-section">
                  <h2>${t('design.description')}</h2>
                  <p class="description muted">${d.description}</p>
                </div>`
                : null
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderImage(d: Design) {
    return html`
      <div class="image">
        <img src=${d.imageUrl} alt=${d.name} />
        ${this.processing ? html`<div class="overlay"><div class="spinner"></div><span>${t('design.processing')}</span></div>` : null}
      </div>
    `;
  }

  /** The pattern as shown: the live copy while painting, otherwise the saved one. */
  private shownPattern(d: Design): DecodedPattern {
    return this.gridMode === 'paint' && this.working ? this.working : decodePattern(d.pattern!);
  }

  private zoom(factor: number) {
    const current = this.grid?.effectiveCellSize ?? 12;
    this.cellSize = Math.min(60, Math.max(1, current * factor));
  }

  private renderPattern(d: Design) {
    const painting = this.gridMode === 'paint' && this.working;
    const stitching = this.gridMode === 'stitch';
    const p = this.shownPattern(d);
    const bits = this.progressBits(d, p.cells.length);
    const fraction = progressFraction(bits, p.cells.length);
    const busy = this.saving ? t('paint.saving') : t('paint.done');
    return html`
      <div class="meta">
        ${t('design.meta', { w: p.width, h: p.height, n: p.threads.length })}
        ${fraction > 0 ? html` · ${t('stitch.progress', { percent: `${formatNumber(fraction * 100, fraction < 0.1 ? 1 : 0)} %` })}` : null}
      </div>
      ${
        // Always shown while stitching, so the chart does not jump when the first stitch is ticked.
        fraction > 0 || stitching
          ? html`<div class="progress"><div style="width:${fraction * 100}%"></div></div>`
          : null
      }
      <div class="toolbar">
        <div class="actions">
          ${
            painting
              ? html`<button class="primary" @click=${this.stopPainting}>${busy}</button>
                  <button @click=${this.addPaintThread}>+ ${t('paint.addThread')}</button>`
              : stitching
                ? html`<button class="primary" @click=${this.stopStitching}>${busy}</button>`
                : html`<button @click=${this.startStitching}>${icons.check(18)} ${t('stitch.start')}</button>
                    <button @click=${this.startPainting}>${icons.pencil(18)} ${t('paint.edit')}</button>
                    <button title=${t('design.download')} @click=${this.downloadPattern}>${icons.download(18)} PNG</button>
                    <a class="button" href="/design/${d.id}/print">${t('print.open')}</a>`
          }
        </div>
        <div class="zoom">
          ${
            this.cellSize !== null
              ? html`<button title=${t('design.fit')} aria-label=${t('design.fit')} @click=${() => {
                  this.cellSize = null;
                }}>${icons.fit(18)}</button>`
              : null
          }
          <button title=${t('design.zoomOut')} aria-label=${t('design.zoomOut')} @click=${() => this.zoom(1 / 1.5)}>${icons.zoomOut(18)}</button>
          <button title=${t('design.zoomIn')} aria-label=${t('design.zoomIn')} @click=${() => this.zoom(1.5)}>${icons.zoomIn(18)}</button>
        </div>
      </div>
      ${
        painting
          ? html`<p class="muted hint">${t('paint.hint')}</p>`
          : stitching
            ? html`<p class="muted hint">${t('stitch.hint')}</p>`
            : null
      }
      <pattern-grid .pattern=${p} .cellSize=${this.cellSize} .showSymbols=${this.showSymbols} .mode=${this.gridMode}
        .highlight=${this.highlight} .isDone=${fraction > 0 || stitching ? (i: number) => isDone(bits, i) : null}
        @cells=${this.onCells} @stroke-end=${this.scheduleSave}></pattern-grid>
      <label class="symbols"><input type="checkbox" .checked=${this.showSymbols} @change=${(e: Event) => {
        this.showSymbols = (e.target as HTMLInputElement).checked;
      }} /> ${t('design.symbols')}</label>
      <thread-picker></thread-picker>
    `;
  }

  /** Thread colours, in an accordion that starts collapsed. */
  private renderLegend(d: Design) {
    if (!d.pattern) return null;
    const painting = this.gridMode === 'paint' && this.working;
    const stitching = this.gridMode === 'stitch';
    const p = this.shownPattern(d);
    const bits = this.progressBits(d, p.cells.length);
    const tracking = stitching || progressFraction(bits, p.cells.length) > 0;
    return html`
      <details class="threads" .open=${this.legendOpen} @toggle=${(e: Event) => {
        this.legendOpen = (e.target as HTMLDetailsElement).open;
      }}>
        <summary>${t('legend.title', { n: p.threads.length })}</summary>
        <color-legend hide-title .pattern=${p} .fabric=${{ ...DEFAULT_SETTINGS, ...d.settings }.fabric}
          .selected=${painting ? this.activeSlot : this.highlight} ?editable=${!!painting}
          .done=${tracking ? doneCounts(p, bits) : null}
          @select=${this.onLegendSelect} @swap=${(e: CustomEvent<number>) => this.swapPaintThread(e.detail)}></color-legend>
      </details>
    `;
  }
}
