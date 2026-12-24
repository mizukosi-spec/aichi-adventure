import fs from 'node:fs';
function exact(src,oldText,newText,label){const n=src.split(oldText).length-1;if(n!==1)throw Error(label+': expected one match, found '+n);return src.replace(oldText,newText)}
const housing=`function townResidentialPlan(t,map){
 const homes=map.buildings.filter(b=>b.name==='民家');
 map.buildings=map.buildings.filter(b=>b.name!=='民家');
 for(const b of homes)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
  if(x<map.tw&&y<map.th&&map.grid[y*map.tw+x]===9)map.grid[y*map.tw+x]=1;
  if(map.surface&&x<map.tw&&y<map.th)map.surface[y*map.tw+x]=0;
 }
 const population=Number(FUTURE_DATA.population[t.name]?.[1]||0);
 const desired=Math.max(1,Math.round(population/5000));
 const maxX=Math.min(30,TOWN34_OLD||31),maxY=Math.min(22,map.th-1),candidates=[];
 for(let y=2;y<maxY-1;y++)for(let x=2;x<maxX-1;x++){
  const cells=[[x,y],[x+1,y],[x,y+1],[x+1,y+1]];
  const kinds=cells.map(([cx,cy])=>map.grid[cy*map.tw+cx]);
  if(!kinds.every(k=>[1,2,8].includes(k)))continue;
  if([map.spawn,map.exit].some(p=>p&&p.x>=x&&p.x<=x+1&&p.y>=y&&p.y<=y+1))continue;
  const pointPenalty=map.points.reduce((sum,p)=>sum+(p.x>=x&&p.x<=x+1&&p.y>=y&&p.y<=y+1?1:0),0);
  const roadCount=kinds.filter(k=>k===8).length;
  const distance=Math.abs(x+1-15)+Math.abs(y+1-11);
  const jitter=rand(x,y,Number(t.code)||0);
  candidates.push({x,y,cells,pointPenalty,roadCount,distance,jitter});
 }
 const byScore=(a,b)=>a.pointPenalty-b.pointPenalty||a.roadCount-b.roadCount||a.distance-b.distance||a.jitter-b.jitter;
 const orders=[
  (a,b)=>a.y-b.y||a.x-b.x,(a,b)=>a.y-b.y||b.x-a.x,
  (a,b)=>b.y-a.y||a.x-b.x,(a,b)=>b.y-a.y||b.x-a.x,
  (a,b)=>a.x-b.x||a.y-b.y,(a,b)=>a.x-b.x||b.y-a.y,
  (a,b)=>b.x-a.x||a.y-b.y,(a,b)=>b.x-a.x||b.y-a.y,
  byScore,(a,b)=>a.roadCount-b.roadCount||a.pointPenalty-b.pointPenalty||b.distance-a.distance||a.jitter-b.jitter
 ];
 let best=[];
 for(const order of orders){
  const used=new Set(),packed=[];
  for(const slot of [...candidates].sort(order)){
   if(slot.cells.some(([x,y])=>used.has(y*map.tw+x)))continue;
   packed.push(slot);for(const [x,y] of slot.cells)used.add(y*map.tw+x);
  }
  const total=packed.reduce((s,p)=>s+p.pointPenalty*10000+p.roadCount*100+p.distance,0);
  const bestTotal=best.reduce((s,p)=>s+p.pointPenalty*10000+p.roadCount*100+p.distance,0);
  if(packed.length>best.length||packed.length===best.length&&total<bestTotal)best=packed;
 }
 best.sort(byScore);
 map.residentialHouses=best.slice(0,Math.min(desired,best.length)).map(p=>({x:p.x,y:p.y,assetSeed:p.jitter}));
 map.residentialPopulation=population;
 map.residentialTarget=desired;
 map.residentialLimited=map.residentialHouses.length<desired;
}
function townResidentialDraw(c,map,ox,oy){
 if(!map.residentialHouses?.length)return;
 const theme=map.town34?.p?.theme||'urban',code=Number(byName.get(data.town)?.code)||0;
 for(const h of map.residentialHouses){
  const asset=renewalReady?renewalHouse(h.assetSeed,theme):(h.assetSeed>.5?'houseBlue':'houseGold');
  fitAsset(c,asset,(h.x-ox)*ts,(h.y-oy)*ts,2*ts,2*ts);
 }
}`;
for(const file of ['index.html','pc.html']){
 let src=fs.readFileSync(file,'utf8');
 src=exact(src,'function buildTown(t){',housing+'\nfunction buildTown(t){',file+' plan insertion');
 src=exact(src,'town34Expand(t,result);lm341Expand(t,result);townCache.set(t.name,result);return result;','town34Expand(t,result);lm341Expand(t,result);townResidentialPlan(t,result);townCache.set(t.name,result);return result;',file+' plan call');
 src=exact(src,'town34DrawDecor(c,map,ox,oy);','town34DrawDecor(c,map,ox,oy);townResidentialDraw(c,map,ox,oy);',file+' draw call');
 src=src.replaceAll('Ver.3.4.40','Ver.3.4.43');
 fs.writeFileSync(file,src);
}
const meta=JSON.parse(fs.readFileSync('school-update.json','utf8'));
for(const file of ['index.html','pc.html'])meta.entries[file]=35;
fs.writeFileSync('school-update.json',JSON.stringify(meta)+'\n');
