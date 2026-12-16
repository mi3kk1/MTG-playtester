// ---------- Deck files: read and write the formats other deck tools use ----------
// Reads Cockatrice (.cod), text lists (Arena, MTGO, Moxfield, Archidekt, MTGA), Forge and XMage (.dck), MWS (.mwDeck),
// MTGO XML (.dek), CSV exports, and JSON from Archidekt, Moxfield and MTGJSON. Everything becomes the game's own list:
//   Commander\n1 Name\n\nDeck\n1 Name …
// Writes text (.txt), Cockatrice (.cod) and Forge (.dck). No browser functions are used, so Node can test it.
const DIO = (() => {
  const xmlD = s =>
    String(s).replace(
      /&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi,
      (m, e) =>
        ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e.toLowerCase()] ??
        (e[1] === 'x' || e[1] === 'X'
          ? String.fromCodePoint(parseInt(e.slice(2), 16))
          : String.fromCodePoint(+e.slice(1)))
    );
  const xmlE = s =>
    String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[m]);
  const attr = (tag, a) => {
    const m = tag.match(new RegExp('\\b' + a + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i'));
    return m ? xmlD(m[2] ?? m[3]) : null;
  };
  // a card name without set codes, collector numbers, foil marks or tags
  const clean = n =>
    String(n || '')
      .replace(/\s+\*[A-Z]+\*\s*$/i, '')
      .replace(/\s+\^[^^]*\^\s*$/, '')
      .replace(/\s+#\S.*$/, '')
      .replace(/\s+\[[^\]]*\]\s*$/, '')
      .replace(/\s+\(([A-Za-z0-9]{2,6})\)(\s+[\w★†-]+)?(\s+\*[A-Z]+\*)?\s*$/, '')
      .replace(/^\[[^\]]*\]\s*/, '')
      .replace(/\|.*$/, '')
      .replace(/\s+/g, ' ')
      .trim();
  const list = (cmd, main) => {
    const m = new Map();
    for (const [n, q] of main) {
      const k = clean(n);
      if (k) m.set(k, (m.get(k) || 0) + (+q || 1));
    }
    const c = [...new Set(cmd.map(clean).filter(Boolean))];
    return (
      'Commander\n' + c.map(n => '1 ' + n).join('\n') + '\n\nDeck\n' + [...m].map(([n, q]) => q + ' ' + n).join('\n')
    );
  };
  const base = f =>
    String(f || '')
      .replace(/^.*[\\/]/, '')
      .replace(/\.[^.]+$/, '');
  // ---- formats
  function cod(t) {
    // Cockatrice: <zone name="main"> and "side"; the commander usually sits in the sideboard or is the banner card
    const name = (t.match(/<deckname>([\s\S]*?)<\/deckname>/i) || [])[1],
      Z = {};
    let banner = null;
    const bm = t.match(/<bannerCard[^>]*>([\s\S]*?)<\/bannerCard>/i);
    if (bm) banner = xmlD(bm[1]).trim() || null;
    for (const z of t.matchAll(/<zone\b([^>]*)>([\s\S]*?)<\/zone>/gi)) {
      const zn = (attr(z[1], 'name') || 'main').toLowerCase(),
        L = (Z[zn] ??= []);
      for (const c of z[2].matchAll(/<card\b[^>]*>/gi)) {
        const n = attr(c[0], 'name'),
          q = +(attr(c[0], 'number') || 1);
        if (n) L.push([n, q]);
      }
    }
    const main = [...(Z.main || [])],
      side = Z.side || [],
      cz = Object.keys(Z).find(k => /command/.test(k));
    let cmd = cz ? Z[cz].map(x => x[0]) : [];
    if (!cmd.length) {
      const sz = side.reduce((a, x) => a + x[1], 0),
        mz = main.reduce((a, x) => a + x[1], 0);
      if (side.length && side.length <= 2 && sz <= 2 && mz + sz >= 95) cmd = side.map(x => x[0]);
      else if (banner && main.some(x => x[0] === banner)) {
        cmd = [banner];
        const i = main.findIndex(x => x[0] === banner);
        if (main[i][1] > 1) main[i] = [banner, main[i][1] - 1];
        else main.splice(i, 1);
      }
    }
    return { name: name ? xmlD(name).trim() : '', t: list(cmd, main), fmt: 'Cockatrice' };
  }
  function dek(t) {
    // MTGO XML
    const cmd = [],
      main = [];
    for (const c of t.matchAll(/<Cards\b[^>]*>/gi)) {
      const n = attr(c[0], 'Name'),
        q = +(attr(c[0], 'Quantity') || 1);
      if (!n) continue;
      if (/true/i.test(attr(c[0], 'Sideboard') || '')) cmd.push(n);
      else main.push([n, q]);
    }
    return { name: '', t: list(cmd.length <= 2 ? cmd : [], main), fmt: 'MTGO' };
  }
  function forge(t) {
    // Forge: [metadata] Name=…, [Commander], [Main]; card lines "1 Name|SET|n"
    let sec = 'main',
      name = '';
    const cmd = [],
      main = [];
    for (let l of t.split(/\r?\n/)) {
      l = l.trim();
      if (!l || l.startsWith('#')) continue;
      const h = l.match(/^\[(.+)\]$/);
      if (h) {
        sec = h[1].toLowerCase();
        continue;
      }
      if (sec === 'metadata') {
        const m = l.match(/^Name\s*=\s*(.*)$/i);
        if (m) name = m[1].trim();
        continue;
      }
      const m = l.match(/^(\d+)\s*x?\s+(.+)$/i);
      if (!m) continue;
      const n = m[2].split('|')[0];
      if (/commander/.test(sec)) cmd.push(n);
      else if (/^(main|mainboard|deck)$/.test(sec)) main.push([n, +m[1]]);
    }
    return { name, t: list(cmd, main), fmt: 'Forge' };
  }
  function xmage(t) {
    // XMage .dck: "1 [SET:123] Name", "SB: 1 [SET:123] Name", NAME:…
    let name = '';
    const sb = [],
      main = [];
    for (let l of t.split(/\r?\n/)) {
      l = l.trim();
      if (!l) continue;
      const nm = l.match(/^NAME:(.*)$/);
      if (nm) {
        name = nm[1].trim();
        continue;
      }
      if (/^(LAYOUT|AUTHOR|DECKNAME)/.test(l)) continue;
      const m = l.match(/^(SB:\s*)?(\d+)\s+(?:\[[^\]]*\]\s*)?(.+)$/);
      if (!m) continue;
      (m[1] ? sb : main).push([m[3], +m[2]]);
    }
    const cz = sb.reduce((a, x) => a + x[1], 0);
    return { name, t: list(cz && cz <= 2 ? sb.map(x => x[0]) : [], main), fmt: 'XMage' };
  }
  function csv(t) {
    const rows = [],
      sep = (t.split(/\r?\n/)[0].match(/[,;\t]/g) || []).reduce((m, c) => ((m[c] = (m[c] || 0) + 1), m), {});
    const d = Object.keys(sep).sort((a, b) => sep[b] - sep[a])[0] || ',';
    let row = [],
      f = '',
      q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) {
        if (c === '"' && t[i + 1] === '"') {
          f += '"';
          i++;
        } else if (c === '"') q = false;
        else f += c;
      } else if (c === '"') q = true;
      else if (c === d) {
        row.push(f);
        f = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && t[i + 1] === '\n') i++;
        row.push(f);
        rows.push(row);
        row = [];
        f = '';
      } else f += c;
    }
    if (f || row.length) {
      row.push(f);
      rows.push(row);
    }
    const H = rows.shift().map(h => h.trim().toLowerCase()),
      col = (...a) => H.findIndex(h => a.includes(h));
    const ni = col('name', 'card name', 'card', 'cardname'),
      qi = col('count', 'quantity', 'qty', 'amount', 'number'),
      bi = col('board', 'section', 'category', 'categories', 'zone', 'deck');
    if (ni < 0) return null;
    const cmd = [],
      main = [];
    for (const r of rows) {
      const n = (r[ni] || '').trim();
      if (!n) continue;
      const q = qi >= 0 ? +(r[qi] || '').trim() || 1 : 1,
        b = bi >= 0 ? (r[bi] || '').toLowerCase() : '';
      if (/commander/.test(b)) cmd.push(n);
      else if (/side|maybe|consider|token|wish/.test(b)) continue;
      else main.push([n, q]);
    }
    return { name: '', t: list(cmd, main), fmt: 'CSV' };
  }
  function json(j) {
    const nm = x => x?.card?.oracleCard?.name || x?.card?.name || x?.name || x?.cardName || x?.card_name;
    // Moxfield (API v2 and v3)
    const bd = j.boards || j;
    if (bd.mainboard && typeof bd.mainboard === 'object') {
      const ent = b => {
        const o = b?.cards || b || {};
        return Object.entries(o).map(([k, v]) => [nm(v) || k, +v?.quantity || 1]);
      };
      return {
        name: j.name || '',
        t: list(
          ent(bd.commanders).map(x => x[0]),
          ent(bd.mainboard)
        ),
        fmt: 'Moxfield'
      };
    }
    // Archidekt (API): cards with categories
    if (Array.isArray(j.cards) && j.cards.some(c => c?.card?.oracleCard || c?.categories)) {
      const cats = new Map((j.categories || []).map(c => [c.name, c])),
        cmd = [],
        main = [];
      for (const e of j.cards) {
        const n = nm(e),
          q = +e.quantity || 1,
          k = (e.categories || [])[0];
        if (!n || e.deletedAt) continue;
        const c = cats.get(k);
        if (c?.includedInDeck === false || /^(maybeboard|sideboard)$/i.test(k || '')) continue;
        if (c?.isPremier || k === 'Commander') cmd.push(n);
        else main.push([n, q]);
      }
      return { name: j.name || '', t: list(cmd, main), fmt: 'Archidekt' };
    }
    // MTGJSON deck file
    const D = j.data || j;
    if (Array.isArray(D.mainBoard)) {
      const c = (D.commander || []).map(x => x.name);
      return {
        name: D.name || '',
        t: list(
          c,
          D.mainBoard.map(x => [x.name, x.count || 1])
        ),
        fmt: 'MTGJSON'
      };
    }
    // a plain array of cards, or { cards: [...] }
    const A = Array.isArray(j) ? j : Array.isArray(j.cards) ? j.cards : Array.isArray(j.main) ? j.main : null;
    if (A) {
      const cmd = [],
        main = [];
      for (const e of A) {
        const n = nm(e);
        if (!n) continue;
        const b = String(e.board || e.zone || e.section || e.category || '').toLowerCase();
        if (e.commander || e.isCommander || /commander/.test(b)) cmd.push(n);
        else if (/side|maybe/.test(b)) continue;
        else main.push([n, +(e.quantity ?? e.count ?? e.qty ?? 1) || 1]);
      }
      if (Array.isArray(j.commanders))
        cmd.push(...j.commanders.map(x => (typeof x === 'string' ? x : nm(x))).filter(Boolean));
      return { name: j.name || '', t: list(cmd, main), fmt: 'JSON' };
    }
    if (typeof j.t === 'string') return { name: j.name || j.n || '', t: j.t, fmt: 'JSON' };
    return null;
  }
  function text(t) {
    // text lists: sections are kept for parseDeck, set codes and markers are removed
    let name = '';
    const L = [],
      lines = t.replace(/^\uFEFF/, '').split(/\r?\n/);
    let about = false;
    for (let l of lines) {
      const s = l.trim();
      if (/^about$/i.test(s)) {
        about = true;
        continue;
      }
      if (about) {
        const m = s.match(/^name\s+(.+)$/i);
        if (m) {
          name = m[1].trim();
          continue;
        }
        if (!s) {
          about = false;
          continue;
        }
      }
      if (/^\/\/\s*(name|deck ?name)\s*:/i.test(s)) {
        name = s.replace(/^\/\/\s*(name|deck ?name)\s*:\s*/i, '');
        continue;
      }
      if (/^(name|deck ?name|title)\s*[:=]/i.test(s)) {
        name = s.replace(/^[^:=]*[:=]\s*/, '');
        continue;
      }
      const m = s.match(/^(SB:\s*)?(\d+)\s*x?\s+(.+)$/i);
      if (m) {
        L.push((m[1] || '') + m[2] + ' ' + clean(m[3]) + (/\*CMDR\*|\[Commander/i.test(m[3]) ? ' *CMDR*' : ''));
        continue;
      }
      L.push(s);
    }
    // MTGO style: no Commander header, 99 cards, then a blank line and the commander as "sideboard"
    let out = L.join('\n');
    if (!/^\s*(\/\/\s*)?(commanders?|kommandeur)\s*:?\s*(\(\d+\))?\s*$/im.test(out) && !/\*CMDR\*/.test(out)) {
      const B = out
          .split(/\n\s*\n/)
          .map(b => b.trim())
          .filter(Boolean),
        cnt = b =>
          b.split('\n').reduce((a, x) => {
            const m = x.match(/^(?:SB:\s*)?(\d+)\s/);
            return a + (m ? +m[1] : 0);
          }, 0);
      if (B.length >= 2) {
        const last = B.at(-1),
          tot = B.reduce((a, b) => a + cnt(b), 0);
        if (cnt(last) >= 1 && cnt(last) <= 2 && tot >= 98 && tot <= 102 && !/^[A-Za-z ]+:?$/m.test(last))
          out = B.slice(0, -1).join('\n') + '\n\nCommander\n' + last.replace(/^SB:\s*/gm, '');
      }
    }
    out = out.replace(/^SB:\s*/gm, 'SB: ');
    return { name, t: out, fmt: 'Text' };
  }
  // ---- detect and read one file
  function read(t, file = '') {
    t = String(t || '').replace(/^\uFEFF/, '');
    const ext = (String(file).match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '',
      s = t.trimStart();
    let r = null;
    try {
      if (/<cockatrice_deck/i.test(s) || ext === 'cod') r = cod(t);
      else if (/^<\?xml|^<Deck\b/i.test(s) && /<Cards\b/i.test(s)) r = dek(t);
      else if (/^[\[{]/.test(s)) {
        try {
          r = json(JSON.parse(s));
        } catch {
          r = null;
        }
      }
      if (!r && /^\s*\[(metadata|main|commander|sideboard)\]/im.test(t)) r = forge(t);
      if (!r && (/^NAME:/m.test(t) || /^\d+\s+\[[A-Z0-9]+:[^\]]*\]\s+\S/m.test(t))) r = xmage(t);
      if (
        !r &&
        (ext === 'csv' ||
          (/^[^\n]*\b(name|card name)\b[^\n]*[,;\t][^\n]*\n/i.test(t) &&
            /^[^\n]*[,;\t]/.test(t) &&
            /^[^\n]*(count|quantity|qty)/i.test(t)))
      )
        r = csv(t);
      if (!r) r = text(t);
    } catch (e) {
      r = text(t);
    }
    if (!r.name) r.name = base(file);
    return r;
  }
  // ---- write
  const parts = d => ({ cmd: d.cmd || [], main: d.cards || [] });
  const toText = d => {
    const { cmd, main } = parts(d);
    return (
      (cmd.length ? 'Commander\n' + cmd.map(n => '1 ' + n).join('\n') + '\n\n' : '') +
      'Deck\n' +
      main.map(([n, q]) => q + ' ' + n).join('\n') +
      '\n'
    );
  };
  const toCod = (d, name) => {
    const { cmd, main } = parts(d),
      c = x => `  <card number="${x[1]}" name="${xmlE(x[0])}"/>`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<cockatrice_deck version="1">\n <deckname>${xmlE(name || '')}</deckname>\n <comments>Commander: ${xmlE(cmd.join(', '))}</comments>\n${cmd[0] ? ` <bannerCard providerId="">${xmlE(cmd[0])}</bannerCard>\n` : ''} <zone name="main">\n${main.map(c).join('\n')}\n </zone>\n${cmd.length ? ` <zone name="side">\n${cmd.map(n => c([n, 1])).join('\n')}\n </zone>\n` : ''}</cockatrice_deck>\n`;
  };
  const toDck = (d, name) => {
    const { cmd, main } = parts(d);
    return `[metadata]\nName=${name || ''}\n${cmd.length ? '[Commander]\n' + cmd.map(n => '1 ' + n).join('\n') + '\n' : ''}[Main]\n${main.map(([n, q]) => q + ' ' + n).join('\n')}\n`;
  };
  const FMT = {
    txt: { n: 'Text (Moxfield, Archidekt, Arena)', f: toText, m: 'text/plain' },
    cod: { n: 'Cockatrice (.cod)', f: toCod, m: 'application/xml' },
    dck: { n: 'Forge (.dck)', f: toDck, m: 'text/plain' }
  };
  const write = (d, name, k = 'txt') => FMT[k].f(d, name);
  const fileName = (name, k = 'txt') =>
    (String(name || 'deck')
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60) || 'deck') +
    '.' +
    k;
  return { read, write, fileName, FMT, clean };
})();
if (typeof module !== 'undefined') module.exports = { DIO };
