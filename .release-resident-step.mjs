import fs from 'node:fs';
const paths=['index.html','pc.html'];
const movementScript = `<script>
const TOWN_RESIDENT_MOVE_TYPES=new Set(['resident','publicHub','futureOffice','town34','guide','development','logistics','heritage','job','local','boat']);
function townResidentHasMotion(now=performance.now()){
 if(data.scene!=='town')return false;
 const map=buildTown(byName.get(data.town));
 return map.points.some(n=>n._residentStep&&now<n._residentStep.end);
}
function townResidentStepOffset(n,now=performance.now()){
 const s=n._residentStep;if(!s)return {x:0,y:0};
 const p=Math.max(0,Math.min(1,(now-s.start)/Math.max(1,s.end-s.start)));
 if(p>=1){delete n._residentStep;return {x:0,y:0}}
 return {x:(s.fromX-n.x)*ts*(1-p),y:(s.fromY-n.y)*ts*(1-p)};
}
function townResidentMovementTick(now=performance.now()){
 if(data.scene!=='town'||modal||profileOpen||classroomLocked||mobTrip()||partyMotion||held.size||pendingMoves.length)return;
 const map=buildTown(byName.get(data.town));if(!map)return;
 const people=map.points.filter(n=>TOWN_RESIDENT_MOVE_TYPES.has(n.type));
 const player=data.lpos,follow=data.follower&&data.follower.scene==='town'?data.follower:null;
 for(const n of people){
  if(n._residentStep&&now<n._residentStep.end)continue;
  if(n._residentStep)delete n._residentStep;
  if(!Number.isFinite(n._residentNext)){n._residentNext=now+900+Math.random()*3800;continue}
  if(now<n._residentNext)continue;
  const dirs=[{dx:0,dy:-1,d:3},{dx:1,dy:0,d:2},{dx:0,dy:1,d:0},{dx:-1,dy:0,d:1}];
  for(let j=dirs.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[dirs[j],dirs[k]]=[dirs[k],dirs[j]]}
  const options=dirs.filter(q=>{
   const x=n.x+q.dx,y=n.y+q.dy,k=townTile(map,x,y);
   if(![1,2,8].includes(k)||x===player.x&&y===player.y||follow&&x===follow.x&&y===follow.y)return false;
   return !map.points.some(p=>p!==n&&(p.x===x&&p.y===y||p._residentStep&&p._residentStep.fromX===x&&p._residentStep.fromY===y&&now<p._residentStep.end));
  });
  const q=options[0];
  if(!q){n._residentNext=now+700+Math.random()*1300;continue}
  const fromX=n.x,fromY=n.y;
  n.x+=q.dx;n.y+=q.dy;
  n._residentStep={fromX,fromY,start:now,end:now+300,direction:q.d};
  n._residentNext=now+1700+Math.random()*3700;
  sceneryKey='';
 }
 if(townResidentHasMotion(now))sceneryKey='';
}
function townResidentBlit(c,x,y,n,r,d,frame,now=performance.now()){
 const o=townResidentStepOffset(n,now),px=x+o.x,py=y+o.y,m=heroScale(),rs=renderScale;
 rect(c,px+3,py+14,10,2,'#354a3a77');
 pixelBlit(c,resModernSprite(r,d,frame),px+8-24*m/rs,py+15.5-45*m/rs,m);
}
function resDraw(c,x,y,n,now=performance.now()){
 const r=RES_BY.get(n.rid);if(!r)return;
 const distance=near(n,data.lpos),dx=data.lpos.x-n.x,dy=data.lpos.y-n.y;
 let direction=n._residentStep?n._residentStep.direction:(n.x<10?1:n.x>20?2:0);
 if(!n._residentStep&&distance<=4)direction=Math.abs(dx)>Math.abs(dy)?(dx>0?1:2):(dy>0?0:3);
 const seed=parseInt(String(r.id).slice(-1),10)||0;
 const frame=n._residentStep&&now<n._residentStep.end?Math.floor(now/95)%3:(distance<=4?Math.floor(now/220)%3:((Math.floor(now/760)+seed)%6===0?1:0));
 townResidentBlit(c,x,y,n,r,direction,frame,now);
 if(labels&&near(n,data.lpos)<=3)label(c,r.name,x+8,y-8)
}
function townResidentDecoration(c,x,y,n,now=performance.now()){
 const list=RES_TOWNS.get(data.town)||[];
 const seed=String(n.name||n.type||'resident').split('').reduce((a,ch)=>a+ch.charCodeAt(0),0);
 const r=list[seed%Math.max(1,list.length)];if(!r)return;
 const dist=near(n,data.lpos),dx=data.lpos.x-n.x,dy=data.lpos.y-n.y;
 let d=n._residentStep?n._residentStep.direction:(seed>>2)%4;
 if(!n._residentStep&&dist<=4)d=Math.abs(dx)>Math.abs(dy)?(dx>0?1:2):(dy>0?0:3);
 const frame=n._residentStep&&now<n._residentStep.end?Math.floor(now/95)%3:((Math.floor(now/900)+(seed%7))%9===0?1:0);
 townResidentBlit(c,x,y,n,r,d,frame,now);
}
function pubDraw(c,x,y,n){
 townResidentDecoration(c,x,y,n);
 if(labels&&near(n,data.lpos)<=3)label(c,n.name,x+8,y-8)
}
function futureDraw(c,x,y,n){
 townResidentDecoration(c,x,y,n);
 if(labels&&near(n,data.lpos)<=3)label(c,n.name,x+8,y-8)
}
</script>`;
function replaceOne(src,pattern,replacement,label){const m=[...src.matchAll(pattern)];if(m.length!==1)throw Error(label+': expected 1, found '+m.length);return src.replace(pattern,replacement)}
for(const file of paths){
 let src=fs.readFileSync(file,'utf8');
 src=replaceOne(src,/if\(mobTrip\(\)\)\{mobTick\(t\);requestAnimationFrame\(loop\);return\}\s+let finished=false;/,"if(mobTrip()){mobTick(t);requestAnimationFrame(loop);return}\n townResidentMovementTick(t);\n let finished=false;",file+' loop');
 src=replaceOne(src,/RES_IDLE_DRAW_AT=t\+240;/,"RES_IDLE_DRAW_AT=t+(townResidentHasMotion(t)?80:240);",file+' redraw');
 const at=src.lastIndexOf('</body>');if(at<0)throw Error(file+': missing body');
 src=src.slice(0,at)+movementScript+'\n'+src.slice(at);
 fs.writeFileSync(file,src);
}
const meta=JSON.parse(fs.readFileSync('school-update.json','utf8'));
for(const file of paths)meta.entries[file]=30;
fs.writeFileSync('school-update.json',JSON.stringify(meta)+'\n');
