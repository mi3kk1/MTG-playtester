// Part of the interface, inserted by the build into ui.js at /*SETUP*/ (order: src/ui-parts.js). Setup page: decklists, deck menu, seats, the paste-a-list dialog.
// ---------- Setup ----------
const deckText = k => S.lists[k]?.t ?? (PRE[k] ? preList(k) : '');
function getDeck(k) {
  const t = deckText(k),
    c = S.lists[k]?.c,
    h = t + '|' + c;
  if (DK[k]?.h === h) return DK[k].d;
  const d = parseDeck(t);
  if (c && d.can.includes(c) && d.cmd[0] !== c) setCmd(d, c);
  for (const u of d.unknown) u.s = suggest(u.n);
  DK[k] = { h, d };
  return d;
}
const dname = k => S.lists[k]?.n || PRE[k]?.name || 'Deck';
function mix(d) {
  const r = { Counterspells: 0, Removal: 0, 'Board wipes': 0, Edicts: 0, 'Graveyard hate': 0 };
  for (const [n, q] of [...d.cards, ...d.cmd.map(n => [n, 1])]) {
    const c = find(n),
      h = o => c.fx.some(f => f.op === o);
    if (h('C')) r.Counterspells += q;
    if (h('W') || h('X')) r['Board wipes'] += q;
    else if (h('K') || h('S')) r.Removal += q;
    if (h('E')) r['Edicts'] += q;
    if (h('G') || h('Y')) r['Graveyard hate'] += q;
  }
  return r;
}
// Deck menu: your own lists (on a server with accounts: the decks of your account), then the sample decks.
// Player decks are not part of the repository or the page; they live in each account on the server.
const abc = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
function deckGroups() {
  const R = [
    ['Your lists', Object.keys(S.lists)],
    ['Sample decks', Object.keys(PRE).filter(k => !S.noPre || S.seats.includes(k))]
  ];
  return R.filter(([, L]) => L.length).map(([g, L]) => [g, L.sort((a, b) => abc(dname(a), dname(b)))]);
}
// How much of the deck runs by itself; the button opens the list of the other cards.
function autoInfo(d, j) {
  const r = pruef(d),
    n = r.v + r.h.length + r.t.length,
    k = r.h.length + r.t.length;
  return n
    ? `<div class="lobi">${r.v} of ${n} cards automatic${k ? ` · <button class="lk" data-a="chk" data-j="${j}">${k} need${k === 1 ? 's' : ''} help</button>` : ''}</div>`
    : '';
}
const mixBars = d =>
  `<div class="mix">${Object.entries(mix(d))
    .map(([a, n]) => `<span>${a}</span><i><u style="width:${Math.min(100, n * 4)}%"></u></i><b>${n}</b>`)
    .join('')}</div>`;
// A lobby option as a row of buttons (radio buttons, so the keyboard works). The change listener is in ui-online.js.
const seg = (id, l, o, v = S[id]) =>
  `<fieldset class="lobf" id="${id}" data-c="opt"><legend>${l}</legend><div class="lobseg">${o
    .map(
      ([k, t]) =>
        `<label><input type="radio" id="${id}-${k}" name="${id}" data-c="seg" value="${k}"${v === k ? ' checked' : ''}><span>${t}</span></label>`
    )
    .join('')}</div></fieldset>`;
const SEG = {
  lvl: () =>
    seg('lvl', 'Computer opponents', [
      ['0', 'Relaxed'],
      ['1', 'Normal'],
      ['2', 'Ruthless']
    ]),
  mull: () =>
    seg('mull', 'Mulligans', [
      ['cmd', 'Only the first is free'],
      ['free', 'Always free']
    ])
};
// The commander's card at a seat. `none` stands there while no commander is known.
const lobCard = (j, cmd, none = '') =>
  `<div class="lobc"${cmd ? ` data-j="${j}" data-k="${esc(cmd)}"` : ''}>${cmd ? cardEl({ id: -1 - j, k: cmd }, { a: 'noop', raw: 0 }) : none}</div>`;
// Pictures that arrive while someone types or picks from a menu: only the cards are drawn again, the field keeps its focus.
function lobPics() {
  for (const e of document.querySelectorAll('.lobc[data-k]')) if (!e.querySelector('img')) e.outerHTML = lobCard(+e.dataset.j, e.dataset.k);
}
// One seat with a deck of mine: j 0 = my own deck (large), 1 to 3 = computer opponents in solo play.
// o.name replaces the name field, o.tag stands at the right end of the heading (both for the online table).
function seat(j, o = {}) {
  const k = S.seats[j],
    me = !j,
    d = k ? getDeck(k) : null,
    cmd = d?.cmd[0],
    rec = me && k && LS.get('rec', {})[k];
  const opt = (v, t) => `<option value="${esc(v)}"${v === k ? ' selected' : ''}>${esc(t)}</option>`;
  const name =
    o.name ??
    (k
      ? `<input class="lobn" id="name${j}" data-c="name" data-j="${j}" maxlength="18" autocomplete="off" aria-label="${me ? 'Your name' : 'Name of opponent ' + j}" title="Click to change the name" value="${esc(S.names?.[j] || '')}" placeholder="${me ? 'You' : esc(dname(k).split(',')[0])}">`
      : '<h2 class="dim">Empty seat</h2>');
  const tag =
    o.tag ??
    (!me && k
      ? `<span class="tag">computer</span><button class="lobx" data-a="lobEmpty" data-j="${j}" aria-label="Leave this seat empty" title="Leave this seat empty">✕</button>`
      : '');
  const bad = d
    ? [
        d.n !== 100 ? `${d.n} cards (Commander: 100)` : '',
        d.n && !cmd ? 'No commander found' : '',
        d.unknown.length ? `${d.unknown.length} card${d.unknown.length > 1 ? 's' : ''} not found` : ''
      ].filter(Boolean)
    : [];
  return `<section class="lobp seat${me ? ' me' : ''}${k ? '' : ' none'}" style="--sc:${TABLE.colAt(j)[1]}">
  ${lobCard(j, cmd)}
  <div class="lobd"><div class="lobh">${TABLE.symAt(j)}${name}${tag}</div>
  <select id="seat${j}" data-c="seat" data-j="${j}" aria-label="Choose deck">${!me ? opt('', 'Empty seat') : ''}${deckGroups()
    .map(([g, L]) => `<optgroup label="${esc(g)}">${L.map(x => opt(x, dname(x))).join('')}</optgroup>`)
    .join('')}</select>${bad.length ? `<div class="bad">${bad.join(' · ')}</div>` : ''}${d ? autoInfo(d, j) : ''}${
    rec ? `<div class="lobi">Record with this deck: ${rec.w} wins, ${rec.l} losses</div>` : ''
  }${PLUS.seatBtns(j)}</div>${d ? mixBars(d) : ''}</section>`;
}

// Dialog: paste decklist
function impInfo() {
  const m = U.imp,
    d = (m.d = parseDeck(DIO.read(m.t).t));
  if (m.c && d.can.includes(m.c) && d.cmd[0] !== m.c) setCmd(d, m.c);
  for (const u of d.unknown) u.s = suggest(u.n);
  if (!d.n && !d.unknown.length)
    return '<p class="dim">Once you paste something, you will see here what was recognized.</p>';
  const la = d.cards.reduce((a, [n, q]) => a + (find(n).land ? q : 0), 0);
  return (
    `<div><b>${d.n} cards recognized</b>, ${la} of them lands${d.n !== 100 ? ` <span class="bad">(Commander decks have 100)</span>` : ''}</div>` +
    (d.can.length
      ? `<label>Commander<select id="impc" data-c="impc">${d.can.map(n => `<option${n === d.cmd[0] ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`
      : d.n
        ? '<div class="bad">No legendary creature found. You can still play, just without a commander.</div>'
        : '') +
    neuInfo(d) +
    lernInfo2(d) +
    (d.unknown.length && !lst.busy
      ? `<div><b class="bad">Not found, will be left out:</b></div>${d.unknown
          .slice(0, 12)
          .map(
            u =>
              `<div class="row"><span>${esc(u.n)}</span>${u.s ? `<button class="b s" data-a="fix" data-o="${esc(u.n)}" data-n="${esc(u.s)}">Replace with ${esc(u.s)}</button>` : ''}</div>`
          )
          .join('')}${d.unknown.length > 12 ? `<div>and ${d.unknown.length - 12} more</div>` : ''}`
      : '')
  );
}
const lernInfo2 = d => {
  const r = pruef(d),
    n = r.v + r.h.length + r.t.length;
  return n ? `<div>${r.v} of ${n} different cards run fully automatically.</div>` : '';
};
const impOk = () => U.imp.d.n >= 40;
function impDlg() {
  const m = U.imp;
  if (!m) return '';
  const info = impInfo();
  return `<div class="dlg" role="dialog" aria-modal="true" aria-label="Paste decklist"><div class="in imp"><h2>${m.id ? 'Edit decklist' : 'Paste decklist'} (${+m.j ? 'Opponent ' + m.j : 'your deck'})</h2>
  <div class="cols"><label>List, one card per line<textarea id="impt" data-c="impt" spellcheck="false" placeholder="Commander&#10;1 Shilgengar, Sire of Famine&#10;&#10;Deck&#10;1 Sol Ring&#10;1 Reanimate&#10;18 Swamp&#10;…${ON.avail ? '&#10;&#10;or a link to a deck on Archidekt or Moxfield' : ''}">${esc(m.t)}</textarea></label>
  <div class="side"><label>Name<input id="impn" data-c="impn" value="${esc(m.n)}" placeholder="Leave empty: commander’s name"></label><label>Or load a text file<input type="file" id="impf" data-c="impf" accept=".txt,.dec,.dek,.cod,.dck,.csv,.json,.mwdeck,text/plain,application/json"></label><div id="impi">${info}</div></div></div>
  <div class="row"><button class="b p" id="impok" data-a="impok"${impOk() ? '' : ' disabled'}>Save and use</button><button class="b" data-a="impx">Cancel</button><span class="dim s">English card names, at least 40 cards. Cards the game doesn’t know yet are looked up automatically. The list stays saved in this browser.</span></div></div></div>`;
}
const impUpd = () => {
  const I = impInfo();
  if (U.imp.d.unknown.length) learnNew(U.imp.d.unknown.map(u => u.n));
  $('#impi').innerHTML = I;
  $('#impok').disabled = !impOk();
};
// The lobby: my deck large on the left, the opponents as rows, options and start on the right. Wide windows show all of it
// without scrolling (ui-menu.css, "Lobby"); small ones stack the same parts.
function soloPage(ok) {
  const g = LS.get('game3');
  return `<div class="lobg">${seat(0)}<div class="lobo">${[1, 2, 3].map(j => seat(j)).join('')}</div>
  <section class="lobp lobs">${TABLE.viewPick()}${SEG.lvl()}${SEG.mull()}${seg('start', 'Who starts', [
    ['rnd', 'Random'],
    ['me', 'Me']
  ])}${seg('stop', 'Stop', [
    ['smart', 'When it affects me'],
    ['all', 'On every spell']
  ])}<label class="lobf">Advance effects<select id="tempo" data-c="opt">${TEMPO.map(([v, t]) => `<option value="${v}"${S.tempo === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <div class="lobgo"><button class="b p big" data-a="start"${ok ? '' : ' disabled'}>Start game</button>${ok ? '' : '<p class="dim">You and at least one opponent need a deck with 40 cards or more.</p>'}${g ? `<button class="b" data-a="resume" title="Saved automatically">Continue last game${g.G?.turns ? ` (turn ${g.G.turns})` : ''}</button>` : ''}</div></section></div>`;
}
function setup() {
  learnNew(S.seats.filter(Boolean).flatMap(k => getDeck(k).unknown.map(u => u.n)));
  want(
    S.seats
      .filter(Boolean)
      .map(k => getDeck(k).cmd[0])
      .filter(Boolean)
  );
  const ok = S.seats[0] && getDeck(S.seats[0]).n >= 40 && S.seats.slice(1).some(k => k && getDeck(k).n >= 40);
  app.innerHTML = `<div class="setup lob">${MENU.top()}
  ${ON.tab === 'online' ? onPage() : soloPage(ok)}
  <footer class="foot">Decks can be imported from files of Cockatrice, Moxfield, Archidekt, Arena, MTGO, Forge and XMage, pasted as text, or dropped anywhere on this page. More in <button class="lk" data-a="mSet">Settings</button>.<br><b class="ver">/*VERSION*/</b></footer></div>${impDlg()}${chkDlg()}${PLUS.dlg()}`;
  PLUS.edWire();
  if (ON.avail && ON.tab === 'online') onDeckSync();
}
