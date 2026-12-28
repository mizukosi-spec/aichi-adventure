from pathlib import Path
import re,json,hashlib,collections,copy,csv,subprocess
root=Path(__file__).resolve().parent;src=root/'source';out=root/'candidate';out.mkdir(exist_ok=True)
doc=json.loads(next((root.parent/'input').glob('*改稿案.json')).read_text())
assert doc['version']=='4.0.19-draft' and doc['stats']['finalReviewPending']==0 and doc['stats']['finalReviewCompleted']==1883
content=json.JSONDecoder().raw_decode((src/'school/content.js').read_text().split('globalThis.AichiV4Content=',1)[1])[0]
def olddata(s):
 bank=json.JSONDecoder().raw_decode(s.split('globalThis.AichiQuestions418=',1)[1])[0]
 legacy=json.JSONDecoder().raw_decode(s.split('globalThis.AichiLegacyPrompts418=',1)[1])[0]
 old={q['id']:{**q,'prompt':legacy.get(q['id'],q['prompt'])} for t in content['spirits'] for q in t['questions']}
 for qs in bank.values():
  for q in qs:assert q['id'] not in old;old[q['id']]=q
 return bank,old
oldbank,old=olddata((src/'school/index.html').read_text())
assert len(old)==1883
new=[]
for q in doc['questions']:
 prior=old[q['id']]
 assert q['correct']==prior['correct'] and len(q['options'])==len(prior['options']) and hashlib.sha256(prior['prompt'].encode()).hexdigest()==q['previousPromptSha256']
 assert q['previousCorrectIndex']==prior['correct'] and len(set(q['options']))==len(q['options'])
 rec={k:q[k] for k in ('id','level','prompt','options','correct','explain','material','source')}
 if 'variantId' in prior:rec['variantId']=prior['variantId'];assert rec['level']==prior['level']
 new.append(rec)
assert len({q['id'] for q in new})==1883 and set(q['id'] for q in new)==set(old)
assert collections.Counter(q['level'] for q in new)=={'basic':648,'reason':648,'material':324,'legacy':263}
encoded=json.dumps(new,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
newscript='<script id="aichi419QuestionBank">globalThis.AichiQuestions419='+encoded+';</script>\n'
# data-only script is embedded atomically alongside 418 so PWA cache cannot mix revisions.
router="""// V4.0.19: keep the complete old question map for saved battles; use the audited map only for newly created battles.
const quiz419ById=new Map();
const quiz419Rows=globalThis.AichiQuestions419;
const quiz419Ready=(()=>{
 if(!Array.isArray(quiz419Rows)||quiz419Rows.length!==quiz418ById.size||quiz418ById.size!==1883)return false;
 for(const q of quiz419Rows){
  const prev=quiz418ById.get(q?.id);
  if(!prev||quiz419ById.has(q.id)||q.correct!==prev.correct||!Array.isArray(q.options)||q.options.length!==prev.options.length||new Set(q.options).size!==q.options.length||q.options.some(x=>typeof x!=='string'||!x.trim())||!q.prompt||!q.explain||q.variantId!==prev.variantId||q.level!==(prev.level||'legacy')||!q.source?.agency||!q.source?.title||!q.source?.dataYear||!q.source?.section||!q.source?.checkedAt||!q.source?.evidence||!/^https?:\\/\\//.test(q.source?.url||'')||(q.level==='material')!==!!q.material)return false;
  if(q.material&&(!['table','timeline','flow'].includes(q.material.kind)||!q.material.title||!Array.isArray(q.material.rows)||!q.material.rows.length||q.material.rows.some(row=>!Array.isArray(row)||!row.length||row.some(v=>typeof v!=='string'))))return false;
  quiz419ById.set(q.id,q);
 }
 return quiz419ById.size===1883;
})();
const quiz419Revision='4.0.19';
function quiz419SavedRevision(a){
 if(!a)return null;
 if(a.questionRevision==null||['4.0.17','4.0.18','4.0.18.1','4.0.18.2'].includes(a.questionRevision))return '4.0.18';
 return a.questionRevision===quiz419Revision?quiz419Revision:null;
}
function quiz419Resolve(a){
 if(!a||!Array.isArray(a.ids)||!Number.isInteger(a.index))return undefined;
 const version=quiz419SavedRevision(a),id=a.ids[a.index];
 return version==='4.0.18'?quiz418ById.get(id):version===quiz419Revision&&quiz419Ready?quiz419ById.get(id):undefined;
}
"""
render="""function quiz418Material(list,q){
 if(!q.material)return;
 const p=add(list,'div','aichi418-material');p.setAttribute('role','group');p.setAttribute('aria-label','問題の資料');
 if(typeof q.material==='string'){p.textContent=q.material;return}
 const m=q.material;add(p,'div','aichi419-material-title',m.title);
 if(m.kind==='flow'){for(const row of m.rows)add(p,'div','aichi419-flow',row.join('　'));return}
 const box=add(p,'div','aichi419-table-wrap'),table=add(box,'table','aichi419-table');
 table.setAttribute('aria-label',m.title);
 const top=m.kind==='table'?add(table,'thead',''):null,body=add(table,'tbody','');
 m.rows.forEach((row,i)=>{const tr=add(top&&i===0?top:body,'tr','');row.forEach((value,j)=>{const header=m.kind==='table'&&i===0||m.kind==='timeline'&&j===0;const c=add(tr,header?'th':'td','',value);if(header)c.scope=m.kind==='table'?'col':'row'})});
}
function quiz419Source(list,q){
 if(!q?.source)return;
 const box=add(list,'details','aichi419-source');add(box,'summary','','出典・資料の確認');
 if(typeof q.source==='string'){add(box,'p','',q.source);return}
 const s=q.source;add(box,'p','',s.agency+'｜'+s.title);add(box,'p','',s.dataYear+'｜'+s.section+'（確認：'+s.checkedAt+'）');
 try{const u=new URL(s.url);if(['https:','http:'].includes(u.protocol)){const link=add(box,'a','aichi419-source-link','原資料を開く');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer'}}catch{}
}
"""
css="""
<style id="aichi419Styles">
.aichi419-material-title{font-weight:800;margin-bottom:4px}
.aichi419-table-wrap{max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}
.aichi419-table{width:100%;border-collapse:collapse;table-layout:fixed;font:inherit;font-size:clamp(11px,2.6vw,15px);line-height:1.3}
.aichi419-table th,.aichi419-table td{border:1px solid #9aaf96;padding:3px 4px;text-align:left;overflow-wrap:anywhere;vertical-align:middle}
.aichi419-table th{background:#d8e5cf;font-weight:750}
.aichi419-flow{padding:3px 0;overflow-wrap:anywhere}
.aichi419-source{font-size:12px;text-align:left;border:1px solid #789779;padding:5px 8px;border-radius:6px;color:#eff7dc;overflow-wrap:anywhere}
.aichi419-source summary{cursor:pointer;font-weight:700}.aichi419-source p{margin:4px 0}.aichi419-source-link{color:#fbe5a0;text-decoration:underline}
@media(max-height:520px){.aichi419-table th,.aichi419-table td{padding:2px 3px}.aichi419-material-title{margin-bottom:2px}}
</style>
"""
def rep(s,a,b,count=1):
 assert s.count(a)==count,(a[:100],s.count(a))
 return s.replace(a,b)
def patch(s,edition,entry):
 bank,o=olddata(s);assert bank==oldbank and o==old
 # Leave legacy data script exactly unchanged; add new data-only script after it.
 m=re.search(r'<script id="aichi418QuestionBank">.*?</script>\s*',s,re.S);assert m
 s=s[:m.end()]+newscript+s[m.end():]
 s=rep(s,'const quiz418Total=quiz418ById.size,',router+'const quiz418Total=quiz418ById.size,')
 # Selection retains pool/level/IDs, with a readiness gate before creating any new session.
 s=rep(s,"const ids=quiz418Select(v,s,mode);","if(!quiz419Ready){data.v4Spirit=JSON.parse(old);notice('教材の読み込みを確認できません。記録を変更せず停止しました。');return}\n   const ids=quiz418Select(v,s,mode);")
 s=rep(s,"v.active={code:s.code,ids,index:0,hearts:3,kind:","v.active={code:s.code,ids,index:0,hearts:3,questionRevision:quiz419Revision,kind:")
 # Unknown or invalid revision must not trigger an accidental write incl. heart reset.
 s=rep(s,"if(!Number.isInteger(v.active.hearts)","if(!quiz419Resolve(v.active)){data.v4Spirit=JSON.parse(old);notice('途中の教材の版を確認できません。記録を保持しました。');return}\n if(!Number.isInteger(v.active.hearts)")
 s=rep(s,"function quiz418Question(a){return a&&quiz418ById.get(a.ids[a.index])}","function quiz418Question(a){return quiz419Resolve(a)}")
 s=rep(s,"function quiz418Material(list,q){if(!q.material)return;const p=add(list,'div','aichi418-material',q.material);p.setAttribute('role','group');p.setAttribute('aria-label','問題の資料')}",render)
 s=rep(s,"review={ok,final:win||loss,win,loss,before,after:win?0:3-a.index,hearts:a.hearts??3}","review={ok,final:win||loss,win,loss,before,after:win?0:3-a.index,hearts:a.hearts??3,answeredQuestion:q}")
 s=rep(s,"if(review){act(review.final?","if(review){quiz419Source(list,review.answeredQuestion);act(review.final?")
 s=rep(s,"'　市町村共通問題');","'　市町村共通問題')+(a&&quiz419SavedRevision(a)==='4.0.18'?'　旧版の続き':'');")
 s=rep(s,'globalThis.AichiV4RC={version:PROFILE_VERSION,','globalThis.AichiV4RC={version:PROFILE_VERSION,questionRevision:quiz419Revision,questionBankReady:quiz419Ready,')
 s=rep(s,"if(!custom())return;if(classroomKey(e)||!allowed()){e.stopImmediatePropagation();return}const k=keyOf(e)","if(!custom())return;if(classroomKey(e)||!allowed()){e.stopImmediatePropagation();return}if((e.key==='Enter'||e.key===' ')&&e.target?.closest?.('.aichi419-source summary,.aichi419-source a')){e.stopImmediatePropagation();return}const k=keyOf(e)")
 m=re.search(r'<style id="aichi418Styles">.*?</style>\s*',s,re.S);assert m
 s=s[:m.end()]+css+s[m.end():]
 s=s.replace('4.0.18.2','4.0.19')  # display/version fields including report headings
 # Preserve prior explicit saved revision aliases (substitution above).
 s=rep(s,"['4.0.17','4.0.18','4.0.18.1','4.0.19'].includes(a.questionRevision)","['4.0.17','4.0.18','4.0.18.1','4.0.18.2'].includes(a.questionRevision)")
 if edition=='school':
  s=rep(s,'entry:"'+entry+'",revision:75,','entry:"'+entry+'",revision:76,')
 return s
for edition in ['school','home']:
 (out/edition).mkdir(exist_ok=True)
 for entry in ['index.html','pc.html']:
  original=(src/edition/entry).read_text()
  updated=patch(original,edition,entry)
  (out/edition/entry).write_text(updated)
  assert olddata(updated)==(oldbank,old)
  # All embedded data outside of touched question bank and UI code is unchanged.
  for id in ['aichi417MonsterArt','aichi418QuestionBank']:
   pat=r'<script id="'+id+r'">(.*?)</script>'
   assert re.search(pat,original,re.S)[1]==re.search(pat,updated,re.S)[1]
  assert 'questionBankReady:quiz419Ready' in updated and "PROFILE_VERSION='4.0.19'" in updated
  print(edition,entry,'bytes',len(updated.encode()),'SHA',hashlib.sha256(updated.encode()).hexdigest())
s=json.loads((src/'school/school-update.json').read_text());assert s['entries']=={'index.html':75,'pc.html':75}
s['entries']={'index.html':76,'pc.html':76};(out/'school/school-update.json').write_text(json.dumps(s,separators=(',',':'))+'\n')
# Keep existing CI test logic and extend the old version-specific 1883 check; add audited bank checks.
w=(src/'home/home-sync.yml').read_text()
oldcond="PROFILE_VERSION.split('.').slice(0,3).join('.')==='4.0.18'"
newcond="['4.0.18','4.0.19'].includes(PROFILE_VERSION.split('.').slice(0,3).join('.'))"
assert w.count(oldcond)==2;w=w.replace(oldcond,newcond)
anchor="throw Error('V4.0.18 question bank mismatch')}"
addcheck="""if(PROFILE_VERSION==='4.0.19'){const a=globalThis.AichiQuestions419;if(!AichiV4RC.questionBankReady||AichiV4RC.questionRevision!=='4.0.19'||!Array.isArray(a)||a.length!==1883||new Set(a.map(q=>q.id)).size!==1883||a.filter(q=>q.material&&typeof q.material==='object').length!==324||a.some(q=>!q.source?.url||!q.source?.agency))throw Error('V4.0.19 audited bank mismatch')}"""
w=rep(w,anchor,anchor+addcheck)
p=out/'home/.github/workflows/home-sync.yml';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(w)
writeout={'auditedQuestions':1883,'legacyQuestions':263,'dedicatedQuestions':1620,'materials':324,'sourceSha256':hashlib.sha256(next((root.parent/'input').glob('*改稿案.json')).read_bytes()).hexdigest(),'schoolHead':'910ddff00afb4c39bfea4111692d8a9d964ee4b7','homeHead':'dd0e8c9458a30fff41a48fc3879305b515eef6d5','schoolUpdateRevision':76,'productionWrites':False}
(root/'comparison.json').write_text(json.dumps(writeout,ensure_ascii=False,indent=2))
