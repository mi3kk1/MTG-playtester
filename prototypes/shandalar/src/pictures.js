// Card pictures: the engine shows ordinary printings (its ids.bin). For the few cards and tokens without one it asks
// Scryfall, which picks any printing. Here that question is never sent: the table draws those cards itself.
let picturesOn = false;
function ownPictures() {
  if (picturesOn) return;
  picturesOn = true;
  for (const k of Object.keys(IMG)) delete IMG[k]; // links to any printing, saved earlier
  noI.has = n => !direct(n);
}
