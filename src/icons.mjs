const paths = {
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
  headphones:
    'M3 16v-4a9 9 0 0 1 18 0v4M3 14q0-2 2-2h1q2 0 2 2v5q0 2-2 2H5q-2 0-2-2zM21 14q0-2-2-2h-1q-2 0-2 2v5q0 2 2 2h1q2 0 2-2z',
  books: 'M4 4v16M8 4v16M12 8v12M15 4l5 16',
  chart: 'M4 20v-6m7 6V9m7 11V4',
  gear: 'M10 2h4l.6 2.4 2 .9 2.3-1.1 2.6 3.6-1.7 1.8.3 2.4 2 1.6-1.4 4-2.5-.1-1.6 1.5-.2 2.5-4.4.7-1.1-2.3-2.2-.7-2.2 1.1-3-3.1 1-2.3-.6-2.1-2-1.4 1-4.1 2.5-.2 1.6-1.6.1-2.5z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  puzzle:
    'M4 4h6V3a2.5 2.5 0 1 1 5 0v1h5v6h1a2.5 2.5 0 1 1 0 5h-1v5h-6v-1a2.5 2.5 0 0 0-5 0v1H4v-5h1a2.5 2.5 0 0 0 0-5H4z',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  sliders: 'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h10m4 0h4M7 4v4m10 2v4m-4 2v4',
  adaptive: 'M3 18h3v-4H3zm7 0h3v-8h-3zm7 0h3V5h-3z',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  skip: 'M5 5l10 7-10 7zM19 5v14',
  bulb: 'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4',
  repeat: 'M17 2l4 4-4 4m4-4H7a4 4 0 0 0-4 4v2m4 10-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-2',
  play: 'M6 4Q6 2.5 7.5 3.5L21 12 7.5 20.5Q6 21.5 6 20z',
  pause: 'M6 4h4v16H6zm9 0h4v16h-4z',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.5',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'M4 13l5 5L20 6',
  flame: 'M12 22c-4 0-8-3-8-8 0-3 1-5 4-8 0 3 2 4 2 4C13 7 13 3 12 1c6 3 8 9 8 13 0 5-4 8-8 8Z',
  star: 'm12 2 3 6.4 7 1-5.1 5 .9 7-5.8-3.3-6 3.3 1-7-5-5 7-1z',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12',
  music: 'M9 18V5l12-3v13M9 18a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0m12-3a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0',
  upload: 'M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5',
  download: 'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
  external: 'M14 4h6v6M20 4l-9 9M9 5H4v15h15v-5',
  metronome: 'M9 3h6l6 18H3zM12 16l8-11m-4 3 3 2M8 16h8',
}
export function icon(name, size = 19) {
  const fill = ['play', 'pause', 'star', 'flame', 'adaptive'].includes(name)
  return `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="${
    fill ? 'currentColor' : 'none'
  }" stroke="currentColor" stroke-width="${
    fill ? 1 : 1.75
  }" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/>${
    name === 'flame'
      ? '<path d="M12 21c-3 0-4-4 0-8 0 2 3 3 3 5 0 2-1 3-3 3" fill="#ffda91" stroke="none"/>'
      : ''
  }</svg>`
}
