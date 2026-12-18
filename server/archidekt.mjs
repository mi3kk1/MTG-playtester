// Turns an Archidekt deck (the JSON of archidekt.com/api/decks/<id>/) into a decklist the game reads.
export function decklist(j) {
  const cats = new Map((j.categories || []).map(c => [c.name, c]));
  const cmd = [], main = new Map();
  for (const e of j.cards || []) {
    const name = e.card?.oracleCard?.name, n = +e.quantity || 0, k = (e.categories || [])[0];
    if (!name || !n || e.deletedAt) continue;
    const c = cats.get(k);
    // Same as on the Archidekt page: only a card's first category counts.
    // Sideboard and maybeboard never count, even if Archidekt reports the sideboard as included.
    if (c?.includedInDeck === false || /^(maybeboard|sideboard)$/i.test(k || '')) continue;
    if (c?.isPremier || k === 'Commander') cmd.push(`${n} ${name}`);
    else main.set(name, (main.get(name) || 0) + n);
  }
  const deck = [...main].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([name, n]) => `${n} ${name}`);
  const count = cmd.length + [...main.values()].reduce((x, y) => x + y, 0);
  return { t: `Commander\n${cmd.join('\n')}\n\nDeck\n${deck.join('\n')}`, count, cmd: cmd.length };
}
