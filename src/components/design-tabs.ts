import { css, html, LitElement } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { t } from '../lib/i18n.ts';

export type DesignTab = 'original' | 'pattern' | 'edit';

/** Original / Pattern / Edit tabs, shared by the design page and the edit page. */
@customElement('design-tabs')
export class DesignTabs extends LitElement {
  @property() designId = '';
  @property() active: DesignTab = 'pattern';
  /** Label for the Pattern tab, e.g. while the first pattern is being generated. */
  @property() patternLabel = '';

  static styles = css`
    nav {
      display: flex;
      background: var(--surface);
      border-radius: 10px;
      padding: 4px;
      margin-bottom: 16px;
    }
    a {
      flex: 1;
      padding: 8px;
      border-radius: 8px;
      text-align: center;
      font-size: 14px;
      color: var(--text);
      text-decoration: none;
    }
    a[aria-current='page'] {
      background: var(--accent);
      color: #fff;
      font-weight: 600;
    }
  `;

  private tab(tab: DesignTab, href: string, label: string) {
    return html`<a href=${href} aria-current=${this.active === tab ? 'page' : 'false'}>${label}</a>`;
  }

  render() {
    const base = `/design/${encodeURIComponent(this.designId)}`;
    return html`<nav aria-label=${t('design.views')}>
      ${this.tab('original', `${base}?view=original`, t('design.original'))}
      ${this.tab('pattern', base, this.patternLabel || t('design.pattern'))}
      ${this.tab('edit', `${base}/edit`, t('design.editTab'))}
    </nav>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'design-tabs': DesignTabs;
  }
}
