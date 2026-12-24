import fs from 'node:fs';
function replaceExactlyOnce(src,oldText,newText,label){
 const count=src.split(oldText).length-1;
 if(count!==1)throw new Error(label+': expected 1 match, found '+count);
 return src.replace(oldText,newText);
}
const helper=`<script>
function townResidentOccupies(n,x,y,now=performance.now()){
 return n.x===x&&n.y===y||!!(n._residentStep&&now<n._residentStep.end&&n._residentStep.fromX===x&&n._residentStep.fromY===y)
}
</script>`;
for(const file of ['index.html','pc.html']){
 let src=fs.readFileSync(file,'utf8');
 src=replaceExactlyOnce(src,'m.points.some(n=>n.x===q.x&&n.y===q.y)','m.points.some(n=>townResidentOccupies(n,q.x,q.y))',file+' follower collision');
 src=replaceExactlyOnce(src,'m.points.some(n=>n.x===x&&n.y===y)','m.points.some(n=>townResidentOccupies(n,x,y))',file+' player collision');
 const at=src.lastIndexOf('</body>');if(at<0)throw new Error(file+': missing body');
 src=src.slice(0,at)+helper+'\n'+src.slice(at);
 fs.writeFileSync(file,src)
}
const meta=JSON.parse(fs.readFileSync('school-update.json','utf8'));
for(const file of ['index.html','pc.html'])meta.entries[file]=31;
fs.writeFileSync('school-update.json',JSON.stringify(meta)+'\n');
