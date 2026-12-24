import fs from 'node:fs';
const common="townResidentDecoration(c,x,y,n);if(labels)label(c,n.name,x+8,y-7)";
const moveOld="n._residentStep={fromX,fromY,start:now,end:now+300,direction:q.d};";
const moveNew=moveOld+"n._residentFacing=q.d;";
const clean=`<script>
function townResidentDecoration(c,x,y,n,now=performance.now()){
 const list=RES_TOWNS.get(data.town)||[];
 const seed=String(n.name||n.type||'resident').split('').reduce((a,ch)=>a+ch.charCodeAt(0),0);
 const r=list[seed%Math.max(1,list.length)];if(!r)return;
 let d=Number.isInteger(n._residentStep?.direction)?n._residentStep.direction:Number.isInteger(n._residentFacing)?n._residentFacing:(seed>>2)%4;
 if(!Number.isInteger(n._residentFacing))n._residentFacing=d;
 const frame=n._residentStep&&now<n._residentStep.end?Math.floor(now/95)%3:((Math.floor(now/900)+(seed%7))%9===0?1:0);
 townResidentBlit(c,x,y,n,r,d,frame,now);
}
function resDraw(c,x,y,n,now=performance.now()){
 const r=RES_BY.get(n.rid);if(!r)return;
 const seed=parseInt(String(r.id).slice(-1),10)||0;
 let direction=Number.isInteger(n._residentStep?.direction)?n._residentStep.direction:Number.isInteger(n._residentFacing)?n._residentFacing:(n.x<10?1:n.x>20?2:0);
 const frame=n._residentStep&&now<n._residentStep.end?Math.floor(now/95)%3:((Math.floor(now/760)+seed)%6===0?1:0);
 townResidentBlit(c,x,y,n,r,direction,frame,now);
}
function pubDraw(c,x,y,n){townResidentDecoration(c,x,y,n)}
function futureDraw(c,x,y,n){townResidentDecoration(c,x,y,n)}
function town34DrawSign(c,x,y,n){townResidentDecoration(c,x,y,n)}
</script>`;
for(const file of ['index.html','pc.html']){
 let src=fs.readFileSync(file,'utf8');
 let c=src.split(common).length-1;if(c!==1)throw new Error(file+': expected one town point label, found '+c);
 src=src.replace(common,'townResidentDecoration(c,x,y,n)');
 c=src.split(moveOld).length-1;if(c!==1)throw new Error(file+': expected one resident step assignment, found '+c);
 src=src.replace(moveOld,moveNew);
 const at=src.lastIndexOf('</body>');if(at<0)throw new Error(file+': missing body');
 src=src.slice(0,at)+clean+'\n'+src.slice(at);
 fs.writeFileSync(file,src);
}
const meta=JSON.parse(fs.readFileSync('school-update.json','utf8'));
for(const file of ['index.html','pc.html'])meta.entries[file]=34;
fs.writeFileSync('school-update.json',JSON.stringify(meta)+'\n');
