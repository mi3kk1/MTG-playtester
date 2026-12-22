// Lets the text reader (learn.js) use sentences that tools/forge.js translated from Forge scripts (src/forge.json).
// A translation only answers when the reader itself has no reading, and only for exactly the text it was made from:
// after an Oracle change the sentence falls back to a prompt.
//   c: { effect text: [commands] }, t: { trigger text: [codes] }, i: { condition text: code }, s: { line: [entries] }
const key = s => s.trim().replace(/\.$/, '').toLowerCase();
function install(ctx) {
  let cur = null;
  let ask = null; // tools/forge.js listens to what the reader could not read
  const wrap = (name, slot, make) => {
    const orig = ctx[name];
    ctx[name] = (s, ...rest) => {
      const r = orig(s, ...rest);
      if (r != null || typeof s !== 'string') return r;
      const hit = cur?.[slot]?.[key(s)];
      if (hit != null) return make(hit);
      if (ask) ask(slot, s);
      return r;
    };
  };
  wrap('lcl', 'c', x => [...x]);
  wrap('ltrig', 't', x => [...x]);
  wrap('lasl', 'i', x => x);
  wrap('lstat', 's', x => ({ fx: [...x] }));
  // "[[condition]]command": a single step of an effect that depends on a condition when it resolves
  const learn = ctx.X.learn;
  // With a trigger condition both are looked at on resolution; once-per-turn and batch marks only work at the trigger.
  const step = (x, un) =>
    x.replace(/^([^:?~]*)(?:\?([^:~]*))?(~[^:]*)?:(!*)\[\[(.+?)\]\]/, (_, tr, c, pay, mode, k) => {
      if (/(^|&)o[1b](&|$)/.test(c || '')) un.push('step condition beside a trigger mark');
      return `${tr}?>${c ? c.replace(/^>/, '') + '&' : ''}${k}${pay || ''}:${mode}`;
    });
  ctx.X.learn = d => {
    const r = learn(d);
    r.fx = r.fx.map(x => step(x, r.un));
    for (const a of r.ab) if (a.fx) a.fx = a.fx.map(x => step(x, r.un));
    return r;
  };
  return { use: e => (cur = e || null), listen: f => (ask = f) };
}
module.exports = { install, key };
