// Deck files: every format is read into a list that parseDeck understands, and written back.
const E=require('../src/engine.js'),{DIO}=require('../src/deckio.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
const A=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,c?'':x);
const chk=(n,r,cmd,cnt,name)=>{const d=E.parseDeck(r.t);A(n,d.cmd[0]===cmd&&d.n===cnt&&!d.unknown.length&&(name==null||r.name===name),JSON.stringify({fmt:r.fmt,name:r.name,cmd:d.cmd,n:d.n,unk:d.unknown,t:r.t.slice(0,300)}))};
const filler=n=>Array.from({length:n},()=>['Swamp',1]);

// Cockatrice with the commander in the sideboard
chk('Cockatrice .cod, commander in sideboard',DIO.read(`<?xml version="1.0" encoding="UTF-8"?>
<cockatrice_deck version="1"><deckname>Zombies &amp; Friends</deckname><comments></comments>
<zone name="main"><card number="1" name="Sol Ring"/><card number="1" name="Lim-Dûl&apos;s Vault"/><card number="97" name="Swamp"/></zone>
<zone name="side"><card number="1" name="Zul Ashur, Lich Lord"/></zone></cockatrice_deck>`,'z.cod'),'Zul Ashur, Lich Lord',100,'Zombies & Friends');
// Cockatrice with a banner card inside the main deck
chk('Cockatrice .cod, banner card',DIO.read(`<cockatrice_deck version="1"><deckname>B</deckname><bannerCard providerId="x">Zul Ashur, Lich Lord</bannerCard>
<zone name="main"><card number="1" name="Zul Ashur, Lich Lord"/><card number="99" name="Swamp"/></zone></cockatrice_deck>`,'b.cod'),'Zul Ashur, Lich Lord',100);
// Arena / Moxfield text with set codes and foil markers
chk('Arena text with set codes',DIO.read(`Commander
1 Shilgengar, Sire of Famine (MH3) 110

Deck
1 Sol Ring (C21) 263 *F*
1 Malakir Rebirth // Malakir Mire (ZNR) 111
97 Swamp (SLD) 1`,'shil.txt'),'Shilgengar, Sire of Famine',100,'shil');
// MTGO: 99 cards, blank line, commander
chk('MTGO text, commander at the end',DIO.read(`1 Sol Ring
98 Swamp

1 Zul Ashur, Lich Lord`,'mtgo.txt'),'Zul Ashur, Lich Lord',100);
// Moxfield text with "About" block
chk('Moxfield text with About',DIO.read(`About
Name Lich Party

Commander
1 Zul Ashur, Lich Lord

Deck
1 Sol Ring
98 Swamp`),'Zul Ashur, Lich Lord',100,'Lich Party');
// Forge
chk('Forge .dck',DIO.read(`[metadata]
Name=Forge Zombies
[Commander]
1 Zul Ashur, Lich Lord|FDN
[Main]
1 Sol Ring|C21
98 Swamp|M21`,'f.dck'),'Zul Ashur, Lich Lord',100,'Forge Zombies');
// XMage
chk('XMage .dck',DIO.read(`NAME:X Zombies
1 [C21:263] Sol Ring
98 [M21:270] Swamp
SB: 1 [FDN:1] Zul Ashur, Lich Lord`,'x.dck'),'Zul Ashur, Lich Lord',100,'X Zombies');
// MTGO XML
chk('MTGO .dek',DIO.read(`<?xml version="1.0" encoding="utf-8"?><Deck xmlns:xsd="x"><NetDeckID>0</NetDeckID>
<Cards CatID="1" Quantity="1" Sideboard="false" Name="Sol Ring" /><Cards CatID="2" Quantity="98" Sideboard="false" Name="Swamp" />
<Cards CatID="3" Quantity="1" Sideboard="true" Name="Zul Ashur, Lich Lord" /></Deck>`,'m.dek'),'Zul Ashur, Lich Lord',100);
// CSV (Archidekt style, quoted names with commas)
chk('CSV with categories',DIO.read(`Quantity,Name,Categories
1,"Zul Ashur, Lich Lord",Commander
1,Sol Ring,Ramp
98,Swamp,Land
1,Duress,Sideboard`,'a.csv'),'Zul Ashur, Lich Lord',100);
// Moxfield JSON (v3)
chk('Moxfield JSON',DIO.read(JSON.stringify({name:'Mox',boards:{commanders:{cards:{a:{quantity:1,card:{name:'Zul Ashur, Lich Lord'}}}},mainboard:{cards:{b:{quantity:1,card:{name:'Sol Ring'}},c:{quantity:98,card:{name:'Swamp'}}}},sideboard:{cards:{d:{quantity:1,card:{name:'Duress'}}}}}}),'m.json'),'Zul Ashur, Lich Lord',100,'Mox');
// Archidekt JSON
chk('Archidekt JSON',DIO.read(JSON.stringify({name:'Ark',categories:[{name:'Commander',isPremier:true},{name:'Maybeboard',includedInDeck:false}],cards:[{quantity:1,categories:['Commander'],card:{oracleCard:{name:'Zul Ashur, Lich Lord'}}},{quantity:99,categories:['Land'],card:{oracleCard:{name:'Swamp'}}},{quantity:1,categories:['Maybeboard'],card:{oracleCard:{name:'Duress'}}}]})),'Zul Ashur, Lich Lord',100,'Ark');
// MTGJSON
chk('MTGJSON',DIO.read(JSON.stringify({data:{name:'Precon',commander:[{name:'Zul Ashur, Lich Lord',count:1}],mainBoard:[{name:'Swamp',count:99}]}})),'Zul Ashur, Lich Lord',100,'Precon');

// writing and reading back gives the same deck
const d={cmd:['Zul Ashur, Lich Lord'],cards:[['Sol Ring',1],['Lim-Dûl\'s Vault',1],['Swamp',97]]};
for(const k of Object.keys(DIO.FMT))chk('round trip '+k,DIO.read(DIO.write(d,'Round <trip> & back',k),DIO.fileName('Round trip',k)),'Zul Ashur, Lich Lord',100,k==='txt'?'Round trip':'Round <trip> & back');
A('file names are safe',DIO.fileName('a/b:c*?','cod')==='abc.cod');
