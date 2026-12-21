import { css, html, LitElement } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { icons } from '../icons.ts';
import { backupFileName } from '../lib/backup.ts';
import { formatNumber, getLocalePreference, LOCALES, type Locale, setLocale, t } from '../lib/i18n.ts';
import { persistStorage } from '../lib/store.ts';
import { StoreController } from '../lib/store-controller.ts';
import { shared } from '../styles.ts';

/** Safari on iPhone and iPad (iPadOS reports itself as a Mac with a touch screen). */
const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** Collection numbers, language, backups and storage. */
@customElement('settings-page')
export class SettingsPage extends LitElement {
  private data = new StoreController(this);
  @state() private busy = false;
  @state() private message = '';
  @state() private messageOk = false;
  @state() private usedBytes: number | null = null;
  @state() private persisted: boolean | null = null;
  @query('#import') private fileInput?: HTMLInputElement;

  connectedCallback() {
    super.connectedCallback();
    void this.checkStorage();
  }

  private async checkStorage() {
    try {
      this.usedBytes = (await navigator.storage?.estimate?.())?.usage ?? null;
      this.persisted = (await navigator.storage?.persisted?.()) ?? null;
      // Ask again: browsers that grant it on engagement may say yes by now.
      if (this.persisted === false && this.data.store.designs.length > 0) this.persisted = await persistStorage();
    } catch {
      // Storage estimates are best effort.
    }
  }

  private async exportAll() {
    this.busy = true;
    this.message = '';
    try {
      const url = URL.createObjectURL(await this.data.store.exportAll());
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      this.show(false, t('settings.exportFailed', { error: err instanceof Error ? err.message : String(err) }));
    } finally {
      this.busy = false;
    }
  }

  private async importFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.busy = true;
    this.message = '';
    try {
      const { imported, skipped } = await this.data.store.importFile(file);
      this.show(
        true,
        skipped ? t('settings.importedSkipped', { n: imported, skipped }) : t('settings.imported', { n: imported }),
      );
      void this.checkStorage();
    } catch (err) {
      this.show(false, t('settings.importFailed', { error: err instanceof Error ? err.message : String(err) }));
    } finally {
      this.busy = false;
    }
  }

  private show(ok: boolean, message: string) {
    this.messageOk = ok;
    this.message = message;
  }

  static styles = [
    shared,
    css`
      .stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
      }
      .stat {
        text-align: center;
      }
      .stat .number {
        font-size: 28px;
        font-weight: 700;
      }
      .stat .label {
        font-size: 13px;
        color: var(--muted);
      }
      select {
        font: inherit;
        padding: 10px 12px;
        border-radius: 8px;
        border: none;
        background: var(--surface-2);
        color: var(--text);
        width: 100%;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 12px;
      }
      .actions > * {
        flex: 1;
        min-width: 180px;
      }
      .actions input[type='file'] {
        display: none;
      }
      .ok {
        color: var(--success);
      }
      .error {
        color: var(--danger);
      }
      .card p {
        margin: 0 0 8px;
      }
      .card p:last-child {
        margin-bottom: 0;
      }
      .note {
        font-size: 13px;
      }
      @media (min-width: 900px) {
        /* Line up with the left-aligned page title, at a readable width. */
        .page > * {
          max-width: 680px;
        }
      }
    `,
  ];

  render() {
    const { designs } = this.data.store;
    const withPattern = designs.filter((d) => d.hasPattern).length;

    return html`
      <div class="page">
        <div class="section">
          <h2>${t('settings.stats')}</h2>
          <div class="stats">
            <div class="card stat"><div class="number">${designs.length}</div><div class="label">${t('settings.designs')}</div></div>
            <div class="card stat"><div class="number">${withPattern}</div><div class="label">${t('settings.patterns')}</div></div>
            <div class="card stat"><div class="number">${designs.length - withPattern}</div><div class="label">${t('settings.pending')}</div></div>
          </div>
        </div>

        <div class="section">
          <h2>${t('settings.language')}</h2>
          <select aria-label=${t('settings.language')} @change=${(e: Event) => setLocale((e.target as HTMLSelectElement).value as Locale | 'auto')}>
            <option value="auto" ?selected=${getLocalePreference() === 'auto'}>${t('settings.languageAuto')}</option>
            ${Object.entries(LOCALES).map(
              ([code, label]) =>
                html`<option value=${code} ?selected=${getLocalePreference() === code}>${label}</option>`,
            )}
          </select>
        </div>

        <div class="section">
          <h2>${t('settings.backup')}</h2>
          <div class="card">
            <p>${t('settings.backupHint')}</p>
            <div class="actions">
              <button class="primary" ?disabled=${this.busy || designs.length === 0} @click=${this.exportAll}>
                ${icons.download(18)} ${t('settings.export')}
              </button>
              <button ?disabled=${this.busy} @click=${() => this.fileInput?.click()}>
                ${icons.upload(18)} ${t('settings.import')}
              </button>
              <input id="import" type="file" accept="application/json,.json" @change=${this.importFile} />
            </div>
            ${this.message ? html`<p class=${this.messageOk ? 'ok' : 'error'} role="status">${this.message}</p>` : null}
          </div>
        </div>

        <div class="section">
          <h2>${t('settings.storage')}</h2>
          <div class="card">
            ${
              this.usedBytes !== null
                ? html`<p>${t('settings.used', { size: formatNumber(this.usedBytes / 1024 / 1024, 1) })}</p>`
                : null
            }
            ${this.persisted === false ? html`<p class="muted">${t('settings.notPersisted')}</p>` : null}
            ${isIos() && !isInstalled() ? html`<p class="muted">${t('settings.iosHint')}</p>` : null}
          </div>
        </div>

        <p class="muted note">${t('settings.about')}</p>
      </div>
    `;
  }
}
