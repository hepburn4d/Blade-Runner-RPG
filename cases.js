/* BUILD 0.5.658 — concealed Solo campaign opening and expanded Chief Holden briefing. */
/* BUILD 0.5.655 — audited and expanded Solo and Game Runner story narratives. */
(()=>{'use strict';
const host=document.getElementById('caseWorkspace');if(!host)return;
let pendingSoloCaseScroll=null;
function readSoloCaseScroll(){
 const overlay=host.querySelector('.case-detail-overlay-solo');
 return {pageX:window.scrollX||0,pageY:window.scrollY||0,overlayTop:overlay?.scrollTop||0};
}
host.addEventListener('pointerdown',event=>{
 if(event.target.closest('.case-location-action-button:not(.case-location-incident-button),.case-location-approach')){
  pendingSoloCaseScroll=readSoloCaseScroll();
 }
},true);
function renderPreservingSoloCaseScroll(){
 const saved=pendingSoloCaseScroll||readSoloCaseScroll();
 pendingSoloCaseScroll=null;
 const active=document.activeElement;
 if(active&&host.contains(active)&&typeof active.blur==='function')active.blur();
 render();
 requestAnimationFrame(()=>{
  window.scrollTo(saved.pageX,saved.pageY);
  const overlay=host.querySelector('.case-detail-overlay-solo');
  if(overlay)overlay.scrollTop=saved.overlayTop;
 });
}
let activeFolderRailUpdate=null;
const notifyFolderRailScroll=()=>{if(activeFolderRailUpdate)activeFolderRailUpdate()};
window.addEventListener('scroll',notifyFolderRailScroll,{passive:true,capture:true});
document.addEventListener('scroll',notifyFolderRailScroll,{passive:true,capture:true});
window.addEventListener('resize',notifyFolderRailScroll,{passive:true});
const K='br-case-workspace-v1',NK='br-runner-npc-files',LK='br-runner-locations',MAP_CONTEXT_KEY='br-player-case-map-context-v1',RUNNER_MAP_INDEX_KEY='br-runner-case-map-index-v1';
let state={active:null,mapCaseId:null,mode:'runner',progress:{},generated:[],unlocked:['silent-witness','ghosts-machine','price-of-freedom'],completed:[],chiefBriefing:false,chiefCaseIntroAcknowledged:false,lastVisit:null};
try{state={...state,...JSON.parse(BRStorage.getItem(K)||'{}')}}catch(_){}
if(!Array.isArray(state.unlocked))state.unlocked=['silent-witness','ghosts-machine','price-of-freedom'];
if(!Array.isArray(state.completed))state.completed=[];
if(!Array.isArray(state.runnerClosed))state.runnerClosed=[];
if(!Array.isArray(state.coldCases))state.coldCases=[];
// The application mode is authoritative: Game Runner gets full case files;
// Player mode gets only the Solo investigation view.
state.mode=document.documentElement.dataset.mode==='player'?'solo':'runner';
let cases=[],generator={},cards={},papers=[],campaign={},photoEvidence=[],resourceCatalog=[];
const save=()=>BRStorage.setJSON(K,state);
const el=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s!==undefined)n.textContent=s;return n},get=id=>cases.find(x=>x.id===id);
const read=k=>{const x=BRStorage.getJSON(k,[]);return Array.isArray(x)?x.filter(item=>item&&typeof item==='object'&&!Array.isArray(item)):[]},write=(k,v)=>BRStorage.setJSON(k,v);
function setIfChanged(target,key,value){
 if(target[key]===value)return false;
 target[key]=value;
 return true;
}
function addUniqueValue(target,key,value){
 let values=target[key],changed=false;
 if(!Array.isArray(values)){values=[];target[key]=values;changed=true;}
 if(!values.includes(value)){values.push(value);changed=true;}
 return changed;
}
function publishRunnerCaseMapIndex(sourceCases=cases){
 const stored=BRStorage.getJSON(RUNNER_MAP_INDEX_KEY,null);
 const gmLocations=Array.isArray(stored?.locations)?stored.locations.filter(item=>!String(item.caseId||'').startsWith('generated-')):[];
 const generatedLocations=(sourceCases||[]).filter(c=>String(c.id||'').startsWith('generated-')).flatMap(c=>(c.scenes||[]).filter(scene=>scene.mapPoint&&Number.isFinite(Number(scene.mapPoint.x))&&Number.isFinite(Number(scene.mapPoint.y))).map(scene=>({
  id:scene.id,caseId:c.id,caseTitle:c.title,
  displayName:scene.displayName||scene.name||'CASE LOCATION',
  mapLabel:scene.mapLabel||scene.displayName||scene.name||'CASE LOCATION',
  short:scene.short||'Investigation location',
  overview:scene.overview||scene.short||'Investigation location.',
  sectorName:scene.mapPoint.sectorName||'Los Angeles',
  mapPoint:scene.mapPoint,visited:false,active:false
 })));
 BRStorage.setJSON(RUNNER_MAP_INDEX_KEY,{version:1,title:'ALL CASE FILE LOCATIONS',updatedAt:new Date().toISOString(),locations:[...gmLocations,...generatedLocations]});
 window.dispatchEvent(new Event('citymap:case-index-changed'));
}
function clearCaseMapContext(){
 BRStorage.removeItem(MAP_CONTEXT_KEY);
 window.dispatchEvent(new Event('citymap:case-context-changed'));
}
function writeCaseMapContext(c,pr,scenes,unlocked){
 if(!c||state.mode!=='solo'){clearCaseMapContext();return;}
 const available=(scenes||[]).filter(scene=>
  unlocked.includes(scene.id)&&scene.mapPoint&&
  Number.isFinite(Number(scene.mapPoint.x))&&Number.isFinite(Number(scene.mapPoint.y))
 ).map(scene=>({
  id:scene.id,
  displayName:scene.displayName||scene.name||'CASE LOCATION',
  mapLabel:scene.mapLabel||scene.displayName||scene.name||'CASE LOCATION',
  short:scene.short||'Investigation location',
  overview:scene.overview||scene.short||'Investigation location.',
  sectorName:scene.mapPoint.sectorName||'Los Angeles',
  mapPoint:scene.mapPoint,
  visited:(pr.visited||[]).includes(scene.name),
  active:pr.activeScene===scene.id
 }));
 const context={version:1,caseId:c.id,title:c.title,updatedAt:new Date().toISOString(),activeSceneId:pr.activeScene||null,locations:available};
 BRStorage.setJSON(MAP_CONTEXT_KEY,context);
 window.dispatchEvent(new Event('citymap:case-context-changed'));
}
function refreshCaseMapContext(){
 if(state.mode!=='solo'){clearCaseMapContext();return;}
 const c=get(state.mapCaseId||state.active);
 if(!c){clearCaseMapContext();return;}
 const pr=state.progress[c.id]||(state.progress[c.id]={found:[],visited:[],sceneResults:{}});
 const scenes=Array.isArray(c.scenes)?c.scenes:[];
 const unlocked=pr.unlockedScenes||(pr.unlockedScenes=(c.initialSceneIds||scenes.slice(0,Math.min(2,scenes.length)).map(x=>x.id)));
 evaluateSceneUnlocks(c,pr);
 state.progress[c.id]=pr;
 writeCaseMapContext(c,pr,scenes,unlocked);
}
function syncCharacterCards(ns=read(NK),persist=true){
 let changed=false;
 (cards.descriptions||[]).forEach(card=>{
  const name=String(card.name||'');
  if(!name)return;
  let n=ns.find(x=>String(x?.name||'').trim().toLowerCase()===name.toLowerCase());
  if(!n){n={id:'card-'+String(card.sourceImage||name).replace(/[^a-z0-9]/gi,'-').toLowerCase(),name};ns.push(n);changed=true;}
  if(!n.sourceCard){
   const updates=[
    ['sourceCard',card.sourceImage],
    ['role',card.role||n.role||'PERSONNEL FILE'],
    ['appearance',card.appearance||n.appearance||''],
    ['description',card.description||''],
    ['goal',card.description||n.goal||''],
    ['classification',card.classification||'CONTACT'],
    ['attitude',n.attitude||card.startingAttitude||'INDIFFERENT'],
    ['characterCard',card.sourceImage]
   ];
   updates.forEach(([key,value])=>{if(value!==undefined)changed=setIfChanged(n,key,value)||changed;});
   changed=addUniqueValue(n,'tags','CHARACTER CARDS')||changed;
  }
 });
 (cards.descriptions||[]).forEach(card=>{
  const name=String(card.name||'');
  const n=ns.find(x=>String(x?.name||'').trim().toLowerCase()===name.toLowerCase());
  if(n&&!n.attitude)changed=setIfChanged(n,'attitude',card.startingAttitude||'INDIFFERENT')||changed;
 });
 if(changed&&persist)write(NK,ns);
 return changed;
}
function normalizeLocationName(value){return String(value||'').trim().toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9]+/g,' ').trim()}
function caseDistrict(c,name){
 const n=normalizeLocationName(name),id=c.id;
 const exact={
  'bibi s bar':'Sector 5 — Central District','lapd tower':'Sector 5 — Central District','lapd interview suite':'Sector 5 — Central District','lapd headquarters':'Sector 5 — Central District','independent sentinel print room':'Sector 5 — Central District','city hall':'Sector 5 — Central District','courthouse':'Sector 5 — Central District',
  'sea wall':'Sector 12 — LAX Spaceport','sea wall docks':'Sector 12 — LAX Spaceport','dockside canteen':'Sector 12 — LAX Spaceport','warehouse district':'Sector 12 — LAX Spaceport',
  'wallace corporation':'Sector 4 — Industrial District','wallace corporation service lobby':'Sector 4 — Industrial District','memory labs':'Sector 4 — Industrial District','memory labs service entrance':'Sector 4 — Industrial District',
  'nightclub':'Sector 1 — Entertainment District','nightclub private booth':'Sector 1 — Entertainment District','unlicensed broadcast booth':'Sector 1 — Entertainment District',
  'memory clinic':'Sector 2 — Arts District','clinic':'Sector 2 — Arts District','university of los angeles medical center':'Sector 2 — Arts District'
 };
 if(exact[n])return exact[n];
 if(/sea wall|dock|port|container|ship|warehouse/.test(n))return 'Sector 12 — LAX Spaceport';
 if(/wallace|memory lab|dna row|mirrorware|factory/.test(n))return 'Sector 4 — Industrial District';
 if(/lapd|courthouse|sentinel|city hall|bar|office|interview/.test(n))return 'Sector 5 — Central District';
 if(/nightclub|club|broadcast|entertainment/.test(n))return 'Sector 1 — Entertainment District';
 if(/clinic|hospital|university|workshop|apartment/.test(n))return 'Sector 2 — Arts District';
 const byCase={
  'silent-witness':'Sector 5 — Central District','ghosts-machine':'Sector 4 — Industrial District','price-of-freedom':'Sector 5 — Central District','dead-air':'Sector 1 — Entertainment District','perfect-replacement':'Sector 4 — Industrial District','last-edition':'Sector 5 — Central District','beautiful-little-lies':'Sector 1 — Entertainment District','below-waterline':'Sector 12 — LAX Spaceport','memory-of-someone-else':'Sector 2 — Arts District','internal-affairs':'Sector 5 — Central District'
 };
 return byCase[id]||'Beyond Downtown';
}
function sync(c,collections=null){
 const ns=collections?collections.npcs:read(NK),ls=collections?collections.locations:read(LK);
 let nc=false,lc=false;
 (c.npcs||[]).forEach(name=>{
  if(!name||/^Create /i.test(name))return;
  let n=ns.find(x=>String(x?.name||'').trim().toLowerCase()===name.toLowerCase());
  if(!n){n={id:'solo-'+c.id+'-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,role:'SOLO CASE CONTACT',appearance:'',goal:'',connection:'',source:'solo-case'};ns.push(n);nc=true;}
  const cardRef=(c.cardRefs||[]).find(r=>r.name.toLowerCase()===name.toLowerCase());
  if(cardRef){
   nc=setIfChanged(n,'characterCard',cardRef.sourceImage||'')||nc;
   if(cardRef.profileFields&&JSON.stringify(n.profileFields)!==JSON.stringify(cardRef.profileFields)){n.profileFields=cardRef.profileFields;nc=true;}
  }
  nc=addUniqueValue(n,'tags','SOLO CASES')||nc;
  nc=addUniqueValue(n,'caseIds',c.id)||nc;
 });
 (c.scenes||[]).forEach(scene=>{
  const sceneKey=String(scene.id||normalizeLocationName(scene.name)).replace(/[^a-z0-9_-]+/gi,'-').toLowerCase();
  const id='case-location-'+c.id+'-'+sceneKey;
  const name=scene.displayName||scene.name||'CASE LOCATION';
  let l=ls.find(x=>x?.id===id);
  if(!l){l={id,name,place:scene.mapLabel||scene.mapPoint?.anchorName||'',environment:'CASE LOCATION',sector:scene.mapPoint?.sectorName||caseDistrict(c,name),description:'',caseGenerated:true,caseId:c.id,sceneId:scene.id};ls.push(l);lc=true;}
  lc=setIfChanged(l,'name',name)||lc;
  lc=setIfChanged(l,'place',scene.mapLabel||scene.mapPoint?.anchorName||l.place||'')||lc;
  lc=setIfChanged(l,'sector',scene.mapPoint?.sectorName||l.sector||caseDistrict(c,name))||lc;
  lc=setIfChanged(l,'caseGenerated',true)||lc;
  lc=setIfChanged(l,'caseId',c.id)||lc;
  lc=setIfChanged(l,'sceneId',scene.id||'')||lc;
  if(scene.mapPoint&&JSON.stringify(l.mapPoint)!==JSON.stringify(scene.mapPoint)){l.mapPoint=scene.mapPoint;lc=true;}
  lc=addUniqueValue(l,'tags','SOLO CASES')||lc;
  lc=addUniqueValue(l,'caseIds',c.id)||lc;
  if(!Array.isArray(l.caseEntries)){l.caseEntries=[];lc=true;}
  const entry={caseId:c.id,caseTitle:c.title,sceneId:scene.id,whyVisited:'Location listed in case file',description:scene.short||scene.overview||'Case location associated with '+c.title+'.',key:c.id+'|'+sceneKey};
  if(!l.caseEntries.some(x=>x?.key===entry.key)){l.caseEntries.push(entry);lc=true;}
  const description=l.caseEntries.map(x=>'['+x.caseTitle+'] '+x.whyVisited+' — '+x.description).join('\\n\\n');
  lc=setIfChanged(l,'description',description)||lc;
 });
 if(!collections){
  if(nc)write(NK,ns);
  if(lc)write(LK,ls);
 }
 return {npcsChanged:nc,locationsChanged:lc};
}
function syncStartupRecords(initialCases){
 const collections={npcs:read(NK),locations:read(LK)};
 let npcsChanged=syncCharacterCards(collections.npcs,false),locationsChanged=false;
 initialCases.forEach(c=>{
  const changed=sync(c,collections);
  npcsChanged=changed.npcsChanged||npcsChanged;
  locationsChanged=changed.locationsChanged||locationsChanged;
 });
 const beforeLegacyCount=collections.locations.length;
 collections.locations=collections.locations.filter(location=>
  !(location?.caseGenerated&&String(location.id||'').startsWith('solo-location-'))
 );
 if(collections.locations.length!==beforeLegacyCount)locationsChanged=true;
 if(npcsChanged)write(NK,collections.npcs);
 if(locationsChanged)write(LK,collections.locations);
}
function syncCaseLocation(c,scene,foundText=''){
 const ls=read(LK),sceneKey=String(scene.id||normalizeLocationName(scene.name||scene.location||'unknown')).replace(/[^a-z0-9_-]+/gi,'-').toLowerCase(),id='case-location-'+c.id+'-'+sceneKey,name=scene.displayName||scene.name||scene.location||'Unknown location';
 let l=ls.find(x=>x?.id===id);
 if(!l){l={id,name,place:scene.mapLabel||scene.mapPoint?.anchorName||'',environment:'CASE LOCATION',sector:scene.mapPoint?.sectorName||caseDistrict(c,name),description:'',caseGenerated:true,caseId:c.id,sceneId:scene.id};ls.push(l)}
 l.name=name;l.place=scene.mapLabel||scene.mapPoint?.anchorName||l.place||'';l.sector=scene.mapPoint?.sectorName||l.sector||caseDistrict(c,name);l.caseGenerated=true;l.caseId=c.id;l.sceneId=scene.id||'';
 if(scene.mapPoint)l.mapPoint=scene.mapPoint;
 l.caseIds=[c.id];l.caseEntries=Array.isArray(l.caseEntries)?l.caseEntries:[];
 const entry={caseId:c.id,caseTitle:c.title,sceneId:scene.id,whyVisited:scene.purpose||scene.short||'Investigation location',description:foundText||scene.overview||'Location visited during the investigation.',visitedAt:new Date().toISOString()};
 const entryKey=entry.caseId+'|'+sceneKey+'|'+normalizeLocationName(entry.whyVisited)+'|'+normalizeLocationName(entry.description);
 if(!l.caseEntries.some(x=>x.key===entryKey)){entry.key=entryKey;l.caseEntries.push(entry)}
 l.description=l.caseEntries.map(x=>'['+x.caseTitle+'] '+x.whyVisited+' — '+x.description).join('\\n\\n');write(LK,ls);
}

function label(p,s){p.append(el('span','data-label',s))}function para(p,s){p.append(el('p','',s))}function block(p,k,v){label(p,k);(Array.isArray(v)?v:[v]).forEach(x=>para(p,x))}
function unlock(id){if(id&&get(id)&&!state.unlocked.includes(id)){state.unlocked.push(id);save()}}
function availableIds(){return state.unlocked.filter(id=>get(id))}
function isUnlocked(c){return state.mode==='runner'||state.unlocked.includes(c.id)}
function assets(p,c){const ns=(c.newspaperRefs||[]).map(id=>papers.find(x=>x.id===id)).filter(Boolean);if(ns.length){label(p,'INDEPENDENT SENTINEL / HANDOUTS');ns.forEach(n=>{para(p,n.title+' · '+n.smog+' SMOG · '+n.temperature);para(p,n.topics.join(' / '))})}}
function recordVisit(progress,name,renderAfter=true){
 const c=get(state.active),scene=c?.scenes?.find(x=>normalizeLocationName(x.name)===normalizeLocationName(name)||normalizeLocationName(x.mapLocation)===normalizeLocationName(name));
 if(!c||!scene){save();if(renderAfter)render();return}
 const prior=state.lastVisit,alreadyHere=prior?.caseId===c.id&&prior?.sceneId===scene.id;
 progress.visited=[...new Set([...(progress.visited||[]),scene.name])];progress.activeScene=scene.id;progress.visitCounts=progress.visitCounts||{};progress.sceneChecks=progress.sceneChecks||{};
 if(!alreadyHere){
  const count=(progress.visitCounts[scene.id]||0)+1;progress.visitCounts[scene.id]=count;progress.activeVisitId=scene.id+'-'+count;
  progress.sceneChecks[progress.activeVisitId]=null;progress.countdownStarted=true;progress.countdownMigrationV122=true;progress.visitLog=Array.isArray(progress.visitLog)?progress.visitLog:[];
  progress.visitLog.push({visitId:progress.activeVisitId,sceneId:scene.id,location:scene.name,caseShift:(progress.elapsedShifts||0)+1,recordedAt:new Date().toISOString()});
  state.lastVisit={caseId:c.id,sceneId:scene.id,visitId:progress.activeVisitId};
 }else if(!progress.activeVisitId){progress.activeVisitId=scene.id+'-legacy';progress.sceneChecks[progress.activeVisitId]=null;state.lastVisit={caseId:c.id,sceneId:scene.id,visitId:progress.activeVisitId};}
 state.progress[c.id]=progress;
 const map=c.mapScenes?.find(x=>normalizeLocationName(x.location)===normalizeLocationName(scene.mapLocation||scene.name));syncCaseLocation(c,{...scene,purpose:map?.purpose||scene.short||'Investigation location'});
 save();
 if(!alreadyHere)BREvents.emit(BREvents.types.SOLO_LOCATION_VISITED,{caseId:c.id,caseTitle:c.title,sceneId:scene.id,location:scene.name});
 if(renderAfter)render();
}
function maps(p,c,solo=false,progress={}){if(!c.mapScenes?.length)return;label(p,'PHYSICAL MAP DEPLOYMENTS');c.mapScenes.forEach(m=>{const b=el('article','case-map-scene');b.append(el('h3','',m.location+' · '+m.size+' MAP'),el('p','',m.purpose));label(b,'TABLE SETUP');para(b,m.setup);label(b,'OBJECTIVES');para(b,m.objectives);label(b,'ENCOUNTER TRIGGER');para(b,m.trigger);label(b,'IF THE APPROACH FAILS');para(b,m.failure);if(solo){const v=el('button','text-button',progress.visited?.includes(m.location)?'LOCATION VISITED':'MARK LOCATION VISITED');v.type='button';v.disabled=progress.visited?.includes(m.location);v.addEventListener('click',()=>recordVisit(progress,m.location,Number(progress.locationCosts?.[m.location]||1)));b.append(v)}p.append(b)})}
function promptControls(p,c){if(!c.id.startsWith('generated-'))return;const ex=el('button','text-button','EXPORT CASE JSON');ex.type='button';ex.addEventListener('click',()=>downloadJSON(c.id+'.json',c));p.append(ex);label(p,'CASE PROMPT TITLE');const title=el('input','case-title-edit');title.type='text';title.maxLength=90;title.value=c.title;title.setAttribute('aria-label','Edit case prompt title');title.addEventListener('change',()=>{c.title=title.value.trim()||'UNFILED CASE';publishRunnerCaseMapIndex(cases);save();render()});p.append(title);const actions=el('div','case-prompt-actions');const del=el('button','outline-button danger-button','DELETE CASE PROMPT');del.type='button';del.addEventListener('click',()=>{if(!confirm('Delete this generated case prompt? This cannot be undone.'))return;state.generated=(state.generated||[]).filter(x=>x.id!==c.id);delete state.progress[c.id];state.active=null;cases=cases.filter(x=>x.id!==c.id);publishRunnerCaseMapIndex(cases);save();render()});actions.append(del);p.append(actions)}
function saveSoloPromotionPoints(delta){let draft={},files=[],id=BRStorage.getItem('br-player-active-file')||'';try{draft=JSON.parse(BRStorage.getItem('br-player-character-draft')||'{}')}catch(_){}try{files=JSON.parse(BRStorage.getItem('br-player-character-files')||'[]')}catch(_){}if(!draft||typeof draft!=='object')draft={};const before=Math.max(0,Number(draft['promotion points']||0)),after=Math.max(0,before+delta);draft['promotion points']=String(after);try{BRStorage.setItem('br-player-character-draft',JSON.stringify(draft));const file=files.find(x=>x.id===id);if(file){file.data=draft;BRStorage.setItem('br-player-character-files',JSON.stringify(files))}}catch(_){}return {before,after,applied:after-before}}
const CASE_CONCLUSIONS={"silent-witness":[["WHO WAS RESPONSIBLE?","The records contractor","The neighbour","The retired clerk","An LAPD archive officer"],["WHERE WAS THE COVER-UP ROOTED?","The records-transfer office","The apartment","The Wallace office","LAPD Tower"],["WHY WAS THE CLERK KILLED?","To conceal an illegal transfer of altered memory records","To conceal the neighbour’s Replicant identity","To steal retirement benefits","To hide an unrelated weapons shipment"],["WHAT REALLY HAPPENED?","The death was staged as an accident; the neighbour's recollection was deliberately blurred","The neighbour killed the clerk during a memory malfunction","The clerk faked their death","The clerk died accidentally replacing the wall panel"]],"ghosts-machine":[["WHO OR WHAT IS IMPERSONATING STAFF?","An autonomous system using archived behavioural profiles","The missing engineer","A Wallace security team","A Replicant employee changing credentials"],["WHERE DOES THE TRAIL LEAD?","The nightclub service relay","Wallace HQ","The Sea Wall docks","LAPD Tower"],["WHY WERE CREDENTIALS KEPT ACTIVE?","A colleague was buying time after the engineer discovered the system","The colleague was helping the system replace staff","The engineer was selling identities","Wallace wanted to conceal a power failure"],["WHAT HAPPENED TO THE ENGINEER?","The engineer is alive and hiding after discovering the impersonation system","The engineer was killed and copied","The engineer joined an escape network","The engineer is the autonomous system"]],"price-of-freedom":[["WHO SOLD THE IDENTITY TRAIL?","The broker","The residence owner","The missing Replicant","The intermediary"],["WHERE IS THE HAND-OFF?","The Trash Mesa transfer yard and its manifest","The LAPD interview suite","The memory clinic","The courthouse"],["WHY WAS THE REPlicant TARGETED?","The broker sold their identity trail to a trafficking group for profit","The owner wanted an unpaid debt","The Replicant stole LAPD records","The escape network wanted to expose the owner"],["WHAT REALLY HAPPENED?","The Replicant sought help to escape, but the safe route was compromised and they are hiding","The Replicant was stolen by force","The Replicant was killed during transfer","The Replicant returned voluntarily"]],"dead-air":[["WHO CONCEALED THE WARNING?","The supervisor","The Replicant technician","A street broadcaster","The power station operator"],["WHERE WAS THE WARNING ALTERED?","The power plant maintenance records","The Sea Wall docks","The nightclub broadcast booth","The LAPD evidence archive"],["WHY WAS THE WARNING SUPPRESSED?","To avoid the cost and disruption of shutting down the system","To frame a Replicant for trafficking","To conceal memory extraction","To hide a weapons shipment"],["WHAT CAUSED THE BLACKOUT?","A neglected component failed after the technician reported the danger","The technician deliberately overloaded the grid","An autonomous system shut down the district","A staged explosion destroyed the plant"]],"perfect-replacement":[["WHO EXPLOITED THE FAMILY’S CONCERNS?","The security adviser","The executive’s spouse","A Replicant replacement","The family physician"],["WHERE IS THE FINANCIAL TRAIL EXPOSED?","The courthouse and asset-transfer records","The Sea Wall maintenance section","The Sentinel print room","The nightclub service area"],["WHY WAS THE EXECUTIVE’S IDENTITY QUESTIONED?","The adviser exploited genuine medical changes to conceal financial fraud","The executive had been replaced by a Replicant","The family wanted the estate","The executive hid a memory service"],["WHAT REALLY HAPPENED?","The executive is human; medical treatment changed behaviour while a real fraud was concealed","A Replicant replaced the executive","The executive fabricated a medical crisis","The family framed the adviser"]],"last-edition":[["WHO FABRICATED PART OF THE STORY?","The journalist’s source","The editor","The governor","The procurement officer"],["WHERE WAS THE FINAL EDITION WITHHELD?","The Independent Sentinel print room","The courthouse","The LAPD archive","The nightclub booth"],["WHY WAS THE STORY DISTORTED?","To draw attention away from a genuine but narrower procurement scandal","To conceal Replicant trafficking","To protect the journalist from murder charges","To hide memory treatment"],["WHAT HAPPENED TO THE JOURNALIST?","The journalist is alive and hiding; the editor is protecting the source","The journalist was killed","The journalist left after finding a Replicant conspiracy","The editor invented the scandal"]],"beautiful-little-lies":[["WHO OPERATED THE PRIVATE MEMORY SERVICE?","A technician who copied private session records and accessed an implant without authorisation","The club host","The missing guest","A LAPD undercover officer"],["WHERE WAS THE MEMORY SERVICE OPERATING?","The nightclub and its service area","The courthouse","The Sea Wall","Wallace HQ reception"],["WHY WERE PRIVATE RECORDS COPIED?","To blackmail wealthy clients using private session material and implant-access data","To create replacement identities","To conceal procurement fraud","To erase evidence of a power fault"],["WHAT HAPPENED TO THE MISSING GUEST?","They discovered the operation and are held in a service area","They left voluntarily","They were killed during a failed procedure","They were recruited by LAPD"]],"below-waterline":[["WHO ORCHESTRATED THE COVER-UP?","The contractor","The Replicant supervisor","A dockworker","The missing worker"],["WHERE WERE THE WORKERS CONCEALED?","A sealed maintenance section beneath the Sea Wall","The Sentinel print room","The Wallace memory labs","The LAPD basement"],["WHY WERE THE DEFECTS CONCEALED?","To hide structural defects and remove witnesses before exposure","To protect a smuggling route","To conceal memory theft","To frame the supervisor for theft"],["WHAT REALLY HAPPENED?","A safety incident was staged; one missing worker is alive below the waterline","A storm killed all workers","The supervisor sabotaged construction","Workers abandoned the site after a pay dispute"]],"memory-of-someone-else":[["WHO CREATED THE FALSE RECALL CUE?","The memory engineer","The confessing Replicant","The victim’s partner","The LAPD investigator"],["WHERE WAS THE MEMORY TAMPERED WITH?","The memory clinic","The Sea Wall","The courthouse","The Sentinel print room"],["WHY WAS THE FALSE CONFESSION CREATED?","To conceal the real killer, who was present during the implant manipulation","To help the Replicant escape trafficking","To protect a Wallace executive","To hide a power failure"],["WHAT IS THE REPlicant’S TRUE ROLE?","The confession is sincere but false; the Replicant is both witness and victim","The Replicant committed the murder","The Replicant is the memory engineer","The Replicant invented the confession"]],"internal-affairs":[["WHO FILED THE FALSE ORDER?","A senior LAPD administrator","Inspector Crowley","The target officer","The courthouse clerk"],["WHERE WAS THE DORMANT CREDENTIAL USED?","An LAPD Tower terminal","The Sea Wall control room","The Sentinel print room","The Wallace service lobby"],["WHY WAS THE TARGET FORCED OUT?","They had uncovered evidence of a leak inside the department","They sold Replicant identities","They exposed memory theft","They falsified a maintenance report"],["WHAT REALLY HAPPENED?","A senior administrator used a dormant officer credential to file the order and silence the target","The target officer filed the order","The order was a legitimate retirement request","A Replicant fabricated the administrator’s identity"]],"the-last-light":[["WHO IS DIRECTING THE FINAL TRANSFER?","Quell, the LAPD-assigned DiJi","Dr. Soren Vale acting alone","Inspector Crowley","The journalist"],["WHERE IS THE FINAL TRANSFER TAKING PLACE?","Beneath the Sea Wall","Inside the LAPD Tower","At the Independent Sentinel","At Wallace HQ"],["WHY WERE THE EARLIER CASES CONNECTED?","Their evidence and cover-ups were exploited to conceal a covert identity exchange","They were all unrelated accidents","They were staged by the Replicant Underground","They were attempts to frame LAPD"],["WHAT MUST BE STOPPED?","The live transfer and archive purge beneath the Sea Wall","The newspaper distribution","A routine LAPD review","A corporate board meeting"]],"familiar-signature":[["WHO IS USING THE MAINTENANCE TOKEN?","Kessler’s property-management network","A Wallace Replicant technician","An LAPD administrator","The missing tenant"],["WHERE DOES THE TENANT’S RECORD TRAIL LEAD?","The property office and the vehicle bay","The LAPD Tower archive","Wallace Corporation","The bar’s private room"],["WHY DID THE TENANT DISAPPEAR?","Kessler used rent arrears and copied access cards to extort tenants","The tenant stole a Wallace identity","The Underground arranged an extraction","The tenant was hiding a Replicant fugitive"],["WHAT DOES THE REPEATED SIGNATURE PROVE?","A human maintenance credential was copied; it is not a Replicant identity trace","A Nexus-9 entered the building","An LAPD retirement order was filed","Quell directed the extortion"]]};
function conclusionReady(c,pr,scenes,unlocked){const r=pr.sceneResults||{},v=pr.visited||[];const finalId=c.finalScene||(scenes[scenes.length-1]||{}).id,final=scenes.find(x=>x.id===finalId);return !!(final&&unlocked.includes(final.id)&&v.includes(final.name)&&(final.actions||[]).length&&(final.actions||[]).every(a=>!!r[a.id]))}
function renderRunnerSetPieces(p,c){
 const pieces=c.setPieces||[];if(!pieces.length)return;
 const box=el('section','case-runner-setpieces');box.append(el('span','data-label','CHASES / COMBAT / SET PIECES'));
 pieces.forEach(piece=>{
  const item=el('article','case-task-card case-task-cards');item.append(el('strong','',piece.type||'FIELD SET PIECE'));
  para(item,piece.trigger||'A dramatic event may occur here.');if(piece.cards)para(item,piece.cards);if(piece.objective)para(item,piece.objective);if(piece.after)para(item,piece.after);const chaseType=piece.chaseType||(/FOOT CHASE/i.test(piece.type||'')?'foot':/GROUND VEHICLE CHASE/i.test(piece.type||'')?'ground':/AERIAL VEHICLE CHASE/i.test(piece.type||'')?'aerial':'');if(chaseType){const chaseKey=piece.id||c.id+'-'+piece.sceneId+'-'+chaseType;const chaseButton=el('button','outline-button case-start-chase','START '+chaseType.toUpperCase()+' CHASE');chaseButton.type='button';const chaseHost=el('div','case-chase-mount');chaseHost.hidden=true;chaseButton.addEventListener('click',()=>{chaseHost.hidden=!chaseHost.hidden;if(!chaseHost.dataset.ready&&window.BRChase){window.BRChase.mount(chaseHost,{type:chaseType,storageKey:'br-runner-setpiece-'+c.id+'-'+chaseKey});chaseHost.dataset.ready='true';state.runnerHeatApplied=state.runnerHeatApplied||{};state.runnerHeatApplied[c.id]=state.runnerHeatApplied[c.id]||[];if(piece.heatDelta&&!state.runnerHeatApplied[c.id].includes(chaseKey)){state.runnerHeatApplied[c.id].push(chaseKey);requestCaseHeatChange(c,piece.heatDelta,piece.heatReason||'The pursuit is visible to the public and draws attention.','case-chase');save()}}});item.append(chaseButton,chaseHost)}
  if(piece.combatants?.length&&piece.tacticId){
   const current=state.runnerCombatTactics?.[c.id]?.[piece.tacticId];
   if(Array.isArray(current)&&current.length){const rows=el('div','case-combat-tactic-results');rows.append(el('span','data-label','ENEMY TACTICS'));current.forEach(entry=>{const row=el('p','case-combat-tactic-row');row.append(el('strong','',entry.name),document.createTextNode(' · '+entry.tactic));rows.append(row)});item.append(rows)}
   const button=el('button','outline-button case-combat-tactic-button',Array.isArray(current)&&current.length?'REROLL TACTICS':'START COMBAT · ROLL TACTICS');button.type='button';
   button.addEventListener('click',()=>{state.runnerCombatTactics=state.runnerCombatTactics||{};state.runnerCombatTactics[c.id]=state.runnerCombatTactics[c.id]||{};state.runnerCombatTactics[c.id][piece.tacticId]=piece.combatants.map(name=>{const roll=Math.floor(Math.random()*8)+1,tactic=roll===1?'RECKLESS':roll<=4?'STRATEGIC':roll<=7?'CAREFUL':'COWARDLY';return {name,roll,tactic}});save();render()});item.append(button);
  }
  box.append(item);
 });
 p.append(box);
}

function attachCasePhotoEvidence(){
 (photoEvidence||[]).forEach(photo=>{
  const c=cases.find(x=>x.id===photo.placement?.caseId);if(!c)return;
  const scene=(c.scenes||[]).find(x=>x.id===photo.placement?.sceneId);if(!scene)return;
  if(scene.photoEvidence?.ref===photo.ref)return;
  const clue=[photo.clueTitle,photo.cluePlayerText,photo.placement.location,'photo'];
  c.clues=Array.isArray(c.clues)?c.clues:[];
  const existingIndex=c.clues.findIndex(x=>Array.isArray(x)&&x[0]===photo.clueTitle);
  const clueIndex=existingIndex>=0?existingIndex:c.clues.push(clue)-1;
  scene.photoEvidence={...photo,clueIndex};
  scene.actions=Array.isArray(scene.actions)?scene.actions:[];
  const actionId='photo-'+String(photo.ref||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  if(scene.actions.some(a=>a.id===actionId))return;
  scene.actions.push({
   id:actionId,
   title:'Examine crime-scene photograph · '+photo.ref,
   prompt:photo.playerPrompt,
   success:{text:photo.cluePlayerText,clueIndex},
   strong:{text:photo.strongSuccessText,clueIndex,bonusText:'The photographic detail has been recorded for comparison with the other evidence.'},
   failure:{text:photo.failureText,alternateText:photo.failureText,clueIndex},
   checkProfile:{tier:'routine',rationale:'The photograph is available as a handout. The visible contents can be examined directly; an OBSERVATION check is only needed if the players overlook a subtle detail.',suggestedChecks:['OBSERVATION'],failForward:'Do not hide the handout or its core information behind a failed roll. The image remains available; a failed check may simply leave a subtle detail unnoticed until corroborated elsewhere.'}
  });
 });
}
function renderScenePhotoEvidence(panel,c,scene){
 const photo=scene.photoEvidence;if(!photo)return;
 const box=el('section','case-photo-evidence case-photo-physical-handout');
 const head=el('div','case-photo-evidence-heading');head.append(el('span','data-label','PHYSICAL CASE FILE HANDOUT'),el('strong','',photo.ref+' · '+(photo.category||'EVIDENCE PHOTOGRAPH')));box.append(head);
 const prompt=el('div','case-photo-player-prompt');prompt.append(el('span','data-label','RETRIEVE THE ORIGINAL FILE'),el('p','', 'Take physical case file '+photo.ref+' from the supplied photograph handouts and examine it. '+(photo.playerPrompt||'Study the photograph carefully and describe what you notice.')));box.append(prompt);
 panel.append(box);
}

function renderSceneAssets(panel,c,scene,pr){
 const names=new Set(scene.npcs||[]),isSentinel=String(scene.name||'').toLowerCase().includes('sentinel')||scene.id===c.finalScene,news=isSentinel?(c.newspaperRefs||[]).map(id=>papers.find(x=>x.id===id)).filter(Boolean):[],tasks=el('details','case-field-tasks');
 tasks.append(el('summary','','SETUP CHECKS'));
 const people=el('article','case-task-card case-task-npc');people.append(el('strong','','NPCs / PEOPLE'));
 if(names.size){const records=read(NK);[...names].forEach(name=>{const npc=records.find(x=>String(x?.name||'').trim().toLowerCase()===name.trim().toLowerCase()),attitude=['FAVOURABLE','INDIFFERENT','HOSTILE'].includes(npc?.attitude)?npc.attitude:'INDIFFERENT',line=el('p','',name+' · '+attitude);people.append(line);if(attitude!=='INDIFFERENT')people.append(el('small','case-contact-effect',attitude==='FAVOURABLE'?'FAVOURABLE CONTACT · Apply Advantage to an appropriate check when this person actively helps. Their support may come with expectations.':'HOSTILE CONTACT · Apply Disadvantage to an appropriate cooperative check when their opposition matters. Their hostility may still create leverage or open a rival route.'))});people.append(el('small','','Use the contact’s attitude only when their help or opposition genuinely affects the action.'))}else people.append(el('p','','No named NPC is assigned to this scene.'));tasks.append(people);
 const map=(c.mapScenes||[]).find(m=>normalizeLocationName(m.location)===normalizeLocationName(scene.mapLocation||scene.name)),mapCard=el('article','case-task-card case-task-map');mapCard.append(el('strong','','MAP SETUP'));
 if(map){mapCard.append(el('p','',map.location+' · '+map.size+' MAP REQUIRED'),el('small','',map.setup||map.purpose||'Prepare the relevant map for this scene.'))}else mapCard.append(el('p','','No physical map setup required'),el('small','','This scene can be run using its description and investigation actions.'));tasks.append(mapCard);
 if(scene.photoEvidence&&state.mode==='runner'){const photoNotes=el('article','case-task-card case-task-photo-notes');photoNotes.append(el('strong','','PHOTOGRAPH ANALYSIS · GAME RUNNER ONLY'));(scene.photoEvidence.gameRunnerNotes||[]).forEach(note=>photoNotes.append(el('p','',note)));photoNotes.append(el('small','', 'Visible observations and proposed interpretations are separated in the evidence index. Do not treat uncertain details as established facts.'));tasks.append(photoNotes)}
 if(news.length){const newsCard=el('article','case-task-card case-task-cards');newsCard.append(el('strong','','NEWSPAPER / HANDOUT'));news.forEach(n=>{newsCard.append(el('p','',n.title+' · '+n.smog+' SMOG · '+n.temperature),el('small','',n.topics.join(' / ')))});tasks.append(newsCard)}
 (c.setPieces||[]).filter(x=>x.sceneId===scene.id).forEach(piece=>{const item=el('article','case-task-card case-task-cards');item.append(el('strong','',piece.type||'FIELD SET PIECE'));para(item,piece.trigger||'A dramatic event may occur here.');if(piece.cards)para(item,piece.cards);if(piece.objective)para(item,piece.objective);if(piece.after)para(item,piece.after);const chaseType=piece.chaseType||(/FOOT CHASE/i.test(piece.type||'')?'foot':/GROUND VEHICLE CHASE/i.test(piece.type||'')?'ground':/AERIAL VEHICLE CHASE/i.test(piece.type||'')?'aerial':'');if(chaseType){const chaseKey=piece.id||c.id+'-'+scene.id+'-'+chaseType;const chaseButton=el('button','outline-button case-start-chase','START '+chaseType.toUpperCase()+' CHASE');chaseButton.type='button';const chaseHost=el('div','case-chase-mount');chaseHost.hidden=true;chaseButton.addEventListener('click',()=>{chaseHost.hidden=!chaseHost.hidden;if(!chaseHost.dataset.ready&&window.BRChase){window.BRChase.mount(chaseHost,{type:chaseType,storageKey:'br-case-setpiece-'+c.id+'-'+chaseKey});chaseHost.dataset.ready='true';pr.heatAppliedSetPieces=pr.heatAppliedSetPieces||[];if(piece.heatDelta&&!pr.heatAppliedSetPieces.includes(chaseKey)){pr.heatAppliedSetPieces.push(chaseKey);requestCaseHeatChange(c,piece.heatDelta,piece.heatReason||'The pursuit is visible to the public and draws attention.','case-chase');state.progress[c.id]=pr;save()}}});item.append(chaseButton,chaseHost)}
  if(piece.combatants?.length&&piece.tacticId){const current=pr?.combatTactics?.[piece.tacticId];
   if(Array.isArray(current)&&current.length){const rows=el('div','case-combat-tactic-results');rows.append(el('span','data-label','ENEMY TACTICS'));current.forEach(entry=>{const row=el('p','case-combat-tactic-row');row.append(el('strong','',entry.name),document.createTextNode(' · '+entry.tactic));rows.append(row)});item.append(rows)}
   const button=el('button','outline-button case-combat-tactic-button',Array.isArray(current)&&current.length?'REROLL TACTICS':'START COMBAT · ROLL TACTICS');button.type='button';button.addEventListener('click',()=>{pr.combatTactics=pr.combatTactics||{};pr.combatTactics[piece.tacticId]=piece.combatants.map(name=>{const roll=Math.floor(Math.random()*8)+1,tactic=roll===1?'RECKLESS':roll<=4?'STRATEGIC':roll<=7?'CAREFUL':'COWARDLY';return {name,roll,tactic}});state.progress[c.id]=pr;save();render()});item.append(button);
  }tasks.append(item)});panel.append(tasks);
}

const CASE_CONCLUSION_EVIDENCE={
 "silent-witness":[[2,3],[3],[2,3],[0,1,3]],
 "ghosts-machine":[[2],[1],[2,3],[3]],
 "price-of-freedom":[[1,2],[2],[1,3],[0,1,2,3]],
 "dead-air":[[1,2],[1],[1,2],[0,1]],
 "perfect-replacement":[[2],[2],[0,1,2],[1,2]],
 "last-edition":[[0,3],[0],[2,3],[1,3]],
 "beautiful-little-lies":[[1,2],[1],[2],[0,1]],
 "below-waterline":[[1,2],[0,3],[1,2],[0,3]],
 "memory-of-someone-else":[[1,2],[2],[0,1,2],[0,1,2]],
 "internal-affairs":[[0,2],[0],[1,2],[0,2]],
 "the-last-light":[[0,2],[3,4],[0,1,2,3,4],[3,4]],
 "familiar-signature":[[1,2],[1,2],[1,2],[0,1]]
};
function isConclusionOptionKnown(option,c,pr,questionIndex=-1,choiceIndex=-1){
 const scenes=c.scenes||[],visited=pr.visited||[],found=pr.found||[];
 const required=CASE_CONCLUSION_EVIDENCE[c.id]?.[questionIndex];
 if(choiceIndex===0&&Array.isArray(required)&&!required.every(index=>found.includes(index)))return false;
 if(c.id==='the-last-light'&&questionIndex===0&&choiceIndex===0&&!(state.progress['beautiful-little-lies']?.found||[]).includes(2))return false;
 if(c.id==='the-last-light'&&questionIndex===2&&choiceIndex===0&&(!campaignEvidenceReady()||!campaignFindings().some(x=>x.kind==='COMBINATION')))return false;
 const knownPeople=new Set();
 scenes.forEach(scene=>{
  if(!visited.includes(scene.name))return;
  (scene.npcs||[]).forEach(name=>knownPeople.add(String(name).toLowerCase()));
 });
 (c.cardRefs||[]).forEach(card=>{
  const scene=scenes.find(x=>{
   const map={apartment:['Merrily'],office:['Sander Pim'],'lapd-tower':['Inspector Crowley'],'records-transfer':[]};
   return (map[x.id]||[]).includes(card.name);
  });
  if(scene&&visited.includes(scene.name))knownPeople.add(card.name.toLowerCase());
 });
 const text=String(option).toLowerCase();
 for(const person of [...(c.npcs||[]),...(c.cardRefs||[]).map(x=>x.name)]){
  const name=String(person).toLowerCase();
  if(name.length>2&&text.includes(name)&&!knownPeople.has(name))return false;
 }
 const normalise=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const locationVisited=location=>scenes.some(scene=>
  (normalise(scene.name)===normalise(location)||normalise(scene.mapLocation)===normalise(location))&&visited.includes(scene.name)
 );
 for(const scene of scenes){
  if(scene.name&&text.includes(String(scene.name).toLowerCase())&&!visited.includes(scene.name))return false;
  if(scene.mapLocation&&text.includes(String(scene.mapLocation).toLowerCase())&&!locationVisited(scene.mapLocation))return false;
 }
 for(let i=0;i<(c.clues||[]).length;i++){
  const clue=c.clues[i],location=Array.isArray(clue)?clue[2]:clue?.location;
  if(location&&text.includes(String(location).toLowerCase())&&!locationVisited(location))return false;
 }
 return true;
}
function applyRelationshipChoice(c,pr){
 if(pr.relationshipAppliedAt)return;
 const choice=(c.relationshipChoices||[]).find(x=>x.id===pr.relationshipChoice);if(!choice)return;
 const ns=read(NK),order=['HOSTILE','INDIFFERENT','FAVOURABLE'],changes=[];
 (choice.effects||[]).forEach(effect=>{
  if(!effect.npc)return;
  let npc=ns.find(x=>String(x?.name||'').trim().toLowerCase()===effect.npc.trim().toLowerCase());
  if(!npc){npc={id:'case-contact-'+effect.npc.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:effect.npc,role:'CASE CONTACT',source:'solo-case'};ns.push(npc)}
  const previous=order.includes(npc.attitude)?npc.attitude:'INDIFFERENT';
  const delta=Math.max(-1,Math.min(1,Number(effect.delta)||0)),current=order[Math.max(0,Math.min(2,order.indexOf(previous)+delta))];
  npc.attitude=current;npc.relationshipHistory=Array.isArray(npc.relationshipHistory)?npc.relationshipHistory:[];
  const note=effect.note||'The case changed this contact relationship.';
  npc.relationshipHistory.push({caseId:c.id,caseTitle:c.title,choice:choice.title,previous,current,note,recordedAt:new Date().toISOString()});
  npc.relationshipHistory=npc.relationshipHistory.slice(-12);changes.push({npc:npc.name,previous,current,note});
 });
 write(NK,ns);pr.relationshipAppliedAt=new Date().toISOString();pr.relationshipChanges=changes;pr.relationshipChoiceTitle=choice.title;if(choice.heatDelta)requestCaseHeatChange(c,choice.heatDelta,choice.heatReason||'The final decision changes how visible the investigation is.','case-resolution');
}
function renderConclusion(p,c,pr){
 const qs=CASE_CONCLUSIONS[c.id]||c.soloConclusionQuestions;if(!Array.isArray(qs)||!qs.length)return;
 const allDecisions=c.relationshipChoices||[];
 const priorQuellEvidence=(state.progress['beautiful-little-lies']?.found||[]).includes(2);
 const decisions=state.mode==='solo'
  ?allDecisions.filter(choice=>(choice.requiredClues||[]).every(index=>(pr.found||[]).includes(index))&&(c.id!=='the-last-light'||priorQuellEvidence))
  :allDecisions;
 const box=el('section','case-conclusion');box.append(el('span','data-label','LAPD · FINAL CASE ASSESSMENT'),el('h3','','CASE CONCLUSION'));
 para(box,'Review the evidence, choose how the case ends and consider what the investigation meant for the people involved.');
 const br=c.bladeRunnerBrief;
 if(br){
  const panel=el('section','case-decision-summary');panel.append(el('strong','','RDU OPERATIONAL BRIEF'));
  para(panel,br.assignment);para(panel,'TARGET STATUS · '+br.target);para(panel,'OPERATIONAL OBJECTIVE · '+br.objective);
  const disposition=el('div','case-disposition-panel');disposition.append(el('h4','','FINAL DISPOSITION'));
  para(disposition,'Record the operational decision. This is a campaign consequence tracker, not a core game mechanic.');
  const select=el('select','case-assessment-select');select.setAttribute('aria-label','Replicant or suspect disposition');
  const placeholder=el('option','','SELECT FINAL DISPOSITION');placeholder.value='';select.append(placeholder);
  const priorQuellEvidence=(state.progress['beautiful-little-lies']?.found||[]).includes(2);
  const availableOptions=state.mode==='solo'
   ?br.options.filter(([id,title,summary,flag,required=[]])=>
     (required||[]).every(index=>(pr.found||[]).includes(index))&&
     !(c.id==='the-last-light'&&['apprehend','order','retire'].includes(id)&&!priorQuellEvidence))
   :br.options;
  availableOptions.forEach(([id,title])=>{const o=el('option','',title);o.value=id;select.append(o)});
  const saved=pr.disposition||null;select.value=saved?.choice||'';
  const detail=el('p','case-disposition-detail');
  const savedOptionKnown=!!saved&&availableOptions.some(x=>x[0]===saved.choice);const updateDetail=()=>{const opt=availableOptions.find(x=>x[0]===select.value);detail.textContent=opt?opt[2]:saved?(savedOptionKnown?'Previously recorded: '+saved.title:'A previous disposition is recorded, but its details remain unconfirmed by the evidence currently available.'):'Choose an outcome supported by the evidence recovered in this case.'};
  updateDetail();select.addEventListener('change',updateDetail);disposition.append(select,detail);
  const orderLabel=el('label','case-reward-check');const order=el('input');order.type='checkbox';order.checked=!!pr.retirementOrderIssued;order.addEventListener('change',()=>{pr.retirementOrderIssued=order.checked;state.progress[c.id]=pr;save();const retire=availableOptions.find(x=>x[0]==='retire');const option=select.querySelector('option[value="retire"]');if(option)option.disabled=!order.checked;});orderLabel.append(order,el('span','','OFFICIAL LAPD RETIREMENT ORDER ISSUED AND VERIFIED · Required before recording this action.'));if(!availableOptions.some(x=>x[0]==='retire'))orderLabel.hidden=true;disposition.append(orderLabel);
  const retireOption=select.querySelector('option[value="retire"]');if(retireOption)retireOption.disabled=!pr.retirementOrderIssued;
  if(saved){const recorded=el('p','case-disposition-detail');recorded.textContent=savedOptionKnown?'RECORDED · '+saved.title+' · '+new Date(saved.at).toLocaleDateString():'PRIOR DISPOSITION RECORDED · DETAILS WITHHELD UNTIL SUPPORTING EVIDENCE IS AVAILABLE';disposition.append(recorded)}
  const record=el('button','outline-button','RECORD DISPOSITION');record.type='button';record.disabled=!select.value||(select.value==='retire'&&!pr.retirementOrderIssued);
  select.addEventListener('change',()=>{record.disabled=!select.value||(select.value==='retire'&&!pr.retirementOrderIssued)});
  record.addEventListener('click',()=>{const chosen=availableOptions.find(x=>x[0]===select.value);if(!chosen)return;if(chosen[0]==='retire'&&!pr.retirementOrderIssued)return;pr.disposition={choice:chosen[0],title:chosen[1],summary:chosen[2],consequence:chosen[3],at:new Date().toISOString()};state.progress[c.id]=pr;state.dispositionLedger=state.dispositionLedger||{};state.dispositionLedger[c.id]={caseTitle:c.title,...pr.disposition};save();render()});disposition.append(record);panel.append(disposition);box.append(panel);
 }
 if(pr.conclusionResult){
  const r=pr.conclusionResult,success=r.tier!=='critical-failure',cls=success?'assessment-success':'assessment-failed';
  const out=el('div','case-assessment-result '+cls);out.append(el('strong','',r.tier==='critical-success'?'CONCLUSION · COMPLETE':r.tier==='success'?'CONCLUSION · SUPPORTED':'CONCLUSION · NOT ESTABLISHED'),el('p','',r.score+' OF 4 CONCLUSION QUESTIONS CORRECT'));
  para(out,r.score===4?'Your reading of the evidence is consistent across all four questions.':r.score>=2?'The central account is supported, although some details remain uncertain.':'The evidence has not established the central account. Keep the distinction between a failed conclusion and professional misconduct.');box.append(out);
  if(pr.relationshipChoiceTitle){const d=el('div','case-decision-summary');d.append(el('strong','','YOUR CASE DECISION'),el('p','',pr.relationshipChoiceTitle));(pr.relationshipChanges||[]).forEach(x=>para(d,x.npc+' · '+x.previous+' → '+x.current+' · '+x.note));box.append(d)}
  if(r.pointsApplied){const legacy=el('div','case-points-applied');legacy.append(el('strong','','EARLIER REWARD ALREADY APPLIED'),el('p','', 'This case was rewarded under an earlier build. It will not be paid again. Future cases use the milestone reward cadence.'));box.append(legacy)}
  else if(r.rewardApplied){const done=el('div','case-points-applied');done.append(el('strong','','MILESTONE REWARDS APPLIED'),el('p','',(r.appliedPromotion>=0?'+':'')+r.appliedPromotion+' Promotion Points · '+(r.appliedHumanity>=0?'+':'')+r.appliedHumanity+' Humanity Points.'));box.append(done)}
  else{
   pr.rewardChecklist=pr.rewardChecklist||{promotionDuty:false,humanityCompassion:false,humanityPersonal:false};
   const progressPP=!pr.investigationMilestoneAwarded&&(pr.found||[]).length>=2?1:0,clearPP=success?1:0,previousProgressPP=pr.investigationMilestoneAwarded?1:0;
   const rewards=el('section','case-milestone-rewards');rewards.append(el('span','data-label','SOLO CAMPAIGN · MILESTONE REWARDS'),el('h4','','PROMOTION POINTS'));
   const progressLine=el('p','case-reward-line');progressLine.append(el('strong','',(previousProgressPP?'+1 ALREADY AWARDED':'+'+progressPP)+' · INVESTIGATIVE PROGRESS'),document.createTextNode(previousProgressPP?'Awarded during the investigation when the evidence first advanced the case.':progressPP?'Two or more distinct clues recovered and used to move the case forward.':'Earned at closure when at least two distinct clues have been recovered.'));rewards.append(progressLine);
   const clearLine=el('p','case-reward-line');clearLine.append(el('strong','', '+ '+clearPP+' · CLEARED CASE BONUS'),document.createTextNode(clearPP?'The case was successfully concluded.':'Only awarded for a successful case conclusion.'));rewards.append(clearLine);
   const dutyLabel=el('label','case-reward-check');const duty=el('input');duty.type='checkbox';duty.checked=!!pr.rewardChecklist.promotionDuty;duty.addEventListener('change',()=>{pr.rewardChecklist.promotionDuty=duty.checked;state.progress[c.id]=pr;save();refreshRewardTotal()});dutyLabel.append(duty,el('span','','+1 · PROFESSIONAL DUTY — You reported a fugitive to the RDU, apprehended a suspect, prevented serious harm, protected an officer, uploaded important evidence, reported proven officer misconduct or passed a Replicant Baseline Test.'));rewards.append(dutyLabel);
   rewards.append(el('h4','','HUMANITY POINTS'));
   const compassion=el('label','case-reward-check');const compassionInput=el('input');compassionInput.type='checkbox';compassionInput.checked=!!pr.rewardChecklist.humanityCompassion;compassionInput.addEventListener('change',()=>{pr.rewardChecklist.humanityCompassion=compassionInput.checked;state.progress[c.id]=pr;save();refreshRewardTotal()});compassion.append(compassionInput,el('span','','+1 · COMPASSION — You took a personal risk, protected someone vulnerable, made a meaningful connection or tried to talk someone down.'));rewards.append(compassion);
   const personal=el('label','case-reward-check');const personalInput=el('input');personalInput.type='checkbox';personalInput.checked=!!pr.rewardChecklist.humanityPersonal;personalInput.addEventListener('change',()=>{pr.rewardChecklist.humanityPersonal=personalInput.checked;state.progress[c.id]=pr;save();refreshRewardTotal()});personal.append(personalInput,el('span','','+1 · PERSONAL GROWTH — You engaged with a Key Memory or Key Relationship, refused an order on conscience, chose not to upload evidence to protect someone, played meaningful Downtime, learned something that changed your view or failed a Replicant Baseline Test.'));rewards.append(personal);
   const totals=el('div','case-reward-total');const summary=el('strong','');const detail=el('small','');totals.append(summary,detail);rewards.append(totals);
   function refreshRewardTotal(){const pp=progressPP+clearPP+(pr.rewardChecklist.promotionDuty?1:0),hp=(pr.rewardChecklist.humanityCompassion?1:0)+(pr.rewardChecklist.humanityPersonal?1:0);summary.textContent=(previousProgressPP?'+1 PP ALREADY AWARDED · ':'')+'READY TO CLAIM · '+pp+' PROMOTION POINTS · '+hp+' HUMANITY POINTS';detail.textContent='Maximum across this case: 3 Promotion Points and 2 Humanity Points. The investigative milestone may already have been applied during play.'}
   refreshRewardTotal();
   const apply=el('button','outline-button case-conclusion-apply','APPLY MILESTONE REWARDS TO CURRENT CHARACTER');apply.type='button';apply.addEventListener('click',()=>{if(r.rewardApplied)return;const promotion=progressPP+clearPP+(pr.rewardChecklist.promotionDuty?1:0),humanity=(pr.rewardChecklist.humanityCompassion?1:0)+(pr.rewardChecklist.humanityPersonal?1:0),payload={promotion,humanity,caseId:c.id,caseTitle:c.title};BREvents.emit(BREvents.types.SOLO_AWARD_POINTS,payload);if(!payload.applied){para(rewards,'No active character accepted the award. Open a character file and try again.');return}r.rewardApplied=true;r.appliedPromotion=payload.applied.promotion;r.appliedHumanity=payload.applied.humanity;r.awardedAt=new Date().toISOString();state.progress[c.id]=pr;save();render()});rewards.append(apply);box.append(rewards);
  }
  const losses=el('section','case-promotion-losses');losses.append(el('span','data-label','PROFESSIONAL CONDUCT · PROMOTION POINT LOSSES'),el('h4','','RECORD A KNOWN BREACH'));
  para(losses,'Only record a loss when the RDU learns of the incident through a witness, officer or report. Each recorded loss is −1 Promotion Point. Make a CONNECTIONS check for each recorded breach; on a failure, Holden assigns a disciplinary action.');
  const reasons=[['fugitive','Failed to apprehend a wanted fugitive when given the opportunity.'],['authority','Abused authority or acted unbecomingly as an officer.'],['order','Ignored or directly violated an order.'],['equipment','Lost LAPD-issued equipment.'],['innocent','Harmed or killed an innocent suspect or bystander.'],['media','Allowed negative media exposure or public controversy.'],['confidentiality','Exposed confidential case information to the media.'],['wallace','Accused Wallace Corp of wrongdoing without evidence.'],['baseline','Failed a Replicant Baseline Test.']];
  const lossSelect=el('select','case-assessment-select');lossSelect.setAttribute('aria-label','Promotion Point loss reason');const blank=el('option','','SELECT A REPORTED BREACH');blank.value='';lossSelect.append(blank);reasons.forEach(([id,text])=>{const option=el('option','',text);option.value=id;lossSelect.append(option)});losses.append(lossSelect);
  const lossButton=el('button','outline-button case-promotion-loss-button','RECORD BREACH · −1 PROMOTION POINT');lossButton.type='button';
const refreshLossButton=()=>{const used=(pr.promotionLosses||[]).some(x=>x.id===lossSelect.value);lossButton.disabled=!lossSelect.value;lossButton.textContent=used?'RECORD ANOTHER INCIDENT · −1':'RECORD BREACH · −1 PROMOTION POINT'};
lossSelect.addEventListener('change',refreshLossButton);refreshLossButton();
lossButton.addEventListener('click',()=>{const selected=reasons.find(x=>x[0]===lossSelect.value);if(!selected)return;pr.promotionLosses=Array.isArray(pr.promotionLosses)?pr.promotionLosses:[];if(pr.promotionLosses.some(x=>x.id===selected[0])&&!confirm('A breach of this type is already recorded. Is this a separate, additional incident?'))return;const entry={id:selected[0],reason:selected[1],recordedAt:new Date().toISOString()};pr.promotionLosses.push(entry);state.progress[c.id]=pr;save();const payload={promotion:-1,humanity:0,caseId:c.id,caseTitle:c.title};BREvents.emit(BREvents.types.SOLO_AWARD_POINTS,payload);entry.applied=payload.applied?.promotion??0;state.progress[c.id]=pr;save();render()});losses.append(lossButton);
  (pr.promotionLosses||[]).forEach((entry,index)=>{
   const item=el('article','case-promotion-loss-entry');item.append(el('strong','', '−1 PROMOTION POINT · '+entry.reason));
   if(!entry.connectionsResult){
    para(item,'CONNECTIONS CHECK · Resolve the check, then record the result below.');
    const actions=el('div','case-countdown-event-controls');
    [['success','CONNECTIONS · SUCCESS'],['failure','CONNECTIONS · FAILURE']].forEach(([result,title])=>{const b=el('button','text-button',title);b.type='button';b.addEventListener('click',()=>{entry.connectionsResult=result;entry.connectionsAt=new Date().toISOString();state.progress[c.id]=pr;save();render()});actions.append(b)});item.append(actions);
   }else if(entry.connectionsResult==='success'){
    para(item,'CONNECTIONS TEST · SUCCESS · No disciplinary action required.');
   }else{
    para(item,'CONNECTIONS TEST · FAILURE · Deputy Chief Holden must assign a disciplinary action.');
    if(entry.disciplinaryAction){para(item,'HOLDEN’S RULING · '+entry.disciplinaryAction);if(entry.disciplinaryNote)para(item,'RECORD · '+entry.disciplinaryNote)}
    else{
     const select=el('select','case-assessment-select');select.setAttribute('aria-label','Deputy Chief Holden disciplinary action');
     const empty=el('option','','SELECT DISCIPLINARY ACTION');empty.value='';select.append(empty);
     const sanctions=[
      ['Disciplinary Admonishment','CITATION'],['Official reprimand on record','CITATION'],['Reassignment of duties','CITATION'],
      ['Probational demotion with decreased pay · lose 1 Chinyen Point','CITATION'],['Permanent demotion with decreased pay · lose 1 Chinyen Point','CITATION'],
      ['Temporary suspension without pay · lose 2 Chinyen Points','CITATION'],['Extended suspension without pay · lose 2 Chinyen Points','CITATION'],['Internal Affairs review for alleged neglect of duties','CITATION']
     ];sanctions.forEach(([text])=>{const option=el('option','',text);option.value=text;select.append(option)});item.append(select);
     const record=el('button','outline-button','RECORD HOLDEN’S RULING');record.type='button';record.disabled=true;select.addEventListener('change',()=>{record.disabled=!select.value});
     record.addEventListener('click',()=>{if(!select.value)return;entry.disciplinaryAction=select.value;entry.disciplinaryAt=new Date().toISOString();state.progress[c.id]=pr;save();render()});item.append(record);
     para(item,'Apply any listed Chinyen deduction to the character sheet separately. The app records the ruling but does not alter Chinyen automatically.');
    }
   }
   losses.append(item);
  });box.append(losses);
  const report=el('div','case-conclusion-debrief');
  if(state.mode==='solo'){
   label(report,'EVIDENCE RECOVERED');
   const recovered=(c.clues||[]).map((clue,index)=>({clue,index})).filter(x=>(pr.found||[]).includes(x.index));
   if(recovered.length){
    recovered.slice(0,6).forEach(({clue})=>{
     const title=Array.isArray(clue)?clue[0]:clue.title;
     const detail=Array.isArray(clue)?clue[1]:clue.playerText||clue.detail;
     para(report,title+(detail?' — '+detail:''));
    });
   }else para(report,'No case clues were recorded as recovered. The final assessment is not supported by an evidence trail.');
   label(report,'YOUR CONCLUSION');
   (qs||[]).forEach((question,index)=>{
    const answer=pr.conclusionAnswers?.[index];
    if(answer)para(report,question[0]+' — '+answer);
   });
   const score=Number(pr.conclusionResult?.score||0);
   para(report,'Assessment: '+score+' of 4 conclusions matched the case record. This summary contains only evidence recovered in this investigation; anything not found remains unconfirmed.');
  }else{
   label(report,'GAME RUNNER ONLY · FULL SITUATION');
   para(report,c.truth);
  }
  box.append(report);p.append(box);return;
 }
 const form=el('div','case-conclusion-form'),submit=el('button','outline-button case-conclusion-submit','SUBMIT CASE CONCLUSION');submit.type='button';
 const canSubmit=()=>qs.every((_,i)=>!!pr.conclusionAnswers?.[i])&&(!decisions.length||decisions.some(x=>x.id===pr.relationshipChoice));
 if(decisions.length){
  const row=el('label','case-conclusion-question');row.append(el('strong','','YOUR DECISION · CONSEQUENCES'));
  const select=el('select','case-conclusion-select');select.setAttribute('aria-label','Case decision');const empty=el('option','','SELECT HOW YOU CLOSE THIS CASE');empty.value='';select.append(empty);
  decisions.forEach(x=>{const option=el('option','',x.title);option.value=x.id;select.append(option)});select.value=decisions.some(x=>x.id===pr.relationshipChoice)?pr.relationshipChoice:'';row.append(select);form.append(row);
  const summary=el('div','case-decision-summary');
  const update=()=>{const choice=decisions.find(x=>x.id===select.value);summary.replaceChildren();if(choice){para(summary,choice.summary||'This decision changes how the people involved regard you.');(choice.effects||[]).forEach(x=>para(summary,x.npc+' · '+(x.delta>0?'IMPROVE':x.delta<0?'WORSEN':'UNCHANGED')+' · '+(x.note||'')))}else para(summary,'Your decision changes the people involved. Favourable contacts may help on appropriate cooperative checks; hostile contacts may resist or open a rival route.');submit.disabled=!canSubmit()};
  select.addEventListener('change',()=>{pr.relationshipChoice=select.value;state.progress[c.id]=pr;save();update()});form.append(summary);update();
 }
 qs.forEach((q,i)=>{const row=el('label','case-conclusion-question');row.append(el('strong','',q[0]));const sel=el('select','case-conclusion-select');sel.setAttribute('aria-label',q[0]);const empty=el('option','','SELECT YOUR CONCLUSION');empty.value='';sel.append(empty);
  const choices=q.slice(1),known=choices.map((v,j)=>isConclusionOptionKnown(v,c,pr,i,j)),fallback=['An unidentified contact','A records clerk','A security guard','An unknown location'];const entries=choices.map((v,j)=>({label:known[j]?v:fallback[(i+j)%fallback.length],value:v}));const offset=(c.id.split('').reduce((n,ch)=>n+ch.charCodeAt(0),0)+i*7)%entries.length,ordered=[...entries.slice(offset),...entries.slice(0,offset)];
  ordered.forEach(entry=>{const op=el('option','',entry.label);op.value=entry.value;sel.append(op)});sel.value=pr.conclusionAnswers?.[i]||'';sel.addEventListener('change',()=>{pr.conclusionAnswers=pr.conclusionAnswers||{};pr.conclusionAnswers[i]=sel.value;state.progress[c.id]=pr;save();submit.disabled=!canSubmit()});row.append(sel);form.append(row);
 });
 submit.disabled=!canSubmit();submit.addEventListener('click',()=>{if(!canSubmit())return;const score=qs.reduce((n,q,i)=>n+(pr.conclusionAnswers[i]===q[1]?1:0),0),tier=score===4?'critical-success':score>=2?'success':'critical-failure';if(decisions.some(x=>x.id===pr.relationshipChoice))applyRelationshipChoice(c,pr);pr.conclusionResult={score,tier,submittedAt:new Date().toISOString(),rewardApplied:false};pr.caseOutcome=tier==='critical-failure'?'failed':'success';pr.closedAt=new Date().toISOString();state.progress[c.id]=pr;if(!state.completed.includes(c.id))state.completed.push(c.id);if(c.next)unlock(c.next);(c.discoveries||[]).forEach(d=>{if((pr.found||[]).includes(d.clueIndex))unlock(d.caseId)});if(state.chiefBriefingCaseId===c.id){state.chiefBriefingCaseId=null;state.chiefBriefing=false}state.lastVisit=null;rebuildSoloUnlocks();save();render()});
 form.append(submit);box.append(form);p.append(box);
}
function closeSoloCase(p,c,pr){
 if(state.coldCases.includes(c.id)){
  const cold=el('div','case-assessment-result assessment-failed');cold.append(el('strong','','COLD CASE · UNRESOLVED'),el('p','',pr.coldReopenMessage||'This investigation is suspended. Evidence and progress have been retained.'));p.append(cold);
  const reopen=el('button','outline-button','REOPEN INVESTIGATION');reopen.type='button';reopen.addEventListener('click',()=>{state.coldCases=state.coldCases.filter(id=>id!==c.id);state.progress[c.id]=pr;save();render()});p.append(reopen);
 }else if(!state.completed.includes(c.id)){
  const cold=el('button','outline-button case-cold-button','LET THIS CASE GO COLD');cold.type='button';cold.addEventListener('click',()=>{state.coldCases=[...new Set([...(state.coldCases||[]),c.id])];if(state.chiefBriefingCaseId===c.id){state.chiefBriefingCaseId=null;state.chiefBriefing=false}state.progress[c.id]=pr;save();render()});p.append(cold);
 }
 const reset=el('button','outline-button case-folder-reset','RESET CASE');reset.type='button';reset.addEventListener('click',()=>resetCase(c));p.append(reset);
}
function closeCase(p,c,pr){if(state.mode==='solo'){closeSoloCase(p,c,pr);return}if(state.coldCases.includes(c.id)){const cold=el('div','case-assessment-result assessment-failed');cold.append(el('strong','','COLD CASE · UNRESOLVED'),el('p','','This investigation was suspended without establishing the case. Evidence and progress have been retained.'));p.append(cold);const reopen=el('button','outline-button','REOPEN INVESTIGATION');reopen.type='button';reopen.addEventListener('click',()=>{state.coldCases=state.coldCases.filter(id=>id!==c.id);save();render()});p.append(reopen);return}const criteria=[['means','MEANS','Did the suspect have the ability and resources to commit the crime?'],['opportunity','OPPORTUNITY','Did the suspect have the chance to commit the crime?'],['motive','MOTIVE','Did the suspect have a reason to commit the crime?'],['intent','INTENT','Was the suspect in a sound state of mind?']];if(state.completed.includes(c.id)){const success=pr.caseOutcome==='success';const result=el('div','case-assessment-result '+(success?'assessment-success':'assessment-failed'));result.append(el('strong','',success?'CASE CLOSED · SUCCESS':'CASE CLOSED · FAILED'),el('p','',success?'All four burden-of-proof elements were supported by the investigation.':'One or more burden-of-proof elements were not established.'));p.append(result);return}label(p,'CASE ASSESSMENT');para(p,'Assess the evidence against each element. A case is successful only when all four are supported.');pr.assessment=pr.assessment||{};const panel=el('div','case-assessment-panel');criteria.forEach(([key,title,desc])=>{const row=el('div','case-assessment-row');row.append(el('strong','',title),el('p','',desc));const choice=el('select','case-assessment-select');choice.setAttribute('aria-label',title+' assessment');[['','NOT ASSESSED'],['supported','SUPPORTED BY EVIDENCE'],['unestablished','NOT ESTABLISHED']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;choice.append(o)});choice.value=pr.assessment[key]||'';choice.addEventListener('change',()=>{pr.assessment[key]=choice.value||null;state.progress[c.id]=pr;save();const ready=criteria.every(([k])=>!!pr.assessment[k]);done.disabled=!ready});row.append(choice);panel.append(row)});p.append(panel);const done=el('button','outline-button case-close-assessment','CLOSE CASE · RECORD ASSESSMENT');done.type='button';done.disabled=!criteria.every(([k])=>!!pr.assessment[k]);done.addEventListener('click',()=>{const success=criteria.every(([k])=>pr.assessment[k]==='supported');pr.caseOutcome=success?'success':'failed';pr.closedAt=new Date().toISOString();state.progress[c.id]=pr;state.completed.push(c.id);if(c.next)unlock(c.next);(c.discoveries||[]).forEach(d=>{if(pr.found.includes(d.clueIndex))unlock(d.caseId)});save();render()});p.append(done);const coldBtn=el('button','outline-button case-cold-button','LEAVE CASE UNRESOLVED · COLD CASE');coldBtn.type='button';coldBtn.addEventListener('click',()=>{if(!confirm('Suspend this investigation as a COLD CASE? Your progress and evidence will be preserved.'))return;state.coldCases=[...new Set([...state.coldCases,c.id])];state.progress[c.id]=pr;save();render()});p.append(coldBtn);}

const SOLO_FOLDER_TABS=[
 {id:'brief',label:'BRIEF',icon:'B',colour:'neutral',description:'Assignment cover sheet'},
 {id:'locations',label:'LOCATIONS',icon:'L',colour:'teal',description:'Known places and active scenes'},
 {id:'evidence',label:'EVIDENCE',icon:'E',colour:'amber',description:'Recovered clues and connections'},
 {id:'citizens',label:'LITIGANTS',icon:'L',colour:'violet',description:'Known people and contacts'},
 {id:'support',label:'SUPPORT',icon:'S',colour:'blue',description:'Services, records and operational assistance'},
 {id:'connections',label:'CONNECTIONS',icon:'N',colour:'green',description:'Investigation connections'},
 {id:'finding',label:'FINDING',icon:'F',colour:'red',description:'Submit the investigation'}
];
function soloKnownCitizens(c,pr){
 const visited=new Set(pr.visited||[]),known=new Map();
 (c.scenes||[]).forEach(scene=>{
  if(!visited.has(scene.name))return;
  (scene.npcs||[]).forEach(name=>{
   const key=String(name||'').trim().toLowerCase();if(!key)return;
   if(!known.has(key))known.set(key,{name:String(name).trim(),locations:[]});
   const item=known.get(key),location=scene.displayName||scene.name;
   if(!item.locations.includes(location))item.locations.push(location);
  });
 });
 return [...known.values()];
}
function renderSoloEvidence(parent,c,pr){
 const found=new Set(pr.found||[]),recovered=(c.clues||[]).map((clue,index)=>({clue,index})).filter(item=>found.has(item.index));
 const supportFindings=(Array.isArray(pr.resourceRequests)?pr.resourceRequests:[]).filter(req=>req.status==='complete'&&String(req.findings||'').trim());
 if(!recovered.length&&!supportFindings.length){const empty=el('section','case-folder-empty');empty.append(el('strong','','NO EVIDENCE ENTERED'),el('p','','Recovered clues and filed support findings will appear here as the investigation progresses.'));parent.append(empty);return}
 if(recovered.length){
  const heading=el('div','case-evidence-subheading');heading.append(el('span','data-label','RECOVERED CLUES'));parent.append(heading);
  recovered.forEach(({clue,index},position)=>{
   const title=Array.isArray(clue)?clue[0]:(clue.title||'UNTITLED EVIDENCE'),detail=Array.isArray(clue)?clue[1]:(clue.playerText||clue.description||clue.detail||''),source=Array.isArray(clue)?clue[2]:(clue.location||clue.source||'SOURCE NOT RECORDED'),kind=Array.isArray(clue)?clue[3]:(clue.type||'evidence');
   const card=el('article','case-folder-record case-folder-record-evidence');card.append(el('span','case-folder-record-ref','EVIDENCE '+String(position+1).padStart(2,'0')+' · '+String(kind||'EVIDENCE').toUpperCase()));
   card.append(el('h4','',title));if(detail)para(card,detail);card.append(el('small','case-folder-record-source','ORIGIN · '+source));parent.append(card);
  });
 }
 if(supportFindings.length){
  const heading=el('div','case-evidence-subheading case-evidence-support-heading');heading.append(el('span','data-label','FILED SUPPORT FINDINGS'));parent.append(heading);
  supportFindings.slice().reverse().forEach(req=>{
   const resource=(resourceCatalog||[]).find(x=>x.id===req.resourceId),scene=(c.scenes||[]).find(x=>x.id===req.relatedSceneId);
   const clue=req.relatedClueIndex!==null&&req.relatedClueIndex!==undefined?c.clues?.[Number(req.relatedClueIndex)]:null;
   const card=el('article','case-folder-record case-folder-record-support');
   card.append(el('span','case-folder-record-ref','SUPPORT RECORD · '+(req.outputLabel||resource?.outputLabel||'SERVICE RESPONSE')));card.append(el('h4','',req.title||resource?.title||'SUPPORT FINDING'));para(card,req.findings);
   if(scene)card.append(el('small','case-folder-record-source','LINKED LOCATION · '+(scene.displayName||scene.name)));
   if(clue)card.append(el('small','case-folder-record-source','CORRELATED EVIDENCE · '+(Array.isArray(clue)?clue[0]:clue.title||'RECOVERED CLUE')));
   parent.append(card);
  });
 }
}

function renderSoloCitizens(parent,c,pr){
 const known=soloKnownCitizens(c,pr),records=read(NK);

 if(!known.length){
  const empty=el('section','case-folder-empty');empty.append(el('strong','','NO LITIGANTS IDENTIFIED'),el('p','','People become part of this register when you encounter them during the investigation.'));parent.append(empty);return;
 }
 known.forEach(person=>{
  const record=records.find(item=>String(item.name||'').trim().toLowerCase()===person.name.toLowerCase());
  const attitude=['FAVOURABLE','INDIFFERENT','HOSTILE'].includes(record?.attitude)?record.attitude:'INDIFFERENT';
  const card=el('article','case-folder-record case-folder-citizen');
  const heading=el('div','case-folder-record-heading');
  heading.append(el('h4','',person.name),el('span','case-folder-attitude attitude-'+attitude.toLowerCase(),attitude));
  card.append(heading);
  if(record?.role)card.append(el('small','case-folder-record-source',String(record.role).toUpperCase()));
  card.append(el('p','case-folder-record-source','ENCOUNTERED · '+person.locations.join(' / ')));
  if(record?.relationshipHistory?.length){const latest=record.relationshipHistory[record.relationshipHistory.length-1];if(latest?.note)para(card,'LAST RECORDED · '+latest.note)}
  parent.append(card);
 });
}

function renderCaseEvidenceNetwork(parent,c,pr,scenes,unlocked){
 const ns='http://www.w3.org/2000/svg';
 const discoveredIds=new Set([...(unlocked||[]),...(pr.unlockedScenes||[])]);
 const visitedNames=new Set(pr.visited||[]);
 const locations=(scenes||[]).filter(scene=>discoveredIds.has(scene.id)||visitedNames.has(scene.name));
 const found=new Set((pr.found||[]).map(Number));
 const knownPeople=soloKnownCitizens(c,pr),sourceForClue=new Map();
 const locateSource=value=>{
  if(!value)return null;const key=normalizeLocationName(String(value));
  return locations.find(scene=>[scene.name,scene.displayName,scene.mapLocation].some(name=>name&&normalizeLocationName(name)===key))||null;
 };
 (scenes||[]).forEach(scene=>(scene.actions||[]).forEach(action=>{
  ['success','strong','failure'].forEach(result=>{
   const outcome=action[result]||{},indices=[...(Array.isArray(outcome.clueIndices)?outcome.clueIndices:[]),...(outcome.clueIndex!==undefined?[outcome.clueIndex]:[]),...(outcome.clue!==undefined?[outcome.clue]:[])];
   indices.forEach(index=>{const n=Number(index);if(Number.isInteger(n)&&found.has(n)&&!sourceForClue.has(n))sourceForClue.set(n,scene)});
  });
 }));
 const evidence=(c.clues||[]).map((clue,index)=>{
  if(!found.has(index))return null;
  const title=Array.isArray(clue)?clue[0]:(clue?.title||clue?.name||'Recovered evidence');
  const declaredSource=Array.isArray(clue)?clue[2]:(clue?.location||clue?.source||'');
  return {id:'evidence-'+index,type:'evidence',title:String(title),scene:locateSource(declaredSource)||sourceForClue.get(index)||null,index};
 }).filter(Boolean);
 const people=knownPeople.map((person,index)=>{
  const matched=(person.locations||[]).map(name=>locations.find(scene=>normalizeLocationName(scene.displayName||scene.name)===normalizeLocationName(name))).filter(Boolean);
  return {id:'litigant-'+index,type:'litigant',title:person.name,scenes:[...new Map(matched.map(scene=>[scene.id,scene])).values()]};
 });
 const groups=locations.map(scene=>({
  scene,
  evidence:evidence.filter(item=>item.scene?.id===scene.id),
  people:people.filter(person=>person.scenes[0]?.id===scene.id)
 }));
 const orphanEvidence=evidence.filter(item=>!item.scene);
 if(!locations.length&&!evidence.length&&!people.length){
  const empty=el('div','case-network-empty');empty.append(el('span','case-network-empty-mark','◇'),el('strong','','NO CONNECTIONS RECORDED'));parent.append(empty);return;
 }
 const mobileLayout=window.matchMedia?window.matchMedia('(max-width: 700px)').matches:(window.innerWidth||900)<=700;
 const svg=document.createElementNS(ns,'svg');
 const defs=document.createElementNS(ns,'defs');
 const gridPattern=document.createElementNS(ns,'pattern');
 gridPattern.setAttribute('id','case-network-grid');gridPattern.setAttribute('width','24');gridPattern.setAttribute('height','24');gridPattern.setAttribute('patternUnits','userSpaceOnUse');
 const gridPath=document.createElementNS(ns,'path');gridPath.setAttribute('d','M 24 0 L 0 0 0 24');gridPath.setAttribute('fill','none');gridPath.setAttribute('stroke','#87e9f3');gridPath.setAttribute('stroke-opacity','.055');gridPath.setAttribute('stroke-width','.7');
 gridPattern.append(gridPath);defs.append(gridPattern);
 svg.setAttribute('class','case-evidence-network-svg');
 svg.setAttribute('role','img');
 svg.setAttribute('aria-label','Evidence, locations and known citizens connection map');
 const mobileCanvasWidth=Math.max(200,Math.min(390,(window.innerWidth||393)-118));
 const svgWidth=mobileLayout?mobileCanvasWidth:718;
 const padding=mobileLayout?12:24;
 const leftX=padding,middleX=mobileLayout?0:270,rightX=mobileLayout?0:516;
 const maxNodeWidth=mobileLayout?svgWidth-padding*2:194;
 const palettes={location:{fill:'#123c42',stroke:'#48b9c4',text:'#e2f5f6',tag:'#83d7df'},evidence:{fill:'#4d3b20',stroke:'#c99b4d',text:'#f7edda',tag:'#e0b96e'},litigant:{fill:'#3d3150',stroke:'#9c80c8',text:'#f1eafa',tag:'#c8b3e8'}};
 const wrap=(value,max=20)=>{const words=String(value||'').trim().split(/\s+/),out=[];let line='';words.forEach(word=>{const candidate=line?line+' '+word:word;if(candidate.length>max&&line){out.push(line);line=word}else line=candidate});if(line)out.push(line);return out.length?out:['']};
 const nodeWidthFor=node=>{
  const title=String(node.title||''),words=title.split(/\s+/);
  const longest=Math.max(0,...words.map(word=>word.length));
  const ideal=Math.max(156,longest*6.1+28,Math.min(title.length,34)*5.1+38);
  return Math.max(mobileLayout?176:152,Math.min(maxNodeWidth,ideal));
 };
 const nodeLines=node=>wrap(node.title,Math.max(12,Math.floor((node.width-24)/6.15)));
 const nodeHeight=node=>Math.max(mobileLayout?58:62,(mobileLayout?36:38)+nodeLines(node).length*16);
 let cursorY=mobileLayout?24:34;
 const positioned=[],edges=[],locNodes=new Map(),personNodes=new Map();
 if(mobileLayout){
  groups.forEach(group=>{
   const locationTitle=group.scene.displayName||group.scene.name;
   const locSeed={title:locationTitle,type:'location'};
   const locWidth=nodeWidthFor(locSeed);
   const loc={id:'location-'+group.scene.id,type:'location',title:locationTitle,x:(svgWidth-locWidth)/2,y:cursorY,width:locWidth,height:0};
   loc.height=nodeHeight(loc);positioned.push(loc);locNodes.set(group.scene.id,loc);
   cursorY+=loc.height+18;
   const children=[
    ...group.evidence.map(node=>({node,type:'evidence'})),
    ...group.people.map(node=>({node,type:'litigant'}))
   ];
   children.forEach(entry=>{
    const seed={...entry.node,type:entry.type},width=nodeWidthFor(seed);
    const node={...seed,x:entry.type==='evidence'?padding:svgWidth-padding-width,y:cursorY,width,height:0};
    node.height=nodeHeight(node);positioned.push(node);
    if(entry.type==='evidence')edges.push({from:node,to:loc,type:'evidence'});
    else{personNodes.set(node.id,node);edges.push({from:loc,to:node,type:'litigant'})}
    cursorY+=node.height+12;
   });
   cursorY+=children.length?18:24;
  });
  if(orphanEvidence.length){
   cursorY+=8;
   orphanEvidence.forEach(item=>{
    const width=nodeWidthFor(item),node={...item,x:(svgWidth-width)/2,y:cursorY,width,height:0};
    node.height=nodeHeight(node);positioned.push(node);cursorY+=node.height+12;
   });
   cursorY+=10;
  }
 }else{
  groups.forEach(group=>{
   const locationTitle=group.scene.displayName||group.scene.name;
   const locSeed={title:locationTitle,type:'location'};
   const locWidth=nodeWidthFor(locSeed),locHeight=nodeHeight({...locSeed,width:locWidth});
   const evidenceSizes=group.evidence.map(item=>{const width=nodeWidthFor(item),node={...item,width};return{width,height:nodeHeight(node)}});
   const peopleSizes=group.people.map(item=>{const width=nodeWidthFor(item),node={...item,width};return{width,height:nodeHeight(node)}});
   const stackHeight=items=>items.reduce((sum,item)=>sum+item.height,0)+Math.max(0,items.length-1)*12;
   const leftHeight=stackHeight(evidenceSizes),rightHeight=stackHeight(peopleSizes);
   const groupHeight=Math.max(110,leftHeight+24,rightHeight+24,locHeight+24);
   const loc={id:'location-'+group.scene.id,type:'location',title:locationTitle,x:middleX,y:cursorY+(groupHeight-locHeight)/2,width:locWidth,height:locHeight};
   positioned.push(loc);locNodes.set(group.scene.id,loc);
   let y=cursorY+(groupHeight-leftHeight)/2;
   group.evidence.forEach((item,index)=>{
    const size=evidenceSizes[index],node={...item,x:leftX,y,width:size.width,height:size.height};
    positioned.push(node);edges.push({from:node,to:loc,type:'evidence'});y+=node.height+12;
   });
   y=cursorY+(groupHeight-rightHeight)/2;
   group.people.forEach((person,index)=>{
    const size=peopleSizes[index],node={...person,x:rightX,y,width:size.width,height:size.height};
    positioned.push(node);personNodes.set(person.id,node);y+=node.height+12;
   });
   cursorY+=groupHeight+34;
  });
  if(orphanEvidence.length){
   const heights=orphanEvidence.map(item=>{const width=nodeWidthFor(item);return{width,height:nodeHeight({...item,width})}});
   let y=cursorY+10;
   orphanEvidence.forEach((item,index)=>{
    const size=heights[index],node={...item,x:leftX,y,width:size.width,height:size.height};
    positioned.push(node);y+=node.height+12;
   });
   cursorY=y+10;
  }
 }
 // A litigant encountered at several locations remains one node, linked to every known location.
 people.forEach(person=>{const node=personNodes.get(person.id);if(!node)return;(person.scenes||[]).forEach(scene=>{const loc=locNodes.get(scene.id);if(loc&&!edges.some(edge=>edge.from===loc&&edge.to===node))edges.push({from:loc,to:node,type:'litigant'})})});
 const svgHeight=Math.max(mobileLayout?260:220,cursorY+20);
 svg.setAttribute('viewBox','0 0 '+svgWidth+' '+svgHeight);svg.setAttribute('preserveAspectRatio','xMinYMin meet');
 const background=document.createElementNS(ns,'rect');background.setAttribute('width',svgWidth);background.setAttribute('height',svgHeight);background.setAttribute('fill','url(#case-network-grid)');svg.append(defs,background);
 const edgeLayer=document.createElementNS(ns,'g');edgeLayer.setAttribute('class','case-network-edges');
 edges.forEach((edge,edgeIndex)=>{
  let sx,sy,tx,ty,d;
  if(mobileLayout){
   const sourceAbove=edge.from.y<edge.to.y;
   sx=edge.from.x+edge.from.width/2;tx=edge.to.x+edge.to.width/2;
   sy=sourceAbove?edge.from.y+edge.from.height:edge.from.y;
   ty=sourceAbove?edge.to.y:edge.to.y+edge.to.height;
   const curve=Math.max(16,Math.min(72,Math.abs(ty-sy)*.42));
   const c1=sourceAbove?sy+curve:sy-curve,c2=sourceAbove?ty-curve:ty+curve;
   d='M '+sx+' '+sy+' C '+sx+' '+c1+', '+tx+' '+c2+', '+tx+' '+ty;
  }else{
   const fromIsEvidence=edge.from.type==='evidence';
   if(fromIsEvidence){sx=edge.from.x+edge.from.width;sy=edge.from.y+edge.from.height/2;tx=edge.to.x;ty=edge.to.y+edge.to.height/2}
   else{sx=edge.from.x+edge.from.width;sy=edge.from.y+edge.from.height/2;tx=edge.to.x;ty=edge.to.y+edge.to.height/2}
   // Orthogonal, railway-style routing keeps every connection in the column gutter.
   const gutter=(sx+tx)/2+((edgeIndex%5)-2)*7;
   d='M '+sx+' '+sy+' H '+gutter+' V '+ty+' H '+tx;
  }
  const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('fill','none');
  path.setAttribute('stroke',edge.type==='evidence'?palettes.evidence.stroke:palettes.litigant.stroke);
  path.setAttribute('stroke-width','2');path.setAttribute('stroke-opacity','.76');path.setAttribute('stroke-linecap','round');edgeLayer.append(path);
  const dot=document.createElementNS(ns,'circle');dot.setAttribute('cx',tx);dot.setAttribute('cy',ty);dot.setAttribute('r','3');dot.setAttribute('fill',edge.type==='evidence'?palettes.evidence.stroke:palettes.litigant.stroke);edgeLayer.append(dot);
 });
 svg.append(edgeLayer);
 positioned.forEach(node=>{
  const palette=palettes[node.type],g=document.createElementNS(ns,'g');
  g.setAttribute('class','case-network-node case-network-node-'+node.type);
  const rect=document.createElementNS(ns,'rect');rect.setAttribute('x',node.x);rect.setAttribute('y',node.y);rect.setAttribute('width',node.width);rect.setAttribute('height',node.height);rect.setAttribute('rx','4');rect.setAttribute('fill',palette.fill);rect.setAttribute('fill-opacity','.95');rect.setAttribute('stroke',palette.stroke);rect.setAttribute('stroke-width','1.5');g.append(rect);
  const top=document.createElementNS(ns,'path');top.setAttribute('d','M '+(node.x+8)+' '+(node.y+1)+' H '+(node.x+node.width-8));top.setAttribute('stroke',palette.stroke);top.setAttribute('stroke-opacity','.48');top.setAttribute('stroke-width','2');g.append(top);
  const tag=document.createElementNS(ns,'text');tag.setAttribute('x',node.x+10);tag.setAttribute('y',node.y+16);tag.setAttribute('fill',palette.tag);tag.setAttribute('font-size','9');tag.setAttribute('font-family','Barlow Condensed, sans-serif');tag.setAttribute('letter-spacing','1.2');tag.textContent=node.type.toUpperCase();g.append(tag);
  nodeLines(node).forEach((line,index)=>{const t=document.createElementNS(ns,'text');t.setAttribute('x',node.x+10);t.setAttribute('y',node.y+35+index*16);t.setAttribute('fill',palette.text);t.setAttribute('font-size','12');t.setAttribute('font-family','Barlow Condensed, sans-serif');t.setAttribute('font-weight','600');t.textContent=line;g.append(t)});
  svg.append(g);
 });
 const box=el('section','case-network-box');
 const toolbar=el('div','case-network-toolbar');
 const toolbarTitle=el('div','case-network-toolbar-title');
 toolbarTitle.append(document.createTextNode('INVESTIGATION CONNECTIONS'),el('small','','EVIDENCE · LOCATIONS · KNOWN CITIZENS'));
 const zoomControls=el('div','case-network-zoom-controls');
 const zoomOut=el('button','case-network-zoom-button','−');zoomOut.type='button';zoomOut.setAttribute('aria-label','Zoom out');
 const zoomReadout=el('span','case-network-zoom-readout','100%');
 const zoomIn=el('button','case-network-zoom-button','+');zoomIn.type='button';zoomIn.setAttribute('aria-label','Zoom in');
 const reset=el('button','case-network-reset-view','↺');reset.type='button';reset.setAttribute('aria-label','Reset connection map view');
 zoomControls.append(zoomOut,zoomReadout,zoomIn,reset);toolbar.append(toolbarTitle,zoomControls);
 const viewport=el('div','case-network-viewport');viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Scrollable investigation connections map');
 const canvas=el('div','case-network-canvas');
 canvas.append(svg);viewport.append(canvas);
 const legend=el('div','case-network-legend');
 [['location','LOCATIONS'],['evidence','EVIDENCE'],['litigant','LITIGANTS']].forEach(([type,labelText])=>{const item=el('span','case-network-legend-item case-network-legend-'+type);item.append(el('i',''),document.createTextNode(labelText));legend.append(item)});
 box.append(toolbar,viewport,legend);parent.append(box);
 const baseWidth=svgWidth,baseHeight=svgHeight,minZoom=.62,maxZoom=1.5,initialZoom=mobileLayout?1:.88;let zoom=initialZoom,pointers=new Map(),drag=null,pinch=null;
 const applyZoom=(next,anchorX,anchorY)=>{const old=zoom,newZoom=Math.max(minZoom,Math.min(maxZoom,next)),x=anchorX===undefined?viewport.clientWidth/2:anchorX,y=anchorY===undefined?viewport.clientHeight/2:anchorY,contentX=(viewport.scrollLeft+x)/old,contentY=(viewport.scrollTop+y)/old;zoom=newZoom;canvas.style.width=(baseWidth*zoom)+'px';canvas.style.height=(baseHeight*zoom)+'px';zoomReadout.textContent=Math.round(zoom*100)+'%';viewport.scrollLeft=Math.max(0,contentX*zoom-x);viewport.scrollTop=Math.max(0,contentY*zoom-y)};
 canvas.style.width=(baseWidth*zoom)+'px';canvas.style.height=(baseHeight*zoom)+'px';zoomReadout.textContent=Math.round(zoom*100)+'%';
 zoomIn.addEventListener('click',()=>applyZoom(zoom+.12));zoomOut.addEventListener('click',()=>applyZoom(zoom-.12));reset.addEventListener('click',()=>{applyZoom(initialZoom,0,0);viewport.scrollTo({left:0,top:0,behavior:'smooth'})});
 viewport.addEventListener('wheel',event=>{event.preventDefault();const rect=viewport.getBoundingClientRect();const delta=Math.abs(event.deltaY)>Math.abs(event.deltaX)?event.deltaY:event.deltaX;applyZoom(zoom*(delta<0?1.08:.92),event.clientX-rect.left,event.clientY-rect.top)},{passive:false});
 viewport.addEventListener('pointerdown',event=>{
  if(event.target.closest('button'))return;
  const isTouch=event.pointerType==='touch';
  const isNode=!!event.target.closest('.case-network-node');
  // A mouse drag is a deliberate graph move only when it starts on a node.
  // Touch retains one-finger panning and two-finger pinch inside the graph.
  if(!isTouch&&!isNode)return;
  if(isTouch||isNode)viewport.setPointerCapture?.(event.pointerId);
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,pointerType:event.pointerType});
  if(pointers.size===1&&isTouch)drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
  if(pointers.size===1&&!isTouch&&isNode)drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
  if(pointers.size===2){
   const pts=[...pointers.values()],dx=pts[0].x-pts[1].x,dy=pts[0].y-pts[1].y;
   pinch={distance:Math.hypot(dx,dy),zoom,centerX:(pts[0].x+pts[1].x)/2,centerY:(pts[0].y+pts[1].y)/2};
   drag=null;
  }
 });
 viewport.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId))return;
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,pointerType:event.pointerType});
  if(pointers.size===2&&pinch){
   const pts=[...pointers.values()],dx=pts[0].x-pts[1].x,dy=pts[0].y-pts[1].y,distance=Math.hypot(dx,dy),rect=viewport.getBoundingClientRect();
   applyZoom(pinch.zoom*(distance/Math.max(1,pinch.distance)),pinch.centerX-rect.left,pinch.centerY-rect.top);
  }else if(pointers.size===1&&drag){
   viewport.scrollLeft=drag.left-(event.clientX-drag.x);viewport.scrollTop=drag.top-(event.clientY-drag.y);
  }
 });
 const release=event=>{
  pointers.delete(event.pointerId);
  if(!pointers.size){drag=null;pinch=null}
  else if(pointers.size===1){const pt=[...pointers.values()][0];drag=pt.pointerType==='touch'?{x:pt.x,y:pt.y,left:viewport.scrollLeft,top:viewport.scrollTop}:null;pinch=null}
 };
 viewport.addEventListener('pointerup',release);viewport.addEventListener('pointercancel',release);viewport.addEventListener('lostpointercapture',release);
}
function renderSoloFolder(p,c,pr,scenes,unlocked){
 const known=soloKnownCitizens(c,pr),requests=Array.isArray(pr.resourceRequests)?pr.resourceRequests:[];
 const foundCount=(pr.found||[]).length,ready=!!(pr.conclusionResult||conclusionReady(c,pr,scenes,unlocked));
 if(pr.activeFolderTab==='department')pr.activeFolderTab='support';
 if(pr.activePanel==='support'){pr.activePanel='location';pr.activeFolderTab='support'}
 const validTabs=SOLO_FOLDER_TABS.map(tab=>tab.id);
 if(!validTabs.includes(pr.activeFolderTab))pr.activeFolderTab='brief';
 const shell=el('section','case-folder-shell');
 const folderHead=el('div','case-folder-heading'),headCopy=el('div','case-folder-heading-copy');
 const caseNumbers={'silent-witness':'CASE 91.134-C','ghosts-machine':'CASE 87.042-W','price-of-freedom':'CASE 63.208-R','dead-air':'CASE 72.116-D','perfect-replacement':'CASE 84.203-P','last-edition':'CASE 68.091-L','beautiful-little-lies':'CASE 76.148-B','below-waterline':'CASE 59.227-W','memory-of-someone-else':'CASE 82.064-M','internal-affairs':'CASE 93.017-I','the-last-light':'CASE 99.001-L','familiar-signature':'CASE 71.052-F'};
 headCopy.append(el('strong','case-folder-heading-title',c.title),el('small','case-folder-number',caseNumbers[c.id]||'LAPD CASE FILE'));
 const closeControl=p.querySelector('.case-overlay-close');if(closeControl){closeControl.classList.add('case-folder-close');folderHead.append(headCopy,closeControl)}else folderHead.append(headCopy);
 shell.append(folderHead);
 const tabs=el('nav','case-folder-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Case folder sections');
 SOLO_FOLDER_TABS.forEach(tab=>{
  const active=pr.activeFolderTab===tab.id,button=el('button','case-folder-tab case-folder-tab-'+tab.colour+(active?' is-active':''));
  button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(active));button.setAttribute('aria-controls','case-folder-sheet');
  button.append(el('span','case-folder-tab-label',tab.label));
  button.addEventListener('click',()=>{
   pr.activeFolderTab=tab.id;pr.activePanel='location';state.progress[c.id]=pr;save();render();
   requestAnimationFrame(()=>{
    const overlay=host.querySelector('.case-detail-overlay');
    if(overlay)overlay.scrollTo({top:0,behavior:'smooth'});
    else window.scrollTo({top:0,behavior:'smooth'});
   });
  });
  tabs.append(button);
 });
 const selected=SOLO_FOLDER_TABS.find(tab=>tab.id===pr.activeFolderTab)||SOLO_FOLDER_TABS[0];
 const sheet=el('div','case-folder-sheet case-folder-sheet-'+selected.colour);sheet.id='case-folder-sheet';sheet.setAttribute('role','tabpanel');
 if(selected.id!=='locations')sheet.append(el('div','case-folder-sheet-header',selected.label+' / '+selected.description.toUpperCase()));
 const body=el('div','case-folder-sheet-body');
 if(selected.id==='brief'){
  body.append(el('span','data-label',c.briefingSource||'INITIAL BRIEFING'));
  para(body,c.brief||'No assignment briefing has been recorded.');
  const metrics=el('div','case-folder-cover-meta');
  [['EVIDENCE',String(foundCount)],['LOCATIONS',String(unlocked.length)],['LITIGANTS',String(known.length)],['SHIFTS',String(Number(pr.elapsedShifts)||0)]].forEach(([caption,value])=>{
   const metric=el('div','case-folder-cover-metric');metric.append(el('strong','',String(value)),el('small','',caption));metrics.append(metric);
  });
  body.append(metrics);

 }else if(selected.id==='locations'){
  renderInvestigation(body,c,pr);
 }else if(selected.id==='evidence'){
  renderSoloEvidence(body,c,pr);
 }else if(selected.id==='citizens'){
  renderSoloCitizens(body,c,pr);
 }else if(selected.id==='support'){
  renderCaseResources(body,c,pr);
 }else if(selected.id==='connections'){
  renderCaseEvidenceNetwork(body,c,pr,scenes,unlocked);
 }else if(selected.id==='finding'){
  body.append(el('span','data-label','RDU · FORMAL CASE DISPOSITION'));
  body.append(el('h3','case-folder-section-title','Submit finding'));
  if(ready)renderConclusion(body,c,pr);
  else{
   const pending=el('section','case-folder-pending');pending.append(el('strong','','INSUFFICIENT EVIDENCE TO CLOSE'));
   para(pending,'The investigation does not yet support a formal finding. Continue your enquiries or request department support before submitting a conclusion.');
   body.append(pending);
  }
  closeSoloCase(body,c,pr);
 }
 sheet.append(body);
 shell.append(tabs,sheet);p.append(shell);
 const overlay=p.closest('.case-detail-overlay')||p;
 let folderRailFrame=0;
 activeFolderRailUpdate=()=>{
  if(folderRailFrame)return;
  folderRailFrame=requestAnimationFrame(()=>{
   folderRailFrame=0;
   if(!shell.isConnected){activeFolderRailUpdate=null;return}
   const overlayRect=overlay.getBoundingClientRect();
   const tabsRect=tabs.getBoundingClientRect();
   // Use the viewport's actual clipping edge, not the overlay's moving top.
   // This works whether the page or the case-file panel is the scroll container.
   const visibleTop=Math.max(0,overlayRect.top);
   const tabsHavePassedTop=tabsRect.bottom<=visibleTop+3;
   shell.classList.toggle('case-folder-tabs-away',tabsHavePassedTop);
  });
 };
 overlay.addEventListener('scroll',notifyFolderRailScroll,{passive:true});
 requestAnimationFrame(()=>activeFolderRailUpdate&&activeFolderRailUpdate());
}
function render(){const playerExperience=document.documentElement.dataset.mode==='player';state.mode=playerExperience?'solo':'runner';host.hidden=!playerExperience;const runnerHost=document.getElementById('runnerCaseWorkspace');if(runnerHost)runnerHost.hidden=playerExperience;if(!playerExperience){document.body.classList.remove('case-file-open');host.replaceChildren();return;}document.body.classList.remove('case-file-open');if(state.mode==='solo'&&state.active)state.mapCaseId=state.active;refreshCaseMapContext();if(state.mode==='solo'&&!state.active)maybeIssueChiefBriefing();const preservedScrollY=window.scrollY,preservedOverlayScroll=host.querySelector('.case-detail-overlay')?.scrollTop||0;host.replaceChildren();
const hasPriorSoloProgress=Object.values(state.progress||{}).some(pr=>(pr.visited||[]).length||(pr.found||[]).length);
const awaitingChiefBriefing=state.mode==='solo'&&!state.chiefCaseIntroAcknowledged&&!hasPriorSoloProgress;
const caseCountTotal=state.mode==='solo'&&campaign.finalCaseId&&campaignProgress().stage===0?Math.max(0,cases.length-1):cases.length;
const top=el('div','case-workspace-top');
top.append(
 el('span','data-label',awaitingChiefBriefing?'SOLO CAMPAIGN BRIEFING':state.mode==='runner'?'CASE MANAGEMENT':'SOLO INVESTIGATION'),
 el('span','case-count',awaitingChiefBriefing?'INCOMING ASSIGNMENT · LOS ANGELES 2037':state.mode==='runner'?cases.length+' CASE FILES':availableIds().length+' / '+caseCountTotal+' FILES AVAILABLE')
);
host.append(top);

if(awaitingChiefBriefing){
 const intro=el('section','case-chief-intro');
 const activeId=BRStorage.getItem('br-player-active-file')||'';
 let selectedType=document.querySelector('[data-character="type"]')?.value||'';
 try{
  const files=JSON.parse(BRStorage.getItem('br-player-character-files')||'[]');
  const active=Array.isArray(files)?files.find(x=>x.id===activeId):null;
  selectedType=active?.data?.type||selectedType;
 }catch(_){}
 const human=selectedType==='Human',replicant=selectedType==='Replicant';
 intro.append(el('span','data-label','RDU · DEPUTY CHIEF HOLDEN'),el('h3','','THREE FILES. NO EASY ANSWERS.'));
 intro.append(el('span','data-label','CITY INTELLIGENCE · LOS ANGELES 2037'));
 para(intro,'Five years after the Blackout, Los Angeles is still rebuilding. The old datalink was erased in a single night; people learned to distrust clean digital records and keep paper copies close. Wallace Corporation helped restart the food supply with synthetic protein, restored confidence in off-world commerce and brought jobs back to Earth. Now its new headquarters is climbing over the skyline. The lights are returning. That does not mean the city has healed.');
 para(intro,'Replicants are back on Earth. Nexus-9s work beside humans, serve in uniform and appear in shop windows and apartment lobbies. The law has changed faster than the people living under it. The Empathy Movement still feeds public fear; the Replicant Rights Movement is demanding more than second-class status. Wallace calls this reintegration. On the street, it can look like a job lost, a door slammed, a threat scrawled on a wall or a neighbour who suddenly will not meet your eyes.');
 para(intro,'The RDU is expanding, and the new LAPD Tower looks impressive from the outside. Inside, the old guard is being asked to work beside a new generation while every decision is watched for proof that the Reintegration Program is failing. One bad call can become a headline. One careless report can put a witness in danger.');
 intro.append(el('span','data-label','DEPUTY CHIEF HOLDEN · DIRECTIVE'));
 para(intro,'Holden sets the three folders squarely on the desk. He has the measured voice of a man who has spent too many years explaining decisions to people who were not there. His patience is thin, but his attention is exact. “I have been in this department long enough to know the first version of a story is usually the version somebody needs you to believe. Do not come back with a neat answer. Come back with one we can prove.”');
 para(intro,human?'“You know what the old RDU instincts cost us. Some officers still see every Replicant as a threat; some citizens see every badge as a threat. You will be expected to show this new order can work. Do not mistake that expectation for trust. Do the job properly, and make the evidence speak.”':replicant?'“You will be watched more closely than your human colleagues. Wallace will hold you up as proof its designs can be trusted; critics will wait for one mistake to condemn the whole programme. Do not let either side turn you into a demonstration. Do the job, and make the evidence speak.”':'“Whatever your background, somebody will decide what your badge means before they hear what you have to say. Do not make the same mistake with the people in these files. Find out what happened before you decide who deserves the blame.”');
 para(intro,'“These are three separate investigations. Do not force a connection because a name or a corporate mark appears twice. Follow what you can prove, protect the people who cannot protect themselves, and record what you cannot establish as clearly as what you can. If the evidence points to a Replicant, prove it. If it points to a human, do not look away. And if the truth makes this department uncomfortable, all the better that we found it first.”');
 const acknowledge=el('button','outline-button case-chief-acknowledge','ACKNOWLEDGE & VIEW CASE FILES');
 acknowledge.type='button';
 acknowledge.addEventListener('click',()=>{state.chiefCaseIntroAcknowledged=true;save();render()});
 intro.append(acknowledge);
 host.append(intro);
 return;
}
const list=el('div','case-list');
const dossierProgress=state.mode==='solo'?campaignProgress():{stage:3,count:3,traces:[]};
const visibleCases=state.mode==='solo'
 ? cases.filter(c=>c.id!==campaign.finalCaseId)
 : [...cases];
if(state.mode==='solo'&&dossierProgress.stage>0&&get(campaign.finalCaseId))visibleCases.push(get(campaign.finalCaseId));
const soloCaseFileNumbers={
 'silent-witness':'CASE 91.134-C',
 'ghosts-machine':'CASE 87.042-W',
 'price-of-freedom':'CASE 63.208-R',
 'dead-air':'CASE 72.116-D',
 'perfect-replacement':'CASE 84.203-P',
 'last-edition':'CASE 68.091-L',
 'beautiful-little-lies':'CASE 76.148-B',
 'below-waterline':'CASE 59.227-W',
 'memory-of-someone-else':'CASE 82.064-M',
 'internal-affairs':'CASE 93.017-I',
 'the-last-light':'CASE 99.001-L',
 'familiar-signature':'CASE 71.052-F'
};
visibleCases.forEach(c=>{
 const isDossier=state.mode==='solo'&&c.id===campaign.finalCaseId;
 const stage=isDossier?dossierProgress.stage:3;
 const locked=state.mode==='solo'&&!isUnlocked(c)&&!(isDossier&&stage>=3);
 const pr=state.progress[c.id]||{},cold=state.mode==='solo'&&state.coldCases.includes(c.id);
 const closed=state.mode==='solo'?state.completed.includes(c.id):state.runnerClosed.includes(c.id);
 const outcome=state.mode==='solo'?(pr.caseOutcome||'failed'):'success',status=closed?'case-closed-'+outcome:'';
 const specialClass=isDossier?' case-hidden-dossier-card'+(stage===1?' case-hidden-dossier-hunch':stage===2?' case-hidden-dossier-theory':' case-hidden-dossier-open'):'';
 const b=el('button','case-list-card'+specialClass+(locked&&!isDossier?' case-redacted':'')+(cold?' case-cold':closed?' case-closed '+status:''));
 b.type='button';
 if(isDossier&&stage<3){
  b.append(el('span','case-hidden-dossier-banner',stage===1?'HUNCH':'THEORY'),
   el('strong','case-hidden-dossier-title','HIDDEN FILE'),
   el('span','case-card-theme',soloCaseFileNumbers[c.id]||'LAPD CASE FILE'));
  b.addEventListener('click',()=>renderHiddenCasePreview(host,stage));
 }else if(locked){
  b.disabled=true;
  b.append(el('strong','case-redacted-label','REDACTED'),el('small','',state.mode==='solo'?(soloCaseFileNumbers[c.id]||'LAPD CASE FILE'):'SEALED LAPD CASE FILE'),el('span','case-card-theme','ACCESS RESTRICTED'));
 }else{
  if(isDossier)b.append(el('span','case-hidden-dossier-banner case-hidden-dossier-open-banner','FORMAL INVESTIGATION AUTHORISED'));
  b.append(el('strong','',c.title),...(state.mode==='solo'?[]:[el('small','',c.subtitle)]),
   el('span','case-card-theme',state.mode==='solo'?(cold?'COLD CASE · ':closed?'CASE CLOSED · '+(outcome==='success'?'SUCCESS':'FAILED')+' · ':'')+(soloCaseFileNumbers[c.id]||'LAPD CASE FILE'):(cold?'COLD CASE · ':closed?'CASE CLOSED · ':'')+(c.theme||'CASE FILE').toUpperCase()));
  b.addEventListener('click',()=>{
   // Opening the file must not depend on optional record synchronisation succeeding.
   state.active=c.id;
   state.mapCaseId=c.id;
   if(!state.progress||typeof state.progress!=='object'||Array.isArray(state.progress))state.progress={};
   let currentProgress=state.progress[c.id];
   if(!currentProgress||typeof currentProgress!=='object'||Array.isArray(currentProgress))currentProgress={};
   if(!Array.isArray(currentProgress.found))currentProgress.found=[];
   if(!Array.isArray(currentProgress.visited))currentProgress.visited=[];
   if(!Array.isArray(currentProgress.unlockedScenes)){
    const scenes=Array.isArray(c.scenes)?c.scenes:[];
    currentProgress.unlockedScenes=Array.isArray(c.initialSceneIds)&&c.initialSceneIds.length
     ?[...c.initialSceneIds]
     :scenes.slice(0,Math.min(2,scenes.length)).map(scene=>scene.id);
   }
   if(!currentProgress.sceneResults||typeof currentProgress.sceneResults!=='object'||Array.isArray(currentProgress.sceneResults))currentProgress.sceneResults={};
   if(!currentProgress.visitCounts||typeof currentProgress.visitCounts!=='object'||Array.isArray(currentProgress.visitCounts))currentProgress.visitCounts={};
   if(!currentProgress.sceneChecks||typeof currentProgress.sceneChecks!=='object'||Array.isArray(currentProgress.sceneChecks))currentProgress.sceneChecks={};
   if(!Array.isArray(currentProgress.visitLog))currentProgress.visitLog=[];
   if(!currentProgress.activeFolderTab)currentProgress.activeFolderTab='brief';
   if(currentProgress.activePanel==='support'){currentProgress.activePanel='location';currentProgress.activeFolderTab='support'}
   state.progress[c.id]=currentProgress;

   // A malformed legacy NPC/location record must not prevent the case itself opening.
   try{sync(c)}catch(error){console.error('Case record synchronisation failed for '+c.id,error)}

   if(state.mode==='solo'){
    const scenes=Array.isArray(c.scenes)?c.scenes:[];
    const first=scenes.find(scene=>scene.id===currentProgress.activeScene)
     ||scenes.find(scene=>(c.initialSceneIds||[]).includes(scene.id))
     ||scenes[0];
    if(first){
     if(first.entryCheck&&!currentProgress.entryChecks?.[first.id]){
      currentProgress.pendingEntry=first.id;
     }else{
      try{recordVisit(currentProgress,first.name,false)}
      catch(error){console.error('Initial location recording failed for '+c.id,error)}
     }
    }
   }
   try{save()}catch(error){console.error('Case progress could not be saved for '+c.id,error)}
   try{
    render();
   }catch(error){
    console.error('Case file rendering failed for '+c.id,error);
    host.replaceChildren();
    const fallback=el('section','case-detail-panel case-detail-overlay case-detail-overlay-solo');
    const close=el('button','case-overlay-close','×');
    close.type='button';close.setAttribute('aria-label','Close case file');
    close.addEventListener('click',()=>{state.active=null;state.lastVisit=null;save();render()});
    fallback.append(close,el('span','data-label','LAPD CASE FILE'),el('h2','',c.title));
    para(fallback,c.brief||'The case briefing is not available.');
    para(fallback,'The case is open, but one section could not be rendered. Check the browser console for the recorded error.');
    host.append(fallback);
   }
  });
 }
 list.append(b);
});
host.append(list);
if(state.mode==='solo'){
 const connections=[];const add=(from,to,kind='sequence')=>{if(!to||!get(to))return;const key=from+'>'+to,existing=connections.find(x=>x.key===key);if(existing){if(kind==='evidence')existing.kind='evidence';return}connections.push({key,from,to,kind,pending:!(state.progress[to]?.visited||[]).length})};
 cases.forEach(source=>{const found=state.progress[source.id]?.found||[];(source.caseLinks||[]).forEach(link=>{if(found.includes(link.clueIndex)&&state.unlocked.includes(link.caseId))add(source.id,link.caseId,'evidence')});(source.discoveries||[]).forEach(link=>{if(found.includes(link.clueIndex)&&state.unlocked.includes(link.caseId))add(source.id,link.caseId,'evidence')});if(state.completed.includes(source.id)&&source.next&&state.unlocked.includes(source.next))add(source.id,source.next,'sequence')});
 const draw=()=>{list.querySelector('.case-red-string-layer')?.remove();list.querySelectorAll('.case-string-pin').forEach(x=>x.remove());const width=list.scrollWidth,height=list.scrollHeight,ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('class','case-red-string-layer');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.setAttribute('width',width);svg.setAttribute('height',height);svg.setAttribute('aria-hidden','true');const pin=(x,y,kind)=>{const node=el('i','case-string-pin case-string-pin-'+kind);node.style.left=(x-1.75)+'px';node.style.top=(y-1.75)+'px';list.append(node)};connections.forEach((edge,idx)=>{const a=list.querySelectorAll('.case-list-card')[visibleCases.findIndex(x=>x.id===edge.from)],b=list.querySelectorAll('.case-list-card')[visibleCases.findIndex(x=>x.id===edge.to)];if(!a||!b||a.classList.contains('case-redacted')||b.classList.contains('case-redacted'))return;const ax=a.offsetLeft,ay=a.offsetTop,aw=a.offsetWidth,ah=a.offsetHeight,bx=b.offsetLeft,by=b.offsetTop,bw=b.offsetWidth,bh=b.offsetHeight,acy=ay+ah/2,bcy=by+bh/2;const slotA=.12+((idx*0.237+0.11)%0.76),slotB=.12+(((idx+3)*0.193+0.29)%0.76);const start=bcy>=acy?{x:ax+aw*slotA,y:ay+ah}:{x:ax+aw*slotA,y:ay},end=bcy>=acy?{x:bx+bw*slotB,y:by}:{x:bx+bw*slotB,y:by+bh};const mid=(start.y+end.y)/2,path=document.createElementNS(ns,'path');path.setAttribute('d',`M ${start.x} ${start.y} C ${start.x} ${mid}, ${end.x} ${mid}, ${end.x} ${end.y}`);const colour=edge.kind==='evidence'?'green':'red';path.setAttribute('class',edge.kind==='evidence'?'case-green-string':'case-red-string');path.style.setProperty('--string-delay',idx*.08+'s');svg.append(path);pin(start.x,start.y,colour);pin(end.x,end.y,colour)});list.prepend(svg)};requestAnimationFrame(draw);window.addEventListener('resize',draw);if(connections.length){const legend=el('div','case-string-legend');legend.append(el('span','case-string-key case-string-key-red','CASE PROGRESSION'),el('span','case-string-key case-string-key-green','CLUE-LED LINK'));host.append(legend)}
}

// Disposition history remains stored, but the redundant register panel is hidden.
if(state.mode==='solo'&&!state.active)host.append(el('p','case-locked-guidance','LOCKED files open through case progress.'));
if(state.mode==='solo'){const resetAll=el('button','outline-button case-reset-all-button','RESET ALL CASE PROGRESS');resetAll.type='button';resetAll.addEventListener('click',resetAllCases);host.append(resetAll)}

if(!state.active){if(state.mode==='runner')para(host,'Select a file to open its complete case and hidden truth.');if(state.mode==='runner'){
const actions=el('div','case-library-actions');
const g=el('button','outline-button','GENERATE CASE PROMPT');g.type='button';g.addEventListener('click',generate);actions.append(g);
const t=el('button','outline-button','EXPORT BLANK TEMPLATE');t.type='button';t.addEventListener('click',exportTemplate);actions.append(t);
const i=el('button','outline-button','IMPORT CASE JSON');i.type='button';i.addEventListener('click',()=>filePicker.click());actions.append(i);
const filePicker=el('input');filePicker.type='file';filePicker.accept='.json,application/json';filePicker.hidden=true;filePicker.addEventListener('change',()=>importCase(filePicker.files?.[0]));actions.append(filePicker);host.append(actions)
}return}
const c=get(state.active);if(!c)return;const p=el('section','case-detail-panel case-detail-overlay'+(state.mode==='solo'?' case-detail-overlay-solo':''));const close=el('button','case-overlay-close','×');close.type='button';close.setAttribute('aria-label','Close case file');close.title='Close case file';close.addEventListener('click',()=>{state.active=null;state.lastVisit=null;save();render()});if(state.mode==='runner')p.append(close,el('span','data-label','FULL CASE FILE · GAME RUNNER'),el('h2','',c.title),el('p','case-subtitle',c.subtitle));else p.append(close);
if(state.mode==='runner'){
 promptControls(p,c);
 [['BRIEFING',c.brief],['HIDDEN TRUTH',c.truth],['MAIN NPCs',c.npcs],['LOCATIONS',c.scenes?.length?c.scenes.map(scene=>scene.displayName||scene.name):c.locations],['LEADS',c.leads],['FINAL CONFRONTATION',c.final],['AFTERMATH',c.outcomes]].forEach(([k,v])=>block(p,k,v));
 if(c.caseAudit){block(p,'CASE ARC',c.caseAudit.arc);block(p,'MOTIVES / INDEPENDENT TRUTH',c.caseAudit.motiveWeb);block(p,'WHAT IS NOT CONNECTED',c.caseAudit.independentTruth);block(p,'CAMPAIGN CONNECTIONS',c.caseAudit.campaignLinks||[]);block(p,'DELIBERATE RED HERRINGS',c.caseAudit.deliberateDeadEnds||[])}
 if(c.caseLinks?.length)block(p,'CROSS-CASE LEADS',c.caseLinks.map(x=>x.text+' → '+(get(x.caseId)?.title||x.caseId)));
 renderRunnerSetPieces(p,c);
 if(c.relationshipChoices?.length)block(p,'CASE DECISIONS / RELATIONSHIP CONSEQUENCES',c.relationshipChoices.map(x=>x.title+' — '+x.summary+' '+(x.effects||[]).map(y=>y.npc+': '+y.note).join(' ')));
 assets(p,c);maps(p,c);renderInvestigationGraph(p,c,state.progress[c.id]||{},true);block(p,'HYPOTHESIS CHECK',c.hypothesisQuestions||[]);if(c.next)block(p,'FOLLOW-ON CASE',get(c.next)?.title||c.next);
}
else{const pr=state.progress[c.id]||(state.progress[c.id]={found:[],visited:[],notes:'',hypothesis:'',submitted:false});const scenes=Array.isArray(c.scenes)?c.scenes:[],unlocked=pr.unlockedScenes||c.initialSceneIds||scenes.slice(0,Math.min(2,scenes.length)).map(scene=>scene.id);renderSoloFolder(p,c,pr,scenes,unlocked)}
if(state.mode==='runner'){const closed=state.runnerClosed.includes(c.id),toggle=el('button','outline-button case-runner-close-button',closed?'OPEN CASE':'CLOSE CASE');toggle.type='button';toggle.addEventListener('click',()=>{state.runnerClosed=closed?state.runnerClosed.filter(id=>id!==c.id):[...new Set([...state.runnerClosed,c.id])];save();render()});p.append(toggle)}host.append(p);requestAnimationFrame(()=>{window.scrollTo(0,preservedScrollY);const overlay=host.querySelector('.case-detail-overlay');if(overlay)overlay.scrollTop=preservedOverlayScroll})}
function suggestedChecksFor(action,scene,c,pr){
 const prompt=(action.prompt||'').toLowerCase(),source=((action.title||'')+' '+prompt+' '+(scene.name||'')+' '+(scene.overview||'')).toLowerCase();
 const clueIndices=[...new Set(['success','strong','failure'].flatMap(k=>{const o=action[k]||{};return [...(Array.isArray(o.clueIndices)?o.clueIndices:[]),...(o.clueIndex!==undefined?[o.clueIndex]:[])];}))];
 const clueIndex=clueIndices[0]!==undefined?clueIndices[0]:(pr?.found||[]).slice(-1)[0];
 const clueType=clueIndex!==undefined?String(c?.clues?.[clueIndex]?.[3]||'').toLowerCase():'';
 if(clueType==='physical'){
  if(/badge|reader|security|access point|lock|terminal/.test(source))return [['TECH','Check how the access system was bypassed or altered.'],['OBSERVATION','Examine the device and surrounding area for physical traces.']];
  return [['OBSERVATION','Examine the scene and identify useful physical details.'],['TECH','Use specialist knowledge if the object or equipment has a technical component.']];
 }
 if(clueType==='digital')return [['TECH','Interpret the diagnostic, access data or communications record.'],['OBSERVATION','Compare the record with other details and look for inconsistencies.']];
 if(clueType==='document')return [['OBSERVATION','Examine the document for omissions, alterations or inconsistencies.'],['TECH','Check metadata or a digital record if the document has an electronic source.'],['CONNECTIONS','Use an official contact or street source to obtain corroborating records.']];
 if(clueType==='witness')return [['CONNECTIONS','Find the right person or use a contact to get the conversation.'],['MANIPULATION','Persuade or pressure the witness if they have a reason to resist.'],['INSIGHT','Read the witness’s mood and judge whether their account is credible.']];
 if(clueType==='forensic')return [['OBSERVATION','Inspect the physical evidence and identify what does not fit.'],['MEDICAL AID','Use medical knowledge if the evidence concerns injury or a body.'],['TECH','Interpret specialist equipment or diagnostic output, where relevant.']];
 if(clueType==='recording'||clueType==='media')return [['OBSERVATION','Study the image or recording for useful details.'],['TECH','Enhance or interpret a digital recording or transmission.'],['CONNECTIONS','Trace the source or find someone who can authenticate it.']];
 if(/chase|pursu|flee|escape route/.test(source))return [['MOBILITY','Keep pace, climb or cross a dangerous route.'],['OBSERVATION','Keep sight of the target or read their movement.'],['DRIVING','Maintain or break a vehicle pursuit, if vehicles are involved.']];
 if(/interview|question|witness|testimony|persuad|convinc|negot|speak|conversation|contact|clerk|suspect/.test(source))return [['CONNECTIONS','Find the right person, use a contact or gain access.'],['MANIPULATION','Persuade or pressure someone who can help.'],['INSIGHT','Read the person’s mood and judge whether their account is credible.']];
 if(/security|credential|terminal|computer|digital|system|data|archive|record|log|signature|message|communication|decrypt|access|diagnostic/.test(source))return [['TECH','Interpret, access or manipulate a computer or security system.'],['OBSERVATION','Spot inconsistencies or useful details in the records or surroundings.']];
 if(/search|examin|inspect|trace|compare|evidence|forensic|detail|scene/.test(source))return [['OBSERVATION','Examine the area and identify useful physical details.'],['TECH','Interpret digital traces or specialist equipment, where relevant.']];
 return [['OBSERVATION','Examine the scene and identify details others may have missed.'],['CONNECTIONS','Find a person or contact who can corroborate the lead.']];
}
function approachComplications(c,scene){
 const norm=normalizeLocationName, map=(c.mapScenes||[]).find(m=>norm(m.location)===norm(scene.mapLocation||scene.name));
 const pieces=(c.setPieces||[]).filter(x=>x.sceneId===scene.id);
 const npc=(scene.npcs||[])[0];
 return [
  {title:'SECURITY OR AUTHORITY ALERTED',text:map?.trigger||'The attempted entry is logged. Staff or security now know the investigators are interested in this location.'},
  {title:'THE ROUTE IS CLOSED',text:map?.failure||'The immediate access route is blocked. The investigators must find another way in or obtain access through a different person.'},
  pieces.length?{title:pieces[0].type+' · ESCALATION',text:pieces[0].trigger+' '+(pieces[0].after||'')}:{title:'THE TARGET REACTS',text:(npc?npc+' becomes aware of the investigation. ':'')+'A witness withdraws, a suspect moves, or the relevant record is secured before the investigators can reach it.'}
 ];
}
function clueNameAlreadyInText(name,text){
 const ignored=new Set(['the','a','an','of','and','to','in','from','for']);
 const tokens=String(name||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>3&&!ignored.has(x));
 const result=String(text||'').toLowerCase();
 return tokens.some(token=>result.includes(token));
}
function meaningfulOutcomeBonus(primary,extra){
 if(!extra)return false;
 const text=String(extra).trim();
 if(/^(you also identify a useful connection or shortcut to the next lead|you gain a clearer picture of what awaits|the next location is identified more quickly)\.?$/i.test(text))return false;
 const words=value=>new Set(String(value||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>3));
 const a=words(primary),b=words(text);if(!a.size||!b.size)return true;
 const overlap=[...b].filter(x=>a.has(x)).length/b.size;
 return overlap<.72;
}
function sceneCheckResult(roll){
 if(roll===1)return {tier:'COMPLICATED',title:'COMPLICATED',detail:'The situation pushes back. Overcoming it may require extra time, a different approach, more resources, additional risk or Disadvantage.',example:'A witness turns hostile or tries to flee; corporate agents block access; the record is confidential and requires in-person access.'};
 if(roll<=5)return {tier:'CHALLENGING',title:'CHALLENGING',detail:'One or more meaningful skill rolls are required to proceed.',example:'A witness is reluctant, the scene needs a careful search, or a digital record requires a TECH check.'};
 if(roll<=7)return {tier:'ROUTINE',title:'ROUTINE',detail:'This probably does not require a skill roll. Do not roll for straightforward actions without meaningful uncertainty.',example:'A cooperative witness answers, obvious evidence is in view, or a routine record is easy to retrieve.'};
 return {tier:'FAVOURABLE',title:'FAVOURABLE',detail:'This probably needs no roll. If a roll is still required, make it with Advantage.',example:'A witness offers an unexpected insight, an obvious clue provides a break, or records connect to another part of the case.'};
}
function addSceneCheckModifier(pr,visitId,modifier,note){pr.sceneCheckModifiers=pr.sceneCheckModifiers||{};pr.sceneCheckModifiers[visitId]={modifier,skills:['ANY'],note,source:'SCENE CHECK'};}
function requestSoloExtraShift(c,location,source,extra={}){BREvents.emit(BREvents.types.SOLO_EXTRA_SHIFT,{source,caseId:c.id,caseTitle:c.title,location,...extra});}
function requestCaseHeatChange(c,delta,reason,source='case-file'){if(!Number(delta))return;BREvents.emit(BREvents.types.RUNNER_HEAT_CHANGE,{delta:Number(delta),reason,source,caseId:c?.id||'',caseTitle:c?.title||''});}
function renderSceneCheck(panel,c,scene,pr){
 const visitId=pr.activeVisitId||('legacy-'+scene.id);pr.sceneChecks=pr.sceneChecks||{};const existing=pr.sceneChecks[visitId],box=el('section','case-scene-check');
 box.append(el('span','data-label','SCENE CHECK · OPTIONAL SOLO PROCEDURE'),el('strong','case-scene-check-heading','ARRIVAL CONDITIONS'));
 if(!existing){para(box,'Roll one D8 on arrival to establish how difficult this location feels today. This is a scene-level guide, not a replacement for judging individual actions.');const b=el('button','outline-button case-scene-check-button','ROLL SCENE CHECK · D8');b.type='button';b.addEventListener('click',()=>{const roll=Math.floor(Math.random()*8)+1,result=sceneCheckResult(roll);pr.sceneChecks[visitId]={roll,...result,rolledAt:new Date().toISOString()};if(result.tier==='FAVOURABLE'){addSceneCheckModifier(pr,visitId,'advantage','If a skill check is still needed in this scene, take Advantage on the next relevant check.')}state.progress[c.id]=pr;save();render()});box.append(b);panel.append(box);return}
 const result=existing;box.append(el('strong','case-scene-check-result','D8 · '+result.roll+' · '+result.title),el('p','',result.detail),el('small','case-scene-check-example','EXAMPLES · '+result.example));
 if(result.tier==='COMPLICATED'&&!result.choice){
  para(box,'Choose how this complication affects the scene. The choice is yours; the app will not roll the skill check for you.');
  const choices=[['extra-shift','ADD 1 SHIFT','Spend more time working around the complication.'],['disadvantage','DISADVANTAGE','Take Disadvantage on the next relevant skill check in this scene.'],['alternative','CHANGE APPROACH','Use a different method, resource or route rather than repeating the same attempt.']];
  choices.forEach(([id,title,description])=>{const b=el('button','case-scene-check-choice');b.type='button';b.append(el('strong','',title),el('small','',description));b.addEventListener('click',()=>{result.choice=id;if(id==='disadvantage')addSceneCheckModifier(pr,visitId,'disadvantage','The scene is complicated; take Disadvantage on the next relevant skill check.');if(id==='alternative')addSceneCheckModifier(pr,visitId,'alternative','The first approach is compromised; try a different method or use another resource.');state.progress[c.id]=pr;save();if(id==='extra-shift')requestSoloExtraShift(c,scene.name,'scene-check-complication',{visitId});render()});box.append(b)});
 }else if(result.choice){para(box,'SCENE ADJUSTMENT · '+(result.choice==='extra-shift'?'One additional Shift spent.':result.choice==='disadvantage'?'The next relevant skill check is at Disadvantage.':'Use a different approach or resource for the next attempt.'));}
 else if(result.tier==='FAVOURABLE')para(box,'SCENE EDGE · Advantage is available on the next relevant skill check if a roll is still needed.');
 panel.append(box);
}
function renderCountdownEvents(parent,c,pr){
 const events=c.countdownEvents||[],status=pr.countdownEventStatus||{},pending=events.map((event,index)=>({event,index,state:status[index]||''})).filter(x=>x.state==='pending'||x.state==='intervening'),resolved=events.filter((_,index)=>['averted','consequence'].includes(status[index])).length,next=events.find((event,index)=>!status[index]);
 const box=el('section','case-countdown-events');box.append(el('h3','','EVENTS ON THE CLOCK'));
 if(next)para(box,'NEXT TRIGGER · SHIFT '+next.shift+' · '+Math.max(0,Number(next.shift)-(Number(pr.elapsedShifts)||0))+' SHIFT'+(Math.max(0,Number(next.shift)-(Number(pr.elapsedShifts)||0))===1?'':'S')+' REMAINING');
 if(!next)para(box,'ALL SCHEDULED COUNTDOWN EVENTS RESOLVED · '+resolved+'/'+events.length);
 else if(!pending.length)para(box,resolved+' OF '+events.length+' EVENTS RESOLVED. The countdown advances with every recorded Shift, wherever you spend it.');
 pending.forEach(({event,index,state:current})=>{
  const card=el('article','case-countdown-event');card.append(el('span','case-countdown-event-shift','TRIGGER · SHIFT '+event.shift),el('strong','',event.event||'A case event develops.'));
  if(current==='pending'){
   para(card,'You have a chance to intervene before this develops. You may let it happen, or spend one additional Shift to attempt to prevent it.');
   const controls=el('div','case-countdown-event-controls');
   const intervene=el('button','outline-button','INTERVENE · SPEND 1 SHIFT');intervene.type='button';intervene.addEventListener('click',()=>{pr.countdownEventStatus=pr.countdownEventStatus||{};pr.countdownEventStatus[index]='intervening';state.progress[c.id]=pr;save();requestSoloExtraShift(c,'COUNTDOWN · '+event.event,'solo-event-intervention',{countdownEventIndex:index});render()});
   const allow=el('button','text-button','LET IT DEVELOP');allow.type='button';allow.addEventListener('click',()=>resolveCountdownEvent(c,pr,index,false));controls.append(intervene,allow);card.append(controls);
  }else{
   const checks=event.interventionChecks||['OBSERVATION','CONNECTIONS'];para(card,'SUGGESTED CHECK · '+checks.join(' / ')+'. '+(event.interventionWhy||'Choose the skill that best fits your intervention.')+' Record whether the attempt succeeded.');
   const controls=el('div','case-countdown-event-controls');
   const success=el('button','text-button','SUCCESS · AVERT EVENT');success.type='button';success.addEventListener('click',()=>resolveCountdownEvent(c,pr,index,true));
   const failure=el('button','text-button','FAILURE · CONSEQUENCE OCCURS');failure.type='button';failure.addEventListener('click',()=>resolveCountdownEvent(c,pr,index,false));
   controls.append(success,failure);card.append(controls);
  }
  box.append(card);
 });parent.append(box);
}
function resolveCountdownEvent(c,pr,index,averted){
 const event=(c.countdownEvents||[])[index];if(!event)return;pr.countdownEventStatus=pr.countdownEventStatus||{};pr.countdownEventStatus[index]=averted?'averted':'consequence';
 if(!averted){pr.countdownModifiers=Array.isArray(pr.countdownModifiers)?pr.countdownModifiers:[];pr.countdownModifiers.push({id:c.id+'-'+index,skills:event.failureModifierSkills||event.interventionChecks||['OBSERVATION'],modifier:event.failureModifier||'disadvantage',reason:event.ifIgnored||'The case event was not averted.',event:event.event,remaining:1,createdAt:new Date().toISOString()});if(event.heatDelta)requestCaseHeatChange(c,event.heatDelta,event.heatReason||event.ifIgnored||'The countdown event has drawn attention.','case-countdown');}
 pr.countdownHistory=Array.isArray(pr.countdownHistory)?pr.countdownHistory:[];pr.countdownHistory.push({index,event:event.event,status:averted?'averted':'consequence',consequence:averted?'The event was prevented.':event.ifIgnored||'The event develops.',recordedAt:new Date().toISOString()});state.progress[c.id]=pr;save();render();
}
function actionSkillTags(action,scene,c,pr){
 const tags=new Set(suggestedChecksFor(action,scene,c,pr).map(x=>String(x[0]).toUpperCase()));
 const text=((action.title||'')+' '+(action.prompt||'')).toUpperCase();
 ['OBSERVATION','TECH','MEDICAL AID','CONNECTIONS','MANIPULATION','INSIGHT','STEALTH','MOBILITY','DRIVING','FORCE','STAMINA','CLOSE COMBAT','FIREARMS'].forEach(skill=>{if(text.includes(skill))tags.add(skill)});
 return tags;
}
function consumeCheckModifiers(pr,scene,action,c){
 const visitId=pr.activeVisitId||('legacy-'+scene.id);
 if(pr.sceneCheckModifiers?.[visitId])delete pr.sceneCheckModifiers[visitId];
 const tags=actionSkillTags(action,scene,c,pr);
 (pr.countdownModifiers||[]).forEach(mod=>{if(mod.remaining>0&&(mod.skills||['ANY']).some(skill=>skill==='ANY'||tags.has(String(skill).toUpperCase()))){mod.remaining=0;mod.consumedAt=new Date().toISOString()}});
}
function renderActiveCheckModifiers(panel,scene,pr){
 const visitId=pr.activeVisitId||('legacy-'+scene.id),mods=[];
 if(pr.sceneCheckModifiers?.[visitId])mods.push(pr.sceneCheckModifiers[visitId]);
 (pr.countdownModifiers||[]).filter(x=>x.remaining>0).forEach(x=>mods.push(x));
 if(!mods.length)return;const box=el('div','case-active-check-modifiers');box.append(el('span','data-label','ACTIVE CHECK CONDITIONS'));
 mods.forEach(mod=>{const skillText=(mod.skills||['ANY']).join(' / '),effect=mod.modifier==='advantage'?'ADVANTAGE':mod.modifier==='disadvantage'?'DISADVANTAGE':'ALTERNATIVE APPROACH';const line=el('p','');line.append(el('strong','',effect+' · '),document.createTextNode(skillText+' · '+(mod.note||mod.reason||'')));box.append(line)});
 panel.append(box);
}
function renderContactReputation(panel,scene){
 const records=read(NK),entries=(scene.npcs||[]).map(name=>({name,npc:records.find(x=>String(x?.name||'').trim().toLowerCase()===name.trim().toLowerCase())})).filter(x=>['FAVOURABLE','HOSTILE'].includes(x.npc?.attitude));
 if(!entries.length)return;const box=el('div','case-contact-reputation');box.append(el('span','data-label','RELATIONSHIP / REPUTATION'));
 entries.forEach(({name,npc})=>{const favourable=npc.attitude==='FAVOURABLE',line=el('p','');line.append(el('strong','',name+' · '+npc.attitude),document.createTextNode(favourable?' · If they actively help, an appropriate cooperative check may receive Advantage.':' · If they actively oppose you, an appropriate cooperative check may suffer Disadvantage. Their hostility may still open a rival route.'));box.append(line)});
 panel.append(box);
}
function resourcePPBalance(){let d={};try{d=BRStorage.getJSON('br-player-character-draft',{})||{}}catch(_){}return Math.max(0,Number(d['promotion points']||0))}
function resourceChinyenBalance(){let d={};try{d=BRStorage.getJSON('br-player-character-draft',{})||{}}catch(_){}return Math.max(0,Number(d['chinyen points']||0))}
function caseSupportGuidance(c,id){return (Array.isArray(c.resourceGuidance)?c.resourceGuidance:[]).find(x=>x.resourceId===id)||null}
function resourceCategoryName(r){return r.categoryLabel||({dispatch:'Dispatch & response',facility:'Facilities & custody',authority:'Legal authority',digital:'Records & intelligence',corporate:'Corporate records',forensics:'Forensics & surveillance',specialist:'Specialist & operational support',equipment:'Equipment & requisitions'}[r.category]||'LAPD resources')}
function applyResourceRequestPayment(req,c,pr){
 const cost=Math.max(0,Number(req.paymentCost??req.ppCost??0)),currency=req.paymentCurrency||'promotion';
 if(cost===0){req.paymentApplied=true;return true}
 if(req.paymentApplied||currency==='promotion'&&Number(req.promotionPointsApplied||0)>0||currency==='chinyen'&&Number(req.chinyenPointsApplied||0)>0){req.paymentApplied=true;return true}
 const balance=currency==='chinyen'?resourceChinyenBalance():resourcePPBalance();
 if(balance<cost){req.status='awaiting-payment';req.paymentShortfall=cost-balance;state.progress[c.id]=pr;save();return false}
 const payload={promotion:currency==='promotion'?-cost:0,chinyen:currency==='chinyen'?-cost:0,humanity:0,caseId:c.id,caseTitle:c.title,reason:'resource-request',resourceTitle:req.title,paymentCurrency:currency};
 BREvents.emit(BREvents.types.SOLO_AWARD_POINTS,payload);
 if(Number(payload.applied?.[currency]||0)!==-cost){req.status='awaiting-payment';req.paymentShortfall=Math.max(0,cost+Number(payload.applied?.[currency]||0));state.progress[c.id]=pr;save();return false}
 req.paymentApplied=true;req.paymentAppliedAt=new Date().toISOString();req.paymentShortfall=0;
 if(currency==='chinyen')req.chinyenPointsApplied=cost;else req.promotionPointsApplied=cost;
 state.progress[c.id]=pr;save();return true;
}
function approveResourceRequest(req,c,pr){
 if(Number(req.paymentCost??req.ppCost??0)>0&&!req.paymentApplied){req.status='awaiting-payment';state.progress[c.id]=pr;save();return false}
 req.status=Number(req.turnaroundShifts||0)>0?'pending':'complete';req.remainingShifts=Math.max(0,Number(req.turnaroundShifts||0));req.approvedAt=new Date().toISOString();
 if(req.status==='complete')req.completedAt={at:new Date().toISOString()};
 state.progress[c.id]=pr;save();return true;
}
function beginResourceRequest(req,c,pr){
 if(!applyResourceRequestPayment(req,c,pr))return false;
 req.requestedAt=req.requestedAt||new Date().toISOString();
 // Migrate older successful requests that were waiting only for payment.
 if(req.rollResult==='success'||!(Array.isArray(req.skills)&&req.skills.length))return approveResourceRequest(req,c,pr);
 req.status='awaiting-roll';state.progress[c.id]=pr;save();return true;
}
function recordResourceRequestRoll(c,pr,req,outcome){
 if(!applyResourceRequestPayment(req,c,pr)){render();return}
 req.rollResult=outcome;req.rollRecordedAt=new Date().toISOString();
 if(outcome==='failure'){
  req.status='failed';req.reprimand=req.paymentCurrency==='chinyen'&&(req.skills||[]).includes('CONNECTIONS');
  req.failureNote=req.reprimand?'The CONNECTIONS check failed. The Chinyen Points remain spent and the investigator is reprimanded.':Number(req.paymentCost??req.ppCost??0)>0?'The request was not approved. The Promotion Points remain spent, as required for a failed resource request.':'The request was not approved. No payment was required.';
  state.progress[c.id]=pr;save();render();return;
 }
 approveResourceRequest(req,c,pr);render();
}
function openCaseSupport(c,pr,id){
 pr.activeFolderTab='support';pr.activePanel='location';if(id)pr.selectedResourceId=id;
 state.active=c.id;state.progress[c.id]=pr;save();render();
 requestAnimationFrame(()=>{const o=host.querySelector('.case-detail-overlay');if(o)o.scrollTo({top:0,behavior:'smooth'});else window.scrollTo({top:0,behavior:'smooth'})});
}
function renderContextualCaseSupport(parent,c,pr,scene){
 const found=new Set(pr.found||[]);
 const options=(c.resourceGuidance||[]).filter(x=>(x.contextScenes||[]).includes(scene.id)&&(x.afterClueIndices||[]).every(i=>found.has(Number(i)))&&(c.resourceOptions||[]).includes(x.resourceId));
 if(!options.length)return;
 const cat=new Map((resourceCatalog||[]).map(x=>[x.id,x])),panel=el('section','case-contextual-support'),head=el('div','case-location-group-heading');
 head.append(el('strong','','RELATED CASE SUPPORT'),el('span','',options.length+' OPTIONS'));panel.append(head);
 para(panel,'Optional services that may help answer a question raised at this location. You do not need to request every service.');
 const rank={recommended:0,situational:1,later:2};
 options.slice().sort((a,b)=>(rank[a.relevance]??3)-(rank[b.relevance]??3)).slice(0,3).forEach(g=>{
  const r=cat.get(g.resourceId);if(!r)return;
  const card=el('article','case-contextual-support-item'),top=el('div','case-contextual-support-top');
  top.append(el('strong','',r.title),el('span','case-resource-relevance case-resource-relevance-'+(g.relevance||'situational'),({recommended:'RECOMMENDED',situational:'SITUATIONAL',later:'LATER'}[g.relevance]||'OPTIONAL')));
  card.append(top);para(card,g.question);
  const b=el('button','text-button case-contextual-support-open','REVIEW IN SUPPORT');b.type='button';b.addEventListener('click',()=>openCaseSupport(c,pr,r.id));card.append(b);panel.append(card);
 });
 parent.append(panel);
}
function renderCaseResources(parent,c,pr){
 const cat=Array.isArray(resourceCatalog)?resourceCatalog:[],allowed=Array.isArray(c.resourceOptions)&&c.resourceOptions.length?c.resourceOptions:cat.filter(x=>x.category!=='equipment').slice(0,7).map(x=>x.id);
 const original=allowed.map(id=>cat.find(x=>x.id===id)).filter(Boolean),rank={recommended:0,situational:1,later:2};
 const choices=original.slice().sort((a,b)=>(rank[caseSupportGuidance(c,a.id)?.relevance]??3)-(rank[caseSupportGuidance(c,b.id)?.relevance]??3)||original.indexOf(a)-original.indexOf(b));
 if(!choices.length){const empty=el('section','case-folder-empty');empty.append(el('strong','','NO CASE SUPPORT OPTIONS'),el('p','','No support services have been attached to this case.'));parent.append(empty);return}
 const box=el('section','case-resource-panel case-support-workspace'),intro=el('div','case-support-intro');
 intro.append(el('span','data-label','LAPD RESOURCE ACCESS'),el('h3','','CASE SUPPORT'));
 para(intro,'Requests are optional. Choose a service when it helps answer a specific investigative question; you do not need to use everything listed.');
 para(intro,'Official-channel requests are recorded in the case and personnel files. Costs, checks and turnaround are shown before submission.');box.append(intro);
 const pickLabel=el('label','case-resource-field-label case-resource-picker-label','SELECT A SERVICE'),picker=el('select','case-resource-picker');
 picker.setAttribute('aria-label','Select a case support service');
 const groups=new Map();
 choices.forEach(r=>{
  const category=resourceCategoryName(r);
  if(!groups.has(category)){const group=el('optgroup');group.label=category;groups.set(category,group);picker.append(group)}
  const g=caseSupportGuidance(c,r.id),suffix=g?.relevance==='recommended'?' · RECOMMENDED':g?.relevance==='later'?' · LATER':'';
  const option=el('option','',r.title+suffix);option.value=r.id;groups.get(category).append(option);
 });
 const initial=choices.find(x=>x.id===pr.selectedResourceId)||choices.find(x=>caseSupportGuidance(c,x.id)?.relevance==='recommended')||choices[0];
 picker.value=initial.id;pr.selectedResourceId=initial.id;pickLabel.append(picker);box.append(pickLabel);
 const detail=el('article','case-resource-detail case-support-detail'),historyBox=el('div','case-resource-log case-support-request-history');
 const renderRequests=()=>{
  historyBox.replaceChildren();const entries=(Array.isArray(pr.resourceRequests)?pr.resourceRequests:[]).filter(req=>choices.some(x=>x.id===req.resourceId));
  const h=el('div','case-support-history-heading');h.append(el('span','data-label','REQUEST HISTORY'),el('span','case-support-history-count',String(entries.length).padStart(2,'0')));historyBox.append(h);
  if(!entries.length){para(historyBox,'No support requests have been made for this case.');return}
  entries.slice().reverse().forEach(req=>{
   const r=choices.find(x=>x.id===req.resourceId)||{},item=el('article','case-resource-request'),top=el('div','case-resource-request-heading');
   top.append(el('strong','',req.title||r.title||'RESOURCE REQUEST'));
   const status={'awaiting-roll':'AWAITING SKILL CHECK','awaiting-payment':'PAYMENT REQUIRED',pending:'IN PROGRESS',complete:'RESULT AVAILABLE',failed:'REQUEST DENIED'}[req.status]||String(req.status||'RECORDED').toUpperCase();
   top.append(el('span','case-resource-status case-resource-status-'+req.status,status));item.append(top);
   const cost=Number(req.paymentCost??req.ppCost??0),payment=cost>0?String(cost)+(req.paymentCurrency==='chinyen'?' CHINYEN':' PP')+(req.advantage?' · ADVANTAGE':''):'NO POINT COST';
   para(item,[req.accessMethod,req.turnaround,payment].filter(Boolean).join(' · '));
   if(req.status==='awaiting-roll'){
    para(item,'Resolve '+(req.skills||[]).join(' + ')+' using the situation and difficulty set by the Game Runner. The payment has already been made and remains spent if the check fails.');
    const actions=el('div','case-resource-actions');
    [['success','REQUEST APPROVED · SUCCESS'],['failure','REQUEST DENIED · FAILURE']].forEach(([result,label])=>{const b=el('button','text-button',label);b.type='button';b.addEventListener('click',()=>recordResourceRequestRoll(c,pr,req,result));actions.append(b)});
    item.append(actions);
   }else if(req.status==='awaiting-payment'){
    const currency=req.paymentCurrency==='chinyen'?'Chinyen Points':'Promotion Points';
    para(item,'This request has not been submitted yet. It needs '+Number(req.paymentCost??req.ppCost??0)+' '+currency+'.');
    const retry=el('button','outline-button case-resource-start','RETRY PAYMENT · '+Number(req.paymentCost??req.ppCost??0)+' '+(req.paymentCurrency==='chinyen'?'CHINYEN':'PP'));
    retry.type='button';retry.addEventListener('click',()=>{beginResourceRequest(req,c,pr);render()});item.append(retry);
   }else if(req.status==='pending'){
    para(item,'The service is processing the request. '+Number(req.remainingShifts||0)+' Shift(s) remain before a response is available. Record these through the normal Shift tracker.');
   }else if(req.status==='complete'){
    const output=el('section','case-resource-output');output.append(el('span','data-label',req.outputLabel||r.outputLabel||'SERVICE OUTPUT'));
    para(output,req.expectedOutput||r.deliverable||r.casework||'Record the response returned by the service.');item.append(output);
    if(!req.findings)para(item,'The request is complete, but the returned information has not yet been filed in the case record.');
    const notes=el('textarea','case-resource-findings');notes.rows=4;notes.placeholder='Record the actual report, answer or assistance received. Keep observations separate from conclusions…';notes.value=req.findings||'';
    const sceneLabel=el('label','case-resource-field-label','LINK THIS FINDING TO A LOCATION'),sceneSelect=el('select','case-resource-related-scene');
    const noScene=el('option','','NO LOCATION LINK');noScene.value='';sceneSelect.append(noScene);
    const unlocked=new Set(pr.unlockedScenes||c.initialSceneIds||[]);
    (c.scenes||[]).filter(sc=>unlocked.has(sc.id)).forEach(sc=>{const opt=el('option','',sc.displayName||sc.name);opt.value=sc.id;sceneSelect.append(opt)});
    sceneSelect.value=req.relatedSceneId||'';sceneLabel.append(sceneSelect);
    const clueLabel=el('label','case-resource-field-label','CORRELATE WITH RECOVERED EVIDENCE · OPTIONAL'),clueSelect=el('select','case-resource-related-clue');
    const noClue=el('option','','NO EVIDENCE LINK');noClue.value='';clueSelect.append(noClue);
    (c.clues||[]).forEach((clue,index)=>{if(!(pr.found||[]).includes(index))return;const title=Array.isArray(clue)?clue[0]:(clue.title||'EVIDENCE '+(index+1)),opt=el('option','',title);opt.value=String(index);clueSelect.append(opt)});
    clueSelect.value=req.relatedClueIndex===null||req.relatedClueIndex===undefined?'':String(req.relatedClueIndex);clueLabel.append(clueSelect);
    const saveButton=el('button','text-button case-resource-save-findings','SAVE SUPPORT FINDING');saveButton.type='button';
    saveButton.addEventListener('click',()=>{req.findings=notes.value.trim();req.relatedSceneId=sceneSelect.value||'';req.relatedClueIndex=clueSelect.value===''?null:Number(clueSelect.value);req.findingsUpdatedAt=new Date().toISOString();state.progress[c.id]=pr;save();render()});
    item.append(notes,sceneLabel,clueLabel,saveButton);
   }else if(req.status==='failed'){
    para(item,req.failureNote||'The request was denied.');
    if(req.reprimand)item.append(el('span','case-resource-reprimand','REPRIMAND RECORDED · FAILED CONNECTIONS CHECK USING CHINYEN'));
   }
   historyBox.append(item);
  });
 };
 const renderDetail=()=>{
  const r=choices.find(x=>x.id===picker.value)||choices[0],guidance=caseSupportGuidance(c,r.id);pr.selectedResourceId=r.id;detail.replaceChildren();
  const head=el('div','case-support-detail-heading');head.append(el('span','data-label',resourceCategoryName(r).toUpperCase()),el('h4','',r.title));
  const relevance=guidance?.relevance||'available';head.append(el('span','case-resource-relevance case-resource-relevance-'+relevance,({recommended:'RECOMMENDED FOR THIS CASE',situational:'SITUATIONAL SUPPORT',later:'POSSIBLE LATER STEP',available:'AVAILABLE SERVICE'}[relevance]||'AVAILABLE SERVICE')));
  detail.append(head,el('p','case-resource-location',r.location),el('p','case-support-service-description',r.description||''));
  if(guidance){
   const q=el('section','case-support-guidance-block');q.append(el('span','data-label','INVESTIGATIVE QUESTION'),el('p','',guidance.question));
   const ask=el('section','case-support-guidance-block');ask.append(el('span','data-label','WHAT YOU ARE REQUESTING'),el('p','',guidance.request));
   const out=el('section','case-support-guidance-block case-support-expected');out.append(el('span','data-label',r.outputLabel||'EXPECTED OUTPUT'),el('p','',guidance.expectedOutput||r.deliverable||'A response from the selected service.'));
   detail.append(q,ask,out);
  }else{
   const generic=el('section','case-support-guidance-block');generic.append(el('span','data-label','HOW THIS MAY HELP'),el('p','',r.casework||r.description||'Use this service only when it addresses a defined investigative need.'),el('span','data-label','WHAT COMES BACK'),el('p','',r.deliverable||'A response from the selected service.'));detail.append(generic);
  }
  if(r.limitation)detail.append(el('p','case-support-limitation','LIMITS · '+r.limitation));
  let mode=null;
  if(r.modes?.length){
   const label=el('label','case-resource-field-label','ACCESS METHOD');mode=el('select','case-resource-mode');mode.setAttribute('aria-label','Access method');
   r.modes.forEach(m=>{const o=el('option','',m.title);o.value=m.id;mode.append(o)});label.append(mode);detail.append(label);
  }
  let ppInput=null;
  if(r.variablePP){
   const label=el('label','case-resource-field-label','PROMOTION POINTS · MINIMUM '+Number(r.ppMin||1));
   ppInput=el('input','case-resource-pp-input');ppInput.type='number';ppInput.min=String(r.ppMin||1);ppInput.max='99';ppInput.step='1';ppInput.value=String(r.ppMin||1);label.append(ppInput);detail.append(label);
  }
  const payment=el('select','case-resource-payment'),doubleLabel=el('label','case-resource-double-label'),doubleCheck=el('input','case-resource-double-check');doubleCheck.type='checkbox';
  doubleLabel.append(doubleCheck,document.createTextNode('SPEND TWICE THE REQUIRED PROMOTION POINTS FOR ADVANTAGE'));
  const terms=el('div','case-resource-terms'),balances=el('div','case-resource-balances'),start=el('button','outline-button case-resource-start','SUBMIT RESOURCE REQUEST');start.type='button';
  const renderTerms=()=>{
   const m=(r.modes||[]).find(x=>x.id===mode?.value)||r,skills=Array.isArray(m.skills||r.skills)?(m.skills||r.skills):[];
   const base=r.variablePP?Math.max(Number(r.ppMin||1),Math.floor(Number(ppInput?.value||r.ppMin||1))):Math.max(0,Number(m.ppMin??r.ppMin??0));
   const chinyenEligible=base>0&&skills.length===1&&skills[0]==='CONNECTIONS',previousCurrency=payment.value||'promotion';
   payment.replaceChildren();const pp=el('option','','PROMOTION POINTS');pp.value='promotion';payment.append(pp);
   if(chinyenEligible){const cy=el('option','','CHINYEN POINTS');cy.value='chinyen';payment.append(cy)}
   payment.value=chinyenEligible&&previousCurrency==='chinyen'?'chinyen':'promotion';payment.hidden=!chinyenEligible;
   const doubleEligible=base>0&&skills.length>0&&!m.advantage&&payment.value!=='chinyen';doubleLabel.hidden=!doubleEligible;if(!doubleEligible)doubleCheck.checked=false;
   const useDouble=doubleEligible&&doubleCheck.checked,cost=base*(useDouble?2:1),currency=payment.value||'promotion',advantage=!!m.advantage||useDouble;
   const rows=[['TURNAROUND',m.turnaround||r.turnaround||'Instant'],['POINT COST',base===0?'None':cost+' '+(currency==='chinyen'?'CHINYEN POINTS':'PROMOTION POINTS')],['SKILL CHECK',skills.length?skills.join(' + ')+(advantage?' · ADVANTAGE':''):'None listed'],['SERVICE',m.benefit||r.casework||'Official service request']];
   terms.replaceChildren();rows.forEach(([k,v])=>{const p=el('p','case-resource-term-line');p.append(el('strong','',k+' · '),document.createTextNode(v));terms.append(p)});
   terms.append(el('p','case-resource-official-note','OFFICIAL-CHANNEL REQUEST · RECORDED IN THE PERSONNEL AND CASE FILES'));
   balances.replaceChildren(el('span','','AVAILABLE · '+resourcePPBalance()+' PP'),el('span','','AVAILABLE · '+resourceChinyenBalance()+' CHINYEN'));
   start.disabled=false;start.textContent=r.existingFeature==='armory'?'USE THE RDU ARMORY':'SUBMIT RESOURCE REQUEST';
   start.dataset.cost=String(cost);start.dataset.currency=currency;start.dataset.skills=JSON.stringify(skills);start.dataset.advantage=String(advantage);
   start.dataset.turnaround=String(Number(m.turnaroundShifts??r.turnaroundShifts??0));start.dataset.method=m.title||r.location;start.dataset.turnaroundText=m.turnaround||r.turnaround||'Instant';
  };
  mode?.addEventListener('change',renderTerms);ppInput?.addEventListener('input',renderTerms);payment.addEventListener('change',renderTerms);doubleCheck.addEventListener('change',renderTerms);
  detail.append(payment,doubleLabel,terms,balances);
  if(r.mapAnchor){const locate=el('button','text-button case-resource-map-link','VIEW SERVICE LOCATION ON CITY MAP');locate.type='button';locate.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('br:locate-resource-anchor',{detail:{anchorId:r.mapAnchor,title:r.title,returnView:'cases',returnMode:'player',mapMode:'player'}})));detail.append(locate)}
  start.addEventListener('click',()=>{
   if(r.existingFeature==='armory'){document.getElementById('openRequisition')?.click();return}
   const skills=JSON.parse(start.dataset.skills||'[]'),cost=Number(start.dataset.cost||0),currency=start.dataset.currency||'promotion',turns=Number(start.dataset.turnaround||0);
   const req={id:'request-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),resourceId:r.id,title:r.title,category:resourceCategoryName(r),accessMethod:start.dataset.method||r.location,turnaround:start.dataset.turnaroundText||r.turnaround,turnaroundShifts:turns,remainingShifts:turns,ppCost:currency==='promotion'?cost:0,paymentCost:cost,paymentCurrency:currency,skills,advantage:start.dataset.advantage==='true',status:'awaiting-payment',paymentApplied:false,createdAt:new Date().toISOString(),findings:'',question:guidance?.question||r.description||'',requestPurpose:guidance?.request||r.casework||'',expectedOutput:guidance?.expectedOutput||r.deliverable||'',outputLabel:r.outputLabel||'SERVICE RESPONSE',limitation:r.limitation||'',relatedSceneId:guidance?.contextScenes?.[0]||pr.activeScene||null};
   pr.resourceRequests=Array.isArray(pr.resourceRequests)?pr.resourceRequests:[];pr.resourceRequests.push(req);state.progress[c.id]=pr;beginResourceRequest(req,c,pr);save();render();
  });
  detail.append(start);renderTerms();
 };
 picker.addEventListener('change',()=>{pr.selectedResourceId=picker.value;state.progress[c.id]=pr;save();renderDetail();renderRequests()});
 box.append(detail,historyBox);parent.append(box);renderDetail();renderRequests();
}
function graphClueIndices(outcome){
 if(!outcome)return [];
 return [...new Set([
  ...(Array.isArray(outcome.clueIndices)?outcome.clueIndices:[]),
  ...(outcome.clueIndex!==undefined?[outcome.clueIndex]:[]),
  ...(outcome.clue!==undefined?[outcome.clue]:[])
 ].map(Number).filter(index=>Number.isInteger(index)&&index>=0))];
}
function graphNodeText(value){return String(value||'').replace(/\s+/g,' ').trim()}
function buildInvestigationGraph(c,pr={},runnerMode=false){
 const scenes=Array.isArray(c.scenes)?c.scenes:[],clues=Array.isArray(c.clues)?c.clues:[];
 const unlocked=new Set(runnerMode?scenes.map(x=>x.id):(pr.unlockedScenes||c.initialSceneIds||[]));
 const initial=new Set(c.initialSceneIds||[]);
 const visited=new Set(pr.visited||[]),found=new Set(pr.found||[]);
 const nodes={locations:[],clues:[],people:[],resources:[],events:[],cases:[],redHerrings:[],misdirection:[],unmappedActions:[],terminalActions:[],unmappedLocations:[],singleRouteLocations:[]};
 const edges=[],edgeKeys=new Set(),clueNodeIds=new Set(),personScenes=new Map();
 const addEdge=(from,to,relation,detail='')=>{
  if(!from||!to)return;
  const key=[from,to,relation].join('|');
  if(edgeKeys.has(key))return;
  edgeKeys.add(key);edges.push({from,to,relation,detail});
 };
 const sceneById=new Map(scenes.map(scene=>[scene.id,scene]));
 const caseRoot='case:'+c.id;
 const routePaths=new Map(scenes.map(scene=>[scene.id,new Set()]));
 // For scenes with explicit clue requirements, those requirements define the
 // real unlock paths. Do not double-count action buttons that merely request
 // an unlock after the required evidence has already been found.
 scenes.forEach(scene=>{
  const sets=scene.requiresClueSets||[];
  if(sets.length)sets.forEach((set,index)=>routePaths.get(scene.id)?.add('CLUE_SET:'+index));
  else if((scene.requiresClues||[]).length)routePaths.get(scene.id)?.add('REQUIRES_ALL_CLUES');
 });
 scenes.forEach(source=>{
  (source.actions||[]).forEach(action=>{
   ['success','strong','failure'].forEach(outcome=>{
    const data=action[outcome]||{},targets=Array.isArray(data.unlocks)?data.unlocks:(data.unlocks?[data.unlocks]:[]);
    targets.forEach(targetId=>{
     const target=sceneById.get(targetId);
     if(!target||(target.requiresClueSets||[]).length||(target.requiresClues||[]).length)return;
     routePaths.get(targetId)?.add('ACTION:'+source.id+':'+action.id);
    });
   });
  });
 });
 const locations=scenes.filter(scene=>runnerMode||unlocked.has(scene.id));
 locations.forEach(scene=>{
  const wasVisited=visited.has(scene.name),routeCount=routePaths.get(scene.id)?.size||0;
  const routeLabel=runnerMode?(initial.has(scene.id)?'STARTING LOCATION':scene.terminal&&routeCount>=1?'FINAL SCENE · INTENTIONAL':routeCount>=2?'MULTIPLE ROUTES':routeCount===1?'SINGLE ROUTE · REVIEW':'NO EXPLICIT ROUTE · REVIEW'):(wasVisited?'VISITED':'AVAILABLE');
  const status=wasVisited?'VISITED':runnerMode&&!initial.has(scene.id)?'FUTURE / GATED':'AVAILABLE';
  nodes.locations.push({id:scene.id,title:scene.displayName||scene.name||'CASE LOCATION',status,routeCount:runnerMode?routeCount:null,routeLabel,routeNote:c.graph?.routeNotes?.[scene.id]||'',scene});
  addEdge(caseRoot,scene.id,'CASE LOCATION');
  if(runnerMode&&!initial.has(scene.id)&&routeCount===0)nodes.unmappedLocations.push({id:scene.id,title:scene.displayName||scene.name||'CASE LOCATION'});
  if(runnerMode&&!initial.has(scene.id)&&routeCount===1&&!scene.terminal)nodes.singleRouteLocations.push({id:scene.id,title:scene.displayName||scene.name||'CASE LOCATION'});
 });
 const requests=Array.isArray(pr.resourceRequests)?pr.resourceRequests:[];
 const requestByResource=new Map();
 requests.forEach(req=>{if(!requestByResource.has(req.resourceId))requestByResource.set(req.resourceId,[]);requestByResource.get(req.resourceId).push(req)});
 const clueLocations=new Map();
 locations.forEach(scene=>{
  const sets=scene.requiresClueSets||[];
  if(sets.length){
   sets.forEach((set,setIndex)=>set.forEach(index=>{
    const clueIndex=Number(index);
    if(Number.isInteger(clueIndex)&&clueIndex>=0&&clueIndex<clues.length&&(runnerMode||found.has(clueIndex))){
     addEdge('clue:'+clueIndex,scene.id,'ALTERNATIVE ROUTE '+(setIndex+1)+' · REQUIRES ALL');
     if(!clueLocations.has(clueIndex))clueLocations.set(clueIndex,new Set());
     clueLocations.get(clueIndex).add(scene.id);
    }
   }));
  }else{
   (scene.requiresClues||[]).forEach(index=>{
    const clueIndex=Number(index);
    if(Number.isInteger(clueIndex)&&clueIndex>=0&&clueIndex<clues.length&&(runnerMode||found.has(clueIndex))){
     addEdge('clue:'+clueIndex,scene.id,'PREREQUISITE CLUE · REQUIRED');
     if(!clueLocations.has(clueIndex))clueLocations.set(clueIndex,new Set());
     clueLocations.get(clueIndex).add(scene.id);
    }
   });
  }
 });
 scenes.forEach(scene=>{
  const wasVisited=visited.has(scene.name);
  (scene.npcs||[]).forEach(name=>{
   const key=String(name).trim().toLowerCase();
   if(!key||(!runnerMode&&!wasVisited))return;
   if(!personScenes.has(key))personScenes.set(key,{name,sceneIds:[]});
   personScenes.get(key).sceneIds.push(scene.id);
  });
  (scene.actions||[]).forEach(action=>{
   const result=pr.sceneResults?.[action.id];
   const outcomes=runnerMode
    ? ['success','strong','failure'].map(outcome=>({outcome,data:action[outcome]})).filter(x=>x.data)
    : result?([{outcome:result.result||'success',data:action[result.result]||action.success,result}]):[];
   outcomes.forEach(entry=>{
    const linkedCases=[...(Array.isArray(entry.data?.crossCaseLeads)?entry.data.crossCaseLeads:[]),...(Array.isArray(entry.result?.crossCaseLeads)?entry.result.crossCaseLeads:[])];
    linkedCases.forEach(link=>{
     const linkedCaseId=typeof link==='string'?link:link.caseId;
     const target=(runnerMode||state.unlocked.includes(linkedCaseId))?get(linkedCaseId):null;
     if(!target)return;
     const nodeId='case:'+target.id;
     if(!nodes.cases.some(node=>node.id===nodeId))nodes.cases.push({id:nodeId,title:target.title,status:state.completed.includes(target.id)?'CLOSED':'LINKED'});
     const clueIndices=graphClueIndices(entry.data);
     if(clueIndices.length)clueIndices.forEach(index=>addEdge('clue:'+index,nodeId,'CROSS-CASE LEAD',typeof link==='string'?'':link.text||link.reason||''));
     else addEdge(scene.id,nodeId,'CROSS-CASE LEAD',typeof link==='string'?'':link.text||link.reason||'');
    });
    graphClueIndices(entry.data).forEach(index=>{
     if(index>=clues.length||(!runnerMode&&!found.has(index)))return;
     const id='clue:'+index;
     clueNodeIds.add(id);
     const clue=clues[index];
     if(!clueLocations.has(index))clueLocations.set(index,new Set());
     clueLocations.get(index).add(scene.id);
     addEdge(scene.id,id,'EVIDENCE · '+entry.outcome.toUpperCase(),action.title||'');
    });
    const targets=Array.isArray(entry.data?.unlocks)?entry.data.unlocks:entry.data?.unlocks?[entry.data.unlocks]:[];
    targets.forEach(targetId=>{
     if(!sceneById.has(targetId)||(!runnerMode&&!unlocked.has(targetId)))return;
     if(!runnerMode&&!(result?.unlocked||[]).includes(targetId)&&!(result?.requestedUnlocks||[]).includes(targetId))return;
     addEdge(scene.id,targetId,'LEAD · '+entry.outcome.toUpperCase(),action.title||'');
    });
   });
   if(runnerMode){
    const anyConnection=['success','strong','failure'].some(outcome=>{
     const data=action[outcome]||{};
     return graphClueIndices(data).length||((data.unlocks||data.unlock)?1:0)||((data.crossCaseLeads||[]).length);
    });
    if(action.terminal)nodes.terminalActions.push({id:scene.id+'|'+action.id,title:action.title||action.id,sceneTitle:scene.displayName||scene.name});
    else if(!anyConnection)nodes.unmappedActions.push({id:scene.id+'|'+action.id,title:action.title||action.id,sceneTitle:scene.displayName||scene.name,reason:'No explicit clue or location connection is recorded.'});
   }
  });
 });
 clues.forEach((clue,index)=>{
  if(!runnerMode&&!found.has(index))return;
  const id='clue:'+index,linked=[...(clueLocations.get(index)||[])];
  nodes.clues.push({id,index,title:Array.isArray(clue)?clue[0]:(clue.title||'UNTITLED CLUE'),description:Array.isArray(clue)?clue[1]:(clue.description||''),kind:Array.isArray(clue)?clue[3]:(clue.type||'evidence'),source:Array.isArray(clue)?clue[2]:(clue.location||''),linkedSceneIds:linked,redHerring:(c.graph?.redHerringClueIndices||[]).includes(index),misdirection:(c.graph?.misdirectionClueIndices||[]).includes(index)});
  if(!linked.length&&runnerMode)addEdge(caseRoot,id,'UNPLACED EVIDENCE',Array.isArray(clue)?clue[2]:'');
 });
 nodes.locations.forEach(node=>{
  (node.scene.npcs||[]).forEach(name=>{
   const id='person:'+String(name).trim().toLowerCase();
   if(personScenes.has(String(name).trim().toLowerCase()))addEdge(node.id,id,'NPC AT LOCATION');
  });
 });
 personScenes.forEach((record,key)=>{
  nodes.people.push({id:'person:'+key,title:record.name,sceneIds:[...new Set(record.sceneIds)]});
 });
 const catalogue=Array.isArray(resourceCatalog)?resourceCatalog:[];
 const resourceIds=[...new Set(c.resourceOptions||[])];
 resourceIds.forEach(id=>{
  const resource=catalogue.find(item=>item.id===id);
  if(!resource)return;
  const resourceRequests=requestByResource.get(id)||[];
  const latest=resourceRequests[resourceRequests.length-1];
  nodes.resources.push({id:'resource:'+id,title:resource.title,location:resource.location,status:latest?.status||'AVAILABLE',requestCount:resourceRequests.length,resource});
  addEdge(caseRoot,'resource:'+id,'AVAILABLE SUPPORT');
  const relatedSceneIds=new Set(resourceRequests.map(req=>req.relatedSceneId).filter(Boolean));
  scenes.forEach(scene=>{
   if(resource.mapAnchor&&scene.mapPoint?.anchorId===resource.mapAnchor)relatedSceneIds.add(scene.id);
  });
  relatedSceneIds.forEach(sceneId=>{
   if(sceneById.has(sceneId)&&(runnerMode||unlocked.has(sceneId)))addEdge('resource:'+id,sceneId,'RESOURCE FINDING / FACILITY');
  });
  resourceRequests.filter(req=>req.findings).forEach(req=>{
   const findingId='resource-finding:'+req.id;
   nodes.clues.push({id:findingId,title:resource.title+' · REQUEST FINDING',description:req.findings,kind:'resource finding',source:req.accessMethod||resource.location,linkedSceneIds:req.relatedSceneId?[req.relatedSceneId]:[],redHerring:false});
   addEdge('resource:'+id,findingId,'RESULT / REPORT');
   if(req.relatedSceneId&&(runnerMode||unlocked.has(req.relatedSceneId)))addEdge(findingId,req.relatedSceneId,'INFORMS LOCATION');
   if(req.relatedClueIndex!==null&&req.relatedClueIndex!==undefined&&Number.isInteger(Number(req.relatedClueIndex))&&(runnerMode||found.has(Number(req.relatedClueIndex))))addEdge(findingId,'clue:'+Number(req.relatedClueIndex),'CORROBORATES RECOVERED EVIDENCE');
  });
 });
 const eventStates=pr.countdownEventStatus||{};
 (c.countdownEvents||[]).forEach((event,index)=>{
  const status=eventStates[index]||'';
  if(!runnerMode&&!status)return;
  const id='event:'+index;
  nodes.events.push({id,title:event.event,shift:Number(event.shift)||0,status:status||'FUTURE',consequence:event.ifIgnored||'',event});
  addEdge(caseRoot,id,'COUNTDOWN · SHIFT '+(Number(event.shift)||'?'));
 });
 const crossLinks=[...(c.caseLinks||[]),...(c.discoveries||[])];
 crossLinks.forEach(link=>{
  const clueIndex=Number(link.clueIndex);
  if(!Number.isInteger(clueIndex)||clueIndex<0||(!runnerMode&&!found.has(clueIndex)))return;
  const target=state.unlocked.includes(link.caseId)||runnerMode?get(link.caseId):null;
  if(!target)return;
  const id='case:'+target.id;
  if(!nodes.cases.some(node=>node.id===id))nodes.cases.push({id,title:target.title,status:state.completed.includes(target.id)?'CLOSED':'LINKED'});
  addEdge('clue:'+clueIndex,id,'CROSS-CASE LEAD',link.text||link.reason||'');
 });
 nodes.redHerrings=runnerMode?(c.graph?.redHerringClueIndices||[]).filter(index=>index>=0&&index<clues.length).map(index=>({index,title:Array.isArray(clues[index])?clues[index][0]:clues[index].title,note:c.graph?.redHerringNotes?.[index]||''})):[];
 nodes.misdirection=runnerMode?(c.graph?.misdirectionClueIndices||[]).filter(index=>index>=0&&index<clues.length).map(index=>({index,title:Array.isArray(clues[index])?clues[index][0]:clues[index].title,note:c.graph?.misdirectionNotes?.[index]||''})):[];
 return {nodes,edges,runnerMode,visibleSceneIds:new Set(locations.map(x=>x.id)),found,unlocked,visited};
}
window.addEventListener('br:case-workspace-mode',event=>{
 const next=event.detail?.mode==='solo'?'solo':'runner';
 // Every explicit entry into the Cases view opens the case index, not a stale
 // active detail panel restored from a previous session. Progress remains intact.
 state.mode=next;
 state.active=null;
 state.lastVisit=null;
 state.mapCaseId=null;
 clearCaseMapContext();
 document.body.classList.remove('case-file-open');
 save();
 render();
});
function renderInvestigationGraph(parent,c,pr={},runnerMode=false){
 const graph=buildInvestigationGraph(c,pr,runnerMode),nodes=graph.nodes,edges=graph.edges;
 const visibleCount=Object.values(nodes).reduce((sum,items)=>sum+items.length,0);
 const panel=el('section','case-investigation-graph');
 const heading=el('div','case-graph-heading');
 heading.append(el('span','data-label',runnerMode?'GAME RUNNER · FULL CASE NETWORK':'DISCOVERED EVIDENCE NETWORK'));
 heading.append(el('h3','','INVESTIGATION GRAPH'));
 para(heading,runnerMode
  ?'Every location, evidence thread, contact, resource and countdown event in this case. Use the connections to audit the investigation before play.'
  :'Only locations, evidence, contacts and events revealed through this investigation are shown.');
 const details=el('details','case-graph-details');
 const summary=el('summary','case-graph-summary');
 summary.append(el('strong','',runnerMode?'OPEN FULL CASE GRAPH':'OPEN KNOWN CONNECTIONS'),el('span','',visibleCount+' NODES · '+edges.length+' CONNECTIONS'));
 details.append(summary);
 const body=el('div','case-graph-body');
 const lanes=[
  ['LOCATIONS',nodes.locations,'location'],
  ['CLUES / EVIDENCE',nodes.clues,'clue'],
  ['PEOPLE / NPCs',nodes.people,'person'],
  ['RESOURCE ACCESS',nodes.resources,'resource'],
  ['COUNTDOWN EVENTS',nodes.events,'event'],
  ['RELATED CASES',nodes.cases,'case']
 ];
 lanes.forEach(([title,items,kind])=>{
  if(!items.length)return;
  const lane=el('section','case-graph-lane case-graph-lane-'+kind);
  const laneHeading=el('div','case-graph-lane-heading');
  laneHeading.append(el('strong','',title),el('span','',String(items.length).padStart(2,'0')));
  lane.append(laneHeading);
  const list=el('div','case-graph-node-list');
  items.forEach(node=>{
   const card=el('article','case-graph-node case-graph-node-'+kind);
   card.append(el('strong','',node.title));
   if(kind==='location'){
    card.append(el('small','',node.status+' · '+(node.scene.mapPoint?.sectorName||'LOS ANGELES')));
    if(runnerMode){card.append(el('small','case-graph-route-status',node.routeLabel+' · '+node.routeCount+' ROUTE(S)'));if(node.routeNote)para(card,node.routeNote);}
    const locate=el('button','text-button','LOCATE ON CITY MAP');locate.type='button';
    locate.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('br:locate-case-scene',{detail:{caseId:c.id,sceneId:node.id,returnView:'cases',returnMode:'runner',mapMode:runnerMode?'runner':'player'}})));
    card.append(locate);
   }else if(kind==='clue'){
    card.append(el('small','',(node.kind||'EVIDENCE').toUpperCase()+' · '+(node.source||'SOURCE UNASSIGNED')));
    if(node.description)para(card,node.description);
    if(runnerMode&&node.redHerring)card.append(el('em','case-graph-red-herring','RED HERRING · GAME RUNNER TAG'));
    if(runnerMode&&node.misdirection)card.append(el('em','case-graph-misdirection','AMBIGUOUS EVIDENCE · GAME RUNNER NOTE'));
   }else if(kind==='person'){
    const sceneNames=node.sceneIds.map(id=>sceneByIdPlaceholder(id,c)).filter(Boolean);
    card.append(el('small','',sceneNames.join(' · ')));
   }else if(kind==='resource'){
    card.append(el('small','',node.location+' · '+node.status.replace(/-/g,' ').toUpperCase()));
    if(node.requestCount)card.append(el('small','',node.requestCount+' REQUEST(S) RECORDED'));
   }else if(kind==='event'){
    card.append(el('small','',node.status.toUpperCase()+' · SHIFT '+node.shift));
    if(runnerMode&&node.consequence)para(card,node.consequence);
   }else if(kind==='case'){
    card.append(el('small','',node.status));
   }
   list.append(card);
  });
  lane.append(list);body.append(lane);
 });
 if(edges.length){
  const connections=el('section','case-graph-connections');
  connections.append(el('div','case-graph-lane-heading', 'CONNECTIONS / LEAD PATHS'));
  edges.forEach(edge=>{
   const from=graphNodeLabel(edge.from,c,nodes),to=graphNodeLabel(edge.to,c,nodes);
   if(!from||!to)return;
   const row=el('div','case-graph-edge');
   row.append(el('strong','case-graph-edge-from',from),el('span','case-graph-edge-relation',edge.relation),el('strong','case-graph-edge-to',to));
   if(edge.detail)row.append(el('small','case-graph-edge-detail',edge.detail));
   connections.append(row);
  });
  body.append(connections);
 }
 if(runnerMode&&nodes.terminalActions.length){
  const endings=el('section','case-graph-review case-graph-terminal-actions');
  endings.append(el('div','case-graph-lane-heading','FINAL DECISIONS / TERMINAL ACTIONS'));
  para(endings,'These interactions are deliberate resolution choices. They conclude the investigation rather than opening another clue or location.');
  nodes.terminalActions.forEach(item=>endings.append(el('p','',item.sceneTitle+' · '+item.title)));
  body.append(endings);
 }
 if(runnerMode&&nodes.unmappedActions.length){
  const review=el('section','case-graph-review');
  review.append(el('div','case-graph-lane-heading','INTERACTIONS TO REVIEW'));
  para(review,'These actions do not currently point to an explicit clue or another location. They may be deliberate diversions, character moments or red herrings; decide whether each should have a defined story connection.');
  nodes.unmappedActions.forEach(item=>review.append(el('p','',item.sceneTitle+' · '+item.title)));
  body.append(review);
 }
 if(runnerMode&&nodes.singleRouteLocations.length){
  const review=el('section','case-graph-review case-graph-route-review');
  review.append(el('div','case-graph-lane-heading','SINGLE-ROUTE LOCATIONS · REVIEW'));
  para(review,'The Core Rulebook recommends at least two different paths to each new location, preferably more. These locations currently have one explicit incoming route. Consider adding an alternative clue, resource or contact route.');
  nodes.singleRouteLocations.forEach(item=>review.append(el('p','',item.title)));
  body.append(review);
 }
 if(runnerMode&&nodes.unmappedLocations.length){
  const review=el('section','case-graph-review case-graph-route-review');
  review.append(el('div','case-graph-lane-heading','LOCATIONS WITHOUT AN EXPLICIT ROUTE'));
  nodes.unmappedLocations.forEach(item=>review.append(el('p','',item.title+' · No action or clue prerequisite found.')));
  body.append(review);
 }
 if(runnerMode&&nodes.redHerrings.length){
  const decoys=el('section','case-graph-review');
  decoys.append(el('div','case-graph-lane-heading','DESIGNATED RED HERRINGS'));
  nodes.redHerrings.forEach(item=>{
   decoys.append(el('p','',item.title+(item.note?' — '+item.note:'')));
  });
  body.append(decoys);
 }
 if(runnerMode&&nodes.misdirection.length){
  const decoys=el('section','case-graph-review');
  decoys.append(el('div','case-graph-lane-heading','AMBIGUOUS EVIDENCE / FALSE INFERENCES'));
  nodes.misdirection.forEach(item=>{
   decoys.append(el('p','',item.title+(item.note?' — '+item.note:'')));
  });
  body.append(decoys);
 }
 if(runnerMode&&(c.caseAudit?.deliberateDeadEnds||[]).length){
  const audit=el('section','case-graph-review');
  audit.append(el('div','case-graph-lane-heading','INDEPENDENT THREADS / MISDIRECTION'));
  (c.caseAudit.deliberateDeadEnds||[]).forEach(item=>para(audit,item));
  body.append(audit);
 }
 details.append(body);panel.append(heading,details);parent.append(panel);
}
function graphNodeLabel(id,c,nodes){
 if(id===('case:'+c.id))return c.title;
 for(const collection of Object.values(nodes)) {
  const node=collection.find(item=>item.id===id);
  if(node)return node.title;
 }
 if(id.startsWith('clue:')){const index=Number(id.slice(5)),clue=c.clues?.[index];return Array.isArray(clue)?clue[0]:clue?.title||'';}
 const scene=c.scenes?.find(item=>item.id===id);
 return scene?(scene.displayName||scene.name):'';
}
function sceneByIdPlaceholder(id,c){
 const scene=(c.scenes||[]).find(item=>item.id===id);
 return scene?(scene.displayName||scene.name):'';
}
function renderInvestigation(p,c,pr){
 if(pr.coldReopenMessage&&!pr.coldReopenShown){const notice=el('section','case-campaign-status');notice.append(el('span','data-label','COLD CASE REOPENED'));para(notice,pr.coldReopenMessage);p.append(notice);pr.coldReopenShown=true;state.progress[c.id]=pr;save()}
 const scenes=Array.isArray(c.scenes)&&c.scenes.length?c.scenes:c.locations.map((name,i)=>({id:'scene-'+i,name,overview:'Investigate this location and follow the leads available here.',actions:c.clues.map((cl,j)=>({id:'clue-'+j,title:cl[0],prompt:'Choose an approach that fits the evidence and the investigator’s method.',success:{text:cl[1],clueIndex:j},failure:{text:'The primary evidence remains out of reach. Another person or record may provide a different route.',alternateText:'A secondary detail points to another lead.'}})).filter(x=>c.clues[x.success.clueIndex]?.[2]===name)}));
 if(c.id==='familiar-signature'&&Array.isArray(pr.unlockedScenes)&&pr.unlockedScenes.includes('bar')){
  const barVisited=(pr.visited||[]).some(name=>normalizeLocationName(name)==='bar');
  const tenantLeadResolved=!!pr.sceneResults?.['apartment-followup'];
  const rentLedgerFound=(pr.found||[]).includes(1)||!!pr.sceneResults?.['office-ledger'];
  if(!barVisited&&!tenantLeadResolved&&!rentLedgerFound){pr.unlockedScenes=pr.unlockedScenes.filter(id=>id!=='bar');state.progress[c.id]=pr;save()}
 }
 if(c.id==='ghosts-machine'&&Array.isArray(pr.unlockedScenes)){
  const nightclubVisited=(pr.visited||[]).some(name=>normalizeLocationName(name)==='nightclub');
  const workshop=scenes.find(x=>x.id==='workshop');
  const alternateLeadResolved=(workshop?.actions||[]).some(action=>(['success','strong','failure'].some(result=>(action[result]?.unlocks||[]).includes('nightclub')))&&!!pr.sceneResults?.[action.id]);
  if(!(pr.found||[]).includes(2)&&!nightclubVisited&&!alternateLeadResolved&&pr.unlockedScenes.includes('nightclub')){
   pr.unlockedScenes=pr.unlockedScenes.filter(id=>id!=='nightclub');state.progress[c.id]=pr;save();
  }
 }
 const results=pr.sceneResults||(pr.sceneResults={});const unlocked=pr.unlockedScenes||(pr.unlockedScenes=(c.initialSceneIds||scenes.slice(0,Math.min(2,scenes.length)).map(x=>x.id)));evaluateSceneUnlocks(c,pr);state.mapCaseId=c.id;writeCaseMapContext(c,pr,scenes,unlocked);
 if(!pr.activeScene||!unlocked.includes(pr.activeScene))pr.activeScene=unlocked[0]||scenes[0]?.id;
 if(pr.pendingEntry&&!unlocked.includes(pr.pendingEntry)){pr.pendingEntry=null;pr.pendingComplication=null;pr.selectedApproach=null;}
 const discoveredScenes=scenes.filter(scene=>unlocked.includes(scene.id));
 if(pr.activeFolderTab==='department'){pr.activeFolderTab='support';state.progress[c.id]=pr;save()}
 if(pr.activePanel==='support'){pr.activePanel='location';pr.activeFolderTab='support';state.progress[c.id]=pr;save()}
  const locationHeading=el('div','case-location-heading');
 const nav=el('div','case-scene-choices case-location-tabs case-folder-top-tabs');
 discoveredScenes.forEach(scene=>{
  const isActive=scene.id===pr.activeScene;
  const b=el('button','case-scene-choice case-folder-top-tab'+(isActive?' active is-selected':''));
  b.type='button';
  b.dataset.sceneId=scene.id;
  b.setAttribute('aria-pressed',String(isActive));
  b.append(el('strong','case-folder-top-tab-label',scene.displayName||scene.name));
  const openLeadCount=(scene.actions||[]).filter(action=>!pr.sceneResults?.[action.id]).length;
  if(openLeadCount){const count=el('span','case-location-tab-count',String(openLeadCount));count.setAttribute('aria-label',openLeadCount+' open leads');b.append(count)}
  b.addEventListener('click',()=>{
   pr.locationTabsScrollLeft=nav.scrollLeft;
   pr.locationTabsFocusScene=scene.id;
   pr.activeScene=scene.id;
   pr.locationScreen='dashboard';pr.selectedActionId=null;pr.locationReveal=null;pr.activeIncident=null;
   nav.querySelectorAll('.case-scene-choice').forEach(tab=>{const selected=tab.dataset.sceneId===scene.id;tab.classList.toggle('active',selected);tab.classList.toggle('is-selected',selected);tab.setAttribute('aria-pressed',String(selected))});
   pr.activePanel='location';
   if(scene.entryCheck&&!pr.entryChecks?.[scene.id]){
    pr.pendingEntry=scene.id;pr.pendingComplication=null;pr.selectedApproach=null;
    state.progress[c.id]=pr;save();render();return;
   }
   pr.pendingEntry=null;pr.pendingComplication=null;
   if(pr.selectedApproach?.sceneId!==scene.id)pr.selectedApproach=null;
   state.progress[c.id]=pr;recordVisit(pr,scene.name);
  });
  nav.append(b);
 });
 const navWrap=el('div','case-location-tabs-wrap case-folder-top-tabs-wrap');
 const leftArrow=el('button','case-location-arrow case-location-arrow-left case-folder-top-arrow',''),rightArrow=el('button','case-location-arrow case-location-arrow-right case-folder-top-arrow','');
 leftArrow.type='button';rightArrow.type='button';leftArrow.setAttribute('aria-label','Earlier locations');rightArrow.setAttribute('aria-label','More locations');
 navWrap.append(leftArrow,nav,rightArrow);locationHeading.classList.add('case-location-scroll-anchor');p.append(locationHeading,navWrap);
 const countHiddenLocationTabs=direction=>{const railRect=nav.getBoundingClientRect();return [...nav.children].filter(tab=>{const rect=tab.getBoundingClientRect();return direction==='left'?rect.right<=railRect.left+2:rect.left>=railRect.right-2}).length};
 const updateLocationHint=()=>{const left=countHiddenLocationTabs('left'),right=countHiddenLocationTabs('right');leftArrow.textContent=left?String(left):'';rightArrow.textContent=right?String(right):'';leftArrow.hidden=!left;rightArrow.hidden=!right;leftArrow.setAttribute('aria-label',left+' earlier locations');rightArrow.setAttribute('aria-label',right+' more locations');nav.classList.toggle('has-more-left',!!left);nav.classList.toggle('has-more-right',!!right)};
 const scrollLocationTabs=direction=>{
   const railRect=nav.getBoundingClientRect();
   const starts=[...nav.querySelectorAll('.case-scene-choice')].map(tab=>
    Math.max(0,nav.scrollLeft+tab.getBoundingClientRect().left-railRect.left-6)
   );
   const maxScroll=Math.max(0,nav.scrollWidth-nav.clientWidth);
   const target=direction<0
    ?[...starts].reverse().find(position=>position<nav.scrollLeft-2)??0
    :starts.find(position=>position>nav.scrollLeft+2)??maxScroll;
   nav.scrollTo({left:Math.max(0,Math.min(maxScroll,target)),behavior:'smooth'});
  };
  leftArrow.addEventListener('click',()=>scrollLocationTabs(-1));
  rightArrow.addEventListener('click',()=>scrollLocationTabs(1));
 nav.addEventListener('scroll',()=>{pr.locationTabsScrollLeft=nav.scrollLeft;updateLocationHint()},{passive:true});
 requestAnimationFrame(()=>{
  if(Number.isFinite(Number(pr.locationTabsScrollLeft)))nav.scrollLeft=Number(pr.locationTabsScrollLeft);
  const focusId=pr.locationTabsFocusScene;
  if(focusId){const focused=[...nav.querySelectorAll('.case-scene-choice')].find(button=>button.dataset.sceneId===focusId);if(focused)(()=>{const railRect=nav.getBoundingClientRect(),tabRect=focused.getBoundingClientRect();nav.scrollTo({left:Math.max(0,nav.scrollLeft+tabRect.left-railRect.left-6),behavior:'auto'})})();pr.locationTabsFocusScene=null;state.progress[c.id]=pr;save()}
  updateLocationHint();
 });
 if(!pr.pendingEntry&&(pr.locationScreen||'dashboard')==='dashboard'){
  const mapButton=el('button','outline-button case-view-map-button','VIEW ON CITY MAP');mapButton.type='button';mapButton.addEventListener('click',()=>{state.mapCaseId=c.id;writeCaseMapContext(c,pr,scenes,unlocked);window.dispatchEvent(new CustomEvent('br:locate-case-scene',{detail:{returnView:'cases',returnMode:'player',mapMode:'player',caseId:c.id,sceneId:pr.activeScene}}))});p.append(mapButton);
 }
 if(pr.pendingEntry){const target=scenes.find(x=>x.id===pr.pendingEntry);if(target){
  const gate=el('section','case-entry-gate');gate.append(el('span','data-label','LOCATION APPROACH'),el('h3','',target.displayName||target.name));
  para(gate,target.riskReason||'Choose how the team will reach and enter this location.');
  para(gate,'Choose an approach. The suggested skill is a guide: use the check that best fits the action and the opposition.');
  const approaches=[
   {id:'stealth',title:'STEALTH / QUIET ENTRY',detail:'Slip past observers, use cover or enter without drawing attention.',checks:'Stealth (Agility); opposed by Observation if someone is actively watching.'},
   {id:'social',title:'SOCIAL / OFFICIAL ACCESS',detail:'Use authority, credentials, contacts or persuasion to gain access.',checks:'Connections to use a contact or request LAPD resources; Manipulation vs Insight if someone actively resists.'},
   {id:'technical',title:'TECHNICAL ACCESS',detail:'Bypass a lock, terminal, access system or digital barrier.',checks:'Tech (Intelligence) for a challenging attempt to access or manipulate technology.'},
   {id:'observe',title:'OBSERVE / FIND ANOTHER WAY',detail:'Study routines, entrances and personnel before committing to an entry.',checks:'Observation (Intelligence) to examine the area and identify a useful route.'},
   {id:'direct',title:'FORCE / BREAK IN',detail:'Push through a physical obstruction or force a blocked route.',checks:'Force (Strength) to lift, push or break an obstruction.'},
   {id:'combat',title:'COMBAT / CONFRONTATION',detail:'Confront hostile opposition directly rather than trying to avoid or negotiate with them.',checks:'Close Combat (Strength) or Firearms (Agility). If violence begins, use the normal combat procedure.'}
  ];
  const choices=el('div','case-approach-options');approaches.forEach(option=>{const b=el('button','case-approach-option'+(pr.selectedApproach?.sceneId===target.id&&pr.selectedApproach?.id===option.id?' selected':''));b.type='button';b.append(el('strong','',option.title),el('small','',option.detail));b.addEventListener('click',()=>{pr.selectedApproach={sceneId:target.id,id:option.id,title:option.title,checks:option.checks};pr.pendingComplication=null;state.progress[c.id]=pr;save();render()});choices.append(b)});gate.append(choices);
  const selected=pr.selectedApproach?.sceneId===target.id?pr.selectedApproach:null;
  if(selected){const detail=el('div','case-selected-approach');detail.append(el('strong','','SUGGESTED CHECK'),el('p','',selected.checks));para(detail,'The Game Runner decides whether a roll is needed and sets the difficulty or opposition from the situation.');gate.append(detail);
   if(pr.pendingComplication===target.id){
    const complicationPanel=el('div','case-approach-complications');complicationPanel.append(el('strong','','CHOOSE THE IMMEDIATE COMPLICATION'));approachComplications(c,target).forEach(option=>{const b=el('button','case-complication-option');b.type='button';b.append(el('strong','',option.title),el('small','',option.text));b.addEventListener('click',()=>{pr.entryEvents=pr.entryEvents||{};pr.entryEvents[target.id]=option.title+' — '+option.text;pr.entryChecks=pr.entryChecks||{};pr.entryChecks[target.id]='failure';pr.pendingEntry=null;pr.pendingComplication=null;pr.activeScene=target.id;state.progress[c.id]=pr;save();recordVisit(pr,target.name)});complicationPanel.append(b)});gate.append(complicationPanel);
   }else{const actions=el('div','case-challenge-controls');[['success','APPROACH SUCCEEDS'],['failure','APPROACH FAILS']].forEach(([result,caption])=>{const btn=el('button','text-button',caption);btn.type='button';btn.addEventListener('click',()=>{if(result==='failure'){pr.pendingComplication=target.id}else{pr.entryChecks=pr.entryChecks||{};pr.entryChecks[target.id]='success';pr.pendingEntry=null;pr.pendingComplication=null;pr.activeScene=target.id}state.progress[c.id]=pr;save();if(result==='success')recordVisit(pr,target.name);else render()});actions.append(btn)});gate.append(actions)}
  }
  p.append(gate);return
 }else{pr.pendingEntry=null;pr.pendingComplication=null}}

 const scene=scenes.find(x=>x.id===pr.activeScene)||scenes[0];if(!scene){para(p,'No investigation scenes are available.');return}
 const activeMap=(c.mapScenes||[]).find(x=>normalizeLocationName(x.location)===normalizeLocationName(scene.mapLocation||scene.name));
 syncCaseLocation(c,{...scene,purpose:activeMap?.purpose||scene.short||'Investigation location'});
 const scenePieces=(c.setPieces||[]).map((piece,index)=>({piece,index,key:piece.id||c.id+'-'+scene.id+'-setpiece-'+index})).filter(x=>x.piece.sceneId===scene.id);
 const getPieceKind=piece=>{
  const chase=piece.chaseType||(/FOOT CHASE/i.test(piece.type||'')?'foot':/GROUND VEHICLE CHASE/i.test(piece.type||'')?'ground':/AERIAL VEHICLE CHASE/i.test(piece.type||'')?'aerial':'');
  if(chase)return {kind:'chase',chaseType:chase};
  if((piece.combatants||[]).length||/COMBAT|CONFRONTATION|SECURITY|BOARDING|INTERVENTION/i.test(piece.type||''))return {kind:'combat'};
  return {kind:'event'};
 };
 const pieceProgress=pr.setPieceProgress||(pr.setPieceProgress={});
 const makeBack=(host,text='BACK TO LOCATION')=>{
  const b=el('button','outline-button case-location-back',text);b.type='button';
  b.addEventListener('click',()=>{pr.locationScreen='dashboard';pr.selectedActionId=null;pr.activeIncident=null;state.progress[c.id]=pr;save();render()});
  host.append(b);return b;
 };
 const finishIncident=(piece,key,summary)=>{
  pieceProgress[key]=pieceProgress[key]||{};
  pieceProgress[key].status='resolved';
  pieceProgress[key].resolvedAt=new Date().toISOString();
  pieceProgress[key].summary=summary||piece.after||'Incident recorded in the case file.';
  pr.activeIncident=null;
  pr.locationScreen='incident-reveal';
  pr.locationReveal={kind:'incident',pieceKey:key,title:piece.type||'INCIDENT',text:pieceProgress[key].summary};
  state.progress[c.id]=pr;save();render();
 };
 const renderIncident=(host,piece,key,kind)=>{
  const record=pieceProgress[key]||(pieceProgress[key]={status:'active',prep:{}});
  record.status='active';record.prep=record.prep||{};
  const heading=kind.kind==='chase'?'PURSUIT IN PROGRESS':kind.kind==='combat'?'TACTICAL INCIDENT':'FIELD INCIDENT';
  host.append(el('span','data-label',heading),el('h3','case-location-screen-title',piece.type||'ACTIVE INCIDENT'));
  if(piece.trigger)para(host,piece.trigger,'case-incident-trigger');
  if(piece.objective){label(host,'OBJECTIVE');para(host,piece.objective,'case-incident-objective')}
  if(piece.cards){label(host,'PHYSICAL EQUIPMENT');para(host,piece.cards,'case-incident-cards')}
  if(activeMap){
   const mapBox=el('section','case-incident-map');
   mapBox.append(el('strong','',kind.kind==='chase'?'SCENE MAP':'PHYSICAL MAP'));
   para(mapBox,activeMap.location+' · '+activeMap.size+' MAP');
   if(activeMap.setup)para(mapBox,activeMap.setup);
   if(activeMap.objectives)para(mapBox,activeMap.objectives);
   if(kind.kind==='chase')para(mapBox,'Use the map to stage the scene and starting positions. Resolve the chase using range categories, not combat zones.');
   host.append(mapBox);
  }
  if(kind.kind==='combat'){
   const prep=el('section','case-incident-prep');
   prep.append(el('strong','','TABLE SETUP'));
   const tasks=[['map','MAP / SKETCH READY'],['models','MODELS / TOKENS PLACED'],['zones','ZONES & EXITS ESTABLISHED'],['cover','COVER & STARTING POSITIONS'],['opposition','OPPOSITION READY']];
   if(!activeMap)para(prep,'Choose a suitable Solo Set map or sketch the immediate area.');
   tasks.forEach(([id,title])=>{
    const done=!!record.prep[id];
    const b=el('button','case-prep-button'+(done?' is-complete':''),(done?'✓  ':'＋  ')+title);b.type='button';
    b.setAttribute('aria-pressed',String(done));
    b.addEventListener('click',()=>{record.prep[id]=!record.prep[id];state.progress[c.id]=pr;save();render()});
    prep.append(b);
   });
   host.append(prep);
   if((piece.combatants||[]).length){
    const opposition=el('section','case-incident-opposition');opposition.append(el('strong','','EXPECTED OPPOSITION'));
    piece.combatants.forEach(name=>opposition.append(el('span','case-opposition-name',name)));
    host.append(opposition);
   }
   const tracker=el('section','case-incident-tracker');
   tracker.append(el('span','data-label','COMBAT TRACKER'));
   const trackerHost=el('div','case-encounter-mount');tracker.append(trackerHost);host.append(tracker);
   const back=el('button','outline-button case-location-back','BACK TO LOCATION');back.type='button';
   back.addEventListener('click',()=>{pr.locationScreen='dashboard';pr.activeIncident=null;state.progress[c.id]=pr;save();render()});
   host.append(back);
   if(window.BREncounter&&typeof window.BREncounter.mount==='function'){
    const storageKey='br-solo-encounter-'+c.id+'-'+scene.id+'-'+key;
    window.BREncounter.mount(trackerHost,{
     storageKey,
     encounterName:(c.title||'CASE')+' · '+(scene.displayName||scene.name)+' · '+(piece.type||'COMBAT'),
     caseMode:true,
     onEnd:()=>finishIncident(piece,key,piece.after||'Combat has ended. Record final Health, Resolve and injuries on the character sheets.')
    });
   }else para(tracker,'COMBAT TRACKER UNAVAILABLE.');
   return;
  }
  if(kind.kind==='chase'){
   const chasePanel=el('section','case-incident-tracker');
   chasePanel.append(el('span','data-label','CHASE SEQUENCE · PHYSICAL CARDS'));
   const chaseHost=el('div','case-chase-mount case-chase-embedded');chasePanel.append(chaseHost);host.append(chasePanel);
   const back=el('button','outline-button case-location-back','BACK TO LOCATION');back.type='button';
   back.addEventListener('click',()=>{pr.locationScreen='dashboard';pr.activeIncident=null;state.progress[c.id]=pr;save();render()});
   host.append(back);
   if(window.BRChase&&typeof window.BRChase.mount==='function'){
    const storageKey='br-solo-chase-'+c.id+'-'+scene.id+'-'+key;
    window.BRChase.mount(chaseHost,{
     type:kind.chaseType,storageKey,
     onEnd:detail=>finishIncident(piece,key,piece.after||('Pursuit ended after '+detail.round+' rounds at '+detail.range+' range.'))
    });
   }else para(chasePanel,'CHASE ASSISTANT UNAVAILABLE.');
   return;
  }
  const eventBox=el('section','case-incident-prep');
  eventBox.append(el('strong','','FIELD EVENT'));
  if(activeMap&&activeMap.setup)para(eventBox,activeMap.setup);
  const done=el('button','outline-button case-incident-resolve','FILE EVENT');done.type='button';
  done.addEventListener('click',()=>finishIncident(piece,key,piece.after||'The event has been recorded.'));
  eventBox.append(done);host.append(eventBox);
  makeBack(host);
 };
 const screen=pr.locationScreen||'dashboard';
 const panel=el('article','case-active-scene case-location-workspace');
 if(screen==='incident'){
  const selectedPiece=scenePieces.find(x=>x.key===pr.activeIncident?.pieceKey);
  if(selectedPiece){renderIncident(panel,selectedPiece.piece,selectedPiece.key,getPieceKind(selectedPiece.piece));p.append(panel);return}
  pr.activeIncident=null;pr.locationScreen='dashboard';
 }
 if(screen==='incident-reveal'&&pr.locationReveal){
  panel.append(el('span','data-label','INCIDENT FILED'),el('h3','case-location-screen-title',pr.locationReveal.title||'INCIDENT COMPLETE'));
  if(pr.locationReveal.text)para(panel,pr.locationReveal.text);
  makeBack(panel,'RETURN TO LOCATION');p.append(panel);return;
 }
 if(screen==='reveal'&&pr.locationReveal?.kind==='action'&&pr.locationReveal.sceneId===scene.id){
  panel.append(el('span','data-label','INVESTIGATION RESULT'),el('h3','case-location-screen-title',pr.locationReveal.title||'RESULT RECORDED'));
  const result=results[pr.locationReveal.actionId];
  if(result?.result)panel.append(el('span','case-outcome-status case-outcome-'+result.result,result.result==='strong'?'STRONG SUCCESS':result.result==='success'?'SUCCESS':'FAILURE'));
  if(result?.text)para(panel,result.text,'case-location-result-copy');
  if(result?.bonus)para(panel,result.bonus,'case-location-result-bonus');
  if(result?.unlocked?.length){
   const leads=el('div','case-location-new-leads');leads.append(el('strong','','NEW LEAD'));
   result.unlocked.forEach(id=>{const target=scenes.find(x=>x.id===id);if(target)leads.append(el('span','',target.displayName||target.name))});
   panel.append(leads);
  }
  makeBack(panel,'RETURN TO LOCATION');p.append(panel);return;
 }
 if(screen==='action'){
  const action=(scene.actions||[]).find(x=>x.id===pr.selectedActionId);
  if(action){
   const existing=results[action.id];
   panel.append(el('span','data-label','INVESTIGATION LEAD'),el('h3','case-location-screen-title',action.title||'INVESTIGATE'));
   if(action.prompt)para(panel,action.prompt,'case-location-result-copy');
   const suggestions=suggestedChecksFor(action,scene,c,pr);
   const approachOptions=action.approaches?.length?action.approaches:suggestions.map(([skill,detail])=>({id:String(skill).toLowerCase().replace(/[^a-z0-9]+/g,'-'),title:skill,detail,skill}));
   if(existing){
    panel.append(el('span','case-outcome-status case-outcome-'+existing.result,existing.result==='strong'?'STRONG SUCCESS':existing.result==='success'?'SUCCESS':'FAILURE'));
    if(existing.text)para(panel,existing.text,'case-location-result-copy');
    if(existing.bonus)para(panel,existing.bonus,'case-location-result-bonus');
    makeBack(panel,'RETURN TO LOCATION');
   }else{
    if(approachOptions.length){
     const approaches=el('section','case-location-approaches');approaches.append(el('strong','','CHOOSE APPROACH'));
     approachOptions.forEach(option=>{
      const chosen=pr.actionApproaches?.[action.id]===option.id;
      const b=el('button','case-approach-option case-location-approach'+(chosen?' selected':''));b.type='button';
      b.append(el('strong','',option.title),el('small','',option.detail||option.skill||''));
      b.setAttribute('aria-pressed',String(chosen));
      b.addEventListener('click',()=>{
       pr.actionApproaches=pr.actionApproaches||{};pr.actionApproaches[action.id]=option.id;state.progress[c.id]=pr;save();renderPreservingSoloCaseScroll();
      });
      approaches.append(b);
     });
     panel.append(approaches);
    }else if(suggestions.length){
     const hint=el('div','case-suggested-checks');hint.append(el('strong','','SUGGESTED CHECKS'));
     suggestions.forEach(([skill,reason])=>hint.append(el('p','',skill+' · '+reason)));
     panel.append(hint);
    }
    const selectedApproach=pr.actionApproaches?.[action.id];
    if(action.checkGuidance&&(!approachOptions.length||selectedApproach))para(panel,action.checkGuidance,'case-location-check-guidance');
    if(!approachOptions.length||selectedApproach){
     const outcomes=el('section','case-location-outcomes');outcomes.append(el('strong','','RECORD RESULT'));
     [['strong','STRONG SUCCESS'],['success','SUCCESS'],['failure','FAILURE']].forEach(([result,title])=>{
      const b=el('button','case-result-choice case-result-'+result,title);b.type='button';
      b.addEventListener('click',()=>resolveChallenge(c,pr,scene,action,result));
      outcomes.append(b);
     });
     panel.append(outcomes);
    }
    makeBack(panel,'CANCEL');
   }
   p.append(panel);return;
  }
  pr.locationScreen='dashboard';pr.selectedActionId=null;
 }
 if(screen==='people'){
  panel.append(el('span','data-label','PEOPLE AT THIS LOCATION'),el('h3','case-location-screen-title','KNOWN CONTACTS'));
  const records=read(NK),names=Array.isArray(scene.npcs)?scene.npcs:[];
  if(!names.length)panel.append(el('p','case-location-empty','No named contacts recorded.'));
  names.forEach(name=>{
   const npc=records.find(x=>String(x?.name||'').trim().toLowerCase()===String(name).trim().toLowerCase());
   const attitude=['FAVOURABLE','INDIFFERENT','HOSTILE'].includes(npc?.attitude)?npc.attitude:'INDIFFERENT';
   const b=el('div','case-location-person');b.append(el('strong','',name),el('small','',attitude));panel.append(b);
  });
  makeBack(panel);p.append(panel);return;
 }
 if(screen==='evidence'){
  panel.append(el('span','data-label','RECOVERED EVIDENCE'),el('h3','case-location-screen-title','LOCATION EVIDENCE'));
  const found=new Set((pr.found||[])),sceneIndices=new Set();
  (scene.actions||[]).forEach(action=>{
   const record=results[action.id];if(!record)return;
   const outcome=action[record.result]||{};
   [...(outcome.clueIndices||[]),...(outcome.clueIndex!==undefined?[outcome.clueIndex]:[])].forEach(i=>sceneIndices.add(Number(i)));
  });
  (c.clues||[]).forEach((clue,index)=>{
   const source=normalizeLocationName(clue[2]||'');
   const sceneNames=[scene.name,scene.mapLocation,scene.displayName].map(normalizeLocationName);
   const belongs=sceneNames.includes(source)||sceneIndices.has(index);
   if(!found.has(index)||!belongs)return;
   const item=el('article','case-location-evidence');item.append(el('strong','',clue[0]||'EVIDENCE'));
   if(clue[1])para(item,clue[1]);item.append(el('span','case-location-evidence-filed','FILED'));panel.append(item);
  });
  if(!panel.querySelector('.case-location-evidence'))panel.append(el('p','case-location-empty','No evidence has been filed from this location yet.'));
  makeBack(panel);p.append(panel);return;
 }
 if(screen==='map'){
  const mapHeading=el('div','case-location-map-heading');
  mapHeading.append(el('span','data-label','PHYSICAL SCENE'));
  if(activeMap)mapHeading.append(el('span','case-location-map-size',activeMap.size+' MAP'));
  panel.append(mapHeading,el('h3','case-location-screen-title',activeMap?.location||scene.displayName||scene.name));
  if(activeMap){
   if(activeMap.setup)para(panel,activeMap.setup);
   if(activeMap.objectives)para(panel,activeMap.objectives);
  }else panel.append(el('p','case-location-empty','No physical map is assigned to this scene.'));
  makeBack(panel);p.append(panel);return;
 }
 if(screen==='tools'){
  panel.append(el('span','data-label','SCENE SETUP'),el('h3','case-location-screen-title','SETUP'));
  renderSceneCheck(panel,c,scene,pr);renderContactReputation(panel,scene);renderActiveCheckModifiers(panel,scene,pr);
  makeBack(panel);p.append(panel);return;
 }
 panel.append(el('span','data-label','ACTIVE LOCATION'),el('h3','case-location-screen-title',scene.displayName||scene.name));
 const visitCount=Number(pr.visitCounts?.[scene.id]||1),locationMeta=el('div','case-location-meta');
 locationMeta.append(el('span','',visitCount>1?'RETURN VISIT':'LOCATION VISIT'),el('span','',(scene.estimatedShiftCost||1)+' SHIFT'));
 panel.append(locationMeta);
 if(scene.riskLevel==='high'){
  const aware=(scene.riskAwarenessClues||[]).some(i=>(pr.found||[]).includes(i));
  const risk=el('div','case-risk-notice');risk.append(el('strong','',aware?'KNOWN HIGH RISK':'POTENTIAL HIGH RISK'));
  if(scene.riskReason)para(risk,scene.riskReason);panel.append(risk);
 }
 if(pr.entryEvents?.[scene.id]){const event=el('div','case-entry-event');event.append(el('strong','','APPROACH COMPLICATION'));para(event,pr.entryEvents[scene.id]);panel.append(event)}
 if(scene.overview)para(panel,scene.overview,'case-location-overview');
 renderScenePhotoEvidence(panel,c,scene);
 const leadCount=(scene.actions||[]).filter(action=>!results[action.id]).length;
 const actionGroup=el('section','case-location-group'),actionHead=el('div','case-location-group-heading');
 actionHead.append(el('strong','','INVESTIGATE'),el('span','',leadCount+' OPEN'));actionGroup.append(actionHead);
 (scene.actions||[]).forEach(action=>{
  const result=results[action.id],suggestions=suggestedChecksFor(action,scene,c,pr);
  const b=el('button','case-location-action-button'+(result?' is-resolved':''));b.type='button';
  const copy=el('span','case-location-action-copy');copy.append(el('strong','',action.title||'INVESTIGATE'));
  const meta=el('small','',result?(result.result==='strong'?'STRONG SUCCESS':result.result==='success'?'SUCCESS':'FAILURE'):(suggestions.map(x=>x[0]).join(' · ')||'AVAILABLE'));
  copy.append(meta);if(result)b.append(copy,el('span','case-location-action-arrow','FILED'));else b.append(copy);
  b.addEventListener('click',()=>{pr.locationScreen='action';pr.selectedActionId=action.id;pr.locationReveal=null;state.progress[c.id]=pr;save();renderPreservingSoloCaseScroll()});
  actionGroup.append(b);
 });
 if(!(scene.actions||[]).length)actionGroup.append(el('p','case-location-empty','No open investigative approaches.'));
 panel.append(actionGroup);
 renderContextualCaseSupport(panel,c,pr,scene);
 const localControls=el('div','case-location-shortcuts');
 const openLocationPanel=(screen)=>{
  pr.locationScreen=screen;state.progress[c.id]=pr;save();render();
  requestAnimationFrame(()=>{
   const overlay=host.querySelector('.case-detail-overlay');
   if(overlay)overlay.scrollTo({top:0,behavior:'smooth'});
   else window.scrollTo({top:0,behavior:'smooth'});
  });
 };
 const people=el('button','case-location-shortcut','PEOPLE · '+((scene.npcs||[]).length));people.type='button';
 people.addEventListener('click',()=>openLocationPanel('people'));localControls.append(people);
 const evidenceCount=(pr.found||[]).filter(i=>{const clue=c.clues?.[i];if(!clue)return false;const source=normalizeLocationName(clue[2]||'');return [scene.name,scene.mapLocation,scene.displayName].map(normalizeLocationName).includes(source)}).length;
 const evidence=el('button','case-location-shortcut','EVIDENCE · '+evidenceCount);evidence.type='button';
 evidence.addEventListener('click',()=>openLocationPanel('evidence'));localControls.append(evidence);
 if(activeMap){const map=el('button','case-location-shortcut','PHYSICAL MAP');map.type='button';map.addEventListener('click',()=>openLocationPanel('map'));localControls.append(map)}
 const tools=el('button','case-location-shortcut','SETUP');tools.type='button';
 tools.addEventListener('click',()=>openLocationPanel('tools'));localControls.append(tools);panel.append(localControls);
 if(scenePieces.length){
  const incidentGroup=el('section','case-location-incidents'),incidentHead=el('div','case-location-group-heading');
  incidentHead.append(el('strong','','INCIDENTS'),el('span','',String(scenePieces.length)));incidentGroup.append(incidentHead);
  scenePieces.forEach(({piece,key})=>{
   const kind=getPieceKind(piece),record=pieceProgress[key]||{},resolved=record.status==='resolved',active=record.status==='active';
   const title=kind.kind==='chase'?'CHASE':kind.kind==='combat'?'COMBAT':'FIELD EVENT';
   const b=el('button','case-location-action-button case-location-incident-button'+(resolved?' is-resolved':'')+(active?' is-active':''));b.type='button';
   const copy=el('span','case-location-action-copy');copy.append(el('strong','',title));
   copy.append(el('small','',resolved?'FILED':active?'IN PROGRESS':'AVAILABLE'));b.append(copy,el('span','case-location-action-arrow',resolved?'FILED':active?'RESUME':'›'));
   b.addEventListener('click',()=>{pr.locationScreen=resolved?'incident-reveal':'incident';pr.activeIncident={sceneId:scene.id,pieceKey:key};if(resolved)pr.locationReveal={kind:'incident',pieceKey:key,title:piece.type||'INCIDENT',text:record.summary||piece.after||'Incident recorded.'};pieceProgress[key]=record;state.progress[c.id]=pr;save();render()});
   incidentGroup.append(b);
  });panel.append(incidentGroup);
 }
 const toolsDetails=el('details','case-location-tools-details');toolsDetails.append(el('summary','','SCENE TOOLS'));
 renderSceneCheck(toolsDetails,c,scene,pr);renderContactReputation(toolsDetails,scene);renderActiveCheckModifiers(toolsDetails,scene,pr);panel.append(toolsDetails);
 p.append(panel);renderLastChance(p,c,pr,scenes,unlocked);
 const backToLocations=el('button','case-back-to-locations','BACK TO TOP');backToLocations.type='button';
 backToLocations.addEventListener('click',()=>{const overlay=p.closest('.case-detail-overlay');if(overlay)overlay.scrollTo({top:0,behavior:'smooth'});else window.scrollTo({top:0,behavior:'smooth'})});
 p.append(backToLocations);
}

const LAST_CHANCE={
'silent-witness':['LAPD INTERVIEW SUITE','A retired witness interviewer','A former interviewer remembers that the witness changed one small detail between two statements.',['REVIEW THE ORIGINAL TRANSCRIPT · No resource cost · TECH or INSIGHT check','CALL IN A FAVOUR · 1 Promotion Point · CONNECTIONS check']],
'ghosts-machine':['MEMORY LABS · SERVICE ENTRANCE','An independent memory technician','A technician offers to compare a damaged memory fragment against an older diagnostic record.',['PAY FOR AN OFF-BOOK SCAN · 1 Chinyen Point · advantage on CONNECTIONS','PRESS THE TECHNICIAN · No resource cost · MANIPULATION check']],
'price-of-freedom':['BIBI’S BAR','A familiar underworld intermediary','A regular claims to have seen people and goods moved through a route missing from official manifests.',['BUY THE INFORMATION · 1 Chinyen Point · advantage on CONNECTIONS','INTIMIDATE THE INFORMANT · No resource cost · MANIPULATION check']],
'dead-air':['UNLICENSED BROADCAST BOOTH','A former signal engineer','A former engineer believes part of the missing transmission passed through a private relay.',['PAY FOR ACCESS · 1 Chinyen Point · advantage on CONNECTIONS','REQUEST LAPD TECHNICAL SUPPORT · 1 Promotion Point · TECH check']],
'perfect-replacement':['WALLACE CORPORATION · SERVICE LOBBY','A nervous personnel clerk','A clerk has noticed an irregularity in a personnel record but is afraid to put their name to it.',['OFFER A PERSONAL PAYMENT · 1 Chinyen Point · CONNECTIONS check','USE YOUR LAPD AUTHORITY · 1 Promotion Point · CONNECTIONS check']],
'last-edition':['INDEPENDENT SENTINEL · PRINT ROOM','A night-shift editor','An editor kept a discarded proof sheet because one correction did not match the published story.',['BUY THE EDITOR A QUIET DRINK · 1 Chinyen Point · CONNECTIONS check','APPEAL TO JOURNALISTIC DUTY · No resource cost · MANIPULATION check']],
'beautiful-little-lies':['NIGHTCLUB · PRIVATE BOOTH','A club host who knows the regulars','The host remembers a guest who left with someone they later denied knowing.',['PAY FOR THE GUEST LIST · 1 Chinyen Point · CONNECTIONS check','LEAN ON THE HOST · No resource cost · INTIMIDATION / MANIPULATION check']],
'below-waterline':['DOCKSIDE CANTEEN','A veteran dockworker','A dockworker recalls an unregistered transfer during a shift when the port logs were supposedly offline.',['PAY FOR THE DOCK LEDGER · 1 Chinyen Point · CONNECTIONS check','CALL IN A UNION CONTACT · 1 Promotion Point · CONNECTIONS check']],
'memory-of-someone-else':['MEMORY CLINIC · CONSULTATION ROOM','A memory technician','A technician spots a discrepancy in the sequence of a memory fragment.',['PAY FOR A SECOND OPINION · 1 Chinyen Point · CONNECTIONS check','REQUEST AN OFFICIAL REVIEW · 1 Promotion Point · TECH check']],
'internal-affairs':['LAPD TOWER · INTERNAL AFFAIRS ANNEX','An officer willing to speak off-record','An officer hints that a case record was amended after it was first submitted.',['OFFER PROTECTION AND DISCRETION · No resource cost · MANIPULATION check','USE YOUR RANK TO DEMAND ACCESS · 1 Promotion Point · CONNECTIONS check']]
};
function renderLastChance(p,c,pr,scenes,unlocked){
 const visited=pr.visited||[],results=pr.sceneResults||{};
 const exhausted=unlocked.length>0&&unlocked.every(id=>{const s=scenes.find(x=>x.id===id);return s&&visited.includes(s.name)&&(s.actions||[]).every(a=>!!results[a.id])});
 if(!exhausted||(pr.found||[]).length>=c.clues.length||state.completed.includes(c.id)||state.coldCases.includes(c.id))return;
 const box=el('section','case-last-chance');box.append(el('span','data-label','FINAL INVESTIGATIVE OPPORTUNITY'),el('h3','','LAST CHANCE LEAD'));
 if(pr.lastChance){const done=el('div','case-last-chance-result '+(pr.lastChance.outcome==='success'?'last-chance-success':'last-chance-failed'));done.append(el('strong','',pr.lastChance.outcome==='success'?'LEAD RECOVERED':'LEAD EXHAUSTED'),el('p','',pr.lastChance.message));box.append(done);p.append(box);return}
 const cfg=LAST_CHANCE[c.id]||['A CONTACT IN THE CITY','A reluctant source','A final contact may know something not yet in the case file.',['CALL IN A FAVOUR · 1 Promotion Point · CONNECTIONS check','PAY FOR INFORMATION · 1 Chinyen Point · advantage on CONNECTIONS']];
 box.append(el('h4','',cfg[0]),el('p','',cfg[2]),el('p','case-last-chance-contact','SOURCE: '+cfg[1]));para(box,'Choose one approach. Resolve the attempt, then record the outcome. Resource costs are reminders; the app does not deduct character-sheet points.');
 cfg[3].forEach(option=>{const row=el('div','case-last-chance-option');row.append(el('strong','',option));const controls=el('div','case-challenge-controls');[['success','SUCCESS'],['failure','FAILURE']].forEach(([outcome,caption])=>{const b=el('button','text-button',caption);b.type='button';b.addEventListener('click',()=>{const missing=c.clues.findIndex((_,idx)=>!(pr.found||[]).includes(idx));const locked=scenes.find(s=>!unlocked.includes(s.id));let message='The contact offers perspective, but no actionable evidence.';if(outcome==='success'){if(missing>=0){pr.found=pr.found||[];pr.found.push(missing);message='A missed clue has been recovered: '+c.clues[missing][0]+'. '+c.clues[missing][1]}if(locked){pr.unlockedScenes=[...new Set([...(pr.unlockedScenes||[]),locked.id])];message+=(missing>=0?' ':'')+'A new location is identified: '+locked.name+'.'}if(missing<0&&!locked)message='The source confirms a key connection in the existing evidence.'}pr.lastChance={outcome,message,approach:option,resolvedAt:new Date().toISOString()};state.progress[c.id]=pr;save();render()});controls.append(b)});row.append(controls);box.append(row)});
 p.append(box);
}
function campaignFindings(){
 const findings=[],has=(caseId,index)=>(state.progress[caseId]?.found||[]).includes(index);
 (campaign.shadowEvidence||[]).forEach(x=>{if(has(x.caseId,x.clueIndex))findings.push({...x,kind:'TRACE'})});
 (campaign.combinations||[]).forEach(x=>{if((x.requires||[]).length&&x.requires.every(r=>has(r.caseId,r.clueIndex)))findings.push({...x,kind:'COMBINATION'})});
 return findings;
}
function campaignRecoveredTraces(){
 const seen=new Set();
 return (campaign.shadowEvidence||[]).filter(x=>{
  const key=String(x.caseId)+'|'+String(x.clueIndex);
  if(seen.has(key))return false;
  seen.add(key);
  return (state.progress[x.caseId]?.found||[]).includes(x.clueIndex);
 });
}
function campaignProgress(){
 const traces=campaignRecoveredTraces();
 return {traces,count:traces.length,stage:Math.min(3,traces.length)};
}
function campaignEvidenceReady(){
 // Only distinct recovered evidence fragments count. A direct revelation is still one trace;
 // combinations corroborate the material but never count as extra clues.
 return campaignRecoveredTraces().length>=3;
}
function renderDispositionRegister(parent){
 const ledger=Object.entries(state.dispositionLedger||{});
 if(!ledger.length)return;
 const decisions=el('section','case-decision-summary');
 decisions.append(el('strong','','RDU DISPOSITION REGISTER'));
 ledger.forEach(([id,x])=>para(decisions,(x.caseTitle||id)+' · '+x.title));
 parent.append(decisions);
}
function renderHiddenCasePreview(parent,stage){
 const traces=campaignProgress().traces,findings=campaignFindings(),dialog=el('dialog','case-hidden-preview-dialog');
 dialog.setAttribute('aria-label',stage===1?'Unnumbered file — Hunch':'Unnumbered file — Theory');
 const shell=el('div','case-hidden-preview-shell');
 shell.append(el('span','data-label',stage===1?'PROVISIONAL RECORD · HUNCH':'PROVISIONAL RECORD · THEORY'));
 shell.append(el('h2','case-hidden-preview-title','UNNUMBERED FILE'));
 para(shell,stage===1
  ?'An irregular record has been isolated from an investigation. The trace may be incidental, but it has been retained for review.'
  :'A second file contains a comparable signature. The similarity is notable, but the evidence remains provisional.');
 const material=el('section','case-hidden-preview-material');
 material.append(el('strong','','RECOVERED MATERIAL'));
 traces.forEach(trace=>{
  const source=get(trace.caseId),item=el('article','case-hidden-preview-item');
  item.append(el('small','',source?'SOURCE FILE · '+source.title.toUpperCase():'SOURCE FILE · RESTRICTED'));
  item.append(el('strong','',trace.label||'Unclassified trace'));
  para(item,trace.playerText||'The recovered record has been retained for comparison.');
  material.append(item);
 });
 findings.filter(x=>x.kind==='COMBINATION').forEach(finding=>{
  const item=el('article','case-hidden-preview-item case-hidden-preview-corroboration');
  item.append(el('small','','CORROBORATING DETAIL'),el('strong','',finding.label||'Related record'));
  para(item,finding.playerText||'The two records share a feature requiring further examination.');
  material.append(item);
 });
 shell.append(material);
 const restriction=el('div','case-hidden-preview-restriction');
 restriction.append(el('strong','','ACCESS NOT AUTHORISED'));
 para(restriction,'This file may be reviewed, but you cannot yet explore or investigate it without approval. Further corroboration is required.');
 shell.append(restriction);
 const close=el('button','outline-button case-hidden-preview-close','CLOSE FILE');
 close.type='button';close.addEventListener('click',()=>dialog.close());
 shell.append(close);dialog.append(shell);
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 parent.append(dialog);dialog.showModal();
}
function reopenLinkedColdCases(sourceCase,clueIndex){
 const links=[
  ...(campaign.reopenLinks||[]).filter(x=>x.triggerCaseId===sourceCase.id&&x.triggerClueIndex===clueIndex).map(x=>({...x,caseId:x.targetCaseId,kind:'reopens'})),
  ...(sourceCase.caseLinks||[]).filter(x=>x.clueIndex===clueIndex)
 ];
 const seen=new Set();
 links.forEach(link=>{
  if(!link.caseId||seen.has(link.caseId))return;seen.add(link.caseId);
  if(link.kind==='reopens'&&state.coldCases.includes(link.caseId)){
   state.coldCases=state.coldCases.filter(id=>id!==link.caseId);
   const old=state.progress[link.caseId]||(state.progress[link.caseId]={found:[],visited:[],sceneResults:{}});
   old.coldReopened=true;
   old.coldReopenMessage=link.message||link.text||('A new lead from '+sourceCase.title+' has reopened this investigation.');
  }
  if(!state.unlocked.includes(link.caseId))state.unlocked.push(link.caseId);
 });
}
function unlockCaseLinks(sourceCase,clueIndex){
 (sourceCase.caseLinks||[]).filter(link=>link.clueIndex===clueIndex&&link.kind!=='reopens').forEach(link=>unlock(link.caseId));
}

function evaluateSceneUnlocks(c,pr,requested=[]){
 const unlocked=pr.unlockedScenes||(pr.unlockedScenes=[]),added=[];
 (c.scenes||[]).forEach(scene=>{
  if(unlocked.includes(scene.id))return;
  const found=pr.found||[],sets=scene.requiresClueSets||[];
  const ready=sets.length?sets.some(set=>set.length&&set.every(i=>found.includes(i))):((scene.requiresClues||[]).length&&(scene.requiresClues||[]).every(i=>found.includes(i)));
  const direct=!(scene.requiresClues||[]).length&&!sets.length&&requested.includes(scene.id);
  if(ready||direct){unlocked.push(scene.id);added.push(scene.id)}
 });
 return added;
}
function resolveChallenge(c,pr,scene,action,result){
 const outcome=action[result]||action.success||{},text=outcome.text||'You uncover useful information.';
 const bonus=result==='failure'?(outcome.alternateText||'A different detail or witness offers another route forward.'):result==='strong'?(outcome.bonusText||'Your exceptional result reveals an additional detail.'):'';
 const indices=[...new Set([...(Array.isArray(outcome.clueIndices)?outcome.clueIndices:[]),...(outcome.clueIndex!==undefined?[outcome.clueIndex]:[]),...(outcome.clue!==undefined?[outcome.clue]:[])].map(Number).filter(i=>Number.isInteger(i)&&i>=0&&(c.clues||[])[i]))];
 const previouslyUnlockedCases=new Set(state.unlocked||[]),previouslyColdCases=new Set(state.coldCases||[]);
 indices.forEach(i=>{if(!pr.found.includes(i))pr.found.push(i);(c.discoveries||[]).filter(d=>d.clueIndex===i).forEach(d=>unlock(d.caseId));unlockCaseLinks(c,i);reopenLinkedColdCases(c,i)});
 const legacyUnlocks=Array.isArray(outcome.unlock)?outcome.unlock:outcome.unlock?[outcome.unlock]:[];const requested=[...(Array.isArray(outcome.unlocks)?outcome.unlocks:outcome.unlocks?[outcome.unlocks]:[]),...legacyUnlocks,...(result==='failure'?(outcome.failureUnlocks||[]):result==='strong'?(outcome.strongUnlocks||[]):[])];
 const newlyUnlocked=evaluateSceneUnlocks(c,pr,requested);
 const unlockDetails=newlyUnlocked.map(id=>{
  const target=(c.scenes||[]).find(x=>x.id===id),sets=target?.requiresClueSets||[],required=sets.find(set=>set.length&&set.every(i=>(pr.found||[]).includes(i)))||((target?.requiresClues||[]).length&&(target.requiresClues||[]).every(i=>(pr.found||[]).includes(i))?(target.requiresClues||[]):[]);
  const evidenceIndices=[...new Set(required.length?required:(indices.length?indices:(pr.found||[]).slice(-2)))];
  return {id,evidenceIndices,nextStep:target?.nextStep||'Investigate this location and establish what its records or witnesses can confirm.',reason:target?.unlockLead||outcome.unlockReasons?.[id]||''};
 });
 const relatedById=new Map();
 indices.forEach(i=>{
  const signals=[
   ...(c.discoveries||[]).filter(x=>x.clueIndex===i).map(x=>({caseId:x.caseId,reason:x.nextStep||x.trigger||'A newly discovered clue connects this file to the investigation.',reopened:false})),
   ...(c.caseLinks||[]).filter(x=>x.clueIndex===i).map(x=>({caseId:x.caseId,reason:x.nextStep||x.message||x.text||'A newly discovered clue connects this file to the investigation.',reopened:x.kind==='reopens'}))
  ];
  signals.forEach(signal=>{
   const relatedId=signal.caseId,wasCold=previouslyColdCases.has(relatedId),isReopen=signal.reopened&&wasCold;
   if(!previouslyUnlockedCases.has(relatedId)||isReopen){
    const current=relatedById.get(relatedId);
    if(!current||(!current.reason&&signal.reason))relatedById.set(relatedId,{caseId:relatedId,title:get(relatedId)?.title||relatedId,reopened:isReopen,reason:isReopen?(state.progress[relatedId]?.coldReopenMessage||signal.reason):signal.reason});
    else if(isReopen)current.reopened=true;
   }
  });
 });
 const crossCaseLeads=[...relatedById.values()];
 pr.sceneResults=pr.sceneResults||{};pr.sceneResults[action.id]={result,text,bonus,unlocked:newlyUnlocked,unlockDetails,crossCaseLeads,requestedUnlocks:requested,approach:pr.actionApproaches?.[action.id]||''};pr.locationScreen='reveal';pr.locationReveal={kind:'action',sceneId:scene.id,actionId:action.id,title:action.title||'INVESTIGATION RESULT'};if(outcome.heatDelta)requestCaseHeatChange(c,outcome.heatDelta,outcome.heatReason||'The action has made the investigation more visible.','case-action');
 if(state.mode==='solo'&&!pr.investigationMilestoneAwarded&&((pr.found||[]).length>=2||newlyUnlocked.length>0||crossCaseLeads.length>0)){
  const reward={promotion:1,humanity:0,caseId:c.id,caseTitle:c.title};pr.investigationMilestoneAwarded=true;pr.investigationMilestoneAt=new Date().toISOString();
  BREvents.emit(BREvents.types.SOLO_AWARD_POINTS,reward);pr.investigationMilestoneApplied=reward.applied?.promotion??0;
  pr.sceneResults[action.id].milestoneReward={promotion:pr.investigationMilestoneApplied,reason:'A significant evidence trail advanced the investigation.'};
 }
 consumeCheckModifiers(pr,scene,action,c);
 pr.visited=[...new Set([...(pr.visited||[]),scene.name])];
 syncCaseLocation(c,scene,(indices.map(i=>c.clues?.[i]?.[0]+': '+c.clues?.[i]?.[1]).filter(Boolean).join(' ')||text)+(bonus?' Additional discovery: '+bonus:''));
 (c.scenes||[]).filter(x=>newlyUnlocked.includes(x.id)).forEach(x=>{const map=(c.mapScenes||[]).find(m=>m.location===(x.mapLocation||x.name));syncCaseLocation(c,{...x,purpose:x.unlockLead||map?.purpose||x.short||'Unlocked investigation location'})});
 state.progress[c.id]=pr;rebuildSoloUnlocks();save();render();
 requestAnimationFrame(()=>{const overlay=document.querySelector('.case-detail-overlay-solo');if(overlay)overlay.scrollTo({top:0,behavior:'smooth'});else window.scrollTo({top:0,behavior:'smooth'})});
}
function rebuildSoloUnlocks(){
 const allowed=new Set(['silent-witness','ghosts-machine','price-of-freedom']),generatedIds=new Set((state.generated||[]).map(x=>x.id));
 (state.unlocked||[]).filter(id=>generatedIds.has(id)).forEach(id=>allowed.add(id));
 if(state.legacyChiefBriefingUnlocks)cases.forEach(c=>allowed.add(c.id));
 if(state.chiefBriefingCaseId)allowed.add(state.chiefBriefingCaseId);
 cases.forEach(source=>{
  const pr=state.progress[source.id]||{},found=pr.found||[];
  if(state.completed.includes(source.id)&&source.next)allowed.add(source.next);
  (source.discoveries||[]).forEach(d=>{if(found.includes(d.clueIndex))allowed.add(d.caseId)});
  (source.caseLinks||[]).forEach(link=>{
   if(!found.includes(link.clueIndex))return;
   allowed.add(link.caseId);
   if(link.kind==='reopens'&&state.coldCases.includes(link.caseId)){
    state.coldCases=state.coldCases.filter(id=>id!==link.caseId);
    const old=state.progress[link.caseId]||(state.progress[link.caseId]={found:[],visited:[],sceneResults:{}});
    old.coldReopened=true;old.coldReopenMessage=link.text||('A new lead from '+source.title+' has reopened this investigation.');
   }
  });
 });
 if(campaign.finalCaseId){if(campaignEvidenceReady())allowed.add(campaign.finalCaseId);else allowed.delete(campaign.finalCaseId);}
 state.unlocked=[...allowed].filter(id=>get(id));
 if(state.mode==='solo'&&campaign.finalCaseId&&state.active===campaign.finalCaseId&&!campaignEvidenceReady())state.active=null;
}
function resetCase(c){
 if(!confirm('Reset this case? Its clues, results and notes will be cleared. Cases unlocked by its discoveries will be relocked unless another case still provides access.'))return;
 delete state.progress[c.id];state.lastVisit=null;state.completed=state.completed.filter(id=>id!==c.id);state.coldCases=state.coldCases.filter(id=>id!==c.id);
 rebuildSoloUnlocks();state.active=c.id;save();render()
}
function resetAllCases(){
 if(!confirm('RESET ALL CASE PROGRESS? This will relock every discovered case and clear all case clues, results, hypotheses, completed cases and cold cases. This cannot be undone.'))return;
 state.progress={};state.completed=[];state.coldCases=[];state.lastVisit=null;state.mapCaseId=null;clearCaseMapContext();state.chiefCaseIntroAcknowledged=false;state.unlocked=['silent-witness','ghosts-machine','price-of-freedom'];state.chiefBriefing=false;state.chiefBriefingCaseId=null;state.chiefBriefingCount=0;state.legacyChiefBriefingUnlocks=false;state.generated=(state.generated||[]).filter(x=>!String(x.id||'').startsWith('chief-briefing-'));cases=cases.filter(x=>!String(x.id||'').startsWith('chief-briefing-'));state.active=null;publishRunnerCaseMapIndex(cases);save();render()
}
function downloadJSON(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url)}
function exportTemplate(){fetch('./data/solo-case-template.json').then(r=>{if(!r.ok)throw Error('Template unavailable');return r.json()}).then(d=>downloadJSON('blade-runner-solo-case-template.json',d)).catch(()=>alert('The case template could not be loaded.'))}
function normalizeImportedCase(raw){const c=raw.case||raw;if(!c.id||!c.title||!c.brief||!c.truth)throw Error('The case needs an ID, title, briefing and hidden truth.');if(!Array.isArray(c.locations)||!Array.isArray(c.npcs)||!Array.isArray(c.clues)||!Array.isArray(c.leads))throw Error('NPCs, locations, clues and leads must be arrays.');
const locations=c.locations.map(x=>typeof x==='string'?x:x.name);const locationCosts={...(c.pacing?.locationCosts||{})};c.locations.forEach(x=>{if(typeof x==='object'&&x.name&&x.shiftCost)locationCosts[x.name]=Number(x.shiftCost)});
const clues=c.clues.map(x=>Array.isArray(x)?x:[x.title||'Evidence',x.playerText||x.description||'',x.location||locations[0]||'Unknown',x.discoveryMethod||'physical']);
const planned=locations.reduce((sum,name)=>sum+Number(locationCosts[name]||1),0);if(planned>28)throw Error('The planned location route is '+planned+' shifts. A Solo case must fit within 28 shifts (seven days at four shifts per day). Reduce mandatory visits or provide alternative clue routes.');return {...c,id:String(c.id),title:String(c.title),npcs:c.npcs.map(x=>typeof x==='string'?x:x.name).filter(Boolean),locations,clues,leads:c.leads.map(x=>typeof x==='string'?x:x.text).filter(Boolean),pacing:{maxDays:7,shiftsPerDay:4,locationCosts},outcomes:Array.isArray(c.outcomes)?c.outcomes:[],tags:[...new Set([...(c.tags||[]),'SOLO CASES'])]}}
function importCase(file){if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const c=normalizeImportedCase(JSON.parse(String(reader.result)));if(cases.some(x=>x.id===c.id)){alert('A case with this ID already exists. Change the ID in the JSON before importing.');return}state.generated=[...(state.generated||[]),c];cases.push(c);sync(c);state.active=c.id;state.mapCaseId=c.id;publishRunnerCaseMapIndex(cases);save();render()}catch(e){alert('Case import failed: '+e.message)}};reader.onerror=()=>alert('Could not read the selected file.');reader.readAsText(file)}
const CHIEF_CASE_SEEDS=[
 {title:"THE EMPTY ROOM",theme:"Missing persons · housing exploitation",brief:"DEPUTY CHIEF HOLDEN — A tenant has vanished from a sealed residential unit. The landlord claims the tenant left voluntarily, but the utility record shows the apartment remained occupied. Find the person before the building is cleared. Keep this quiet until we know whether there is a crime.",truth:"The landlord concealed a fatal structural collapse in a storage conversion and used a false eviction record to avoid compensation. The tenant's neighbour helped move personal effects after the landlord threatened their family. No Replicant or wider conspiracy is involved.",npc:["Merrily","Gaff"],locations:["Apartment","Office","Warehouse"],clues:[["A fresh seal on an empty room","The unit was sealed after its occupant disappeared, but the dust pattern shows the door was opened again.","Apartment","physical"],["A neighbour's delivery ticket","A delivery was signed for after the tenant's last known sighting.","Apartment","witness"],["A rent ledger with a false eviction date","The official eviction date is later than the building's maintenance shutdown.","Office","document"],["A storage transfer manifest","The tenant's possessions were moved to a commercial storage unit.","Warehouse","document"]],final:"Confront the landlord at the storage unit. Arrest, negotiate for the location of the remains, or protect the neighbour from retaliation.",answers:[["WHAT HAPPENED TO THE TENANT?","They died in a concealed structural collapse.","They left for an off-world colony.","They were retired by the RDU.","They staged a disappearance to avoid debt."],["WHY WAS THE ROOM SEALED?","The landlord wanted to hide an illegal conversion and avoid compensation.","The neighbour was hiding a Replicant.","The tenant was under witness protection.","A city inspector ordered a routine closure."],["WHO HELPED MOVE THE EFFECTS?","The neighbour, under threat from the landlord.","A Wallace security team.","The RDU evidence clerk.","An unknown Underground cell."],["WHAT IS THE BEST OUTCOME?","Find the remains, preserve the neighbour's safety and prosecute the landlord.","Publicly accuse the neighbour.","Destroy the storage manifest.","Let the landlord choose the witness's future."]]},
 {title:"THE SECOND SHIFT",theme:"Workplace identity · labour exploitation",brief:"DEPUTY CHIEF HOLDEN — A factory's shift records show the same worker clocking in at two sites at once. One worker has disappeared, and the supervisor insists the duplicate entry is clerical error. I need an answer before the next shift starts. Do not assume a Replicant is responsible simply because the records look synthetic.",truth:"A supervisor used a borrowed identity token to put a Replicant worker on two shifts and conceal an industrial injury. The missing worker is alive but kept in an unregistered clinic until the injury can be hidden. The foreman is protecting their job, not a larger operation.",npc:["Misha","Szal"],locations:["Factory","Clinic","Office"],clues:[["Two timecards with the same biometric seal","The same identity token was used at two sites within the same hour.","Factory","document"],["A worker's damaged glove","The glove carries residue from a process absent from the shift log.","Factory","physical"],["An unregistered clinic receipt","A patient was admitted under the missing worker's identity.","Clinic","document"],["A rewritten overtime ledger","The supervisor altered the shift total after the injury report.","Office","document"]],final:"Reach the clinic before the missing worker is moved. Arrest the supervisor, persuade them to testify, or let them flee in exchange for the worker's location.",answers:[["WHY DO THE TIME RECORDS OVERLAP?","A supervisor reused one identity token to conceal an illegal double shift.","A second copy of the worker was manufactured.","A clerk entered the wrong date.","The worker travelled between sites in a Spinner."],["WHERE IS THE MISSING WORKER?","At an unregistered clinic.","In a Wallace memory vault.","At the Sea Wall.","In the LAPD Tower."],["WHY WAS THE RECORD ALTERED?","To conceal an industrial injury and illegal working conditions.","To hide an Underground weapons shipment.","To protect a senior LAPD officer.","To frame a rival supervisor."],["WHO IS MOST RESPONSIBLE?","The supervisor who ordered the double shift and concealed the injury.","The injured worker.","The clinic receptionist.","A random street informant."]]},
 {title:"A GOOD NAME",theme:"Identity fraud · mutual aid · moral compromise",brief:"DEPUTY CHIEF HOLDEN — A deceased citizen's identity has been used to collect ration allotments and medical supplies. The trail points to a small neighbourhood network, not a conventional criminal crew. Find out who is using the name and why before the next delivery. We need to know whether this is predation, survival, or both.",truth:"A volunteer shelter used a dead resident's credentials to obtain supplies for undocumented Specials and Replicants. The organiser did not kill the resident; they found the credentials after the death and kept the shelter alive. A broker skimmed supplies and made the network look more criminal than it is.",npc:["Corgi","Han Ji Kwon"],locations:["Bibi's Bar","Office","Safehouse"],clues:[["A ration stub with a dead name","The claim was made after the registered citizen's death.","Bibi's Bar","document"],["A delivery route marked twice","A courier has been visiting a shelter under a false recipient name.","Bibi's Bar","witness"],["A supply ledger with missing boxes","The shelter received fewer supplies than the public account claims.","Office","document"],["A list of protected residents","The list identifies people who would be endangered by a public inquiry.","Safehouse","document"]],final:"Confront the organiser and broker at the safehouse. Prosecute the fraud, expose the broker while protecting residents, or negotiate an audited supply route.",answers:[["WHO USED THE DEAD CITIZEN'S IDENTITY?","A volunteer shelter used the credentials to obtain supplies.","A Replicant assassin used it to flee.","The Governor used it to hide donations.","A Wallace DiJi copied the person's face."],["WHY WAS IT DONE?","To feed and medicate residents excluded from official lists.","To sell the identity to off-world buyers.","To hide a murder.","To obtain a Spinner."],["WHO PROFITED MOST?","The broker skimming supplies from the shelter.","The dead citizen.","The shelter's residents.","The courier."],["WHAT IS THE CENTRAL MORAL CHOICE?","Stop the fraud while protecting people who relied on the supplies.","Arrest every resident on the list.","Destroy the ration records.","Ignore the missing supplies."]]}
];
function createChiefBriefing(){
 if(state.chiefBriefingCaseId&&get(state.chiefBriefingCaseId)&&!state.completed.includes(state.chiefBriefingCaseId))return;
 const count=(state.chiefBriefingCount||0)+1,seed=CHIEF_CASE_SEEDS[(count-1)%CHIEF_CASE_SEEDS.length],id='chief-briefing-'+String(count).padStart(3,'0');
 const scenes=seed.locations.map((name,i)=>{
  const sid=['opening','middle','final'][i],clues=seed.clues.filter(x=>x[2].toLowerCase()===name.toLowerCase());
  const actions=clues.map((clue,j)=>({id:sid+'-clue-'+(j+1),title:'Examine: '+clue[0],prompt:'Choose a physical, witness, document or technical approach. Resolve the attempt if the method is uncertain. The evidence remains discoverable through another route if the first approach fails.',success:{text:clue[1],clueIndex:seed.clues.indexOf(clue)},strong:{text:clue[1]+' You also establish a second detail that corroborates the account.',clueIndex:seed.clues.indexOf(clue),bonusText:'You identify a second way to verify this evidence.'},failure:{text:'The direct approach fails, but a secondary trace preserves the essential evidence.',alternateText:clue[1]+' A secondary record or witness provides another route.',clueIndex:seed.clues.indexOf(clue)}}));
  if(i===2)actions.push({id:'final-decision',title:'Resolve the final confrontation',prompt:seed.final,success:{text:'The evidence is secured and the case can be concluded.'},strong:{text:'The case is resolved and the witness or victim is protected.',bonusText:'You also secure an additional record.'},failure:{text:'The confrontation is compromised, but the essential evidence survives.',alternateText:'A secondary route allows the investigator to finish the case without losing the central truth.'}});
  return {id:sid,name:name.toUpperCase(),short:i===2?'Final confrontation':'Investigation location',overview:i===2?seed.final:'A location in the Chief’s new assignment. Examine people, records and physical traces without assuming the first explanation is correct.',npcs:seed.npc,actions,requiresClues:i===2?[0,2]:[],unlockLead:i===2?'Two independent lines of evidence justify the final approach.':undefined,riskLevel:i===2?'high':undefined,riskReason:i===2?'The person responsible may try to remove evidence or leave the scene.':undefined,riskAwarenessClues:i===2?[0,2]:undefined};
 });
 const cardRefs=(cards.descriptions||[]).filter(x=>seed.npc.includes(x.name)).map(x=>({name:x.name,type:x.type||'PERSONNEL FILE',sourceImage:x.sourceImage,profileFields:x.profileFields}));
 const c={id,title:seed.title,subtitle:'A new assignment from Deputy Chief Holden',theme:seed.theme,brief:seed.brief,briefingSource:'CHIEF’S BRIEFING · DEPUTY CHIEF HOLDEN',truth:seed.truth,countdown:'A five-step countdown advances independently of the investigator’s location. Track it by Shift.',countdownEvents:[{shift:2,event:'A witness becomes harder to contact.',ifIgnored:'A secondary route is needed.'},{shift:4,event:'The responsible party moves evidence.',ifIgnored:'The original record may be lost.'},{shift:6,event:'A vulnerable person is placed at risk.',ifIgnored:'The final approach becomes a protection operation.'},{shift:8,event:'The suspect attempts to leave.',ifIgnored:'The confrontation becomes an interception.'},{shift:10,event:'The final action is taken.',ifIgnored:'The case remains solvable, but the cost rises.'}],npcs:seed.npc,locations:seed.locations,clues:seed.clues,leads:['Compare at least two independent sources before concluding.','The final scene opens from evidence; no single missed check should stop the case.'],final:seed.final,outcomes:['The case is resolved with the main witness protected.','The truth is established but a responsible party escapes.','The investigator exposes a larger human cost than the original brief suggested.'],initialSceneIds:['opening','middle'],finalScene:'final',scenes,mapScenes:seed.locations.map((name,i)=>({location:name,size:i===2?'LARGE':'SMALL',purpose:i===2?'Final confrontation and evidence recovery':'Investigation, interviews and clue recovery',setup:'Choose the closest matching physical map from the collection. The location label describes the scene; it does not assume a specific map title.',objectives:i===2?'Place the primary suspect, evidence and safe exit.':'Place the main NPCs and make the clue-bearing details visible.'})),cardRefs,relationshipChoices:[{id:'protect-people',title:'Protect the people involved',summary:'Prioritise vulnerable people over an immediate public prosecution.',effects:[{npc:seed.npc[0],delta:1,note:'They trust the investigator with a human problem rather than treating them as a case number.'}]},{id:'formalise-case',title:'Pursue the strongest formal case',summary:'Put the full evidence chain into the official record, even if a contact feels exposed.',effects:[{npc:seed.npc[0],delta:-1,note:'They become guarded, but their mistrust can make them candid about official failures.'}]}],setPieces:[{sceneId:'final',type:'FOOT CHASE',trigger:'The suspect attempts to leave before the final evidence is secured.',cards:'FOOT CHASE OBSTACLES + CHASE MANOEUVRES',objective:'Stop the escape without harming bystanders.',after:'If the suspect escapes, a remaining witness or document still allows the case to be resolved.'}],caseAudit:{arc:'CHIEF’S DISPATCH · PROCEDURAL FOLLOW-UP',motiveWeb:'The case is driven by local motives, fear and conflicting needs. Do not connect it to the hidden campaign unless the evidence genuinely supports that conclusion.',independentTruth:seed.truth,campaignLinks:['This is a fresh Chief assignment, not a campaign-mystery clue by default.'],deliberateDeadEnds:['The first suspicious identity or ledger discrepancy may be a consequence of survival, not a wider scheme.']},soloConclusionQuestions:seed.answers,pacing:{maxDays:7,shiftsPerDay:4,locationCosts:{}}};
 state.chiefBriefingCount=count;state.chiefBriefingCaseId=id;state.chiefBriefing=true;
 state.generated=[...(state.generated||[]),c];cases.push(c);state.unlocked=[...new Set([...(state.unlocked||[]),id])];state.active=id;publishRunnerCaseMapIndex(cases);save();
}
function maybeIssueChiefBriefing(){
 if(state.mode!=='solo'||state.active||(state.chiefBriefingCaseId&&!state.completed.includes(state.chiefBriefingCaseId)))return;
 const available=availableIds();
 if(!available.length||!available.every(id=>state.completed.includes(id)))return;
 createChiefBriefing();
}
window.addEventListener('br:case-map-open-scene',event=>{
 const detail=event.detail||{},c=get(detail.caseId),scene=c?.scenes?.find(item=>item.id===detail.sceneId);
 if(!c||!scene)return;
 state.mode=document.documentElement.dataset.mode==='player'?'solo':'runner';state.active=c.id;state.mapCaseId=state.mode==='solo'?c.id:null;
 const pr=state.progress[c.id]||(state.progress[c.id]={found:[],visited:[],sceneResults:{}});
 const unlocked=pr.unlockedScenes||(pr.unlockedScenes=(c.initialSceneIds||[]));
 if(!unlocked.includes(scene.id))return;
 pr.activeScene=scene.id;pr.activePanel='location';
 if(scene.entryCheck&&!pr.entryChecks?.[scene.id]){
  pr.pendingEntry=scene.id;pr.pendingComplication=null;pr.selectedApproach=null;
  state.progress[c.id]=pr;save();render();return;
 }
 pr.pendingEntry=null;pr.pendingComplication=null;
 state.progress[c.id]=pr;recordVisit(pr,scene.name,false);save();render();
});
function generate(){const pick=a=>a[Math.floor(Math.random()*a.length)],c={id:'generated-'+Date.now(),title:'UNFILED CASE '+String((state.generated||[]).length+1).padStart(2,'0'),subtitle:'Procedural case prompt · expand before play',theme:pick(generator.themes),brief:pick(generator.assignments),truth:'Game Runner: develop a coherent explanation linking motive, means and opportunity.',countdown:'Set a credible deadline within seven days; essential clues must have alternative routes.',npcs:['Create 3–5 NPCs using the official generator and personnel files.'],locations:[pick(generator.locations)],clues:[['Physical evidence','Add evidence supporting or challenging the theory.',pick(generator.locations),'physical'],['Witness account','Add an independent account with a reason to be incomplete.',pick(generator.locations),'witness']],leads:['Connect each clue to another person, location or record.'],final:'Choose a confrontation that follows from the evidence and opposition goal.',outcomes:[pick(generator.endings)],pacing:{maxDays:7,shiftsPerDay:4,locationCosts:{}},tags:['SOLO CASES']};state.generated=[...(state.generated||[]),c];cases.push(c);state.active=c.id;state.mapCaseId=c.id;publishRunnerCaseMapIndex(cases);save();render()}
BREvents.on(BREvents.types.SHIFT_RECORDED,event=>{
 if(state.mode!=='solo')return;const detail=event.detail||{},running=Array.isArray(detail.countdownCaseIds)?new Set(detail.countdownCaseIds):null;let changed=false;
 Object.entries(state.progress||{}).forEach(([caseId,pr])=>{
  const c=get(caseId);if(!c)return;
  (pr.resourceRequests||[]).forEach(req=>{if(req.status==='pending'&&Number(req.remainingShifts||0)>0){req.remainingShifts=Math.max(0,Number(req.remainingShifts)-1);req.lastAdvancedAt={campaignDay:detail.consumedDay,campaignShift:detail.consumedShift};if(req.remainingShifts===0){req.status='complete';req.completedAt={at:new Date().toISOString(),campaignDay:detail.consumedDay,campaignShift:detail.consumedShift};}changed=true;}});
  if(!pr?.countdownStarted||state.completed.includes(caseId)||state.coldCases.includes(caseId)||(running&&!running.has(caseId)))return;
  pr.elapsedShifts=(Number(pr.elapsedShifts)||0)+1;pr.countdownEventStatus=pr.countdownEventStatus||{};
  (c.countdownEvents||[]).forEach((countdown,index)=>{if((pr.elapsedShifts||0)>=Number(countdown.shift||Infinity)&&!pr.countdownEventStatus[index])pr.countdownEventStatus[index]='pending'});
  changed=true;
 });
 if(changed)save();if(state.active&&detail.source!=='solo-case-visit')render();
});
BREvents.on(BREvents.types.SHIFT_REMOVED,event=>{
 const detail=event.detail||{},caseIds=Array.isArray(detail.countdownCaseIds)?detail.countdownCaseIds:[];let changed=false;
 Object.entries(state.progress||{}).forEach(([caseId,pr])=>{(pr.resourceRequests||[]).forEach(req=>{const last=req.lastAdvancedAt||{};if((req.status==='pending'||req.status==='complete')&&Number(last.campaignDay)===Number(detail.campaignDay)&&last.campaignShift===detail.campaignShift){req.remainingShifts=Number(req.remainingShifts||0)+1;if(req.status==='complete')req.status='pending';req.completedAt=null;req.lastAdvancedAt=null;changed=true;}});if(changed)state.progress[caseId]=pr;});
 caseIds.forEach(caseId=>{const pr=state.progress[caseId],c=get(caseId);if(!pr?.countdownStarted||!c)return;pr.elapsedShifts=Math.max(0,(Number(pr.elapsedShifts)||0)-1);pr.countdownEventStatus=pr.countdownEventStatus||{};
  (c.countdownEvents||[]).forEach((countdown,index)=>{const stateValue=pr.countdownEventStatus[index];if((pr.elapsedShifts||0)<Number(countdown.shift||Infinity)&&stateValue==='pending')delete pr.countdownEventStatus[index]});
  if(detail.source==='solo-event-intervention'&&detail.countdownEventIndex!==null&&detail.countdownEventIndex!==undefined&&pr.countdownEventStatus[detail.countdownEventIndex]==='intervening')pr.countdownEventStatus[detail.countdownEventIndex]='pending';
  if(detail.source==='scene-check-complication'&&detail.visitId&&pr.sceneChecks?.[detail.visitId]?.choice==='extra-shift')pr.sceneChecks[detail.visitId].choice=null;
  changed=true;
 });
 if(changed)save();if(state.active)render();
});
const loadCaseJson=async(url,required=false)=>{let failure=null;for(let attempt=0;attempt<2;attempt++){try{const response=await fetch(url,{cache:attempt?'reload':'default'});if(!response.ok)throw Error(url+' · HTTP '+response.status);return await response.json()}catch(error){failure=error}}if(required)throw failure;return {}};Promise.all([loadCaseJson('./data/solo-cases.json?build=05628',true),loadCaseJson('./data/character-cards.json?build=05625'),loadCaseJson('./data/case-photo-evidence.json?build=05625'),loadCaseJson('./data/investigation-resources.json?build=05626')]).then(([d,c,p,r])=>{if(!Array.isArray(d.cases))throw Error('Solo case data has no cases array');cases=[...d.cases,...(state.generated||[])];generator=d.generator||{};papers=d.newspapers||[];cards=c||{};campaign=d.campaign||{};photoEvidence=p?.photos||[];resourceCatalog=r?.resources||[];attachCasePhotoEvidence();if(state.chiefBriefing===true&&!state.chiefBriefingCaseId){state.legacyChiefBriefingUnlocks=true;state.chiefBriefing=false;}syncStartupRecords(cases.filter(x=>!String(x.id||'').startsWith('generated-')));rebuildSoloUnlocks();if(!get(state.active))state.active=null;render()}).catch(error=>{host.replaceChildren();const message=el('p','muted','CASE FILE DATA UNAVAILABLE. The core case library could not be loaded. Check your connection and try again.');const retry=el('button','outline-button','RETRY CASE FILE LOAD');retry.type='button';retry.addEventListener('click',()=>{host.replaceChildren(el('p','muted','RELOADING CASE FILES…'));location.reload()});host.append(message,retry);console.error('Blade Runner case data load failed:',error)});
})();