// measures how far every figure reaches, writes src/box.js
const {chromium}=require('../test/pw.cjs'),fs=require('fs'),D=__dirname+'/../src/';
(async()=>{const js=['pen.js','pixel.js','grid.js','soul.js','eldrazi.js','figures.js','cast.js','cast3.js','cast4.js','cast5.js','cast2.js','solid.js','human.js','looks.js','folk.js','cast6.js','cast7.js','hands.js','beasts.js','beasts2.js'].filter(f=>fs.existsSync(D+f)).map(f=>fs.readFileSync(D+f,'utf8')).join('\n');const b=await chromium.launch();
const run=async m=>{const pg=await b.newPage();pg.on('pageerror',e=>console.log('ERR',e.message));await pg.setContent('<p>');return pg.evaluate(({js,m})=>{(0,eval)(js+';globalThis.FIG=FIG;globalThis.Grid=Grid;globalThis.figure=figure');const O={},S=130,Y0=195;
for(const k of Object.keys(FIG).filter((k,i)=>FIG[k]&&i%4===m)){let l=0,r=0,u=0,d=0,calm;const Z=[];
// at rest, on foot, a blow, the habit
for(const [w,n] of [[0,10],[1,12],[2,16],[3,16]])for(let i=0;i<n;i++){if(w===2&&!calm)calm=[l,r,u,d];const g=new Grid(S*2,S*2,S,Y0,1,w===2?0:i/n,w===1?1:0,0,w===2?i/15:-1,k);g.qk=w===3?i/15:-1;try{FIG[k][2](g)}catch(e){throw new Error(k+' '+e.message)}
for(const [X,Y,R] of g.lights)Z.push([X,Y,Math.min(R,9)]);for(const [,X,Y,,R] of g.arcs){r=Math.max(r,X-S+R);u=Math.max(u,Y0-Y+R*.9)}
for(let y=0;y<g.H;y++)for(let x=0;x<g.W;x++)if(g.M[y*g.W+x]){l=Math.max(l,S-x);r=Math.max(r,x-S+1);u=Math.max(u,Y0-y);d=Math.max(d,y-Y0+1)}}
for(const [X,Y,R] of Z){const a=X-S,b=Y-Y0;l=Math.max(l,R-a);r=Math.max(r,a+R);u=Math.max(u,R-b);if(b+R>d)d=Math.min(8,b+R)}
O[k]=[...calm,l,r,u*1.06,d].map(v=>Math.ceil(v+1))}return O},{js,m})};
const A=Object.assign({},...await Promise.all([0,1,2,3].map(run)));fs.writeFileSync(D+'box.js','// made by a script: how far each figure reaches from the point on the ground (left, right, up, down)\nconst BOX = '+JSON.stringify(A)+';\n');
console.log(Object.keys(A).length,'figures; largest',Object.entries(A).sort((a,b)=>b[1][2]-a[1][2]).slice(0,5).map(x=>x.join(' ')).join(' | '));await b.close()})()
