import fs from 'node:fs';
const css=`
<style id="aichi-ui-refresh-v3-4-25">
.layout{grid-template-columns:minmax(0,1fr) minmax(360px,420px);gap:10px}
.side{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start}
.panel{padding:10px}
.panel h2{font-size:16px;line-height:1.4;margin-bottom:7px}
.panel .row>b{font-size:15px}
.caption{font-size:13px;line-height:1.55}
.dq-side-button{font-size:13px;line-height:1.4;padding:8px 7px;min-height:42px}
.hint{font-size:17px;line-height:1.55;padding:11px 17px}
.keyguide{display:none!important}
@media(max-width:950px){.layout{grid-template-columns:minmax(0,1fr)}.side{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:480px){.side{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.panel{padding:8px}.panel h2{font-size:15px}.panel .row>b{font-size:14px}.caption{font-size:13px}.dq-side-button{font-size:12px;padding:7px 6px;min-height:40px}.hint{font-size:16px;padding:10px 13px}}
</style>`;
for(const name of ['index.html','pc.html']){
 let s=fs.readFileSync(name,'utf8');
 if(!s.includes("PROFILE_VERSION='3.4.24'")||!s.includes('</head>'))throw Error('Unexpected source version: '+name);
 if(s.includes('aichi-ui-refresh-v3-4-25'))throw Error('UI refresh already applied: '+name);
 s=s.replace('</head>',css+'\n</head>').replaceAll('3.4.24','3.4.25');
 fs.writeFileSync(name,s,'utf8');
}
const p='school-update.json',u=JSON.parse(fs.readFileSync(p,'utf8'));
if(JSON.stringify(u.entries)!==JSON.stringify({'index.html':16,'pc.html':16}))throw Error('Unexpected update counter');
u.entries={'index.html':17,'pc.html':17};fs.writeFileSync(p,JSON.stringify(u),'utf8');
