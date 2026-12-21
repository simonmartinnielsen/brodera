import { css, html, LitElement } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { type DmcThread, searchThreads } from '../lib/dmc.ts';
import { t } from '../lib/i18n.ts';
import { shared } from '../styles.ts';

/** Modal DMC thread search. `open()` resolves with the chosen thread, or null if cancelled. */
@customElement('thread-picker')
export class ThreadPicker extends LitElement {
  @state() private query = '';
  @state() private heading = '';
  @query('dialog') private dialog!: HTMLDialogElement;
  @query('input') private input!: HTMLInputElement;
  private resolve: ((t: DmcThread | null) => void) | null = null;

  static styles = [
    shared,
    css`
      dialog {
        width: min(480px, calc(100vw - 32px));
        max-height: 80vh;
        border: none;
        border-radius: 16px;
        padding: 16px;
        background: var(--bg);
        color: var(--text);
      }
      dialog::backdrop {
        background: rgb(0 0 0 / 0.5);
      }
      .list {
        display: grid;
        gap: 4px;
        max-height: 55vh;
        overflow: auto;
        margin: 12px 0;
      }
      .item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px;
        justify-content: flex-start;
        text-align: left;
        border-radius: 8px;
      }
      .swatch {
        width: 28px;
        height: 28px;
        border-radius: 6px;
        border: 1px solid var(--border);
        flex: none;
      }
      .name {
        font-size: 13px;
        color: var(--muted);
      }
    `,
  ];

  open(heading: string): Promise<DmcThread | null> {
    this.heading = heading;
    this.query = '';
    this.dialog.showModal();
    this.input.focus();
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }

  private close(result: DmcThread | null) {
    this.dialog.close();
    this.resolve?.(result);
    this.resolve = null;
  }

  render() {
    return html`
      <dialog @cancel=${() => this.close(null)}>
        <h2>${this.heading}</h2>
        <input type="text" placeholder=${t('picker.search')} .value=${this.query}
          @input=${(e: Event) => {
            this.query = (e.target as HTMLInputElement).value;
          }} />
        <div class="list">
          ${searchThreads(this.query, 80).map(
            (thread) => html`<button class="item" @click=${() => this.close(thread)}>
              <span class="swatch" style="background:${thread.hex}"></span>
              <span><strong>DMC ${thread.id}</strong><div class="name">${thread.name}</div></span>
            </button>`,
          )}
        </div>
        <button @click=${() => this.close(null)}>${t('common.cancel')}</button>
      </dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'thread-picker': ThreadPicker;
  }
}
