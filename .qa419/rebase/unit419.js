const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=__dirname,report=[];
for(const entry of ['school-index','school-pc','home-index','home-pc']){
 const c=vm.createContext({console,URL,performance:{now:()=>1000}});
 vm.runInContext(fs.readFileSync(path.join(root,'scratch-check',entry+'.js'),'utf8')+`
 var data, currentModal, modal, battleTown, feedback,review,answerLock,encActive,shouldSave,canLearn,saveCalls,noticeText;
 let monsterPools417=new Map;
 function allowed(){return canLearn}function mobTrip(){return false}
 function state(){return data.v4Spirit}function notice(s){noticeText=s}function save(){saveCalls++;return shouldSave}
 function openModal(m){modal=m}function closeModal(){modal=null}function drawModal(){}function encEffect(){}
 function fresh(){data={money:6731,visited:['名古屋市','岡崎市'],cropBook:[12],industryBook:[3],v4Spirit:{wins:{'23100':2},variantWins:{'23100-A':2},answers:{},xp:20,pending:{},active:null,enabled:true}};modal=null;battleTown=null;feedback='';review=null;answerLock=0;encActive=null;shouldSave=true;canLearn=true;saveCalls=0;noticeText=''}
 const base=C.spirits[0],s={...base,variantId:'23100-A'},s2={...base,variantId:'23100-B'};
 const base2=C.spirits[1],s3={...base2,variantId:base2.code+'-A'};monsterPools417.set(base.code,[s,s2]);monsterPools417.set(base2.code,[s3]);fresh();
 `,c);
 const result=vm.runInContext(`(()=>{
 const fail=(v,m)=>{if(!v)throw Error(m)},same=(a,b,m)=>fail(JSON.stringify(a)===JSON.stringify(b),m);
 fail(quiz419Ready&&quiz419ById.size===1883&&quiz418ById.size===1883,'new/old maps');
 let resolved=0,answers=0,rollback=0;
 for(const [id,newQ] of quiz419ById){
  const oldQ=quiz418ById.get(id);
  fail(quiz419Resolve({ids:[id],index:0})===oldQ,'unstamped old '+id);
  fail(quiz419Resolve({ids:[id],index:0,questionRevision:'4.0.18.1'})===oldQ,'stamped old '+id);
  fail(quiz419Resolve({ids:[id],index:0,questionRevision:'4.0.18.2'})===oldQ,'stamped latest '+id);
  fail(quiz419Resolve({ids:[id],index:0,questionRevision:'4.0.19'})===newQ,'new '+id);
  fail(quiz419Resolve({ids:[id],index:0,questionRevision:'9.9.9'})===undefined,'unknown version '+id);
  resolved++;
  for(const [q,rev] of [[oldQ,undefined],[newQ,'4.0.19']]){
   fresh();let v=state();v.active={code:base.code,variantId:s.variantId,ids:[id,id,id],index:0,hearts:3,questionRevision:rev};modal='v4battle';battleTown=s;
   answer((q.correct+1)%q.options.length);
   fail(v.answers[id].miss===1&&v.active.hearts===2&&v.active.index===0&&v.xp===20&&review.answeredQuestion===q&&!review.ok,'miss '+id);
   answerLock=0;review=null;answer(q.correct);
   fail(v.answers[id].ok===1&&v.active.index===1&&v.active.hearts===2&&review.ok&&review.answeredQuestion===q&&v.xp===20,'answer '+id);
   answerLock=0;review=null;shouldSave=false;let before=JSON.stringify(state());answer(q.correct);
   fail(JSON.stringify(state())===before&&!review,'rollback '+id);rollback++;answers+=2;
  }
 }
 fresh();const legacy=state(),legacyIds=base.questions.slice(0,3).map(q=>q.id);legacy.active={code:s.code,variantId:s.variantId,ids:legacyIds,index:1,hearts:2};let persisted=JSON.stringify(legacy.active);
 quiz418Open(s);fail(JSON.stringify(state().active)===persisted&&quiz418Question(state().active)===quiz418ById.get(legacyIds[1]),'legacy continue');
 quiz418Open(s2);fail(JSON.stringify(state().active)===persisted,'legacy same-city variant preserved');quiz418Open(s3);fail(state().active.questionRevision==='4.0.19'&&state().active.ids.every(id=>quiz419ById.has(id))&&state().pending[s.code]&&JSON.stringify(state().pending[s.code])===persisted,'legacy pending');
 quiz418Open(s);fail(JSON.stringify(state().active)===persisted,'resume legacy after newer battle');
 fresh();quiz418Open(s);let newActive=JSON.stringify(state().active);fail(state().active.questionRevision==='4.0.19','new created');
 quiz418Open(s2);fail(JSON.stringify(state().pending[s.variantId])===newActive,'new pending');quiz418Open(s);fail(JSON.stringify(state().active)===newActive,'new pending resume');
 let v=state(),ids=[...v.active.ids],initial=v.xp;for(const id of ids){answerLock=0;review=null;answer(quiz419ById.get(id).correct)}
 fail(v.active===null&&v.xp===initial+10&&v.wins[s.code]===3&&v.variantWins[s.variantId]===3,'reward');
 let winBefore=JSON.stringify(v);answerLock=0;answer(0);same(state(),JSON.parse(winBefore),'no repeated reward');
 quiz418Open(s,'review');fail(state().active.mode==='review'&&state().active.questionRevision==='4.0.19','review new');ids=[...state().active.ids];initial=state().xp;
 for(const id of ids){answerLock=0;review=null;answer(quiz419ById.get(id).correct)}
 fail(state().active===null&&state().xp===initial&&state().wins[s.code]===3&&state().variantWins[s.variantId]===3,'review reward not duplicated');
 fresh();let object=JSON.stringify(state());shouldSave=false;quiz418Open(s);same(state(),JSON.parse(object),'new start failed save');
 fresh();state().active={code:s.code,variantId:s.variantId,kind:'dedicated',ids:[quiz418Pool(s)[0].id],index:0,hearts:3,questionRevision:'9.9.9'};object=JSON.stringify(state());quiz418Open(s);fail(JSON.stringify(state())===object&&modal===null&&saveCalls===0&&noticeText.includes('保持'),'unknown revision stops');
 fresh();object=JSON.stringify(state());canLearn=false;quiz418Open(s);fail(JSON.stringify(state())===object&&modal===null&&saveCalls===0,'school guard');
 fresh();state().active={code:s.code,variantId:s.variantId,kind:'dedicated',ids:[quiz418Pool(s)[0].id],index:0,hearts:3,questionRevision:'4.0.19'};object=JSON.stringify(state());modal='v4battle';battleTown=s;canLearn=false;answer(0);fail(JSON.stringify(state())===object&&saveCalls===0,'guard answer');
 return {resolved,answerChecks:answers,rollbackChecks:rollback,oldPending:true,newPending:true,reviewNoReward:true,normalRewardOnce:true,unknownVersionStopped:true,schoolGuard:true}
})()`,c);
 report.push({entry,...result});console.log(entry,result);
}
fs.writeFileSync(path.join(root,'unit-tests.json'),JSON.stringify(report,null,2));
