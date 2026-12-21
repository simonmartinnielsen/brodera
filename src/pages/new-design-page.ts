import { css, html, LitElement } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { icons } from '../icons.ts';
import { t } from '../lib/i18n.ts';
import { prepareUpload } from '../lib/image.ts';
import { navigate } from '../lib/router.ts';
import { designStore } from '../lib/store.ts';
import { shared } from '../styles.ts';

@customElement('new-design-page')
export class NewDesignPage extends LitElement {
  @state() private image: { image: Blob; thumb: Blob; previewUrl: string } | null = null;
  @state() private name = '';
  @state() private description = '';
  @state() private saving = false;
  @state() private importing = false;
  @state() private error = '';

  @query('#library') private libraryInput!: HTMLInputElement;
  @query('#camera') private cameraInput!: HTMLInputElement;

  static styles = [
    shared,
    css`
      .options {
        display: flex;
        gap: 12px;
      }
      .options button {
        flex: 1;
        flex-direction: column;
        height: 120px;
        font-size: 13px;
      }
      .preview {
        position: relative;
      }
      .preview img {
        display: block;
        width: 100%;
        max-height: 420px;
        object-fit: contain;
        background: var(--surface);
        border-radius: 12px;
      }
      .preview .clear {
        position: absolute;
        top: 8px;
        right: 8px;
        padding: 6px;
        border-radius: 50%;
        background: #fff;
        color: var(--danger);
      }
      input[type='file'] {
        display: none;
      }
      @media (min-width: 900px) {
        .layout {
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        }
        .options button {
          height: 200px;
        }
        .importing {
          height: 320px;
        }
      }
      .importing {
        height: 240px;
        border-radius: 12px;
        background: var(--surface);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        color: var(--muted);
      }
      .error {
        color: var(--danger);
        margin-bottom: 12px;
      }
      button.primary {
        width: 100%;
        padding: 16px;
      }
    `,
  ];

  private clearImage() {
    if (this.image) URL.revokeObjectURL(this.image.previewUrl);
    this.image = null;
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.clearImage();
  }

  private async onFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.clearImage();
    this.importing = true;
    try {
      this.image = await prepareUpload(file);
      this.error = '';
    } catch {
      this.error = t('new.badFile');
    } finally {
      this.importing = false;
    }
  }

  private async save(e: Event) {
    e.preventDefault();
    if (!this.image) {
      this.error = t('new.needImage');
      return;
    }
    if (!this.name.trim()) {
      this.error = t('new.needName');
      return;
    }
    this.saving = true;
    this.error = '';
    try {
      const design = await designStore.add({
        name: this.name.trim(),
        description: this.description.trim(),
        image: this.image.image,
        thumb: this.image.thumb,
      });
      this.clearImage();
      this.name = '';
      this.description = '';
      // Start in the Edit tab, where the photo is tuned into a pattern.
      navigate(`/design/${design.id}/edit`);
    } catch (err) {
      console.error('Error saving design:', err);
      this.error = t('new.saveFailed', { error: err instanceof Error ? err.message : String(err) });
    } finally {
      this.saving = false;
    }
  }

  render() {
    return html`
      <form class="page" @submit=${this.save}>
        <div class="layout">
        <div class="main">
        <div class="section">
          <h2>${t('new.image')}</h2>
          ${
            this.importing
              ? html`<div class="importing" role="status"><div class="spinner"></div><span>${t('new.importing')}</span></div>`
              : this.image
                ? html`
                <div class="preview">
                  <img src=${this.image.previewUrl} alt=${t('new.image')} />
                  <button type="button" class="clear" title=${t('new.removeImage')} ?disabled=${this.saving} @click=${this.clearImage}>
                    ${icons.close(20)}
                  </button>
                </div>
              `
                : html`
                <div class="options">
                  <button type="button" @click=${() => this.libraryInput.click()}>${icons.photo(32)} ${t('new.library')}</button>
                  <button type="button" @click=${() => this.cameraInput.click()}>${icons.camera(32)} ${t('new.camera')}</button>
                </div>
              `
          }
          <input id="library" type="file" accept="image/*" @change=${this.onFile} />
          <input id="camera" type="file" accept="image/*" capture="environment" @change=${this.onFile} />
        </div>

        </div>
        <div class="side">
        <div class="section">
          <h2>${t('new.details')}</h2>
          <label class="field">
            <span>${t('new.name')}</span>
            <input type="text" placeholder=${t('new.namePlaceholder')} .value=${this.name} ?disabled=${this.saving}
              @input=${(e: InputEvent) => (this.name = (e.target as HTMLInputElement).value)} />
          </label>
          <label class="field">
            <span>${t('new.description')}</span>
            <textarea placeholder=${t('new.descriptionPlaceholder')} .value=${this.description} ?disabled=${this.saving}
              @input=${(e: InputEvent) => (this.description = (e.target as HTMLTextAreaElement).value)}></textarea>
          </label>
        </div>

        ${this.error ? html`<div class="error" role="alert">${this.error}</div>` : null}
        <button class="primary" type="submit" ?disabled=${this.saving || this.importing}>
          ${this.saving ? html`<div class="spinner" style="width:20px;height:20px"></div>` : t('new.save')}
        </button>
        </div>
        </div>
      </form>
    `;
  }
}
