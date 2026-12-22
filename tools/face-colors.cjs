// Regenerate the face colour overrides from the same Forge folder as extract.py.
// node tools/face-colors.cjs <forge checkout> (snapshot 0a1e23d1)
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(process.argv[2],'forge-gui/res/cardsfolder');
const rows=new Map(fs.readFileSync('src/raw.txt','utf8').split('\n===\n')[0].split('\n').map(l=>{
  const [n,cost='']=l.split('\t');return [n.replace(/^>/,''),cost];
}));
const colors=new Map(),prepareFaces=new Map();
for(const name of fs.readdirSync(dir,{recursive:true}).sort()){
  if(!name.endsWith('.txt'))continue;
  const data=fs.readFileSync(path.join(dir,name),'utf8').replace(/\r/g,'');
  const front=data.match(/^Name:(.+)$/m)?.[1]?.trim(),linked=data.match(/^CopyFaceFrom:(.+)$/m)?.[1]?.trim();
  if(rows.has(front)&&linked&&/^AlternateMode:Prepare$/m.test(data))prepareFaces.set(front,linked);
  for(const s of data.split(/^ALTERNATE$/m)){
    const n=s.match(/^Name:(.+)$/m)?.[1]?.trim();
    if(!rows.has(n))continue;
    const indicator=s.match(/^Colors:(.+)$/mi)?.[1].toLowerCase().split(',').map(x=>x.trim());
    if(/^K:Devoid\s*$/mi.test(s))colors.set(n,'-');
    else if(indicator&&indicator.every(x=>['white','blue','black','red','green','colorless'].includes(x)))
      colors.set(n,['white','blue','black','red','green'].map((x,i)=>indicator.includes(x)?'WUBRG'[i]:'').join('')||'-');
  }
}
fs.writeFileSync('src/face-colors.json',JSON.stringify(Object.fromEntries([...colors].sort()),null,2)+'\n');
fs.writeFileSync('src/prepare-faces.json',JSON.stringify(Object.fromEntries([...prepareFaces].sort()),null,2)+'\n');
console.log(prepareFaces.size,'prepared spells');
console.log(colors.size,'face colour overrides');
