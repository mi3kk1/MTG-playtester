// The great enemies change when they are half beaten: a second wind, a card of their own on the table, new words.
// Only cards and life are used that the engine already knows. G.shL: life at the start, G.shP: the second phase has begun
const H_2 = (t, say, ...cards) => ({ t, say, cards });
const PHASE = {
  shandalar: {
    lordW: H_2('The Unbending Law', '“You are still standing. Then the lesson was too gentle.”', 'True Conviction'),
    lordU: H_2('The Tower Floods', '“This move is new. I have waited nine hundred years for a new move.”', 'Consecrated Sphinx'),
    lordB: H_2('The Court of the Dead', '“Good. You will make a wonderful corpse. Rise, everybody, and greet the guest!”', 'Grave Pact', 'Endless Ranks of the Dead'),
    lordR: H_2('The Mountain Burns', 'Vharok rears up, and for the first time he is not amused anymore.', 'Furnace of Rath'),
    lordG: H_2('The Wood Closes In', '“You cut me? Child. You PRUNED me.”', 'Verdant Force'),
    last: H_2('Five Planes at Once', '“Enough. You wanted the seals broken? Then look at what they were holding.”', 'Eldrazi Monument', 'Dictate of the Twin Gods')
  },
  zendikar: {
    lordW: H_2('The Trial of the Sky', 'Linvala folds her wings, and all of Emeria holds its breath.', 'Archangel of Thune'),
    lordU: H_2('The Tide Comes In', 'The ninth arm was not a rock.', 'Stormtide Leviathan'),
    lordB: H_2('The Demon Remembers', '“There it is. There is the pain. I had almost forgotten what I live for.”', 'Butcher of Malakir'),
    lordR: H_2('The Roil', 'Omnath splits, and both halves are furious.', 'Where Ancients Tread', 'Warstorm Surge'),
    lordG: H_2('The World Fights Back', 'Phylath lifts a foot, and a valley comes along with it.', 'Zendikar\'s Roil', 'Avenger of Zendikar'),
    last: H_2('The Ceaseless Hunger', 'Ulamog does not scream. The world around it does.', 'Pathrazer of Ulamog', 'Broodwarden'),
    last2: H_2('The Truth Bends', 'Up is a direction that no longer exists. Something looks at you from there.', 'From Beyond', 'Eldrazi Monument')
  },
  ravnica: {
    lordW: H_2('The Eternal Army', 'The goddess raises her bow, and four thousand years of dead soldiers stand up straight.', 'Dictate of Heliod'),
    lordU: H_2('The Last Riddle', 'Kefnet asks a question that has no answer. You feel that you have forgotten your own name for a moment.', 'Consecrated Sphinx'),
    lordB: H_2('The Hunger of the Goddess', 'Bontu swallows her own servants, one after another, and grows.', 'Dictate of Erebos', 'Open the Graves'),
    lordR: H_2('The Last Charge', '“STILL STANDING?” Neheb laughs, for the first time since his death. “FINALLY!”', 'Berserkers\' Onslaught'),
    lordG: H_2('The Venom of Rhonas', 'The staff breaks, and what drips out of it eats the street.', 'Primal Vigor', 'Beastmaster Ascension'),
    last: H_2('The Elderspell', '“I have been a god before. I remember how it is done.” The sky over the Tenth District goes out.', 'Liliana, Dreadhorde General', 'Grave Pact')
  },
  innistrad: {
    lordW: H_2('Two Voices', 'Gisela begins to speak, and a second voice finishes the sentence. Bruna has come.', 'Gisela, Blade of Goldnight'),
    lordU: H_2('The Masterpiece', '“No, no, no. Fine! Then we use the big one. I had wanted to wait until it was dry.”', 'Grimgrin, Corpse-Born', 'Diregraf Captain'),
    lordB: H_2('Unhallowed', 'You killed him. He gets up. He seems to expect that you will do it again.', 'Endless Ranks of the Dead', 'Open the Graves'),
    lordR: H_2('The Party Goes On', '“Blood on my collar. MY blood.” Florian claps his hands. “Lock the doors, everybody!”', 'Bloodline Keeper', 'Stensia Masquerade'),
    lordG: H_2('The Swamp Swallows', 'The frog opens its mouth. It keeps on opening it.', 'Rampaging Baloths', 'Baleful Force'),
    last: H_2('The Madness', '“Purge,” says Avacyn. “Purge. Purge.” She does not sound as if she could stop.', 'True Conviction', 'Angelic Chorus'),
    last2: H_2('No More Prayers', 'Her spear breaks, and she goes on fighting with the shards.', 'Butcher of Malakir', 'Grave Pact')
  },
  phyrexia: {
    lordW: H_2('Grand Unification', 'Four praetors speak out of one mouth. For once they agree: you.', 'True Conviction'),
    lordU: H_2('The Second Calculation', '“An error in the ninth decimal place. It has been corrected. So will you be.”', 'Consecrated Sphinx'),
    lordB: H_2('The Apocalypse', 'The human half has stopped laughing. The other one starts.', 'Massacre Wurm', 'Phyrexian Arena'),
    lordR: H_2('White Heat', '“Better,” says Urabrask, and opens all of the furnace doors.', 'Dictate of the Twin Gods', 'Warstorm Surge'),
    lordG: H_2('The Predator', 'Vorinclex tastes his own blood. He likes it.', 'Phyrexian Swarmlord', 'Beastmaster Ascension'),
    last: H_2('The Mother of Machines', '“You call it war. I call it a birth.” Every wall in the Seedcore begins to sing.', 'Blightsteel Colossus', 'Cathars\' Crusade')
  }
};
const phaseOf = f => (f && f.tier >= 4 ? PHASE[ST.id]?.[f.id] : null);
// looked at before every picture of the table: has a great enemy lost half of its life, and is nothing going on at this moment?
function phaseCheck() {
  const d = SV?.duel;
  if (!MODE || U.view !== 'game' || !G || G.over || !d || d.kind === 'arena') return;
  G.shL ??= G.players.map(p => p.life);
  if (G.shP || G.prompts.length || G.stack.length || G.cb) return;
  const k = d.foes.findIndex((id, i) => phaseOf(foeOf(id)) && G.players[i + 1].life > 0 && G.players[i + 1].life <= G.shL[i + 1] / 2);
  if (k < 0) return;
  const f = foeOf(d.foes[k]), h0 = phaseOf(f), out = d.kind === 'final' ? fateNot() : [], h = { ...h0, cards: h0.cards.filter(n => !out.includes(n)) }, p = G.players[k + 1];
  G.shP = 1;
  p.life += f.tier === 5 ? 10 : 5;
  for (const n of h.cards.filter(find)) { const i = mk(n, k + 1); if (find(n).cr) i.sick = 1; p.bf.push(i); if (!IMG[n]) { const u = picOf(n); if (u) IMG[n] = { u }; } }
  log(p.i, `${f.n}: ${h.t}. ${h.cards.join(' and ')} enter${h.cards.length > 1 ? '' : 's'} the battlefield, ${f.tier === 5 ? 10 : 5} life gained.`);
  phaseShow(f, h);
}
function phaseShow(f, h) {
  $('#shph')?.remove();
  const e = document.createElement('div');
  e.id = 'shph';
  e.innerHTML = `<button aria-label="Continue"><canvas width="448" height="448"></canvas><span><small>${esc(f.n)}</small><b>${esc(h.t)}</b><i>${esc(h.say)}</i><em>${h.cards.map(esc).join(' and ')} on the battlefield, ${f.tier === 5 ? 10 : 5} life back</em><small>Click to go on</small></span></button>`;
  document.body.append(e);
  SND.fx('alert');
  const x = e.querySelector('canvas').getContext('2d'), t0 = performance.now(), run_ = () => { if (!e.isConnected) return; fresh = 0; const t = (performance.now() - t0) / 1000; drawFace(x, 448, 448, f.look, t < 5.4 ? (t < 0.3 ? 9 : t < 1.7 ? 3.7 + t : t < 2.6 ? 9 : t < 3.7 ? t - 2.6 : 9) : 6 + (t % 3), 0, 1); requestAnimationFrame(run_); };
  run_();
  e.onclick = () => e.remove();
}
