import { css, html, LitElement, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { isLightColor } from '../lib/color.ts';
import { FABRIC_COUNT, finishedSizeCm, STRANDS, skeinsNeeded } from '../lib/fabric.ts';
import { formatNumber, t } from '../lib/i18n.ts';
import { type DecodedPattern, decodePattern, stitchCounts } from '../lib/pattern.ts';
import { back, navigate } from '../lib/router.ts';
import { StoreController } from '../lib/store-controller.ts';
import { shared } from '../styles.ts';
import { DEFAULT_SETTINGS } from '../types.ts';

/** Stitches per printed page: 3 mm cells fit an A4 page with margins. */
const PAGE_COLS = 60;
const PAGE_ROWS = 80;
const CELL_MM = 3;
/** Canvas pixels per cell; high enough for crisp printing. */
const PX = 24;
const LABEL = 2 * PX;

interface Tile {
  col: number;
  row: number;
  cols: number;
  rows: number;
}

function tiles(p: DecodedPattern): Tile[] {
  const out: Tile[] = [];
  for (let row = 0; row < p.height; row += PAGE_ROWS) {
    for (let col = 0; col < p.width; col += PAGE_COLS) {
      out.push({ col, row, cols: Math.min(PAGE_COLS, p.width - col), rows: Math.min(PAGE_ROWS, p.height - row) });
    }
  }
  return out;
}

/** One page of the chart with symbols, a 10-stitch grid and row/column numbers. */
function drawTile(p: DecodedPattern, tile: Tile, colour: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL + tile.cols * PX + PX;
  canvas.height = LABEL + tile.rows * PX + PX / 2;
  canvas.style.width = `${(canvas.width / PX) * CELL_MM}mm`;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(LABEL, LABEL);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `600 ${PX * 0.7}px system-ui, sans-serif`;
  for (let y = 0; y < tile.rows; y++) {
    for (let x = 0; x < tile.cols; x++) {
      const slot = p.cells[(tile.row + y) * p.width + tile.col + x];
      const hex = p.threads[slot].hex;
      if (colour) {
        ctx.fillStyle = hex;
        ctx.fillRect(x * PX, y * PX, PX, PX);
      }
      ctx.fillStyle = colour && !isLightColor(hex) ? '#fff' : '#000';
      ctx.fillText(p.symbols[slot], x * PX + PX / 2, y * PX + PX / 2 + 1);
    }
  }

  for (let x = 0; x <= tile.cols; x++) {
    const major = (tile.col + x) % 10 === 0;
    ctx.strokeStyle = major ? '#000' : '#999';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x * PX, 0);
    ctx.lineTo(x * PX, tile.rows * PX);
    ctx.stroke();
  }
  for (let y = 0; y <= tile.rows; y++) {
    const major = (tile.row + y) % 10 === 0;
    ctx.strokeStyle = major ? '#000' : '#999';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(0, y * PX);
    ctx.lineTo(tile.cols * PX, y * PX);
    ctx.stroke();
  }

  ctx.fillStyle = '#000';
  ctx.font = `${PX * 0.6}px system-ui, sans-serif`;
  for (let x = 0; x <= tile.cols; x++) {
    if ((tile.col + x) % 10 === 0 && tile.col + x > 0) ctx.fillText(String(tile.col + x), x * PX, -PX / 2);
  }
  ctx.textAlign = 'right';
  for (let y = 0; y <= tile.rows; y++) {
    if ((tile.row + y) % 10 === 0 && tile.row + y > 0) ctx.fillText(String(tile.row + y), -6, y * PX);
  }
  return canvas;
}

@customElement('print-page')
export class PrintPage extends LitElement {
  @property() designId = '';
  @state() private colour = true;
  private data = new StoreController(this);

  static styles = [
    shared,
    css`
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
      }
      .sheet {
        background: #fff;
        color: #000;
        padding: 16px;
        border-radius: 8px;
        margin-bottom: 16px;
      }
      .sheet h1 {
        margin: 0 0 4px;
        font-size: 22px;
      }
      .facts {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 4px 16px;
        margin: 12px 0;
        font-size: 14px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      th,
      td {
        border-bottom: 1px solid #ccc;
        padding: 4px 6px;
        text-align: left;
      }
      td.num,
      th.num {
        text-align: right;
      }
      .sym {
        font-weight: 700;
        font-size: 16px;
        text-align: center;
      }
      .swatch {
        display: inline-block;
        width: 18px;
        height: 18px;
        border: 1px solid #999;
        vertical-align: middle;
      }
      .page-label {
        font-size: 12px;
        margin-bottom: 6px;
      }
      .chart canvas {
        display: block;
        max-width: 100%;
        height: auto;
      }
      .note {
        font-size: 12px;
        color: #555;
      }
      @media print {
        .toolbar {
          display: none;
        }
        .page {
          padding: 0;
          max-width: none;
        }
        .sheet {
          padding: 0;
          margin: 0;
          border-radius: 0;
          break-after: page;
        }
        .sheet:last-child {
          break-after: auto;
        }
      }
    `,
  ];

  protected willUpdate(changed: PropertyValues<this>) {
    if (changed.has('designId')) void this.data.store.fetch(this.designId);
  }

  render() {
    const d = this.data.store.get(this.designId);
    if (!d?.pattern) {
      return this.data.store.isFetching(this.designId)
        ? html`<div class="center"><div class="spinner"></div></div>`
        : html`<div class="center"><p>${t('design.notFound')}</p><button class="primary" @click=${() => navigate('/')}>${t('common.goBack')}</button></div>`;
    }
    const p = decodePattern(d.pattern);
    const { fabric } = { ...DEFAULT_SETTINGS, ...d.settings };
    const counts = stitchCounts(p);
    const pages = tiles(p);
    const cm = (n: number) => formatNumber(finishedSizeCm(n, fabric), 1);

    return html`
      <div class="page">
        <div class="toolbar">
          <button class="link" @click=${() => back(`/design/${d.id}`)}>${t('common.back')}</button>
          <span style="flex:1"></span>
          <label><input type="checkbox" .checked=${this.colour} @change=${(e: Event) => {
            this.colour = (e.target as HTMLInputElement).checked;
          }} /> ${t('print.colour')}</label>
          <button class="primary" @click=${() => window.print()}>${t('print.print')}</button>
        </div>

        <section class="sheet">
          <h1>${d.name}</h1>
          ${d.description ? html`<p>${d.description}</p>` : null}
          <div class="facts">
            <div>${t('print.size', { w: p.width, h: p.height })}</div>
            <div>${t('print.fabric', { count: FABRIC_COUNT[fabric], w: cm(p.width), h: cm(p.height) })}</div>
            <div>${t('print.strands', { n: STRANDS[fabric] })}</div>
            <div>${t('print.pages', { n: pages.length })}</div>
          </div>
          <table>
            <thead>
              <tr>
                <th class="sym">${t('print.symbol')}</th><th></th><th>DMC</th><th>${t('print.name')}</th>
                <th class="num">${t('print.stitches')}</th><th class="num">${t('print.skeins')}</th>
              </tr>
            </thead>
            <tbody>
              ${p.threads.map(
                (thread, i) => html`<tr>
                  <td class="sym">${p.symbols[i]}</td>
                  <td><span class="swatch" style="background:${thread.hex}"></span></td>
                  <td>${thread.id}</td>
                  <td>${thread.name}</td>
                  <td class="num">${formatNumber(counts[i])}</td>
                  <td class="num">${skeinsNeeded(counts[i], fabric)}</td>
                </tr>`,
              )}
            </tbody>
          </table>
          <p class="note">${t('print.skeinNote')}</p>
        </section>

        ${pages.map(
          (tile, i) => html`<section class="sheet chart">
            <div class="page-label">
              ${d.name} · ${t('print.pageOf', { n: i + 1, total: pages.length })} ·
              ${t('print.range', { c1: tile.col + 1, c2: tile.col + tile.cols, r1: tile.row + 1, r2: tile.row + tile.rows })}
            </div>
            ${drawTile(p, tile, this.colour)}
          </section>`,
        )}
      </div>
    `;
  }
}
