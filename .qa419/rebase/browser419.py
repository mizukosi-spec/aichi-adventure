from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import shutil,json,threading,functools,re,time,traceback,datetime,urllib.parse
r=Path(__file__).resolve().parent;site=r/'testsite'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(site)))
threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}'
hook="""globalThis.__qa419={
 state:()=>JSON.parse(JSON.stringify(data)),
 spirit:()=>JSON.parse(JSON.stringify(state())),
 open:(id,mode='battle')=>{const code=id.split('-')[0],m=monsterPools417.get(code)?.find(x=>x.variantId===id);if(!m)throw Error('unknown '+id);quiz418Open(m,mode);},
 current:()=>{const a=state().active,q=quiz418Question(a);return {question:q?JSON.parse(JSON.stringify(q)):null,active:a?JSON.parse(JSON.stringify(a)):null,modal,allowed:allowed(),profile:activeProfile?.id||null}},
 create:name=>{const p=profileCreate(name);if(p.error)throw Error(p.error);profilePlay(p.player.id)},
 seed:()=>{data.money=8765;data.visited=['名古屋市','岡崎市'];return save()},
 next:()=>nextBattle(),
 dismiss:()=>closeModal(),
 pos:()=>({x:data.pos.x,y:data.pos.y}),
 key:()=>storageKey,
 stored:()=>JSON.parse(localStorage.getItem(storageKey)||'null'),
 schoolAllowed:()=>allowed(),
 field:()=>({towns:towns.length,stations:MOB_STATIONS.length,records:fieldIndex().records.length,missing:fieldIndex().missing.length}),
 save:()=>save()
};
"""
def html(ed,entry,version):
 p=r/('source' if version=='old' else 'candidate')/ed/entry
 s=p.read_text();assert s.count('globalThis.AichiV4RC=')==1
 return s.replace('globalThis.AichiV4RC=',hook+'globalThis.AichiV4RC=',1)
def settle(page):
 page.wait_for_function('window.AichiV4RC && window.__qa419',timeout=120000)
 page.wait_for_function("document.documentElement.dataset.asset349==='ready'",timeout=30000)
def resume_profile(page):
 # General reload intentionally returns to the title; use the real Continue and profile controls.
 settle(page)
 page.wait_for_function("document.getElementById('classroomOverlay').hidden",timeout=15000)
 if not page.evaluate('__qa419.schoolAllowed()'):
  page.locator('#aichiStartContinue').click(timeout=10000)
  button=page.locator('#profileList button').filter(has_text='QA419専用')
  assert button.count()==1
  button.click(timeout=10000)
  settle(page)
 page.wait_for_function('__qa419.schoolAllowed()',timeout=20000)
 assert page.evaluate("__qa419.current().profile!==null")
def wait_allowed(page):
 page.wait_for_function('window.__qa419?.schoolAllowed() || (window.__qa419 && !document.getElementById("classroomOverlay").hidden)',timeout=30000)
def answer(page,correct=True,keyboard=False):
 c=page.evaluate('__qa419.current()');q=c['question'];assert q and c['modal']=='v4battle',c
 idx=q['correct'] if correct else (q['correct']+1)%len(q['options'])
 page.wait_for_timeout(410)
 btn=page.locator('#opts .opt').nth(idx)
 if keyboard:
  page.keyboard.press(str(idx+1))
 else:
  # Screen-fit pager may put choices on a later page; use actual visible page controls when needed.
  for _ in range(5):
   if btn.is_visible():break
   page.keyboard.press('PageDown');page.wait_for_timeout(100)
  if not btn.is_visible():raise AssertionError('choice inaccessible '+q['id'])
  btn.click(timeout=4000)
 page.wait_for_timeout(150)
 return q
reports=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium-browser') or shutil.which('chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
 for ed,entry,viewport,keyboard in [('home','index.html',{'width':390,'height':844},False),('home','pc.html',{'width':1365,'height':768},True),('school','index.html',{'width':820,'height':1180},False),('school','pc.html',{'width':1365,'height':768},True)]:
  result={'edition':ed,'entry':entry,'viewport':viewport,'initial':'4.0.18.2','candidate':'4.0.19','checks':[]};reports.append(result);print('BEGIN',ed,entry,flush=True)
  ctx=browser.new_context(viewport=viewport,has_touch=not keyboard,is_mobile=(viewport['width']<500),service_workers='block')
  mode={'version':'old','enabled':False,'updated':int(time.time()*1000),'firebase':0};errors=[];failed=[]
  def route(route):
   u=urllib.parse.urlsplit(route.request.url)
   if u.netloc==urllib.parse.urlsplit(url).netloc:
    if u.path==f'/{ed}/{entry}':return route.fulfill(status=200,content_type='text/html; charset=utf-8',body=html(ed,entry,mode['version']))
    if u.path.endswith('school-update.json'):
     rev=75 if mode['version']=='old' else 76
     return route.fulfill(status=200,body=json.dumps({'schema':1,'school':'aichi-adventure','entries':{'index.html':rev,'pc.html':rev}}),content_type='application/json')
    # Do not load music for the isolated content test; no change to existing audio production files.
    if u.path.endswith(('.mp3','.ogg')):return route.fulfill(status=204,body='')
    return route.continue_()
   if u.hostname and u.hostname.endswith('firebasedatabase.app'):
    mode['firebase']+=1
    if ed!='school':return route.abort()
    stamp=mode['updated'];body={'schema':1,'active':False,'updatedAt':stamp} if u.path.endswith('/schoolHoliday.json') else {'schema':1,'enabled':mode['enabled'],'updatedAt':stamp,'expiresAt':stamp+3600000 if mode['enabled'] else 0}
    return route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Content-Type':'application/json','Date':datetime.datetime.now(datetime.timezone.utc).strftime('%a, %d %b %Y %H:%M:%S GMT')},body=json.dumps(body))
   return route.abort()
  ctx.route('**/*',route)
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda x:failed.append((x.status,x.url)) if x.status>=400 and x.url.startswith(url) else None)
  try:
   page.goto(url+f'/{ed}/{entry}',wait_until='domcontentloaded',timeout=120000);settle(page)
   if ed=='school':
    page.wait_for_function("!document.documentElement.dataset.schoolHolidayGate && !document.getElementById('classroomOverlay').hidden",timeout=30000)
    assert page.evaluate('__qa419.schoolAllowed()') is False
    result['checks'].append('synthetic closed class gate')
    mode.update(enabled=True,updated=mode['updated']+1)
    page.locator('#classroomRecheck').click()
    page.wait_for_function("document.getElementById('classroomOverlay').hidden",timeout=30000)
   else:
    assert page.locator('#classroomOverlay').is_hidden() and mode['firebase']==0
    result['checks'].append('home independent of school')
   # Actual old profile registration+reload, synthetic name only.
   page.evaluate("__qa419.create('QA419専用')")
   page.wait_for_function("window.__qa419 && __qa419.current().profile!==null && document.getElementById('classroomOverlay').hidden",timeout=120000)
   # Close any title overlay by actual entry control if needed.
   print('PROFILE',ed,entry,page.evaluate('__qa419.current().profile !== null'),flush=True)
   # profile selection automatically closes overlay; title UI may remain, inspect actual allowed state.
   if not page.evaluate('__qa419.schoolAllowed()'):
    print('not allowed',page.locator('#profileOverlay').is_hidden(),page.evaluate("document.querySelector('#aichiStartOverlay')?.outerHTML.slice(0,160)"),flush=True)
    # Use existing UI Start button if visible.
    for sel in ['#aichiStartPlay','#aichiTitlePlay','#aichiStartBegin']:
     if page.locator(sel).count() and page.locator(sel).is_visible():page.locator(sel).click();break
   page.wait_for_function('__qa419.schoolAllowed()',timeout=30000)
   assert page.evaluate("AichiV4RC.version==='4.0.18.2' && __qa419.seed()")
   page.evaluate("__qa419.open('23100-A')")
   prev1=page.evaluate('__qa419.current()');assert prev1['question'] and prev1['active'].get('questionRevision') is None
   answer(page,True,keyboard);page.evaluate('__qa419.next()')
   old1=page.evaluate('__qa419.current()')
   page.evaluate("__qa419.open('23201-A')");old2=page.evaluate('__qa419.current()')
   saved=page.evaluate('__qa419.stored()')
   assert saved['v4Spirit']['pending']['23100-A']['index']==1 and saved['v4Spirit']['active']['code']=='23201'
   result['checks'].append('prior-release real saved active & pending')
   # Same origin/profile, now serve candidate at same entry.
   mode['version']='new';page.reload(wait_until='domcontentloaded',timeout=120000);settle(page)
   resume_profile(page)
   assert page.evaluate("AichiV4RC.version==='4.0.19'")
   assert page.evaluate('AichiV4RC.questionBankReady')
   assert page.evaluate('__qa419.stored().v4Spirit')==saved['v4Spirit']
   assert page.evaluate('__qa419.state().money')==8765 and page.evaluate('__qa419.state().visited')==['名古屋市','岡崎市']
   page.evaluate("__qa419.open('23201-A')")
   current=page.evaluate('__qa419.current()')
   assert current['question']==old2['question'] and current['active']==old2['active']
   page.evaluate("__qa419.open('23100-A')")
   current=page.evaluate('__qa419.current()');assert current['question']==old1['question'] and current['active']==old1['active']
   result['checks'].append('reload old active & pending exact questions/hearts/IDs; other progress preserved')
   # New dedicated session uses 419. Use review to ensure material selection.
   page.evaluate("__qa419.open('23202-A','review')")
   cur=page.evaluate('__qa419.current()');assert cur['active']['questionRevision']=='4.0.19'
   assert isinstance(cur['question']['source'],dict)
   xp=page.evaluate('__qa419.spirit().xp')
   q=answer(page,False,keyboard);assert page.evaluate('__qa419.spirit().active.hearts')==2
   assert page.locator('.aichi419-source').count()==1
   disclosure=page.locator('.aichi419-source summary')
   # Enter on the focused source summary must not advance the battle; touch uses click.
   if keyboard:
    disclosure.focus();page.keyboard.press('Enter')
   else:disclosure.click(timeout=10000)
   assert page.locator('.aichi419-source').evaluate('(e)=>e.open')
   assert page.locator('.aichi419-source a').get_attribute('href')==page.evaluate('(u)=>new URL(u).href',q['source']['url'])
   assert page.evaluate('__qa419.spirit().active.hearts')==2
   result['checks'].append('source disclosure and original source URL')
   # use the same question again, keep prior wrong-answer record.
   page.evaluate('__qa419.next()')
   for _ in range(3):
    c=page.evaluate('__qa419.current()')
    if c['question'].get('material'):
     m=page.locator('.aichi418-material');assert m.count()==1
     # The existing app converts higher-grade kanji only in the visible DOM.
     # Compare exact converted labels AND every rendered data cell to the approved record.
     material=c['question']['material']
     convert=lambda x:page.evaluate('(s)=>AichiGrade4.convert(s,"QA419専用")',x)
     assert m.locator('.aichi419-material-title').inner_text()==convert(material['title'])
     if material['kind']=='flow':
      assert m.locator('.aichi419-flow').all_inner_texts()==[convert('　'.join(row)) for row in material['rows']]
     else:
      assert m.locator('table').count()==1
      displayed=m.locator('tr').evaluate_all("(rs)=>rs.map(r=>Array.from(r.cells,c=>c.innerText))")
      assert displayed==[[convert(v) for v in row] for row in material['rows']],(material,displayed)
     # Verify device width and no horizontal screen overflow.
     dims=page.evaluate("({w:innerWidth,scroll:document.documentElement.scrollWidth,dialog:document.getElementById('dialog').getBoundingClientRect().width})")
     assert dims['scroll']<=dims['w']+1 and dims['dialog']<=dims['w']+1,dims
     result['material']={'id':c['question']['id'],'kind':c['question']['material']['kind'],'viewport':dims}
    answer(page,True,keyboard)
    assert page.locator('.aichi419-source').count()==1
    page.evaluate('__qa419.next()')
   assert page.evaluate('__qa419.spirit().xp')==xp and page.evaluate('__qa419.spirit().active') is None
   assert 'material' in result
   result['checks'].append('new 419 review, wrong+correct, structured material/source, no reward')
   page.evaluate("__qa419.open('23202-A')")
   cur=page.evaluate('__qa419.current()');assert cur['active']['questionRevision']=='4.0.19'
   answer(page,True,keyboard);page.evaluate('__qa419.next()');newSaved=page.evaluate('__qa419.current()')
   page.reload(wait_until='domcontentloaded',timeout=120000);resume_profile(page)
   page.evaluate("__qa419.open('23202-A')")
   assert page.evaluate('__qa419.current()')['question']==newSaved['question']
   assert page.evaluate('__qa419.current()')['active']==newSaved['active']
   result['checks'].append('new revision survives real localStorage/reload')
   # Finish new battle, then try re-answer to verify single reward.
   prior=page.evaluate('__qa419.spirit().xp')
   for _ in range(2):answer(page,True,keyboard);page.evaluate('__qa419.next()')
   assert page.evaluate('__qa419.spirit().xp')==prior+10 and page.evaluate('__qa419.spirit().active') is None
   result['checks'].append('battle win awards exactly 10 xp')
   result['field']=page.evaluate('__qa419.field()');assert result['field']['towns']==54 and result['field']['stations']==542 and result['field']['missing']==0
   if ed=='school':
    # Close only synthetic local gate; verify actual app denies new battle without touching save.
    mode.update(enabled=False,updated=mode['updated']+5)
    page.evaluate('classroomCheck()');page.wait_for_function("!document.getElementById('classroomOverlay').hidden",timeout=20000)
    prev=page.evaluate('__qa419.spirit()');page.evaluate("__qa419.open('23100-A')");assert page.evaluate('__qa419.spirit()')==prev
    result['checks'].append('synthetic gate closes and prevents battle')
   else:assert mode['firebase']==0
   assert not errors,errors
   result['result']='PASS'
  except Exception as ex:
   result['result']='FAIL';result['error']=str(ex);result['trace']=traceback.format_exc();print(result['trace'],flush=True)
   try:result['diagnostic']=page.evaluate("({version:window.AichiV4RC?.version,ready:document.documentElement.dataset.asset349,profileHidden:document.getElementById('profileOverlay')?.hidden,overlayHidden:document.getElementById('classroomOverlay')?.hidden,allowed:window.__qa419?.schoolAllowed(),title:document.title,visible:document.body.innerText.slice(-600)})")
   except:pass
  finally:
   result['pageErrors']=errors;result['localHttpErrors']=failed[:20];result['externalFirebaseRequests']=mode['firebase'];print('RESULT',json.dumps(result,ensure_ascii=False),flush=True);ctx.close()
   (r/'browser-tests.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2))
 browser.close()
server.shutdown()
if any(x['result']!='PASS' for x in reports):raise SystemExit(1)
