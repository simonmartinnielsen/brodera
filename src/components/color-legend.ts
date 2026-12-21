import { css, html, LitElement } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { type Fabric, skeinsNeeded } from '../lib/fabric.ts';
import { formatNumber, t } from '../lib/i18n.ts';
import { type DecodedPattern, stitchCounts } from '../lib/pattern.ts';
import { shared } from '../styles.ts';

/** Thread list for a pattern: swatch, DMC number, name, symbol and stitch count. */
@customElement('color-legend')
export class ColorLegend extends LitElement {
  @property({ attribute: false }) pattern!: DecodedPattern;
  /** Selected palette slot (highlighted colour or paint colour). */
  @property({ type: Number }) selected: number | null = null;
  /** Done stitches per slot, when tracking progress. */
  @property({ attribute: false }) done: number[] | null = null;
  /** When set, shows a skein estimate per thread. */
  @property() fabric: Fabric | null = null;
  /** Leave out the heading, e.g. when an accordion around the legend shows it. */
  @property({ type: Boolean, attribute: 'hide-title' }) hideTitle = false;
  /** Show a swap button per thread. */
  @property({ type: Boolean }) editable = false;

  private select(slot: number) {
    this.dispatchEvent(new CustomEvent<number>('select', { detail: slot }));
  }

  private swap(e: Event, slot: number) {
    e.stopPropagation();
    this.dispatchEvent(new CustomEvent<number>('swap', { detail: slot }));
  }

  static styles = [
    shared,
    css`
      .list {
        display: grid;
        gap: 8px;
      }
      .item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        border-radius: 8px;
        background: var(--surface);
      }
      .swatch {
        width: 32px;
        height: 32px;
        border-radius: 6px;
        border: 1px solid var(--border);
        flex: none;
      }
      .details {
        flex: 1;
        min-width: 0;
      }
      .dmc {
        font-weight: 600;
        font-size: 14px;
      }
      .name {
        font-size: 12px;
        color: var(--muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .count {
        text-align: right;
        font-size: 12px;
        color: var(--muted);
      }
      .item {
        cursor: pointer;
      }
      .item.selected {
        outline: 2px solid var(--accent);
      }
      .swap {
        padding: 6px 10px;
      }
      .symbol {
        font-size: 20px;
        font-weight: 700;
        width: 30px;
        text-align: center;
      }
    `,
  ];

  render() {
    const p = this.pattern;
    if (!p) return null;
    const counts = stitchCounts(p);
    // Palette slots are already ordered by usage.
    return html`
      ${this.hideTitle ? null : html`<h2>${t('legend.title', { n: p.threads.length })}</h2>`}
      <div class="list">
        ${p.threads.map(
          (thread, i) => html`
            <div class="item ${this.selected === i ? 'selected' : ''}" role="button" tabindex="0"
              @click=${() => this.select(i)} @keydown=${(e: KeyboardEvent) => e.key === 'Enter' && this.select(i)}>
              <div class="swatch" style="background:${thread.hex}"></div>
              <div class="details">
                <div class="dmc">DMC ${thread.id}</div>
                <div class="name">${thread.name}</div>
              </div>
              <span class="count">${
                this.done
                  ? t('legend.done', { done: formatNumber(this.done[i]), total: formatNumber(counts[i]) })
                  : t('legend.stitches', { n: formatNumber(counts[i]) })
              }${this.fabric ? html`<br />${t('legend.skeins', { n: skeinsNeeded(counts[i], this.fabric) })}` : null}</span>
              <span class="symbol">${p.symbols[i]}</span>
              ${this.editable ? html`<button class="swap" title=${t('legend.swap')} @click=${(e: Event) => this.swap(e, i)}>⇄</button>` : null}
            </div>
          `,
        )}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'color-legend': ColorLegend;
  }
}
