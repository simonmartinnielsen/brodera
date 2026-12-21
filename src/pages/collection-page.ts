import { css, html, LitElement } from 'lit';
import { customElement } from 'lit/decorators.js';
import { icons } from '../icons.ts';
import { formatDate, t } from '../lib/i18n.ts';
import { StoreController } from '../lib/store-controller.ts';
import { shared } from '../styles.ts';

@customElement('collection-page')
export class CollectionPage extends LitElement {
  private data = new StoreController(this);

  static styles = [
    shared,
    css`
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 16px;
      }
      @media (min-width: 900px) {
        .grid {
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 20px;
        }
      }
      a.tile {
        transition: transform 0.12s, box-shadow 0.12s;
      }
      @media (hover: hover) {
        a.tile:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgb(0 0 0 / 0.18);
        }
      }
      a.tile {
        display: block;
        color: inherit;
        text-decoration: none;
        background: var(--surface);
        border-radius: 12px;
        overflow: hidden;
      }
      a.tile:hover {
        outline: 2px solid var(--accent);
      }
      .tile img {
        display: block;
        width: 100%;
        aspect-ratio: 1;
        object-fit: cover;
      }
      .info {
        padding: 10px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .name {
        flex: 1;
        font-weight: 600;
        font-size: 14px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .date {
        font-size: 12px;
        color: var(--muted);
        margin-top: 2px;
      }
      .done {
        color: var(--success);
      }
      .todo {
        color: var(--border);
      }
      .empty svg {
        color: var(--border);
      }
      .empty h2 {
        margin: 0;
      }
    `,
  ];

  render() {
    const { designs, isLoading, error } = this.data.store;

    if (isLoading && designs.length === 0) {
      return html`<div class="center"><div class="spinner"></div><span class="muted">${t('collection.loading')}</span></div>`;
    }

    if (error && designs.length === 0) {
      return html`<div class="center"><h2>${t('collection.loadError')}</h2><p class="muted">${error}</p>
        <button class="primary" @click=${() => this.data.store.load()}>${t('common.tryAgain')}</button></div>`;
    }

    if (designs.length === 0) {
      return html`
        <div class="center empty">
          ${icons.grid(64)}
          <h2>${t('collection.empty')}</h2>
          <p class="muted">${t('collection.emptyHint')} <a href="/new">${t('tab.new')}</a>.</p>
        </div>
      `;
    }

    return html`
      <div class="page">
        <div class="grid">
          ${designs.map(
            (d) => html`
              <a class="tile" href="/design/${d.id}">
                <img src=${d.thumbUrl} alt="" loading="lazy" />
                <div class="info">
                  <div class="row">
                    <span class="name">${d.name}</span>
                    ${
                      d.hasPattern
                        ? html`<span class="done" title=${t('collection.patternReady')}>${icons.check(16)}</span>`
                        : html`<span class="todo" title=${t('collection.notProcessed')}>${icons.circle(16)}</span>`
                    }
                  </div>
                  <div class="date">${formatDate(d.createdAt)}</div>
                </div>
              </a>
            `,
          )}
        </div>
      </div>
    `;
  }
}
