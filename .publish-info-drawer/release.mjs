import fs from 'node:fs';
const css=`
<style id="aichi-info-drawer-v3-4-26">
.layout{grid-template-columns:minmax(0,1fr)!important}
.fieldpanel{min-width:0;width:100%}
.info-drawer-toggle{position:relative;z-index:92;flex:0 0 auto;min-width:76px;min-height:42px;padding:7px 11px;border:2px solid #f2dfa7;background:#c9b678;color:#20382b;font-size:14px;font-weight:800;white-space:nowrap;box-shadow:2px 2px 0 #0c1d19}
.info-drawer-backdrop{position:fixed;inset:0;z-index:90;background:rgba(5,12,10,.64);opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s}
.side{position:fixed!important;top:0;right:0;bottom:0;z-index:91;width:min(480px,94vw);height:100vh;height:100dvh;max-height:100dvh;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;display:grid!important;grid-template-columns:1fr!important;align-content:start;gap:10px;padding:16px;background:#182b2a;border:0;border-left:3px solid #b6a36a;box-shadow:-10px 0 30px #0008;transform:translateX(105%);visibility:hidden;pointer-events:none;transition:transform .24s ease,visibility .24s ease}
.side .info-drawer-title{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
body.info-drawer-open{overflow:hidden}
body.info-drawer-open .info-drawer-backdrop{opacity:1;visibility:visible}
body.info-drawer-open .side{transform:translateX(0);visibility:visible;pointer-events:auto}
.info-drawer-toggle:focus-visible{outline:3px solid #f7e2a8;outline-offset:2px}
@media(max-width:560px){.side{width:min(430px,96vw);padding:12px}.info-drawer-toggle{min-width:68px;padding:7px 8px;font-size:13px}}
</style>`;
const drawerJS=`
const infoDrawerToggle=$('infoDrawerToggle'),infoDrawerBackdrop=$('infoDrawerBackdrop'),infoDrawer=$('infoDrawer');
function setInfoDrawer(open){
 document.body.classList.toggle('info-drawer-open',open);
 infoDrawerToggle.setAttribute('aria-expanded',open?'true':'false');
 infoDrawerToggle.setAttribute('aria-label',open?'情報パネルを閉じる':'情報パネルを開く');
 if(open)infoDrawer.focus({preventScroll:true});else infoDrawerToggle.focus({preventScroll:true});
}
infoDrawerToggle.addEventListener('click',()=>setInfoDrawer(!document.body.classList.contains('info-drawer-open')));
infoDrawerBackdrop.addEventListener('click',()=>setInfoDrawer(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('info-drawer-open')){e.preventDefault();e.stopImmediatePropagation();setInfoDrawer(false)}},true);
`;
for(const name of ['index.html','pc.html']){
 let s=fs.readFileSync(name,'utf8');
 if(!s.includes("PROFILE_VERSION='3.4.25'")||!s.includes('</head>'))throw Error('Unexpected base version: '+name);
 if(s.includes('id="infoDrawerToggle"'))throw Error('Drawer already exists: '+name);
 s=s.replace('</head>',css+'\n</head>');
 const oldBar='<div class="fieldtools"><button id="btnAtlas">';
 const newBar='<div class="fieldtools"><button id="infoDrawerToggle" class="info-drawer-toggle" type="button" aria-controls="infoDrawer" aria-expanded="false" aria-label="情報パネルを開く">☷ 情報</button><button id="btnAtlas">';
 if(!s.includes(oldBar))throw Error('Toolbar anchor missing: '+name);
 s=s.replace(oldBar,newBar);
 const oldAside='<aside class="side">';
 const newAside='<div id="infoDrawerBackdrop" class="info-drawer-backdrop" aria-hidden="true"></div><aside class="side" id="infoDrawer" role="dialog" aria-modal="true" aria-labelledby="infoDrawerTitle" tabindex="-1"><h2 id="infoDrawerTitle" class="info-drawer-title">冒険情報パネル</h2>';
 if(!s.includes(oldAside))throw Error('Information panel anchor missing: '+name);
 s=s.replace(oldAside,newAside);
 const dollar='const $=id=>document.getElementById(id);';
 if(s.split(dollar).length!==2)throw Error('Application initializer anchor count: '+name);
 s=s.replace(dollar,dollar+'\n'+drawerJS);
 s=s.replaceAll('3.4.25','3.4.26');
 fs.writeFileSync(name,s,'utf8');
}
const p='school-update.json',u=JSON.parse(fs.readFileSync(p,'utf8'));
if(JSON.stringify(u.entries)!==JSON.stringify({'index.html':17,'pc.html':17}))throw Error('Unexpected update counter');
u.entries={'index.html':18,'pc.html':18};fs.writeFileSync(p,JSON.stringify(u),'utf8');
