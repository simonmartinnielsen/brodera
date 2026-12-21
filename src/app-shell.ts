import { css, html, LitElement } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import { icons } from './icons.ts';
import { getLocale, type Key, LOCALE_CHANGE, t } from './lib/i18n.ts';
import { interceptLinks, parseRoute, ROUTE_CHANGE, type Route } from './lib/router.ts';
import { designStore } from './lib/store.ts';
import './components/toast-host.ts';
import './pages/collection-page.ts';
import './pages/new-design-page.ts';
import './pages/design-page.ts';
import './pages/edit-design-page.ts';
import './pages/settings-page.ts';
import './pages/print-page.ts';

const TABS = [
  { name: 'collection', href: '/', label: 'tab.collection', icon: icons.grid },
  { name: 'new', href: '/new', label: 'tab.new', icon: icons.plus },
  { name: 'settings', href: '/settings', label: 'tab.settings', icon: icons.settings },
] as const;

const TITLES: Partial<Record<Route['name'], Key>> = {
  collection: 'tab.collection',
  new: 'tab.new',
  settings: 'tab.settings',
};

@customElement('app-shell')
export class AppShell extends LitElement {
  @state() private route: Route = parseRoute();

  @state() private locale = getLocale();
  @state() private wide = false;
  private wideQuery = window.matchMedia('(min-width: 900px)');
  private onWideChange = () => {
    this.wide = this.wideQuery.matches;
  };

  private onLocaleChange = () => {
    this.locale = getLocale();
  };

  private onRouteChange = () => {
    this.route = parseRoute();
    window.scrollTo(0, 0);
  };

  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      min-height: 100dvh;
    }
    .content {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: 14px 16px;
      text-align: center;
      font-weight: 600;
      font-size: 17px;
      background: var(--bar);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }
    main {
      flex: 1;
      padding-bottom: 80px;
    }
    nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 2;
      display: flex;
      background: var(--bar);
      backdrop-filter: blur(12px);
      border-top: 1px solid var(--border);
      padding-bottom: env(safe-area-inset-bottom);
    }
    nav a {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      padding: 8px 0;
      font-size: 11px;
      color: var(--muted);
      text-decoration: none;
    }
    nav a.active {
      color: var(--accent);
    }
    .brand {
      display: none;
    }

    /* Desktop: a sidebar instead of the bottom tab bar, and a left-aligned page title. */
    @media (min-width: 900px) {
      :host {
        flex-direction: row;
      }
      nav {
        position: sticky;
        top: 0;
        height: 100vh;
        width: 220px;
        flex: none;
        flex-direction: column;
        gap: 4px;
        padding: 20px 12px;
        border-top: none;
        border-right: 1px solid var(--border);
        backdrop-filter: none;
      }
      .brand {
        display: flex;
        flex: none;
        flex-direction: row;
        align-items: center;
        gap: 10px;
        padding: 4px 12px 20px;
        font-size: 20px;
        font-weight: 700;
        color: var(--text);
        text-decoration: none;
      }
      .brand img {
        width: 32px;
        height: 32px;
        border-radius: 8px;
      }
      nav a:not(.brand) {
        flex: none;
        flex-direction: row;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 15px;
        color: var(--text);
      }
      nav a:not(.brand):hover {
        background: var(--surface);
      }
      nav a.active {
        background: var(--surface);
        color: var(--accent);
        font-weight: 600;
      }
      header {
        position: static;
        box-sizing: border-box;
        width: 100%;
        max-width: 1180px;
        margin: 0 auto;
        padding: 28px 32px 0;
        text-align: left;
        font-size: 28px;
        font-weight: 700;
        background: none;
        backdrop-filter: none;
        border: none;
      }
      main {
        padding-bottom: 0;
      }
    }
    @media print {
      header,
      nav {
        display: none;
      }
      main {
        padding: 0;
      }
    }
  `;

  connectedCallback() {
    super.connectedCallback();
    interceptLinks();
    window.addEventListener(ROUTE_CHANGE, this.onRouteChange);
    window.addEventListener(LOCALE_CHANGE, this.onLocaleChange);
    this.wideQuery.addEventListener('change', this.onWideChange);
    this.onWideChange();
    document.documentElement.lang = this.locale;
    void designStore.start();
  }

  disconnectedCallback() {
    window.removeEventListener(ROUTE_CHANGE, this.onRouteChange);
    window.removeEventListener(LOCALE_CHANGE, this.onLocaleChange);
    this.wideQuery.removeEventListener('change', this.onWideChange);
    super.disconnectedCallback();
  }

  private renderPage() {
    const r = this.route;
    switch (r.name) {
      case 'collection':
        return html`<collection-page></collection-page>`;
      case 'new':
        return html`<new-design-page></new-design-page>`;
      case 'settings':
        return html`<settings-page></settings-page>`;
      case 'design':
        return html`<design-page .designId=${r.id}></design-page>`;
      case 'print':
        return html`<print-page .designId=${r.id}></print-page>`;
      case 'edit':
        return html`<edit-design-page .designId=${r.id}></edit-design-page>`;
      default:
        return html`<p style="text-align:center;padding:80px 16px">${t('common.notFound')} <a href="/">${t('common.toCollection')}</a></p>`;
    }
  }

  render() {
    const title = TITLES[this.route.name];
    const activeTab = ['design', 'edit', 'print'].includes(this.route.name) ? 'collection' : this.route.name;
    return html`
      <nav>
        <a class="brand" href="/"><img src="/icons/icon-192.png" alt="" />Brodera</a>
        ${TABS.map(
          (tab) =>
            html`<a href=${tab.href} class=${activeTab === tab.name ? 'active' : ''}>${tab.icon(this.wide ? 22 : 26)}<span>${t(tab.label)}</span></a>`,
        )}
      </nav>
      <div class="content">
        ${title ? html`<header>${t(title)}</header>` : null}
        <main>${keyed(this.locale, this.renderPage())}</main>
      </div>
      <toast-host></toast-host>
    `;
  }
}
