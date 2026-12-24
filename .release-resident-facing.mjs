import fs from 'node:fs';
const oldText="const dirs=[{dx:0,dy:-1,d:3},{dx:1,dy:0,d:2},{dx:0,dy:1,d:0},{dx:-1,dy:0,d:1}];";
const newText="const dirs=[{dx:0,dy:-1,d:3},{dx:1,dy:0,d:1},{dx:0,dy:1,d:0},{dx:-1,dy:0,d:2}];";
for(const file of ['index.html','pc.html']){
 let src=fs.readFileSync(file,'utf8'),count=src.split(oldText).length-1;
 if(count!==1)throw new Error(file+': expected one direction table, found '+count);
 src=src.replace(oldText,newText);
 if(!src.includes(newText))throw new Error(file+': direction table validation failed');
 fs.writeFileSync(file,src);
}
const meta=JSON.parse(fs.readFileSync('school-update.json','utf8'));
for(const file of ['index.html','pc.html'])meta.entries[file]=33;
fs.writeFileSync('school-update.json',JSON.stringify(meta)+'\n');
