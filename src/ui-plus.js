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
    return idUrl(SFI, k) || '';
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
    const inAcct = new Set(
      Object.values(S.lists)
        .map(l => l.sid)
        .filter(Boolean)
    );
    for (const [k, l] of Object.entries(s.lists || {})) {
      if (l?.sid && inAcct.has(l.sid)) continue;
      const x = { ...l };
      for (const f of ['sid', 'rev', 'h', 'err', 'eh']) delete x[f];
      S.lists[S.lists[k] ? newId() : k] = x;
    }
    for (const k of ['names', 'lvl', 'stop', 'start', 'mull', 'tempo', 'theme', 'noPre']) if (s[k] != null) S[k] = s[k];
    if (Array.isArray(s.seats)) S.seats = s.seats.map((k, j) => (k && (S.lists[k] || PRE[k]) ? k : S.seats[j]));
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
  // Corrections by the player for a card the automatic sorting gets wrong, for all decks in this browser:
  // ty = type group, ro = role, br = bracket mark (x extra turn, m mass land denial, n neither).
  // They only sort and count in the editor; the rules of the game never use them.
  const fixOf = c => S.fix?.[c.n] || {};
  const typeOf = c => (c.land && !c.cr ? 'Lands' : TYG.find(([, f]) => f(c))[0]);
  const grpOf = c => fixOf(c).ty || typeOf(c);
  const isLand = c => grpOf(c) === 'Lands';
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
      dirty: false,
      conf: 0,
      lib: U.lib,
      combo: !!S.lists[k]?.combo,
      tab: 'b',
      sm: { n: 20 }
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
  // Game Changers: the official list of Wizards of the Coast, as of 14 December 2026 (59 cards).
  // magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026
  const GCH = new Set(
    'Ad Nauseam|Ancient Tomb|Aura Shards|Bolas’s Citadel|Braids, Cabal Minion|Chrome Mox|Crop Rotation|Cyclonic Rift|Demonic Consultation|Demonic Tutor|Displacer Kitten|Drannith Magistrate|Enlightened Tutor|Entomb|Farewell|Field of the Dead|Fierce Guardianship|Force of Will|Gaea’s Cradle|Gamble|Gemstone Caverns|Gifts Ungiven|Glacial Chasm|Grand Arbiter Augustin IV|Grim Monolith|Griselbrand|Humility|Imperial Seal|Intuition|Jeska’s Will|Lion’s Eye Diamond|Mana Drain|Mana Vault|Mishra’s Workshop|Mox Amber|Mox Diamond|Mox Opal|Mystical Tutor|Narset, Parter of Veils|Natural Order|Necropotence|Notion Thief|Opposition Agent|Orcish Bowmasters|Rhystic Study|Seedborn Muse|Serra’s Sanctum|Smothering Tithe|Survival of the Fittest|Sylvan Primordial|Tainted Pact|Teferi’s Protection|Tergrid, God of Fright|Thassa’s Oracle|The One Ring|The Tabernacle at Pendrell Vale|Underworld Breach|Vampiric Tutor|Worldly Tutor'
      .split('|')
      .map(norm)
  );
  // what a card can do, read from its rules in the card data; a card can have several of these
  const does = (c, ...o) => c.fx.some(f => f.tr !== 'N' && o.includes(f.op));
  const USES = {
    gc: ['Game changers', c => GCH.has(norm(c.n))],
    // a search that only finds lands is ramp, not a tutor
    tu: [
      'Tutors',
      c =>
        c.fx.some(f =>
          f.op === 'U' ? f.tr !== 'N' && !/^(Basic|Land$)/.test(f.a[2] || '') : f.op === '?' && TUT.test(f.a.join(' '))
        )
    ],
    ma: ['Mana and ramp', c => !c.land && (!!c.mana || does(c, 'M', 'R'))],
    dr: ['Card draw', c => does(c, 'D')],
    re: ['Removal', c => does(c, 'K', 'S')],
    wi: ['Board wipes', c => does(c, 'W', 'X')],
    co: ['Counterspells', c => does(c, 'C')],
    to: ['Tokens', c => does(c, 'O')],
    xt: ['Extra turns', c => markOf(c) === 'x'],
    ml: ['Mass land denial', c => markOf(c) === 'm']
  };
  // a role chosen by the player replaces the automatic one in the search, too
  const USEROLE = { tu: 'Tutors', ma: 'Mana', dr: 'Card draw', re: 'Removal', wi: 'Board wipes', to: 'Tokens' };
  function hasUse(c, k) {
    const ro = fixOf(c).ro,
      u = USEROLE[k];
    if (ro && u && ro !== autoRole(c)) {
      if (u === ro) return true;
      if (u === autoRole(c)) return false;
    }
    return USES[k][1](c);
  }
  // ---------- Commander brackets, same source and date as the list of game changers ----------
  const FAST = new Set(
    'Ancient Tomb|Chrome Mox|Gaea’s Cradle|Gemstone Caverns|Grim Monolith|Lion’s Eye Diamond|Mana Vault|Mishra’s Workshop|Mox Amber|Mox Diamond|Mox Opal|Serra’s Sanctum'
      .split('|')
      .map(norm)
  );
  // Mass land denial: destroys, exiles or returns all lands (read from the card data), or keeps lands tapped or changes
  // their mana (these by name, the card data does not show it).
  const MLD = new Set(
    'Apocalypse|Back to Basics|Blood Moon|Boom // Bust|Cataclysm|Catastrophe|Contamination|Death Cloud|Destructive Force|Dimensional Breach|Epicenter|Global Ruin|Hall of Gemstone|Harbinger of the Seas|Hokori, Dust Drinker|Impending Disaster|Infernal Darkness|Keldon Firebombers|Limited Resources|Magus of the Moon|Mana Vortex|Naked Singularity|Planar Overlay|Quicksilver Fountain|Razia’s Purification|Reality Twist|Rising Waters|Ritual of Subdual|Soulscour|Stasis|Static Orb|Sundering Titan|Tectonic Break|Thoughts of Ruin|Upheaval|Urza’s Sylex|Wave of Vitriol|Wildfire|Burning of Xinye|Winter Moon|Winter Orb|Worldfire|Worldpurge|Worldslayer'
      .split('|')
      .map(norm)
  );
  const XT = /(?<!that player |that player‚ )\b(take|takes) (an|two|three|that many|X) extra turns?/i;
  const landWipe = c =>
    c.fx.some(
      f =>
        f.op === 'W' &&
        f.tr[0] !== 'L' &&
        'dxh'.includes(f.a[1]) &&
        (f.a[0] === 'l' || /Land(?!\w)/.test((f.a[3] || '').replace(/nonLand/g, '')))
    );
  const autoMark = c =>
    c.fx.some(f => f.op === 'Z' || (f.op === '?' && XT.test(f.a.join(' '))))
      ? 'x'
      : MLD.has(norm(c.n)) || landWipe(c)
        ? 'm'
        : 'n';
  const markOf = c => fixOf(c).br || autoMark(c);
  const MARKS = { x: 'Extra turn', m: 'Mass land denial', n: 'None' };
  // no, name, game changers, of these fast mana, more than one extra turn and combos, mass land denial, turns
  const BRK = [
    [1, 'Exhibition', 0, 0, false, false, 9],
    [2, 'Battlecruiser', 0, 0, false, false, 8],
    [3, 'Clash', 3, 0, false, false, 7],
    [4, 'High-Power', 6, 3, true, false, 5],
    [5, 'Unlimited', Infinity, Infinity, true, true, 0]
  ];
  function bracket() {
    const E = U.ed,
      L = [...E.cmd, ...E.cards.map(x => x[0])].map(find).filter(Boolean),
      gc = L.filter(c => GCH.has(norm(c.n))),
      fast = gc.filter(c => FAST.has(norm(c.n))),
      xt = L.filter(c => markOf(c) === 'x'),
      ml = L.filter(c => markOf(c) === 'm');
    const rows = BRK.map(([no, name, g, f, more, land, t]) => ({
      no,
      name,
      t,
      L: [
        [gc.length <= g, g === Infinity ? 'Any game changers' : g ? `Up to ${g} game changers` : 'No game changers'],
        [
          fast.length <= f,
          f === Infinity ? 'Any fast mana' : f ? `Up to ${f} of them fast mana` : 'None of the fast mana'
        ],
        [more || xt.length < 2, more ? 'Any extra turns' : 'One extra turn at most'],
        [more || !E.combo, more ? 'Two-card combos' : 'No two-card combos'],
        [land || !ml.length, land ? 'Mass land denial' : 'No mass land denial']
      ]
    }));
    for (const b of rows) b.ok = b.L.every(x => x[0]);
    const lo = rows.find(b => b.ok);
    return {
      gc,
      fast,
      xt,
      ml,
      rows,
      no: lo.no === 1 ? '1–2' : String(lo.no),
      name: lo.no === 1 ? 'Exhibition or Battlecruiser' : lo.name
    };
  }
  function bracketHtml() {
    const b = bracket(),
      any = U.ed.cards.length + U.ed.cmd.length;
    return `<div class="est ebr"><section class="ebs"><h3>Lowest bracket that fits</h3><p><b class="ebn">${any ? b.no : '–'}</b> ${any ? b.name : ''}</p>
    <label class="row chk"><input type="checkbox" data-c="edcombo"${U.ed.combo ? ' checked' : ''}> Has a two-card combo</label><p class="s dim">Combos and speed are yours to judge.</p></section>${b.rows
      .map(
        x =>
          `<section class="ebc${any && x.ok ? ' ok' : ''}${any && (b.no === '1–2' ? x.no < 3 : b.no === String(x.no)) ? ' on' : ''}"><h3>${x.no} · ${x.name}</h3><ul>${x.L.map(([ok, t]) => `<li class="${ok ? '' : 'bad'}">${ok ? '✓' : '✗'} ${t}</li>`).join('')}<li class="dim">${x.t ? `Lasts about ${x.t} turns` : 'No set speed'}</li></ul></section>`
      )
      .join('')}</div>`;
  }
  // a search for anything but lands, in the original text of a part the game does not play by itself
  const TUT =
    /search your library for (?!(an?|two|three|up to \w+|any number of)? ?(basic|snow|tapped)? ?((Plains|Island|Swamp|Mountain|Forest),? ?(or )?)*(land|card with a basic|Plains|Island|Swamp|Mountain|Forest))/i;
  let NN = null;
  const nnames = () => {
    if (!NN || NN.length !== NAMES.length) NN = NAMES.map(norm);
    return NN;
  };
  const MAXR = 120;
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
        if (E.use && !hasUse(c, E.use)) return false;
        if (tx && !tx.every(w => txOf(c).includes(w))) return false;
        if (E.ci && E.cmd.length && E.ty !== 'cmd' && ![...c.ci].every(x => ci.has(x))) return false;
        return true;
      };
    if (!q && !E.ty && !E.use && E.mv === '' && !tx.length) return [];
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
    for (const n of [...pre, ...mid]) if (R.length < MAXR) R.push(n);
    return R;
  }
  const inDeck = n => U.ed.cards.find(x => x[0] === n);
  function resRows() {
    const E = U.ed,
      R = results();
    if (!R.length)
      return `<p class="dim s edhint">${E.q || E.tx || E.ty || E.use || E.mv !== '' ? 'No card found.' : 'Type a card name, or pick a type, to search all ' + NAMES.length.toLocaleString('en') + ' cards. Drag a card into the deck, double-click it or use +.'}</p>`;
    return (
      R.map(n => {
        const c = find(n),
          x = inDeck(n),
          cm = E.cmd.includes(n);
        return `<div class="er" draggable="true" data-n="${esc(n)}" data-src="s"><button class="b s" data-a="edAdd" data-n="${esc(n)}" aria-label="Add ${esc(n)}">+</button><button class="enm" data-a="edPv" data-n="${esc(n)}">${esc(n)}</button>${x || cm ? `<b class="eq">${cm ? '★' : x[1]}</b>` : ''}<span class="ep">${c.cost ? pips(c.cost) : ''}</span><span class="dim et">${esc(c.t.replace(/^Legendary /, 'Leg. '))}</span></div>`;
      }).join('') +
      (R.length < MAXR
        ? ''
        : `<p class="dim s edhint">Only the first ${MAXR} cards are shown. Narrow the search down.</p>`)
    );
  }
  // ---------- Card stacks: the whole deck as overlapping cards, sized so that all of it is visible without scrolling ----------
  // Only on a screen with room for it; smaller ones keep the list below.
  const wideQ = matchMedia('(min-width:1360px) and (min-height:640px)'),
    wide = () => wideQ.matches;
  wideQ.addEventListener('change', () => U.ed && render());
  addEventListener('resize', () => U.ed && wide() && stackFit());
  const ROLES = ['Lands', 'Mana', 'Tutors', 'Card draw', 'Removal', 'Board wipes', 'Tokens', 'Other'];
  // what a card is there for; a card with several uses counts for the first one that fits
  const roleOf = c => fixOf(c).ro || autoRole(c);
  function autoRole(c) {
    if (isLand(c)) return 'Lands';
    const h = (...o) => does(c, ...o);
    return h('W', 'X')
      ? 'Board wipes'
      : h('K', 'C', 'S')
        ? 'Removal'
        : c.mana || h('M', 'R')
          ? 'Mana'
          : USES.tu[1](c)
            ? 'Tutors'
            : h('D')
              ? 'Card draw'
              : h('O')
                ? 'Tokens'
                : 'Other';
  }
  const GROUPS = { mv: 'Mana', ty: 'Type', ro: 'Role', br: 'Bracket' };
  const BRG = ['Fast mana', 'Game changers', 'Extra turns', 'Land denial', 'All others'];
  const brgOf = c => BRG[FAST.has(norm(c.n)) ? 0 : GCH.has(norm(c.n)) ? 1 : { x: 2, m: 3, n: 4 }[markOf(c)]];
  function deckGroupsBy(k) {
    const m = new Map(),
      put = (g, x) => (m.get(g) || m.set(g, []).get(g)).push(x);
    if (k === 'mv') for (const g of ['0–1', '2', '3', '4', '5', '6+', 'Lands']) m.set(g, []);
    else
      for (const g of k === 'ty' ? TYG.map(x => x[0]) : k === 'br' ? BRG : ROLES.slice(1).concat('Lands')) m.set(g, []);
    for (const [n, q] of U.ed.cards) {
      const c = find(n);
      if (!c) continue;
      const g =
        k === 'ty'
          ? grpOf(c)
          : k === 'ro'
            ? roleOf(c)
            : k === 'br'
              ? brgOf(c)
              : isLand(c)
                ? 'Lands'
                : c.cmc < 2
                  ? '0–1'
                  : c.cmc > 5
                    ? '6+'
                    : String(c.cmc);
      put(g, [n, q, c]);
    }
    for (const L of m.values()) L.sort((a, b) => a[2].cmc - b[2].cmc || !a[2].cr - !b[2].cr || abc(a[0], b[0]));
    return [...m].filter(([, L]) => L.length);
  }
  // one card with its own name line: some printings show another name on the picture
  function skCard(n, q, src, bad = '') {
    const c = find(n),
      u = imgFor(n);
    return `<div class="skc${bad ? ' warn' : ''}" tabindex="0" role="button" draggable="true" data-a="edPv" data-n="${esc(n)}" data-src="${src}"${bad ? ` title="${bad}"` : ''} aria-label="${esc(n)}${q > 1 ? ', ' + q + ' copies' : ''}"><span class="skn"><b>${esc(n)}</b>${q > 1 ? `<i>×${q}</i>` : ''}<span class="ep">${c.cost ? pips(c.cost) : ''}</span></span>${u ? `<span class="ski" style="background-image:url(&quot;${esc(u)}&quot;)"></span>` : `<span class="skt">${esc(c.t)}</span>`}</div>`;
  }
  const cardBad = (n, q, c, ci) =>
    U.ed.cmd.length && ![...c.ci].every(x => ci.has(x))
      ? 'Outside the commander’s colors'
      : q > 1 && !basic(c)
        ? 'More than one copy'
        : '';
  function stackHtml() {
    const E = U.ed,
      ci = cmdCI(E.cmd),
      G0 = deckGroupsBy(S.edg || 'mv');
    return `<div class="skcol" data-drop="cmd"><h3>Commander</h3>${E.cmd.map(n => skCard(n, 1, 'c')).join('') || '<p class="dim s">Drag a legendary creature here.</p>'}</div>${G0.map(
      ([g, L]) =>
        `<div class="skcol skg" data-n0="${L.length}"><h3>${g} <span class="dim">· ${L.reduce((a, x) => a + x[1], 0)}</span></h3><div class="sks">${L.map(([n, q, c]) => skCard(n, q, 'd', cardBad(n, q, c, ci))).join('')}</div></div>`
    ).join(
      ''
    )}${E.cards.length ? '' : '<p class="dim edhint">The deck is empty. Drag cards from the search on the left into this area.</p>'}`;
  }
  // the largest card size at which every group fits; long groups continue in a second pile next to the first
  function stackFit() {
    const a = $('#edd');
    if (!a?.classList.contains('stk')) return;
    const cs = getComputedStyle(a),
      W = a.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
      H0 = a.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 30,
      N = [...a.querySelectorAll('.skg')].map(e => +e.dataset.n0),
      two = U.ed.cmd.length > 1,
      bar = () => Math.round(Math.min(30, Math.max(22, w * 0.115)));
    let w = 260,
      gap = 12,
      strip = 24,
      per = 1;
    const cols = () => 1 + N.reduce((x, n) => x + Math.ceil(n / per), 0),
      ok = () => {
        const h = w / 0.7177;
        strip = bar() + 2;
        per = Math.floor((H0 - h) / strip) + 1;
        return per > 0 && (two ? 2 : 1) * h + 8 <= H0 && cols() * (w + gap) - gap <= W;
      };
    while (!ok() && w > 70) w -= 2;
    per = Math.max(1, per);
    const most = Math.max(1, ...N.map(n => Math.ceil(n / Math.ceil(n / per))));
    // use the height that is left, but keep all piles alike
    strip = Math.min(w * 0.3, Math.max(strip, most > 1 ? (H0 - w / 0.7177) / (most - 1) : strip));
    a.style.setProperty('--nh', bar() + 'px');
    a.style.setProperty('--w', w + 'px');
    // spread the groups over the width, but keep them together when there are only a few
    a.style.columnGap =
      Math.max(gap, Math.min(56, gap + (W - cols() * (w + gap) + gap) / Math.max(1, N.length))) + 'px';
    a.style.setProperty('--st', Math.floor(strip) + 'px');
    for (const g of a.querySelectorAll('.skg')) {
      const L = [...g.querySelectorAll('.skc')],
        k = Math.ceil(L.length / per),
        m = Math.ceil(L.length / k);
      g.querySelector('.sks').replaceChildren(
        ...Array.from({ length: k }, (_, i) => {
          const d = document.createElement('div');
          d.className = 'skp';
          d.append(...L.slice(i * m, i * m + m));
          return d;
        })
      );
    }
    a.classList.toggle('over', cols() * (w + gap) - gap > W + 1);
  }
  // large card next to the pointer; a click keeps it open with buttons for the number of copies
  let pinEl = null;
  function peek(n, el, pin) {
    const e = $('#edpv');
    if (!e) return;
    U.ed.pin = pin ? n : null;
    if (!n || !el) return void (e.className = 'edfl');
    U.ed.pv = n;
    pinEl = el;
    const x = inDeck(n),
      cm = U.ed.cmd.includes(n),
      A = `data-n="${esc(n)}"`,
      c = find(n);
    e.innerHTML =
      preview() +
      (pin
        ? `<div class="row edpb">${cm ? `<b>Commander</b>${B('edUncmd', 'Back into the deck', A)}${B('edRm', 'Remove', A)}` : `${x ? B('edDec', '−', A + ' aria-label="One less"') : ''}<b>${x ? x[1] : 0} in deck</b>${B('edAdd', '+', A + ' aria-label="One more"')}${canCmd(c) ? B('edCmd', '★ Commander', A) : ''}`}</div>${fixHtml(n)}`
        : '');
    e.className = 'edfl on' + (pin ? ' pin' : '');
    const r = el.getBoundingClientRect(),
      w = e.offsetWidth,
      h = e.offsetHeight,
      L = r.right + 10 + w <= innerWidth ? r.right + 10 : Math.max(8, r.left - w - 10);
    e.style.left = L + 'px';
    e.style.top = Math.max(8, Math.min(r.top - 20, innerHeight - h - 8)) + 'px';
  }
  // the player's corrections for one card
  function fixHtml(n) {
    const c = n && find(n);
    if (!c) return '';
    const f = fixOf(c),
      sel = (k, t, au, o) =>
        `<label><span>${t}</span><select data-c="edfix" data-k="${k}" data-n="${esc(c.n)}"${f[k] ? ' class="set"' : ''}><option value="">Automatic (${au})</option>${o.map(([v, x]) => `<option value="${v}"${f[k] === v ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`,
      same = L => L.map(x => [x, x]);
    return `<div class="efx">${sel('ty', 'Type', typeOf(c), same(TYG.map(x => x[0])))}${sel('ro', 'Role', autoRole(c), same(ROLES))}${GCH.has(norm(c.n)) ? '<p class="s">Official game changer.</p>' : sel('br', 'Bracket', MARKS[autoMark(c)], Object.entries(MARKS))}</div>`;
  }
  function setFix(n, k, v) {
    const f = { ...S.fix?.[n], [k]: v };
    if (!v) delete f[k];
    S.fix = { ...S.fix, [n]: f };
    if (!Object.keys(f).length) delete S.fix[n];
    save();
    const d = U.ed.dirty;
    edUp();
    U.ed.dirty = d; // the deck itself did not change
    if (!wide()) edPv(n);
  }
  function deckRows() {
    if (wide()) return U.ed.tab === 't' ? '' : stackHtml();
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
    if (wide() && S.edg === 'br') return bracketHtml();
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
      if (isLand(c)) {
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
    const ro = Object.fromEntries(ROLES.map(x => [x, 0]));
    for (const [n, q] of E.cards) if (find(n)) ro[roleOf(find(n))] += q;
    const rm = Math.max(1, ...Object.values(ro)),
      odds = handOdds(lands, cnt - E.cmd.length),
      { gc, no } = bracket(),
      note = (x, t) => (x ? `<p class="s bad">${t}</p>` : '');
    return `<div class="est"><section><div class="ecn${cnt === 100 ? ' gd' : ' bad'}"><b>${cnt}</b>/100 cards</div>
    <p class="s">Average mana value ${nl ? (mv / nl).toFixed(2) : '–'}</p>${E.cmd.length && cnt < 100 ? `<button class="b s" data-a="edFill">Fill up with ${100 - cnt} basic land${100 - cnt > 1 ? 's' : ''}</button>` : ''}</section>
    <section><h3>Mana curve</h3><div class="ecv" aria-label="Mana curve">${cv.map((n, k) => `<div><b>${n || ''}</b><i style="height:${((3.2 * n) / mx).toFixed(2)}rem"></i><span>${k === 7 ? '7+' : k}</span></div>`).join('')}</div></section>
    <section><h3>What the deck has</h3><div class="ero">${ROLES.map(r => `<span>${r}</span><i style="--p:${Math.round((100 * ro[r]) / rm)}%"></i><b>${ro[r]}</b>`).join('')}</div></section>
    <section class="egrow"><h3>Mana symbols</h3><div class="ecl">${Object.entries(col)
      .filter(([, n]) => n)
      .map(
        ([k, n]) =>
          `<span style="flex:${n}" class="p${k}" title="${n} ${k} symbols">${Math.round((100 * n) / cs)}%</span>`
      )
      .join('')}</div><p class="s dim">${Object.entries(ty)
      .map(([g, n]) => `${g} ${n}`)
      .join(' · ')}</p></section>
    <section><h3>Check</h3>${note(!E.cmd.length && cnt, 'No commander chosen.')}${note(out, `${out} card${out > 1 ? 's' : ''} outside the commander’s colors.`)}${note(dup, `${dup} card${dup > 1 ? 's' : ''} with more than one copy.`)}${note(E.unk.length, `<span title="${esc(E.unk.join(', '))}">${E.unk.length} unknown card${E.unk.length > 1 ? 's' : ''}, looked up when you save.</span>`)}${E.cmd.length && !out && !dup ? '<p class="s">✓ Colors and copies are fine.</p>' : ''}
    <p class="s"${gc.length ? ` title="${esc(gc.map(c => c.n).join(', '))}"` : ''}>${cnt ? `Bracket ${no}, ` : ''}${gc.length || (cnt ? 'no' : 'No')} game changer${gc.length === 1 ? '' : 's'}.</p>
    ${tot ? `<p class="s">${r.v} of ${tot} cards run fully automatically.</p><div class="lv"><i style="width:${(100 * r.v) / tot}%"></i><i class="h" style="width:${(100 * r.h.length) / tot}%"></i></div>` : ''}</section>
    ${odds == null ? '' : `<section><h3>Opening hand</h3><p class="s"><b class="eod">${odds} %</b> have 2 to 4 lands</p>${wide() ? B('edTest', 'Draw a test hand') : ''}</section>`}</div>`;
  }
  // chance that 7 cards out of n hold 2 to 4 of the k lands
  function handOdds(k, n) {
    if (n < 40) return null;
    const C = (a, b) => {
      let r = 1;
      for (let i = 0; i < b; i++) r = (r * (a - i)) / (i + 1);
      return r;
    };
    return Math.round((100 * [2, 3, 4].reduce((a, x) => a + C(k, x) * C(n - k, 7 - x), 0)) / C(n, 7));
  }
  function handUp() {
    const e = $('#edth'),
      l = $('#tdl');
    if (e) e.innerHTML = handHtml();
    if (l) l.innerHTML = testDeckRows();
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
  }
  function handHtml() {
    const T = U.ed.th,
      H0 = T ? T.L.slice(0, T.n) : [],
      la = H0.map(find).filter(c => c && (fixOf(c).ty ? isLand(c) : c.land)).length;
    return `<div class="eth"><div class="row"><h2>Opening hand</h2><span class="dim s">${T ? `${la} land${la === 1 ? '' : 's'}, ${T.n} cards, ${T.L.length - T.n} left` : 'Add cards to the deck first.'}</span><span class="grow"></span>${T ? B('edDraw', 'Draw next card') : ''}${B('edHand', 'New hand', '', 1)}</div><div class="ethg" style="--n:${Math.max(7, H0.length)}">${H0.map(n => skCard(n, 1, 'h')).join('')}</div></div>`;
  }
  // ---------- Test side of the editor: opening hands and a series of games with the deck as it is right now ----------
  function testDeckRows() {
    const T = U.ed.th,
      on = new Set(T ? T.L.slice(0, T.n) : []),
      row = (n, q) =>
        `<div class="tdr${on.has(n) ? ' on' : ''}" data-n="${esc(n)}"><b>${q}</b><span>${esc(n)}</span><span class="ep">${find(n)?.cost ? pips(find(n).cost) : ''}</span></div>`;
    return (
      `<h3>Commander</h3>${U.ed.cmd.map(n => row(n, 1)).join('')}` +
      deckGroupsBy('ty')
        .map(
          ([g, L]) =>
            `<h3>${g} <span class="dim">${L.reduce((a, x) => a + x[1], 0)}</span></h3>${L.map(([n, q]) => row(n, q)).join('')}`
        )
        .join('')
    );
  }
  // the list uses the largest line height at which it needs no scrolling
  function testFit() {
    const e = $('#tdl');
    if (!e || !wide()) return;
    for (let h = 26; h >= 15; h--) {
      e.style.setProperty('--rh', h + 'px');
      if (e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1) return;
    }
  }
  function testHtml() {
    const E = U.ed,
      M = E.sm,
      opt = (j, v, t) => `<option value="${esc(v)}"${(S.seats[j] || '') === v ? ' selected' : ''}>${esc(t)}</option>`;
    return `${wide() ? `<section class="tdl" id="tdl">${testDeckRows()}</section>` : ''}<div class="tst"><section id="edth">${handHtml()}</section>
    <section class="row edvs"><h3>Against</h3>${[1, 2, 3]
      .map(
        j =>
          `<select id="seat${j}" data-c="seat" data-j="${j}" aria-label="Opponent ${j}"${M.run ? ' disabled' : ''}>${opt(j, '', 'Empty seat')}${deckGroups()
            .map(([g, L]) => `<optgroup label="${esc(g)}">${L.map(x => opt(j, x, dname(x))).join('')}</optgroup>`)
            .join('')}</select>`
      )
      .join('')}</section>
    <section class="tse"><div class="row"><h2>Series</h2><span class="dim s">The computer plays all seats, your deck included.</span><span class="grow"></span><label class="row">Games <select id="edsn" data-c="edsn">${[10, 20, 50, 100].map(n => `<option${M.n === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${M.run ? B('edSimStop', 'Stop') : B('edSim', M.res ? 'Run again' : 'Run', '', 1)}</div><div id="simr" class="${M.res ? 'two' : ''}">${simRes(M)}</div></section></div>`;
  }
  function preview() {
    const n = U.ed.pv,
      c = n && find(n);
    if (!c) return '<p class="dim s">Click or hover a card to see it here.</p>';
    const u = imgFor(n);
    return `${u ? `<img class="epi" src="${esc(u)}" alt="${esc(c.n)}">` : cardEl({ id: -201, k: c.n }, { a: 'noop', big: 1 })}<p class="s"><b>${esc(c.n)}</b> <span class="dim">${esc(c.t)}</span></p><div class="ds s">${
      descr(c)
        .map(x => `<span>${esc(x)}</span>`)
        .join('') || '<span class="dim">No automatic effect.</span>'
    }</div>${manual(c) ? `<p class="s bad">${cap(manL(c))}.</p>` : ''}`;
  }
  function edDlg() {
    const E = U.ed;
    if (!E) return '';
    const sel = (id, v, o) =>
      `<select id="${id}" data-c="${id}" aria-label="${{ edty: 'Type', edmv: 'Mana value', eduse: 'What the card does' }[id]}">${o.map(([a, t]) => `<option value="${a}"${v === a ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    const seg = (a, k, v, o) =>
      `<div class="seg" role="group">${o.map(([x, t]) => `<button class="b${x === v ? ' on' : ''}" data-a="${a}" data-k="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</div>`;
    const test = E.tab === 't';
    return `<div class="dlg ed" role="dialog" aria-modal="true" aria-label="Deck editor"><div class="edw${wide() ? ' wide' : ''}${test ? ' tt' : ''}">
    <header class="edh"><input id="edn" data-c="edn" value="${esc(E.n)}" aria-label="Deck name" maxlength="60"><span class="grow"></span>
      ${wide() && !test ? seg('edGrp', 'k', S.edg || 'mv', Object.entries(GROUPS)) : ''}${seg('edTab', 'k', E.tab, [
        ['b', 'Build'],
        ['t', 'Test']
      ])}<details class="pex"><summary class="b">Import, export</summary><div class="pexm">${B('edImp', 'Open file')}${B('edText', 'Edit as text')}${Object.entries(
        DIO.FMT
      )
        .map(([f, x]) => B('edExp', 'Export: ' + esc(x.n), `data-f="${f}"`))
        .join('')}</div></details>${B('edSave', E.k ? 'Save' : 'Save to library')}${B('edPlay', 'Play', '', 1)}
      ${E.conf ? B('edClose', 'Discard changes?', '').replace('class="b', 'class="b r') : B('edClose', 'Close')}</header>
    ${
      test
        ? testHtml()
        : `<section class="eds" data-drop="search"><input id="edq" data-c="edq" value="${esc(E.q)}" placeholder="Search card name" autocomplete="off" aria-label="Search cards">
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
      ])}${sel('edmv', E.mv, [['', 'Any mana value'], ...[0, 1, 2, 3, 4, 5, 6].map(n => [String(n), 'Mana value ' + n]), ['7', '7 or more']])}${sel('eduse', E.use || '', [['', 'Any use'], ...Object.entries(USES).map(([k, x]) => [k, x[0]])])}
      <label class="row chk"><input type="checkbox" data-c="edci"${E.ci ? ' checked' : ''}${E.cmd.length ? '' : ' disabled'}> Only the commander’s colors</label></div>
      <div class="edr" id="edr">${resRows()}</div></section>
    <section class="edd${wide() ? ' stk' : ''}" data-drop="deck" id="edd">${deckRows()}</section>
    ${wide() ? `<div id="edst">${stats()}</div><div id="edpv" class="edfl"></div>` : `<aside class="edx"><div id="edpv">${preview() + fixHtml(E.pv)}</div><div id="edst">${stats()}</div></aside>`}`
    }</div></div>`;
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
      stackFit();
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
    // the pinned card stays open while its number changes; its element was just drawn again
    if (wide() && E.pin) {
      const el = [...document.querySelectorAll('.ed [data-src]')].find(x => x.dataset.n === E.pin);
      peek(el ? E.pin : null, el, !!el);
    }
  };
  const edPv = n => {
    if (wide()) return;
    U.ed.pv = n;
    const e = $('#edpv');
    if (e) e.innerHTML = preview() + fixHtml(n);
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
    // a sample deck that was only looked at or tested needs no copy
    if (play && !U.ed.dirty && U.ed.src && !U.ed.k) {
      const k = U.ed.src;
      U.ed.sm.stopNow = true;
      U.ed = null;
      return useSeat(k, 0);
    }
    if (!U.ed.cards.length && !U.ed.cmd.length) return toast('Add some cards first.', 1);
    const E = U.ed,
      n = (E.n || '').trim() || E.cmd[0] || 'My deck',
      t = DIO.write(edDeck(), n, 'txt') + (E.unk.length ? E.unk.map(u => '1 ' + u).join('\n') + '\n' : '');
    const id = E.k || newId();
    S.lists[id] = { ...(S.lists[id] || {}), n: n.slice(0, 60), t, c: E.cmd[0] || null, at: now() };
    if (E.combo) S.lists[id].combo = 1;
    else delete S.lists[id].combo;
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
      E.sm.stopNow = true;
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
    E.sm.stopNow = true;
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
    stackFit();
    testFit();
    pinEl = null;
    U.ed.pin = null;
    // a card that only happens to lie under the resting pointer after a click does not open
    let at = null;
    r.addEventListener('pointermove', e => (at = [e.screenX, e.screenY]));
    // a click beside the open card closes it
    r.addEventListener('click', e => {
      if (U.ed?.pin && !e.target.closest('#edpv,[data-src]')) peek(null);
    });
    r.addEventListener('dragstart', e => {
      const x = e.target.closest?.('[draggable][data-src]');
      if (wide()) peek(null);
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
      if (x && ['s', 'd'].includes(x.dataset.src)) add(x.dataset.n);
    });
    r.addEventListener('mouseover', e => {
      if (!matchMedia('(hover:hover)').matches || edDrag) return;
      if (wide()) {
        const x = e.target.closest?.('[data-src]');
        clearTimeout(r._t);
        if (U.ed?.pin || e.target.closest?.('#edpv')) return;
        if (!x) return peek(null);
        r._t = setTimeout(() => at && U.ed && !U.ed.pin && x.isConnected && peek(x.dataset.n, x), 90);
        return;
      }
      const x = e.target.closest?.('.er');
      if (x && x.dataset.n !== U.ed?.pv) {
        clearTimeout(r._t);
        r._t = setTimeout(() => U.ed && edPv(x.dataset.n), 90);
      }
    });
  }

  // ---------- Simulated games: all seats are played by the computer, your deck included ----------
  // M: the state of the run, from the window "Simulate games" or from the deck editor. deck: play with this deck instead of
  // the one on the first seat (the editor tests the deck as it is, saved or not).
  async function simRun(M = U.sim, deck = null) {
    if (M.run) return;
    const alive = () => U.sim === M || U.ed?.sm === M;
    const ds = S.seats
      .map((k, j) =>
        deck && !j
          ? { k: null, j, name: 'You', ai: true, deck }
          : k && getDeck(k).n >= 40
            ? { k, j, name: j ? nam(j, k) || 'Opponent ' + j : 'You', ai: true, deck: getDeck(k) }
            : null
      )
      .filter(Boolean);
    if (ds.length < 2 || ds[0].j !== 0)
      return toast('Choose your deck and at least one opponent, each with 40 cards or more.', 1);
    const g0 = G,
      h0 = HU;
    if (M.res?.n) M.prev = { n: M.res.n, w: M.res.seats[0].w };
    M.run = true;
    M.res = {
      seats: ds.map(d => ({ j: d.j, name: d.name, deck: d.k ? dname(d.k) : U.ed?.n || 'This deck', w: 0 })),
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
            if (M.stopNow || !alive()) break;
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
        if (alive()) {
          const e = $('#simr');
          if (e) e.innerHTML = simRes(M);
        }
      }
    } catch (e) {
      console.error(e);
      toast('A simulated game failed: ' + e.message, 1);
    } finally {
      G = g0;
      HU = h0;
      M.run = false;
      if (alive()) render();
    }
  }
  function simRes(M = U.sim) {
    const R = M.res;
    if (!R)
      return '<p class="dim">Each game runs in a few tenths of a second. The opponents play simply (like “Relaxed”), so the numbers show how fast and how often a deck gets there, not how it does against perfect play.</p>';
    const avg = L => (L.length ? (L.reduce((a, b) => a + b, 0) / L.length).toFixed(1) : '–'),
      top = Object.entries(R.cast)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    const pc = (w, n) => Math.round((100 * w) / n);
    return `<div><p><b>${R.n}</b> of ${M.n} games played${M.run ? ' …' : ''}${R.stop ? `, ${R.stop} without a winner after 40 rounds` : ''}. A game lasts ${avg(R.len)} rounds on average.</p>
    <div class="simb">${R.seats.map((x, i) => `<div class="${i ? '' : 'me'}"><span>${esc(x.name)} <span class="dim">${esc(x.deck)}</span></span><u><i style="width:${R.n ? (100 * x.w) / R.n : 0}%"></i></u><b>${x.w} win${x.w === 1 ? '' : 's'}${R.n ? ` (${pc(x.w, R.n)} %)` : ''}</b></div>`).join('')}</div>
    ${R.wr.length ? `<p>Your deck wins in round ${avg(R.wr)} on average (fastest ${Math.min(...R.wr)}).</p>` : ''}${M.prev ? `<p class="dim">The run before: ${M.prev.w} of ${M.prev.n} games won (${pc(M.prev.w, M.prev.n)} %).</p>` : ''}</div>
    ${top.length ? `<div><h3>Your most cast cards</h3><ol class="simt">${top.map(([n, c]) => `<li><span>${esc(n)}</span><b>${c}×</b></li>`).join('')}</ol></div>` : ''}`;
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
    `<div class="pbar"><button class="b" data-a="pLib">Deck library</button><button class="b" data-a="pImp" title="Or drop deck files anywhere on this page">Import deck files</button>${B('pNew', 'New deck')}</div>`;
  // the deck of a seat: editor and import directly, the rarer actions in a small menu
  const seatBtns = j => {
    const x = `data-j="${j}"`,
      k = S.seats[j];
    return `<div class="sbt">${k ? B('pEd', 'Edit deck', x) : ''}${B('pImp', 'Import', x)}<details class="lobm"><summary class="b">More</summary><div>${B('imp', 'Paste list', x)}${k ? B('edit', 'Edit as text', x) : ''}${k && S.lists[k] ? B('del', 'Delete deck', x) : ''}</div></details></div>`;
  };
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
    if (c === 'edsn') {
      U.ed.sm.n = +t.value;
      return;
    }
    if (c === 'simn') {
      U.sim.n = +t.value;
      return;
    }
    if (c === 'pnopre') {
      S.noPre = !t.checked;
      save();
      render();
    } else if (['edty', 'edmv', 'eduse'].includes(c)) {
      U.ed[c.slice(2)] = t.value;
      const x = $('#edr');
      if (x) x.innerHTML = resRows();
    } else if (c === 'edfix') {
      setFix(t.dataset.n, t.dataset.k, t.value);
    } else if (c === 'edcombo') {
      U.ed.combo = t.checked;
      edUp(false);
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
      if (!wide()) return edPv(d.n);
      const L = [...document.querySelectorAll('.ed [data-src]')].filter(x => x.dataset.n === d.n);
      const el = L.includes(pinEl) ? pinEl : L.at(-1);
      if (U.ed.tab === 't') return;
      peek(U.ed.pin === d.n ? null : d.n, el, true);
    },
    edGrp(d) {
      S.edg = d.k;
      save();
      render();
    },
    edTab(d) {
      U.ed.tab = d.k;
      if (d.k === 't' && U.ed.cards.length) testHand();
      render();
    },
    edTest() {
      if (!U.ed.cards.length) return toast('The deck is empty.', 1);
      H.edTab({ k: 't' });
    },
    edHand() {
      if (!U.ed.cards.length) return toast('The deck is empty.', 1);
      testHand();
      handUp();
    },
    edDraw() {
      const T = U.ed.th;
      if (T && T.n < T.L.length) {
        T.n++;
        handUp();
      }
    },
    edSim() {
      const E = U.ed,
        d = { cmd: [...E.cmd], cards: E.cards.map(x => [...x]), unknown: [], can: [] };
      d.n = d.cards.reduce((a, x) => a + x[1], 0) + d.cmd.length;
      if (d.n < 40) return toast('Your deck needs at least 40 cards for a game.', 1);
      E.sm.n = +($('#edsn')?.value || E.sm.n);
      simRun(E.sm, d);
    },
    edSimStop() {
      U.ed.sm.stopNow = true;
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
            th: null,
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
      U.mode.auto = false; // a dropped attacker keeps its target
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
    const mv = (sel, z, t) => handOk() && R.push({ sel, t, drop: () => H.mv({ id, z }) });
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
      if (!handOk()) return null;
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
            M.auto = false;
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
            U.mode.auto = false;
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
          toast(
            fine.matches
              ? 'Tip: drag cards from your hand onto the battlefield, onto the graveyard, or a creature onto an opponent to attack. Press ? for all shortcuts, or try the tutorial in the main menu.'
              : 'Tip: tap a card to see what you can do with it, hold it to see it large. The tutorial in the main menu shows the rest.'
          );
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
    ['H', 'Details of hand cards on hover: on / off'],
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
    [
      'Deck',
      '100 cards including the commander, one copy of each card except basic lands, only cards in the commander’s colors.'
    ],
    [
      'Commander',
      'Starts in the command zone and can be cast from there. Each further cast from there costs 2 more (commander tax).'
    ],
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
      if (e.key === 'Escape' && U.ed?.pin) {
        e.preventDefault();
        return peek(null);
      }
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
    if (U.view !== 'game' || !G || (netWatch() && !/^[lmfghx?]$/i.test(e.key))) return;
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
      else press('atk') || press('combat');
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
    if (k === 'h') {
      H.thov();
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
