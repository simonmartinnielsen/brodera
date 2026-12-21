import { css, html, LitElement } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { TOAST_EVENT, type ToastOptions } from '../lib/toast.ts';

/** Shows one toast at a time above the tab bar. */
@customElement('toast-host')
export class ToastHost extends LitElement {
  @state() private toast: ToastOptions | null = null;
  private timer?: ReturnType<typeof setTimeout>;

  static styles = css`
    .toast {
      position: fixed;
      left: 50%;
      bottom: calc(80px + env(safe-area-inset-bottom));
      transform: translateX(-50%);
      z-index: 10;
      display: flex;
      align-items: center;
      gap: 16px;
      max-width: calc(100vw - 32px);
      padding: 12px 16px;
      border-radius: 12px;
      background: var(--text);
      color: var(--bg);
      box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
      font-size: 15px;
    }
    @media (min-width: 900px) {
      .toast {
        bottom: 32px;
        left: calc(50% + 110px);
      }
    }
    button {
      font: inherit;
      font-weight: 700;
      border: none;
      background: none;
      color: var(--accent);
      cursor: pointer;
      padding: 4px;
    }
  `;

  private onToast = (e: Event) => {
    const detail = (e as CustomEvent<ToastOptions>).detail;
    clearTimeout(this.timer);
    this.toast = detail;
    this.timer = setTimeout(() => {
      this.toast = null;
    }, detail.durationMs ?? 6000);
  };

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener(TOAST_EVENT, this.onToast);
  }

  disconnectedCallback() {
    window.removeEventListener(TOAST_EVENT, this.onToast);
    super.disconnectedCallback();
  }

  private async runAction() {
    const action = this.toast?.action;
    clearTimeout(this.timer);
    this.toast = null;
    await action?.run();
  }

  render() {
    if (!this.toast) return null;
    return html`<div class="toast" role="status">
      <span>${this.toast.message}</span>
      ${this.toast.action ? html`<button @click=${this.runAction}>${this.toast.action.label}</button>` : null}
    </div>`;
  }
}
