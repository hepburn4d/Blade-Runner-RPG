(() => {
  const views = [...document.querySelectorAll('.view')];
  const navItems = [...document.querySelectorAll('.nav-item')];
  const playerNav = document.getElementById('playerNav');
  const modeSwitch = document.getElementById('modeSwitch');
  const modeLabel = document.getElementById('modeLabel');
  const welcomeText = document.getElementById('welcomeText');
  let mode = localStorage.getItem('br-companion-mode') || 'runner';

  function setMode(next) {
    mode = next;
    localStorage.setItem('br-companion-mode', mode);
    document.documentElement.dataset.mode = mode;
    modeLabel.textContent = mode === 'runner' ? 'GAME RUNNER' : 'BLADE RUNNER';
    if (welcomeText) welcomeText.textContent = mode === 'runner'
      ? 'Your cases, your crew, and everything in between.'
      : 'Your character, your story, and the city around you.';
    document.querySelectorAll('.bottom-nav > .nav-item').forEach(item => item.hidden = mode !== 'runner');
    if (playerNav) playerNav.hidden = mode !== 'player';
    document.querySelectorAll('.runner-home').forEach(item => item.hidden = mode !== 'runner');
    showView(mode === 'player' ? 'player-profile' : 'overview');
  }
  function showView(name) {

  }
  modeSwitch.addEventListener('click', () => setMode(mode === 'runner' ? 'player' : 'runner'));
  navItems.forEach(item => item.addEventListener('click', () => showView(item.dataset.view)));
  document.querySelectorAll('[data-character-tab]').forEach(item => item.addEventListener('click', () => showView(item.dataset.characterTab)));
  document.querySelectorAll('[data-go]').forEach(item => item.addEventListener('click', () => showView(item.dataset.go)));

  // Persistent four-Shift clock.
  const shifts = ['MORNING','DAY','EVENING','NIGHT'];
  let shiftState = JSON.parse(localStorage.getItem('br-runner-shift') || '{"day":1,"shift":0}');
  function renderShift() {
    const name = document.getElementById('shiftName');
    const day = document.getElementById('shiftDay');
    if (!name || !day) return;
    name.textContent = shifts[shiftState.shift];
    day.textContent = 'DAY ' + String(shiftState.day).padStart(2,'0');
  }
  document.getElementById('nextShift')?.addEventListener('click', () => {
    shiftState.shift += 1;
    if (shiftState.shift > 3) { shiftState.shift = 0; shiftState.day += 1; }
    localStorage.setItem('br-runner-shift', JSON.stringify(shiftState));
    renderShift();
  });
  renderShift();

  // Small CSV reader supporting quoted fields and escaped quotes.
  function parseCSV(text) {
    const rows=[]; let row=[], cell='', quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i], next=text[i+1];
      if(ch === '"' && quoted && next === '"'){cell+='"';i++;}
      else if(ch === '"'){quoted=!quoted;}
      else if(ch === ',' && !quoted){row.push(cell);cell='';}
      else if((ch === '\n' || ch === '\r') && !quoted){
        if(ch==='\r' && next==='\n') i++;
        row.push(cell); if(row.some(v=>v.trim())) rows.push(row);
        row=[];cell='';
      } else cell+=ch;
    }
    if(cell.length || row.length){row.push(cell);rows.push(row);}
    const headers=rows.shift() || [];
    return rows.map(values=>Object.fromEntries(headers.map((key,index)=>[key,values[index] || ''])));
  }

  const categoryButtons=[...document.querySelectorAll('[data-rule-category]')];
  const picker=document.getElementById('rulePicker');
  const card=document.getElementById('ruleCard');
  let rules=[], activeCategory='Core';
  function showRule(rule) {
    if(!rule || !card) return;
    card.replaceChildren();
    const label=document.createElement('span'); label.className='data-label';
    label.textContent=rule.category.toUpperCase()+' / CORE RULEBOOK · P. '+rule.page;
    const title=document.createElement('strong'); title.textContent=rule.topic;
    const summary=document.createElement('p'); summary.className='rule-summary'; summary.textContent=rule.summary;
    const detail=document.createElement('p'); detail.className='rule-detail'; detail.textContent=rule.detail;
    card.append(label,title,summary,detail);
  }
  function populateRules() {
    if(!picker) return;
    const filtered=rules.filter(rule=>rule.category===activeCategory);
    picker.replaceChildren();
    filtered.forEach((rule,index)=>{
      const option=document.createElement('option');
      option.value=String(index); option.textContent=rule.topic;
      picker.append(option);
    });
    showRule(filtered[0]);
  }
  categoryButtons.forEach(button=>button.addEventListener('click',()=>{
    activeCategory=button.dataset.ruleCategory;
    categoryButtons.forEach(other=>{
      const active=other===button;
      other.classList.toggle('active',active);
      other.setAttribute('aria-selected',String(active));
    });
    populateRules();
  }));
  picker?.addEventListener('change',()=>{
    const filtered=rules.filter(rule=>rule.category===activeCategory);
    showRule(filtered[Number(picker.value)]);
  });
  fetch('./data/game-runner-reference.csv')
    .then(response=>{if(!response.ok) throw new Error('Reference file unavailable');return response.text();})
    .then(text=>{rules=parseCSV(text);populateRules();})
    .catch(()=>{
      if(card){card.innerHTML='<span class="data-label">REFERENCE UNAVAILABLE</span><strong>Could not load rule data</strong><p>Check that the reference CSV is present in the data folder.</p>';}
    });

  // Player character sheet draft is saved locally on this device.
  const characterKey = 'br-player-character-draft';
  const characterFilesKey = 'br-player-character-files';
  let characterDraft = {};
  try { characterDraft = JSON.parse(localStorage.getItem(characterKey) || '{}'); } catch (_) {}
  let characterFiles=[];
  try { characterFiles=JSON.parse(localStorage.getItem(characterFilesKey)||'[]'); } catch (_) { characterFiles=[]; }
  if(!Array.isArray(characterFiles))characterFiles=[];
  if(!characterFiles.length){
    const initialId='file-'+Date.now();
    characterFiles=[{id:initialId,name:characterDraft.name||'Untitled file',data:characterDraft}];
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    localStorage.setItem('br-player-active-file',initialId);
  }
  let activeCharacterFileId=localStorage.getItem('br-player-active-file')||characterFiles[0].id;
  let activeCharacterFile=characterFiles.find(file=>file.id===activeCharacterFileId)||characterFiles[0];
  activeCharacterFileId=activeCharacterFile.id;
  characterDraft=activeCharacterFile.data||characterDraft;
  characterDraft.permanentResolveLoss=Number(characterDraft.permanentResolveLoss||0);
  localStorage.setItem(characterKey,JSON.stringify(characterDraft));
  function persistCharacterDraft(){
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    const file=characterFiles.find(item=>item.id===activeCharacterFileId);
    if(file){file.data=characterDraft;file.name=(characterDraft.name||'Untitled file').trim()||'Untitled file';}
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
  }

  // Core Rulebook character creation picklists; narrative fields stay editable.
  const characterOptions = {"archetypes":{"Human":["Analyst","Cityspeaker","Enforcer","Fixer","Inspector","Skimmer"],"Replicant":["Analyst","Doxie","Enforcer","Fixer","Inspector"]},"memoryWhen":["When you were a small child — now a fleeting vision","During childhood — you remember it like yesterday","When you were a young teen — it defined your view of adulthood","When you were an older teenager, turning into a young adult","Some years back","Just a few weeks ago"],"memoryWhere":["Standing in the rain on a city street corner in downtown LA","In a lavish penthouse suite overlooking the Fashion District","While ogling the synthetic fish tanks on Animoid Row","Lost in a seething crowd in a loud, dimly lit nightclub","In a serene, exclusive corporate headquarters","In the derelict housing projects of Los Angeles Hills","Off the grid in the Kibble wastelands","On a protein farm deep within the Energy Empire","On a distant farmstead, in the stillness of the rural countryside","In a wintry landscape, covered by snow","In a foreign land, surrounded by crowds speaking a language you didn’t understand","Somewhere in the off-world colonies"],"memoryWho":["Your parent(s)","Your sibling","A superior or authority figure","Your romantic partner","A trusted friend","An LAPD cop","A Blade Runner","A throng of faceless people","Masked killers","A perfect stranger","A hunted Replicant","No one but you"],"memoryWhat":["You saw something extraordinary that you cannot explain","You took part in a violent crime, or witnessed one","You witnessed a natural phenomenon","You took part in a battle or a massacre","You were physically attacked or abused","You were psychologically abused","You suffered a breach of trust or betrayal","You made an unforgivable compromise","You suffered or witnessed a horrible accident","You made or witnessed a selfless sacrifice","You suffered a moment of weakness","You witnessed a miracle"],"memoryFeeling":["Hopeful","Lost","Vulnerable","Jaded","Haunted","Blessed","Loved","Bold","Disgusted","Shameful","Terrified","Tempted"],"relationshipWho":["Parent","Sibling","Child","Spouse","Romantic partner","Old friend","Colleague","Superior","Suspect","Neighbor","Doxie","DiJi"],"relationshipNature":["Friendly","Loving","Passionate","Trusting","Protective","Estranged","Violent","Deceitful","One-sided","Hateful","Distant","Only in your head"],"relationshipSituation":["You’re in a fight about something","They have gone missing","They want something from you","They want you to quit your job","You think they are hiding something","They constantly disappoint you","You constantly disappoint them","They need help with something","Their life is in danger","They are suspected of a crime","They know your deepest secret","They threaten you with something"],"signatureItem":["A photograph","A book","A ring","A necklace","A musical instrument","An old coat","A dog tag","An origami bird","A cheap souvenir","A second-hand animoid pet","An open stool at your favorite bar","A tombstone"],"home":["A sparsely furnished LAPD housing apartment in Sector 5","A condo filled with old mementos and a balcony overlooking the neon-lit streets of Little Tokyo","A cheap run-down hotel room by Hawker’s Circle","A huge but dilapidated old apartment in an abandoned building on Retirement Row","A dingy flat on top of a seedy bar off Nightclub Row","A cluttered warehouse off Animoid Row, hidden from prying eyes","A serene luxury penthouse hotel suite in the Financial District","No home — drifting around and spending every night in a different place","With your Key Relationship"]};
  function fillSelect(select, values) {
    if (!select) return;
    const first = select.options[0]; select.replaceChildren(first);
    values.forEach(value => { const option = document.createElement('option'); option.value = value; option.textContent = value; select.append(option); });
  }
  Object.entries(characterOptions).forEach(([key, values]) => { if (key !== 'archetypes') fillSelect(document.querySelector('[data-character="' + key + '"]'), values); });
  function refreshArchetypes() {
    const type = document.querySelector('[data-character="type"]')?.value || 'Human';
    const select = document.getElementById('archetypeSelect');
    const current = characterDraft.archetype || '';
    fillSelect(select, characterOptions.archetypes[type] || characterOptions.archetypes.Human);
    if (current && [...select.options].some(option => option.value === current)) select.value = current;
  }
  document.querySelector('[data-character="type"]')?.addEventListener('change', refreshArchetypes);
  refreshArchetypes();

  function refreshCharacterFileControls(){
    const label=document.getElementById('selectCharacterFileLabel');
    const select=document.getElementById('selectCharacterFile');
    const del=document.getElementById('deleteCharacterFile');
    if(label)label.hidden=characterFiles.length<2;
    if(select){
      select.replaceChildren();
      characterFiles.forEach(file=>{
        const option=document.createElement('option');option.value=file.id;option.textContent=file.name||'Untitled file';select.append(option);
      });
      select.value=activeCharacterFileId;
    }
    if(del)del.disabled=characterFiles.length<1;
  }
  document.getElementById('addCharacterFile')?.addEventListener('click',()=>{
    persistCharacterDraft();
    const id='file-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
    const fresh=Object.fromEntries([...document.querySelectorAll('[data-character]')].map(field=>[field.dataset.character,'']));
    Object.assign(fresh,{lifecycle:'creating',permanentResolveLoss:0,specialties:[],standardGear:[],additionalGear:[],weaponsList:[],injuryRecords:[],stressEffects:[],advancementHistory:[]});
    characterFiles.push({id,name:'Untitled file',data:fresh});
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    localStorage.setItem('br-player-active-file',id);
    localStorage.setItem(characterKey,JSON.stringify(fresh));
    location.reload();
  });
  document.getElementById('deleteCharacterFile')?.addEventListener('click',()=>{
    if(!confirm('Delete this character file? This cannot be undone.'))return;
    characterFiles=characterFiles.filter(file=>file.id!==activeCharacterFileId);
    if(!characterFiles.length){
      const id='file-'+Date.now();
      characterFiles=[{id,name:'Untitled file',data:{lifecycle:'creating',permanentResolveLoss:0,specialties:[],standardGear:[],additionalGear:[],weaponsList:[]}}];
    }
    const next=characterFiles[0];
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    localStorage.setItem('br-player-active-file',next.id);
    localStorage.setItem(characterKey,JSON.stringify(next.data||{}));
    location.reload();
  });
  document.getElementById('selectCharacterFile')?.addEventListener('change',event=>{
    persistCharacterDraft();
    const selected=characterFiles.find(file=>file.id===event.target.value);
    if(!selected)return;
    localStorage.setItem('br-player-active-file',selected.id);
    localStorage.setItem(characterKey,JSON.stringify(selected.data||{}));
    location.reload();
  });
  refreshCharacterFileControls();

  document.querySelectorAll('[data-character]').forEach(field => {
    const key = field.dataset.character;
    if (Object.prototype.hasOwnProperty.call(characterDraft, key)) { const saved = characterDraft[key]; if (field.tagName === 'SELECT' && saved && ![...field.options].some(option => option.value === saved)) { const option = document.createElement('option'); option.value = saved; option.textContent = saved; field.append(option); } field.value = saved; }
    const saveField = () => {
      characterDraft[key] = field.value;
      persistCharacterDraft();
    };
    field.addEventListener('input', saveField);
    field.addEventListener('change', saveField);
    if(key==='resolveCurrent')field.dataset.previousValue=field.value;
  });

  refreshArchetypes(); // Re-filter the list after restoring the saved Human/Replicant type.

  const dieSizes = { A: 12, B: 10, C: 8, D: 6 };
  const experienceRules = {
    'Rookie · 0–1 years': { attributes: 4, skills: 8, specialties: 0 },
    'Seasoned · 2–7 years': { attributes: 3, skills: 10, specialties: 1 },
    'Veteran · 8–15 years': { attributes: 2, skills: 12, specialties: 2 },
    'Old-Timer · 16+ years': { attributes: 1, skills: 14, specialties: 3 }
  };
  const attributeKeys = ['strength','agility','intelligence','empathy'];
  const skillKeys = ['close combat','firearms','force','mobility','stamina','stealth','medical aid','observation','tech','connections','insight','manipulation','driving'];
  const skillLabels = {'close combat':'Close Combat','firearms':'Firearms','force':'Force','mobility':'Mobility','stamina':'Stamina','stealth':'Stealth','medical aid':'Medical Aid','observation':'Observation','tech':'Tech','connections':'Connections','insight':'Insight','manipulation':'Manipulation','driving':'Driving'};
  if(!['creating','active','retired'].includes(characterDraft.lifecycle)) characterDraft.lifecycle='creating';
  const lifecycleMessage=document.getElementById('lifecycleMessage');
  const advancementPanel=document.getElementById('advancementPanel');
  const completeButton=document.getElementById('completeCharacterCreation');
  const advancementSkill=document.getElementById('advancementSkill');
  const advancementCost=document.getElementById('advancementCost');
  const advancementMessage=document.getElementById('advancementMessage');
  const specialtyMessage=document.getElementById('specialtyMessage');
  function skillUpgradeCost(rating){return ({D:5,C:10,B:15})[rating]||null;}
  function updateAdvancementCost(){
    if(!advancementSkill||!advancementCost)return;
    const points=Number(characterDraft['humanity points']||0);
    [...advancementSkill.options].forEach(option=>{
      const rating=characterDraft[option.value]||'D',cost=skillUpgradeCost(rating);
      const unaffordable=cost!==null&&cost>points;
      option.classList.toggle('upgrade-unaffordable',unaffordable);
      option.dataset.affordable=String(!unaffordable);
    });
    const rating=characterDraft[advancementSkill.value]||'D',cost=skillUpgradeCost(rating);
    advancementCost.textContent=cost===null?'This skill is already at A.':cost+' HUMANITY POINTS · '+(cost<=points?'AVAILABLE':'NEEDED · '+points+' AVAILABLE')+' · ONE SHIFT OF DOWNTIME';
  }
  function refreshUpgradeBadge(){
    const tabs=document.querySelectorAll('[data-character-tab="player-stats"]');
    const active=characterDraft.lifecycle==='active';
    const humanity=Number(characterDraft['humanity points']||0);
    const promotion=Number(characterDraft['promotion points']||0);
    let availableSkills=0,availableSpecialties=0;
    if(active){
      availableSkills=skillKeys.some(key=>skillUpgradeCost(characterDraft[key]||'D')!==null&&skillUpgradeCost(characterDraft[key]||'D')<=humanity)?1:0;
      const picker=document.getElementById('specialtyPicker');
      if(promotion>=5&&picker){
        const owned=Array.isArray(characterDraft.specialties)?characterDraft.specialties:[];
        availableSpecialties=[...picker.options].some(option=>{
          const name=option.value;if(!name)return false;
          const count=owned.filter(item=>item===name).length;
          return count===0||(['Hardened','Tough'].includes(name)&&count<3);
        })?1:0;
      }
    }
    document.getElementById('advancementPanel')?.classList.toggle('has-available-upgrade',availableSkills>0);
    document.getElementById('specialtiesPanel')?.classList.toggle('has-available-upgrade',availableSpecialties>0);
    const total=availableSkills+availableSpecialties;
    tabs.forEach(tab=>{
      let badge=tab.querySelector('.upgrade-notification');
      if(!badge){badge=document.createElement('span');badge.className='upgrade-notification';badge.setAttribute('aria-label','Available upgrades');tab.append(badge);}
      badge.textContent=String(total);
      badge.hidden=total===0;
    });
  }
  function refreshLifecycleUI(){
    const active=characterDraft.lifecycle==='active',retired=characterDraft.lifecycle==='retired';
    if(completeButton)completeButton.hidden=active||retired;
    if(lifecycleMessage)lifecycleMessage.textContent=active?'CHARACTER ACTIVE · Starting allocations approved.':retired?'CHARACTER RETIRED':'Complete all starting allocations to approve this character.';
    if(advancementPanel)advancementPanel.hidden=!active;
    refreshUpgradeBadge();
    document.querySelectorAll('[data-character]').forEach(field=>{const key=field.dataset.character;if(attributeKeys.includes(key)||skillKeys.includes(key)||key==='type'||key==='years')field.disabled=active||retired;});
    const sp=document.getElementById('specialtyPicker'),ab=document.getElementById('addSpecialty');
    if(sp)sp.disabled=retired;if(ab)ab.disabled=retired;
    if(advancementSkill){
      const current=advancementSkill.value;advancementSkill.replaceChildren();
      skillKeys.forEach(key=>{const rating=characterDraft[key]||'D';if(rating==='A')return;const option=document.createElement('option');option.value=key;option.textContent=skillLabels[key]+' · '+rating+' → '+({D:'C',C:'B',B:'A'}[rating]);advancementSkill.append(option);});
      if([...advancementSkill.options].some(o=>o.value===current))advancementSkill.value=current;
      updateAdvancementCost();
    }
  }
  completeButton?.addEventListener('click',()=>{
    if(document.getElementById('allocationBadge')?.textContent!=='VALID'){if(lifecycleMessage)lifecycleMessage.textContent='Complete all starting allocations before approval.';return;}
    characterDraft.lifecycle='active';localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshLifecycleUI();refreshCharacterCalculations();
  });
  advancementSkill?.addEventListener('change',updateAdvancementCost);
  document.getElementById('advanceSkill')?.addEventListener('click',()=>{
    const key=advancementSkill?.value,rating=characterDraft[key]||'D',cost=skillUpgradeCost(rating),points=Number(characterDraft['humanity points']||0);
    if(!key||cost===null)return;
    if(points<cost){if(advancementMessage)advancementMessage.textContent='Not enough Humanity Points. '+cost+' required; '+points+' available.';return;}
    const next=({D:'C',C:'B',B:'A'})[rating];characterDraft['humanity points']=String(points-cost);characterDraft[key]=next;
    characterDraft.advancementHistory=Array.isArray(characterDraft.advancementHistory)?characterDraft.advancementHistory:[];
    characterDraft.advancementHistory.push({type:'skill',skill:key,from:rating,to:next,cost,date:new Date().toISOString()});
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=next;
    refreshCurrencyValues();
    if(advancementMessage)advancementMessage.textContent=skillLabels[key]+' improved '+rating+' → '+next+'. '+cost+' Humanity Points spent.';
    refreshLifecycleUI();refreshCharacterCalculations();
  });
  const yearSelect = document.getElementById('yearSelect');
  const yearOptions = yearSelect ? [...yearSelect.options].map(option => ({value:option.value,text:option.textContent})) : [];
  function refreshExperienceOptions() {
    if (!yearSelect) return;
    const replicant = characterDraft.type === 'Replicant';
    const current = replicant ? 'Rookie · 0–1 years' : (characterDraft.years || yearSelect.value);
    yearSelect.replaceChildren();
    yearOptions.filter((option,index) => index === 0 || !replicant || option.text === 'Rookie · 0–1 years').forEach(option => {
      const node = document.createElement('option'); node.value = option.value; node.textContent = option.text; yearSelect.append(node);
    });
    yearSelect.value = current;
    yearSelect.disabled = replicant;
    if (replicant) { characterDraft.years = current; persistCharacterDraft(); }
  }
  function increasesUsed(keys, baseline) {
    return keys.reduce((total,key) => {
      const rating = characterDraft[key];
      if (!dieSizes[rating]) return null;
      return total + ({D:-1,C:0,B:1,A:2}[rating] - baseline);
    }, 0);
  }
  function applyStartingBaselines() {
    if (!experienceRules[characterDraft.type === 'Replicant' ? 'Rookie · 0–1 years' : characterDraft.years]) return;
    [...attributeKeys].forEach(key => { if (!characterDraft[key]) characterDraft[key] = 'C'; });
    [...skillKeys].forEach(key => { if (!characterDraft[key]) characterDraft[key] = 'D'; });
    document.querySelectorAll('[data-character]').forEach(field => {
      if (Object.prototype.hasOwnProperty.call(characterDraft, field.dataset.character)) field.value = characterDraft[field.dataset.character];
    });
    persistCharacterDraft();
  }
  function refreshCharacterCalculations() {
    const get = key => characterDraft[key] || '';
    const completeAttributes = attributeKeys.every(key => dieSizes[get(key)]);
    const completeSkills = skillKeys.every(key => dieSizes[get(key)]);
    const type = get('type') || 'Human';
    const years = type === 'Replicant' ? 'Rookie · 0–1 years' : get('years');
    const rule = experienceRules[years];
    let healthMax = '', resolveMax = '';
    if (completeAttributes) {
      const previousHealthMax = Number(characterDraft.healthMax);
      const previousResolveMax = Number(characterDraft.resolveMax);
      const specialties=Array.isArray(characterDraft.specialties)?characterDraft.specialties:[];
      const calculatedHealthMax = Math.ceil((dieSizes[get('strength')] + dieSizes[get('agility')]) / 4) + (type === 'Replicant' ? 2 : 0) + specialties.filter(item=>item==='Tough').length;
      const calculatedResolveMax = Math.max(0,Math.ceil((dieSizes[get('intelligence')] + dieSizes[get('empathy')]) / 4) - (type === 'Replicant' ? 2 : 0) + specialties.filter(item=>item==='Hardened').length - characterDraft.permanentResolveLoss);
      healthMax = characterDraft.healthMaxOverride !== undefined ? Number(characterDraft.healthMaxOverride) : calculatedHealthMax;
      resolveMax = characterDraft.resolveMaxOverride !== undefined ? Number(characterDraft.resolveMaxOverride) : calculatedResolveMax;
      const h = document.querySelector('[data-character="healthMax"]');
      const r = document.querySelector('[data-character="resolveMax"]');
      if (h) h.value = healthMax;
      if (r) r.value = resolveMax;
      if (!get('healthCurrent') || Number(get('healthCurrent')) === previousHealthMax) characterDraft.healthCurrent = String(healthMax);
      if (!get('resolveCurrent') || Number(get('resolveCurrent')) === previousResolveMax) characterDraft.resolveCurrent = String(resolveMax);
      characterDraft.healthMax = String(healthMax);
      characterDraft.resolveMax = String(resolveMax);
    }
    const attributeUsed = completeAttributes && rule ? increasesUsed(attributeKeys, 0) : null;
    const skillUsed = completeSkills && rule ? increasesUsed(skillKeys, -1) : null;
    const attributeBudget = rule ? rule.attributes + (type === 'Replicant' ? 1 : 0) : null;
    const skillBudget = rule ? rule.skills : null;
    const attributeCheck = document.getElementById('attributeCheck');
    const skillCheck = document.getElementById('skillCheck');
    const specialtyCheck = document.getElementById('specialtyCheck');
    const status = document.getElementById('creationStatus');
    if (attributeCheck) attributeCheck.textContent = attributeUsed === null ? '—' : attributeUsed + ' / ' + attributeBudget;
    if (skillCheck) skillCheck.textContent = skillUsed === null ? '—' : skillUsed + ' / ' + skillBudget;
    const specialtyCount = Array.isArray(characterDraft.specialties) ? characterDraft.specialties.length : 0;
    if (specialtyCheck) specialtyCheck.textContent = rule ? specialtyCount + ' / ' + rule.specialties : '—';
    const physicalIncreases = ['strength','agility'].reduce((total,key) => total + ({B:1,A:2}[get(key)] || 0), 0);
    const replicantBonusValid = type !== 'Replicant' || physicalIncreases >= 1;
    const attributeValid = attributeUsed !== null && attributeUsed >= 0 && attributeUsed <= attributeBudget && attributeKeys.filter(key => get(key)==='D').length <= 1 && replicantBonusValid;
    const skillValid = skillUsed !== null && skillUsed >= 0 && skillUsed <= skillBudget;
    const allRatingsComplete = completeAttributes && completeSkills;
    const isActive = characterDraft.lifecycle === 'active';
    const allocationValid = !!rule && allRatingsComplete && attributeValid && skillValid && specialtyCount === rule.specialties;
    const warning = !isActive && !!rule && allRatingsComplete && (!attributeValid || !skillValid || !replicantBonusValid || specialtyCount > rule.specialties);
    const badge = document.getElementById('allocationBadge');
    if (badge) {
      badge.textContent = isActive ? 'ACTIVE' : allocationValid ? 'VALID' : warning ? 'CHECK REQUIRED' : 'IN PROGRESS';
      badge.classList.toggle('is-valid', isActive || allocationValid);
      badge.classList.toggle('is-warning', warning);
    }
    if (status) {
      status.hidden = isActive || !warning;
      status.textContent = isActive ? '' : !replicantBonusValid ? 'Replicant bonus: spend the additional increase on Strength or Agility.' : !attributeValid ? 'Attribute increases exceed the starting allowance or rating limits.' : !skillValid ? 'Skill increases exceed the starting allowance.' : specialtyCount > rule.specialties ? 'Too many starting specialties selected.' : '';
    }
    if (isActive) {
      if (attributeCheck) attributeCheck.textContent = 'LOCKED';
      if (skillCheck) skillCheck.textContent = 'LOCKED';
      if (specialtyCheck) specialtyCheck.textContent = 'ADVANCEMENT';
    }
    persistCharacterDraft();
  }
  const injuryTables={
    crushing:[
      ['Teeth knocked out',false,'—','Week','Disadvantage to Manipulation rolls.'],
      ['Broken nose',false,'—','Week','Disadvantage to Observation rolls.'],
      ['Broken fingers',false,'—','Week','Disadvantage to Firearms and Close Combat.'],
      ['Gouged eye',false,'—','Month','Disadvantage to Firearms and Observation.'],
      ['Cracked ribs',false,'—','Week','Disadvantage to Mobility rolls.'],
      ['Concussion',false,'—','Week','Disadvantage to Observation and Tech.'],
      ['Broken leg',false,'—','Month','You cannot stand upright; crawling is the only possible movement.'],
      ['Broken arm',false,'—','Month','One arm cannot be used.'],
      ['Internal bleeding',true,'Shift','Week','Disadvantage to Stamina and Mobility.'],
      ['Broken neck',true,'Shift','Permanent','You cannot move at all.'],
      ['Shattered pelvis',true,'Round','Month','You cannot stand upright; crawling is the only possible movement.'],
      ['Crushed skull',true,'—','—','Instant death.']
    ],
    piercing:[
      ['Ear shot off',false,'—','Week','Disadvantage to all Observation rolls.'],
      ['Hand impaled',false,'—','Week','Disadvantage to Firearms and Close Combat.'],
      ['Pierced eye',false,'—','Month','Disadvantage to Firearms and Observation.'],
      ['Shoulder hit',false,'—','Week','Disadvantage to Mobility and Firearms.'],
      ['Bleeding gut',true,'Shift','Week','Any Mobility roll re-opens the wound.'],
      ['Cracked skull',true,'Shift','Week','Disadvantage to Observation and Tech.'],
      ['Punctured lung',true,'Shift','Month','Disadvantage to Stamina and Mobility.'],
      ['Brains blown out',true,'—','Permanent','Instant death.'],
      ['Massive internal organ damage',true,'Round','Month','You cannot stand upright; crawling is the only possible movement.'],
      ['Shot in the heart',true,'—','Permanent','Instant death.'],
      ['Severed leg',true,'Shift','Permanent','You cannot stand upright; crawling is the only possible movement.'],
      ['Shattered head',true,'—','Permanent','Instant death.']
    ]
  };
  const stressTables={
    Human:[
      ['To Live in Fear','Paralyzed by fear or indecision; cannot force yourself to act.'],
      ['Too Bad She Won’t Live','Break down in despair; may move to safety but cannot perform skill rolls.'],
      ['No Choice, Pal','Surrender to the obstacle or adversary; otherwise see result 2.'],
      ['Tell Him I’m Eating','Lash out against a nearby friendly or neutral character.'],
      ['Twice as Quit','Leave the scene; cannot actively work on the case or make skill rolls.'],
      ['Shakes? Me Too','Disadvantage to all skill rolls; no rolls can be pushed.']
    ],
    Replicant:[
      ['Let Me Tell You About My Mother','Immediately attack the nearest person until you or the target is Broken; then result 2.'],
      ['Time to Die','Collapse and lose the will to live; cannot force yourself to act.'],
      ['More Human Than Human','Break down in despair; may move to safety but cannot perform skill rolls.'],
      ['We’re Physical','Perform a non-lethal act of self-harm, typically inflicting one damage.'],
      ['I’ve Seen Things','Must seek emotional connection; cannot make skill rolls or leave unless life is in danger.'],
      ['Twice as Bright','Gain an immediate bonus action with advantage; afterwards apply result 2.']
    ]
  };
  let stressRoll=characterDraft.stressRoll||null;
  function renderStressEffect(){
    const host=document.getElementById('stressEffectResult'),button=document.getElementById('rerollStressEffect');
    if(!host)return;
    host.replaceChildren();
    if(!stressRoll){const p=document.createElement('p');p.className='muted';p.textContent='When Resolve reaches zero, the appropriate Human or Replicant effect is rolled automatically.';host.append(p);if(button)button.hidden=true;return;}
    const label=document.createElement('span');label.className='data-label';label.textContent=stressRoll.type.toUpperCase()+' · D'+stressRoll.sides+' · ROLL '+stressRoll.roll;
    const title=document.createElement('strong');title.textContent=stressRoll.name;
    const desc=document.createElement('p');desc.textContent=stressRoll.description;
    host.append(label,title,desc);
    if(button)button.hidden=!(characterDraft.specialties||[]).includes('Controlled')||stressRoll.rerolled;
  }
  function rollCriticalStress(){
    const rating=characterDraft.empathy||'C',sides=({A:12,B:10,C:8,D:6}[rating]||8),roll=Math.floor(Math.random()*sides)+1,type=characterDraft.type==='Replicant'?'Replicant':'Human',index=Math.min(5,Math.max(0,roll-1)),entry=stressTables[type][index];
    stressRoll={type,sides,roll,name:entry[0],description:entry[1],rerolled:false};
    characterDraft.stressEffects=entry[0]+': '+entry[1];
    characterDraft.stressRoll=stressRoll;
    const field=document.querySelector('[data-character="stressEffects"]');if(field)field.value=characterDraft.stressEffects;
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));renderStressEffect();refreshConditionUI();
  }
  function rerollCriticalStress(){
    if(!stressRoll||stressRoll.rerolled||!(characterDraft.specialties||[]).includes('Controlled'))return;
    const old=stressRoll,roll=dieRoll(old.sides),entry=stressTables[old.type][Math.min(5,Math.max(0,roll-1))];
    stressRoll={...old,roll,name:entry[0],description:entry[1],rerolled:true};
    characterDraft.stressEffects=entry[0]+': '+entry[1]+' (Controlled reroll; original result discarded.)';
    characterDraft.stressRoll=stressRoll;
    const field=document.querySelector('[data-character="stressEffects"]');if(field)field.value=characterDraft.stressEffects;
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));renderStressEffect();
  }
  function checkStressBreak(previous,current){
    if(previous>0&&current<=0)rollCriticalStress();
  }
  const injuryKey='injuryRecords';
  if(!Array.isArray(characterDraft[injuryKey]))characterDraft[injuryKey]=[];
  function renderInjuries(){
    const host=document.getElementById('injuryRecords');if(!host)return;host.replaceChildren();
    if(!characterDraft[injuryKey].length){const p=document.createElement('p');p.className='muted';p.textContent='No critical injuries recorded.';host.append(p);return;}
    characterDraft[injuryKey].forEach((injury,index)=>{
      const card=document.createElement('article');card.className='injury-record';
      const head=document.createElement('div');head.className='injury-record-head';
      const title=document.createElement('strong');title.textContent=injury.name;
      const remove=document.createElement('button');remove.type='button';remove.className='outline-button';remove.textContent='REMOVE';remove.addEventListener('click',()=>{characterDraft[injuryKey].splice(index,1);saveInjuries();});
      head.append(title,remove);
      const meta=document.createElement('p');meta.textContent=injury.type.toUpperCase()+' · D'+injury.die+' ROLL '+injury.roll+' · '+(injury.lethal?'LETHAL':'NON-LETHAL')+' · HEALING '+injury.healing;
      const effect=document.createElement('p');effect.textContent=injury.effect;
      const status=document.createElement('label');status.textContent='Treatment status';
      const select=document.createElement('select');
      [['active','Active'],['stabilized','Stabilized'],['healed','Healed'],['permanent','Permanent effect'],['dead','Dead']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o)});
      select.value=injury.status||'active';select.addEventListener('change',()=>{injury.status=select.value;saveInjuries()});status.append(select);
      card.append(head,meta,effect,status);
      if(injury.lethal){const save=document.createElement('p');save.className='source-note';save.textContent='Lethal injury: death save due '+injury.deathSave+'. A successful MEDICAL AID roll extends the death-save interval; follow the Core Rulebook timing.';card.append(save);if(injury.deathSave!=='—'){const deathButton=document.createElement('button');deathButton.type='button';deathButton.className='outline-button';deathButton.textContent='ROLL DEATH SAVE';deathButton.addEventListener('click',()=>rollDeathSave(injury));card.append(deathButton);if(injury.deathSaveFailed&&Number(characterDraft.healthCurrent||0)>0&&Number(characterDraft.resolveCurrent||0)>0){const pushDeath=document.createElement('button');pushDeath.type='button';pushDeath.className='outline-button';pushDeath.textContent='PUSH DEATH SAVE';pushDeath.addEventListener('click',()=>rollDeathSave(injury,true));card.append(pushDeath);}if(injury.deathSaveResult){const result=document.createElement('p');result.textContent='Last death save: '+injury.deathSaveResult;card.append(result);}}}
      host.append(card);
    });
  }
  function saveInjuries(){localStorage.setItem(characterKey,JSON.stringify(characterDraft));renderInjuries();}
  function rollDeathSave(injury,push=false){
    const strength=dieByRating[characterDraft.strength||'C']||8,stamina=dieByRating[characterDraft.stamina||'D']||6,maxPushes=characterDraft.type==='Replicant'?2:1;
    if(!push){injury.deathSaveDice=[{sides:strength,value:dieRoll(strength)},{sides:stamina,value:dieRoll(stamina)}];injury.deathSavePushes=0;}
    else{
      if(Number(characterDraft.healthCurrent||0)<=0||Number(characterDraft.resolveCurrent||0)<=0||(injury.deathSavePushes||0)>=maxPushes)return;
      const ones=injury.deathSaveDice.filter(d=>d.value===1).length,costKey=characterDraft.type==='Replicant'?'resolveCurrent':'healthCurrent',beforeCost=Number(characterDraft[costKey]||0);
      characterDraft[costKey]=String(Math.max(0,beforeCost-ones));
      injury.deathSaveDice.forEach(d=>{if(d.value!==1&&(d.value<6||(d.sides>=10&&d.value<10)))d.value=dieRoll(d.sides)});
      injury.deathSavePushes=(injury.deathSavePushes||0)+1;
      if(costKey==='resolveCurrent')checkStressBreak(beforeCost,Number(characterDraft.resolveCurrent||0));
      localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshPlayerDashboard();
    }
    const success=injury.deathSaveDice.some(d=>d.value>=6),diceText=injury.deathSaveDice.map(d=>'D'+d.sides+' '+d.value).join(' / ');
    injury.deathSaveResult=diceText+' · '+(success?'SUCCESS — survives; make another save when the listed interval passes.':'FAILURE — '+(injury.deathSavePushes>=maxPushes?'no pushes remain; character dies.':'may push if not Broken.'));
    injury.deathSaveFailed=!success;
    if(!success&&injury.deathSavePushes>=maxPushes)injury.status='dead';
    saveInjuries();
    const h=document.getElementById('injuryResult');if(h)h.textContent=injury.deathSaveResult;
  }
  document.getElementById('rollInjury')?.addEventListener('click',()=>{
    const type=document.getElementById('injuryType').value,die=document.getElementById('injuryDie').value,sides=Number(die.slice(1)),roll=dieRoll(sides),entry=injuryTables[type][Math.min(11,roll-1)];
    const instantDeath=entry[1]&&entry[2]==='—'&&entry[3]==='—';const record={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),type,die,roll,name:entry[0],lethal:entry[1],deathSave:entry[2],healing:entry[3],effect:entry[4],status:instantDeath?'dead':'active'};
    characterDraft[injuryKey].push(record);saveInjuries();
    const result=document.getElementById('injuryResult');result.textContent='D'+sides+' · '+roll+' — '+record.name+(record.lethal?' · LETHAL':'');
  });
  document.getElementById('rerollStressEffect')?.addEventListener('click',rerollCriticalStress);
  renderStressEffect();renderInjuries();
  if(characterDraft.resolveMax!==undefined&&characterDraft.resolveCurrent!==undefined&&Number(characterDraft.resolveCurrent)<=0&&!stressRoll)rollCriticalStress();
  function refreshConditionUI() {
    const health=Number(characterDraft.healthCurrent||0), healthMax=Number(characterDraft.healthMax||0);
    const resolve=Number(characterDraft.resolveCurrent||0), resolveMax=Number(characterDraft.resolveMax||0);
    const brokenHealth=health<=0, brokenResolve=resolve<=0;
    const state=document.getElementById('conditionState');
    if(state){
      state.classList.toggle('is-broken',brokenHealth||brokenResolve);
      state.textContent=characterDraft.permanentStress?'RETIRED · PERMANENT LOSS OF RESOLVE':brokenHealth&&brokenResolve?'BROKEN · DAMAGE & STRESS':brokenHealth?'BROKEN BY DAMAGE':brokenResolve?'BROKEN BY STRESS':'WITHIN OPERATIONAL LIMITS';
    }
    const h=document.getElementById('healthReadout'),r=document.getElementById('resolveReadout');
    if(h)h.textContent=health+' / '+healthMax;
    if(r)r.textContent=resolve+' / '+resolveMax;
    [['health',health,healthMax],['resolve',resolve,resolveMax]].forEach(([key,current,maximum])=>{
      const fill=document.getElementById(key+'Fill'),track=document.getElementById(key+'Track'),card=document.querySelector('.status-card-'+key);
      const percent=maximum>0?Math.max(0,Math.min(100,current/maximum*100)):0;
      if(fill)fill.style.width=percent+'%';
      if(track){track.setAttribute('aria-valuemax',String(maximum));track.setAttribute('aria-valuenow',String(Math.max(0,Math.min(maximum,current))));track.setAttribute('aria-valuetext',current+' of '+maximum);}
      if(card){card.classList.toggle('is-depleted',maximum>0&&current<=0);card.classList.toggle('is-low',maximum>0&&current/maximum<=.25);}
    });
    const recovery=document.getElementById('recoverySummary');
    if(recovery)recovery.textContent=(characterDraft.type==='Replicant'?'Replicant recovery: +2 Health':'Human recovery: +1 Health')+' and +1 Resolve per Shift of Downtime. Critical injuries are not automatically cleared.';
  }
  function refreshPlayerDashboard() {
    const get = key => characterDraft[key] || '';
    const name = document.querySelector('[data-dashboard="name"]');
    const type = document.querySelector('[data-dashboard="type"]');
    const health = document.querySelector('[data-dashboard="health"]');
    const resolve = document.querySelector('[data-dashboard="resolve"]');
    if (name) name.textContent = get('name') || 'UNNAMED RUNNER';
    if (type) type.textContent = (get('type') || 'HUMAN / REPLICANT').toUpperCase() + (get('archetype') ? ' · ' + get('archetype').toUpperCase() : '');
    if (health) health.textContent = (get('healthCurrent') || '—') + ' / ' + (get('healthMax') || '—');
    if (resolve) resolve.textContent = (get('resolveCurrent') || '—') + ' / ' + (get('resolveMax') || '—');
    ['health','resolve'].forEach(key => {
      const current = Number(get(key + 'Current'));
      const maximum = Number(get(key + 'Max'));
      const bar = document.querySelector('[data-vital-bar="' + key + '"]');
      const state = document.querySelector('[data-vital-state="' + key + '"]');
      const label = document.querySelector('[data-vital-label="' + key + '"]');
      if (bar) bar.style.width = maximum > 0 ? Math.max(0,Math.min(100,current / maximum * 100)) + '%' : '0%';
      if (state) state.classList.toggle('is-depleted', maximum > 0 && current <= 0);
      if (label) label.textContent = maximum > 0 && current <= 0 ? 'DEPLETED' : maximum > 0 && current / maximum <= .25 ? 'LOW' : 'OPERATIONAL';
    });
    refreshConditionUI();
  }
  document.querySelectorAll('[data-condition-change]').forEach(button=>button.addEventListener('click',()=>{
    const key=button.dataset.conditionChange,delta=Number(button.dataset.delta),max=Number(characterDraft[key==='healthCurrent'?'healthMax':'resolveMax']||0);
    const current=Number(characterDraft[key]||0);
    const previous=current;
    if(key==='resolveCurrent'&&delta>0&&current<max){
      const empathyDie=dieByRating[characterDraft.empathy||'C']||8,check=dieRoll(empathyDie),note=document.getElementById('recoverySummary');
      if(check===1){characterDraft.permanentResolveLoss+=1;characterDraft.resolveMax=String(Math.max(0,max-1));characterDraft.resolveCurrent=String(Math.min(current,Number(characterDraft.resolveMax)));if(Number(characterDraft.resolveMax)===0&&stressRoll){characterDraft.permanentStress=true;characterDraft.stressEffects=(characterDraft.stressEffects||'')+' · PERMANENT';}const maxField=document.querySelector('[data-character="resolveMax"]');if(maxField)maxField.value=characterDraft.resolveMax;if(note)note.textContent='Resolve recovery roll: D'+empathyDie+' = 1. The point is permanently lost; maximum Resolve reduced by 1.';}
      else{characterDraft[key]=String(Math.min(max,current+1));if(note)note.textContent='Resolve recovery roll: D'+empathyDie+' = '+check+'. Recover 1 Resolve.';if(current<=0&&Number(characterDraft[key])>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}}
    }else characterDraft[key]=String(Math.max(0,Math.min(max,current+delta)));
    if(key==='resolveCurrent')checkStressBreak(previous,Number(characterDraft[key]));
    const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=characterDraft[key];
    if(key==='resolveCurrent'&&Number(characterDraft[key])>0){const stressField=document.querySelector('[data-character="stressEffects"]');if(stressField)stressField.value=characterDraft.stressEffects||'';}
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshPlayerDashboard();
  }));
  document.getElementById('applyDowntime')?.addEventListener('click',()=>{
    const healthMax=Number(characterDraft.healthMax||0),resolveMax=Number(characterDraft.resolveMax||0);
    const healthGain=characterDraft.type==='Replicant'?2:1;
    characterDraft.healthCurrent=String(Math.min(healthMax,Number(characterDraft.healthCurrent||0)+healthGain));
    const previousResolve=Number(characterDraft.resolveCurrent||0);
    let resolveRecovery='No Resolve recovered.';
    if(previousResolve<resolveMax){
      const empathyDie=dieByRating[characterDraft.empathy||'C']||8,resolveCheck=dieRoll(empathyDie);
      if(resolveCheck===1){
        characterDraft.permanentResolveLoss+=1;
        characterDraft.resolveMax=String(Math.max(0,resolveMax-1));
        characterDraft.resolveCurrent=String(Math.min(previousResolve,Number(characterDraft.resolveMax)));
        resolveRecovery='Resolve recovery roll: D'+empathyDie+' = 1. The point is permanently lost; maximum Resolve reduced by 1.'+(Number(characterDraft.resolveMax)===0?' Your final Resolve point is gone: this critical stress effect is permanent and the character is retired.':'');
        if(Number(characterDraft.resolveMax)===0&&stressRoll){characterDraft.permanentStress=true;characterDraft.stressEffects=(characterDraft.stressEffects||'')+' · PERMANENT';}
      }else{
        characterDraft.resolveCurrent=String(Math.min(resolveMax,previousResolve+1));
        resolveRecovery='Resolve recovery roll: D'+empathyDie+' = '+resolveCheck+'. Recover 1 Resolve.';
        if(previousResolve<=0&&Number(characterDraft.resolveCurrent)>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}
      }
    }
    const h=document.querySelector('[data-character="healthCurrent"]'),r=document.querySelector('[data-character="resolveCurrent"]'),rm=document.querySelector('[data-character="resolveMax"]');
    if(h)h.value=characterDraft.healthCurrent;if(r)r.value=characterDraft.resolveCurrent;if(rm)rm.value=characterDraft.resolveMax;
    const stressField=document.querySelector('[data-character="stressEffects"]');if(stressField)stressField.value=characterDraft.stressEffects||'';
    const recoveryNote=document.getElementById('recoverySummary');if(recoveryNote)recoveryNote.textContent=(characterDraft.type==='Replicant'?'Replicant: +2 Health. ':'Human: +1 Health. ')+resolveRecovery;
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshPlayerDashboard();
  });
  const currencyDialog=document.getElementById('currencyDialog');
  const currencyDialogValue=document.getElementById('currencyDialogValue');
  let editingCurrencyKey='';
  function refreshCurrencyValues(){
    document.querySelectorAll('[data-edit-currency]').forEach(button=>{const key=button.dataset.editCurrency;button.textContent=String(Number(characterDraft[key]||0));});
    refreshUpgradeBadge();
  }
  document.querySelectorAll('[data-edit-currency]').forEach(button=>button.addEventListener('click',()=>{
    editingCurrencyKey=button.dataset.editCurrency;
    document.getElementById('currencyDialogTitle').textContent='Edit '+({'promotion points':'Promotion Points','humanity points':'Humanity Points','chinyen points':'Chinyen Points'}[editingCurrencyKey]||'Currency');
    currencyDialogValue.value=String(Number(characterDraft[editingCurrencyKey]||0));
    if(typeof currencyDialog.showModal==='function')currencyDialog.showModal();
  }));
  document.getElementById('decreaseCurrency')?.addEventListener('click',()=>{
    const current=Number(currencyDialogValue.value);
    currencyDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)-1));
    currencyDialogValue.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.getElementById('increaseCurrency')?.addEventListener('click',()=>{
    const current=Number(currencyDialogValue.value);
    currencyDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)+1));
    currencyDialogValue.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.getElementById('saveCurrency')?.addEventListener('click',()=>{
    const value=Number(currencyDialogValue.value);
    if(!Number.isInteger(value)||value<0){currencyDialogValue.focus();return;}
    characterDraft[editingCurrencyKey]=String(value);
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    refreshCurrencyValues();
    currencyDialog.close();
  });
  refreshCurrencyValues();
  const maximumDialog=document.getElementById('maximumDialog');
  const maximumDialogValue=document.getElementById('maximumDialogValue');
  let editingMaximumKey='health';
  document.querySelectorAll('[data-edit-maximum]').forEach(button=>button.addEventListener('click',()=>{
    editingMaximumKey=button.dataset.editMaximum;
    const label=editingMaximumKey==='health'?'Health':'Resolve';
    document.getElementById('maximumDialogTitle').textContent='Maximum '+label;
    maximumDialogValue.value=characterDraft[editingMaximumKey+'Max']??'0';
    if(typeof maximumDialog.showModal==='function')maximumDialog.showModal();
  }));
  document.getElementById('decreaseMaximum')?.addEventListener('click',()=>{
    const current=Number(maximumDialogValue.value);
    maximumDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)-1));
  });
  document.getElementById('increaseMaximum')?.addEventListener('click',()=>{
    const current=Number(maximumDialogValue.value);
    maximumDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)+1));
  });
  document.getElementById('saveMaximum')?.addEventListener('click',()=>{
    const value=Number(maximumDialogValue.value);
    if(!Number.isInteger(value)||value<0){maximumDialogValue.focus();return;}
    const key=editingMaximumKey+'Max';
    characterDraft[key+'Override']=value;
    characterDraft[key]=String(value);
    characterDraft[editingMaximumKey+'Current']=String(Math.min(Number(characterDraft[editingMaximumKey+'Current']||0),value));
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    refreshConditionUI();
    refreshPlayerDashboard();
    maximumDialog.close();
  });
  document.querySelectorAll('[data-character]').forEach(field => field.addEventListener('input', () => { if(field.dataset.character==='resolveCurrent'){const previous=Number(field.dataset.previousValue??characterDraft.resolveCurrent??0),current=Number(field.value||0);checkStressBreak(previous,current);if(previous<=0&&current>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}} field.dataset.previousValue=field.value; refreshCharacterCalculations(); refreshPlayerDashboard(); }));
  document.querySelector('[data-character="type"]')?.addEventListener('change', () => { refreshExperienceOptions(); refreshArchetypes(); refreshCharacterCalculations(); });
  yearSelect?.addEventListener('change', () => { characterDraft.years = yearSelect.value; applyStartingBaselines(); refreshCharacterCalculations(); });
  refreshExperienceOptions();
  applyStartingBaselines();
  refreshCharacterCalculations();
  refreshLifecycleUI();
  refreshPlayerDashboard();

  // Rulebook-backed specialties, archetype gear suggestions and equipment lists.
  const specialtyOptions = ['Bodyguard','Cashflow','Controlled','Counselor','Fast Reflexes','Gearhead','Gutter Rat','Hardened','Hip Flask','Insider','Interrogator','Kickbacks','Killer','Married to the Job','Martial Arts','Merciful','Musician','Origami','People Person','Protected','Scientist','Smokes','Sniper','Sycophant','Tough'];
  const archetypeGear = { Analyst:"Surgeon's Field Kit", Cityspeaker:"Soviet Happy", Doxie:".357 Subcompact", Enforcer:"Ender Assault Rifle", Fixer:"Premium clothes", Inspector:"PK-D M1887 20 Gauge", Skimmer:"" };
  const weaponData = {
    'PK-D 5223 Blaster': {damage:'—',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'1',notes:'The platform uses interchangeable ammunition profiles; see the three .44 Caseless, Sonic Round and .222 Rifle Round entries.'},
    'PK-D FKM890 Blaster': {damage:'—',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'2',notes:'Rechargeable platform. Use the Sonic Round or Sonic Blast profiles for its ammunition.'},
    '.357 Subcompact': {damage:'1',crit:'D8',type:'Piercing',min:'Engaged',max:'Short',availability:'Standard',cost:'1',notes:'Four-shot capacity. Requires an OBSERVATION roll to spot.'},
    '.357 Magnum': {damage:'2',crit:'D10',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'1'},
    'PK-D M1887 20 Gauge': {damage:'3',crit:'D10',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'2',notes:'Lever-action shotgun; 5 + 1 round capacity.'},
    'Ender Scope Rifle': {damage:'2',crit:'D12',type:'Piercing',min:'Medium',max:'Extreme',availability:'Premium',cost:'2',notes:'Lever-action rifle; optional detachable silencer.'},
    'Ender Assault Rifle': {damage:'2',crit:'D10',type:'Piercing',min:'Medium',max:'Long',availability:'Premium',cost:'3',notes:'30-round magazine; capable of fully automatic fire.'},
    'PK-D 5223 Blaster · .44 Caseless': {damage:'2',crit:'D12',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'1',notes:'Standard five-shot cylinder ammunition.'},
    'PK-D 5223 Blaster · Sonic Round': {damage:'1',crit:'D6',type:'Crushing',min:'Short',max:'Medium',availability:'Standard',cost:'1',notes:'Non-lethal sonic ammunition.'},
    'PK-D 5223 Blaster · .222 Rifle Round': {damage:'2',crit:'D10',type:'Piercing',min:'Medium',max:'Long',availability:'Standard',cost:'1',notes:'Requires the PK-D long-range barrel.'},
    'PK-D FKM890 · Sonic Round': {damage:'1',crit:'D6',type:'Crushing',min:'Short',max:'Long',availability:'Standard',cost:'2',notes:'Rechargeable sonic ammunition.'},
    'PK-D FKM890 · Sonic Blast': {damage:'2',crit:'D10',type:'Crushing',min:'Short',max:'Medium',availability:'Standard',cost:'2',notes:'Fires both barrels with stopping force.'},
    'Unarmed': {damage:'1',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'—',cost:'—'},
    'Blunt Object': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Incidental',cost:'—',notes:'One use only.'},
    'Police Truncheon': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Standard',cost:'1'},
    'Folding Knife': {damage:'1',crit:'D8',type:'Piercing',min:'—',max:'—',availability:'Incidental',cost:'—',notes:'Requires an OBSERVATION roll to spot.'},
    'Survival Knife': {damage:'1',crit:'D10',type:'Piercing',min:'—',max:'—',availability:'Standard',cost:'1'},
    'Brass Knuckles': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Requires an OBSERVATION roll to spot.'},
    'Pepper Spray': {damage:'1',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Cannot inflict a critical injury.'}
  };
  const weaponOptions = Object.keys(weaponData);
  const armorData = {
    'Police Heavy Duty Street Gear': {rating:'B',effect:'Disadvantage to wearer’s MOBILITY, STEALTH, OBSERVATION, CONNECTIONS and MANIPULATION.',availability:'Premium',cost:'2'},
    'Police Undershirt Armor': {rating:'C',effect:'Disadvantage to wearer’s MOBILITY and STEALTH.',availability:'Standard',cost:'1'},
    'Police Multi-Tool Bracer': {rating:'D',effect:'Includes tools and folding knife. Disadvantage to wearer’s STEALTH.',availability:'Standard',cost:'1'},
  };
  const gearData = {
    'Badge': 'Individualized, scannable identification. Blade Runners must carry and present it when interacting with the public in service of the law.',
    'Knowledge Integration Assistant': 'Personal data manager linked to the LAPD Mainframe; includes bioscanner, Esper-enabled audio/video recorder and encrypted precinct communications.',
    'Detective Special Spinner': 'Police vehicle assigned as standard issue equipment.',
    'Voight-Kampff Machine': 'Portable device used to administer an Empathy Test by monitoring involuntary biological responses.',
    'Baseline Test Machine': 'Machine used for the Post-Traumatic Baseline Test required of Replicant Blade Runners.',
    'Police Heavy Duty Street Gear': 'Heavy protective street gear. Armor rating B.',
    'Police Undershirt Armor': 'Concealable protective layer. Armor rating C.',
    'Police Multi-Tool Bracer': 'Protective bracer with tools and folding knife. Armor rating D.',
    'Police Shield': 'Disadvantage to close combat and ranged attacks from the front. Disadvantage to wearer’s MOBILITY, STEALTH, CONNECTIONS and MANIPULATION.',
    'Police Shield': 'Protective shield; imposes the listed movement, stealth, social and attack disadvantages.',
    'Zip Ties': 'One action to apply. A FORCE roll is required to break free.',
    'Standard Handcuffs': 'One action to apply. A FORCE roll with disadvantage is required to break free.',
    'Grenade': 'Blast effect C. Can be thrown up to MEDIUM range; explosion causes piercing damage.',
    'Explosive': 'Blast effect A–C. Cannot be thrown; explosion causes piercing damage.',
    'Tear Gas Grenade': 'Can be thrown up to MEDIUM range. Everyone in the zone rolls STAMINA (no action) or loses their action. Lingers D6 Rounds.',
    'Flash-Bang Grenade': 'Can be thrown up to MEDIUM range. Everyone in the zone rolls OBSERVATION (no action) or loses their next turn.',
    'Sonic Grenade': 'Blast effect C. Can be thrown up to MEDIUM range; explosion causes crushing damage.',
    'Sonic Charge': 'Blast effect B. Cannot be thrown; explosion causes crushing damage.',
    'Glue Medical Adhesive': 'Gives advantage to a MEDICAL AID roll for first aid on a Broken individual.',
    'MedChecker Kiosk': 'Heals one point of Health and Resolve, even outside Downtime. One use per Shift.',
    'Surgeon’s Field Kit': 'Gives advantage to a MEDICAL AID roll to stabilize a lethal critical injury.',
    'Regular Medical Procedure': 'MEDICAL AID roll with attribute and skill level B, with advantage, to stabilize a lethal critical injury.',
    'Emergency Medical Procedure': 'MEDICAL AID roll with attribute and skill level A, with advantage, to stabilize a lethal critical injury.',
    'Instant Fix': 'Health pill, decontamination pill and painkiller. Immediately heals one point of Health; one use per Shift.',
    'Soviet Happy': 'Happy pills. Immediately heals one point of Resolve; one use per Shift.',
    'Ko-Kuma': 'Energy drink.',
    'Experience': 'Light narcotic.',
    'ZLLSH': 'Hard narcotic. No skill rolls can be made for a Shift after use.',
    'Premium clothes': 'Non-standard clothing selected as favored gear; no additional mechanical effect is specified in the equipment table.'
  };
  const additionalGearOptions = Object.keys(gearData);
  function populatePicker(id, values) {
    const select=document.getElementById(id); if(!select)return;
    const first=select.options[0];select.replaceChildren(first);
    values.filter(Boolean).forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option);});
  }
  if(typeof characterDraft.specialties==='string')characterDraft.specialties=characterDraft.specialties.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);
  if(!Array.isArray(characterDraft.specialties))characterDraft.specialties=[];
  if(typeof characterDraft.additionalGear==='string')characterDraft.additionalGear=characterDraft.additionalGear.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);
  if(!Array.isArray(characterDraft.additionalGear))characterDraft.additionalGear=[];
  if(typeof characterDraft.weaponsList==='string')characterDraft.weaponsList=characterDraft.weaponsList.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);
  if(!Array.isArray(characterDraft.weaponsList))characterDraft.weaponsList=[];
  if(!Array.isArray(characterDraft.equippedWeapons))characterDraft.equippedWeapons=[];
  characterDraft.armorEquipped=!!characterDraft.armorEquipped;
  if(!Array.isArray(characterDraft.standardGear))characterDraft.standardGear=['Badge','PK-D Blaster','Knowledge Integration Assistant','Detective Special Spinner'];
  populatePicker('specialtyPicker',specialtyOptions);populatePicker('gearPicker',additionalGearOptions);populatePicker('weaponPicker',weaponOptions);populatePicker('armorPicker',Object.keys(armorData));
  function refreshFavoredGear(){
    const archetype=characterDraft.archetype||'',suggestion=archetypeGear[archetype]||'',select=document.getElementById('favoredGearSelect');if(!select)return;
    populatePicker('favoredGearSelect',[...new Set([suggestion,'Surgeon’s Field Kit','Soviet Happy','.357 Subcompact','Ender Assault Rifle','Premium clothes','PK-D M1887 20 Gauge'].filter(Boolean))]);
    if(characterDraft.favoredGear&&!([...select.options].some(o=>o.value===characterDraft.favoredGear))){const option=document.createElement('option');option.value=characterDraft.favoredGear;option.textContent=characterDraft.favoredGear;select.append(option);}
    select.value=characterDraft.favoredGear||'';
  }
  function detailLine(label,value){const span=document.createElement('span');span.className='equipment-detail';span.textContent=label+' · '+value;return span;}
  function renderSelectionList(id,key,emptyText){
    const list=document.getElementById(id);if(!list)return;list.replaceChildren();const values=characterDraft[key]||[];
    if(!values.length){const p=document.createElement('p');p.className='muted';p.textContent=emptyText;list.append(p);return;}
    values.forEach((value,index)=>{
      const card=document.createElement('article');card.className='equipment-entry';
      const head=document.createElement('div');head.className='selection-row';
      const label=document.createElement('strong');label.textContent=value;
      const actions=document.createElement('div');actions.className='equipment-entry-actions';
      if(key==='weaponsList'){
        const equip=document.createElement('button');equip.type='button';equip.className='outline-button equip-toggle';equip.textContent=characterDraft.equippedWeapons.includes(value)?'UNEQUIP':'EQUIP';
        equip.addEventListener('click',()=>{const owned=characterDraft.equippedWeapons||[];characterDraft.equippedWeapons=owned.includes(value)?owned.filter(item=>item!==value):[...owned,value];persistCharacterDraft();renderSelectionList(id,key,emptyText);refreshInventorySummary();});
        actions.append(equip);
      }
      const remove=document.createElement('button');remove.type='button';remove.className='outline-button';remove.textContent='REMOVE';
      remove.addEventListener('click',()=>{characterDraft[key].splice(index,1);characterDraft.equippedWeapons=(characterDraft.equippedWeapons||[]).filter(item=>item!==value);persistCharacterDraft();renderSelectionList(id,key,emptyText);refreshCharacterCalculations();refreshInventorySummary();});
      actions.append(remove);head.append(label,actions);card.append(head);
      const details=document.createElement('div');details.className='equipment-details';
      if(key==='weaponsList'&&weaponData[value]){
        const d=weaponData[value];
        [['DAMAGE',d.damage],['CRIT DIE',d.crit],['TYPE',d.type],['MIN RANGE',d.min],['MAX RANGE',d.max],['AVAILABILITY',d.availability],['COST',d.cost]].forEach(([k,v])=>details.append(detailLine(k,v)));
        if(d.notes)details.append(detailLine('NOTES',d.notes));
      } else if(key==='additionalGear'&&gearData[value]) details.textContent=gearData[value];
      card.append(details);list.append(card);
    });
  }
  function refreshInventorySummary(){
    const host=document.getElementById('inventoryGrid'),count=document.getElementById('inventoryItemCount');
    if(!host)return;
    host.replaceChildren();
    const groups=[
      ['FAVORED',characterDraft.favoredGear?[characterDraft.favoredGear]:[]],
      ['STANDARD ISSUE',(characterDraft.standardGear||[]).filter(name=>!['PK-D Blaster','.357 Subcompact'].includes(name))],
      ['ARMOR',characterDraft.armor?[characterDraft.armor]:[]],
      ['WEAPONS',[...(characterDraft.standardGear||[]).filter(name=>['PK-D Blaster','.357 Subcompact'].includes(name)),...(characterDraft.weaponsList||[])]],
      ['GEAR',(characterDraft.additionalGear||[])]
    ];
    const items=groups.flatMap(([category,names])=>names.map(name=>({category,name})));
    const total=items.length;
    if(count)count.textContent=total+' '+(total===1?'ITEM':'ITEMS');
    items.forEach(({category,name})=>{
      const card=document.createElement('article');card.className='inventory-item';
      card.dataset.category=category;card.dataset.itemName=name;
      const equipped=category==='WEAPONS'?characterDraft.equippedWeapons.includes(name):category==='ARMOR'&&characterDraft.armorEquipped;
      card.classList.toggle('is-equipped',!!equipped);
      const info=document.createElement('div');info.className='inventory-item-info';
      const type=document.createElement('small');type.textContent=category;
      const title=document.createElement('strong');title.textContent=name;
      info.append(type,title);card.append(info);host.append(card);
    });
    if(!total){const empty=document.createElement('p');empty.className='inventory-empty';empty.textContent='No equipment selected yet. Add items using the sections below.';host.append(empty);}
  }
  function refreshArmorDetails(){
    const name=characterDraft.armor||'',data=armorData[name],rating=document.querySelector('[data-character="armorRating"]'),details=document.getElementById('armorDetails');
    if(rating)rating.value=data?.rating||'';
    if(details){details.textContent='';if(data){const p=document.createElement('p');p.textContent=data.effect;details.append(p);const meta=document.createElement('p');meta.className='equipment-detail';meta.textContent='AVAILABILITY · '+data.availability+'  /  COST · '+data.cost;details.append(meta);}}
  }
  function addSelected(id,key,listId,emptyText){
    const select=document.getElementById(id),value=select?.value;if(!value)return;
    if(key==='specialties'){
      const count=characterDraft.specialties.filter(item=>item===value).length;
      if(count>0&&!['Hardened','Tough'].includes(value))return;
      if(count>=3)return;
    } else if(characterDraft[key].includes(value))return;
    characterDraft[key].push(value);
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));select.value='';renderSelectionList(listId,key,emptyText);refreshCharacterCalculations();refreshInventorySummary();
  }
  document.getElementById('addSpecialty')?.addEventListener('click',()=>{
    if(characterDraft.lifecycle==='active'){
      const select=document.getElementById('specialtyPicker'),value=select?.value,points=Number(characterDraft['promotion points']||0);
      if(!value)return;
      if(points<5){if(specialtyMessage)specialtyMessage.textContent='A new specialty costs 5 Promotion Points and one Shift at the LAPD Training Grounds.';return;}
      const count=(characterDraft.specialties||[]).filter(item=>item===value).length;
      if(count>0&&!['Hardened','Tough'].includes(value)){if(specialtyMessage)specialtyMessage.textContent='This specialty can only be selected once.';return;}if(count>=3){if(specialtyMessage)specialtyMessage.textContent='This specialty has reached its maximum of three selections.';return;}
      characterDraft.specialties.push(value);characterDraft['promotion points']=String(points-5);
      characterDraft.advancementHistory=Array.isArray(characterDraft.advancementHistory)?characterDraft.advancementHistory:[];
      characterDraft.advancementHistory.push({type:'specialty',specialty:value,cost:5,shift:'LAPD Training Grounds',date:new Date().toISOString()});
      localStorage.setItem(characterKey,JSON.stringify(characterDraft));select.value='';
      renderSelectionList('specialtyList','specialties','No specialties selected.');refreshCharacterCalculations();
      refreshCurrencyValues();
      if(specialtyMessage)specialtyMessage.textContent=value+' learned. 5 Promotion Points spent; record one Shift at the LAPD Training Grounds.';
      return;
    }
    if(specialtyMessage)specialtyMessage.textContent='';
    addSelected('specialtyPicker','specialties','specialtyList','No specialties selected.');
  });
  document.getElementById('addGear')?.addEventListener('click',()=>addSelected('gearPicker','additionalGear','gearList','No additional gear recorded.'));
  document.getElementById('addWeapon')?.addEventListener('click',()=>addSelected('weaponPicker','weaponsList','weaponList','No additional weapons recorded.'));
  document.querySelectorAll('[data-standard-gear]').forEach(field=>{field.checked=characterDraft.standardGear.includes(field.dataset.standardGear);field.addEventListener('change',()=>{const value=field.dataset.standardGear;if(field.checked&&!characterDraft.standardGear.includes(value))characterDraft.standardGear.push(value);if(!field.checked)characterDraft.standardGear=characterDraft.standardGear.filter(item=>item!==value);persistCharacterDraft();refreshInventorySummary();});});
  const standardSidearmPicker=document.getElementById('standardSidearmPicker');
  if(standardSidearmPicker){
    const existingSidearm=characterDraft.standardGear.find(item=>['PK-D Blaster','.357 Subcompact'].includes(item))||'';
    standardSidearmPicker.value=existingSidearm;
    standardSidearmPicker.addEventListener('change',()=>{
      const previous=characterDraft.standardGear.find(item=>['PK-D Blaster','.357 Subcompact'].includes(item))||'';
      characterDraft.standardGear=characterDraft.standardGear.filter(item=>!['PK-D Blaster','.357 Subcompact'].includes(item));
      if(standardSidearmPicker.value)characterDraft.standardGear.push(standardSidearmPicker.value);
      if(previous&&previous!==standardSidearmPicker.value)characterDraft.equippedWeapons=(characterDraft.equippedWeapons||[]).filter(item=>item!==previous);
      persistCharacterDraft();refreshStandardGearDetails();refreshInventorySummary();
    });
  }
  function refreshStandardGearDetails(){
    const host=document.getElementById('standardGearDetails');if(!host)return;host.replaceChildren();
    const sidearm=document.getElementById('standardSidearmPicker')?.value||characterDraft.standardGear.find(item=>['PK-D Blaster','.357 Subcompact'].includes(item))||'';
    if(sidearm){
      const title=document.createElement('strong');title.textContent=sidearm;host.append(title);
      const equip=document.createElement('button');equip.type='button';equip.className='outline-button equip-toggle';equip.textContent=characterDraft.equippedWeapons.includes(sidearm)?'UNEQUIP':'EQUIP';
      equip.addEventListener('click',()=>{characterDraft.equippedWeapons=characterDraft.equippedWeapons.includes(sidearm)?characterDraft.equippedWeapons.filter(item=>item!==sidearm):[...characterDraft.equippedWeapons,sidearm];persistCharacterDraft();refreshStandardGearDetails();refreshInventorySummary();});
      host.append(equip);
      if(sidearm==='.357 Subcompact'){
        const d=weaponData[sidearm];host.append(detailLine('DAMAGE',d.damage),detailLine('CRIT DIE',d.crit),detailLine('TYPE',d.type),detailLine('RANGE',d.min+'–'+d.max),detailLine('AVAILABILITY',d.availability),detailLine('COST',d.cost));
        if(d.notes)host.append(detailLine('NOTES',d.notes));
      } else {
        host.append(detailLine('PLATFORM','Standard issue blaster; weapon profile depends on ammunition.'));
        ['PK-D 5223 Blaster · .44 Caseless','PK-D 5223 Blaster · Sonic Round','PK-D 5223 Blaster · .222 Rifle Round'].forEach(name=>{
          const d=weaponData[name];const line=document.createElement('p');line.textContent=name+' — Damage '+d.damage+' · Crit '+d.crit+' · '+d.type+' · '+d.min+'–'+d.max+' range';host.append(line);
        });
      }
    }
  }
  document.querySelectorAll('[data-standard-gear]').forEach(field=>field.addEventListener('change',refreshStandardGearDetails));

  document.querySelector('[data-character="archetype"]')?.addEventListener('change',()=>{characterDraft.archetype=document.querySelector('[data-character="archetype"]').value;refreshFavoredGear();});
  document.querySelector('[data-character="type"]')?.addEventListener('change',refreshFavoredGear);
  document.querySelector('[data-character="favoredGear"]')?.addEventListener('change',()=>{characterDraft.favoredGear=document.querySelector('[data-character="favoredGear"]').value;localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshInventorySummary();});
  function refreshArmorEquipControl(){
    const host=document.getElementById('armorDetails');if(!host)return;
    host.querySelectorAll('.armor-equip-toggle').forEach(button=>button.remove());
    if(!characterDraft.armor)return;
    const button=document.createElement('button');button.type='button';button.className='outline-button equip-toggle armor-equip-toggle';button.textContent=characterDraft.armorEquipped?'UNEQUIP ARMOUR':'EQUIP ARMOUR';
    button.addEventListener('click',()=>{characterDraft.armorEquipped=!characterDraft.armorEquipped;persistCharacterDraft();refreshArmorEquipControl();refreshInventorySummary();});
    host.append(button);
  }
  document.querySelector('[data-character="armor"]')?.addEventListener('change',()=>{characterDraft.armor=document.querySelector('[data-character="armor"]').value;characterDraft.armorEquipped=false;refreshArmorDetails();refreshArmorEquipControl();refreshInventorySummary();});
  renderSelectionList('specialtyList','specialties','No specialties selected.');renderSelectionList('gearList','additionalGear','No additional gear recorded.');renderSelectionList('weaponList','weaponsList','No additional weapons recorded.');refreshFavoredGear();refreshArmorDetails();refreshArmorEquipControl();refreshStandardGearDetails();refreshCharacterCalculations();refreshInventorySummary();

  // Player skill roller, following Core Rulebook Base Dice and pushing rules.
  const dieByRating={A:12,B:10,C:8,D:6};
  const skillAttribute={'close combat':'strength','force':'strength','stamina':'strength','firearms':'agility','mobility':'agility','stealth':'agility','medical aid':'intelligence','observation':'intelligence','tech':'intelligence','connections':'empathy','manipulation':'empathy','insight':'empathy'};
  const rollKey='br-player-roll-history';
  let rollHistory=[];try{rollHistory=JSON.parse(localStorage.getItem(rollKey)||'[]')}catch(_){rollHistory=[]}
  let activeRoll=null;
  const rollSkill=document.getElementById('rollSkill'),rollModifier=document.getElementById('rollModifier'),rollPreview=document.getElementById('rollPoolPreview'),rollResult=document.getElementById('rollResult'),pushButton=document.getElementById('pushDice');
  const rollName=s=>s.replace(/\b\w/g,c=>c.toUpperCase());
  function poolRatings(){
    const skill=rollSkill?.value||'close combat',skillRating=characterDraft[skill]||'D';
    const attribute=skillAttribute[skill],attributeRating=skill==='driving'?(document.getElementById('vehicleDie')?.value||'C'):(characterDraft[attribute]||'C');
    return {skill,skillRating,attribute,attributeRating,skillDie:dieByRating[skillRating]||6,attributeDie:dieByRating[attributeRating]||8};
  }
  const rollWeaponControls=document.getElementById('rollWeaponControls');
  const rollWeaponSelect=document.getElementById('rollWeapon');
  const rollWeaponRange=document.getElementById('rollWeaponRange');
  const rollWeaponStats=document.getElementById('rollWeaponStats');
  const rangeOrder=['Engaged','Short','Medium','Long','Extreme'];
  function equippedWeaponChoices(skill){
    const names=[...(characterDraft.standardGear||[]).filter(name=>['PK-D Blaster','.357 Subcompact'].includes(name)),...(characterDraft.weaponsList||[])].filter(name=>(characterDraft.equippedWeapons||[]).includes(name)&&weaponData[name]&&weaponData[name].damage!=='—');
    return names.filter(name=>skill==='firearms'?weaponData[name].max!=='—':weaponData[name].max==='—');
  }
  function refreshRollWeapon(){
    if(!rollWeaponControls||!rollWeaponSelect)return;
    const skill=rollSkill?.value||'close combat';
    const choices=['firearms','close combat'].includes(skill)?equippedWeaponChoices(skill):[];
    rollWeaponControls.hidden=!choices.length;
    rollWeaponSelect.replaceChildren();
    choices.forEach(name=>rollWeaponSelect.append(new Option(name,name)));
    if(choices.includes(characterDraft.lastRollWeapon))rollWeaponSelect.value=characterDraft.lastRollWeapon;
    else if(choices.length)rollWeaponSelect.value=choices[0];
    refreshRollWeaponStats();
  }
  function refreshRollWeaponStats(){
    if(!rollWeaponStats||!rollWeaponSelect)return;
    const name=rollWeaponSelect.value,d=weaponData[name];
    rollWeaponStats.replaceChildren();
    if(!d)return;
    [['DAMAGE',d.damage],['CRIT DIE',d.crit],['TYPE',d.type],['RANGE',d.min+'–'+d.max]].forEach(([label,value])=>{
      const item=document.createElement('span');item.textContent=label+' · '+value;rollWeaponStats.append(item);
    });
  }
  function refreshRollPreview(){
    if(!rollPreview)return;
    const p=poolRatings(),vehicle= p.skill==='driving';
    const wrap=document.getElementById('vehicleDieWrap');if(wrap)wrap.hidden=!vehicle;
    rollPreview.textContent=(vehicle?'VEHICLE MANEUVERABILITY':'ATTRIBUTE '+p.attribute.toUpperCase())+' D'+p.attributeDie+'  +  '+rollName(p.skill)+' D'+p.skillDie;
    refreshRollWeapon();
  }
  function dieRoll(sides){return Math.floor(Math.random()*sides)+1}
  function successes(dice){return dice.reduce((n,d)=>n+(d.value>=10?2:d.value>=6?1:0),0)}
  function renderRollResult(){
    if(!activeRoll||!rollResult)return;
    rollResult.replaceChildren();
    const label=document.createElement('span');label.className='data-label';label.textContent='ROLL '+(activeRoll.pushes?'AFTER PUSH':'RESULT');
    const title=document.createElement('strong');title.className='roll-total';title.textContent=successes(activeRoll.dice)+' SUCCESS'+(successes(activeRoll.dice)===1?'':'ES');
    const dice=document.createElement('div');dice.className='roll-dice';
    activeRoll.dice.forEach(d=>{const chip=document.createElement('span');chip.className='roll-die'+(d.value===1?' is-one':d.value>=6?' is-success':'');chip.textContent='D'+d.sides+' · '+d.value;dice.append(chip)});
    const summary=document.createElement('p');summary.textContent=successes(activeRoll.dice)>=1?(successes(activeRoll.dice)>=2?'Critical success — two or more successes.':'Success.'):'Failure — no successes.';
    const cost=document.createElement('p');cost.className='roll-cost';cost.textContent=activeRoll.pushes?(activeRoll.costType==='manual'?'Driving push: resolve vehicle consequences with the Game Runner.':'Push cost applied: '+activeRoll.cost+' '+activeRoll.costType+'.'):'';
    rollResult.append(label,title,dice,summary,cost);
    if(activeRoll.weapon){const weapon=document.createElement('p');weapon.className='roll-weapon-outcome';weapon.textContent=activeRoll.weapon.name+' · DAMAGE '+activeRoll.weapon.damage+' · CRIT '+activeRoll.weapon.crit+' · '+activeRoll.weapon.type+' · '+activeRoll.weapon.range+' RANGE'+(activeRoll.weapon.outOfRange?' · DISADVANTAGE: BEYOND MAX RANGE':'');rollResult.append(weapon);}
    pushButton.disabled=!activeRoll.canPush||activeRoll.pushes>=activeRoll.maxPushes||!activeRoll.dice.some(d=>d.value!==1&&(d.value<6||((d.sides>=10)&&d.value<10)));
    pushButton.textContent=activeRoll.pushes>=activeRoll.maxPushes?'PUSH LIMIT REACHED':'PUSH ROLL';
  }
  function renderRollHistory(){
    const host=document.getElementById('rollHistory');if(!host)return;host.replaceChildren();
    if(!rollHistory.length){const p=document.createElement('p');p.className='muted';p.textContent='No rolls recorded.';host.append(p);return;}
    rollHistory.slice(0,10).forEach(item=>{const row=document.createElement('div');row.className='roll-history-row';const left=document.createElement('span');left.textContent=item.skill+' · '+item.dice;const right=document.createElement('strong');right.textContent=item.successes+' SUCCESS'+(item.successes===1?'':'ES');row.append(left,right);host.append(row)});
  }
  function saveRollHistory(){
    if(!activeRoll)return;
    rollHistory.unshift({skill:rollName(activeRoll.skill),dice:activeRoll.dice.map(d=>'D'+d.sides+':'+d.value).join(' / '),successes:successes(activeRoll.dice),at:Date.now()});
    rollHistory=rollHistory.slice(0,10);localStorage.setItem(rollKey,JSON.stringify(rollHistory));renderRollHistory();
  }
  function rollCondition(){
    const activeInjuries=(characterDraft.injuryRecords||[]).filter(item=>item.status!=='healed'&&item.status!=='dead');
    const skill=(rollSkill?.value||'close combat').toLowerCase();
    const skillNames={'close combat':'close combat','medical aid':'medical aid','firearms':'firearms','observation':'observation','mobility':'mobility','stamina':'stamina','tech':'tech','manipulation':'manipulation'};
    const injuryPenalty=activeInjuries.some(injury=>{
      const effect=(injury.effect||'').toLowerCase();
      return effect.includes('disadvantage to all '+skill+' rolls')||effect.includes('disadvantage to '+skillNames[skill])||(effect.includes('disadvantage to ')&&effect.includes(skillNames[skill]));
    });
    const stressName=(stressRoll?.name||'').toLowerCase();
    const blocked=['to live in fear','too bad she won’t live','no choice, pal','twice as quit','time to die','more human than human','i’ve seen things'];
    const stressBlocked=blocked.includes(stressName);
    const shakes=stressName==='shakes? me too';
    return {injuryPenalty,stressBlocked,shakes};
  }
  function rollInitial(){
    const p=poolRatings(),conditions=rollCondition();
    let advantages=(rollModifier.value==='advantage'?1:0)+(specialtySelect?.value?1:0);
    let disadvantages=(rollModifier.value==='disadvantage'?1:0)+(conditions.injuryPenalty||conditions.shakes?1:0);
    const selectedWeapon=rollWeaponControls&&!rollWeaponControls.hidden?weaponData[rollWeaponSelect?.value]:null;
    const selectedWeaponName=rollWeaponSelect?.value||'';
    const selectedRange=rollWeaponRange?.value||'Engaged';
    const maxRangeIndex=selectedWeapon?rangeOrder.indexOf(selectedWeapon.max):-1;
    const outOfRange=!!selectedWeapon&&maxRangeIndex>=0&&rangeOrder.indexOf(selectedRange)>maxRangeIndex;
    if(outOfRange)disadvantages++;
    const modifier=advantages>disadvantages?'advantage':disadvantages>advantages?'disadvantage':'normal';
    let dice=[{sides:p.attributeDie,kind:'attribute'},{sides:p.skillDie,kind:'skill'}];
    if(modifier==='advantage')dice.push({sides:Math.min(p.attributeDie,p.skillDie),kind:'advantage'});
    if(modifier==='disadvantage')dice.splice(p.attributeDie<=p.skillDie?0:1,1);
    dice=dice.map(d=>({...d,value:dieRoll(d.sides)}));
    const type=p.skill==='driving'?'manual':characterDraft.type==='Replicant'?'stress':(p.attribute==='strength'||p.attribute==='agility'?'damage':'stress');
    activeRoll={skill:p.skill,dice,pushes:0,maxPushes:conditions.shakes?0:(characterDraft.type==='Replicant'?2:1),costType:type,cost:0,attribute:p.attribute,canPush:!conditions.shakes,weapon:selectedWeapon?{name:selectedWeaponName,...selectedWeapon,range:selectedRange,outOfRange}:null};
    renderRollResult();saveRollHistory();
  }
  function pushActiveRoll(){
    if(!activeRoll||activeRoll.pushes>=activeRoll.maxPushes)return;
    const ones=activeRoll.dice.filter(d=>d.value===1).length;
    const cost=ones;
    if(cost&&activeRoll.costType!=='manual'){
      const key=activeRoll.costType==='damage'?'healthCurrent':'resolveCurrent',maxKey=activeRoll.costType==='damage'?'healthMax':'resolveMax';
      const max=Number(characterDraft[maxKey]||0),current=Number(characterDraft[key]||0);
      characterDraft[key]=String(Math.max(0,current-cost));
      if(key==='resolveCurrent')checkStressBreak(current,Number(characterDraft[key]));
      const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=characterDraft[key];
      localStorage.setItem(characterKey,JSON.stringify(characterDraft));
      refreshPlayerDashboard();
    }
    activeRoll.dice.forEach(d=>{
      if(d.value===1)return;
      if(d.value>=6&&!(d.sides>=10&&d.value<10))return;
      d.value=dieRoll(d.sides);
    });
    activeRoll.pushes++;activeRoll.cost+=cost;
    renderRollResult();saveRollHistory();
  }
  const specialtyAdvantages={
    'Martial Arts':{skills:['close combat'],description:'Unarmed close combat'},
    'Musician':{skills:['manipulation'],description:'Singing or playing an instrument'},
    'Scientist':{skills:['tech','medical aid'],description:'Natural-science assessment'},
    'Sniper':{skills:['firearms'],description:'Single shot at Long range or more from a hidden position'},
    'Interrogator':{skills:['manipulation'],description:'Extracting information from a prisoner or court witness'},
    'Insider':{skills:['connections'],description:'Acquiring LAPD gear or resources'},
    'Kickbacks':{skills:['connections'],description:'Buying or selling on the black market'}
  };
  const specialtySelect=document.getElementById('rollSpecialty');
  function refreshSpecialtyOptions(){
    if(!specialtySelect)return;
    const skill=rollSkill?.value||'close combat',current=specialtySelect.value;
    const applicable=(characterDraft.specialties||[]).filter(name=>specialtyAdvantages[name]?.skills.includes(skill));
    specialtySelect.replaceChildren();
    const specialtyField=document.getElementById('rollSpecialtyField');
    if(specialtyField)specialtyField.hidden=applicable.length===0;
    if(applicable.length){
      specialtySelect.append(new Option('None',''));
      applicable.forEach(name=>specialtySelect.append(new Option(name+' · '+specialtyAdvantages[name].description,name)));
    }
    if([...specialtySelect.options].some(o=>o.value===current))specialtySelect.value=current;
  }
  rollSkill?.addEventListener('change',()=>{refreshRollPreview();refreshSpecialtyOptions();});
  rollWeaponSelect?.addEventListener('change',()=>{characterDraft.lastRollWeapon=rollWeaponSelect.value;persistCharacterDraft();refreshRollWeaponStats();});
  rollWeaponRange?.addEventListener('change',refreshRollWeaponStats);
  rollModifier?.addEventListener('change',refreshRollPreview);
  document.getElementById('vehicleDie')?.addEventListener('change',refreshRollPreview);
  document.getElementById('rollDice')?.addEventListener('click',()=>{
    if(Number(characterDraft.healthCurrent||0)<=0||Number(characterDraft.resolveCurrent||0)<=0){
      rollResult.replaceChildren();const p=document.createElement('p');p.textContent='You are Broken and cannot make skill rolls until you recover.';rollResult.append(p);return;
    }
    if(characterDraft.permanentStress){rollResult.replaceChildren();const p=document.createElement('p');p.textContent='This character has permanently lost their final Resolve point and is retired from service.';rollResult.append(p);return;}
    if(rollCondition().stressBlocked){rollResult.replaceChildren();const p=document.createElement('p');p.textContent='Your current critical stress effect prevents skill rolls. Recover Resolve to clear the effect.';rollResult.append(p);return;}
    rollInitial();
  });
  pushButton?.addEventListener('click',pushActiveRoll);
  document.getElementById('clearRollHistory')?.addEventListener('click',()=>{rollHistory=[];localStorage.removeItem(rollKey);renderRollHistory()});
  refreshRollPreview();refreshSpecialtyOptions();renderRollHistory();
  // Player journal: one canonical record for case notes, people, places and personal events.
  const storyKey = 'br-player-story-journal';
  let storyEntries = [];
  try { storyEntries = JSON.parse(localStorage.getItem(storyKey) || '[]'); } catch (_) { storyEntries = []; }
  const storyType = document.getElementById('storyType');
  const storyTitle = document.getElementById('storyTitle');
  const storyBody = document.getElementById('storyBody');
  const storyList = document.getElementById('storyEntries');
  function refreshHomeJournal() {
    const latestButton = document.getElementById('homeLatestEntry');
    const empty = document.getElementById('homeJournalEmpty');
    const meta = document.getElementById('homeLatestMeta');
    const title = document.getElementById('homeLatestTitle');
    const body = document.getElementById('homeLatestBody');
    const latest = storyEntries.length ? [...storyEntries].sort((x,y) => new Date(y.createdAt) - new Date(x.createdAt))[0] : null;
    if (latestButton) latestButton.hidden = !latest;
    if (empty) empty.hidden = !!latest;
    if (latest) {
      if (meta) meta.textContent = (latest.type || 'ENTRY').toUpperCase() + ' · ' + new Date(latest.createdAt).toLocaleDateString();
      if (title) title.textContent = latest.title || 'Untitled entry';
      if (body) body.textContent = latest.body || '';
    }
  }
  function renderStoryEntries() {
    if (!storyList) return;
    storyList.replaceChildren();
    const count = document.getElementById('storyCount');
    if (count) count.textContent = storyEntries.length + (storyEntries.length === 1 ? ' ENTRY' : ' ENTRIES');
    refreshHomeJournal();
    if (!storyEntries.length) {
      const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'Your journal is empty. Record your first discovery above.'; storyList.append(empty); return;
    }
    [...storyEntries].reverse().forEach(entry => {
      const article = document.createElement('article'); article.className = 'story-entry';
      const meta = document.createElement('div'); meta.className = 'story-entry-meta'; meta.textContent = entry.type + ' · ' + new Date(entry.createdAt).toLocaleString();
      const title = document.createElement('strong'); title.textContent = entry.title;
      const body = document.createElement('p'); body.textContent = entry.body;
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'outline-button'; remove.textContent = 'DELETE ENTRY';
      remove.addEventListener('click', () => { storyEntries = storyEntries.filter(item => item.id !== entry.id); localStorage.setItem(storyKey, JSON.stringify(storyEntries)); renderStoryEntries(); });
      article.append(meta,title,body,remove); storyList.append(article);
    });
  }
  document.getElementById('saveStoryEntry')?.addEventListener('click', () => {
    const title = storyTitle?.value.trim(), body = storyBody?.value.trim();
    if (!title || !body) { ( !title ? storyTitle : storyBody )?.focus(); return; }
    storyEntries.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), type: storyType.value, title, body, createdAt: new Date().toISOString()});
    localStorage.setItem(storyKey, JSON.stringify(storyEntries));
    storyTitle.value = ''; storyBody.value = ''; renderStoryEntries();
  });
  renderStoryEntries();

  // Keep secondary character-sheet sections accessible without forcing long scrolls.
  function makeDisclosure(panel, defaultOpen = false) {
    if (!panel || panel.parentElement?.classList.contains('mobile-disclosure')) return;
    const label = panel.querySelector(':scope > .data-label');
    if (!label) return;
    const details = document.createElement('details');
    details.className = 'mobile-disclosure';
    details.open = defaultOpen;
    const summary = document.createElement('summary');
    summary.textContent = label.textContent.trim();
    summary.setAttribute('aria-label', label.textContent.trim() + ' section');
    const content = document.createElement('div');
    content.className = 'mobile-disclosure-content';
    panel.classList.add('mobile-disclosure-panel');
    panel.parentNode.insertBefore(details, panel);
    details.append(summary, content);
    content.append(panel);
    label.remove();
  }
  const profilePanels = document.querySelectorAll('#view-player-profile .compact-panel.player-form');
  makeDisclosure(profilePanels[1], false);
  const gearView = document.getElementById('view-player-gear');
  if (gearView) {
    [...gearView.querySelectorAll('.compact-panel.player-form')].forEach(panel => makeDisclosure(panel, false));
  }
  // Status tools stay permanently visible for quick access; only their order is managed in the markup.

  setMode(mode);


  // BUILD 0.5.65 — player-facing, searchable Core Rulebook reference.
  const playerReferenceEntries = [
    {category:'Archetypes',topic:'Analyst',page:'039',summary:'Forensics and crime-lab specialist focused on evidence, research and technical analysis.',detail:'Key attribute: Intelligence. Key skills: Observation, Medical Aid and Tech. Favored gear: Surgeon’s Field Kit. Available to Humans and Replicants.',tags:'forensics crime lab science'},
    {category:'Archetypes',topic:'Cityspeaker',page:'041',summary:'Undercover street operator with deep knowledge of Los Angeles communities and networks.',detail:'Key attribute: Empathy. Key skills: Mobility, Connections and Insight. Favored gear: Soviet Happy. Human and Replicant options are available.',tags:'undercover street vice'},
    {category:'Archetypes',topic:'Doxie',page:'042',summary:'Replicant specialist combining physical precision, social manipulation and close-combat capability.',detail:'Key attribute: Agility. Key skills: Close Combat, Mobility and Manipulation. Favored gear: .357 Subcompact. Reserved for Replicant characters.',tags:'replicant physical social'},
    {category:'Archetypes',topic:'Enforcer',page:'045',summary:'Combat-hardened operator experienced in dangerous, hostile situations.',detail:'Key attribute: Strength. Key skills: Close Combat, Stamina and Firearms. Favored gear: Ender Assault Rifle. Available to Humans and Replicants.',tags:'combat military weapons'},
    {category:'Archetypes',topic:'Fixer',page:'047',summary:'Political operator who works relationships, influence and institutional leverage.',detail:'Key attribute: Empathy. Key skills: Connections, Manipulation and Insight. Favored gear: Premium clothes. Available to Humans and Replicants.',tags:'politics influence connections'},
    {category:'Archetypes',topic:'Inspector',page:'049',summary:'Traditional detective who pushes into difficult situations and reads people.',detail:'Key attribute: Agility. Key skills: Firearms, Observation and Connections. Favored gear: PK-D M1887 20 Gauge. Available to Humans and Replicants.',tags:'detective investigation'},
    {category:'Archetypes',topic:'Skimmer',page:'051',summary:'A human Blade Runner with a specialist role in driving and vehicle work.',detail:'Human characters only. The archetype’s full profile and starting options are described on page 051. The Core Rulebook does not list a suggested favored gear item for Skimmer.',tags:'human vehicle driving'},
    {category:'Specialties',topic:'Bodyguard',page:'061',summary:'Protect someone close to you from an attack.',detail:'When someone within Short range is hit, you may dive in and roll Mobility to take the hit instead. This does not count as an action in combat; you can push the roll.',tags:'protect defend mobility'},
    {category:'Specialties',topic:'Cashflow',page:'061',summary:'Maintain an off-the-books source of cash.',detail:'Gain one Chinyen Point at the start of every Case File.',tags:'money chinyen'},
    {category:'Specialties',topic:'Controlled',page:'061',summary:'Keep control when a critical stress effect occurs.',detail:'When rolling for a critical stress effect, you may reroll once. If you do, you must keep the new result.',tags:'stress reroll'},
    {category:'Specialties',topic:'Counselor',page:'061',summary:'Help another character recover from stress through conversation.',detail:'Once per Shift, heal one point of stress from another character by talking to them for a few minutes. You cannot use this on yourself.',tags:'stress healing support'},
    {category:'Specialties',topic:'Fast Reflexes',page:'061',summary:'React quickly when combat begins.',detail:'Draw one additional initiative card at the start of combat, then choose which card to use.',tags:'initiative combat'},
    {category:'Specialties',topic:'Gearhead',page:'061',summary:'Maintain a second type of favored gear.',detail:'You may choose a second type of favored gear.',tags:'equipment favored gear'},
    {category:'Specialties',topic:'Gutter Rat',page:'061',summary:'Navigate Los Angeles on foot using local knowledge.',detail:'Move to a new location in LA on foot without rolling Connections.',tags:'movement los angeles'},
    {category:'Specialties',topic:'Hardened',page:'061',summary:'Increase your maximum Resolve.',detail:'Maximum Resolve increases by 1. You may take this specialty up to three times.',tags:'resolve maximum'},
    {category:'Specialties',topic:'Hip Flask',page:'061',summary:'Use a drink to steady yourself.',detail:'Once per Shift, take a swig to heal one point of stress.',tags:'stress healing'},
    {category:'Specialties',topic:'Insider',page:'061',summary:'Use LAPD contacts to obtain resources.',detail:'Gain an advantage on Connections rolls to acquire gear or other resources from the LAPD.',tags:'connections lapd gear'},
    {category:'Specialties',topic:'Interrogator',page:'061',summary:'Extract information from prisoners or witnesses.',detail:'Gain an advantage on Manipulation rolls to extract information from a prisoner or a witness in court.',tags:'manipulation interrogation'},
    {category:'Specialties',topic:'Kickbacks',page:'061',summary:'Work the black market.',detail:'Gain an advantage on Connections rolls to buy or sell things on the black market.',tags:'connections black market'},
    {category:'Specialties',topic:'Killer',page:'061',summary:'Choose between critical injury results when inflicting a critical hit.',detail:'You may roll an extra Critical Die when inflicting a critical hit and choose the result you prefer.',tags:'critical combat'},
    {category:'Specialties',topic:'Married to the Job',page:'061',summary:'Work longer before needing downtime.',detail:'You can go for four Shifts without Downtime before suffering stress, instead of the normal three.',tags:'downtime stress shifts'},
    {category:'Specialties',topic:'Martial Arts',page:'061',summary:'Improve unarmed close-combat technique.',detail:'Gain an advantage on all Close Combat rolls when fighting unarmed.',tags:'close combat unarmed'},
    {category:'Specialties',topic:'Merciful',page:'061',summary:'Make your critical injuries less lethal.',detail:'When you inflict a critical injury, you may reduce the Critical Die rolled if you wish.',tags:'critical injury'},
    {category:'Specialties',topic:'Musician',page:'061',summary:'Use music to support persuasion.',detail:'Gain an advantage on Manipulation rolls when singing or playing an instrument is helpful. The Game Runner has final say.',tags:'manipulation music'},
    {category:'Specialties',topic:'Origami',page:'061',summary:'Use origami as a way to recover stress.',detail:'Folding an origami figure takes a few minutes and heals one point of stress. Usable once per Shift.',tags:'stress healing'},
    {category:'Specialties',topic:'People Person',page:'061',summary:'Build a second key relationship.',detail:'You gain a second key relationship, with the same rules effects as your first.',tags:'relationship'},
    {category:'Specialties',topic:'Protected',page:'061',summary:'Call on connections to limit losses in Promotion Points.',detail:'When you lose Promotion Points due to failures in your duties, roll Connections. Each success reduces the points lost by one, to a minimum of zero.',tags:'promotion points connections'},
    {category:'Specialties',topic:'Scientist',page:'061',summary:'Apply scientific expertise to assessments.',detail:'Gain an advantage on Tech or Medical Aid rolls for assessments requiring knowledge of physics, biology, geology, forensics or another natural science.',tags:'tech medical aid science'},
    {category:'Specialties',topic:'Smokes',page:'061',summary:'Use a cigarette break to recover stress.',detail:'Once per Shift, light up to heal one point of stress.',tags:'stress healing'},
    {category:'Specialties',topic:'Sniper',page:'061',summary:'Improve a carefully prepared long-range shot.',detail:'Gain an advantage on Firearms rolls when firing a single shot (not full auto) at Long range or more, from a hidden position.',tags:'firearms long range'},
    {category:'Specialties',topic:'Sycophant',page:'061',summary:'Gain influence with your superiors.',detail:'Gain one additional Promotion Point at the end of each session.',tags:'promotion points'},
    {category:'Specialties',topic:'Tough',page:'061',summary:'Increase your maximum Health.',detail:'Maximum Health increases by 1. You may take this specialty up to three times.',tags:'health maximum'},
    {category:'Equipment',topic:'Favored gear',page:'034',summary:'A non-standard-issue item you favor and use regularly.',detail:'When requesting or purchasing your favored gear, you gain an advantage on the Connections roll. Choose freely from Chapter 8 or use the suggestion for your archetype. Gearhead allows a second favored gear type.',tags:'archetype gear connections'},
    {category:'Equipment',topic:'Signature item',page:'034',summary:'A personal item with sentimental value rather than practical use.',detail:'It is usually connected to your key memory, key relationship or both. By interacting with it, once per game session you can immediately recover one point of stress.',tags:'memory relationship stress'},
    {category:'Equipment',topic:'Standard issue',page:'035, 174',summary:'Equipment supplied cost-free to LAPD Rep-Detect Blade Runners.',detail:'Badge; PK-D Blaster or .357 Subcompact; Knowledge Integration Assistant (KIA); Detective Special Spinner. Standard issue is replaced cost-free if lost, but losing it also costs Promotion Points and may cause disciplinary action.',tags:'badge blaster kia spinner'},
    {category:'Equipment',topic:'Requesting RDU gear',page:'162, 174',summary:'Specialized LAPD equipment is requested through official channels.',detail:'File an official request with the appropriate source. Requests cost Promotion Points and require a Connections roll. Specialized gear is normally loaned for a defined use and must be returned.',tags:'lapd promotion points connections'},
    {category:'Equipment',topic:'Black-market purchases',page:'204',summary:'Acquire equipment privately rather than through the LAPD.',detail:'Black-market purchases use Chinyen Points and a Connections roll. The relevant item’s availability and cost are listed in the equipment tables.',tags:'black market chinyen'},
    {category:'Equipment',topic:'Weapons & range',page:'178–185',summary:'Weapon entries list damage, Critical Die, damage type and effective range.',detail:'Weapon damage and Critical Die are applied in combat; the weapon’s range can affect the roll. Weapon availability and cost are listed in the Armory tables. See Chapter 4 for ranged and close combat rules.',tags:'damage critical die range'},
    {category:'Equipment',topic:'Protective gear',page:'184',summary:'Armor provides protection but can impose disadvantages.',detail:'Police Heavy Duty Street Gear: Armor B; disadvantage to Mobility, Stealth, Observation, Connections and Manipulation. Police Undershirt Armor: Armor C; disadvantage to Mobility and Stealth. Police Multi-Tool Bracer: Armor D; includes tools and folding knife; disadvantage to Stealth. Police Shield: no armor rating; disadvantages to close combat and ranged attacks from the front, and to Mobility, Stealth, Connections and Manipulation.',tags:'armor disadvantage'},
    {category:'Equipment',topic:'Medical supplies & stimulants',page:'186',summary:'Consumables and medical services can restore Health or Resolve or assist treatment.',detail:'Glue Medical Adhesive gives advantage to Medical Aid for first aid on a Broken individual. MedChecker Kiosk heals one Health and one Resolve (once per Shift). Surgeon’s Field Kit gives advantage to Medical Aid to stabilize a lethal critical injury. Instant Fix heals one Health; Soviet Happy heals one Resolve (each once per Shift).',tags:'medical aid health resolve'},
    {category:'Attributes & Skills',topic:'Attribute dice',page:'028–029',summary:'Attributes define the base dice used for skill rolls.',detail:'Attribute ratings map to dice: A = D12, B = D10, C = D8, D = D6. Health and Resolve are calculated from the relevant attributes, with character-type modifiers.',tags:'strength agility intelligence empathy dice'},
    {category:'Attributes & Skills',topic:'Skills',page:'054–060',summary:'Skills describe trained actions and are paired with an attribute.',detail:'The Core Rulebook lists 13 skills. A skill roll combines the relevant attribute die and skill die; the skill descriptions explain when each is used.',tags:'skill roll attribute'},
    {category:'Recovery',topic:'Downtime',page:'071, 218',summary:'Downtime is a Shift used to recover and manage the demands of the job.',detail:'After three investigation Shifts, a character needs one Shift of Downtime or starts suffering stress. Married to the Job changes this to four Shifts.',tags:'stress shift recovery'},
    {category:'Recovery',topic:'Recovering Health & Resolve',page:'071',summary:'Health and Resolve can be recovered through downtime and specific gear or specialties.',detail:'During Downtime, humans recover one Health and Replicants recover two Health; both recover one Resolve. Other items and specialties have their own limits and effects.',tags:'health resolve recovery'},
    {category:'Recovery',topic:'Stress & critical stress',page:'074–077',summary:'Stress accumulates and can trigger a critical stress effect.',detail:'When Resolve reaches zero, roll on the relevant critical stress table. Controlled allows one reroll, and the new result must be kept.',tags:'stress resolve critical'}
  ];
  const referenceDialog=document.getElementById('playerReferenceDialog');
  const referenceResults=document.getElementById('playerReferenceResults');
  const referenceCategoryPicker=document.getElementById('playerReferenceCategoryPicker');
  let playerReferenceCategory='Archetypes';
  function renderPlayerReference(){
    if(!referenceResults)return;
    const entries=playerReferenceEntries.filter(entry=>entry.category===playerReferenceCategory);
    referenceResults.replaceChildren();
    if(!entries.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No reference entries in this category.';referenceResults.append(empty);return;}
    entries.forEach(entry=>{
      const article=document.createElement('article');article.className='player-reference-entry';
      const meta=document.createElement('span');meta.className='data-label';meta.textContent=entry.category.toUpperCase()+' · CORE RULEBOOK P. '+entry.page;
      const title=document.createElement('h3');title.textContent=entry.topic;
      const summary=document.createElement('p');summary.className='reference-entry-summary';summary.textContent=entry.summary;
      const detail=document.createElement('p');detail.textContent=entry.detail;
      article.append(meta,title,summary,detail);referenceResults.append(article);
    });
  }
  function openPlayerReference(category){
    if(!referenceDialog)return;
    if(category&&[...referenceCategoryPicker.options].some(option=>option.value===category)){
      playerReferenceCategory=category;
      referenceCategoryPicker.value=category;
    }
    renderPlayerReference();
    if(!referenceDialog.open)referenceDialog.showModal();
  }
  document.getElementById('openPlayerReference')?.addEventListener('click',()=>openPlayerReference('Archetypes'));
  document.getElementById('closePlayerReference')?.addEventListener('click',()=>referenceDialog?.close());
  referenceCategoryPicker?.addEventListener('change',()=>{playerReferenceCategory=referenceCategoryPicker.value;renderPlayerReference();});
  document.querySelectorAll('[data-reference-open]').forEach(button=>button.addEventListener('click',()=>openPlayerReference(button.dataset.referenceOpen)));

})();
  }
  modeSwitch.addEventListener('click', () => setMode(mode === 'runner' ? 'player' : 'runner'));
  navItems.forEach(item => item.addEventListener('click', () => showView(item.dataset.view)));
  document.querySelectorAll('[data-character-tab]').forEach(item => item.addEventListener('click', () => showView(item.dataset.characterTab)));
  document.querySelectorAll('[data-go]').forEach(item => item.addEventListener('click', () => showView(item.dataset.go)));

  // Persistent four-Shift clock.
  const shifts = ['MORNING','DAY','EVENING','NIGHT'];
  let shiftState = JSON.parse(localStorage.getItem('br-runner-shift') || '{"day":1,"shift":0}');
  function renderShift() {
    const name = document.getElementById('shiftName');
    const day = document.getElementById('shiftDay');
    if (!name || !day) return;
    name.textContent = shifts[shiftState.shift];
    day.textContent = 'DAY ' + String(shiftState.day).padStart(2,'0');
  }
  document.getElementById('nextShift')?.addEventListener('click', () => {
    shiftState.shift += 1;
    if (shiftState.shift > 3) { shiftState.shift = 0; shiftState.day += 1; }
    localStorage.setItem('br-runner-shift', JSON.stringify(shiftState));
    renderShift();
  });
  renderShift();

  // Small CSV reader supporting quoted fields and escaped quotes.
  function parseCSV(text) {
    const rows=[]; let row=[], cell='', quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i], next=text[i+1];
      if(ch === '"' && quoted && next === '"'){cell+='"';i++;}
      else if(ch === '"'){quoted=!quoted;}
      else if(ch === ',' && !quoted){row.push(cell);cell='';}
      else if((ch === '\n' || ch === '\r') && !quoted){
        if(ch==='\r' && next==='\n') i++;
        row.push(cell); if(row.some(v=>v.trim())) rows.push(row);
        row=[];cell='';
      } else cell+=ch;
    }
    if(cell.length || row.length){row.push(cell);rows.push(row);}
    const headers=rows.shift() || [];
    return rows.map(values=>Object.fromEntries(headers.map((key,index)=>[key,values[index] || ''])));
  }

  const categoryButtons=[...document.querySelectorAll('[data-rule-category]')];
  const picker=document.getElementById('rulePicker');
  const card=document.getElementById('ruleCard');
  let rules=[], activeCategory='Core';
  function showRule(rule) {
    if(!rule || !card) return;
    card.replaceChildren();
    const label=document.createElement('span'); label.className='data-label';
    label.textContent=rule.category.toUpperCase()+' / CORE RULEBOOK · P. '+rule.page;
    const title=document.createElement('strong'); title.textContent=rule.topic;
    const summary=document.createElement('p'); summary.className='rule-summary'; summary.textContent=rule.summary;
    const detail=document.createElement('p'); detail.className='rule-detail'; detail.textContent=rule.detail;
    card.append(label,title,summary,detail);
  }
  function populateRules() {
    if(!picker) return;
    const filtered=rules.filter(rule=>rule.category===activeCategory);
    picker.replaceChildren();
    filtered.forEach((rule,index)=>{
      const option=document.createElement('option');
      option.value=String(index); option.textContent=rule.topic;
      picker.append(option);
    });
    showRule(filtered[0]);
  }
  categoryButtons.forEach(button=>button.addEventListener('click',()=>{
    activeCategory=button.dataset.ruleCategory;
    categoryButtons.forEach(other=>{
      const active=other===button;
      other.classList.toggle('active',active);
      other.setAttribute('aria-selected',String(active));
    });
    populateRules();
  }));
  picker?.addEventListener('change',()=>{
    const filtered=rules.filter(rule=>rule.category===activeCategory);
    showRule(filtered[Number(picker.value)]);
  });
  fetch('./data/game-runner-reference.csv')
    .then(response=>{if(!response.ok) throw new Error('Reference file unavailable');return response.text();})
    .then(text=>{rules=parseCSV(text);populateRules();})
    .catch(()=>{
      if(card){card.innerHTML='<span class="data-label">REFERENCE UNAVAILABLE</span><strong>Could not load rule data</strong><p>Check that the reference CSV is present in the data folder.</p>';}
    });

  // Player character sheet draft is saved locally on this device.
  const characterKey = 'br-player-character-draft';
  const characterFilesKey = 'br-player-character-files';
  let characterDraft = {};
  try { characterDraft = JSON.parse(localStorage.getItem(characterKey) || '{}'); } catch (_) {}
  let characterFiles=[];
  try { characterFiles=JSON.parse(localStorage.getItem(characterFilesKey)||'[]'); } catch (_) { characterFiles=[]; }
  if(!Array.isArray(characterFiles))characterFiles=[];
  if(!characterFiles.length){
    const initialId='file-'+Date.now();
    characterFiles=[{id:initialId,name:characterDraft.name||'Untitled file',data:characterDraft}];
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    localStorage.setItem('br-player-active-file',initialId);
  }
  let activeCharacterFileId=localStorage.getItem('br-player-active-file')||characterFiles[0].id;
  let activeCharacterFile=characterFiles.find(file=>file.id===activeCharacterFileId)||characterFiles[0];
  activeCharacterFileId=activeCharacterFile.id;
  characterDraft=activeCharacterFile.data||characterDraft;
  characterDraft.permanentResolveLoss=Number(characterDraft.permanentResolveLoss||0);
  localStorage.setItem(characterKey,JSON.stringify(characterDraft));
  function persistCharacterDraft(){
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    const file=characterFiles.find(item=>item.id===activeCharacterFileId);
    if(file){file.data=characterDraft;file.name=(characterDraft.name||'Untitled file').trim()||'Untitled file';}
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
  }

  // Core Rulebook character creation picklists; narrative fields stay editable.
  const characterOptions = {"archetypes":{"Human":["Analyst","Cityspeaker","Enforcer","Fixer","Inspector","Skimmer"],"Replicant":["Analyst","Doxie","Enforcer","Fixer","Inspector"]},"memoryWhen":["When you were a small child — now a fleeting vision","During childhood — you remember it like yesterday","When you were a young teen — it defined your view of adulthood","When you were an older teenager, turning into a young adult","Some years back","Just a few weeks ago"],"memoryWhere":["Standing in the rain on a city street corner in downtown LA","In a lavish penthouse suite overlooking the Fashion District","While ogling the synthetic fish tanks on Animoid Row","Lost in a seething crowd in a loud, dimly lit nightclub","In a serene, exclusive corporate headquarters","In the derelict housing projects of Los Angeles Hills","Off the grid in the Kibble wastelands","On a protein farm deep within the Energy Empire","On a distant farmstead, in the stillness of the rural countryside","In a wintry landscape, covered by snow","In a foreign land, surrounded by crowds speaking a language you didn’t understand","Somewhere in the off-world colonies"],"memoryWho":["Your parent(s)","Your sibling","A superior or authority figure","Your romantic partner","A trusted friend","An LAPD cop","A Blade Runner","A throng of faceless people","Masked killers","A perfect stranger","A hunted Replicant","No one but you"],"memoryWhat":["You saw something extraordinary that you cannot explain","You took part in a violent crime, or witnessed one","You witnessed a natural phenomenon","You took part in a battle or a massacre","You were physically attacked or abused","You were psychologically abused","You suffered a breach of trust or betrayal","You made an unforgivable compromise","You suffered or witnessed a horrible accident","You made or witnessed a selfless sacrifice","You suffered a moment of weakness","You witnessed a miracle"],"memoryFeeling":["Hopeful","Lost","Vulnerable","Jaded","Haunted","Blessed","Loved","Bold","Disgusted","Shameful","Terrified","Tempted"],"relationshipWho":["Parent","Sibling","Child","Spouse","Romantic partner","Old friend","Colleague","Superior","Suspect","Neighbor","Doxie","DiJi"],"relationshipNature":["Friendly","Loving","Passionate","Trusting","Protective","Estranged","Violent","Deceitful","One-sided","Hateful","Distant","Only in your head"],"relationshipSituation":["You’re in a fight about something","They have gone missing","They want something from you","They want you to quit your job","You think they are hiding something","They constantly disappoint you","You constantly disappoint them","They need help with something","Their life is in danger","They are suspected of a crime","They know your deepest secret","They threaten you with something"],"signatureItem":["A photograph","A book","A ring","A necklace","A musical instrument","An old coat","A dog tag","An origami bird","A cheap souvenir","A second-hand animoid pet","An open stool at your favorite bar","A tombstone"],"home":["A sparsely furnished LAPD housing apartment in Sector 5","A condo filled with old mementos and a balcony overlooking the neon-lit streets of Little Tokyo","A cheap run-down hotel room by Hawker’s Circle","A huge but dilapidated old apartment in an abandoned building on Retirement Row","A dingy flat on top of a seedy bar off Nightclub Row","A cluttered warehouse off Animoid Row, hidden from prying eyes","A serene luxury penthouse hotel suite in the Financial District","No home — drifting around and spending every night in a different place","With your Key Relationship"]};
  function fillSelect(select, values) {
    if (!select) return;
    const first = select.options[0]; select.replaceChildren(first);
    values.forEach(value => { const option = document.createElement('option'); option.value = value; option.textContent = value; select.append(option); });
  }
  Object.entries(characterOptions).forEach(([key, values]) => { if (key !== 'archetypes') fillSelect(document.querySelector('[data-character="' + key + '"]'), values); });
  function refreshArchetypes() {
    const type = document.querySelector('[data-character="type"]')?.value || 'Human';
    const select = document.getElementById('archetypeSelect');
    const current = characterDraft.archetype || '';
    fillSelect(select, characterOptions.archetypes[type] || characterOptions.archetypes.Human);
    if (current && [...select.options].some(option => option.value === current)) select.value = current;
  }
  document.querySelector('[data-character="type"]')?.addEventListener('change', refreshArchetypes);
  refreshArchetypes();

  function refreshCharacterFileControls(){
    const label=document.getElementById('selectCharacterFileLabel');
    const select=document.getElementById('selectCharacterFile');
    const del=document.getElementById('deleteCharacterFile');
    if(label)label.hidden=characterFiles.length<2;
    if(select){
      select.replaceChildren();
      characterFiles.forEach(file=>{
        const option=document.createElement('option');option.value=file.id;option.textContent=file.name||'Untitled file';select.append(option);
      });
      select.value=activeCharacterFileId;
    }
    if(del)del.disabled=characterFiles.length<1;
  }
  document.getElementById('addCharacterFile')?.addEventListener('click',()=>{
    persistCharacterDraft();
    const id='file-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
    const fresh=Object.fromEntries([...document.querySelectorAll('[data-character]')].map(field=>[field.dataset.character,'']));
    Object.assign(fresh,{lifecycle:'creating',permanentResolveLoss:0,specialties:[],standardGear:[],additionalGear:[],weaponsList:[],injuryRecords:[],stressEffects:[],advancementHistory:[]});
    characterFiles.push({id,name:'Untitled file',data:fresh});
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    localStorage.setItem('br-player-active-file',id);
    localStorage.setItem(characterKey,JSON.stringify(fresh));
    location.reload();
  });
  document.getElementById('deleteCharacterFile')?.addEventListener('click',()=>{
    if(!confirm('Delete this character file? This cannot be undone.'))return;
    characterFiles=characterFiles.filter(file=>file.id!==activeCharacterFileId);
    if(!characterFiles.length){
      const id='file-'+Date.now();
      characterFiles=[{id,name:'Untitled file',data:{lifecycle:'creating',permanentResolveLoss:0,specialties:[],standardGear:[],additionalGear:[],weaponsList:[]}}];
    }
    const next=characterFiles[0];
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    localStorage.setItem('br-player-active-file',next.id);
    localStorage.setItem(characterKey,JSON.stringify(next.data||{}));
    location.reload();
  });
  document.getElementById('selectCharacterFile')?.addEventListener('change',event=>{
    persistCharacterDraft();
    const selected=characterFiles.find(file=>file.id===event.target.value);
    if(!selected)return;
    localStorage.setItem('br-player-active-file',selected.id);
    localStorage.setItem(characterKey,JSON.stringify(selected.data||{}));
    location.reload();
  });
  refreshCharacterFileControls();

  document.querySelectorAll('[data-character]').forEach(field => {
    const key = field.dataset.character;
    if (Object.prototype.hasOwnProperty.call(characterDraft, key)) { const saved = characterDraft[key]; if (field.tagName === 'SELECT' && saved && ![...field.options].some(option => option.value === saved)) { const option = document.createElement('option'); option.value = saved; option.textContent = saved; field.append(option); } field.value = saved; }
    const saveField = () => {
      characterDraft[key] = field.value;
      persistCharacterDraft();
    };
    field.addEventListener('input', saveField);
    field.addEventListener('change', saveField);
    if(key==='resolveCurrent')field.dataset.previousValue=field.value;
  });

  refreshArchetypes(); // Re-filter the list after restoring the saved Human/Replicant type.

  const dieSizes = { A: 12, B: 10, C: 8, D: 6 };
  const experienceRules = {
    'Rookie · 0–1 years': { attributes: 4, skills: 8, specialties: 0 },
    'Seasoned · 2–7 years': { attributes: 3, skills: 10, specialties: 1 },
    'Veteran · 8–15 years': { attributes: 2, skills: 12, specialties: 2 },
    'Old-Timer · 16+ years': { attributes: 1, skills: 14, specialties: 3 }
  };
  const attributeKeys = ['strength','agility','intelligence','empathy'];
  const skillKeys = ['close combat','firearms','force','mobility','stamina','stealth','medical aid','observation','tech','connections','insight','manipulation','driving'];
  const skillLabels = {'close combat':'Close Combat','firearms':'Firearms','force':'Force','mobility':'Mobility','stamina':'Stamina','stealth':'Stealth','medical aid':'Medical Aid','observation':'Observation','tech':'Tech','connections':'Connections','insight':'Insight','manipulation':'Manipulation','driving':'Driving'};
  if(!['creating','active','retired'].includes(characterDraft.lifecycle)) characterDraft.lifecycle='creating';
  const lifecycleMessage=document.getElementById('lifecycleMessage');
  const advancementPanel=document.getElementById('advancementPanel');
  const completeButton=document.getElementById('completeCharacterCreation');
  const advancementSkill=document.getElementById('advancementSkill');
  const advancementCost=document.getElementById('advancementCost');
  const advancementMessage=document.getElementById('advancementMessage');
  const specialtyMessage=document.getElementById('specialtyMessage');
  function skillUpgradeCost(rating){return ({D:5,C:10,B:15})[rating]||null;}
  function updateAdvancementCost(){
    if(!advancementSkill||!advancementCost)return;
    const points=Number(characterDraft['humanity points']||0);
    [...advancementSkill.options].forEach(option=>{
      const rating=characterDraft[option.value]||'D',cost=skillUpgradeCost(rating);
      const unaffordable=cost!==null&&cost>points;
      option.classList.toggle('upgrade-unaffordable',unaffordable);
      option.dataset.affordable=String(!unaffordable);
    });
    const rating=characterDraft[advancementSkill.value]||'D',cost=skillUpgradeCost(rating);
    advancementCost.textContent=cost===null?'This skill is already at A.':cost+' HUMANITY POINTS · '+(cost<=points?'AVAILABLE':'NEEDED · '+points+' AVAILABLE')+' · ONE SHIFT OF DOWNTIME';
  }
  function refreshUpgradeBadge(){
    const tabs=document.querySelectorAll('[data-character-tab="player-stats"]');
    const active=characterDraft.lifecycle==='active';
    const humanity=Number(characterDraft['humanity points']||0);
    const promotion=Number(characterDraft['promotion points']||0);
    let availableSkills=0,availableSpecialties=0;
    if(active){
      availableSkills=skillKeys.some(key=>skillUpgradeCost(characterDraft[key]||'D')!==null&&skillUpgradeCost(characterDraft[key]||'D')<=humanity)?1:0;
      const picker=document.getElementById('specialtyPicker');
      if(promotion>=5&&picker){
        const owned=Array.isArray(characterDraft.specialties)?characterDraft.specialties:[];
        availableSpecialties=[...picker.options].some(option=>{
          const name=option.value;if(!name)return false;
          const count=owned.filter(item=>item===name).length;
          return count===0||(['Hardened','Tough'].includes(name)&&count<3);
        })?1:0;
      }
    }
    document.getElementById('advancementPanel')?.classList.toggle('has-available-upgrade',availableSkills>0);
    document.getElementById('specialtiesPanel')?.classList.toggle('has-available-upgrade',availableSpecialties>0);
    const total=availableSkills+availableSpecialties;
    tabs.forEach(tab=>{
      let badge=tab.querySelector('.upgrade-notification');
      if(!badge){badge=document.createElement('span');badge.className='upgrade-notification';badge.setAttribute('aria-label','Available upgrades');tab.append(badge);}
      badge.textContent=String(total);
      badge.hidden=total===0;
    });
  }
  function refreshLifecycleUI(){
    const active=characterDraft.lifecycle==='active',retired=characterDraft.lifecycle==='retired';
    if(completeButton)completeButton.hidden=active||retired;
    if(lifecycleMessage)lifecycleMessage.textContent=active?'CHARACTER ACTIVE · Starting allocations approved.':retired?'CHARACTER RETIRED':'Complete all starting allocations to approve this character.';
    if(advancementPanel)advancementPanel.hidden=!active;
    refreshUpgradeBadge();
    document.querySelectorAll('[data-character]').forEach(field=>{const key=field.dataset.character;if(attributeKeys.includes(key)||skillKeys.includes(key)||key==='type'||key==='years')field.disabled=active||retired;});
    const sp=document.getElementById('specialtyPicker'),ab=document.getElementById('addSpecialty');
    if(sp)sp.disabled=retired;if(ab)ab.disabled=retired;
    if(advancementSkill){
      const current=advancementSkill.value;advancementSkill.replaceChildren();
      skillKeys.forEach(key=>{const rating=characterDraft[key]||'D';if(rating==='A')return;const option=document.createElement('option');option.value=key;option.textContent=skillLabels[key]+' · '+rating+' → '+({D:'C',C:'B',B:'A'}[rating]);advancementSkill.append(option);});
      if([...advancementSkill.options].some(o=>o.value===current))advancementSkill.value=current;
      updateAdvancementCost();
    }
  }
  completeButton?.addEventListener('click',()=>{
    if(document.getElementById('allocationBadge')?.textContent!=='VALID'){if(lifecycleMessage)lifecycleMessage.textContent='Complete all starting allocations before approval.';return;}
    characterDraft.lifecycle='active';localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshLifecycleUI();refreshCharacterCalculations();
  });
  advancementSkill?.addEventListener('change',updateAdvancementCost);
  document.getElementById('advanceSkill')?.addEventListener('click',()=>{
    const key=advancementSkill?.value,rating=characterDraft[key]||'D',cost=skillUpgradeCost(rating),points=Number(characterDraft['humanity points']||0);
    if(!key||cost===null)return;
    if(points<cost){if(advancementMessage)advancementMessage.textContent='Not enough Humanity Points. '+cost+' required; '+points+' available.';return;}
    const next=({D:'C',C:'B',B:'A'})[rating];characterDraft['humanity points']=String(points-cost);characterDraft[key]=next;
    characterDraft.advancementHistory=Array.isArray(characterDraft.advancementHistory)?characterDraft.advancementHistory:[];
    characterDraft.advancementHistory.push({type:'skill',skill:key,from:rating,to:next,cost,date:new Date().toISOString()});
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=next;
    refreshCurrencyValues();
    if(advancementMessage)advancementMessage.textContent=skillLabels[key]+' improved '+rating+' → '+next+'. '+cost+' Humanity Points spent.';
    refreshLifecycleUI();refreshCharacterCalculations();
  });
  const yearSelect = document.getElementById('yearSelect');
  const yearOptions = yearSelect ? [...yearSelect.options].map(option => ({value:option.value,text:option.textContent})) : [];
  function refreshExperienceOptions() {
    if (!yearSelect) return;
    const replicant = characterDraft.type === 'Replicant';
    const current = replicant ? 'Rookie · 0–1 years' : (characterDraft.years || yearSelect.value);
    yearSelect.replaceChildren();
    yearOptions.filter((option,index) => index === 0 || !replicant || option.text === 'Rookie · 0–1 years').forEach(option => {
      const node = document.createElement('option'); node.value = option.value; node.textContent = option.text; yearSelect.append(node);
    });
    yearSelect.value = current;
    yearSelect.disabled = replicant;
    if (replicant) { characterDraft.years = current; persistCharacterDraft(); }
  }
  function increasesUsed(keys, baseline) {
    return keys.reduce((total,key) => {
      const rating = characterDraft[key];
      if (!dieSizes[rating]) return null;
      return total + ({D:-1,C:0,B:1,A:2}[rating] - baseline);
    }, 0);
  }
  function applyStartingBaselines() {
    if (!experienceRules[characterDraft.type === 'Replicant' ? 'Rookie · 0–1 years' : characterDraft.years]) return;
    [...attributeKeys].forEach(key => { if (!characterDraft[key]) characterDraft[key] = 'C'; });
    [...skillKeys].forEach(key => { if (!characterDraft[key]) characterDraft[key] = 'D'; });
    document.querySelectorAll('[data-character]').forEach(field => {
      if (Object.prototype.hasOwnProperty.call(characterDraft, field.dataset.character)) field.value = characterDraft[field.dataset.character];
    });
    persistCharacterDraft();
  }
  function refreshCharacterCalculations() {
    const get = key => characterDraft[key] || '';
    const completeAttributes = attributeKeys.every(key => dieSizes[get(key)]);
    const completeSkills = skillKeys.every(key => dieSizes[get(key)]);
    const type = get('type') || 'Human';
    const years = type === 'Replicant' ? 'Rookie · 0–1 years' : get('years');
    const rule = experienceRules[years];
    let healthMax = '', resolveMax = '';
    if (completeAttributes) {
      const previousHealthMax = Number(characterDraft.healthMax);
      const previousResolveMax = Number(characterDraft.resolveMax);
      const specialties=Array.isArray(characterDraft.specialties)?characterDraft.specialties:[];
      const calculatedHealthMax = Math.ceil((dieSizes[get('strength')] + dieSizes[get('agility')]) / 4) + (type === 'Replicant' ? 2 : 0) + specialties.filter(item=>item==='Tough').length;
      const calculatedResolveMax = Math.max(0,Math.ceil((dieSizes[get('intelligence')] + dieSizes[get('empathy')]) / 4) - (type === 'Replicant' ? 2 : 0) + specialties.filter(item=>item==='Hardened').length - characterDraft.permanentResolveLoss);
      healthMax = characterDraft.healthMaxOverride !== undefined ? Number(characterDraft.healthMaxOverride) : calculatedHealthMax;
      resolveMax = characterDraft.resolveMaxOverride !== undefined ? Number(characterDraft.resolveMaxOverride) : calculatedResolveMax;
      const h = document.querySelector('[data-character="healthMax"]');
      const r = document.querySelector('[data-character="resolveMax"]');
      if (h) h.value = healthMax;
      if (r) r.value = resolveMax;
      if (!get('healthCurrent') || Number(get('healthCurrent')) === previousHealthMax) characterDraft.healthCurrent = String(healthMax);
      if (!get('resolveCurrent') || Number(get('resolveCurrent')) === previousResolveMax) characterDraft.resolveCurrent = String(resolveMax);
      characterDraft.healthMax = String(healthMax);
      characterDraft.resolveMax = String(resolveMax);
    }
    const attributeUsed = completeAttributes && rule ? increasesUsed(attributeKeys, 0) : null;
    const skillUsed = completeSkills && rule ? increasesUsed(skillKeys, -1) : null;
    const attributeBudget = rule ? rule.attributes + (type === 'Replicant' ? 1 : 0) : null;
    const skillBudget = rule ? rule.skills : null;
    const attributeCheck = document.getElementById('attributeCheck');
    const skillCheck = document.getElementById('skillCheck');
    const specialtyCheck = document.getElementById('specialtyCheck');
    const status = document.getElementById('creationStatus');
    if (attributeCheck) attributeCheck.textContent = attributeUsed === null ? '—' : attributeUsed + ' / ' + attributeBudget;
    if (skillCheck) skillCheck.textContent = skillUsed === null ? '—' : skillUsed + ' / ' + skillBudget;
    const specialtyCount = Array.isArray(characterDraft.specialties) ? characterDraft.specialties.length : 0;
    if (specialtyCheck) specialtyCheck.textContent = rule ? specialtyCount + ' / ' + rule.specialties : '—';
    const physicalIncreases = ['strength','agility'].reduce((total,key) => total + ({B:1,A:2}[get(key)] || 0), 0);
    const replicantBonusValid = type !== 'Replicant' || physicalIncreases >= 1;
    const attributeValid = attributeUsed !== null && attributeUsed >= 0 && attributeUsed <= attributeBudget && attributeKeys.filter(key => get(key)==='D').length <= 1 && replicantBonusValid;
    const skillValid = skillUsed !== null && skillUsed >= 0 && skillUsed <= skillBudget;
    const allRatingsComplete = completeAttributes && completeSkills;
    const isActive = characterDraft.lifecycle === 'active';
    const allocationValid = !!rule && allRatingsComplete && attributeValid && skillValid && specialtyCount === rule.specialties;
    const warning = !isActive && !!rule && allRatingsComplete && (!attributeValid || !skillValid || !replicantBonusValid || specialtyCount > rule.specialties);
    const badge = document.getElementById('allocationBadge');
    if (badge) {
      badge.textContent = isActive ? 'ACTIVE' : allocationValid ? 'VALID' : warning ? 'CHECK REQUIRED' : 'IN PROGRESS';
      badge.classList.toggle('is-valid', isActive || allocationValid);
      badge.classList.toggle('is-warning', warning);
    }
    if (status) {
      status.hidden = isActive || !warning;
      status.textContent = isActive ? '' : !replicantBonusValid ? 'Replicant bonus: spend the additional increase on Strength or Agility.' : !attributeValid ? 'Attribute increases exceed the starting allowance or rating limits.' : !skillValid ? 'Skill increases exceed the starting allowance.' : specialtyCount > rule.specialties ? 'Too many starting specialties selected.' : '';
    }
    if (isActive) {
      if (attributeCheck) attributeCheck.textContent = 'LOCKED';
      if (skillCheck) skillCheck.textContent = 'LOCKED';
      if (specialtyCheck) specialtyCheck.textContent = 'ADVANCEMENT';
    }
    persistCharacterDraft();
  }
  const injuryTables={
    crushing:[
      ['Teeth knocked out',false,'—','Week','Disadvantage to Manipulation rolls.'],
      ['Broken nose',false,'—','Week','Disadvantage to Observation rolls.'],
      ['Broken fingers',false,'—','Week','Disadvantage to Firearms and Close Combat.'],
      ['Gouged eye',false,'—','Month','Disadvantage to Firearms and Observation.'],
      ['Cracked ribs',false,'—','Week','Disadvantage to Mobility rolls.'],
      ['Concussion',false,'—','Week','Disadvantage to Observation and Tech.'],
      ['Broken leg',false,'—','Month','You cannot stand upright; crawling is the only possible movement.'],
      ['Broken arm',false,'—','Month','One arm cannot be used.'],
      ['Internal bleeding',true,'Shift','Week','Disadvantage to Stamina and Mobility.'],
      ['Broken neck',true,'Shift','Permanent','You cannot move at all.'],
      ['Shattered pelvis',true,'Round','Month','You cannot stand upright; crawling is the only possible movement.'],
      ['Crushed skull',true,'—','—','Instant death.']
    ],
    piercing:[
      ['Ear shot off',false,'—','Week','Disadvantage to all Observation rolls.'],
      ['Hand impaled',false,'—','Week','Disadvantage to Firearms and Close Combat.'],
      ['Pierced eye',false,'—','Month','Disadvantage to Firearms and Observation.'],
      ['Shoulder hit',false,'—','Week','Disadvantage to Mobility and Firearms.'],
      ['Bleeding gut',true,'Shift','Week','Any Mobility roll re-opens the wound.'],
      ['Cracked skull',true,'Shift','Week','Disadvantage to Observation and Tech.'],
      ['Punctured lung',true,'Shift','Month','Disadvantage to Stamina and Mobility.'],
      ['Brains blown out',true,'—','Permanent','Instant death.'],
      ['Massive internal organ damage',true,'Round','Month','You cannot stand upright; crawling is the only possible movement.'],
      ['Shot in the heart',true,'—','Permanent','Instant death.'],
      ['Severed leg',true,'Shift','Permanent','You cannot stand upright; crawling is the only possible movement.'],
      ['Shattered head',true,'—','Permanent','Instant death.']
    ]
  };
  const stressTables={
    Human:[
      ['To Live in Fear','Paralyzed by fear or indecision; cannot force yourself to act.'],
      ['Too Bad She Won’t Live','Break down in despair; may move to safety but cannot perform skill rolls.'],
      ['No Choice, Pal','Surrender to the obstacle or adversary; otherwise see result 2.'],
      ['Tell Him I’m Eating','Lash out against a nearby friendly or neutral character.'],
      ['Twice as Quit','Leave the scene; cannot actively work on the case or make skill rolls.'],
      ['Shakes? Me Too','Disadvantage to all skill rolls; no rolls can be pushed.']
    ],
    Replicant:[
      ['Let Me Tell You About My Mother','Immediately attack the nearest person until you or the target is Broken; then result 2.'],
      ['Time to Die','Collapse and lose the will to live; cannot force yourself to act.'],
      ['More Human Than Human','Break down in despair; may move to safety but cannot perform skill rolls.'],
      ['We’re Physical','Perform a non-lethal act of self-harm, typically inflicting one damage.'],
      ['I’ve Seen Things','Must seek emotional connection; cannot make skill rolls or leave unless life is in danger.'],
      ['Twice as Bright','Gain an immediate bonus action with advantage; afterwards apply result 2.']
    ]
  };
  let stressRoll=characterDraft.stressRoll||null;
  function renderStressEffect(){
    const host=document.getElementById('stressEffectResult'),button=document.getElementById('rerollStressEffect');
    if(!host)return;
    host.replaceChildren();
    if(!stressRoll){const p=document.createElement('p');p.className='muted';p.textContent='When Resolve reaches zero, the appropriate Human or Replicant effect is rolled automatically.';host.append(p);if(button)button.hidden=true;return;}
    const label=document.createElement('span');label.className='data-label';label.textContent=stressRoll.type.toUpperCase()+' · D'+stressRoll.sides+' · ROLL '+stressRoll.roll;
    const title=document.createElement('strong');title.textContent=stressRoll.name;
    const desc=document.createElement('p');desc.textContent=stressRoll.description;
    host.append(label,title,desc);
    if(button)button.hidden=!(characterDraft.specialties||[]).includes('Controlled')||stressRoll.rerolled;
  }
  function rollCriticalStress(){
    const rating=characterDraft.empathy||'C',sides=({A:12,B:10,C:8,D:6}[rating]||8),roll=Math.floor(Math.random()*sides)+1,type=characterDraft.type==='Replicant'?'Replicant':'Human',index=Math.min(5,Math.max(0,roll-1)),entry=stressTables[type][index];
    stressRoll={type,sides,roll,name:entry[0],description:entry[1],rerolled:false};
    characterDraft.stressEffects=entry[0]+': '+entry[1];
    characterDraft.stressRoll=stressRoll;
    const field=document.querySelector('[data-character="stressEffects"]');if(field)field.value=characterDraft.stressEffects;
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));renderStressEffect();refreshConditionUI();
  }
  function rerollCriticalStress(){
    if(!stressRoll||stressRoll.rerolled||!(characterDraft.specialties||[]).includes('Controlled'))return;
    const old=stressRoll,roll=dieRoll(old.sides),entry=stressTables[old.type][Math.min(5,Math.max(0,roll-1))];
    stressRoll={...old,roll,name:entry[0],description:entry[1],rerolled:true};
    characterDraft.stressEffects=entry[0]+': '+entry[1]+' (Controlled reroll; original result discarded.)';
    characterDraft.stressRoll=stressRoll;
    const field=document.querySelector('[data-character="stressEffects"]');if(field)field.value=characterDraft.stressEffects;
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));renderStressEffect();
  }
  function checkStressBreak(previous,current){
    if(previous>0&&current<=0)rollCriticalStress();
  }
  const injuryKey='injuryRecords';
  if(!Array.isArray(characterDraft[injuryKey]))characterDraft[injuryKey]=[];
  function renderInjuries(){
    const host=document.getElementById('injuryRecords');if(!host)return;host.replaceChildren();
    if(!characterDraft[injuryKey].length){const p=document.createElement('p');p.className='muted';p.textContent='No critical injuries recorded.';host.append(p);return;}
    characterDraft[injuryKey].forEach((injury,index)=>{
      const card=document.createElement('article');card.className='injury-record';
      const head=document.createElement('div');head.className='injury-record-head';
      const title=document.createElement('strong');title.textContent=injury.name;
      const remove=document.createElement('button');remove.type='button';remove.className='outline-button';remove.textContent='REMOVE';remove.addEventListener('click',()=>{characterDraft[injuryKey].splice(index,1);saveInjuries();});
      head.append(title,remove);
      const meta=document.createElement('p');meta.textContent=injury.type.toUpperCase()+' · D'+injury.die+' ROLL '+injury.roll+' · '+(injury.lethal?'LETHAL':'NON-LETHAL')+' · HEALING '+injury.healing;
      const effect=document.createElement('p');effect.textContent=injury.effect;
      const status=document.createElement('label');status.textContent='Treatment status';
      const select=document.createElement('select');
      [['active','Active'],['stabilized','Stabilized'],['healed','Healed'],['permanent','Permanent effect'],['dead','Dead']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o)});
      select.value=injury.status||'active';select.addEventListener('change',()=>{injury.status=select.value;saveInjuries()});status.append(select);
      card.append(head,meta,effect,status);
      if(injury.lethal){const save=document.createElement('p');save.className='source-note';save.textContent='Lethal injury: death save due '+injury.deathSave+'. A successful MEDICAL AID roll extends the death-save interval; follow the Core Rulebook timing.';card.append(save);if(injury.deathSave!=='—'){const deathButton=document.createElement('button');deathButton.type='button';deathButton.className='outline-button';deathButton.textContent='ROLL DEATH SAVE';deathButton.addEventListener('click',()=>rollDeathSave(injury));card.append(deathButton);if(injury.deathSaveFailed&&Number(characterDraft.healthCurrent||0)>0&&Number(characterDraft.resolveCurrent||0)>0){const pushDeath=document.createElement('button');pushDeath.type='button';pushDeath.className='outline-button';pushDeath.textContent='PUSH DEATH SAVE';pushDeath.addEventListener('click',()=>rollDeathSave(injury,true));card.append(pushDeath);}if(injury.deathSaveResult){const result=document.createElement('p');result.textContent='Last death save: '+injury.deathSaveResult;card.append(result);}}}
      host.append(card);
    });
  }
  function saveInjuries(){localStorage.setItem(characterKey,JSON.stringify(characterDraft));renderInjuries();}
  function rollDeathSave(injury,push=false){
    const strength=dieByRating[characterDraft.strength||'C']||8,stamina=dieByRating[characterDraft.stamina||'D']||6,maxPushes=characterDraft.type==='Replicant'?2:1;
    if(!push){injury.deathSaveDice=[{sides:strength,value:dieRoll(strength)},{sides:stamina,value:dieRoll(stamina)}];injury.deathSavePushes=0;}
    else{
      if(Number(characterDraft.healthCurrent||0)<=0||Number(characterDraft.resolveCurrent||0)<=0||(injury.deathSavePushes||0)>=maxPushes)return;
      const ones=injury.deathSaveDice.filter(d=>d.value===1).length,costKey=characterDraft.type==='Replicant'?'resolveCurrent':'healthCurrent',beforeCost=Number(characterDraft[costKey]||0);
      characterDraft[costKey]=String(Math.max(0,beforeCost-ones));
      injury.deathSaveDice.forEach(d=>{if(d.value!==1&&(d.value<6||(d.sides>=10&&d.value<10)))d.value=dieRoll(d.sides)});
      injury.deathSavePushes=(injury.deathSavePushes||0)+1;
      if(costKey==='resolveCurrent')checkStressBreak(beforeCost,Number(characterDraft.resolveCurrent||0));
      localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshPlayerDashboard();
    }
    const success=injury.deathSaveDice.some(d=>d.value>=6),diceText=injury.deathSaveDice.map(d=>'D'+d.sides+' '+d.value).join(' / ');
    injury.deathSaveResult=diceText+' · '+(success?'SUCCESS — survives; make another save when the listed interval passes.':'FAILURE — '+(injury.deathSavePushes>=maxPushes?'no pushes remain; character dies.':'may push if not Broken.'));
    injury.deathSaveFailed=!success;
    if(!success&&injury.deathSavePushes>=maxPushes)injury.status='dead';
    saveInjuries();
    const h=document.getElementById('injuryResult');if(h)h.textContent=injury.deathSaveResult;
  }
  document.getElementById('rollInjury')?.addEventListener('click',()=>{
    const type=document.getElementById('injuryType').value,die=document.getElementById('injuryDie').value,sides=Number(die.slice(1)),roll=dieRoll(sides),entry=injuryTables[type][Math.min(11,roll-1)];
    const instantDeath=entry[1]&&entry[2]==='—'&&entry[3]==='—';const record={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),type,die,roll,name:entry[0],lethal:entry[1],deathSave:entry[2],healing:entry[3],effect:entry[4],status:instantDeath?'dead':'active'};
    characterDraft[injuryKey].push(record);saveInjuries();
    const result=document.getElementById('injuryResult');result.textContent='D'+sides+' · '+roll+' — '+record.name+(record.lethal?' · LETHAL':'');
  });
  document.getElementById('rerollStressEffect')?.addEventListener('click',rerollCriticalStress);
  renderStressEffect();renderInjuries();
  if(characterDraft.resolveMax!==undefined&&characterDraft.resolveCurrent!==undefined&&Number(characterDraft.resolveCurrent)<=0&&!stressRoll)rollCriticalStress();
  function refreshConditionUI() {
    const health=Number(characterDraft.healthCurrent||0), healthMax=Number(characterDraft.healthMax||0);
    const resolve=Number(characterDraft.resolveCurrent||0), resolveMax=Number(characterDraft.resolveMax||0);
    const brokenHealth=health<=0, brokenResolve=resolve<=0;
    const state=document.getElementById('conditionState');
    if(state){
      state.classList.toggle('is-broken',brokenHealth||brokenResolve);
      state.textContent=characterDraft.permanentStress?'RETIRED · PERMANENT LOSS OF RESOLVE':brokenHealth&&brokenResolve?'BROKEN · DAMAGE & STRESS':brokenHealth?'BROKEN BY DAMAGE':brokenResolve?'BROKEN BY STRESS':'WITHIN OPERATIONAL LIMITS';
    }
    const h=document.getElementById('healthReadout'),r=document.getElementById('resolveReadout');
    if(h)h.textContent=health+' / '+healthMax;
    if(r)r.textContent=resolve+' / '+resolveMax;
    [['health',health,healthMax],['resolve',resolve,resolveMax]].forEach(([key,current,maximum])=>{
      const fill=document.getElementById(key+'Fill'),track=document.getElementById(key+'Track'),card=document.querySelector('.status-card-'+key);
      const percent=maximum>0?Math.max(0,Math.min(100,current/maximum*100)):0;
      if(fill)fill.style.width=percent+'%';
      if(track){track.setAttribute('aria-valuemax',String(maximum));track.setAttribute('aria-valuenow',String(Math.max(0,Math.min(maximum,current))));track.setAttribute('aria-valuetext',current+' of '+maximum);}
      if(card){card.classList.toggle('is-depleted',maximum>0&&current<=0);card.classList.toggle('is-low',maximum>0&&current/maximum<=.25);}
    });
    const recovery=document.getElementById('recoverySummary');
    if(recovery)recovery.textContent=(characterDraft.type==='Replicant'?'Replicant recovery: +2 Health':'Human recovery: +1 Health')+' and +1 Resolve per Shift of Downtime. Critical injuries are not automatically cleared.';
  }
  function refreshPlayerDashboard() {
    const get = key => characterDraft[key] || '';
    const name = document.querySelector('[data-dashboard="name"]');
    const type = document.querySelector('[data-dashboard="type"]');
    const health = document.querySelector('[data-dashboard="health"]');
    const resolve = document.querySelector('[data-dashboard="resolve"]');
    if (name) name.textContent = get('name') || 'UNNAMED RUNNER';
    if (type) type.textContent = (get('type') || 'HUMAN / REPLICANT').toUpperCase() + (get('archetype') ? ' · ' + get('archetype').toUpperCase() : '');
    if (health) health.textContent = (get('healthCurrent') || '—') + ' / ' + (get('healthMax') || '—');
    if (resolve) resolve.textContent = (get('resolveCurrent') || '—') + ' / ' + (get('resolveMax') || '—');
    ['health','resolve'].forEach(key => {
      const current = Number(get(key + 'Current'));
      const maximum = Number(get(key + 'Max'));
      const bar = document.querySelector('[data-vital-bar="' + key + '"]');
      const state = document.querySelector('[data-vital-state="' + key + '"]');
      const label = document.querySelector('[data-vital-label="' + key + '"]');
      if (bar) bar.style.width = maximum > 0 ? Math.max(0,Math.min(100,current / maximum * 100)) + '%' : '0%';
      if (state) state.classList.toggle('is-depleted', maximum > 0 && current <= 0);
      if (label) label.textContent = maximum > 0 && current <= 0 ? 'DEPLETED' : maximum > 0 && current / maximum <= .25 ? 'LOW' : 'OPERATIONAL';
    });
    refreshConditionUI();
  }
  document.querySelectorAll('[data-condition-change]').forEach(button=>button.addEventListener('click',()=>{
    const key=button.dataset.conditionChange,delta=Number(button.dataset.delta),max=Number(characterDraft[key==='healthCurrent'?'healthMax':'resolveMax']||0);
    const current=Number(characterDraft[key]||0);
    const previous=current;
    if(key==='resolveCurrent'&&delta>0&&current<max){
      const empathyDie=dieByRating[characterDraft.empathy||'C']||8,check=dieRoll(empathyDie),note=document.getElementById('recoverySummary');
      if(check===1){characterDraft.permanentResolveLoss+=1;characterDraft.resolveMax=String(Math.max(0,max-1));characterDraft.resolveCurrent=String(Math.min(current,Number(characterDraft.resolveMax)));if(Number(characterDraft.resolveMax)===0&&stressRoll){characterDraft.permanentStress=true;characterDraft.stressEffects=(characterDraft.stressEffects||'')+' · PERMANENT';}const maxField=document.querySelector('[data-character="resolveMax"]');if(maxField)maxField.value=characterDraft.resolveMax;if(note)note.textContent='Resolve recovery roll: D'+empathyDie+' = 1. The point is permanently lost; maximum Resolve reduced by 1.';}
      else{characterDraft[key]=String(Math.min(max,current+1));if(note)note.textContent='Resolve recovery roll: D'+empathyDie+' = '+check+'. Recover 1 Resolve.';if(current<=0&&Number(characterDraft[key])>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}}
    }else characterDraft[key]=String(Math.max(0,Math.min(max,current+delta)));
    if(key==='resolveCurrent')checkStressBreak(previous,Number(characterDraft[key]));
    const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=characterDraft[key];
    if(key==='resolveCurrent'&&Number(characterDraft[key])>0){const stressField=document.querySelector('[data-character="stressEffects"]');if(stressField)stressField.value=characterDraft.stressEffects||'';}
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshPlayerDashboard();
  }));
  document.getElementById('applyDowntime')?.addEventListener('click',()=>{
    const healthMax=Number(characterDraft.healthMax||0),resolveMax=Number(characterDraft.resolveMax||0);
    const healthGain=characterDraft.type==='Replicant'?2:1;
    characterDraft.healthCurrent=String(Math.min(healthMax,Number(characterDraft.healthCurrent||0)+healthGain));
    const previousResolve=Number(characterDraft.resolveCurrent||0);
    let resolveRecovery='No Resolve recovered.';
    if(previousResolve<resolveMax){
      const empathyDie=dieByRating[characterDraft.empathy||'C']||8,resolveCheck=dieRoll(empathyDie);
      if(resolveCheck===1){
        characterDraft.permanentResolveLoss+=1;
        characterDraft.resolveMax=String(Math.max(0,resolveMax-1));
        characterDraft.resolveCurrent=String(Math.min(previousResolve,Number(characterDraft.resolveMax)));
        resolveRecovery='Resolve recovery roll: D'+empathyDie+' = 1. The point is permanently lost; maximum Resolve reduced by 1.'+(Number(characterDraft.resolveMax)===0?' Your final Resolve point is gone: this critical stress effect is permanent and the character is retired.':'');
        if(Number(characterDraft.resolveMax)===0&&stressRoll){characterDraft.permanentStress=true;characterDraft.stressEffects=(characterDraft.stressEffects||'')+' · PERMANENT';}
      }else{
        characterDraft.resolveCurrent=String(Math.min(resolveMax,previousResolve+1));
        resolveRecovery='Resolve recovery roll: D'+empathyDie+' = '+resolveCheck+'. Recover 1 Resolve.';
        if(previousResolve<=0&&Number(characterDraft.resolveCurrent)>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}
      }
    }
    const h=document.querySelector('[data-character="healthCurrent"]'),r=document.querySelector('[data-character="resolveCurrent"]'),rm=document.querySelector('[data-character="resolveMax"]');
    if(h)h.value=characterDraft.healthCurrent;if(r)r.value=characterDraft.resolveCurrent;if(rm)rm.value=characterDraft.resolveMax;
    const stressField=document.querySelector('[data-character="stressEffects"]');if(stressField)stressField.value=characterDraft.stressEffects||'';
    const recoveryNote=document.getElementById('recoverySummary');if(recoveryNote)recoveryNote.textContent=(characterDraft.type==='Replicant'?'Replicant: +2 Health. ':'Human: +1 Health. ')+resolveRecovery;
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshPlayerDashboard();
  });
  const currencyDialog=document.getElementById('currencyDialog');
  const currencyDialogValue=document.getElementById('currencyDialogValue');
  let editingCurrencyKey='';
  function refreshCurrencyValues(){
    document.querySelectorAll('[data-edit-currency]').forEach(button=>{const key=button.dataset.editCurrency;button.textContent=String(Number(characterDraft[key]||0));});
    refreshUpgradeBadge();
  }
  document.querySelectorAll('[data-edit-currency]').forEach(button=>button.addEventListener('click',()=>{
    editingCurrencyKey=button.dataset.editCurrency;
    document.getElementById('currencyDialogTitle').textContent='Edit '+({'promotion points':'Promotion Points','humanity points':'Humanity Points','chinyen points':'Chinyen Points'}[editingCurrencyKey]||'Currency');
    currencyDialogValue.value=String(Number(characterDraft[editingCurrencyKey]||0));
    if(typeof currencyDialog.showModal==='function')currencyDialog.showModal();
  }));
  document.getElementById('decreaseCurrency')?.addEventListener('click',()=>{
    const current=Number(currencyDialogValue.value);
    currencyDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)-1));
    currencyDialogValue.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.getElementById('increaseCurrency')?.addEventListener('click',()=>{
    const current=Number(currencyDialogValue.value);
    currencyDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)+1));
    currencyDialogValue.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.getElementById('saveCurrency')?.addEventListener('click',()=>{
    const value=Number(currencyDialogValue.value);
    if(!Number.isInteger(value)||value<0){currencyDialogValue.focus();return;}
    characterDraft[editingCurrencyKey]=String(value);
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    refreshCurrencyValues();
    currencyDialog.close();
  });
  refreshCurrencyValues();
  const maximumDialog=document.getElementById('maximumDialog');
  const maximumDialogValue=document.getElementById('maximumDialogValue');
  let editingMaximumKey='health';
  document.querySelectorAll('[data-edit-maximum]').forEach(button=>button.addEventListener('click',()=>{
    editingMaximumKey=button.dataset.editMaximum;
    const label=editingMaximumKey==='health'?'Health':'Resolve';
    document.getElementById('maximumDialogTitle').textContent='Maximum '+label;
    maximumDialogValue.value=characterDraft[editingMaximumKey+'Max']??'0';
    if(typeof maximumDialog.showModal==='function')maximumDialog.showModal();
  }));
  document.getElementById('decreaseMaximum')?.addEventListener('click',()=>{
    const current=Number(maximumDialogValue.value);
    maximumDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)-1));
  });
  document.getElementById('increaseMaximum')?.addEventListener('click',()=>{
    const current=Number(maximumDialogValue.value);
    maximumDialogValue.value=String(Math.max(0,(Number.isFinite(current)?current:0)+1));
  });
  document.getElementById('saveMaximum')?.addEventListener('click',()=>{
    const value=Number(maximumDialogValue.value);
    if(!Number.isInteger(value)||value<0){maximumDialogValue.focus();return;}
    const key=editingMaximumKey+'Max';
    characterDraft[key+'Override']=value;
    characterDraft[key]=String(value);
    characterDraft[editingMaximumKey+'Current']=String(Math.min(Number(characterDraft[editingMaximumKey+'Current']||0),value));
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    refreshConditionUI();
    refreshPlayerDashboard();
    maximumDialog.close();
  });
  document.querySelectorAll('[data-character]').forEach(field => field.addEventListener('input', () => { if(field.dataset.character==='resolveCurrent'){const previous=Number(field.dataset.previousValue??characterDraft.resolveCurrent??0),current=Number(field.value||0);checkStressBreak(previous,current);if(previous<=0&&current>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}} field.dataset.previousValue=field.value; refreshCharacterCalculations(); refreshPlayerDashboard(); }));
  document.querySelector('[data-character="type"]')?.addEventListener('change', () => { refreshExperienceOptions(); refreshArchetypes(); refreshCharacterCalculations(); });
  yearSelect?.addEventListener('change', () => { characterDraft.years = yearSelect.value; applyStartingBaselines(); refreshCharacterCalculations(); });
  refreshExperienceOptions();
  applyStartingBaselines();
  refreshCharacterCalculations();
  refreshLifecycleUI();
  refreshPlayerDashboard();

  // Rulebook-backed specialties, archetype gear suggestions and equipment lists.
  const specialtyOptions = ['Bodyguard','Cashflow','Controlled','Counselor','Fast Reflexes','Gearhead','Gutter Rat','Hardened','Hip Flask','Insider','Interrogator','Kickbacks','Killer','Married to the Job','Martial Arts','Merciful','Musician','Origami','People Person','Protected','Scientist','Smokes','Sniper','Sycophant','Tough'];
  const archetypeGear = { Analyst:"Surgeon's Field Kit", Cityspeaker:"Soviet Happy", Doxie:".357 Subcompact", Enforcer:"Ender Assault Rifle", Fixer:"Premium clothes", Inspector:"PK-D M1887 20 Gauge", Skimmer:"" };
  const weaponData = {
    'PK-D 5223 Blaster': {damage:'—',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'1',notes:'The platform uses interchangeable ammunition profiles; see the three .44 Caseless, Sonic Round and .222 Rifle Round entries.'},
    'PK-D FKM890 Blaster': {damage:'—',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'2',notes:'Rechargeable platform. Use the Sonic Round or Sonic Blast profiles for its ammunition.'},
    '.357 Subcompact': {damage:'1',crit:'D8',type:'Piercing',min:'Engaged',max:'Short',availability:'Standard',cost:'1',notes:'Four-shot capacity. Requires an OBSERVATION roll to spot.'},
    '.357 Magnum': {damage:'2',crit:'D10',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'1'},
    'PK-D M1887 20 Gauge': {damage:'3',crit:'D10',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'2',notes:'Lever-action shotgun; 5 + 1 round capacity.'},
    'Ender Scope Rifle': {damage:'2',crit:'D12',type:'Piercing',min:'Medium',max:'Extreme',availability:'Premium',cost:'2',notes:'Lever-action rifle; optional detachable silencer.'},
    'Ender Assault Rifle': {damage:'2',crit:'D10',type:'Piercing',min:'Medium',max:'Long',availability:'Premium',cost:'3',notes:'30-round magazine; capable of fully automatic fire.'},
    'PK-D 5223 Blaster · .44 Caseless': {damage:'2',crit:'D12',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'1',notes:'Standard five-shot cylinder ammunition.'},
    'PK-D 5223 Blaster · Sonic Round': {damage:'1',crit:'D6',type:'Crushing',min:'Short',max:'Medium',availability:'Standard',cost:'1',notes:'Non-lethal sonic ammunition.'},
    'PK-D 5223 Blaster · .222 Rifle Round': {damage:'2',crit:'D10',type:'Piercing',min:'Medium',max:'Long',availability:'Standard',cost:'1',notes:'Requires the PK-D long-range barrel.'},
    'PK-D FKM890 · Sonic Round': {damage:'1',crit:'D6',type:'Crushing',min:'Short',max:'Long',availability:'Standard',cost:'2',notes:'Rechargeable sonic ammunition.'},
    'PK-D FKM890 · Sonic Blast': {damage:'2',crit:'D10',type:'Crushing',min:'Short',max:'Medium',availability:'Standard',cost:'2',notes:'Fires both barrels with stopping force.'},
    'Unarmed': {damage:'1',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'—',cost:'—'},
    'Blunt Object': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Incidental',cost:'—',notes:'One use only.'},
    'Police Truncheon': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Standard',cost:'1'},
    'Folding Knife': {damage:'1',crit:'D8',type:'Piercing',min:'—',max:'—',availability:'Incidental',cost:'—',notes:'Requires an OBSERVATION roll to spot.'},
    'Survival Knife': {damage:'1',crit:'D10',type:'Piercing',min:'—',max:'—',availability:'Standard',cost:'1'},
    'Brass Knuckles': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Requires an OBSERVATION roll to spot.'},
    'Pepper Spray': {damage:'1',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Cannot inflict a critical injury.'}
  };
  const weaponOptions = Object.keys(weaponData);
  const armorData = {
    'Police Heavy Duty Street Gear': {rating:'B',effect:'Disadvantage to wearer’s MOBILITY, STEALTH, OBSERVATION, CONNECTIONS and MANIPULATION.',availability:'Premium',cost:'2'},
    'Police Undershirt Armor': {rating:'C',effect:'Disadvantage to wearer’s MOBILITY and STEALTH.',availability:'Standard',cost:'1'},
    'Police Multi-Tool Bracer': {rating:'D',effect:'Includes tools and folding knife. Disadvantage to wearer’s STEALTH.',availability:'Standard',cost:'1'},
  };
  const gearData = {
    'Badge': 'Individualized, scannable identification. Blade Runners must carry and present it when interacting with the public in service of the law.',
    'Knowledge Integration Assistant': 'Personal data manager linked to the LAPD Mainframe; includes bioscanner, Esper-enabled audio/video recorder and encrypted precinct communications.',
    'Detective Special Spinner': 'Police vehicle assigned as standard issue equipment.',
    'Voight-Kampff Machine': 'Portable device used to administer an Empathy Test by monitoring involuntary biological responses.',
    'Baseline Test Machine': 'Machine used for the Post-Traumatic Baseline Test required of Replicant Blade Runners.',
    'Police Heavy Duty Street Gear': 'Heavy protective street gear. Armor rating B.',
    'Police Undershirt Armor': 'Concealable protective layer. Armor rating C.',
    'Police Multi-Tool Bracer': 'Protective bracer with tools and folding knife. Armor rating D.',
    'Police Shield': 'Disadvantage to close combat and ranged attacks from the front. Disadvantage to wearer’s MOBILITY, STEALTH, CONNECTIONS and MANIPULATION.',
    'Police Shield': 'Protective shield; imposes the listed movement, stealth, social and attack disadvantages.',
    'Zip Ties': 'One action to apply. A FORCE roll is required to break free.',
    'Standard Handcuffs': 'One action to apply. A FORCE roll with disadvantage is required to break free.',
    'Grenade': 'Blast effect C. Can be thrown up to MEDIUM range; explosion causes piercing damage.',
    'Explosive': 'Blast effect A–C. Cannot be thrown; explosion causes piercing damage.',
    'Tear Gas Grenade': 'Can be thrown up to MEDIUM range. Everyone in the zone rolls STAMINA (no action) or loses their action. Lingers D6 Rounds.',
    'Flash-Bang Grenade': 'Can be thrown up to MEDIUM range. Everyone in the zone rolls OBSERVATION (no action) or loses their next turn.',
    'Sonic Grenade': 'Blast effect C. Can be thrown up to MEDIUM range; explosion causes crushing damage.',
    'Sonic Charge': 'Blast effect B. Cannot be thrown; explosion causes crushing damage.',
    'Glue Medical Adhesive': 'Gives advantage to a MEDICAL AID roll for first aid on a Broken individual.',
    'MedChecker Kiosk': 'Heals one point of Health and Resolve, even outside Downtime. One use per Shift.',
    'Surgeon’s Field Kit': 'Gives advantage to a MEDICAL AID roll to stabilize a lethal critical injury.',
    'Regular Medical Procedure': 'MEDICAL AID roll with attribute and skill level B, with advantage, to stabilize a lethal critical injury.',
    'Emergency Medical Procedure': 'MEDICAL AID roll with attribute and skill level A, with advantage, to stabilize a lethal critical injury.',
    'Instant Fix': 'Health pill, decontamination pill and painkiller. Immediately heals one point of Health; one use per Shift.',
    'Soviet Happy': 'Happy pills. Immediately heals one point of Resolve; one use per Shift.',
    'Ko-Kuma': 'Energy drink.',
    'Experience': 'Light narcotic.',
    'ZLLSH': 'Hard narcotic. No skill rolls can be made for a Shift after use.',
    'Premium clothes': 'Non-standard clothing selected as favored gear; no additional mechanical effect is specified in the equipment table.'
  };
  const additionalGearOptions = Object.keys(gearData);
  function populatePicker(id, values) {
    const select=document.getElementById(id); if(!select)return;
    const first=select.options[0];select.replaceChildren(first);
    values.filter(Boolean).forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option);});
  }
  if(typeof characterDraft.specialties==='string')characterDraft.specialties=characterDraft.specialties.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);
  if(!Array.isArray(characterDraft.specialties))characterDraft.specialties=[];
  if(typeof characterDraft.additionalGear==='string')characterDraft.additionalGear=characterDraft.additionalGear.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);
  if(!Array.isArray(characterDraft.additionalGear))characterDraft.additionalGear=[];
  if(typeof characterDraft.weaponsList==='string')characterDraft.weaponsList=characterDraft.weaponsList.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);
  if(!Array.isArray(characterDraft.weaponsList))characterDraft.weaponsList=[];
  if(!Array.isArray(characterDraft.equippedWeapons))characterDraft.equippedWeapons=[];
  characterDraft.armorEquipped=!!characterDraft.armorEquipped;
  if(!Array.isArray(characterDraft.standardGear))characterDraft.standardGear=['Badge','PK-D Blaster','Knowledge Integration Assistant','Detective Special Spinner'];
  populatePicker('specialtyPicker',specialtyOptions);populatePicker('gearPicker',additionalGearOptions);populatePicker('weaponPicker',weaponOptions);populatePicker('armorPicker',Object.keys(armorData));
  function refreshFavoredGear(){
    const archetype=characterDraft.archetype||'',suggestion=archetypeGear[archetype]||'',select=document.getElementById('favoredGearSelect');if(!select)return;
    populatePicker('favoredGearSelect',[...new Set([suggestion,'Surgeon’s Field Kit','Soviet Happy','.357 Subcompact','Ender Assault Rifle','Premium clothes','PK-D M1887 20 Gauge'].filter(Boolean))]);
    if(characterDraft.favoredGear&&!([...select.options].some(o=>o.value===characterDraft.favoredGear))){const option=document.createElement('option');option.value=characterDraft.favoredGear;option.textContent=characterDraft.favoredGear;select.append(option);}
    select.value=characterDraft.favoredGear||'';
  }
  function detailLine(label,value){const span=document.createElement('span');span.className='equipment-detail';span.textContent=label+' · '+value;return span;}
  function renderSelectionList(id,key,emptyText){
    const list=document.getElementById(id);if(!list)return;list.replaceChildren();const values=characterDraft[key]||[];
    if(!values.length){const p=document.createElement('p');p.className='muted';p.textContent=emptyText;list.append(p);return;}
    values.forEach((value,index)=>{
      const card=document.createElement('article');card.className='equipment-entry';
      const head=document.createElement('div');head.className='selection-row';
      const label=document.createElement('strong');label.textContent=value;
      const actions=document.createElement('div');actions.className='equipment-entry-actions';
      if(key==='weaponsList'){
        const equip=document.createElement('button');equip.type='button';equip.className='outline-button equip-toggle';equip.textContent=characterDraft.equippedWeapons.includes(value)?'UNEQUIP':'EQUIP';
        equip.addEventListener('click',()=>{const owned=characterDraft.equippedWeapons||[];characterDraft.equippedWeapons=owned.includes(value)?owned.filter(item=>item!==value):[...owned,value];persistCharacterDraft();renderSelectionList(id,key,emptyText);refreshInventorySummary();});
        actions.append(equip);
      }
      const remove=document.createElement('button');remove.type='button';remove.className='outline-button';remove.textContent='REMOVE';
      remove.addEventListener('click',()=>{characterDraft[key].splice(index,1);characterDraft.equippedWeapons=(characterDraft.equippedWeapons||[]).filter(item=>item!==value);persistCharacterDraft();renderSelectionList(id,key,emptyText);refreshCharacterCalculations();refreshInventorySummary();});
      actions.append(remove);head.append(label,actions);card.append(head);
      const details=document.createElement('div');details.className='equipment-details';
      if(key==='weaponsList'&&weaponData[value]){
        const d=weaponData[value];
        [['DAMAGE',d.damage],['CRIT DIE',d.crit],['TYPE',d.type],['MIN RANGE',d.min],['MAX RANGE',d.max],['AVAILABILITY',d.availability],['COST',d.cost]].forEach(([k,v])=>details.append(detailLine(k,v)));
        if(d.notes)details.append(detailLine('NOTES',d.notes));
      } else if(key==='additionalGear'&&gearData[value]) details.textContent=gearData[value];
      card.append(details);list.append(card);
    });
  }
  function refreshInventorySummary(){
    const host=document.getElementById('inventoryGrid'),count=document.getElementById('inventoryItemCount');
    if(!host)return;
    host.replaceChildren();
    const groups=[
      ['FAVORED',characterDraft.favoredGear?[characterDraft.favoredGear]:[]],
      ['STANDARD ISSUE',(characterDraft.standardGear||[]).filter(name=>!['PK-D Blaster','.357 Subcompact'].includes(name))],
      ['ARMOR',characterDraft.armor?[characterDraft.armor]:[]],
      ['WEAPONS',[...(characterDraft.standardGear||[]).filter(name=>['PK-D Blaster','.357 Subcompact'].includes(name)),...(characterDraft.weaponsList||[])]],
      ['GEAR',(characterDraft.additionalGear||[])]
    ];
    const items=groups.flatMap(([category,names])=>names.map(name=>({category,name})));
    const total=items.length;
    if(count)count.textContent=total+' '+(total===1?'ITEM':'ITEMS');
    items.forEach(({category,name})=>{
      const card=document.createElement('article');card.className='inventory-item';
      card.dataset.category=category;card.dataset.itemName=name;
      const equipped=category==='WEAPONS'?characterDraft.equippedWeapons.includes(name):category==='ARMOR'&&characterDraft.armorEquipped;
      card.classList.toggle('is-equipped',!!equipped);
      const info=document.createElement('div');info.className='inventory-item-info';
      const type=document.createElement('small');type.textContent=category;
      const title=document.createElement('strong');title.textContent=name;
      info.append(type,title);card.append(info);host.append(card);
    });
    if(!total){const empty=document.createElement('p');empty.className='inventory-empty';empty.textContent='No equipment selected yet. Add items using the sections below.';host.append(empty);}
  }
  function refreshArmorDetails(){
    const name=characterDraft.armor||'',data=armorData[name],rating=document.querySelector('[data-character="armorRating"]'),details=document.getElementById('armorDetails');
    if(rating)rating.value=data?.rating||'';
    if(details){details.textContent='';if(data){const p=document.createElement('p');p.textContent=data.effect;details.append(p);const meta=document.createElement('p');meta.className='equipment-detail';meta.textContent='AVAILABILITY · '+data.availability+'  /  COST · '+data.cost;details.append(meta);}}
  }
  function addSelected(id,key,listId,emptyText){
    const select=document.getElementById(id),value=select?.value;if(!value)return;
    if(key==='specialties'){
      const count=characterDraft.specialties.filter(item=>item===value).length;
      if(count>0&&!['Hardened','Tough'].includes(value))return;
      if(count>=3)return;
    } else if(characterDraft[key].includes(value))return;
    characterDraft[key].push(value);
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));select.value='';renderSelectionList(listId,key,emptyText);refreshCharacterCalculations();refreshInventorySummary();
  }
  document.getElementById('addSpecialty')?.addEventListener('click',()=>{
    if(characterDraft.lifecycle==='active'){
      const select=document.getElementById('specialtyPicker'),value=select?.value,points=Number(characterDraft['promotion points']||0);
      if(!value)return;
      if(points<5){if(specialtyMessage)specialtyMessage.textContent='A new specialty costs 5 Promotion Points and one Shift at the LAPD Training Grounds.';return;}
      const count=(characterDraft.specialties||[]).filter(item=>item===value).length;
      if(count>0&&!['Hardened','Tough'].includes(value)){if(specialtyMessage)specialtyMessage.textContent='This specialty can only be selected once.';return;}if(count>=3){if(specialtyMessage)specialtyMessage.textContent='This specialty has reached its maximum of three selections.';return;}
      characterDraft.specialties.push(value);characterDraft['promotion points']=String(points-5);
      characterDraft.advancementHistory=Array.isArray(characterDraft.advancementHistory)?characterDraft.advancementHistory:[];
      characterDraft.advancementHistory.push({type:'specialty',specialty:value,cost:5,shift:'LAPD Training Grounds',date:new Date().toISOString()});
      localStorage.setItem(characterKey,JSON.stringify(characterDraft));select.value='';
      renderSelectionList('specialtyList','specialties','No specialties selected.');refreshCharacterCalculations();
      refreshCurrencyValues();
      if(specialtyMessage)specialtyMessage.textContent=value+' learned. 5 Promotion Points spent; record one Shift at the LAPD Training Grounds.';
      return;
    }
    if(specialtyMessage)specialtyMessage.textContent='';
    addSelected('specialtyPicker','specialties','specialtyList','No specialties selected.');
  });
  document.getElementById('addGear')?.addEventListener('click',()=>addSelected('gearPicker','additionalGear','gearList','No additional gear recorded.'));
  document.getElementById('addWeapon')?.addEventListener('click',()=>addSelected('weaponPicker','weaponsList','weaponList','No additional weapons recorded.'));
  document.querySelectorAll('[data-standard-gear]').forEach(field=>{field.checked=characterDraft.standardGear.includes(field.dataset.standardGear);field.addEventListener('change',()=>{const value=field.dataset.standardGear;if(field.checked&&!characterDraft.standardGear.includes(value))characterDraft.standardGear.push(value);if(!field.checked)characterDraft.standardGear=characterDraft.standardGear.filter(item=>item!==value);persistCharacterDraft();refreshInventorySummary();});});
  const standardSidearmPicker=document.getElementById('standardSidearmPicker');
  if(standardSidearmPicker){
    const existingSidearm=characterDraft.standardGear.find(item=>['PK-D Blaster','.357 Subcompact'].includes(item))||'';
    standardSidearmPicker.value=existingSidearm;
    standardSidearmPicker.addEventListener('change',()=>{
      const previous=characterDraft.standardGear.find(item=>['PK-D Blaster','.357 Subcompact'].includes(item))||'';
      characterDraft.standardGear=characterDraft.standardGear.filter(item=>!['PK-D Blaster','.357 Subcompact'].includes(item));
      if(standardSidearmPicker.value)characterDraft.standardGear.push(standardSidearmPicker.value);
      if(previous&&previous!==standardSidearmPicker.value)characterDraft.equippedWeapons=(characterDraft.equippedWeapons||[]).filter(item=>item!==previous);
      persistCharacterDraft();refreshStandardGearDetails();refreshInventorySummary();
    });
  }
  function refreshStandardGearDetails(){
    const host=document.getElementById('standardGearDetails');if(!host)return;host.replaceChildren();
    const sidearm=document.getElementById('standardSidearmPicker')?.value||characterDraft.standardGear.find(item=>['PK-D Blaster','.357 Subcompact'].includes(item))||'';
    if(sidearm){
      const title=document.createElement('strong');title.textContent=sidearm;host.append(title);
      const equip=document.createElement('button');equip.type='button';equip.className='outline-button equip-toggle';equip.textContent=characterDraft.equippedWeapons.includes(sidearm)?'UNEQUIP':'EQUIP';
      equip.addEventListener('click',()=>{characterDraft.equippedWeapons=characterDraft.equippedWeapons.includes(sidearm)?characterDraft.equippedWeapons.filter(item=>item!==sidearm):[...characterDraft.equippedWeapons,sidearm];persistCharacterDraft();refreshStandardGearDetails();refreshInventorySummary();});
      host.append(equip);
      if(sidearm==='.357 Subcompact'){
        const d=weaponData[sidearm];host.append(detailLine('DAMAGE',d.damage),detailLine('CRIT DIE',d.crit),detailLine('TYPE',d.type),detailLine('RANGE',d.min+'–'+d.max),detailLine('AVAILABILITY',d.availability),detailLine('COST',d.cost));
        if(d.notes)host.append(detailLine('NOTES',d.notes));
      } else {
        host.append(detailLine('PLATFORM','Standard issue blaster; weapon profile depends on ammunition.'));
        ['PK-D 5223 Blaster · .44 Caseless','PK-D 5223 Blaster · Sonic Round','PK-D 5223 Blaster · .222 Rifle Round'].forEach(name=>{
          const d=weaponData[name];const line=document.createElement('p');line.textContent=name+' — Damage '+d.damage+' · Crit '+d.crit+' · '+d.type+' · '+d.min+'–'+d.max+' range';host.append(line);
        });
      }
    }
  }
  document.querySelectorAll('[data-standard-gear]').forEach(field=>field.addEventListener('change',refreshStandardGearDetails));

  document.querySelector('[data-character="archetype"]')?.addEventListener('change',()=>{characterDraft.archetype=document.querySelector('[data-character="archetype"]').value;refreshFavoredGear();});
  document.querySelector('[data-character="type"]')?.addEventListener('change',refreshFavoredGear);
  document.querySelector('[data-character="favoredGear"]')?.addEventListener('change',()=>{characterDraft.favoredGear=document.querySelector('[data-character="favoredGear"]').value;localStorage.setItem(characterKey,JSON.stringify(characterDraft));refreshInventorySummary();});
  function refreshArmorEquipControl(){
    const host=document.getElementById('armorDetails');if(!host)return;
    host.querySelectorAll('.armor-equip-toggle').forEach(button=>button.remove());
    if(!characterDraft.armor)return;
    const button=document.createElement('button');button.type='button';button.className='outline-button equip-toggle armor-equip-toggle';button.textContent=characterDraft.armorEquipped?'UNEQUIP ARMOUR':'EQUIP ARMOUR';
    button.addEventListener('click',()=>{characterDraft.armorEquipped=!characterDraft.armorEquipped;persistCharacterDraft();refreshArmorEquipControl();refreshInventorySummary();});
    host.append(button);
  }
  document.querySelector('[data-character="armor"]')?.addEventListener('change',()=>{characterDraft.armor=document.querySelector('[data-character="armor"]').value;characterDraft.armorEquipped=false;refreshArmorDetails();refreshArmorEquipControl();refreshInventorySummary();});
  renderSelectionList('specialtyList','specialties','No specialties selected.');renderSelectionList('gearList','additionalGear','No additional gear recorded.');renderSelectionList('weaponList','weaponsList','No additional weapons recorded.');refreshFavoredGear();refreshArmorDetails();refreshArmorEquipControl();refreshStandardGearDetails();refreshCharacterCalculations();refreshInventorySummary();

  // Player skill roller, following Core Rulebook Base Dice and pushing rules.
  const dieByRating={A:12,B:10,C:8,D:6};
  const skillAttribute={'close combat':'strength','force':'strength','stamina':'strength','firearms':'agility','mobility':'agility','stealth':'agility','medical aid':'intelligence','observation':'intelligence','tech':'intelligence','connections':'empathy','manipulation':'empathy','insight':'empathy'};
  const rollKey='br-player-roll-history';
  let rollHistory=[];try{rollHistory=JSON.parse(localStorage.getItem(rollKey)||'[]')}catch(_){rollHistory=[]}
  let activeRoll=null;
  const rollSkill=document.getElementById('rollSkill'),rollModifier=document.getElementById('rollModifier'),rollPreview=document.getElementById('rollPoolPreview'),rollResult=document.getElementById('rollResult'),pushButton=document.getElementById('pushDice');
  const rollName=s=>s.replace(/\b\w/g,c=>c.toUpperCase());
  function poolRatings(){
    const skill=rollSkill?.value||'close combat',skillRating=characterDraft[skill]||'D';
    const attribute=skillAttribute[skill],attributeRating=skill==='driving'?(document.getElementById('vehicleDie')?.value||'C'):(characterDraft[attribute]||'C');
    return {skill,skillRating,attribute,attributeRating,skillDie:dieByRating[skillRating]||6,attributeDie:dieByRating[attributeRating]||8};
  }
  const rollWeaponControls=document.getElementById('rollWeaponControls');
  const rollWeaponSelect=document.getElementById('rollWeapon');
  const rollWeaponRange=document.getElementById('rollWeaponRange');
  const rollWeaponStats=document.getElementById('rollWeaponStats');
  const rangeOrder=['Engaged','Short','Medium','Long','Extreme'];
  function equippedWeaponChoices(skill){
    const names=[...(characterDraft.standardGear||[]).filter(name=>['PK-D Blaster','.357 Subcompact'].includes(name)),...(characterDraft.weaponsList||[])].filter(name=>(characterDraft.equippedWeapons||[]).includes(name)&&weaponData[name]&&weaponData[name].damage!=='—');
    return names.filter(name=>skill==='firearms'?weaponData[name].max!=='—':weaponData[name].max==='—');
  }
  function refreshRollWeapon(){
    if(!rollWeaponControls||!rollWeaponSelect)return;
    const skill=rollSkill?.value||'close combat';
    const choices=['firearms','close combat'].includes(skill)?equippedWeaponChoices(skill):[];
    rollWeaponControls.hidden=!choices.length;
    rollWeaponSelect.replaceChildren();
    choices.forEach(name=>rollWeaponSelect.append(new Option(name,name)));
    if(choices.includes(characterDraft.lastRollWeapon))rollWeaponSelect.value=characterDraft.lastRollWeapon;
    else if(choices.length)rollWeaponSelect.value=choices[0];
    refreshRollWeaponStats();
  }
  function refreshRollWeaponStats(){
    if(!rollWeaponStats||!rollWeaponSelect)return;
    const name=rollWeaponSelect.value,d=weaponData[name];
    rollWeaponStats.replaceChildren();
    if(!d)return;
    [['DAMAGE',d.damage],['CRIT DIE',d.crit],['TYPE',d.type],['RANGE',d.min+'–'+d.max]].forEach(([label,value])=>{
      const item=document.createElement('span');item.textContent=label+' · '+value;rollWeaponStats.append(item);
    });
  }
  function refreshRollPreview(){
    if(!rollPreview)return;
    const p=poolRatings(),vehicle= p.skill==='driving';
    const wrap=document.getElementById('vehicleDieWrap');if(wrap)wrap.hidden=!vehicle;
    rollPreview.textContent=(vehicle?'VEHICLE MANEUVERABILITY':'ATTRIBUTE '+p.attribute.toUpperCase())+' D'+p.attributeDie+'  +  '+rollName(p.skill)+' D'+p.skillDie;
    refreshRollWeapon();
  }
  function dieRoll(sides){return Math.floor(Math.random()*sides)+1}
  function successes(dice){return dice.reduce((n,d)=>n+(d.value>=10?2:d.value>=6?1:0),0)}
  function renderRollResult(){
    if(!activeRoll||!rollResult)return;
    rollResult.replaceChildren();
    const label=document.createElement('span');label.className='data-label';label.textContent='ROLL '+(activeRoll.pushes?'AFTER PUSH':'RESULT');
    const title=document.createElement('strong');title.className='roll-total';title.textContent=successes(activeRoll.dice)+' SUCCESS'+(successes(activeRoll.dice)===1?'':'ES');
    const dice=document.createElement('div');dice.className='roll-dice';
    activeRoll.dice.forEach(d=>{const chip=document.createElement('span');chip.className='roll-die'+(d.value===1?' is-one':d.value>=6?' is-success':'');chip.textContent='D'+d.sides+' · '+d.value;dice.append(chip)});
    const summary=document.createElement('p');summary.textContent=successes(activeRoll.dice)>=1?(successes(activeRoll.dice)>=2?'Critical success — two or more successes.':'Success.'):'Failure — no successes.';
    const cost=document.createElement('p');cost.className='roll-cost';cost.textContent=activeRoll.pushes?(activeRoll.costType==='manual'?'Driving push: resolve vehicle consequences with the Game Runner.':'Push cost applied: '+activeRoll.cost+' '+activeRoll.costType+'.'):'';
    rollResult.append(label,title,dice,summary,cost);
    if(activeRoll.weapon){const weapon=document.createElement('p');weapon.className='roll-weapon-outcome';weapon.textContent=activeRoll.weapon.name+' · DAMAGE '+activeRoll.weapon.damage+' · CRIT '+activeRoll.weapon.crit+' · '+activeRoll.weapon.type+' · '+activeRoll.weapon.range+' RANGE'+(activeRoll.weapon.outOfRange?' · DISADVANTAGE: BEYOND MAX RANGE':'');rollResult.append(weapon);}
    pushButton.disabled=!activeRoll.canPush||activeRoll.pushes>=activeRoll.maxPushes||!activeRoll.dice.some(d=>d.value!==1&&(d.value<6||((d.sides>=10)&&d.value<10)));
    pushButton.textContent=activeRoll.pushes>=activeRoll.maxPushes?'PUSH LIMIT REACHED':'PUSH ROLL';
  }
  function renderRollHistory(){
    const host=document.getElementById('rollHistory');if(!host)return;host.replaceChildren();
    if(!rollHistory.length){const p=document.createElement('p');p.className='muted';p.textContent='No rolls recorded.';host.append(p);return;}
    rollHistory.slice(0,10).forEach(item=>{const row=document.createElement('div');row.className='roll-history-row';const left=document.createElement('span');left.textContent=item.skill+' · '+item.dice;const right=document.createElement('strong');right.textContent=item.successes+' SUCCESS'+(item.successes===1?'':'ES');row.append(left,right);host.append(row)});
  }
  function saveRollHistory(){
    if(!activeRoll)return;
    rollHistory.unshift({skill:rollName(activeRoll.skill),dice:activeRoll.dice.map(d=>'D'+d.sides+':'+d.value).join(' / '),successes:successes(activeRoll.dice),at:Date.now()});
    rollHistory=rollHistory.slice(0,10);localStorage.setItem(rollKey,JSON.stringify(rollHistory));renderRollHistory();
  }
  function rollCondition(){
    const activeInjuries=(characterDraft.injuryRecords||[]).filter(item=>item.status!=='healed'&&item.status!=='dead');
    const skill=(rollSkill?.value||'close combat').toLowerCase();
    const skillNames={'close combat':'close combat','medical aid':'medical aid','firearms':'firearms','observation':'observation','mobility':'mobility','stamina':'stamina','tech':'tech','manipulation':'manipulation'};
    const injuryPenalty=activeInjuries.some(injury=>{
      const effect=(injury.effect||'').toLowerCase();
      return effect.includes('disadvantage to all '+skill+' rolls')||effect.includes('disadvantage to '+skillNames[skill])||(effect.includes('disadvantage to ')&&effect.includes(skillNames[skill]));
    });
    const stressName=(stressRoll?.name||'').toLowerCase();
    const blocked=['to live in fear','too bad she won’t live','no choice, pal','twice as quit','time to die','more human than human','i’ve seen things'];
    const stressBlocked=blocked.includes(stressName);
    const shakes=stressName==='shakes? me too';
    return {injuryPenalty,stressBlocked,shakes};
  }
  function rollInitial(){
    const p=poolRatings(),conditions=rollCondition();
    let advantages=(rollModifier.value==='advantage'?1:0)+(specialtySelect?.value?1:0);
    let disadvantages=(rollModifier.value==='disadvantage'?1:0)+(conditions.injuryPenalty||conditions.shakes?1:0);
    const selectedWeapon=rollWeaponControls&&!rollWeaponControls.hidden?weaponData[rollWeaponSelect?.value]:null;
    const selectedWeaponName=rollWeaponSelect?.value||'';
    const selectedRange=rollWeaponRange?.value||'Engaged';
    const maxRangeIndex=selectedWeapon?rangeOrder.indexOf(selectedWeapon.max):-1;
    const outOfRange=!!selectedWeapon&&maxRangeIndex>=0&&rangeOrder.indexOf(selectedRange)>maxRangeIndex;
    if(outOfRange)disadvantages++;
    const modifier=advantages>disadvantages?'advantage':disadvantages>advantages?'disadvantage':'normal';
    let dice=[{sides:p.attributeDie,kind:'attribute'},{sides:p.skillDie,kind:'skill'}];
    if(modifier==='advantage')dice.push({sides:Math.min(p.attributeDie,p.skillDie),kind:'advantage'});
    if(modifier==='disadvantage')dice.splice(p.attributeDie<=p.skillDie?0:1,1);
    dice=dice.map(d=>({...d,value:dieRoll(d.sides)}));
    const type=p.skill==='driving'?'manual':characterDraft.type==='Replicant'?'stress':(p.attribute==='strength'||p.attribute==='agility'?'damage':'stress');
    activeRoll={skill:p.skill,dice,pushes:0,maxPushes:conditions.shakes?0:(characterDraft.type==='Replicant'?2:1),costType:type,cost:0,attribute:p.attribute,canPush:!conditions.shakes,weapon:selectedWeapon?{name:selectedWeaponName,...selectedWeapon,range:selectedRange,outOfRange}:null};
    renderRollResult();saveRollHistory();
  }
  function pushActiveRoll(){
    if(!activeRoll||activeRoll.pushes>=activeRoll.maxPushes)return;
    const ones=activeRoll.dice.filter(d=>d.value===1).length;
    const cost=ones;
    if(cost&&activeRoll.costType!=='manual'){
      const key=activeRoll.costType==='damage'?'healthCurrent':'resolveCurrent',maxKey=activeRoll.costType==='damage'?'healthMax':'resolveMax';
      const max=Number(characterDraft[maxKey]||0),current=Number(characterDraft[key]||0);
      characterDraft[key]=String(Math.max(0,current-cost));
      if(key==='resolveCurrent')checkStressBreak(current,Number(characterDraft[key]));
      const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=characterDraft[key];
      localStorage.setItem(characterKey,JSON.stringify(characterDraft));
      refreshPlayerDashboard();
    }
    activeRoll.dice.forEach(d=>{
      if(d.value===1)return;
      if(d.value>=6&&!(d.sides>=10&&d.value<10))return;
      d.value=dieRoll(d.sides);
    });
    activeRoll.pushes++;activeRoll.cost+=cost;
    renderRollResult();saveRollHistory();
  }
  const specialtyAdvantages={
    'Martial Arts':{skills:['close combat'],description:'Unarmed close combat'},
    'Musician':{skills:['manipulation'],description:'Singing or playing an instrument'},
    'Scientist':{skills:['tech','medical aid'],description:'Natural-science assessment'},
    'Sniper':{skills:['firearms'],description:'Single shot at Long range or more from a hidden position'},
    'Interrogator':{skills:['manipulation'],description:'Extracting information from a prisoner or court witness'},
    'Insider':{skills:['connections'],description:'Acquiring LAPD gear or resources'},
    'Kickbacks':{skills:['connections'],description:'Buying or selling on the black market'}
  };
  const specialtySelect=document.getElementById('rollSpecialty');
  function refreshSpecialtyOptions(){
    if(!specialtySelect)return;
    const skill=rollSkill?.value||'close combat',current=specialtySelect.value;
    const applicable=(characterDraft.specialties||[]).filter(name=>specialtyAdvantages[name]?.skills.includes(skill));
    specialtySelect.replaceChildren();
    const specialtyField=document.getElementById('rollSpecialtyField');
    if(specialtyField)specialtyField.hidden=applicable.length===0;
    if(applicable.length){
      specialtySelect.append(new Option('None',''));
      applicable.forEach(name=>specialtySelect.append(new Option(name+' · '+specialtyAdvantages[name].description,name)));
    }
    if([...specialtySelect.options].some(o=>o.value===current))specialtySelect.value=current;
  }
  rollSkill?.addEventListener('change',()=>{refreshRollPreview();refreshSpecialtyOptions();});
  rollWeaponSelect?.addEventListener('change',()=>{characterDraft.lastRollWeapon=rollWeaponSelect.value;persistCharacterDraft();refreshRollWeaponStats();});
  rollWeaponRange?.addEventListener('change',refreshRollWeaponStats);
  rollModifier?.addEventListener('change',refreshRollPreview);
  document.getElementById('vehicleDie')?.addEventListener('change',refreshRollPreview);
  document.getElementById('rollDice')?.addEventListener('click',()=>{
    if(Number(characterDraft.healthCurrent||0)<=0||Number(characterDraft.resolveCurrent||0)<=0){
      rollResult.replaceChildren();const p=document.createElement('p');p.textContent='You are Broken and cannot make skill rolls until you recover.';rollResult.append(p);return;
    }
    if(characterDraft.permanentStress){rollResult.replaceChildren();const p=document.createElement('p');p.textContent='This character has permanently lost their final Resolve point and is retired from service.';rollResult.append(p);return;}
    if(rollCondition().stressBlocked){rollResult.replaceChildren();const p=document.createElement('p');p.textContent='Your current critical stress effect prevents skill rolls. Recover Resolve to clear the effect.';rollResult.append(p);return;}
    rollInitial();
  });
  pushButton?.addEventListener('click',pushActiveRoll);
  document.getElementById('clearRollHistory')?.addEventListener('click',()=>{rollHistory=[];localStorage.removeItem(rollKey);renderRollHistory()});
  refreshRollPreview();refreshSpecialtyOptions();renderRollHistory();
  // Player journal: one canonical record for case notes, people, places and personal events.
  const storyKey = 'br-player-story-journal';
  let storyEntries = [];
  try { storyEntries = JSON.parse(localStorage.getItem(storyKey) || '[]'); } catch (_) { storyEntries = []; }
  const storyType = document.getElementById('storyType');
  const storyTitle = document.getElementById('storyTitle');
  const storyBody = document.getElementById('storyBody');
  const storyList = document.getElementById('storyEntries');
  function refreshHomeJournal() {
    const latestButton = document.getElementById('homeLatestEntry');
    const empty = document.getElementById('homeJournalEmpty');
    const meta = document.getElementById('homeLatestMeta');
    const title = document.getElementById('homeLatestTitle');
    const body = document.getElementById('homeLatestBody');
    const latest = storyEntries.length ? [...storyEntries].sort((x,y) => new Date(y.createdAt) - new Date(x.createdAt))[0] : null;
    if (latestButton) latestButton.hidden = !latest;
    if (empty) empty.hidden = !!latest;
    if (latest) {
      if (meta) meta.textContent = (latest.type || 'ENTRY').toUpperCase() + ' · ' + new Date(latest.createdAt).toLocaleDateString();
      if (title) title.textContent = latest.title || 'Untitled entry';
      if (body) body.textContent = latest.body || '';
    }
  }
  function renderStoryEntries() {
    if (!storyList) return;
    storyList.replaceChildren();
    const count = document.getElementById('storyCount');
    if (count) count.textContent = storyEntries.length + (storyEntries.length === 1 ? ' ENTRY' : ' ENTRIES');
    refreshHomeJournal();
    if (!storyEntries.length) {
      const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'Your journal is empty. Record your first discovery above.'; storyList.append(empty); return;
    }
    [...storyEntries].reverse().forEach(entry => {
      const article = document.createElement('article'); article.className = 'story-entry';
      const meta = document.createElement('div'); meta.className = 'story-entry-meta'; meta.textContent = entry.type + ' · ' + new Date(entry.createdAt).toLocaleString();
      const title = document.createElement('strong'); title.textContent = entry.title;
      const body = document.createElement('p'); body.textContent = entry.body;
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'outline-button'; remove.textContent = 'DELETE ENTRY';
      remove.addEventListener('click', () => { storyEntries = storyEntries.filter(item => item.id !== entry.id); localStorage.setItem(storyKey, JSON.stringify(storyEntries)); renderStoryEntries(); });
      article.append(meta,title,body,remove); storyList.append(article);
    });
  }
  document.getElementById('saveStoryEntry')?.addEventListener('click', () => {
    const title = storyTitle?.value.trim(), body = storyBody?.value.trim();
    if (!title || !body) { ( !title ? storyTitle : storyBody )?.focus(); return; }
    storyEntries.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), type: storyType.value, title, body, createdAt: new Date().toISOString()});
    localStorage.setItem(storyKey, JSON.stringify(storyEntries));
    storyTitle.value = ''; storyBody.value = ''; renderStoryEntries();
  });
  renderStoryEntries();

  // Keep secondary character-sheet sections accessible without forcing long scrolls.
  function makeDisclosure(panel, defaultOpen = false) {
    if (!panel || panel.parentElement?.classList.contains('mobile-disclosure')) return;
    const label = panel.querySelector(':scope > .data-label');
    if (!label) return;
    const details = document.createElement('details');
    details.className = 'mobile-disclosure';
    details.open = defaultOpen;
    const summary = document.createElement('summary');
    summary.textContent = label.textContent.trim();
    summary.setAttribute('aria-label', label.textContent.trim() + ' section');
    const content = document.createElement('div');
    content.className = 'mobile-disclosure-content';
    panel.classList.add('mobile-disclosure-panel');
    panel.parentNode.insertBefore(details, panel);
    details.append(summary, content);
    content.append(panel);
    label.remove();
  }
  const profilePanels = document.querySelectorAll('#view-player-profile .compact-panel.player-form');
  makeDisclosure(profilePanels[1], false);
  const gearView = document.getElementById('view-player-gear');
  if (gearView) {
    [...gearView.querySelectorAll('.compact-panel.player-form')].forEach(panel => makeDisclosure(panel, false));
  }
  // Status tools stay permanently visible for quick access; only their order is managed in the markup.

  setMode(mode);


  // BUILD 0.5.65 — player-facing, searchable Core Rulebook reference.
  const playerReferenceEntries = [
    {category:'Archetypes',topic:'Analyst',page:'039',summary:'Forensics and crime-lab specialist focused on evidence, research and technical analysis.',detail:'Key attribute: Intelligence. Key skills: Observation, Medical Aid and Tech. Favored gear: Surgeon’s Field Kit. Available to Humans and Replicants.',tags:'forensics crime lab science'},
    {category:'Archetypes',topic:'Cityspeaker',page:'041',summary:'Undercover street operator with deep knowledge of Los Angeles communities and networks.',detail:'Key attribute: Empathy. Key skills: Mobility, Connections and Insight. Favored gear: Soviet Happy. Human and Replicant options are available.',tags:'undercover street vice'},
    {category:'Archetypes',topic:'Doxie',page:'042',summary:'Replicant specialist combining physical precision, social manipulation and close-combat capability.',detail:'Key attribute: Agility. Key skills: Close Combat, Mobility and Manipulation. Favored gear: .357 Subcompact. Reserved for Replicant characters.',tags:'replicant physical social'},
    {category:'Archetypes',topic:'Enforcer',page:'045',summary:'Combat-hardened operator experienced in dangerous, hostile situations.',detail:'Key attribute: Strength. Key skills: Close Combat, Stamina and Firearms. Favored gear: Ender Assault Rifle. Available to Humans and Replicants.',tags:'combat military weapons'},
    {category:'Archetypes',topic:'Fixer',page:'047',summary:'Political operator who works relationships, influence and institutional leverage.',detail:'Key attribute: Empathy. Key skills: Connections, Manipulation and Insight. Favored gear: Premium clothes. Available to Humans and Replicants.',tags:'politics influence connections'},
    {category:'Archetypes',topic:'Inspector',page:'049',summary:'Traditional detective who pushes into difficult situations and reads people.',detail:'Key attribute: Agility. Key skills: Firearms, Observation and Connections. Favored gear: PK-D M1887 20 Gauge. Available to Humans and Replicants.',tags:'detective investigation'},
    {category:'Archetypes',topic:'Skimmer',page:'051',summary:'A human Blade Runner with a specialist role in driving and vehicle work.',detail:'Human characters only. The archetype’s full profile and starting options are described on page 051. The Core Rulebook does not list a suggested favored gear item for Skimmer.',tags:'human vehicle driving'},
    {category:'Specialties',topic:'Bodyguard',page:'061',summary:'Protect someone close to you from an attack.',detail:'When someone within Short range is hit, you may dive in and roll Mobility to take the hit instead. This does not count as an action in combat; you can push the roll.',tags:'protect defend mobility'},
    {category:'Specialties',topic:'Cashflow',page:'061',summary:'Maintain an off-the-books source of cash.',detail:'Gain one Chinyen Point at the start of every Case File.',tags:'money chinyen'},
    {category:'Specialties',topic:'Controlled',page:'061',summary:'Keep control when a critical stress effect occurs.',detail:'When rolling for a critical stress effect, you may reroll once. If you do, you must keep the new result.',tags:'stress reroll'},
    {category:'Specialties',topic:'Counselor',page:'061',summary:'Help another character recover from stress through conversation.',detail:'Once per Shift, heal one point of stress from another character by talking to them for a few minutes. You cannot use this on yourself.',tags:'stress healing support'},
    {category:'Specialties',topic:'Fast Reflexes',page:'061',summary:'React quickly when combat begins.',detail:'Draw one additional initiative card at the start of combat, then choose which card to use.',tags:'initiative combat'},
    {category:'Specialties',topic:'Gearhead',page:'061',summary:'Maintain a second type of favored gear.',detail:'You may choose a second type of favored gear.',tags:'equipment favored gear'},
    {category:'Specialties',topic:'Gutter Rat',page:'061',summary:'Navigate Los Angeles on foot using local knowledge.',detail:'Move to a new location in LA on foot without rolling Connections.',tags:'movement los angeles'},
    {category:'Specialties',topic:'Hardened',page:'061',summary:'Increase your maximum Resolve.',detail:'Maximum Resolve increases by 1. You may take this specialty up to three times.',tags:'resolve maximum'},
    {category:'Specialties',topic:'Hip Flask',page:'061',summary:'Use a drink to steady yourself.',detail:'Once per Shift, take a swig to heal one point of stress.',tags:'stress healing'},
    {category:'Specialties',topic:'Insider',page:'061',summary:'Use LAPD contacts to obtain resources.',detail:'Gain an advantage on Connections rolls to acquire gear or other resources from the LAPD.',tags:'connections lapd gear'},
    {category:'Specialties',topic:'Interrogator',page:'061',summary:'Extract information from prisoners or witnesses.',detail:'Gain an advantage on Manipulation rolls to extract information from a prisoner or a witness in court.',tags:'manipulation interrogation'},
    {category:'Specialties',topic:'Kickbacks',page:'061',summary:'Work the black market.',detail:'Gain an advantage on Connections rolls to buy or sell things on the black market.',tags:'connections black market'},
    {category:'Specialties',topic:'Killer',page:'061',summary:'Choose between critical injury results when inflicting a critical hit.',detail:'You may roll an extra Critical Die when inflicting a critical hit and choose the result you prefer.',tags:'critical combat'},
    {category:'Specialties',topic:'Married to the Job',page:'061',summary:'Work longer before needing downtime.',detail:'You can go for four Shifts without Downtime before suffering stress, instead of the normal three.',tags:'downtime stress shifts'},
    {category:'Specialties',topic:'Martial Arts',page:'061',summary:'Improve unarmed close-combat technique.',detail:'Gain an advantage on all Close Combat rolls when fighting unarmed.',tags:'close combat unarmed'},
    {category:'Specialties',topic:'Merciful',page:'061',summary:'Make your critical injuries less lethal.',detail:'When you inflict a critical injury, you may reduce the Critical Die rolled if you wish.',tags:'critical injury'},
    {category:'Specialties',topic:'Musician',page:'061',summary:'Use music to support persuasion.',detail:'Gain an advantage on Manipulation rolls when singing or playing an instrument is helpful. The Game Runner has final say.',tags:'manipulation music'},
    {category:'Specialties',topic:'Origami',page:'061',summary:'Use origami as a way to recover stress.',detail:'Folding an origami figure takes a few minutes and heals one point of stress. Usable once per Shift.',tags:'stress healing'},
    {category:'Specialties',topic:'People Person',page:'061',summary:'Build a second key relationship.',detail:'You gain a second key relationship, with the same rules effects as your first.',tags:'relationship'},
    {category:'Specialties',topic:'Protected',page:'061',summary:'Call on connections to limit losses in Promotion Points.',detail:'When you lose Promotion Points due to failures in your duties, roll Connections. Each success reduces the points lost by one, to a minimum of zero.',tags:'promotion points connections'},
    {category:'Specialties',topic:'Scientist',page:'061',summary:'Apply scientific expertise to assessments.',detail:'Gain an advantage on Tech or Medical Aid rolls for assessments requiring knowledge of physics, biology, geology, forensics or another natural science.',tags:'tech medical aid science'},
    {category:'Specialties',topic:'Smokes',page:'061',summary:'Use a cigarette break to recover stress.',detail:'Once per Shift, light up to heal one point of stress.',tags:'stress healing'},
    {category:'Specialties',topic:'Sniper',page:'061',summary:'Improve a carefully prepared long-range shot.',detail:'Gain an advantage on Firearms rolls when firing a single shot (not full auto) at Long range or more, from a hidden position.',tags:'firearms long range'},
    {category:'Specialties',topic:'Sycophant',page:'061',summary:'Gain influence with your superiors.',detail:'Gain one additional Promotion Point at the end of each session.',tags:'promotion points'},
    {category:'Specialties',topic:'Tough',page:'061',summary:'Increase your maximum Health.',detail:'Maximum Health increases by 1. You may take this specialty up to three times.',tags:'health maximum'},
    {category:'Equipment',topic:'Favored gear',page:'034',summary:'A non-standard-issue item you favor and use regularly.',detail:'When requesting or purchasing your favored gear, you gain an advantage on the Connections roll. Choose freely from Chapter 8 or use the suggestion for your archetype. Gearhead allows a second favored gear type.',tags:'archetype gear connections'},
    {category:'Equipment',topic:'Signature item',page:'034',summary:'A personal item with sentimental value rather than practical use.',detail:'It is usually connected to your key memory, key relationship or both. By interacting with it, once per game session you can immediately recover one point of stress.',tags:'memory relationship stress'},
    {category:'Equipment',topic:'Standard issue',page:'035, 174',summary:'Equipment supplied cost-free to LAPD Rep-Detect Blade Runners.',detail:'Badge; PK-D Blaster or .357 Subcompact; Knowledge Integration Assistant (KIA); Detective Special Spinner. Standard issue is replaced cost-free if lost, but losing it also costs Promotion Points and may cause disciplinary action.',tags:'badge blaster kia spinner'},
    {category:'Equipment',topic:'Requesting RDU gear',page:'162, 174',summary:'Specialized LAPD equipment is requested through official channels.',detail:'File an official request with the appropriate source. Requests cost Promotion Points and require a Connections roll. Specialized gear is normally loaned for a defined use and must be returned.',tags:'lapd promotion points connections'},
    {category:'Equipment',topic:'Black-market purchases',page:'204',summary:'Acquire equipment privately rather than through the LAPD.',detail:'Black-market purchases use Chinyen Points and a Connections roll. The relevant item’s availability and cost are listed in the equipment tables.',tags:'black market chinyen'},
    {category:'Equipment',topic:'Weapons & range',page:'178–185',summary:'Weapon entries list damage, Critical Die, damage type and effective range.',detail:'Weapon damage and Critical Die are applied in combat; the weapon’s range can affect the roll. Weapon availability and cost are listed in the Armory tables. See Chapter 4 for ranged and close combat rules.',tags:'damage critical die range'},
    {category:'Equipment',topic:'Protective gear',page:'184',summary:'Armor provides protection but can impose disadvantages.',detail:'Police Heavy Duty Street Gear: Armor B; disadvantage to Mobility, Stealth, Observation, Connections and Manipulation. Police Undershirt Armor: Armor C; disadvantage to Mobility and Stealth. Police Multi-Tool Bracer: Armor D; includes tools and folding knife; disadvantage to Stealth. Police Shield: no armor rating; disadvantages to close combat and ranged attacks from the front, and to Mobility, Stealth, Connections and Manipulation.',tags:'armor disadvantage'},
    {category:'Equipment',topic:'Medical supplies & stimulants',page:'186',summary:'Consumables and medical services can restore Health or Resolve or assist treatment.',detail:'Glue Medical Adhesive gives advantage to Medical Aid for first aid on a Broken individual. MedChecker Kiosk heals one Health and one Resolve (once per Shift). Surgeon’s Field Kit gives advantage to Medical Aid to stabilize a lethal critical injury. Instant Fix heals one Health; Soviet Happy heals one Resolve (each once per Shift).',tags:'medical aid health resolve'},
    {category:'Attributes & Skills',topic:'Attribute dice',page:'028–029',summary:'Attributes define the base dice used for skill rolls.',detail:'Attribute ratings map to dice: A = D12, B = D10, C = D8, D = D6. Health and Resolve are calculated from the relevant attributes, with character-type modifiers.',tags:'strength agility intelligence empathy dice'},
    {category:'Attributes & Skills',topic:'Skills',page:'054–060',summary:'Skills describe trained actions and are paired with an attribute.',detail:'The Core Rulebook lists 13 skills. A skill roll combines the relevant attribute die and skill die; the skill descriptions explain when each is used.',tags:'skill roll attribute'},
    {category:'Recovery',topic:'Downtime',page:'071, 218',summary:'Downtime is a Shift used to recover and manage the demands of the job.',detail:'After three investigation Shifts, a character needs one Shift of Downtime or starts suffering stress. Married to the Job changes this to four Shifts.',tags:'stress shift recovery'},
    {category:'Recovery',topic:'Recovering Health & Resolve',page:'071',summary:'Health and Resolve can be recovered through downtime and specific gear or specialties.',detail:'During Downtime, humans recover one Health and Replicants recover two Health; both recover one Resolve. Other items and specialties have their own limits and effects.',tags:'health resolve recovery'},
    {category:'Recovery',topic:'Stress & critical stress',page:'074–077',summary:'Stress accumulates and can trigger a critical stress effect.',detail:'When Resolve reaches zero, roll on the relevant critical stress table. Controlled allows one reroll, and the new result must be kept.',tags:'stress resolve critical'}
  ];
  const referenceDialog=document.getElementById('playerReferenceDialog');
  const referenceResults=document.getElementById('playerReferenceResults');
  const referenceCategoryPicker=document.getElementById('playerReferenceCategoryPicker');
  let playerReferenceCategory='Archetypes';
  function renderPlayerReference(){
    if(!referenceResults)return;
    const entries=playerReferenceEntries.filter(entry=>entry.category===playerReferenceCategory);
    referenceResults.replaceChildren();
    if(!entries.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No reference entries in this category.';referenceResults.append(empty);return;}
    entries.forEach(entry=>{
      const article=document.createElement('article');article.className='player-reference-entry';
      const meta=document.createElement('span');meta.className='data-label';meta.textContent=entry.category.toUpperCase()+' · CORE RULEBOOK P. '+entry.page;
      const title=document.createElement('h3');title.textContent=entry.topic;
      const summary=document.createElement('p');summary.className='reference-entry-summary';summary.textContent=entry.summary;
      const detail=document.createElement('p');detail.textContent=entry.detail;
      article.append(meta,title,summary,detail);referenceResults.append(article);
    });
  }
  function openPlayerReference(category){
    if(!referenceDialog)return;
    if(category&&[...referenceCategoryPicker.options].some(option=>option.value===category)){
      playerReferenceCategory=category;
      referenceCategoryPicker.value=category;
    }
    renderPlayerReference();
    if(!referenceDialog.open)referenceDialog.showModal();
  }
  document.getElementById('openPlayerReference')?.addEventListener('click',()=>openPlayerReference('Archetypes'));
  document.getElementById('closePlayerReference')?.addEventListener('click',()=>referenceDialog?.close());
  referenceCategoryPicker?.addEventListener('change',()=>{playerReferenceCategory=referenceCategoryPicker.value;renderPlayerReference();});
  document.querySelectorAll('[data-reference-open]').forEach(button=>button.addEventListener('click',()=>openPlayerReference(button.dataset.referenceOpen)));

  console.info('[Blade Runner performance] startup initialisation', Number((performance.now() - startupStartedAt).toFixed(2)) + 'ms');
  window.__bladeRunnerPerformance = navigationTimings;
})();