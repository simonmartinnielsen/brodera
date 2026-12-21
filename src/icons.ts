import { svg } from 'lit';

const wrap = (content: ReturnType<typeof svg>, size = 24) =>
  svg`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;

export const icons = {
  grid: (s?: number) =>
    wrap(
      svg`<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>`,
      s,
    ),
  plus: (s?: number) => wrap(svg`<circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>`, s),
  settings: (s?: number) =>
    wrap(
      svg`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
      s,
    ),
  photo: (s?: number) =>
    wrap(
      svg`<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>`,
      s,
    ),
  camera: (s?: number) =>
    wrap(
      svg`<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>`,
      s,
    ),
  close: (s?: number) => wrap(svg`<path d="M18 6 6 18M6 6l12 12"/>`, s),
  trash: (s?: number) => wrap(svg`<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>`, s),
  back: (s?: number) => wrap(svg`<path d="m15 18-6-6 6-6"/>`, s),
  sliders: (s?: number) =>
    wrap(svg`<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>`, s),
  check: (s?: number) => wrap(svg`<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>`, s),
  circle: (s?: number) => wrap(svg`<circle cx="12" cy="12" r="10"/>`, s),
  pencil: (s?: number) => wrap(svg`<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>`, s),
  upload: (s?: number) => wrap(svg`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>`, s),
  download: (s?: number) => wrap(svg`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>`, s),
  zoomIn: (s?: number) => wrap(svg`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>`, s),
  fit: (s?: number) =>
    wrap(
      svg`<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>`,
      s,
    ),
  zoomOut: (s?: number) => wrap(svg`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M8 11h6"/>`, s),
};
