// Icônes de la télécommande. Le dessin du disque est dans marque.svg.
const glyphs = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  heart:'<path d="M12 21C9 18.5 2 13.7 2 8.3A5.4 5.4 0 0 1 12 5.6a5.4 5.4 0 0 1 10 2.7C22 13.7 15 18.5 12 21Z"/>',
  game:'<path d="M7 5.8h10c2 0 3.2 1.4 3.6 3.2l1.5 8.1a2.4 2.4 0 0 1-4 2l-3.1-3H9l-3.2 3a2.4 2.4 0 0 1-4-2L3.4 9C3.9 7 5 5.8 7 5.8Z"/><path d="M8 9v4m-2-2h4m5 1h.1m2.7-2.5h.1" stroke-width="2.3"/>',
  help:'<circle cx="12" cy="12" r="9.7"/><path d="M9 9a3 3 0 1 1 4.7 2.45c-1.3.8-1.7 1.1-1.7 2.4M12 17v.1"/>',
  info:'<circle cx="12" cy="12" r="9.7"/><path d="M12 11v5m0-9v.15" stroke-width="2.45"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink:'<path d="M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  right:'<path d="m9 5 7 7-7 7"/>',
  down:'<path d="m5 9 7 7 7-7"/>',
  prev:'<path fill="currentColor" d="M5 5v14m14-14L8 12l11 7z" stroke-width="2.4"/>',
  next:'<path fill="currentColor" d="M19 5v14M5 5l11 7-11 7z" stroke-width="2.4"/>',
  play:'<path fill="currentColor" stroke-width="2.6" d="M6.5 4 20 12 6.5 20Z"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4.3" stroke-linecap="square"/>',
  volume:'<path d="M3 9h4l5-4v14l-5-4H3Zm12.5-.5q3 3.5 0 7m3-10q6 6.5 0 13"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6"/>',
  mixer:'<path d="M5 4v5m0 5v6M12 4v9m0 5v2m7-16v2m0 5v9"/><rect x="3" y="9" width="4" height="5" rx=".7"/><rect x="10" y="13" width="4" height="5" rx=".7"/><rect x="17" y="6" width="4" height="5" rx=".7"/>',
  power:'<path d="M12 3v9M7 6a8 8 0 1 0 10 0" stroke-width="2.6"/>',
  pin:'<path d="M12 22S4.3 14.3 4.3 9.5a7.7 7.7 0 1 1 15.4 0C19.7 14.3 12 22 12 22Z"/><circle cx="12" cy="9.6" r="2.6"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5v5.7l4 2"/>',
  note:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
  mic:'<rect x="8.6" y="2" width="6.8" height="12.4" rx="3.4"/><path d="M5.2 10.8a6.8 6.8 0 1 0 13.6 0M12 18v4m-3 0h6"/>',
  link:'<path d="m6 18 13-13M7 5h12v12"/>',
  random:'<path d="M3 6h2c5 0 8.4 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.1-1.2 4.8-3.2m4.5-5.7C16 7 17 6 19 6h2m-3-3 3 3-3 3"/>',
  loop:'<path d="m14 2 4 4-4 4M3 12V9a3 3 0 0 1 3-3h12m-8 16-4-4 4-4m11-2v3a3 3 0 0 1-3 3H6"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5"/>',
  record:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="3"/><path d="M5.7 11A6 6 0 0 1 11 5.7M13 18.3a6 6 0 0 0 5.3-5.3"/>',
  sparkle:'<path d="m10 3 2.5 6.5L19 12l-6.5 2.5L10 21l-2.5-6.5L1 12l6.5-2.5ZM20 2v5m-2.5-2.5h5"/>',
  tv:'<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M16 5v14M19 9v.15m0 3v.15M6 19v2m12-2v2"/>',
  back:'<path d="M4 12h16M11 5l-7 7 7 7"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1.5"/>',
  lamp:'<path d="m7 4-4 10h18L17 4ZM12 14v7m-5 0h10m0-7v3"/>'
};
export function icon(name, size = 22) {
  return '<svg aria-hidden="true" focusable="false" class="icon icon-'+name+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+glyphs[name]+'</svg>';
}
export function hydrateIcons(root=document){
  for(const node of root.querySelectorAll('[data-icon]')) node.innerHTML=icon(node.dataset.icon);
}
