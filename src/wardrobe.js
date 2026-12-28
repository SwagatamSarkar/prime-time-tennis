// What each player wears, beyond their two colours: the cut, the shirt's design, socks and what is on their head. Pure data (no three.js).
// `design`: 0 plain, 1 chest hoop, 2 yoke, 3 slash, 4 pinstripes, 5 fade, 6 colour block (drawn by the engine's smooth body, v0.21).
const MEN = {
  ferrer:    { design: 3, neck: 'crew', head: 'band' },
  holloway:  { design: 1, neck: 'polo', head: 'cap' },
  moretti:   { design: 2, neck: 'polo', head: null },
  delacroix: { design: 4, neck: 'polo', head: 'band' },
  nakagawa:  { design: 6, neck: 'crew', head: 'visor' },
  lindgren:  { design: 5, neck: 'crew', head: 'band' },
  petrovic:  { design: 1, neck: 'polo', head: null },
  whitaker:  { design: 2, neck: 'crew', head: 'cap' },
};
const WOMEN = {
  vasquez:  { design: 0, cut: 'dress', top: 'tank', pleats: 18, head: null },
  thornton: { design: 5, cut: 'dress', top: 'tank', pleats: 0, head: 'band' },
};
const MEN_CYCLE = [1, 2, 3, 4, 5, 6], WOMEN_CYCLE = [
  { design: 3, cut: 'skirt', top: 'tank', pleats: 14, head: 'visor' }, { design: 2, cut: 'skirt', top: 'cap', pleats: 18, head: null },
  { design: 6, cut: 'dress', top: 'tank', pleats: 0, head: 'band' }, { design: 1, cut: 'skirt', top: 'tank', pleats: 16, head: 'visor' },
  { design: 4, cut: 'dress', top: 'cap', pleats: 20, head: null },
];
const sum = (id) => [...String(id)].reduce((n, c) => n + c.charCodeAt(0), 0);
/** The outfit of a player. Someone not listed gets one by their id, so it never changes from match to match. */
export function outfitOf(id, woman) {
  if (woman) return { sleeves: 'none', socks: 'ankle', ...WOMEN_CYCLE[sum(id) % WOMEN_CYCLE.length], ...WOMEN[id] };
  return { design: MEN_CYCLE[sum(id) % 6], neck: 'crew', head: null, sleeves: 'short', socks: 'crew', cut: 'shorts', ...MEN[id] };
}
/** Whites keep the cut; the design shows as a pale grey, as a dress code allows. */
export const WHITES = { shirt: 0xf8f8f4, bottom: 0xf6f6f2, trim: 0xc9ced6 };
