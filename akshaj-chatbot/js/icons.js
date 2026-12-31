// Small line icons, drawn for this app.
const P = {
  copy: '<rect x="8" y="8" width="11" height="12" rx="2.5"/><path d="M15 8V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1"/>', speak: '<path d="M4 10v4h3l5 4V6L7 10zM16 9.5a4 4 0 0 1 0 5M18.5 7a8 8 0 0 1 0 10"/>', retry: '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4"/>',
  edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', branch: '<path d="M7 5v14M7 12h6a4 4 0 0 0 4-4V6M14 8l3-3 3 3"/>', older: '<path d="M14 7l-5 5 5 5"/>', newer: '<path d="M10 7l5 5-5 5"/>', plus: '<path d="M12 5v14M5 12h14"/>', send: '<path d="M12 19V5M6 11l6-6 6 6"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="2"/>',
  mic: '<rect x="9" y="4" width="6" height="10" rx="3"/><path d="M6 11.5a6 6 0 0 0 12 0M12 18v2.5"/>', side: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M10 5v14"/>', more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.6"/>', think: '<path d="M9.5 17.5h5M10.5 20.5h3M12 3.5a5.7 5.7 0 0 0-3.4 10.3c.6.5.9 1 .9 1.7h5c0-.7.3-1.2.9-1.7A5.7 5.7 0 0 0 12 3.5z"/>',
  skills: '<path d="M12 4l1.9 5.1L19 11l-5.1 1.9L12 18l-1.9-5.1L5 11l5.1-1.9zM18.5 16.5v4M16.5 18.5h4"/>',
  voice: '<path d="M5 10.5v3M8.5 8v8M12 5v14M15.5 8v8M19 10.5v3"/>',
  clock: '<circle cx="12" cy="12.5" r="7.5"/><path d="M12 8.5v4l2.6 1.8"/>', planner: '<path d="M4.5 7l1.4 1.4L8.5 6M4.5 16l1.4 1.4L8.5 15M12 7.5h7.5M12 16.5h7.5"/>', bell: '<path d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 1.5H5zM10.5 20.5h3"/>', pause: '<path d="M9 7v10M15 7v10"/>', play: '<path d="M9 6.5l8.5 5.5L9 17.5z"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M19.5 19.5L15.5 15.5"/>', train: '<path d="M5 19V10M12 19V5M19 19v-6"/>', chat: '<path d="M5 6.5h14v9H11l-4 3.5v-3.5H5z"/>', close: '<path d="M7 7l10 10M17 7L7 17"/>', save: '<path d="M12 5v10M8 11.5l4 4 4-4M5 19.5h14"/>',
};
export const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${P[name]}</svg>`;
export const fill = () => document.querySelectorAll("[data-ico]").forEach((e) => e.insertAdjacentHTML("afterbegin", icon(e.dataset.ico)));
