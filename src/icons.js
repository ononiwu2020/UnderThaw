// Hand-crafted inline SVG icon library — replaces raw OS emojis across the UI for a cohesive storybook look.

const BASE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const SVG_ICONS = {
  heart: `<svg class="ico ico-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C12 20.6 3.5 15.1 3.5 8.9C3.5 6.0 5.7 3.8 8.4 3.8C10.1 3.8 11.4 4.6 12 5.9C12.6 4.6 13.9 3.8 15.6 3.8C18.3 3.8 20.5 6.0 20.5 8.9C20.5 15.1 12 20.6 12 20.6Z" fill="currentColor" stroke="#2d1414" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.5 7.4C7.5 6.5 8.3 5.9 9.2 6.0" stroke="rgba(255,244,230,0.65)" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>`,

  coin: `<svg class="ico ico-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#f0bc54" stroke="#59360c" stroke-width="1.8"/><circle cx="12" cy="12" r="6" fill="none" stroke="#9e6415" stroke-width="1.4"/><path d="M12 8.2v7.6M10.1 10.2h3.1c1 0 1.4.6 1.4 1.2s-.4 1.2-1.4 1.2h-2.4c-1 0-1.4.6-1.4 1.2s.4 1.2 1.4 1.2h3.1" stroke="#6c3e08" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>`,

  gem: `<svg class="ico ico-gem" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6,4 18,4 22,10 12,21 2,10" fill="#63d8d6" stroke="#103942" stroke-width="1.7" stroke-linejoin="round"/><polygon points="6,4 12,10 2,10" fill="#b7f6f2"/><polygon points="18,4 22,10 12,10" fill="#46b2b8"/><polygon points="12,10 12,21 2,10" fill="#32949c"/></svg>`,

  star: `<svg class="ico ico-star" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 14.9,8.5 21.5,9.4 16.7,14.1 17.8,20.6 12,17.5 6.2,20.6 7.3,14.1 2.5,9.4 9.1,8.5" fill="#f2c45a" stroke="#5a380d" stroke-width="1.6" stroke-linejoin="round"/></svg>`,

  sun: `<svg class="ico ico-sun" ${BASE}><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9"/></svg>`,

  flame: `<svg class="ico ico-flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 2.8C13.8 6.4 18.5 8.8 18.5 13.8C18.5 17.7 15.6 20.8 12 20.8C8.4 20.8 5.5 17.9 5.5 14.2C5.5 11.4 7.3 9.2 8.9 8.1C8.7 10.1 9.6 11.4 10.7 11.5C9.9 8.7 10.5 5.2 12.6 2.8Z" fill="#ff9e42" stroke="#4f1c0c" stroke-width="1.6" stroke-linejoin="round"/><path d="M12.2 12.4C13.3 13.8 14.6 14.8 14.6 16.5C14.6 18.0 13.4 19.1 12 19.1C10.6 19.1 9.4 18.0 9.4 16.5C9.4 15.2 10.7 13.9 12.2 12.4Z" fill="#ffea9c"/></svg>`,

  snow: `<svg class="ico ico-snow" ${BASE}><path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 10.4L7.2 9.5l-.6-2.9M19.5 13.6l-2.7.9.6 2.9M19.5 10.4l-2.7-.9.6-2.9M4.5 13.6l2.7.9-.6 2.9"/></svg>`,

  ram: `<svg class="ico ico-ram" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15.5l4.2-4.2 3 3-4.2 4.2z" fill="#e05644" stroke="#2d1717" stroke-width="1.6"/><path d="M8.5 11.2C11.5 6.8 15.8 4.4 20.2 3.8C19.6 8.2 17.2 12.5 12.8 15.5Z" fill="#f3e8d2" stroke="#2a241f" stroke-width="1.7" stroke-linejoin="round"/><circle cx="15.2" cy="8.8" r="1.7" fill="#59c8d8" stroke="#1b3a44" stroke-width="1.3"/><path d="M3.2 20.8c1.1-2.2 2.4-3.3 3.9-3.1-.1 1.4-1.3 2.7-3.9 3.1Z" fill="#f4b64c"/></svg>`,

  sonar: `<svg class="ico ico-sonar" ${BASE}><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.1 5.1a9.8 9.8 0 0 0 0 13.8M18.9 5.1a9.8 9.8 0 0 1 0 13.8"/></svg>`,

  plow: `<svg class="ico ico-plow" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="14.5" width="12.5" height="4.5" rx="2.2" fill="#2b3842" stroke="#10181f" stroke-width="1.5"/><rect x="4" y="8" width="10.5" height="6.8" rx="1.8" fill="#d94d48" stroke="#2e1414" stroke-width="1.5"/><rect x="5.2" y="9.2" width="5.2" height="3.2" rx="0.8" fill="#ffe09e"/><path d="M15.2 14.5h3.2" stroke="#42505c" stroke-width="2"/><path d="M17.5 8.5c2.2 1.8 2.8 4.8 1.6 8.5l2.2 1c1.4-4.2.5-8.2-2.2-10.5z" fill="#e9eff5" stroke="#23323f" stroke-width="1.4" stroke-linejoin="round"/><circle cx="7.8" cy="6.6" r="1.5" fill="#f2c45a"/></svg>`,

  play: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.8L19.5 12L6.5 19.2Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,

  pause: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.4" height="15" rx="1.3" fill="currentColor"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.3" fill="currentColor"/></svg>`,

  volumeOn: `<svg class="ico" ${BASE}><path d="M11 5.5L6.5 9.2H3.5v5.6h3L11 18.5V5.5z" fill="currentColor" stroke="none"/><path d="M15.2 9a4.2 4.2 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2"/></svg>`,

  volumeOff: `<svg class="ico" ${BASE}><path d="M11 5.5L6.5 9.2H3.5v5.6h3L11 18.5V5.5z" fill="currentColor" stroke="none"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>`,

  book: `<svg class="ico" ${BASE}><path d="M4.5 5.2A2.2 2.2 0 0 1 6.7 3H19v16.5H6.7a2.2 2.2 0 0 0-2.2 2.2V5.2z"/><path d="M4.5 19.5A2.2 2.2 0 0 1 6.7 17.3H19M8.5 7.5h6.5M8.5 11h4.5"/></svg>`,

  garage: `<svg class="ico" ${BASE}><path d="M3 10.5L12 3.8l9 6.7V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z"/><path d="M7.5 21v-7.5h9V21M7.5 16h9M7.5 18.5h9"/></svg>`,

  help: `<svg class="ico" ${BASE}><circle cx="12" cy="12" r="9"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.1 1c0 1.8-2.5 2.2-2.5 4M12 17.6h.01"/></svg>`,

  close: `<svg class="ico" ${BASE}><path d="M6 6l12 12M18 6L6 18"/></svg>`,

  trophy: `<svg class="ico" ${BASE}><path d="M7.5 4h9v5.2a4.5 4.5 0 0 1-9 0V4z"/><path d="M7.5 5.5H4.5v2.2a3 3 0 0 0 3 3M16.5 5.5h3v2.2a3 3 0 0 1-3 3M12 13.7v4.3M8.5 20.5h7M10 18h4"/></svg>`,

  restart: `<svg class="ico" ${BASE}><path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7"/><path d="M4 4v4.7h4.7"/></svg>`,

  lock: `<svg class="ico" ${BASE}><rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`,

  check: `<svg class="ico" ${BASE}><path d="M4.5 12.5l5 5 10-11"/></svg>`,

  bolt: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="13.5,2.5 4.5,13.5 11.5,13.5 10.5,21.5 19.5,10.5 12.5,10.5" fill="#f2c45a" stroke="#5a380d" stroke-width="1.5" stroke-linejoin="round"/></svg>`,

  compass: `<svg class="ico" ${BASE}><circle cx="12" cy="12" r="9"/><polygon points="16.2,7.8 14.1,14.1 7.8,16.2 9.9,9.9" fill="currentColor" stroke="none"/></svg>`,

  gift: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="11" rx="1.6" fill="#d94d48" stroke="#3b1212" stroke-width="1.5"/><rect x="3" y="6" width="18" height="4" rx="1.2" fill="#e95f56" stroke="#3b1212" stroke-width="1.5"/><rect x="10.4" y="6" width="3.2" height="14" fill="#f2c45a"/><path d="M12 6C10.5 3.3 7.4 3.5 7.6 5.2C7.8 6.4 10.2 6.2 12 6ZM12 6C13.5 3.3 16.6 3.5 16.4 5.2C16.2 6.4 13.8 6.2 12 6Z" fill="#f2c45a" stroke="#6d430f" stroke-width="1.1"/></svg>`,

  shield: `<svg class="ico" ${BASE}><path d="M12 3l7.5 3.2v5.4c0 4.6-3 8.1-7.5 9.6-4.5-1.5-7.5-5-7.5-9.6V6.2L12 3z"/></svg>`,

  home: `<svg class="ico" ${BASE}><path d="M3.5 10.8L12 3.8l8.5 7V19.5a1 1 0 0 1-1 1h-5v-5.5h-5v5.5h-5a1 1 0 0 1-1-1v-8.7z"/></svg>`,

  sliders: `<svg class="ico" ${BASE}><path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/></svg>`,
};

export function icon(name, extraClass = "") {
  const raw = SVG_ICONS[name] || SVG_ICONS.star;
  if (!extraClass) return raw;
  return raw.replace('class="ico', `class="ico ${extraClass}`);
}

export function surpriseKindBadge(kind) {
  if (kind === "treasure") return { color: "#f2c45a", label: "Treasure" };
  if (kind === "critter") return { color: "#4ecbb8", label: "Critter" };
  if (kind === "relic") return { color: "#76d4f2", label: "Relic" };
  return { color: "#e5585b", label: "Threat" };
}
