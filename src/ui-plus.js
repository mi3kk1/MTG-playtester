// ---------- Deck library, deck editor, file import, drag and drop, keyboard shortcuts ----------
// Inserted by the build at /*PLUS*/ in ui.js, after the handlers H. Uses the commands of the interface (H, act, quick),
// so everything a drag does is also possible by clicking. Deck files are read and written by DIO (src/deckio.js).
const PLUS = (() => {
  // search boxes get the focus only with a mouse: on a phone that would open the keyboard over the list
  const fine = matchMedia('(pointer:fine)');
  const isOwn = k => !!S.lists[k];
  const now = () => new Date().toISOString().slice(0, 10);
  const newId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const cmdCI = cmd => new Set(cmd.flatMap(n => [...(find(n)?.ci || '')]));
  const ciPips = s =>
    [...'WUBRG']
      .filter(x => s.has(x))
      .map(x => `<i class="pip p${x}" style="font-style:normal">${x}</i>`)
      .join('') || '<i class="pip" style="font-style:normal">C</i>';
  const imgFor = n => {
    const c = find(n);
    if (!c) return '';
    const k = front(c).n,
      i = imgOf(k);
    if (i) return i.u;
    const id = UID.get(k);
    return id ? `https://cards.scryfall.io/normal/front/${id[0]}/${id[1]}/${id}.jpg` : '';
  };
  // ---- toast messages, outside #app so a render does not remove them
  let tt = null;
  function toast(m, bad) {
    let e = $('#toast');
    if (!e) {
      e = document.createElement('div');
      e.id = 'toast';
      e.setAttribute('role', 'status');
      e.setAttribute('aria-live', 'polite');
      document.body.append(e);
    }
    e.className = bad ? 'bad on' : 'on';
    e.innerHTML = esc(m).replace(/\n/g, '<br>');
    clearTimeout(tt);
    tt = setTimeout(() => (e.className = ''), m.length > 80 ? 7000 : 4200);
  }
  // ---- downloads
  function download(name, text, type = 'text/plain') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 2000);
  }
  const deckOf = k => {
    const d = getDeck(k);
    return { cmd: d.cmd, cards: d.cards };
  };
  function exportDeck(k, f) {
    const n = dname(k);
    download(DIO.fileName(n, f), DIO.write(deckOf(k), n, f), DIO.FMT[f].m);
    toast(`${n} saved as ${DIO.fileName(n, f)}.`);
  }
  // ---- import: files from the picker, a folder, or dropped onto the page
  const ACC =
    '.txt,.dec,.dek,.cod,.dck,.csv,.json,.mwdeck,.deck,text/plain,application/json,text/csv,text/xml,application/xml';
  function picker(o = {}) {
    let e = $('#pfile');
    if (!e) {
      e = document.createElement('input');
      e.type = 'file';
      e.id = 'pfile';
      e.multiple = true;
      e.hidden = true;
      document.body.append(e);
      e.addEventListener('change', () => {
        const F = [...e.files];
        e.value = '';
        importFiles(F, e._o || {});
      });
    }
    e.accept = o.dir ? '' : ACC;
    e.toggleAttribute('webkitdirectory', !!o.dir);
    e._o = o;
    e.click();
  }
  async function importFiles(F, o = {}) {
    F = F.filter(f => f.size < 3e6 && !/\.(png|jpe?g|gif|webp|zip|exe|pdf)$/i.test(f.name));
    if (!F.length) return toast('No deck files found.', 1);
    const R = { add: [], upd: [], bad: [], same: 0, restored: 0 };
    let first = null;
    for (const f of F) {
      let x = '';
      try {
        x = await f.text();
      } catch {
        R.bad.push(f.name);
        continue;
      }
      if (/^\s*\{/.test(x) && /"app"\s*:\s*"commander-playtester"/.test(x)) {
        try {
          R.restored += restore(JSON.parse(x));
          continue;
        } catch {
          R.bad.push(f.name);
          continue;
        }
      }
      const r = DIO.read(x, f.name),
        d = parseDeck(r.t);
      if (d.n + d.unknown.length < 1) {
        R.bad.push(f.name);
        continue;
      }
      const path = f.webkitRelativePath || f.name,
        n = (r.name || d.cmd[0] || 'Deck').slice(0, 60);
      const old =
        Object.keys(S.lists).find(k => S.lists[k].f === path) ||
        Object.keys(S.lists).find(k => S.lists[k].n === n && !S.lists[k].f);
      if (old && S.lists[old].t === r.t) {
        R.same++;
        first ??= old;
        continue;
      }
      const id = old || newId();
      S.lists[id] = { ...(S.lists[old] || {}), n, t: r.t, c: d.cmd[0] || null, f: path, fmt: r.fmt, at: now() };
      (old ? R.upd : R.add).push(n);
      first ??= id;
      if (d.unknown.length) learnNew(d.unknown.map(u => u.n));
    }
    if (first && o.j != null) S.seats[o.j] = first;
    save();
    DK = {};
    const M = [];
    if (R.add.length) M.push(`Imported ${R.add.length === 1 ? R.add[0] : R.add.length + ' decks'}.`);
    if (R.upd.length) M.push(`Updated ${R.upd.length === 1 ? R.upd[0] : R.upd.length + ' decks'}.`);
    if (R.same) M.push(`${R.same === 1 ? '1 deck was' : R.same + ' decks were'} already up to date.`);
    if (R.restored) M.push('Backup restored.');
    if (R.bad.length) M.push(`Not recognized: ${R.bad.slice(0, 4).join(', ')}${R.bad.length > 4 ? ' …' : ''}`);
    toast(M.join('\n') || 'Nothing imported.', !R.add.length && !R.upd.length && !R.same && !R.restored);
    if (o.edit && first) {
      openEditor(first);
    } else render();
  }
  // ---- a linked deck folder (Chromium browsers): read again with one click, like Cockatrice's deck folder
  const FS = 'showDirectoryPicker' in window;
  let dirH = null;
  const idb = (mode, f) =>
    new Promise((ok, no) => {
      const q = indexedDB.open('ctt-files', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('h');
      q.onerror = () => no(q.error);
      q.onsuccess = () => {
        try {
          const t = q.result.transaction('h', mode),
            st = t.objectStore('h'),
            x = f(st);
          t.oncomplete = () => ok(x?.result);
          t.onerror = () => no(t.error);
        } catch (e) {
          no(e);
        }
      };
    });
  if (FS)
    idb('readonly', st => st.get('decks'))
      .then(h => {
        if (h) {
          dirH = h;
          if (U.view === 'setup' && U.lib) render();
        }
      })
      .catch(() => {});
  async function readDir(h, p = h.name + '/') {
    const F = [];
    for await (const e of h.values()) {
      if (e.kind === 'file') {
        if (!/\.(txt|dec|dek|cod|dck|csv|json|mwdeck|deck)$/i.test(e.name)) continue;
        const f = await e.getFile();
        try {
          Object.defineProperty(f, 'webkitRelativePath', { value: p + f.name });
        } catch {}
        F.push(f);
      } else if (e.kind === 'directory' && F.length < 2000) F.push(...(await readDir(e, p + e.name + '/')));
    }
    return F;
  }
  async function syncDir(pick) {
    try {
      if (pick || !dirH) {
        dirH = await showDirectoryPicker({ id: 'decks', mode: 'read' });
        try {
          await idb('readwrite', st => st.put(dirH, 'decks'));
        } catch {}
      }
      if (
        (await dirH.queryPermission?.({ mode: 'read' })) !== 'granted' &&
        (await dirH.requestPermission?.({ mode: 'read' })) !== 'granted'
      )
        return toast('No permission to read the folder.', 1);
      importFiles(await readDir(dirH), {});
    } catch (e) {
      if (e?.name !== 'AbortError') toast('The folder could not be read: ' + (e?.message || e), 1);
    }
  }
  // ---- deck links (Archidekt, Moxfield): only the self-hosted server can read them (server/app.mjs, /api/deck)
  const LINK = /^\s*https?:\/\/(www\.)?(archidekt|moxfield)\.com\/decks\/\S+\s*$/i;
  async function fetchLink(url) {
    if (!ON.avail)
      throw new Error(
        'Deck links only work when the game runs on its own server. On Archidekt or Moxfield, use Export and import the file here.'
      );
    const r = await fetch(new URL('api/deck?url=' + encodeURIComponent(url.trim()), location.href), {
      cache: 'no-store'
    });
    let j = {};
    try {
      j = await r.json();
    } catch {}
    if (!r.ok || !j.t) throw new Error(j.error || 'The deck could not be loaded.');
    return j;
  }
  async function importLink(url, o = {}) {
    toast('Loading the deck …');
    try {
      const j = await fetchLink(url),
        d = parseDeck(j.t),
        src = url.trim(),
        old = Object.keys(S.lists).find(k => S.lists[k].f === src),
        id = old || newId();
      S.lists[id] = {
        ...(S.lists[old] || {}),
        n: (j.name || d.cmd[0] || 'Deck').slice(0, 60),
        t: j.t,
        c: d.cmd[0] || null,
        f: src,
        fmt: /moxfield/i.test(src) ? 'Moxfield' : 'Archidekt',
        at: now()
      };
      if (o.j != null) S.seats[o.j] = id;
      save();
      DK = {};
      if (d.unknown.length) learnNew(d.unknown.map(u => u.n));
      toast(`${old ? 'Updated' : 'Imported'} ${S.lists[id].n} (${d.n} cards).`);
      render();
    } catch (e) {
      toast(e.message, 1);
    }
  }
  // a link pasted into the "Paste list" box is loaded right away
  app.addEventListener(
    'input',
    async e => {
      const t = e.target;
      if (t.id !== 'impt' || !LINK.test(t.value) || !U.imp) return;
      e.stopImmediatePropagation();
      clearTimeout(soon2);
      const url = t.value,
        I = $('#impi');
      if (I) I.innerHTML = '<p><b>Loading the deck …</b></p>';
      try {
        const j = await fetchLink(url);
        if (!U.imp || $('#impt')?.value !== url) return;
        U.imp.t = j.t;
        if (!U.imp.n) U.imp.n = j.name || '';
        $('#impt').value = j.t;
        if ($('#impn')) $('#impn').value = U.imp.n;
        impUpd();
      } catch (x) {
        if (I) I.innerHTML = `<p class="bad">${esc(x.message)}</p>`;
      }
    },
    true
  );
  // ---- backup: own lists, names, settings, learned cards and records in one file
  function backup() {
    const b = {
      app: 'commander-playtester',
      v: 1,
      date: new Date().toISOString(),
      setup: S,
      learn: LV,
      rec: LS.get('rec', {})
    };
    download(`commander-playtester-backup-${now()}.json`, JSON.stringify(b, null, 1), 'application/json');
    toast('Backup saved: your decks, names, settings and learned cards.');
  }
  function restore(b) {
    if (b?.app !== 'commander-playtester' || !b.setup) throw 0;
    const s = b.setup;
    // lists from a backup are new lists for the account; one already here (same server id) is not doubled
    const inAcct = new Set(Object.values(S.lists).map(l => l.sid).filter(Boolean));
    for (const [k, l] of Object.entries(s.lists || {})) {
      if (l?.sid && inAcct.has(l.sid)) continue;
      const x = { ...l };
      for (const f of ['sid', 'rev', 'h', 'err', 'eh']) delete x[f];
      S.lists[S.lists[k] ? newId() : k] = x;
    }
    for (const k of ['names', 'lvl', 'stop', 'start', 'mull', 'tempo', 'theme', 'noPre'])
      if (s[k] != null) S[k] = s[k];
    if (Array.isArray(s.seats))
      S.seats = s.seats.map((k, j) => (k && (S.lists[k] || PRE[k]) ? k : S.seats[j]));
    const have = new Set(LV.map(e => JSON.stringify(e)));
    for (const e of b.learn || [])
      if (!have.has(JSON.stringify(e))) {
        try {
          teach(e);
          LV.push(e);
        } catch {}
      }
    LS.set('learn', LV);
    const r = LS.get('rec', {});
    for (const [k, v] of Object.entries(b.rec || {}))
      r[k] = { w: Math.max(r[k]?.w || 0, v.w || 0), l: Math.max(r[k]?.l || 0, v.l || 0) };
    LS.set('rec', r);
    theme();
    save();
    return 1;
  }

  // ---------- Deck library ----------
  function useSeat(k, j) {
    S.seats[j] = k;
    save();
    toast(`${dname(k)} is now ${j ? 'Opponent ' + j + '’s' : 'your'} deck.`);
    render();
  }
  function del(k) {
    const n = dname(k);
    delete S.lists[k];
    S.seats = S.seats.map((x, j) => (x === k ? (j ? '' : deckGroups()[0]?.[1][0] || 'krenko') : x));
    save();
    toast(`${n} deleted.`);
    render();
  }
  function dup(k) {
    const id = newId(),
      d = deckOf(k);
    S.lists[id] = {
      n: (dname(k) + ' (copy)').slice(0, 60),
      t: DIO.write(d, '', 'txt'),
      c: d.cmd[0] || null,
      at: now()
    };
    save();
    toast('Copy created.');
    render();
  }
  function tile(k) {
    const d = getDeck(k),
      c = d.cmd[0],
      L = U.lib,
      seat = S.seats.indexOf(k),
      own = isOwn(k),
      l = S.lists[k],
      ci = cmdCI(d.cmd);
    return `<article class="dt${seat >= 0 ? ' used' : ''}"><div class="dti">${c ? cardEl({ id: -200, k: c }, { a: 'noop', raw: 0 }) : '<div class="dtn">No commander</div>'}</div><div class="dtb">
      <h3>${esc(dname(k))}</h3><p class="dim s">${ciPips(ci)} ${d.n} cards${d.unknown.length ? `, <span class="bad">${d.unknown.length} unknown</span>` : ''}${l?.fmt ? ` · ${esc(l.fmt)}` : ''}${l?.at ? ` · ${esc(l.at)}` : ''}${l?.sid ? ' · in your account' : ''}</p>${l?.err ? `<p class="s bad">Not saved in your account: ${esc(l.err)}</p>` : ''}
      ${(r => (r && r.w + r.l ? `<p class="s">Your record: ${r.w} win${r.w === 1 ? '' : 's'}, ${r.l} loss${r.l === 1 ? '' : 'es'}</p>` : ''))(LS.get('rec', {})[k])}${seat >= 0 ? `<p class="s gd">${seat ? 'Opponent ' + seat : 'Your deck'}</p>` : ''}
      <div class="row dts" role="group" aria-label="Use for">${[0, 1, 2, 3].map(j => `<button class="b s${S.seats[j] === k ? ' p' : ''}" data-a="pSeat" data-k="${esc(k)}" data-j="${j}">${j ? 'Opp. ' + j : 'Me'}</button>`).join('')}</div>
      <div class="row dtx">${B('pEd', 'Edit', `data-k="${esc(k)}"`)}<details class="pex"><summary class="b s">Export</summary><div class="pexm">${Object.entries(
        DIO.FMT
      )
        .map(([f, x]) => B('pExp', esc(x.n), `data-k="${esc(k)}" data-f="${f}"`))
        .join(
          ''
        )}</div></details>${B('pDup', 'Copy', `data-k="${esc(k)}"`)}${own ? (L?.del === k ? B('pDel', 'Really delete?', `data-k="${esc(k)}"`, 0).replace('class="b', 'class="b r') : B('pDel', 'Delete', `data-k="${esc(k)}"`)) : ''}</div></div></article>`;
  }
  function libDlg() {
    const L = U.lib;
    if (!L) return '';
    const q = norm(L.q || ''),
      G0 = deckGroups()
        .map(([g, K]) => [g, K.filter(k => !q || norm(dname(k) + ' ' + (getDeck(k).cmd[0] || '')).includes(q))])
        .filter(([, K]) => K.length);
    want(G0.flatMap(([, K]) => K.map(k => getDeck(k).cmd[0]).filter(Boolean)));
    return `<div class="dlg lib" role="dialog" aria-modal="true" aria-label="Deck library"><div class="in">
    <div class="row lbh"><h2>Deck library</h2><span class="grow"></span>${B('pImp', 'Import files', '', 1)}${FS ? (dirH ? B('pSync', `Reload folder “${esc(dirH.name)}”`) + B('pDirL', 'Link another folder') : B('pDirL', 'Link deck folder')) : B('pDir', 'Import folder')}${B('pNew', 'New deck')}${B('pLibx', 'Close')}</div>
    <div class="row lbt"><input id="plq" data-c="plq" placeholder="Search by deck or commander" aria-label="Search decks" value="${esc(L.q || '')}" autocomplete="off"><label class="row chk"><input type="checkbox" data-c="pnopre"${S.noPre ? '' : ' checked'}> Show sample decks</label><span class="grow"></span>${ON.avail ? `<input id="plink" placeholder="Archidekt or Moxfield link" aria-label="Deck link" autocomplete="off">${B('pLink', 'Load link')}` : ''}${B('pBak', 'Back up everything')}${B('pRes', 'Restore backup')}</div>
    <p class="dim s lbhelp">Drop deck files anywhere on this page, or a whole folder.${FS ? ' A linked folder works like Cockatrice’s deck folder: keep your decks there and reload it after changes.' : ''} Reads Cockatrice (.cod), text lists from Moxfield, Archidekt, Arena and MTGO, CSV, Forge and XMage (.dck), MTGO (.dek) and JSON from Moxfield, Archidekt and MTGJSON. Importing a file again updates its deck.</p>
    ${G0.map(([g, K]) => `<section class="lbg"><h3>${esc(g)} <span class="dim">${K.length}</span></h3><div class="dtg">${K.map(tile).join('')}</div></section>`).join('') || '<p>No deck matches.</p>'}</div></div>`;
  }

  // ---------- Deck editor ----------
  const TYG = [
    ['Creatures', c => c.cr || /Creature/.test(c.t)],
    ['Planeswalkers', c => c.loy != null],
    ['Battles', c => /Battle/.test(c.t)],
    ['Instants', c => /Instant/.test(c.t)],
    ['Sorceries', c => /Sorcery/.test(c.t)],
    ['Artifacts', c => /Artifact/.test(c.t)],
    ['Enchantments', c => /Enchantment/.test(c.t)],
    ['Lands', c => c.land],
    ['Other', () => true]
  ];
  const grpOf = c => (c.land && !c.cr ? 'Lands' : TYG.find(([, f]) => f(c))[0]);
  const basic = c => /^Basic\b/.test(c.t) || /any number of cards named/i.test(descr(c).join(' '));
  const canCmd = c => c && ((c.leg && c.cr) || c.kw.includes('!'));
  function openEditor(k) {
    const d = k ? getDeck(k) : { cmd: [], cards: [], unknown: [] };
    U.ed = {
      k: k && isOwn(k) ? k : null,
      src: k || null,
      n: k ? (isOwn(k) ? dname(k) : dname(k) + ' (copy)') : 'New deck',
      cmd: [...d.cmd],
      cards: d.cards.map(([n, q]) => [n, q]),
      unk: d.unknown.map(u => u.n),
      q: '',
      ty: '',
      mv: '',
      ci: true,
      pv: d.cmd[0] || null,
      dirty: !k || !isOwn(k),
      conf: 0,
      lib: U.lib
    };
    U.lib = null;
    render();
    setTimeout(() => fine.matches && $('#edq')?.focus(), 30);
  }
  const TXC = new Map(),
    txOf = c => {
      let t = TXC.get(c.n);
      if (t == null) {
        try {
          t = norm(c.t + ' ' + descr(c).join(' ') + (c.back ? ' ' + c.back.t + ' ' + descr(c.back).join(' ') : ''));
        } catch {
          t = norm(c.t);
        }
        TXC.set(c.n, t);
      }
      return t;
    };
  let NN = null;
  const nnames = () => {
    if (!NN || NN.length !== NAMES.length) NN = NAMES.map(norm);
    return NN;
  };
  function results() {
    const E = U.ed,
      q = norm(E.q),
      tx = norm(E.tx || '')
        .split(' ')
        .filter(Boolean),
      ci = cmdCI(E.cmd),
      R = [],
      A = nnames(),
      fit = c => {
        if (E.ty) {
          if (E.ty === 'cmd') {
            if (!canCmd(c)) return false;
          } else if (E.ty === 'Land' ? !c.land : E.ty === 'Creature' ? !c.cr : !c.t.includes(E.ty)) return false;
        }
        if (E.mv !== '' && (E.mv === '7' ? c.cmc < 7 : c.cmc !== +E.mv || c.land)) return false;
        if (tx && !tx.every(w => txOf(c).includes(w))) return false;
        if (E.ci && E.cmd.length && E.ty !== 'cmd' && ![...c.ci].every(x => ci.has(x))) return false;
        return true;
      };
    if (!q && !E.ty && E.mv === '' && !tx.length) return [];
    const pre = [],
      mid = [];
    for (let i = 0; i < NAMES.length && pre.length < 160; i++) {
      const a = A[i];
      if (q && !a.includes(q)) continue;
      const c = find(NAMES[i]);
      if (!c || !fit(c)) continue;
      (a.startsWith(q) ? pre : mid).push(NAMES[i]);
      if (mid.length > 400 && pre.length > 60) break;
    }
    for (const n of [...pre, ...mid]) if (R.length < 120) R.push(n);
    return R;
  }
  const inDeck = n => U.ed.cards.find(x => x[0] === n);
  function resRows() {
    const E = U.ed,
      R = results();
    if (!R.length)
      return `<p class="dim s edhint">${E.q || E.tx || E.ty || E.mv !== '' ? 'No card found.' : 'Type a card name, or pick a type, to search all ' + NAMES.length.toLocaleString('en') + ' cards. Drag a card into the deck, double-click it or use +.'}</p>`;
    return R.map(n => {
      const c = find(n),
        x = inDeck(n),
        cm = E.cmd.includes(n);
      return `<div class="er" draggable="true" data-n="${esc(n)}" data-src="s"><button class="b s" data-a="edAdd" data-n="${esc(n)}" aria-label="Add ${esc(n)}">+</button><button class="enm" data-a="edPv" data-n="${esc(n)}">${esc(n)}</button>${x || cm ? `<b class="eq">${cm ? '★' : x[1]}</b>` : ''}<span class="ep">${c.cost ? pips(c.cost) : ''}</span><span class="dim et">${esc(c.t.replace(/^Legendary /, 'Leg. '))}</span></div>`;
    }).join('');
  }
  function deckRows() {
    const E = U.ed,
      ci = cmdCI(E.cmd),
      G0 = {};
    for (const [n, q] of E.cards) {
      const c = find(n);
      if (!c) continue;
      (G0[grpOf(c)] ??= []).push([n, q, c]);
    }
    const cnt = E.cards.reduce((a, x) => a + x[1], 0) + E.cmd.length;
    const row = ([n, q, c]) => {
      const out = E.cmd.length && ![...c.ci].every(x => ci.has(x)),
        dup = q > 1 && !basic(c);
      return `<div class="er dk${out || dup ? ' warn' : ''}${E.pv === n ? ' on' : ''}" draggable="true" data-n="${esc(n)}" data-src="d"><button class="b s" data-a="edDec" data-n="${esc(n)}" aria-label="One less">−</button><b class="eq">${q}</b><button class="b s" data-a="edAdd" data-n="${esc(n)}" aria-label="One more">+</button><button class="enm" data-a="edPv" data-n="${esc(n)}" title="${out ? 'Outside the commander’s colors' : dup ? 'More than one copy' : ''}">${esc(n)}</button><span class="ep">${c.cost ? pips(c.cost) : ''}</span>${canCmd(c) ? `<button class="b s ecm" data-a="edCmd" data-n="${esc(n)}" title="Make commander" aria-label="Make ${esc(n)} the commander">★</button>` : ''}<button class="b s" data-a="edRm" data-n="${esc(n)}" aria-label="Remove ${esc(n)}">×</button></div>`;
    };
    return `<div class="ecz" data-drop="cmd"><h3>Commander</h3>${E.cmd.map(n => `<div class="er dk cmd${E.pv === n ? ' on' : ''}" draggable="true" data-n="${esc(n)}" data-src="c"><b class="eq">★</b><button class="enm" data-a="edPv" data-n="${esc(n)}">${esc(n)}</button><span class="ep">${find(n)?.cost ? pips(find(n).cost) : ''}</span><button class="b s" data-a="edUncmd" data-n="${esc(n)}" title="Back into the deck">↓</button><button class="b s" data-a="edRm" data-n="${esc(n)}" aria-label="Remove">×</button></div>`).join('') || '<p class="dim s">Drag a legendary creature here, or use ★.</p>'}</div>
    ${TYG.map(([g]) =>
      G0[g]
        ? `<section class="egr"><h3>${g} <span class="dim">${G0[g].reduce((a, x) => a + x[1], 0)}</span></h3>${G0[g]
            .sort((a, b) => a[2].cmc - b[2].cmc || abc(a[0], b[0]))
            .map(row)
            .join('')}</section>`
        : ''
    ).join('')}
    ${E.unk.length ? `<section class="egr"><h3 class="bad">Unknown cards <span class="dim">${E.unk.length}</span></h3><p class="dim s">${E.unk.map(esc).join(', ')}. They are looked up on Scryfall when you save.</p></section>` : ''}
    ${cnt ? '' : '<p class="dim edhint">The deck is empty. Drag cards from the search on the left into this area.</p>'}`;
  }
  function stats() {
    const E = U.ed,
      cnt = E.cards.reduce((a, x) => a + x[1], 0) + E.cmd.length,
      cv = Array(8).fill(0),
      col = { W: 0, U: 0, B: 0, R: 0, G: 0 },
      ty = {};
    let lands = 0,
      mv = 0,
      nl = 0;
    for (const [n, q] of E.cards) {
      const c = find(n);
      if (!c) continue;
      const g = grpOf(c);
      ty[g] = (ty[g] || 0) + q;
      if (c.land && !c.cr) {
        lands += q;
        continue;
      }
      cv[Math.min(7, c.cmc)] += q;
      mv += c.cmc * q;
      nl += q;
      for (const x of c.cost.replace(/[^WUBRG]/g, '')) col[x] += q;
    }
    const mx = Math.max(1, ...cv),
      cs = Object.values(col).reduce((a, b) => a + b, 0) || 1,
      r = pruef({ cmd: E.cmd, cards: E.cards }),
      tot = r.v + r.h.length + r.t.length,
      ci = cmdCI(E.cmd);
    const out = E.cmd.length ? E.cards.filter(([n]) => ![...find(n).ci].every(x => ci.has(x))).length : 0,
      dup = E.cards.filter(([n, q]) => q > 1 && !basic(find(n))).length;
    return `<div class="est"><div class="ecn${cnt === 100 ? ' gd' : ' bad'}"><b>${cnt}</b>/100 cards</div>
    <div class="ecv" aria-label="Mana curve">${cv.map((n, k) => `<div><i style="height:${Math.round((100 * n) / mx)}%"></i><b>${n || ''}</b><span>${k === 7 ? '7+' : k}</span></div>`).join('')}</div>
    <p class="s">Lands ${lands} · average mana value ${nl ? (mv / nl).toFixed(2) : '–'}</p>
    <div class="ecl">${Object.entries(col)
      .filter(([, n]) => n)
      .map(
        ([k, n]) =>
          `<span style="flex:${n}" class="p${k}" title="${n} ${k} symbols">${Math.round((100 * n) / cs)}%</span>`
      )
      .join('')}</div>
    <p class="s">${Object.entries(ty)
      .map(([g, n]) => `${g} ${n}`)
      .join(' · ')}</p>
    ${tot ? `<div class="lv"><i style="width:${(100 * r.v) / tot}%"></i><i class="h" style="width:${(100 * r.h.length) / tot}%"></i></div><p class="s">${r.v} of ${tot} cards run fully automatically.</p>` : ''}
    ${E.cmd.length && cnt < 100 ? `<button class="b s" data-a="edFill">Fill up with ${100 - cnt} basic land${100 - cnt > 1 ? 's' : ''}</button>` : ''}
    ${!E.cmd.length && cnt ? '<p class="s bad">No commander chosen.</p>' : ''}${out ? `<p class="s bad">${out} card${out > 1 ? 's' : ''} outside the commander’s colors.</p>` : ''}${dup ? `<p class="s bad">${dup} card${dup > 1 ? 's' : ''} with more than one copy.</p>` : ''}</div>`;
  }
  // sample opening hand: 7 random cards of the deck, draw more one by one
  function testHand() {
    const E = U.ed,
      L = E.cards.flatMap(([n, q]) => Array(q).fill(n));
    for (let i = L.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [L[i], L[j]] = [L[j], L[i]];
    }
    E.th = { L, n: Math.min(7, L.length) };
    want(L.slice(0, 12));
  }
  function handHtml() {
    const T = U.ed.th,
      H0 = T.L.slice(0, T.n),
      la = H0.filter(n => find(n)?.land).length;
    return `<div class="eth"><div class="row"><b>Test hand</b><span class="dim s">${la} land${la === 1 ? '' : 's'}, ${T.n} cards, ${T.L.length - T.n} left</span><span class="grow"></span>${B('edDraw', 'Draw', '', 0)}${B('edHand', 'New hand')}${B('edHandx', 'Close')}</div><div class="ethg">${H0.map((n, i) => cardEl({ id: -300 - i, k: n }, { a: 'noop' })).join('')}</div></div>`;
  }
  function preview() {
    if (U.ed.th) return handHtml();
    const n = U.ed.pv,
      c = n && find(n);
    if (!c) return '<p class="dim s">Click or hover a card to see it here.</p>';
    const u = imgFor(n);
    return `${u ? `<img class="epi" src="${esc(u)}" alt="${esc(c.n)}">` : cardEl({ id: -201, k: c.n }, { a: 'noop', big: 1 })}<p class="s"><b>${esc(c.n)}</b> <span class="dim">${esc(c.t)}</span></p><div class="ds s">${
      descr(c)
        .map(x => `<span>${esc(x)}</span>`)
        .join('') || '<span class="dim">No automatic effect.</span>'
    }</div>${manual(c) ? '<p class="s bad">Not fully automatic.</p>' : ''}`;
  }
  function edDlg() {
    const E = U.ed;
    if (!E) return '';
    const sel = (id, v, o) =>
      `<select id="${id}" data-c="${id}" aria-label="${id === 'edty' ? 'Type' : 'Mana value'}">${o.map(([a, t]) => `<option value="${a}"${v === a ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    return `<div class="dlg ed" role="dialog" aria-modal="true" aria-label="Deck editor"><div class="edw">
    <header class="edh"><input id="edn" data-c="edn" value="${esc(E.n)}" aria-label="Deck name" maxlength="60"><span class="grow"></span>
      ${B('edSave', E.k ? 'Save' : 'Save to library', '', 1)}${B('edPlay', 'Save and play')}<details class="pex"><summary class="b">Export</summary><div class="pexm">${Object.entries(
        DIO.FMT
      )
        .map(([f, x]) => B('edExp', esc(x.n), `data-f="${f}"`))
        .join('')}</div></details>${B('edTest', 'Test hand')}${B('edImp', 'Open file')}${B('edText', 'Edit as text')}
      ${E.conf ? B('edClose', 'Discard changes?', '').replace('class="b', 'class="b r') : B('edClose', 'Close')}</header>
    <section class="eds" data-drop="search"><input id="edq" data-c="edq" value="${esc(E.q)}" placeholder="Search card name" autocomplete="off" aria-label="Search cards">
      <input id="edtx" data-c="edtx" value="${esc(E.tx || '')}" placeholder="Rules contain, e.g. draw, flying, token" autocomplete="off" aria-label="Search in what the cards do">
      <div class="row edf">${sel('edty', E.ty, [
        ['', 'Any type'],
        ['cmd', 'Possible commanders'],
        ['Creature', 'Creature'],
        ['Instant', 'Instant'],
        ['Sorcery', 'Sorcery'],
        ['Artifact', 'Artifact'],
        ['Enchantment', 'Enchantment'],
        ['Planeswalker', 'Planeswalker'],
        ['Land', 'Land'],
        ['Battle', 'Battle']
      ])}${sel('edmv', E.mv, [['', 'Any mana value'], ...[0, 1, 2, 3, 4, 5, 6].map(n => [String(n), 'Mana value ' + n]), ['7', '7 or more']])}
      <label class="row chk"><input type="checkbox" data-c="edci"${E.ci ? ' checked' : ''}${E.cmd.length ? '' : ' disabled'}> Only the commander’s colors</label></div>
      <div class="edr" id="edr">${resRows()}</div></section>
    <section class="edd" data-drop="deck" id="edd">${deckRows()}</section>
    <aside class="edx"><div id="edpv">${preview()}</div><div id="edst">${stats()}</div></aside></div></div>`;
  }
  const edUp = r => {
    const E = U.ed;
    if (!E) return;
    E.dirty = true;
    E.conf = 0;
    const a = $('#edd'),
      s = a?.scrollTop;
    if (a) {
      a.innerHTML = deckRows();
      a.scrollTop = s;
    }
    const t = $('#edst');
    if (t) t.innerHTML = stats();
    if (r !== false) {
      const x = $('#edr');
      if (x) {
        const y = x.scrollTop;
        x.innerHTML = resRows();
        x.scrollTop = y;
      }
    }
    const c = $('[data-c=edci]');
    if (c) c.disabled = !E.cmd.length;
  };
  const edPv = n => {
    if (n !== U.ed.pv) U.ed.th = null;
    U.ed.pv = n;
    const e = $('#edpv');
    if (e) e.innerHTML = preview();
    for (const r of document.querySelectorAll('.edd .er')) r.classList.toggle('on', r.dataset.n === n);
  };
  // fill the deck to 100 with basic lands, split by the colored mana symbols within the commander's colors
  function fill() {
    const E = U.ed,
      cnt = E.cards.reduce((a, x) => a + x[1], 0) + E.cmd.length,
      k = 100 - cnt;
    if (k <= 0 || !E.cmd.length) return;
    const ci = [...cmdCI(E.cmd)].filter(x => 'WUBRG'.includes(x)),
      pip = {};
    for (const x of ci) pip[x] = 0;
    for (const [n, q] of E.cards) {
      const c = find(n);
      if (c && !c.land) for (const x of c.cost.replace(/[^WUBRG]/g, '')) if (x in pip) pip[x] += q;
    }
    const BN = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
    if (!ci.length) {
      add('Wastes', k);
      return toast(`Added ${k} Wastes.`);
    }
    const tot = ci.reduce((a, x) => a + (pip[x] || 1), 0),
      sh = ci.map(x => [x, (k * (pip[x] || 1)) / tot]),
      n = sh.map(([x, v]) => [x, Math.floor(v), v % 1]);
    let left = k - n.reduce((a, x) => a + x[1], 0);
    for (const x of [...n].sort((a, b) => b[2] - a[2])) {
      if (left <= 0) break;
      x[1]++;
      left--;
    }
    for (const [x, q] of n) if (q) add(BN[x], q);
    toast(
      'Added ' +
        n
          .filter(x => x[1])
          .map(([x, q]) => `${q} ${BN[x]}`)
          .join(', ') +
        '.'
    );
  }
  function add(n, q = 1) {
    const E = U.ed,
      c = find(n);
    if (!c) return;
    n = c.n;
    const x = inDeck(n);
    if (x) x[1] += q;
    else E.cards.push([n, q]);
    E.pv = n;
    edUp();
    edPv(n);
  }
  function dec(n) {
    const E = U.ed,
      x = inDeck(n);
    if (!x) return;
    if (--x[1] < 1) E.cards.splice(E.cards.indexOf(x), 1);
    edUp();
  }
  function rm(n) {
    const E = U.ed;
    E.cards = E.cards.filter(x => x[0] !== n);
    E.cmd = E.cmd.filter(x => x !== n);
    edUp();
  }
  function mkCmd(n) {
    const E = U.ed,
      c = find(n);
    if (!c) return;
    n = c.n;
    if (!canCmd(c)) return toast(`${n} can’t be a commander.`, 1);
    const x = inDeck(n);
    if (x) {
      if (--x[1] < 1) E.cards.splice(E.cards.indexOf(x), 1);
    }
    // two commanders only with Partner, Friends forever, Background and the like; otherwise the old one goes back into the deck
    const pt = c2 =>
      /partner|friends forever|choose a background|doctor’s companion/i.test(descr(c2).join(' ') + ' ' + c2.t) ||
      /Background/.test(c2.t);
    if (E.cmd.length && !(E.cmd.length === 1 && pt(c) && pt(find(E.cmd[0])))) {
      for (const o of E.cmd) {
        const y = inDeck(o);
        y ? y[1]++ : E.cards.unshift([o, 1]);
      }
      E.cmd = [];
    }
    E.cmd.push(n);
    E.pv = n;
    edUp();
  }
  function uncmd(n) {
    const E = U.ed;
    E.cmd = E.cmd.filter(x => x !== n);
    const y = inDeck(n);
    y ? y[1]++ : E.cards.unshift([n, 1]);
    edUp();
  }
  const edDeck = () => ({ cmd: U.ed.cmd, cards: U.ed.cards });
  function edSave(play) {
    if (!U.ed.cards.length && !U.ed.cmd.length) return toast('Add some cards first.', 1);
    const E = U.ed,
      n = (E.n || '').trim() || E.cmd[0] || 'My deck',
      t = DIO.write(edDeck(), n, 'txt') + (E.unk.length ? E.unk.map(u => '1 ' + u).join('\n') + '\n' : '');
    const id = E.k || newId();
    S.lists[id] = { ...(S.lists[id] || {}), n: n.slice(0, 60), t, c: E.cmd[0] || null, at: now() };
    E.k = id;
    E.n = n;
    E.dirty = false;
    E.conf = 0;
    if (play) S.seats[0] = id;
    save();
    DK = {};
    if (E.unk.length) learnNew(E.unk);
    toast(play ? `${n} saved and chosen as your deck.` : `${n} saved.`);
    if (play) {
      U.ed = null;
    }
    render();
  }
  function edClose() {
    const E = U.ed;
    if (E.dirty && !E.conf) {
      E.conf = 1;
      return render();
    }
    U.ed = null;
    if (E.lib) U.lib = E.lib;
    render();
  }
  // drag and drop in the editor (mouse; on touch the + and × buttons do the same)
  let edDrag = null;
  function edWire() {
    const r = $('.ed');
    if (!r || r._w) return;
    r._w = 1;
    r.addEventListener('dragstart', e => {
      const x = e.target.closest?.('.er[draggable]');
      if (!x) return;
      edDrag = { n: x.dataset.n, src: x.dataset.src };
      e.dataTransfer.setData('text/plain', x.dataset.n);
      e.dataTransfer.effectAllowed = 'copyMove';
      x.classList.add('drg');
    });
    r.addEventListener('dragend', e => {
      edDrag = null;
      for (const z of document.querySelectorAll('.ed .dz-on,.ed .drg')) z.classList.remove('dz-on', 'drg');
    });
    r.addEventListener('dragover', e => {
      const z = e.target.closest?.('[data-drop]');
      if (!z || !edDrag) return;
      e.preventDefault();
      for (const o of document.querySelectorAll('.ed .dz-on')) if (o !== z) o.classList.remove('dz-on');
      z.classList.add('dz-on');
    });
    r.addEventListener('dragleave', e => {
      const z = e.target.closest?.('[data-drop]');
      if (z && !z.contains(e.relatedTarget)) z.classList.remove('dz-on');
    });
    r.addEventListener('drop', e => {
      const z = e.target.closest?.('[data-drop]');
      if (!z || !edDrag) return;
      e.preventDefault();
      e.stopPropagation();
      z.classList.remove('dz-on');
      const { n, src } = edDrag;
      edDrag = null;
      if (z.dataset.drop === 'cmd') {
        if (!U.ed.cmd.includes(n)) mkCmd(n);
      } else if (z.dataset.drop === 'deck') {
        if (src === 's') add(n);
        else if (src === 'c') uncmd(n);
      } else if (z.dataset.drop === 'search') {
        if (src === 'd') dec(n);
        else if (src === 'c') rm(n);
      }
    });
    r.addEventListener('dblclick', e => {
      const x = e.target.closest?.('.er');
      if (!x) return;
      if (x.dataset.src === 's') add(x.dataset.n);
      else if (x.dataset.src === 'd') add(x.dataset.n);
    });
    r.addEventListener('mouseover', e => {
      const x = e.target.closest?.('.er');
      if (x && !U.ed?.th && x.dataset.n !== U.ed?.pv && matchMedia('(hover:hover)').matches) {
        clearTimeout(r._t);
        r._t = setTimeout(() => U.ed && edPv(x.dataset.n), 90);
      }
    });
  }

  // ---------- Simulated games: all seats are played by the computer, your deck included ----------
  async function simRun() {
    const M = U.sim;
    if (M.run) return;
    const ds = S.seats
      .map((k, j) =>
        k && getDeck(k).n >= 40
          ? { k, j, name: j ? nam(j, k) || 'Opponent ' + j : 'You', ai: true, deck: getDeck(k) }
          : null
      )
      .filter(Boolean);
    if (ds.length < 2 || ds[0].j !== 0)
      return toast('Choose your deck and at least one opponent, each with 40 cards or more.', 1);
    const g0 = G,
      h0 = HU;
    M.run = true;
    M.res = {
      seats: ds.map(d => ({ j: d.j, name: d.name, deck: dname(d.k), w: 0 })),
      n: 0,
      len: [],
      cast: {},
      stop: 0,
      wr: []
    };
    M.stopNow = false;
    render();
    try {
      for (let i = 0; i < M.n && !M.stopNow; i++) {
        newGame(
          ds.map(d => ({ name: d.name, ai: true, deck: d.deck })),
          { lvl: 0, stop: 'smart', start: 'rnd', mull: S.mull }
        );
        let q,
          t = performance.now();
        while (!G.over && G.round < 40) {
          q = advance(250);
          if (q !== 'limit' && q !== 'over') break;
          if (performance.now() - t > 40) {
            await new Promise(z => setTimeout(z));
            t = performance.now();
            if (M.stopNow || !U.sim) break;
          }
        }
        const R = M.res;
        R.n++;
        if (G.over && G.over.w != null) {
          R.seats[G.over.w].w++;
          R.len.push(G.round);
          if (G.over.w === 0) R.wr.push(G.round);
        } else R.stop++;
        for (const l of G.log)
          if (l.p === 0) {
            const m = /^You cast (.+)\.$/.exec(l.s) || / casts (.+)\.$/.exec(l.s);
            if (m) {
              const n = m[1].replace(/ \(X=\d+\)$/, '');
              R.cast[n] = (R.cast[n] || 0) + 1;
            }
          }
        if (U.sim === M) {
          const e = $('#simr');
          if (e) e.innerHTML = simRes();
        }
      }
    } catch (e) {
      console.error(e);
      toast('A simulated game failed: ' + e.message, 1);
    } finally {
      G = g0;
      HU = h0;
      M.run = false;
      if (U.sim === M) render();
    }
  }
  function simRes() {
    const M = U.sim,
      R = M.res;
    if (!R)
      return '<p class="dim">Each game runs in a few tenths of a second. The opponents play simply (like “Relaxed”), so the numbers show how fast and how often a deck gets there, not how it does against perfect play.</p>';
    const avg = L => (L.length ? (L.reduce((a, b) => a + b, 0) / L.length).toFixed(1) : '–'),
      top = Object.entries(R.cast)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    return `<p><b>${R.n}</b> of ${M.n} games played${M.run ? ' …' : ''}${R.stop ? `, ${R.stop} without a winner after 40 rounds` : ''}. A game lasts ${avg(R.len)} rounds on average.</p>
    <div class="simb">${R.seats.map((x, i) => `<div class="${i ? '' : 'me'}"><span>${esc(x.name)} <span class="dim">${esc(x.deck)}</span></span><i style="width:${R.n ? (100 * x.w) / R.n : 0}%"></i><b>${x.w} win${x.w === 1 ? '' : 's'}${R.n ? ` (${Math.round((100 * x.w) / R.n)} %)` : ''}</b></div>`).join('')}</div>
    ${R.wr.length ? `<p>Your deck wins in round ${avg(R.wr)} on average (fastest ${Math.min(...R.wr)}).</p>` : ''}
    ${top.length ? `<h3>Your most cast cards</h3><p class="s">${top.map(([n, c]) => `${esc(n)} <span class="dim">${c}×</span>`).join(' · ')}</p>` : ''}`;
  }
  function simDlg() {
    const M = U.sim;
    return `<div class="dlg sim" role="dialog" aria-modal="true" aria-label="Simulate games"><div class="in"><div class="row"><h2 class="grow">Simulate games</h2>${B('pSimx', 'Close')}</div>
    <p>The computer plays all seats with the decks you chose, yours included, and counts who wins.</p>
    <ul class="simd">${S.seats.map((k, j) => (k ? `<li><span class="dim">${j ? 'Opponent ' + j : 'Your deck'}</span> ${esc(dname(k))}</li>` : '')).join('')}</ul>${M.run ? '' : `<p class="dim s">Choose other decks on the ${'<button class="lk" data-a="mSolo">Play solo</button>'} page.</p>`}
    <div class="row"><label class="row">Games <select id="simn" data-c="simn" style="width:auto">${[10, 20, 50, 100].map(n => `<option${M.n === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${M.run ? B('pSimStop', 'Stop') : B('pSimGo', 'Start', '', 1)}</div>
    <div id="simr">${simRes()}</div></div></div>`;
  }
  // ---------- Setup page additions ----------
  const bar = () =>
    `<div class="pbar"><button class="b p" data-a="pLib">Deck library</button>${B('pImp', 'Import deck files')}${B('pNew', 'New deck')}<span class="dim s">or drop deck files anywhere on this page</span></div>`;
  const seatBtns = j =>
    `<div class="row sbt">${B('pImp', j ? 'Import file' : 'Import deck file', `data-j="${j}"`, !j)}${B('imp', 'Paste list', `data-j="${j}"`)}${S.seats[j] ? B('pEd', 'Deck editor', `data-j="${j}"`) : ''}</div>`;
  const dlg = () => (U.lib ? libDlg() : U.ed ? edDlg() : U.sim ? simDlg() : '');
  // file drop anywhere on the setup page; onto a seat it also chooses the deck for that seat
  let dd = 0;
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', e => {
    if (!hasFiles(e)) return;
    dd++;
    if (U.view === 'setup') document.body.classList.add('fdrop');
  });
  addEventListener('dragleave', e => {
    if (!hasFiles(e)) return;
    if (--dd <= 0) {
      dd = 0;
      document.body.classList.remove('fdrop');
    }
  });
  addEventListener('dragover', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (U.view !== 'setup') {
      e.dataTransfer.dropEffect = 'none';
      return;
    }
    for (const s of document.querySelectorAll('.seat')) s.classList.toggle('dz-on', s.contains(e.target));
  });
  addEventListener('drop', async e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dd = 0;
    document.body.classList.remove('fdrop');
    for (const s of document.querySelectorAll('.seat.dz-on')) s.classList.remove('dz-on');
    if (U.view !== 'setup') return;
    const S0 = [...document.querySelectorAll('.seat')],
      j = S0.findIndex(s => s.contains(e.target)),
      F = [];
    // folders: read every file inside (Chromium, Firefox, Safari support webkitGetAsEntry)
    const walk = async (en, p = '') => {
      if (!en) return;
      if (en.isFile)
        await new Promise(r =>
          en.file(f => {
            try {
              Object.defineProperty(f, 'webkitRelativePath', { value: p + f.name });
            } catch {}
            F.push(f);
            r();
          }, r)
        );
      else if (en.isDirectory) {
        const rd = en.createReader();
        let L;
        do {
          L = await new Promise(r => rd.readEntries(r, () => r([])));
          for (const x of L) await walk(x, p + en.name + '/');
        } while (L.length);
      }
    };
    const it = [...(e.dataTransfer.items || [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
    if (it.length && it.some(x => x.isDirectory)) {
      for (const x of it) await walk(x);
    } else F.push(...e.dataTransfer.files);
    importFiles(F, { j: j >= 0 ? j : null, edit: false });
  });
  app.addEventListener('input', e => {
    const t = e.target,
      c = t.dataset.c;
    if (!c) return;
    if (c === 'plq') {
      U.lib.q = t.value;
      clearTimeout(t._t);
      t._t = setTimeout(() => {
        const p = t.selectionStart;
        render();
        const x = $('#plq');
        if (x) {
          x.focus();
          x.setSelectionRange(p, p);
        }
      }, 180);
    } else if (c === 'edq') {
      U.ed.q = t.value;
      clearTimeout(PLUS._q);
      PLUS._q = setTimeout(() => {
        const x = $('#edr');
        if (x) {
          x.innerHTML = resRows();
          x.scrollTop = 0;
        }
      }, 120);
    } else if (c === 'edtx') {
      U.ed.tx = t.value;
      clearTimeout(PLUS._q);
      PLUS._q = setTimeout(() => {
        const x = $('#edr');
        if (x) {
          x.innerHTML = resRows();
          x.scrollTop = 0;
        }
      }, 250);
    } else if (c === 'edn') {
      U.ed.n = t.value;
      U.ed.dirty = true;
    }
  });
  app.addEventListener('change', e => {
    const t = e.target,
      c = t.dataset.c;
    if (!c) return;
    if (c === 'simn') {
      U.sim.n = +t.value;
      return;
    }
    if (c === 'pnopre') {
      S.noPre = !t.checked;
      save();
      render();
    } else if (c === 'edty' || c === 'edmv') {
      U.ed[c === 'edty' ? 'ty' : 'mv'] = t.value;
      const x = $('#edr');
      if (x) x.innerHTML = resRows();
    } else if (c === 'edci') {
      U.ed.ci = t.checked;
      const x = $('#edr');
      if (x) x.innerHTML = resRows();
    }
  });
  app.addEventListener('keydown', e => {
    if (U.ed && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      return edSave(0);
    }
    if (['edq', 'edtx'].includes(e.target.id) && e.key === 'Enter') {
      e.preventDefault();
      const f = document.querySelector('#edr .er');
      if (f) add(f.dataset.n);
    }
  });
  Object.assign(H, {
    pLib() {
      U.lib = { q: '' };
      U.ed = null;
      render();
      if (fine.matches) $('#plq')?.focus();
    },
    pLibx() {
      U.lib = null;
      render();
    },
    pImp(d) {
      picker({ j: d.j != null ? +d.j : null });
    },
    pDir() {
      picker({ dir: 1 });
    },
    pNew() {
      openEditor(null);
    },
    pEd(d) {
      openEditor(d.k ?? S.seats[+d.j]);
    },
    pSeat(d) {
      useSeat(d.k, +d.j);
    },
    pExp(d) {
      exportDeck(d.k, d.f);
    },
    pDup(d) {
      dup(d.k);
    },
    pDel(d) {
      if (U.lib?.del === d.k) {
        U.lib.del = null;
        return del(d.k);
      }
      U.lib.del = d.k;
      render();
    },
    pSim() {
      U.sim = { n: U.sim?.n || 20 };
      render();
    },
    pSimx() {
      if (U.sim) U.sim.stopNow = true;
      U.sim = null;
      render();
    },
    pSimGo() {
      simRun();
    },
    pSimStop() {
      U.sim.stopNow = true;
    },
    pSync() {
      syncDir(false);
    },
    pDirL() {
      syncDir(true);
    },
    pLink() {
      const v = $('#plink')?.value || '';
      if (!LINK.test(v)) return toast('Paste the address of an Archidekt or Moxfield deck.', 1);
      importLink(v);
    },
    pHelp() {
      U.more = 0;
      render();
      help();
    },
    pFull() {
      fullTog();
    },
    pConc() {
      if (!U.cc) {
        U.cc = 1;
        render();
        return;
      }
      U.cc = 0;
      U.more = 0;
      act('concede');
    },
    pBak() {
      backup();
    },
    pRes() {
      picker({});
    },
    edAdd(d) {
      add(d.n);
    },
    edFill() {
      fill();
    },
    edDec(d) {
      dec(d.n);
    },
    edRm(d) {
      rm(d.n);
    },
    edCmd(d) {
      mkCmd(d.n);
    },
    edUncmd(d) {
      uncmd(d.n);
    },
    edPv(d) {
      edPv(d.n);
    },
    edTest() {
      if (!U.ed.cards.length) return toast('The deck is empty.', 1);
      testHand();
      edPv(U.ed.pv);
    },
    edHand() {
      testHand();
      edPv(U.ed.pv);
    },
    edDraw() {
      const T = U.ed.th;
      if (T && T.n < T.L.length) {
        T.n++;
        want([T.L[T.n - 1]]);
        edPv(U.ed.pv);
      }
    },
    edHandx() {
      U.ed.th = null;
      edPv(U.ed.pv);
    },
    edSave() {
      edSave(0);
    },
    edPlay() {
      edSave(1);
    },
    edClose,
    edExp(d) {
      const E = U.ed,
        n = (E.n || '').trim() || E.cmd[0] || 'deck';
      download(DIO.fileName(n, d.f), DIO.write(edDeck(), n, d.f), DIO.FMT[d.f].m);
      toast(`Saved as ${DIO.fileName(n, d.f)}.`);
    },
    edImp() {
      let e = $('#pfile1');
      if (!e) {
        e = document.createElement('input');
        e.type = 'file';
        e.id = 'pfile1';
        e.hidden = true;
        e.accept = ACC;
        document.body.append(e);
        e.addEventListener('change', async () => {
          const f = e.files[0];
          e.value = '';
          if (!f || !U.ed) return;
          const r = DIO.read(await f.text(), f.name),
            d = parseDeck(r.t);
          Object.assign(U.ed, {
            cmd: d.cmd,
            cards: d.cards.map(x => [...x]),
            unk: d.unknown.map(u => u.n),
            n: r.name || U.ed.n,
            dirty: true,
            pv: d.cmd[0] || null
          });
          render();
          toast(`${f.name}: ${d.n} cards read (${r.fmt}).`);
        });
      }
      e.click();
    },
    edText() {
      const E = U.ed,
        j = Math.max(0, S.seats.indexOf(E.k));
      U.imp = { j, id: E.k, n: E.n, t: DIO.write(edDeck(), E.n, 'txt'), c: E.cmd[0] };
      U.ed = null;
      render();
    }
  });
  // ---------- Drag and drop at the table ----------
  // Pointer events, so it works with mouse, pen and touch. Every drop calls the same handler as the matching click.
  let D = null,
    dragEnd = 0,
    swallow = false;
  const TH = 7;
  // drop an attacker on a planeswalker or battle: it attacks that permanent (same as clicking the permanent, then the creature)
  const atkOn = id => ({
    sel: '.c[data-id]',
    t: 'Attack',
    ok: el => atkW(ME()).some(w => w.id === +el.dataset.id),
    drop: el => {
      if (U.mode?.k !== 'atk') H.atk();
      if (U.mode?.k !== 'atk') return toast('Beginning of combat first. Drag the creature again afterwards.');
      U.def = 'w' + el.dataset.id;
      U.mode.atk[id] = U.def;
      render();
    }
  });
  const zoneOf = el =>
    el.closest('.hand')
      ? 'hand'
      : el.closest('.cz')
        ? 'cz'
        : el.closest('.fld')
          ? 'bf'
          : el.closest('.foe')
            ? 'foe'
            : el.closest('.bls')
              ? 'bls'
              : '';
  function rules(id) {
    const w = where(id);
    if (!w || w.p.i !== HU) return null;
    const i = w.c,
      c = card(i),
      P = G.prompts[0],
      M = U.mode,
      me = ME(),
      R = [];
    const fromHand = w.z === 'hand' || w.z === 'cmd' || (w.z !== 'bf' && xpL(me).some(x => x.id === id));
    const mv = (sel, z, t) => R.push({ sel, t, drop: () => H.mv({ id, z }) });
    if (P?.t === 'block') {
      if (w.z === 'bf' && c.cr && !i.tap)
        R.push({
          sel: '.bls .c[data-a=blk], .foe .c.atk',
          t: 'Block',
          ok: el => {
            const a = byId(+el.dataset.id);
            return a && canBlock(i, a);
          },
          drop: el => {
            U.blk = id;
            H.blk({ id: +el.dataset.id });
          }
        });
      return R;
    }
    // from the graveyard, exile or library window: the window fades while the card is dragged onto the table
    const zd = U.dlg;
    if (
      zd &&
      !zd.fx &&
      !zd.sv &&
      !zd.top &&
      zd.p === HU &&
      ['gy', 'ex', 'lib'].includes(zd.z) &&
      w.z === zd.z &&
      !P &&
      !M
    ) {
      R.push(
        { sel: '.fld', t: 'Onto the battlefield', drop: () => H.put({ id }) },
        { sel: '.hand', t: 'To hand', drop: () => H.mv({ id, z: 'hand' }) }
      );
      if (w.z !== 'gy') mv('.pile.zgy', 'gy', 'To graveyard');
      if (w.z !== 'ex') mv('.pile.zex', 'ex', 'Exile');
      if (w.z !== 'lib') mv('.pile.zlib', 'top', 'On top of library');
      return R;
    }
    if (P || (M && M.k !== 'atk') || U.dlg) return null;
    if (M?.k === 'atk') {
      if (w.z !== 'bf' || !canAtk(i)) return null;
      R.push(
        atkOn(id),
        {
          sel: '.foe:not(.dead), .tabs [data-pl]',
          t: 'Attack',
          ok: el => G.players[+el.dataset.pl] && !G.players[+el.dataset.pl].dead,
          drop: el => {
            const p = +el.dataset.pl;
            M.atk[id] = p;
            U.def = p;
            render();
          }
        },
        {
          sel: '.fld',
          t: 'Doesn’t attack',
          drop: () => {
            delete M.atk[id];
            render();
          }
        }
      );
      return R;
    }
    if (fromHand) {
      R.push({
        sel: '.fld',
        t: c.land ? 'Play land' : 'Cast',
        drop: () => {
          if (!quick(id)) {
            U.sel = id;
            render();
            toast(
              c.land
                ? G.mine
                  ? 'You can’t play another land this turn.'
                  : 'Lands can only be played in your turn.'
                : 'Can’t be cast right now. The card’s actions are open.',
              1
            );
          }
        }
      });
      if (w.z === 'hand') {
        mv('.pile.zgy', 'gy', 'Discard');
        mv('.pile.zex', 'ex', 'Exile');
        mv('.pile.zlib', 'top', 'On top of library');
      }
    } else if (w.z === 'bf') {
      if (c.cr && canAtk(i) && G.mine && !G.stack.length && (G.atkd !== G.turns || G.xc > 0))
        R.push(atkOn(id), {
          sel: '.foe:not(.dead), .tabs [data-pl]',
          t: 'Attack',
          drop: el => {
            const p = +el.dataset.pl;
            if (U.mode?.k !== 'atk') H.atk();
            if (U.mode?.k !== 'atk') return toast('Beginning of combat first. Drag the creature again afterwards.');
            U.mode.atk[id] = p;
            U.def = p;
            render();
            toast('Drag more creatures or press “Attack”.');
          }
        });
      mv('.pile.zgy', 'gy', 'To graveyard');
      mv('.pile.zex', 'ex', 'Exile');
      mv('.pile.zlib', 'top', 'On top of library');
      mv('.hand', 'hand', 'To hand');
    }
    return R.length ? R : null;
  }
  function mark(on) {
    for (const e of document.querySelectorAll('.dz,.dz-on')) e.classList.remove('dz', 'dz-on');
    if (!on || !D?.R) return;
    for (const r of D.R) for (const e of document.querySelectorAll(r.sel)) if (!r.ok || r.ok(e)) e.classList.add('dz');
  }
  function hit(x, y, d = D) {
    const e = document.elementFromPoint(x, y);
    if (!e) return null;
    for (const r of d.R) {
      const t = e.closest(r.sel);
      if (t && t.classList.contains('dz')) return { r, t };
    }
    return null;
  }
  app.addEventListener('pointerdown', e => {
    if (U.view !== 'game' || e.button !== 0 || !G || netWatch()) return;
    const el = e.target.closest('.c[data-id]');
    if (!el || el.closest('#pop,.det') || +el.dataset.id < 0) return;
    const inD = !!el.closest('.dlg');
    if (inD && (e.pointerType !== 'mouse' || !el.closest('.dlg .g'))) return;
    const z = inD ? 'dlg' : zoneOf(el);
    if (!z || (z === 'foe' && !el.closest('.fld'))) return;
    if (e.pointerType !== 'mouse' && z !== 'hand' && z !== 'cz') return;
    D = { id: +el.dataset.id, el, x0: e.clientX, y0: e.clientY, pt: e.pointerType, on: false };
  });
  addEventListener(
    'pointermove',
    e => {
      if (!D) return;
      const dx = e.clientX - D.x0,
        dy = e.clientY - D.y0;
      if (!D.on) {
        if (Math.hypot(dx, dy) < TH) return;
        if (D.pt !== 'mouse' && Math.abs(dx) > Math.abs(dy)) {
          D = null;
          return;
        }
        D.R = rules(D.id);
        if (!D.R) {
          D = null;
          return;
        }
        D.on = true;
        lpx();
        const r = D.el.getBoundingClientRect(),
          g = D.el.cloneNode(true);
        g.className += ' ghost';
        g.removeAttribute('data-a');
        g.style.cssText = `width:${r.width}px;height:${r.height}px;--w:${r.width}px`;
        D.g = g;
        D.ox = D.x0 - r.left;
        D.oy = D.y0 - r.top;
        document.body.append(g);
        D.el.classList.add('drg');
        document.body.classList.add('dragging');
        if (D.el.closest('.dlg')) document.body.classList.add('dpeek');
        mark(true);
        const lab = document.createElement('div');
        lab.className = 'dlab';
        D.lab = lab;
        document.body.append(lab);
      }
      e.preventDefault();
      if (!document.querySelector('.dz')) mark(true);
      D.g.style.transform = `translate(${e.clientX - D.ox}px,${e.clientY - D.oy}px) rotate(${Math.max(-8, Math.min(8, dx / 40))}deg)`;
      const h = hit(e.clientX, e.clientY);
      for (const o of document.querySelectorAll('.dz-on')) if (o !== h?.t) o.classList.remove('dz-on');
      if (h) h.t.classList.add('dz-on');
      D.lab.textContent = h ? h.r.t : '';
      D.lab.style.cssText = `left:${e.clientX + 14}px;top:${e.clientY + 16}px;opacity:${h ? 1 : 0}`;
    },
    { passive: false }
  );
  function stop(e, ok) {
    if (!D) return;
    const d = D;
    D = null;
    if (!d.on) return;
    dragEnd = performance.now();
    swallow = true;
    d.g.remove();
    d.lab.remove();
    const h = ok && hit(e.clientX, e.clientY, d);
    document.body.classList.remove('dragging', 'dpeek');
    for (const x of document.querySelectorAll('.drg')) x.classList.remove('drg');
    mark(false);
    if (h) {
      try {
        h.r.drop(h.t);
      } catch (x) {
        console.error(x);
      }
    }
  }
  addEventListener('pointerup', e => stop(e, true));
  addEventListener('pointercancel', e => stop(e, false));
  addEventListener(
    'keydown',
    e => {
      if (e.key === 'Escape' && D?.on) {
        e.stopImmediatePropagation();
        stop(e, false);
      }
    },
    true
  );
  app.addEventListener(
    'pointerdown',
    () => {
      swallow = false;
    },
    true
  );
  app.addEventListener(
    'click',
    e => {
      if (swallow && performance.now() - dragEnd < 400) {
        swallow = false;
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true
  );
  app.addEventListener('dragstart', e => {
    if (U.view === 'game' && e.target.closest?.('.c')) e.preventDefault();
  });
  app.addEventListener('contextmenu', e => {
    if (U.view !== 'game' || !G || netWatch() || !matchMedia('(hover:hover)').matches) return;
    const el = e.target.closest('.c[data-a=sel]');
    if (!el || el.closest('.dlg') || +el.dataset.id < 0) return;
    e.preventDefault();
    if (U.mode || G.prompts.length) return;
    U.sel = +el.dataset.id;
    U.pl = null;
    U.more = 0;
    U.mo = 1;
    render();
  });
  // ---------- Cards glide to their new place (each render rebuilds the table, so positions are compared by card id) ----------
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const boxOf = e => e.closest('.slot') || e;
  function spots() {
    const M = new Map();
    for (const e of document.querySelectorAll('.game .c[data-id]')) {
      const id = +e.dataset.id;
      if (id < 0 || e.closest('.dlg,#pop,.det,.tside,.tov,#hov') || M.has(id)) continue;
      M.set(id, boxOf(e).getBoundingClientRect());
    }
    return M;
  }
  const render0 = render;
  const LV = {};
  let turnSeen = null;
  function lifeFx() {
    if (U.view !== 'game' || !G) return;
    for (const p of G.players) {
      const o = LV[p.i];
      LV[p.i] = p.life;
      if (o == null || o === p.life || p.i === HU) continue;
      const d = p.life - o;
      for (const el of document.querySelectorAll(`.foe[data-pl="${p.i}"] .hd,.tabs [data-pl="${p.i}"]`)) {
        const f = document.createElement('i');
        f.className = 'lfx ' + (d < 0 ? 'bad' : 'gd');
        f.textContent = (d > 0 ? '+' : '−') + Math.abs(d);
        el.append(f);
        setTimeout(() => f.remove(), 1600);
      }
    }
    const t = G.active === HU && G.mine && !G.over && !G.prompts.length ? G.turns : null;
    if (t != null && turnSeen !== t && turnSeen !== null && !calm.matches) {
      const b = document.createElement('div');
      b.className = 'tbn';
      b.textContent = 'Your turn';
      document.body.append(b);
      setTimeout(() => b.remove(), 1300);
    }
    if (t != null) turnSeen = t;
    else if (turnSeen === null) turnSeen = -1;
  }
  render = function () {
    if (U.view === 'game' && G && !S.tip1 && !G.net && G.prompts[0]?.t !== 'mull' && !G.over) {
      S.tip1 = 1;
      save();
      setTimeout(() => {
        if (U.view === 'game' && G && !G.over)
          toast(fine.matches ? 'Tip: drag cards from your hand onto the battlefield, onto the graveyard, or a creature onto an opponent to attack. Press ? for all shortcuts, or try the tutorial in the main menu.' : 'Tip: tap a card to see what you can do with it, hold it to see it large. The tutorial in the main menu shows the rest.');
      }, 600);
    }
    const on = U.view === 'game' && !calm.matches && !D?.on && !!$('.game');
    const A = on ? spots() : null;
    render0();
    try {
      lifeFx();
    } catch (e) {
      console.error(e);
    }
    if (!A || !A.size) return;
    let n = 0;
    for (const e of document.querySelectorAll('.game .c[data-id]')) {
      const id = +e.dataset.id;
      if (id < 0 || e.closest('.dlg,#pop,.det,.tside,.tov,#hov')) continue;
      const a = A.get(id),
        b = boxOf(e),
        r = b.getBoundingClientRect();
      if (!a) {
        if (e.closest('.hand,.fld') && n++ < 12)
          b.animate(
            [
              { opacity: 0, transform: 'scale(.85)' },
              { opacity: 1, transform: 'none' }
            ],
            { duration: 220, easing: 'ease-out' }
          );
        continue;
      }
      const dx = a.left - r.left,
        dy = a.top - r.top;
      if (Math.abs(dx) + Math.abs(dy) > 6 && n++ < 40)
        b.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], {
          duration: 260,
          easing: 'cubic-bezier(.2,.7,.3,1)'
        });
    }
  };
  // ---------- Keyboard shortcuts ----------
  const KEYS = [
    ['Space or Enter', 'Main button (continue, resolve, end turn …)'],
    ['1 – 9', 'Select a card in your hand'],
    ['Shift + 1 – 9', 'Play that card right away'],
    ['A', 'Attack, or in attack mode: all creatures'],
    ['U or Ctrl+Z', 'Undo'],
    ['L', 'Log'],
    ['G / X / B', 'Graveyard / exile / library'],
    ['M', 'Menu'],
    ['F', 'Full screen'],
    ['Esc', 'Close, cancel'],
    ['?', 'This help']
  ];
  const MOUSE = [
    ['Drag a hand card onto your battlefield', 'Play it'],
    ['Drag a card onto the graveyard, exile or library', 'Move it there'],
    ['Drag a creature onto an opponent', 'Attack that opponent'],
    ['Drag your creature onto an attacker', 'Block it'],
    [
      'Drag a card out of the graveyard, exile or library window',
      'Put it onto the battlefield, into your hand or another pile'
    ],
    ['Double click', 'Play a card or tap a permanent'],
    ['Right click', 'All actions of a card'],
    ['Hover or long press', 'Large view']
  ];
  const RULES = [
    ['Life', 'Everyone starts with 40 life.'],
    ['Deck', '100 cards including the commander, one copy of each card except basic lands, only cards in the commander’s colors.'],
    ['Commander', 'Starts in the command zone and can be cast from there. Each further cast from there costs 2 more (commander tax).'],
    ['Commander damage', '21 combat damage from the same commander makes a player lose.'],
    ['Mulligan', 'The first mulligan is free; after that, put one card on the bottom for each further one.']
  ];
  function help() {
    let e = $('#khelp');
    if (e) {
      e.remove();
      return;
    }
    e = document.createElement('div');
    e.id = 'khelp';
    e.className = 'full';
    e.setAttribute('role', 'dialog');
    e.setAttribute('aria-label', 'Shortcuts');
    e.innerHTML = `<div class="khb"><h2>Shortcuts</h2><dl>${KEYS.map(([k, t]) => `<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(t)}</dd>`).join('')}</dl><h2>Mouse and touch</h2><dl>${MOUSE.map(([k, t]) => `<dt>${esc(k)}</dt><dd>${esc(t)}</dd>`).join('')}</dl><h2>Commander in short</h2><dl>${RULES.map(([k, t]) => `<dt>${esc(k)}</dt><dd>${esc(t)}</dd>`).join('')}</dl><button class="b p" data-k="x">Close</button></div>`;
    e.onclick = x => {
      if (x.target === e || x.target.dataset.k) e.remove();
    };
    document.body.append(e);
    e.querySelector('button').focus();
  }
  const fullTog = () => {
    try {
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    } catch {}
  };
  const press = a => {
    const b = $(`.game [data-a="${a}"]:not([disabled])`);
    if (b) {
      b.click();
      return true;
    }
    return false;
  };
  document.addEventListener('keydown', e => {
    const t = e.target;
    // Esc closes the open window even while its search box or a choice has the focus
    if (e.key === 'Escape' && U.view === 'setup' && !$('#khelp') && t.matches?.('input,select')) {
      const close = U.ed ? edClose : U.lib ? H.pLibx : U.sim ? H.pSimx : null;
      if (close) {
        e.preventDefault();
        t.blur();
        return close();
      }
    }
    if (t.matches?.('input,textarea,select') || e.altKey || e.metaKey) return;
    if (e.key === '?') {
      e.preventDefault();
      return help();
    }
    if ($('#khelp')) {
      if (e.key === 'Escape') $('#khelp').remove();
      return;
    }
    if (U.view === 'setup') {
      if (e.key === 'Escape' && U.ed) {
        e.preventDefault();
        return edClose();
      }
      if (e.key === 'Escape' && U.lib) {
        e.preventDefault();
        return H.pLibx();
      }
      if (e.key === 'Escape' && U.sim) {
        e.preventDefault();
        return H.pSimx();
      }
      return;
    }
    if (U.view !== 'game' || !G || (netWatch() && !['l', 'L', '?'].includes(e.key))) return;
    const k = e.key.toLowerCase();
    if ((k === 'z' && e.ctrlKey) || (k === 'u' && !e.ctrlKey)) {
      if (undo.length && !G.net) {
        e.preventDefault();
        H.undo();
      }
      return;
    }
    if (e.ctrlKey) return;
    if (/^Digit[1-9]$/.test(e.code) && !U.dlg) {
      const i = sortH(ME().hand)[+e.code.slice(5) - 1];
      if (!i) return;
      e.preventDefault();
      if (e.shiftKey && quick(i.id)) return;
      H.sel({ id: i.id });
      return;
    }
    if (k === 'a') {
      if (U.mode?.k === 'atk') H.atkall();
      else press('atk');
      return;
    }
    if (k === 'l') {
      if (U.dlg?.z === 'log') H.dclose();
      else H.showlog();
      return;
    }
    if (k === 'm') {
      H.more();
      return;
    }
    if (k === 'f') {
      fullTog();
      return;
    }
    if (k === 'g' || k === 'x' || k === 'b') {
      if (U.dlg && !U.dlg.z) return;
      U.dlg?.z === { g: 'gy', x: 'ex', b: 'lib' }[k]
        ? H.dclose()
        : !U.mode && !G.prompts.length && H.zone({ p: HU, z: { g: 'gy', x: 'ex', b: 'lib' }[k] });
    }
  });
  // hand order, only for the display: lands first, then by mana value, or grouped by card type
  const HSORT = [
      ['', 'As drawn'],
      ['mv', 'Lands, then mana value'],
      ['ty', 'By card type']
    ],
    TYO = c => (c.land ? 0 : c.cr ? 1 : /Instant/.test(c.t) ? 3 : /Sorcery/.test(c.t) ? 4 : 2);
  const sortH = L =>
    !S.hsort
      ? L
      : [...L].sort((a, b) => {
          const x = card(a),
            y = card(b);
          return (S.hsort === 'ty' ? TYO(x) - TYO(y) : !x.land - !y.land) || x.cmc - y.cmc || abc(x.n, y.n);
        });
  return { bar, seatBtns, dlg, toast, edWire, importFiles, HSORT, sortH };
})();
