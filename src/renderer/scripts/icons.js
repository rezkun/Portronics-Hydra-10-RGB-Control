/**
 * src/renderer/scripts/icons.js
 * Inline line-icon set used by the UI.
 * Style follows the Lucide icon library (ISC licensed) for a consistent,
 * professional look without loading any remote assets.
 */
(() => {
  'use strict';

  const p = {
    static: '<circle cx="12" cy="12" r="7"/>',
    breathing: '<circle cx="12" cy="12" r="3"/><path d="M7 12a5 5 0 0 1 10 0"/><path d="M4.5 12a7.5 7.5 0 0 1 15 0"/>',
    spectrum: '<circle cx="12" cy="12" r="7"/><path d="M12 5a7 7 0 0 1 0 14"/><path d="M12 8.5a3.5 3.5 0 0 1 0 7"/>',
    rainbow: '<path d="M4 17a8 8 0 0 1 16 0"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M10 17a2 2 0 0 1 4 0"/>',
    wave: '<path d="M3 12c2.5 0 2.5-4 5-4s2.5 8 5 8 2.5-8 5-8 2.5 4 5 4"/>',
    gradient: '<path d="M4 17 17 4"/><path d="M4 12 12 4"/><path d="M4 7 7 4"/>',
    aurora: '<path d="M4 16c3-8 5 0 8-8s5 8 8 0"/><path d="M4 20h16"/>',
    fire: '<path d="M12 3c2 4 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-5 1 2 1 3 2 3 0-3 0-5 1-7Z"/>',
    ocean: '<path d="M3 15c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M3 19c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M4 8a2 2 0 0 1 4 0"/>',
    neon_pulse: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M8 14a4 4 0 1 1 8 0c0 1.5-2 2-2 4h-4c0-2-2-2.5-2-4Z"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
    rain: '<path d="M7 16h9a4 4 0 0 0 0-8 5 5 0 0 0-9 2 3 3 0 0 0 0 6Z"/><path d="M8 19l-1 2"/><path d="M12 19l-1 2"/><path d="M16 19l-1 2"/>',
    matrix: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9h16"/><path d="M4 14h16"/><path d="M9 4v16"/><path d="M14 4v16"/>',
    color_chase: '<path d="M3 12h11"/><path d="m11 8 4 4-4 4"/><path d="M19 8v8"/>',
    scanner: '<path d="M4 8V5h3"/><path d="M20 8V5h-3"/><path d="M4 16v3h3"/><path d="M20 16v3h-3"/><path d="M4 12h16"/>',
    twinkle: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
    pulse_rings: '<circle cx="12" cy="12" r="2"/><path d="M7.5 16.5a6 6 0 0 1 0-9"/><path d="M16.5 7.5a6 6 0 0 1 0 9"/><path d="M4.5 19.5a10 10 0 0 1 0-15"/>',
    comet: '<circle cx="15" cy="9" r="3"/><path d="M13 11 4 20"/><path d="M16 13 8 21"/>',
    snake: '<path d="M4 8h6a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h6"/><path d="M16 8h4"/><path d="m18 6 2 2-2 2"/>',
    music_pulse: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
    reactive: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    ripple: '<circle cx="12" cy="12" r="2"/><path d="M7.5 16.5a6 6 0 0 1 0-9"/><path d="M16.5 7.5a6 6 0 0 1 0 9"/>',
    type_wave: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01"/><path d="M7 14h10"/>',
    ripple_trail: '<path d="M4 12h2"/><circle cx="8" cy="12" r="2"/><path d="M12 12h2a3 3 0 0 0 0-6h-1"/><path d="M14 12h3a3 3 0 0 1 0 6h-2"/>',
    starlight: '<path d="m11 3 1.5 4.5L17 9l-4.5 1.5L11 15l-1.5-4.5L5 9l4.5-1.5L11 3Z"/><path d="m18 14 .8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14Z"/>',
    custom: '<path d="M4 7h10"/><path d="M18 7h2"/><path d="M4 17h2"/><path d="M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    perkey: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h.01M12 9h.01M16 9h.01M8 13h8"/>',
    off: '<path d="M12 3v9"/><path d="M6.6 6.6a8 8 0 1 0 10.8 0"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01"/><path d="M7 14h10"/>',
    circle: '<circle cx="12" cy="12" r="7"/>',
  };

  function svg(name, size = 18) {
    const body = p[name] || p.circle;
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  function hydrate(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      if (el.dataset.iconReady === '1') return;
      el.innerHTML = svg(el.dataset.icon, Number(el.dataset.iconSize) || 16);
      el.dataset.iconReady = '1';
    });
  }

  window.HydraIcons = { svg, hydrate, names: Object.keys(p) };
})();
