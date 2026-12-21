import { css, html, LitElement, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { CropChange } from '../components/crop-editor.ts';
import { FABRIC_COUNT, FABRICS, type Fabric, finishedSizeCm } from '../lib/fabric.ts';
import type { GenerateResult } from '../lib/generate.ts';
import { formatNumber, t } from '../lib/i18n.ts';
import { patternToDataUrl } from '../lib/image.ts';
import { decodePattern } from '../lib/pattern.ts';
import { generateInWorker } from '../lib/pattern-client.ts';
import { back, navigate } from '../lib/router.ts';
import { StoreController } from '../lib/store-controller.ts';
import { shared } from '../styles.ts';
import '../components/crop-editor.ts';
import '../components/design-tabs.ts';
import { icons } from '../icons.ts';
import { DEFAULT_SETTINGS, LIMITS, type PatternSettings } from '../types.ts';

@customElement('edit-design-page')
export class EditDesignPage extends LitElement {
  @property() designId = '';

  @state() private settings: PatternSettings = { ...DEFAULT_SETTINGS };
  @state() private result: GenerateResult | null = null;
  @state() private processing = false;
  @state() private saving = false;

  private data = new StoreController(this);
  private loadedFor = '';
  private runId = 0;
  private timer?: ReturnType<typeof setTimeout>;

  static styles = [
    shared,
    css`
      @media (min-width: 900px) {
        /* Keep the live preview in view while adjusting the controls. */
        .layout > .main {
          position: sticky;
          top: 24px;
        }
        .preview img {
          max-height: calc(100vh - 220px);
        }
      }
      .save {
        padding: 8px 16px;
      }
      .preview {
        position: relative;
        background: var(--surface);
        border-radius: 12px;
        overflow: hidden;
        margin-bottom: 8px;
      }
      .preview img {
        display: block;
        width: 100%;
        max-height: 50vh;
        object-fit: contain;
        image-rendering: pixelated;
      }
      .preview .spinner {
        position: absolute;
        top: 12px;
        right: 12px;
      }
      .summary {
        font-size: 14px;
        color: var(--muted);
        margin-bottom: 16px;
        text-align: center;
      }
      .controls {
        display: grid;
        gap: 12px;
      }
      .head {
        display: flex;
        justify-content: space-between;
        font-weight: 600;
      }
      .head .value {
        color: var(--accent);
      }
      .desc {
        font-size: 13px;
        color: var(--muted);
        margin: 4px 0 8px;
      }
      input[type='range'] {
        width: 100%;
        accent-color: var(--accent);
      }
      .toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        cursor: pointer;
      }
      .toggle input {
        width: 22px;
        height: 22px;
        accent-color: var(--accent);
      }
      .fabrics {
        display: flex;
        gap: 8px;
      }
      .fabrics button {
        flex: 1;
        padding: 8px;
      }
      .fabrics button.active {
        background: var(--accent);
        color: #fff;
      }
    `,
  ];

  protected willUpdate(changed: PropertyValues) {
    if (changed.has('designId')) void this.data.store.fetch(this.designId);
    const d = this.data.store.get(this.designId);
    if (d && this.loadedFor !== d.id) {
      this.loadedFor = d.id;
      this.settings = { ...DEFAULT_SETTINGS, ...d.settings };
      this.result = null;
      void this.refresh();
    }
  }

  private async refresh() {
    const d = this.data.store.get(this.designId);
    if (!d) return;
    const id = ++this.runId;
    this.processing = true;
    try {
      const result = await generateInWorker(await this.data.store.photo(d.id), this.settings);
      if (id === this.runId) this.result = result;
    } catch (err) {
      console.error('Pattern generation failed:', err);
    } finally {
      if (id === this.runId) this.processing = false;
    }
  }

  private changeMany(patch: Partial<PatternSettings>) {
    this.settings = { ...this.settings, ...patch };
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.refresh(), 120);
  }

  private change<K extends keyof PatternSettings>(key: K, value: PatternSettings[K]) {
    this.settings = { ...this.settings, [key]: value };
    // Fabric only changes the finished size, not the pattern.
    if (key === 'fabric') return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.refresh(), 120);
  }

  private async save() {
    const d = this.data.store.get(this.designId);
    if (!d || !this.result) return;
    this.saving = true;
    try {
      if ((d.pattern?.edited || d.progress) && !confirm(t('edit.confirmReset'))) return;
      await this.data.store.savePattern(d.id, this.settings, this.result.pattern, this.result.preview);
      navigate(`/design/${d.id}`);
    } finally {
      this.saving = false;
    }
  }

  private slider(key: 'widthStitches' | 'maxColors', label: string, description: string) {
    const { min, max } = LIMITS[key];
    return html`
      <div class="card">
        <div class="head"><span>${label}</span><span class="value">${this.settings[key]}</span></div>
        <div class="desc">${description}</div>
        <input type="range" min=${min} max=${max} step="1" .value=${String(this.settings[key])} aria-label=${label}
          @input=${(e: Event) => this.change(key, Number((e.target as HTMLInputElement).value))} />
      </div>
    `;
  }

  render() {
    const d = this.data.store.get(this.designId);
    if (!d) {
      return this.data.store.isFetching(this.designId)
        ? html`<div class="center"><div class="spinner"></div></div>`
        : html`<div class="center"><p>${t('design.notFound')}</p><button class="primary" @click=${() => navigate('/')}>${t('common.goBack')}</button></div>`;
    }

    const p = this.result ? decodePattern(this.result.pattern) : null;
    const { fabric } = this.settings;

    return html`
      <div class="page">
        <div class="header">
          <button class="link" title=${t('common.back')} @click=${() => back(`/design/${d.id}`)}>${icons.back()}</button>
          <h1>${d.name}</h1>
          <button class="primary save" ?disabled=${!this.result || this.processing || this.saving} @click=${this.save}>${t('common.save')}</button>
        </div>

        <div class="layout">
        <div class="main">
        <design-tabs .designId=${d.id} active="edit"></design-tabs>
        <div class="preview">
          <img src=${p ? patternToDataUrl(p) : (d.previewUrl ?? d.imageUrl)} alt=${t('edit.preview')} />
          ${this.processing ? html`<div class="spinner"></div>` : null}
        </div>
        ${
          p
            ? html`<div class="summary">
                ${t('edit.summary', {
                  w: p.width,
                  h: p.height,
                  n: p.threads.length,
                  size: `${formatNumber(finishedSizeCm(p.width, fabric), 1)} × ${formatNumber(finishedSizeCm(p.height, fabric), 1)} cm`,
                })}
              </div>`
            : null
        }
        </div>

        <div class="side controls">
          <div class="card">
            <div class="head" style="margin-bottom:8px">${t('crop.title')}</div>
            <crop-editor .src=${d.imageUrl} .rotation=${this.settings.rotation} .crop=${this.settings.crop}
              @crop-change=${(e: CustomEvent<CropChange>) => this.changeMany(e.detail)}></crop-editor>
          </div>
          ${this.slider('widthStitches', t('edit.width'), t('edit.widthHint'))}
          ${this.slider('maxColors', t('edit.maxColors'), t('edit.maxColorsHint'))}
          <div class="card">
            <div class="head">${t('edit.fabric')}</div>
            <div class="desc">${t('edit.fabricHint')}</div>
            <div class="fabrics">
              ${FABRICS.map(
                (
                  f: Fabric,
                ) => html`<button class=${f === fabric ? 'active' : ''} @click=${() => this.change('fabric', f)}>
                  ${FABRIC_COUNT[f]}
                </button>`,
              )}
            </div>
          </div>
          <label class="card toggle">
            <div>
              <div class="head">${t('edit.grayscale')}</div>
              <div class="desc">${t('edit.grayscaleHint')}</div>
            </div>
            <input type="checkbox" .checked=${this.settings.grayscale}
              @change=${(e: Event) => this.change('grayscale', (e.target as HTMLInputElement).checked)} />
          </label>
        </div>
        </div>
      </div>
    `;
  }
}
