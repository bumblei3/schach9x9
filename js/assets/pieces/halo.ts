/**
 * Legt eine helle Kontur hinter jede Figur, damit dunkle Linien auch auf
 * dunklen Feldern sichtbar sind: dieselben Formen noch einmal, einfarbig und
 * breiter gezeichnet.
 */
export function withHalo(pieces: Record<string, string>, color: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(pieces).map(([type, svg]) => {
      const start = svg.indexOf('>') + 1;
      const shapes = svg.slice(start, svg.lastIndexOf('</svg>'));
      const halo = shapes
        .replace(/fill="(?!none)[^"]*"/g, `fill="${color}"`)
        .replace(/stroke="[^"]*"/g, '')
        .replace(/stroke-width="[^"]*"/g, '');
      const group = `<g fill="${color}" stroke="${color}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${halo}</g>`;
      return [type, svg.slice(0, start) + group + shapes + '</svg>'];
    })
  );
}
