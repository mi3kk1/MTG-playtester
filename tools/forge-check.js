// node tools/forge.js FORGE_DIR --check: translates sentences the text reader already understands and compares both readings.
// Every difference is a mistake in one of the two or a harmless other way to write the same thing.
module.exports = ({ T, scripts, cards, ORA, unitsOf, plain, learn }) => {
  const DROP = ['ConditionPresent', 'ConditionCompare', 'ConditionZone', 'ConditionCheckSVar', 'ConditionSVarCompare', 'ConditionDefined', 'Condition', 'ActivationLimit', 'IsPresent', 'PresentCompare', 'PresentZone', 'CheckSVar', 'SVarCompare', 'PlayerTurn', 'ActivationPhases', 'Activation', 'ActivationZone'];
  const words = s => s.split('/').map(a => a.split('.').filter(w => w && !/^(Creature|Permanent|perm)$/.test(w)).sort().join('.')).sort().join('/');
  const norm = x =>
    x
      .slice(x.indexOf(':') + 1)
      .replace(/^!+/, '')
      .replace(/^(D|Q|I),([^,]*),X$/, '$1,$2,X')
      .replace(/^(L,.*),d$/, '$1')
      .replace(/^([a-zA-Z]+),([caepl]{1,5})(?=,|$)/, (_, a, b) => a + ',' + [...b].sort().join(''))
      .replace(/,([-0-9@a-z]*)T([a-z])/, ',$1t$2')
      .replace(/^(R,\d,b),Basic/, '$1')
      .replace(/^O,.*\{.*/, x => x.replace(/~([WUBRG]+)~([^~]*)~.*/, (_, c, k) => [...c].sort().join('') + '~' + [...k].sort().join('')))
      .replace(/^((?:p|b|B|A|N),[^{]*?),([A-Z0-9a-z]{2,})(?=,|$)/, (_, a, k) => a + ',' + [...k].sort().join(''))
      .split(',')
      .map((p, i) => (i && /[A-Z]\w+|\./.test(p) && !p.startsWith('{') ? words(p) : p.replace(/^\+/, '')))
      .join(',')
      .replace(/,+$/, '');
  const kinds = new Map();
  let same = 0;
  let refused = 0;
  for (const f of cards) {
    const name = f[0].replace(/^>/, '');
    const c = scripts.get(name);
    if (!ORA[name] || !c) continue;
    const r = learn(f, ORA[name][0], null);
    const units = unitsOf(c, name);
    for (const a of r.ab) {
      if (!a.ok || !a.fx?.length || a.tr.length !== 1 || /choose/i.test(a.txt)) continue;
      const low = plain(a.txt, name).replace(/^\[?[+-]?(\d+|x)\]?: /, '');
      const u = units.find(u => u.d === low || (u.kind !== 'T' && u.kind !== 'N' && low.endsWith(': ' + u.d)));
      if (!u) continue;
      const kind = a.fx[0].split(':')[0].replace(/[?~].*/, '').replace(/=.*/, '=');
      const E = { c, types: f[2], kind, spell: u.kind === 'S', act: u.kind === 'A' || u.kind === 'V', x: true, self: /^(e|k|dS|lv|h|bl|bk|cs|bt|tu|mo|y)$/.test(kind), subj: /^(n|nA|m|k|H|Hc|dY|dA|dO|bk|bb|c|C|cA)=$/.test(kind), amt: 1 };
      let mine;
      let what;
      try {
        if (u.kind === 'N') {
          mine = T.statics(u.S, E);
          what = 'static ' + u.S.Mode;
        } else {
          mine = T.effect(u.chain, E, DROP).fx.map(x => ':' + x.replace(/^\[\[.*?\]\]/, ''));
          what = u.chain.map(p => p.SP || p.AB || p.DB).join('+');
        }
      } catch (e) {
        if (!(e instanceof T.Refuse)) throw e;
        refused++;
        continue;
      }
      const cd = u.kind === 'N' ? x => (x.match(/^N\?([^:]*)/) || ['', ''])[1] + ' ' : () => '';
      const x = mine.map(y => cd(y) + norm(y)).join(' ; ');
      const y = a.fx.map(z => cd(z) + norm(z)).join(' ; ');
      if (x === y) same++;
      else {
        if (!kinds.has(what)) kinds.set(what, []);
        kinds.get(what).push(`${name}: Forge ${x}  reader ${y}  | ${a.txt.slice(0, 150)}`);
      }
      if (u.kind === 'T') {
        try {
          const P = new T.Params(u.T);
          const t = T.trigger(P, { ...E });
          const n = z => z.replace(/\?.*/, '').replace(/^Hc=/, 'H=').split('=').map((q, i) => (i ? words(q) : q)).join('=');
          const g = a.fx[0].split(':')[0].replace(/[?~].*/, '');
          if (n(t.codes[0]) !== n(g)) {
            if (!kinds.has('trigger ' + u.T.Mode)) kinds.set('trigger ' + u.T.Mode, []);
            kinds.get('trigger ' + u.T.Mode).push(`${name}: Forge ${t.codes[0]}  reader ${g}  | ${a.txt.slice(0, 110)}`);
          } else same++;
        } catch (e) {
          if (!(e instanceof T.Refuse)) throw e;
        }
      }
    }
  }
  const L = [...kinds].sort((a, b) => b[1].length - a[1].length);
  console.log(`${same} readings agree, ${L.reduce((n, x) => n + x[1].length, 0)} differ, ${refused} sentences are refused`);
  for (const [k, v] of L) {
    console.log(`## ${k} ${v.length}`);
    for (const x of v.slice(0, +process.env.SHOW || 4)) console.log('   ' + x);
  }
};
