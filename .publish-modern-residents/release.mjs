import fs from 'node:fs';
const atlas=fs.readFileSync('.publish-modern-residents/ModernResidents.png').toString('base64');
const wrapper=`
const RES_MODERN_SHEET=new Image(),RES_MODERN_CACHE=new Map();let RES_IDLE_DRAW_AT=0;
RES_MODERN_SHEET.src='data:image/png;base64,${atlas}';
function resModernType(r){
 if(r.kind===0){if(r.style==='factory')return 2;if(['craft','food'].includes(r.style))return 5;if(r.style==='service')return 0;return 1}
 if(r.kind===1)return 4;
 const code=Number(byName.get(r.town)?.code)||0;return [3,0,6,7,5][Math.abs(code)%5];
}
function resModernSprite(r,d=0,f=0){
 if(!RES_MODERN_SHEET.complete||!RES_MODERN_SHEET.naturalWidth)return resSprite(r);
 const type=resModernType(r),key=type+':'+d+':'+f;if(RES_MODERN_CACHE.has(key))return RES_MODERN_CACHE.get(key);
 const cv=document.createElement('canvas');cv.width=cv.height=48;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
 c.drawImage(RES_MODERN_SHEET,(d*3+f)*48,type*48,48,48,0,0,48,48);RES_MODERN_CACHE.set(key,cv);return cv;
}
`;
const newDraw=`function resDraw(c,x,y,n,now=performance.now()){
 const r=RES_BY.get(n.rid);if(!r)return;
 const distance=near(n,data.lpos),dx=data.lpos.x-n.x,dy=data.lpos.y-n.y;
 let direction=n.x<10?1:n.x>20?2:0;
 if(distance<=4)direction=Math.abs(dx)>Math.abs(dy)?(dx>0?1:2):(dy>0?0:3);
 const seed=parseInt(String(r.id).slice(-1),10)||0;
 const frame=distance<=4?Math.floor(now/220)%3:((Math.floor(now/760)+seed)%6===0?1:0);
 const mult=Math.max(1,Math.floor(tilePixels/48)),size=48*mult/renderScale;
 pixelBlit(c,resModernSprite(r,direction,frame),x+8-size/2,y+16-size,mult);
 const state=resRec(r);
 rect(c,x+4,y-6,8,7,'#30433e');rect(c,x+5,y-5,6,5,state.done?'#8ec57a':state.met?'#e7dca3':'#f7d078');
 if(state.done){rect(c,x+6,y-3,1,2,'#2d593c');rect(c,x+7,y-2,1,1,'#2d593c');rect(c,x+8,y-4,1,2,'#2d593c');rect(c,x+9,y-5,1,2,'#2d593c')}
 else if(state.met){for(let i=0;i<3;i++)rect(c,x+5+i*2,y-2,1,1,'#5a5242')}
 else{rect(c,x+7,y-5,2,3,'#6b462f');rect(c,x+7,y-1,2,1,'#6b462f')}
 if(labels&&near(n,data.lpos)<=3)label(c,r.name,x+8,y-8)
}`;
const loopPattern=/else if\(finished\|\|walkFrame&&t>=walkingUntil\)\{walkFrame=0;drawMap\(t\)\}\s+requestAnimationFrame\(loop\)/;
const loopReplacement="else if(finished||walkFrame&&t>=walkingUntil){walkFrame=0;drawMap(t)} if(data.scene==='town'&&!modal&&t>=RES_IDLE_DRAW_AT){RES_IDLE_DRAW_AT=t+240;if(!partyMotion&&!held.size&&!pendingMoves.length)drawMap(t)} requestAnimationFrame(loop)";
for(const name of ['index.html','pc.html']){
 let s=fs.readFileSync(name,'utf8');
 if(!s.includes("PROFILE_VERSION='3.4.23'")||!s.includes('function resSprite(r){'))throw Error('Unexpected source version or resident anchor: '+name);
 const point=s.indexOf('function resPoints(t){');if(point<0||s.indexOf('function resPoints(t){',point+1)>=0)throw Error('resPoints anchor count: '+name);
 s=s.slice(0,point)+wrapper+'\n'+s.slice(point);
 const a=s.indexOf('function resDraw(c,x,y,n){'),b=s.indexOf('let resCursor=',a);if(a<0||b<0)throw Error('resDraw anchor missing: '+name);
 s=s.slice(0,a)+newDraw+' '+s.slice(b);
 const matches=s.match(loopPattern);if(!matches||matches.length!==1)throw Error('animation loop anchor count: '+name);
 s=s.replace(loopPattern,loopReplacement).replaceAll('3.4.23','3.4.24');
 fs.writeFileSync(name,s,'utf8');
}
const updatePath='school-update.json',update=JSON.parse(fs.readFileSync(updatePath,'utf8'));
if(JSON.stringify(update.entries)!==JSON.stringify({'index.html':15,'pc.html':15}))throw Error('Unexpected update counter');
update.entries={'index.html':16,'pc.html':16};fs.writeFileSync(updatePath,JSON.stringify(update),'utf8');
