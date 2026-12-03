const paths = {
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9M8 5.3l8 4.5"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  rotate: '<path d="M3 11a9 9 0 1 1 2.5 7M3 4v7h7"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  camera: '<path d="M14 4h-4L8 7H4a2 2 0 0 0-2 2v10h20V9a2 2 0 0 0-2-2h-4l-2-3Z"/><circle cx="12" cy="13" r="3.5"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  scan: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/><path d="m12 7 5 3v5l-5 3-5-3v-5l5-3Z"/><path d="m7 10 5 3 5-3m-5 3v5"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.5 13A9 9 0 0 1 11 3.5 9 9 0 1 0 20.5 13Z"/>',
  play: '<path d="m8 5 11 7-11 7V5Z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  road: '<path d="m6 3-3 18M18 3l3 18M12 3v4m0 3v4m0 3v4"/>',
  gauge: '<path d="M4 19a10 10 0 1 1 16 0H4Z"/><path d="m12 13 4-5"/><circle cx="12" cy="13" r="1"/>',
};
export const icon = (name, cls = '') => `<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.info}</svg>`;
export const logo = `<svg class="brand-symbol" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9 23V9h16l-2.5 5H14v3h7l-2.5 5H14v1z" fill="#c5ef73"/></svg>`;

export function carOutline(id, color = '#b2c1bb') {
  const top = id === 'x' ? 'M30 33 47 17Q50 14 57 14H100Q108 14 113 22L126 34' : id === 'gt' ? 'M26 37 53 24Q64 16 86 21L114 36' : 'M29 36 51 20Q55 17 64 17H89Q97 17 103 24L118 36';
  return `<svg class="car-outline" viewBox="0 0 160 65" fill="none" aria-hidden="true"><path d="${top}L145 39Q151 41 151 47V51H10V43Q10 39 20 38Z" fill="${color}"/><path d="M48 33 59 22H89L103 33Z" fill="#35464c"/><path d="M13 46H149" stroke="#61746b" stroke-width="2"/><circle cx="39" cy="49" r="11" fill="#262e31"/><circle cx="39" cy="49" r="6" fill="#b7bec2"/><circle cx="123" cy="49" r="11" fill="#262e31"/><circle cx="123" cy="49" r="6" fill="#b7bec2"/><path d="M137 39h10" stroke="#f9fcff" stroke-width="3"/></svg>`;
}
