// The Forge half of the referee: plays one card per game in fixed situations and prints what the table looks like after.
// It sits in Forge's own package because it builds on Forge's test base class. See README.md.
package forge.ai;

import com.google.common.collect.Lists;
import forge.game.*;
import forge.game.ability.AbilityFactory;
import forge.game.ability.ApiType;
import forge.game.card.*;
import forge.game.combat.Combat;
import forge.game.cost.CostPayment;
import forge.game.keyword.*;
import forge.game.phase.PhaseType;
import forge.game.player.*;
import forge.game.replacement.ReplacementEffect;
import forge.game.spellability.*;
import forge.game.staticability.StaticAbility;
import forge.game.trigger.*;
import forge.game.zone.ZoneType;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;

public class Referee extends AITest {
  static final int VARIANTS = 8, MAX_PICKS = 14;
  static final Keyword[] KW = {Keyword.FLYING, Keyword.TRAMPLE, Keyword.HASTE, Keyword.FIRST_STRIKE, Keyword.DOUBLE_STRIKE,
    Keyword.DEATHTOUCH, Keyword.LIFELINK, Keyword.VIGILANCE, Keyword.MENACE, Keyword.REACH, Keyword.INDESTRUCTIBLE,
    Keyword.HEXPROOF, Keyword.SHROUD};
  static final String[] KL = {"F", "T", "H", "1", "2", "D", "L", "V", "M", "R", "I", "X", "X"};
  static final Set<Keyword> SEEN_KW = new HashSet<>(Arrays.asList(KW));
  static { SEEN_KW.add(Keyword.FLASH); SEEN_KW.add(Keyword.DEFENDER); SEEN_KW.add(Keyword.CHANGELING); SEEN_KW.add(Keyword.ENCHANT); }

  /** What one game is supposed to do and what it saw. */
  static class Run {
    int variant, scene, mode = 0, modes = 0, slot = 0, asked = 0;
    boolean optional = false, declined = false; // was there a yes or no question; was a search just declined
    String want, tested;                       // preferred target name; name of the tested card
    String chosen = "";                         // the modes that were chosen, by their place on the card
    List<String> picks = new ArrayList<>(), all = new ArrayList<>(), costs = new ArrayList<>();
    Set<String> seen = new HashSet<>(), problems = new TreeSet<>();
    Random random = new Random(5);
  }
  static final ThreadLocal<Run> RUN = new ThreadLocal<>();

  /** Forge looks a card up in all editions every time; the tables always need the same ones. */
  static final Map<String, forge.item.PaperCard> PAPER = new ConcurrentHashMap<>();
  @Override protected Card createCard(String name, Player p) {
    forge.item.PaperCard c = PAPER.get(name);
    if (c == null) {
      Card first = super.createCard(name, p);
      if (first.getPaperCard() instanceof forge.item.PaperCard) PAPER.put(name, (forge.item.PaperCard) first.getPaperCard());
      return first;
    }
    return Card.fromPaperCard(c, p);
  }

  static String nameOf(GameObject x, Player me) {
    if (x instanceof Player) return x == me ? "@me" : "@op";
    Card c = (Card) x;
    String n = (c.getController() == me ? "me:" : "op:") + (c.isToken() ? "tok" : c.getName());
    return c.isInZone(ZoneType.Battlefield) ? n : n + "~" + (c.getZone() == null ? "" : c.getZone().getZoneType());
  }

  /** Both seats: never act on their own; choose by variant (0 = Forge's AI, 1 = yes/most, 2 = no/least, 3+ random). */
  static class Seat extends PlayerControllerAi {
    final Run r; final Player me;
    Seat(Game g, Player p, Player first, Run r) { super(g, p, p.getLobbyPlayer()); this.r = r; this.me = first; }
    void tick() {
      if (++r.asked > 60) r.variant = 0; // a choice that keeps coming back: let Forge's AI end it
      if (r.asked > 400) throw new IllegalStateException("endless choice");
    }
    boolean pick(boolean ai) { tick(); r.optional = true; return r.variant == 0 ? ai : r.variant == 1 || r.variant != 2 && r.random.nextBoolean(); }

    @Override public List<SpellAbility> chooseSpellAbilityToPlay() { note(getGame(), r); return null; }
    @Override public void declareAttackers(Player attacker, Combat combat) {
      if (attacker != me) return;
      for (Card c : attacker.getCreaturesInPlay())
        if (c.getName().equals(r.tested) && !c.isToken() && forge.game.combat.CombatUtil.canAttack(c, getGame().getPlayers().get(0)))
          combat.addAttacker(c, getGame().getPlayers().get(0));
      if (!forge.game.combat.CombatUtil.validateAttackers(combat)) throw new Skip("forced attacks");
    }
    @Override public void declareBlockers(Player defender, Combat combat) { }

    @Override public boolean confirmAction(SpellAbility sa, PlayerActionConfirmMode m, String s, List<String> o, Card c, Map<String, Object> q) {
      boolean d = true;
      try { d = super.confirmAction(sa, m, s, o, c, q); } catch (RuntimeException e) { /* Forge's AI has no opinion */ }
      if (r.declined) { r.declined = false; return true; } // "really stop searching?"
      return pick(d);
    }
    @Override public boolean confirmTrigger(WrappedAbility w) { return pick(super.confirmTrigger(w)); }
    @Override public boolean confirmReplacementEffect(ReplacementEffect e, SpellAbility sa, GameEntity a, String q) { return pick(super.confirmReplacementEffect(e, sa, a, q)); }
    @Override public <T extends GameEntity> T chooseSingleEntityForEffect(forge.util.collect.FCollectionView<T> L, DelayedReveal dr, SpellAbility sa, String t, boolean opt, Player tp, Map<String, Object> q) {
      tick();
      if (r.variant == 0 || L.isEmpty()) return super.chooseSingleEntityForEffect(L, dr, sa, t, opt, tp, q);
      if (opt) r.optional = true;
      if (r.variant == 2 && opt) { r.declined = true; return null; }
      return L.get(r.variant == 1 ? 0 : r.variant == 2 ? L.size() - 1 : (r.variant - 2) % L.size());
    }
    CardCollection some(CardCollectionView L, int mn, int mx) {
      List<Card> x = new ArrayList<>(L);
      if (r.variant == 2) Collections.reverse(x);
      else if (r.variant > 2 && !x.isEmpty()) Collections.rotate(x, -((r.variant - 2) % x.size()));
      return new CardCollection(x.subList(0, Math.min(r.variant == 2 ? mn : mx, x.size())));
    }
    @Override public CardCollectionView choosePermanentsToSacrifice(SpellAbility sa, int mn, int mx, CardCollectionView L, String m) {
      tick(); return r.variant == 0 ? super.choosePermanentsToSacrifice(sa, mn, mx, L, m) : some(L, mn, mx);
    }
    @Override public CardCollectionView chooseCardsForEffect(CardCollectionView L, SpellAbility sa, String t, int mn, int mx, boolean opt, Map<String, Object> q) {
      r.optional |= opt; tick(); return r.variant == 0 ? super.chooseCardsForEffect(L, sa, t, mn, mx, opt, q) : some(L, opt ? 0 : mn, mx);
    }
    @Override public String chooseSomeType(String kind, SpellAbility sa, Collection<String> valid, boolean opt) {
      return kind.equals("Creature") && (valid == null || valid.isEmpty() || valid.contains("Bear")) ? "Bear" : super.chooseSomeType(kind, sa, valid, opt);
    }
    @Override public Card chooseSingleCardForZoneChange(ZoneType to, List<ZoneType> from, SpellAbility sa, CardCollection L, DelayedReveal dr, String t, boolean opt, Player d) {
      tick();
      if (r.variant == 0 || L.isEmpty()) return super.chooseSingleCardForZoneChange(to, from, sa, L, dr, t, opt, d);
      if (opt) r.optional = true;
      if (r.variant == 2 && opt) { r.declined = true; return null; }
      return L.get(r.variant <= 2 ? 0 : (r.variant - 2) % L.size());
    }
    @Override public boolean chooseBinary(SpellAbility sa, String q, BinaryChoiceType k, Boolean d) { tick(); return r.variant == 0 ? super.chooseBinary(sa, q, k, d) : r.variant % 2 == 1; }
    @Override public boolean chooseBinary(SpellAbility sa, String q, BinaryChoiceType k, Map<String, Object> m) { tick(); return r.variant == 0 ? super.chooseBinary(sa, q, k, m) : r.variant % 2 == 1; }
    @Override public List<AbilitySub> chooseModeForAbility(SpellAbility sa, List<AbilitySub> L, int min, int num, boolean repeat) {
      List<AbilitySub> all = sa.getAdditionalAbilityList("Choices"), x = new ArrayList<>();
      List<String> places = new ArrayList<>();
      r.modes = Math.max(r.modes, all.size());
      for (int i = 0; i < all.size() && x.size() < Math.max(1, min); i++) {
        int k = (r.mode + i) % all.size();
        AbilitySub hit = null;
        for (AbilitySub y : L) if (y == all.get(k) || key(y).equals(key(all.get(k)))) hit = y;
        if (hit == null) { if (i == 0) r.problems.add("mode " + (k + 1) + " has no target"); continue; }
        x.add(hit); places.add("" + k);
      }
      r.chosen = String.join("+", places);
      return x;
    }
    @Override public org.apache.commons.lang3.tuple.ImmutablePair<CardCollection, CardCollection> arrangeForScry(CardCollection L) {
      tick(); return r.variant == 0 ? super.arrangeForScry(L) : r.variant % 2 == 1 ? org.apache.commons.lang3.tuple.ImmutablePair.of(L, null) : org.apache.commons.lang3.tuple.ImmutablePair.of(null, L);
    }
    @Override public org.apache.commons.lang3.tuple.ImmutablePair<CardCollection, CardCollection> arrangeForSurveil(CardCollection L) { return arrangeForScry(L); }
    @Override public void orderAndPlaySimultaneousSa(List<SpellAbility> L) {
      for (SpellAbility sa : L) {
        if (!sa.isTrigger()) { super.orderAndPlaySimultaneousSa(Lists.newArrayList(sa)); continue; }
        boolean own = sa.getHostCard() != null && r.tested.equals(sa.getHostCard().getName());
        if (own && sa.getTrigger() != null) r.seen.add("T " + key(sa.getTrigger()));
        if (aim(sa, r, me)) getGame().getStack().add(sa);
      }
    }
    @Override public boolean chooseTargetsFor(SpellAbility sa) { return aimOne(sa, r, me); }
  }

  static String key(CardTraitBase t) { return new TreeMap<>(t.getOriginalMapParams()).toString(); }

  /** Chooses modes and targets for the whole chain of sub-abilities. */
  static boolean aim(SpellAbility sa, Run r, Player me) {
    if (sa.getApi() == ApiType.Charm && !forge.game.ability.effects.CharmEffect.makeChoices(sa)) return false;
    for (SpellAbility s = sa; s != null; s = s.getSubAbility()) if (s.usesTargeting() && !aimOne(s, r, me)) return false;
    return true;
  }
  static boolean aimOne(SpellAbility s, Run r, Player me) {
    s.resetTargets();
    if (s.getTargetRestrictions().getZone().contains(ZoneType.Stack)) { r.problems.add("targets the stack"); return false; }
    Map<String, GameEntity> m = new TreeMap<>();
    for (GameEntity x : s.getTargetRestrictions().getAllCandidates(s)) if (s.canTarget(x)) m.putIfAbsent(nameOf(x, me), x);
    int min = s.getMinTargets(), max = Math.min(2, s.getMaxTargets());
    if (r.slot++ == 0) r.all.addAll(m.keySet());
    if (m.isEmpty() || max < 1) { r.picks.add(""); return min == 0; }
    List<String> K = new ArrayList<>(m.keySet());
    String first = r.want != null && m.containsKey(r.want) ? r.want : K.get(0);
    s.getTargets().add(m.get(first));
    String got = first;
    if (max > 1 && !s.isDividedAsYouChoose()) for (String k : K) if (!k.equals(first) && s.canTarget(m.get(k))) { s.getTargets().add(m.get(k)); got += "+" + k; break; }
    if (s.isDividedAsYouChoose()) s.addDividedAllocation(m.get(first), forge.game.ability.AbilityUtils.calculateAmount(s.getHostCard(), s.getParam("DividedAsYouChoose"), s));
    if (s.getTargets().size() < min) { r.problems.add("needs more targets than the table has"); return false; }
    r.picks.add(got);
    return true;
  }

  /** Remembers which conditions of the ability on top of the stack hold right now. */
  static void note(Game g, Run r) {
    if (g.getStack().isEmpty()) return;
    SpellAbility sa = g.getStack().peekAbility();
    if (sa.getHostCard() == null || !r.tested.equals(sa.getHostCard().getName())) return;
    for (SpellAbility s = sa; s != null; s = s.getSubAbility()) if (conditional(s)) {
      boolean ok = false;
      try { ok = s.metConditions(); } catch (RuntimeException e) { /* depends on an earlier part */ }
      r.seen.add((ok ? "C+ " : "C- ") + key(s));
    }
  }
  static boolean conditional(CardTraitBase s) { for (String k : s.getOriginalMapParams().keySet()) if (k.startsWith("Condition")) return true; return false; }
  static boolean gated(CardTraitBase s) {
    for (String k : s.getOriginalMapParams().keySet()) if (k.startsWith("Condition") || k.startsWith("IsPresent") || k.startsWith("CheckSVar") || k.matches("Metalcraft|Threshold|Delirium|Hellbent|Revolt|Blessing|LifeTotal|CheckDefinedPlayer")) return true;
    return false;
  }

  static final String[] BASICS = {"Plains", "Island", "Swamp", "Mountain", "Forest"};
  /** The three tables. compare.js builds the same ones. A: plain. B: rich, conditions tend to hold. C: you are far behind. */
  Game table(Run r) {
    Game g = initAndCreateGame();
    Player me = g.getPlayers().get(1), op = g.getPlayers().get(0);
    for (String l : BASICS) { addCard(l, me); addCard(l, op); }
    if (r.scene != 2) put(me, "Grizzly Bears", "Serra Angel");
    put(op, "Hill Giant", "Wind Drake", "Sol Ring", "Telepathy");
    for (Player p : new Player[]{me, op}) {
      p.setLife(20, null);
      if (r.scene != 2 || p == op) fill(p, ZoneType.Hand, "Forest", "Craw Wurm", "Divination");
      for (int i = 0; i < 10; i++) fill(p, ZoneType.Library, "Forest", "Craw Wurm", "Divination");
      fill(p, ZoneType.Graveyard, "Runeclaw Bear", "Lightning Bolt");
    }
    if (r.scene == 1) {
      put(me, "Ornithopter", "Darksteel Ingot", "Gilded Lotus", "Telepathy", "Universal Automaton");
      for (String l : BASICS) addCard(l, me);
      put(op, "Craw Wurm");
      fill(me, ZoneType.Graveyard, "Forest", "Divination", "Ornithopter", "Telepathy", "Craw Wurm", "Hill Giant", "Universal Automaton");
      me.setLife(8, null); op.setLife(30, null);
    }
    if (r.scene == 2) { put(op, "Craw Wurm", "Serra Angel"); for (String l : BASICS) addCard(l, op); me.setLife(4, null); op.setLife(5, null); }
    for (Player p : g.getPlayers()) { p.setLifeLostThisTurn(0); p.setLifeGainedThisTurn(0); p.setDescended(0); }
    me.dangerouslySetController(new Seat(g, me, me, r));
    op.dangerouslySetController(new Seat(g, op, me, r));
    g.getPhaseHandler().devModeSet(PhaseType.MAIN1, me);
    g.getAction().checkStateEffects(true);
    return g;
  }
  void put(Player p, String... names) { for (String c : names) addCard(c, p).setSickness(false); }
  void fill(Player p, ZoneType z, String... names) { for (String c : names) addCardToZone(c, p, z); }

  static String table(Game g) {
    StringBuilder s = new StringBuilder();
    for (int k = 1; k >= 0; k--) {
      Player p = g.getRegisteredPlayers().get(k); // also one who has just lost
      s.append(p.getLife()).append(" h").append(p.getCardsIn(ZoneType.Hand).size()).append(" l").append(p.getCardsIn(ZoneType.Library).size())
        .append(" g").append(p.getCardsIn(ZoneType.Graveyard).size()).append(" x").append(p.getCardsIn(ZoneType.Exile).size());
      if (p.getPoisonCounters() > 0) s.append(" p").append(p.getPoisonCounters());
      if (p.getCounters(CounterEnumType.ENERGY) > 0) s.append(" e").append(p.getCounters(CounterEnumType.ENERGY));
      List<String> L = new ArrayList<>();
      for (Card c : p.getCardsIn(ZoneType.Battlefield)) L.add(card(c));
      Collections.sort(L);
      s.append(" [").append(String.join(", ", L)).append("] ");
    }
    if (g.isGameOver()) s.append("OVER");
    return s.toString().trim();
  }
  static String card(Card c) {
    StringBuilder b = new StringBuilder(c.isToken() ? "tok" : c.getName());
    if (c.isCreature()) {
      b.append(" ").append(c.getNetPower()).append("/").append(c.getNetToughness()).append(" ");
      String col = (c.isWhite() ? "W" : "") + (c.isBlue() ? "U" : "") + (c.isBlack() ? "B" : "") + (c.isRed() ? "R" : "") + (c.isGreen() ? "G" : "");
      b.append(col.toLowerCase()).append(" ");
      Set<String> k = new LinkedHashSet<>();
      for (int i = 0; i < KW.length; i++) if (c.hasKeyword(KW[i])) k.add(KL[i]);
      b.append(String.join("", k));
    }
    if (c.isTapped() && !c.isBasicLand()) b.append(" tap");
    if (c.getDamage() > 0) b.append(" d").append(c.getDamage());
    int plus = c.getCounters(CounterEnumType.P1P1), minus = c.getCounters(CounterEnumType.M1M1), n = 0;
    if (plus != minus) b.append(" +").append(plus - minus);
    for (CounterType t : c.getCounters().elementSet()) if (t != CounterEnumType.P1P1 && t != CounterEnumType.M1M1) n += c.getCounters(t);
    if (n > 0) b.append(" c").append(n);
    return b.toString();
  }

  static void settle(Game g, Run r) {
    for (int k = 0; k < 60 && !g.isGameOver(); k++) {
      g.getAction().checkStateEffects(true);
      g.getTriggerHandler().runWaitingTriggers();
      g.getStack().addAllTriggeredAbilitiesToStack();
      if (g.getStack().isEmpty()) return;
      note(g, r);
      g.getStack().resolveStack();
    }
  }
  /** Lets the game's own turn structure run until the given phase of the given player. */
  static void until(Game g, PhaseType ph, Player p) {
    g.copyLastState();
    g.getPhaseHandler().setPriority(g.getPhaseHandler().getPlayerTurn());
    for (int k = 0; k < 400 && !g.isGameOver(); k++) {
      if (g.getPhaseHandler().getPhase() == ph && g.getPhaseHandler().getPlayerTurn() == p && g.getStack().isEmpty()) return;
      g.getPhaseHandler().mainLoopStep();
    }
  }

  static class Skip extends RuntimeException { Skip(String s) { super(s, null, false, false); } }

  Card cast(Game g, Run r, String name) {
    Player me = g.getPlayers().get(1);
    Card c = addCardToZone(name, me, ZoneType.Hand);
    SpellAbility sa = c.getFirstSpellAbility();
    if (sa == null) {
      if (!c.isLand()) throw new Skip("no spell");
      Card l = enter(g, c, me);
      return l;
    }
    sa.setActivatingPlayer(me);
    if (sa.getPayCosts().hasXInAnyCostPart()) sa.setXManaCostPaid(2);
    if (!aim(sa, r, me)) throw new Skip("no legal target");
    if (!sa.getPayCosts().hasOnlySpecificCostType(forge.game.cost.CostPartMana.class)) { pay(sa, me, r); r.costs.add("Extra:cost"); }
    me.getZone(ZoneType.Hand).remove(c);
    c = g.getAction().moveToStack(c, sa);
    sa.setHostCard(c);
    g.getStack().add(sa);
    return c;
  }
  /** Puts a card onto the battlefield, with the "one or more ... enter" triggers that Forge fires separately. */
  static Card enter(Game g, Card c, Player p) {
    Map<forge.game.ability.AbilityKey, Object> params = AbilityKey();
    CardZoneTable moved = new CardZoneTable(g.getLastStateBattlefield(), g.getLastStateGraveyard());
    forge.game.ability.AbilityKey.addCardZoneTableParams(params, moved);
    Card there = g.getAction().moveToPlay(c, p, null, params);
    moved.triggerChangesZoneAll(g, null);
    return there;
  }
  static Map<forge.game.ability.AbilityKey, Object> AbilityKey() { return forge.game.ability.AbilityKey.newMap(); }
  static void pay(SpellAbility sa, Player me, Run r) {
    CostPayment pay = new CostPayment(sa.getPayCosts().copyWithNoMana(), sa);
    if (!pay.payComputerCosts(new AiCostDecision(me, sa, false))) throw new Skip("cost not payable");
    for (String kind : new TreeSet<>(sa.getPaidHash().rowKeySet())) {
      if (kind.contains("LKI") || kind.endsWith("Cards")) continue;
      for (Card c : sa.getPaidList(kind, true)) r.costs.add(kind + ":" + (c.getName().equals(r.tested) ? "itself" : c.getName()));
    }
  }
  static List<SpellAbility> activated(Card c) {
    List<SpellAbility> L = new ArrayList<>();
    for (SpellAbility s : c.getSpellAbilities()) if (s.isActivatedAbility() && !s.isManaAbility() && s.getRestrictions().getZone() == ZoneType.Battlefield) L.add(s);
    return L;
  }
  static List<SpellAbility> fromHand(Card c) {
    List<SpellAbility> L = new ArrayList<>();
    for (SpellAbility s : c.getSpellAbilities()) if (s.isActivatedAbility() && s.getRestrictions().getZone() == ZoneType.Hand) L.add(s);
    return L;
  }
  static Card find(Game g, String name) {
    for (Card y : g.getPlayers().get(1).getCardsIn(ZoneType.Battlefield)) if (y.getName().equals(name) && !y.isToken()) return y;
    throw new Skip("not on the battlefield");
  }
  static List<GameEntity> auraHosts(Game g) {
    Player me = g.getPlayers().get(1), op = g.getPlayers().get(0);
    List<GameEntity> L = new ArrayList<>();
    for (String n : new String[]{"Grizzly Bears", "Hill Giant", "Forest", "Sol Ring", "Telepathy"}) for (Player p : new Player[]{me, op}) for (Card c : p.getCardsIn(ZoneType.Battlefield)) if (c.getName().equals(n)) L.add(c);
    L.add(op); L.add(me);
    return L;
  }
  void run(Game g, Run r, Card on, Player who, String script) {
    SpellAbility s = AbilityFactory.getAbility(script, on);
    s.setActivatingPlayer(who);
    g.copyLastState();
    g.getStack().add(s);
    settle(g, r);
  }

  /** Plays one event. Returns the table after it. */
  String play(Game g, Run r, String name, String event) {
    Player me = g.getPlayers().get(1), op = g.getPlayers().get(0);
    if (event.equals("turn")) { // the spell now, then what is left of it at the start of the next turn
      cast(g, r, name); settle(g, r);
      g.getPhaseHandler().devModeSet(PhaseType.MAIN2, me);
      until(g, PhaseType.MAIN1, op);
      return table(g);
    }
    if (event.equals("enter")) {
      cast(g, r, name); settle(g, r);
      if (!g.isGameOver()) for (Card c : me.getCardsIn(ZoneType.Battlefield)) if (c.getName().equals(name)) statics(g, r, c);
      return table(g);
    }
    if (event.equals("hand")) { // cycling and the like
      Card h = addCardToZone(name, me, ZoneType.Hand);
      List<SpellAbility> L = fromHand(h);
      if (L.size() != 1) throw new Skip("several abilities from hand");
      SpellAbility sa = L.get(0);
      sa.setActivatingPlayer(me);
      if (sa.getPayCosts().hasXInAnyCostPart()) sa.setXManaCostPaid(2);
      if (!aim(sa, r, me)) throw new Skip("no legal target");
      pay(sa, me, r);
      r.seen.add("A " + key(sa));
      g.getStack().add(sa);
      settle(g, r);
      return table(g);
    }
    // The card is already there: no enter triggers, not summoning sick.
    g.getTriggerHandler().setSuppressAllTriggers(true);
    Card c = addCardToZone(name, me, ZoneType.Hand);
    c = g.getAction().moveToPlay(c, me, null, AbilityKey());
    c.setSickness(false);
    c.setTapped(false);
    if (c.getType().hasSubtype("Aura")) {
      GameEntity host = null;
      for (GameEntity x : auraHosts(g)) if (host == null && x.canBeAttached(c, null)) host = x;
      if (host == null) throw new Skip("nothing to enchant");
      c.attachToEntity(host, null);
      r.costs.add("Host:" + nameOf(host, me));
    }
    g.getTriggerHandler().setSuppressAllTriggers(false);
    g.getTriggerHandler().clearWaitingTriggers();
    g.getAction().checkStateEffects(true);
    g.getTriggerHandler().resetActiveTriggers();
    c = find(g, name);
    g.copyLastState();
    if (event.startsWith("act")) {
      List<SpellAbility> L = activated(c);
      int i = Integer.parseInt(event.substring(3));
      if (i >= L.size()) return null;
      SpellAbility sa = L.get(i);
      sa.setActivatingPlayer(me);
      if (!sa.canPlay()) return "not allowed";
      if (sa.getPayCosts().hasXInAnyCostPart()) sa.setXManaCostPaid(2);
      if (!aim(sa, r, me)) throw new Skip("no legal target");
      pay(sa, me, r);
      r.seen.add("A " + key(sa));
      g.getStack().add(sa);
      settle(g, r);
      return table(g);
    }
    switch (event) {
      case "dies": run(g, r, c, me, "DB$ Destroy | Defined$ Self | NoRegen$ True"); break;
      case "attack":
        if (!c.isCreature()) return null;
        g.getPhaseHandler().devModeSet(PhaseType.MAIN1, me);
        try { // setting the phase by hand skips Forge's count of main phases
          java.lang.reflect.Field f = forge.game.phase.PhaseHandler.class.getDeclaredField("nMainsThisTurn");
          f.setAccessible(true);
          f.setInt(g.getPhaseHandler(), 1);
        } catch (ReflectiveOperationException e) { r.problems.add("second main phase"); }
        until(g, PhaseType.MAIN2, me);
        settle(g, r); // "at the beginning of your postcombat main phase"
        break;
      case "upkeep":
        g.getPhaseHandler().devModeSet(PhaseType.END_OF_TURN, op);
        until(g, PhaseType.MAIN1, me);
        settle(g, r); // Sagas, and "at the beginning of your main phase"
        break;
      case "end":
        g.getPhaseHandler().devModeSet(PhaseType.MAIN2, me);
        until(g, PhaseType.MAIN1, op);
        break;
      case "creature": case "land": {
        Card x = null;
        for (Card y : me.getCardsIn(event.equals("land") ? ZoneType.Library : ZoneType.Graveyard)) if (y.getName().equals(event.equals("land") ? "Forest" : "Runeclaw Bear")) x = y;
        enter(g, x, me);
        settle(g, r);
        break;
      }
      case "castcreature": castOther(g, r, me, "Craw Wurm"); break;
      case "castspell": castOther(g, r, me, "Divination"); break;
      case "opcast": castOther(g, r, op, "Divination"); break;
      case "mydies": case "opdies": {
        Card x = null;
        for (Player p : g.getPlayers()) for (Card y : p.getCardsIn(ZoneType.Battlefield)) if (y.getName().equals(event.equals("mydies") ? "Grizzly Bears" : "Hill Giant") && !y.isToken()) x = y;
        if (x == null) return null;
        run(g, r, x, op, "DB$ Destroy | Defined$ Self | NoRegen$ True");
        break;
      }
      case "gain": run(g, r, c, me, "DB$ GainLife | Defined$ You | LifeAmount$ 3"); break;
      case "lose": run(g, r, c, me, "DB$ LoseLife | Defined$ You | LifeAmount$ 3"); break;
      case "oplose": run(g, r, c, me, "DB$ LoseLife | Defined$ Opponent | LifeAmount$ 3"); break;
      case "draw": run(g, r, c, me, "DB$ Draw | Defined$ You | NumCards$ 1"); break;
      case "opdraw": run(g, r, c, me, "DB$ Draw | Defined$ Opponent | NumCards$ 1"); break;
      default: throw new Skip("unknown event " + event);
    }
    return table(g);
  }
  void castOther(Game g, Run r, Player p, String name) {
    Card h = null;
    for (Card x : p.getCardsIn(ZoneType.Hand)) if (x.getName().equals(name)) h = x;
    if (h == null) throw new Skip("empty hand");
    SpellAbility sa = h.getFirstSpellAbility();
    sa.setActivatingPlayer(p);
    h = g.getAction().moveToStack(h, sa);
    sa.setHostCard(h);
    g.copyLastState();
    g.getStack().add(sa);
    settle(g, r);
  }

  /** A static ability counts as seen when switching it off changes the table. */
  static void statics(Game g, Run r, Card c) {
    String before = table(g);
    for (StaticAbility s : c.getStaticAbilities()) {
      s.setSuppressed(true);
      g.getAction().checkStaticAbilities();
      r.seen.add((table(g).equals(before) ? "S- " : "S+ ") + key(s));
      s.setSuppressed(false);
      g.getAction().checkStaticAbilities();
    }
  }

  static final String[] SELF = {"enter", "dies", "attack", "upkeep", "end"};
  static final String[] OTHER = {"creature", "land", "castcreature", "castspell", "opcast", "mydies", "opdies", "gain", "lose", "oplose", "draw", "opdraw"};

  /** Parts of the card that no game has shown. */
  static Set<String> open(Card c, Map<String, Set<String>> firedIn, Set<String> seen, List<String> scenes) {
    Set<String> U = new TreeSet<>();
    if (c.hasAlternateState()) U.add("other side");
    for (Trigger t : c.getTriggers()) {
      Set<String> f = firedIn.get("T " + key(t));
      if (f == null) U.add("trigger never happened: " + t.getMode());
      else if (gated(t)) {
        boolean both = false;
        for (String x : f) for (String s : scenes) if (!f.contains(s + x.substring(1))) both = true;
        if (!both) U.add("trigger condition never failed: " + t.getMode());
      }
      SpellAbility s = t.ensureAbility();
      conditions(s, seen, U, "trigger");
    }
    for (SpellAbility a : c.getSpellAbilities()) {
      if (a.isManaAbility()) { if (!plainMana(a)) U.add("mana ability"); continue; }
      if (a.isActivatedAbility() && !seen.contains("A " + key(a))) U.add("ability never activated: " + a.getApi());
      conditions(a, seen, U, "ability");
    }
    for (StaticAbility s : c.getStaticAbilities()) {
      if (s.getKeyword() != null && SEEN_KW.contains(s.getKeyword().getKeyword())) continue; // shows as a keyword
      if (!seen.contains("S+ " + key(s))) U.add("static without a visible effect: " + s.getMode());
      else if (gated(s) && !seen.contains("S- " + key(s))) U.add("static condition never failed");
    }
    for (ReplacementEffect e : c.getReplacementEffects()) {
      String p = key(e);
      if (!(p.contains("ValidCard=Card.Self") && p.contains("Destination=Battlefield") && !gated(e) && !p.contains("Optional"))) U.add("replacement effect: " + e.getMode());
    }
    for (KeywordInterface k : c.getKeywords()) if (!SEEN_KW.contains(k.getKeyword()) && !k.hasTraits()) U.add("keyword " + k.getOriginal());
    return U;
  }
  static void conditions(SpellAbility a, Set<String> seen, Set<String> U, String what) {
    for (SpellAbility s = a; s != null; s = s.getSubAbility()) {
      String p = key(s);
      if (conditional(s)) {
        if (!seen.contains("C+ " + p)) U.add(what + " condition never held");
        else if (!seen.contains("C- " + p)) U.add(what + " condition never failed");
      }
      if (p.contains("UnlessCost=")) U.add(what + " with an unless cost");
      if (s.getApi() == ApiType.DelayedTrigger || s.getApi() == ApiType.Effect || s.getApi() == ApiType.Animate && p.contains("Duration=")) U.add(what + " with an effect that lasts");
    }
  }
  static boolean plainMana(SpellAbility a) { String c = a.getPayCosts().toSimpleString(); return a.getSubAbility() == null && a.getPayCosts().hasTapCost() && !gated(a) && !a.getOriginalMapParams().containsKey("Amount"); }

  static String q(String s) { return "\"" + s.replace("\\", "").replace("\"", "'").replace("\n", " ") + "\""; }

  String card(String name) {
    StringBuilder o = new StringBuilder();
    Set<String> seen = new HashSet<>(), problems = new TreeSet<>();
    Map<String, Set<String>> fired = new HashMap<>();
    List<String> scenes = new ArrayList<>(List.of("A", "B"));
    Run r0 = new Run(); r0.tested = name;
    Game g0 = table(r0);
    Card c0 = addCardToZone(name, g0.getPlayers().get(1), ZoneType.Hand);
    boolean spell = c0.isInstant() || c0.isSorcery(), other = false, gate = false;
    for (Trigger t : c0.getTriggers()) {
      gate |= gated(t);
      for (SpellAbility s = t.ensureAbility(); s != null; s = s.getSubAbility()) gate |= conditional(s);
      String m = t.getOriginalMapParams().toString();
      if (!m.contains("ValidCard=Card.Self") && !m.contains("Mode=Phase")) other = true;
    }
    for (SpellAbility a : c0.getSpellAbilities()) for (SpellAbility s = a; s != null; s = s.getSubAbility()) gate |= gated(s);
    for (StaticAbility s : c0.getStaticAbilities()) gate |= gated(s);
    if (gate) scenes.add("C");
    List<String> events = new ArrayList<>();
    if (spell) events.addAll(List.of("enter", "turn"));
    else {
      events.addAll(List.of(SELF));
      if (other) events.addAll(List.of(OTHER));
      int n = 0;
      for (SpellAbility a : c0.getSpellAbilities()) if (a.isActivatedAbility() && !a.isManaAbility() && a.getRestrictions().getZone() == ZoneType.Battlefield) n++;
      for (int i = 0; i < n; i++) events.add("act" + i);
    }
    if (!fromHand(c0).isEmpty()) events.add("hand");
    for (String ev : events) for (int sc = 0; sc < scenes.size(); sc++) {
      if (sc > 0 && ev.equals("turn") && !gate) continue;
      Set<String> wants = new LinkedHashSet<>(); wants.add(null);
      List<String[]> todo = new ArrayList<>(); todo.add(new String[]{null, "0"});
      int games = 0;
      for (int w = 0; w < todo.size() && games < 80; w++) {
        String want = todo.get(w)[0]; int mode = Integer.parseInt(todo.get(w)[1]);
        Map<String, Map<Integer, String>> out = new LinkedHashMap<>();
        Set<String> maybe = new HashSet<>();
        for (int v = 0; v < VARIANTS; v++) {
          Run r = new Run(); r.variant = v; r.scene = sc; r.want = want; r.mode = mode; r.tested = name;
          RUN.set(r);
          String res = null;
          try { res = play(table(r), r, name, ev); }
          catch (Skip e) { problems.add(ev + ": " + e.getMessage()); }
          games++;
          problems.addAll(r.problems);
          for (String s : r.seen) { seen.add(s); if (s.startsWith("T ")) fired.computeIfAbsent(s, k -> new HashSet<>()).add(scenes.get(sc) + " " + ev); }
          if (v == 0) {
            if (want == null && mode == 0) for (int m = 1; m < r.modes; m++) todo.add(new String[]{null, "" + m});
            if (want == null) { int n = 0; for (String t : r.all) if (!(r.picks.size() > 0 && r.picks.get(0).split("\\+")[0].equals(t)) && n++ < MAX_PICKS) todo.add(new String[]{t, "" + mode}); }
          }
          if (res == null) break;
          Collections.sort(r.costs);
          String k = scenes.get(sc) + "|" + ev + "|" + (r.modes > 0 ? r.chosen : "0") + "/" + r.modes + "|" + String.join(">", r.picks) + "|" + String.join("+", r.costs) + "|" + (w == 0 || want == null ? String.join(";", r.all) : "");
          out.computeIfAbsent(k, x -> new LinkedHashMap<>()).put(v, res);
          if (v == 2 && r.optional) maybe.add(k);
          if (r.asked == 0) break;
        }
        for (Map.Entry<String, Map<Integer, String>> e : out.entrySet()) {
          Map<Integer, String> m = e.getValue();
          o.append(o.length() > 0 ? "," : "").append(q(e.getKey())).append(":{");
          if (m.containsKey(1)) o.append("\"y\":").append(q(m.get(1))).append(",");
          if (m.containsKey(2) && maybe.contains(e.getKey())) o.append("\"n\":").append(q(m.get(2))).append(",");
          List<String> L = new ArrayList<>();
          for (String s : new LinkedHashSet<>(m.values())) L.add(q(s));
          o.append("\"all\":[").append(String.join(",", L)).append("]}");
        }
      }
    }
    Set<String> U = open(c0, fired, seen, scenes);
    if (spell) for (String s : problems) U.add(s);
    else for (String s : problems) if (s.contains("target")) U.add(s);
    List<String> UL = new ArrayList<>(), F = new ArrayList<>();
    for (String s : problems) if (s.contains("forced attacks") || s.startsWith("mode ")) U.add(s);
    for (String s : U) UL.add(q(s));
    return "{\"n\":" + q(name) + ",\"open\":[" + String.join(",", UL) + "],\"r\":{" + o + "}}";
  }

  /** Arguments: file with one card name per line, output file (one JSON object per line). */
  public static void main(String[] a) throws Exception {
    Referee r = new Referee();
    r.initializeModel();
    List<String> names = Files.readAllLines(Path.of(a[0]));
    long t = System.currentTimeMillis();
    PrintStream out = new PrintStream(new FileOutputStream(a[1]), false, "UTF-8");
    ExecutorService ex = Executors.newFixedThreadPool(Runtime.getRuntime().availableProcessors());
    List<Future<?>> F = new ArrayList<>();
    int[] n = {0};
    Set<String> done = ConcurrentHashMap.newKeySet();
    for (String name : names) F.add(ex.submit(() -> {
      String s;
      try { s = r.card(name); }
      catch (Throwable e) { StackTraceElement[] st = e.getStackTrace(); if (System.getenv("TRACE") != null) e.printStackTrace(); s = "{\"n\":" + q(name) + ",\"error\":" + q(e + (st.length > 0 ? " at " + st[0] : "")) + "}"; }
      if (done.add(name)) synchronized (out) { out.println(s); if (++n[0] % 1000 == 0) System.err.println(n[0] + " cards, " + (System.currentTimeMillis() - t) / 1000 + " s"); }
    }));
    for (int i = 0; i < F.size(); i++) try { F.get(i).get(60, TimeUnit.SECONDS); }
      catch (TimeoutException e) { F.get(i).cancel(true); if (done.add(names.get(i))) synchronized (out) { out.println("{\"n\":" + q(names.get(i)) + ",\"error\":\"timeout\"}"); } }
    synchronized (out) { out.flush(); }
    System.err.println(names.size() + " cards in " + (System.currentTimeMillis() - t) / 1000 + " s");
    System.exit(0);
  }
}
