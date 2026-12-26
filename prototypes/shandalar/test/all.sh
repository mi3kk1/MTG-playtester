#!/bin/bash
# Every test, three at a time, about 40 minutes on four cores: bash test/all.sh   (first: node build.mjs)
# Prints one line for each test; the whole output is in /tmp/shandalar/r. Some scripts end with code 0 although a check failed, so the text counts as well.
cd "$(dirname "$0")/.." && mkdir -p /tmp/shandalar/r /tmp/shandalar/shots
r(){ n=$1; shift; timeout 560 "$@" > /tmp/shandalar/r/$n 2>&1 < /dev/null; c=$?; [ $c = 0 ] && ! grep -Eq '^FAIL|[1-9][0-9]* FAILED' /tmp/shandalar/r/$n && w=ok || w=FAILED; echo "$w $n $(tail -n1 /tmp/shandalar/r/$n | cut -c1-120)"; [ "$w" = ok ]; }; export -f r
{ echo "camp node test/camp.cjs"
  echo "camph node test/camp.cjs hard"
  echo "play node test/play.cjs /tmp/shandalar/shots"
  for s in innistrad ravnica zendikar phyrexia; do echo "story_$s node test/story.cjs $s"
  done
  for s in shandalar zendikar ravnica innistrad phyrexia; do echo "ev1_$s node test/events.cjs $s road"
  echo "ev2_$s node test/events.cjs $s gifts"
  echo "hero_$s node test/hero.cjs $s"
  echo "lore_$s node test/lore.cjs $s"
  done
  echo "layout node test/layout.cjs"
  echo "ph1 node test/phone.cjs 390 844"
  echo "ph2 node test/phone.cjs 844 390"
  for t in phases walkers fates factions vaults pictures; do echo "$t node test/$t.cjs"
  done
  echo "cards node test/cards.test.js"
  echo "journey node test/journey.cjs"
  echo "saves node test/saves.cjs"
  echo "savesde node test/saves.cjs de"
  echo "dungeon node test/dungeon.test.js"
  echo "world node test/world.test.js"
  for s in ravnica innistrad phyrexia; do echo "echo_$s node test/echo.cjs $s"
  done
  for s in shandalar zendikar ravnica innistrad phyrexia; do echo "deepw_$s node test/deep.cjs $s ways"
  echo "deepr_$s node test/deep.cjs $s rooms"
  done
  for s in shandalar zendikar ravnica innistrad phyrexia; do echo "gear_$s node test/gear.cjs $s"
  echo "home_$s node test/home.cjs $s"
  done
  echo "start node test/start.cjs"
  echo "hin node test/haps.cjs innistrad a"
  for s in shandalar zendikar ravnica innistrad phyrexia; do echo "oat_$s node test/oaths.cjs $s table"
  echo "oar_$s node test/oaths.cjs $s road"
  done
} | xargs -P 3 -I{} bash -c 'r {}'
