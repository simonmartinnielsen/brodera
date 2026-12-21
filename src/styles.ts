import { css } from 'lit';

// Shared by every page. Colours come from the CSS variables in index.html.
export const shared = css`
  :host {
    display: block;
    color: var(--text);
  }
  * {
    box-sizing: border-box;
  }
  .page {
    max-width: 720px;
    margin: 0 auto;
    padding: 16px;
  }
  h2 {
    font-size: 18px;
    font-weight: 600;
    margin: 0 0 12px;
  }
  .section {
    margin-bottom: 24px;
  }
  .card {
    background: var(--surface);
    border-radius: 12px;
    padding: 16px;
  }
  .muted {
    color: var(--muted);
  }
  button {
    font: inherit;
    cursor: pointer;
    border: none;
    border-radius: 12px;
    padding: 12px 16px;
    background: var(--surface-2);
    color: var(--text);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  a.button {
    display: inline-flex;
    align-items: center;
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--text);
    text-decoration: none;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  button.primary {
    background: var(--accent);
    color: #fff;
    font-weight: 600;
  }
  button.danger {
    background: none;
    color: var(--danger);
  }
  button.link {
    background: none;
    color: var(--accent);
    padding: 8px;
  }
  label.field {
    display: block;
    margin-bottom: 16px;
  }
  label.field > span {
    display: block;
    font-size: 14px;
    margin-bottom: 6px;
    color: var(--muted);
  }
  input[type='text'],
  input[type='email'],
  textarea {
    width: 100%;
    font: inherit;
    font-size: 16px;
    padding: 12px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: var(--surface-2);
    color: var(--text);
  }
  input:focus,
  textarea:focus {
    outline: none;
    border-color: var(--accent);
  }
  textarea {
    min-height: 100px;
    resize: vertical;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 16px;
  }
  .header h1 {
    font-size: 22px;
    margin: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .spinner {
    width: 28px;
    height: 28px;
    border: 3px solid var(--surface-2);
    border-top-color: var(--accent);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* Desktop: wider pages and an optional two-column layout (.layout > .main + .side). */
  .layout > .main,
  .layout > .side {
    min-width: 0;
  }
  @media (min-width: 900px) {
    .page {
      max-width: 1180px;
      padding: 24px 32px 48px;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: 32px;
      align-items: start;
    }
  }
  @media (hover: hover) {
    button:not(:disabled):hover,
    a.button:hover {
      filter: brightness(1.12);
    }
    button.link:not(:disabled):hover,
    button.danger:not(:disabled):hover {
      filter: none;
      background: var(--surface);
    }
  }
  .center {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 80px 16px;
    text-align: center;
  }
`;
