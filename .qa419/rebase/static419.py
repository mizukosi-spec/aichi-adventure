import pathlib,json,re,subprocess,hashlib,collections
r=pathlib.Path(__file__).resolve().parent
d=json.load(open(next((r.parent/'input').glob('*.json'))));expected={q['id']:q for q in d['questions']}
tests=[];tmp=r/'scratch-check';tmp.mkdir(exist_ok=True)
for p in sorted((r/'candidate').glob('*/*.html')):
 s=p.read_text();old=(r/'source'/p.parent.name/p.name).read_text()
 scriptpat=r'<script\b[^>]*>(.*?)</script>'
 scripts=re.findall(scriptpat,s,re.S|re.I)
 for i,js in enumerate(scripts):
  f=tmp/'check.js';f.write_text(js);subprocess.run(['node','--check',str(f)],check=True,stdout=subprocess.DEVNULL)
 for tag in ('aichi417MonsterArt','aichi418QuestionBank'):
  a=re.search(r'<script id="'+tag+r'">(.*?)</script>',s,re.S)[1];b=re.search(r'<script id="'+tag+r'">(.*?)</script>',old,re.S)[1];assert a==b
 rows=json.JSONDecoder().raw_decode(s.split('globalThis.AichiQuestions419=',1)[1])[0];assert len(rows)==1883 and len({q['id'] for q in rows})==1883
 assert {q['id'] for q in rows}==set(expected)
 for q in rows:
  assert all(q[k]==expected[q['id']][k] for k in ('level','prompt','options','correct','explain','material','source'))
  if q['material']:
   assert all(isinstance(x,str) for row in q['material']['rows'] for x in row),(q['id'],q['material'])
  assert re.match(r'https?://',q['source']['url'])
 # compare all old script src and preserve BGM exactly
 assert re.findall(r'<script[^>]+src="([^"]+)"',s)==re.findall(r'<script[^>]+src="([^"]+)"',old)
 m=r'/\* Official adventure field and battle BGM, Tempest release.*?</script>'
 assert re.search(m,s,re.S)[0]==re.search(m,old,re.S)[0]
 # save keys, school gate and home gate unchanged; compare literal segments
 marker='/* Firebase classroom access gate; no learner data is sent. */' if p.parent.name=='school' else '/* 家庭版：授業の承認・時間制限・学校の通信とは独立。 */'
 assert s.split(marker,1)[1].split('function findSpawn(t)',1)[0]==old.split(marker,1)[1].split('function findSpawn(t)',1)[0]
 kpattern="LEGACY_KEY='[^']+', PROFILE_INDEX_KEY='[^']+', PROFILE_RESUME_KEY='[^']+'"
 assert re.search(kpattern,s)[0]==re.search(kpattern,old)[0]
 glue=s.split('// V4.0.18 — additive question routing; existing legacy IDs stay authoritative.',1)[1].split('function quiz418BookButton',1)[0]
 bank=re.search(r'<script id="aichi418QuestionBank">(.*?)</script>',s,re.S)[1]
 bank419=re.search(r'<script id="aichi419QuestionBank">(.*?)</script>',s,re.S)[1]
 # source functions as actually embedded, plus actual approved legacy data
 answer=s.split('function answer(i){if(!allowed()||encActive',1)[1].split('\nmove=function',1)[0]
 (tmp/(p.parent.name+'-'+p.stem+'.js')).write_text((r/'source/school/content.js').read_text()+'\n'+bank+'\n'+bank419+'\nconst C=globalThis.AichiV4Content;\n'+glue+'\nfunction answer(i){if(!allowed()||encActive'+answer+'\n')
 tests.append({'entry':p.parent.name+'/'+p.name,'inlineScripts':len(scripts),'questionsExact':1883,'sourceLayoutPreserved':True,'BGMExact':True,'gateExact':True,'saveKeysExact':True,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
 print(tests[-1])
(r/'static-tests.json').write_text(json.dumps(tests,ensure_ascii=False,indent=2))
