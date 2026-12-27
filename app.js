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
    modeLabel.textContent = mode === 'runner' ? 'GAME RUNNER' : 'PLAYER';
    if (welcomeText) welcomeText.textContent = mode === 'runner'
      ? 'Your cases, your crew, and everything in between.'
      : 'Your character, your story, and the city around you.';
    document.querySelectorAll('.bottom-nav > .nav-item').forEach(item => item.hidden = mode !== 'runner');
    if (playerNav) playerNav.hidden = mode !== 'player';
    document.querySelectorAll('.runner-home').forEach(item => item.hidden = mode !== 'runner');
    const dashboard = document.getElementById('playerDashboard');
    if (dashboard) dashboard.hidden = mode !== 'player';
    showView('overview');
  }
  function showView(name) {
    views.forEach(view => view.classList.toggle('active', view.id === 'view-' + name));
    navItems.forEach(item => {
      const active = item.dataset.view === name || (mode === 'player' && item.dataset.view === 'player-profile' && ['player-profile','player-stats','player-gear','player-status'].includes(name));
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    document.getElementById('mainContent').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'smooth'});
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
  let characterDraft = {};
  try { characterDraft = JSON.parse(localStorage.getItem(characterKey) || '{}'); } catch (_) {}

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

  document.querySelectorAll('[data-character]').forEach(field => {
    const key = field.dataset.character;
    if (Object.prototype.hasOwnProperty.call(characterDraft, key)) { const saved = characterDraft[key]; if (field.tagName === 'SELECT' && saved && ![...field.options].some(option => option.value === saved)) { const option = document.createElement('option'); option.value = saved; option.textContent = saved; field.append(option); } field.value = saved; }
    const saveField = () => {
      characterDraft[key] = field.value;
      localStorage.setItem(characterKey, JSON.stringify(characterDraft));
    };
    field.addEventListener('input', saveField);
    field.addEventListener('change', saveField);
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
    if (replicant) { characterDraft.years = current; localStorage.setItem(characterKey, JSON.stringify(characterDraft)); }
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
    localStorage.setItem(characterKey, JSON.stringify(characterDraft));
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
      healthMax = Math.ceil((dieSizes[get('strength')] + dieSizes[get('agility')]) / 4) + (type === 'Replicant' ? 2 : 0);
      resolveMax = Math.ceil((dieSizes[get('intelligence')] + dieSizes[get('empathy')]) / 4) - (type === 'Replicant' ? 2 : 0);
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
    if (attributeCheck) attributeCheck.textContent = attributeUsed === null ? 'Complete all four attributes' : attributeUsed + ' / ' + attributeBudget + ' increases used';
    if (skillCheck) skillCheck.textContent = skillUsed === null ? 'Complete all thirteen skills' : skillUsed + ' / ' + skillBudget + ' increases used';
    const specialtyCount = Array.isArray(characterDraft.specialties) ? characterDraft.specialties.length : 0;
    if (specialtyCheck) specialtyCheck.textContent = rule ? specialtyCount + ' recorded / ' + rule.specialties + ' starting' : 'Select years on the force';
    const physicalIncreases = ['strength','agility'].reduce((total,key) => total + ({B:1,A:2}[get(key)] || 0), 0);
    const replicantBonusValid = type !== 'Replicant' || physicalIncreases >= 1;
    const attributeValid = attributeUsed !== null && attributeUsed >= 0 && attributeUsed <= attributeBudget && attributeKeys.filter(key => get(key)==='D').length <= 1 && replicantBonusValid;
    const skillValid = skillUsed !== null && skillUsed >= 0 && skillUsed <= skillBudget;
    if (status) status.textContent = !rule ? 'Select years on the force to check character creation.' : !completeAttributes || !completeSkills ? 'Complete all ratings to check your starting allocations.' : !replicantBonusValid ? 'A Replicant’s additional attribute increase must be spent on Strength or Agility.' : attributeValid && skillValid ? 'Ratings are within the starting allocation limits.' : 'Check your ratings: one or more starting allocation limits have been exceeded.';
    localStorage.setItem(characterKey, JSON.stringify(characterDraft));
  }
  function refreshPlayerDashboard() {
    const get = key => characterDraft[key] || '';
    const name = document.querySelector('[data-dashboard="name"]');
    const type = document.querySelector('[data-dashboard="type"]');
    const health = document.querySelector('[data-dashboard="health"]');
    const resolve = document.querySelector('[data-dashboard="resolve"]');
    if (name) name.textContent = get('name') || 'UNNAMED RUNNER';
    if (type) type.textContent = get('type') || 'HUMAN / REPLICANT';
    if (health) health.textContent = (get('healthCurrent') || '—') + ' / ' + (get('healthMax') || '—');
    if (resolve) resolve.textContent = (get('resolveCurrent') || '—') + ' / ' + (get('resolveMax') || '—');
  }
  document.querySelectorAll('[data-character]').forEach(field => field.addEventListener('input', () => { refreshCharacterCalculations(); refreshPlayerDashboard(); }));
  document.querySelector('[data-character="type"]')?.addEventListener('change', () => { refreshExperienceOptions(); refreshArchetypes(); refreshCharacterCalculations(); });
  yearSelect?.addEventListener('change', () => { characterDraft.years = yearSelect.value; applyStartingBaselines(); refreshCharacterCalculations(); });
  refreshExperienceOptions();
  applyStartingBaselines();
  refreshCharacterCalculations();
  refreshPlayerDashboard();

  // Rulebook-backed specialties, archetype gear suggestions and equipment lists.
  const specialtyOptions = ['Bodyguard','Cashflow','Controlled','Counselor','Fast Reflexes','Gearhead','Gutter Rat','Hardened','Hip Flask','Insider','Interrogator','Kickbacks','Killer','Married to the Job','Martial Arts','Merciful','Musician','Origami','People Person','Protected','Scientist','Smokes','Sniper','Sycophant','Tough'];
  const archetypeGear = { Analyst:"Surgeon's Field Kit", Cityspeaker:"Soviet Happy", Doxie:".357 Subcompact", Enforcer:"Ender Assault Rifle", Fixer:"Premium clothes", Inspector:"PK-D M1887 20 Gauge", Skimmer:"" };
  const weaponOptions = ['PK-D 5223 Blaster','.357 Subcompact','.357 Magnum','PK-D M1887 20 Gauge','Ender Scope Rifle','Ender Assault Rifle'];
  const additionalGearOptions = ['Voight-Kampff Machine','Baseline Test Machine','Surgeon’s Field Kit','Soviet Happy','Premium clothes','Ender Scope Rifle','Ender Assault Rifle','.357 Magnum','PK-D M1887 20 Gauge'];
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
  if(!Array.isArray(characterDraft.standardGear))characterDraft.standardGear=['Badge','PK-D Blaster','Knowledge Integration Assistant','Detective Special Spinner'];
  populatePicker('specialtyPicker',specialtyOptions);populatePicker('gearPicker',additionalGearOptions);populatePicker('weaponPicker',weaponOptions);
  function refreshFavoredGear(){
    const archetype=characterDraft.archetype||'',suggestion=archetypeGear[archetype]||'',select=document.getElementById('favoredGearSelect');if(!select)return;
    populatePicker('favoredGearSelect',[...new Set([suggestion,'Surgeon’s Field Kit','Soviet Happy','.357 Subcompact','Ender Assault Rifle','Premium clothes','PK-D M1887 20 Gauge'].filter(Boolean))]);
    if(characterDraft.favoredGear&&!([...select.options].some(o=>o.value===characterDraft.favoredGear))){const option=document.createElement('option');option.value=characterDraft.favoredGear;option.textContent=characterDraft.favoredGear;select.append(option);}
    select.value=characterDraft.favoredGear||'';
  }
  function renderSelectionList(id,key,emptyText){
    const list=document.getElementById(id);if(!list)return;list.replaceChildren();const values=characterDraft[key]||[];
    if(!values.length){const p=document.createElement('p');p.className='muted';p.textContent=emptyText;list.append(p);return;}
    values.forEach((value,index)=>{const row=document.createElement('div');row.className='selection-row';const label=document.createElement('span');label.textContent=value;const remove=document.createElement('button');remove.type='button';remove.className='outline-button';remove.textContent='REMOVE';remove.addEventListener('click',()=>{characterDraft[key].splice(index,1);localStorage.setItem(characterKey,JSON.stringify(characterDraft));renderSelectionList(id,key,emptyText);refreshCharacterCalculations();});row.append(label,remove);list.append(row);});
  }
  function addSelected(id,key,listId,emptyText){
    const select=document.getElementById(id),value=select?.value;if(!value)return;
    if(key==='specialties'){
      const count=characterDraft.specialties.filter(item=>item===value).length;
      if(count>0&&!['Hardened','Tough'].includes(value))return;
      if(count>=3)return;
    } else if(characterDraft[key].includes(value))return;
    characterDraft[key].push(value);
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));select.value='';renderSelectionList(listId,key,emptyText);refreshCharacterCalculations();
  }
  document.getElementById('addSpecialty')?.addEventListener('click',()=>addSelected('specialtyPicker','specialties','specialtyList','No specialties selected.'));
  document.getElementById('addGear')?.addEventListener('click',()=>addSelected('gearPicker','additionalGear','gearList','No additional gear recorded.'));
  document.getElementById('addWeapon')?.addEventListener('click',()=>addSelected('weaponPicker','weaponsList','weaponList','No additional weapons recorded.'));
  document.querySelectorAll('[data-standard-gear]').forEach(field=>{field.checked=characterDraft.standardGear.includes(field.dataset.standardGear);field.addEventListener('change',()=>{const value=field.dataset.standardGear;if(field.checked&&['PK-D Blaster','.357 Subcompact'].includes(value)){document.querySelectorAll('[data-standard-gear="PK-D Blaster"],[data-standard-gear=".357 Subcompact"]').forEach(other=>{if(other!==field)other.checked=false;});characterDraft.standardGear=characterDraft.standardGear.filter(item=>!['PK-D Blaster','.357 Subcompact'].includes(item));}if(field.checked&&!characterDraft.standardGear.includes(value))characterDraft.standardGear.push(value);if(!field.checked)characterDraft.standardGear=characterDraft.standardGear.filter(item=>item!==value);localStorage.setItem(characterKey,JSON.stringify(characterDraft));});});
  document.querySelector('[data-character="archetype"]')?.addEventListener('change',()=>{characterDraft.archetype=document.querySelector('[data-character="archetype"]').value;refreshFavoredGear();});
  document.querySelector('[data-character="type"]')?.addEventListener('change',refreshFavoredGear);
  document.querySelector('[data-character="favoredGear"]')?.addEventListener('change',()=>{characterDraft.favoredGear=document.querySelector('[data-character="favoredGear"]').value;localStorage.setItem(characterKey,JSON.stringify(characterDraft));});
  renderSelectionList('specialtyList','specialties','No specialties selected.');renderSelectionList('gearList','additionalGear','No additional gear recorded.');renderSelectionList('weaponList','weaponsList','No additional weapons recorded.');refreshFavoredGear();refreshCharacterCalculations();

  // Player journal: one canonical record for case notes, people, places and personal events.
  const storyKey = 'br-player-story-journal';
  let storyEntries = [];
  try { storyEntries = JSON.parse(localStorage.getItem(storyKey) || '[]'); } catch (_) { storyEntries = []; }
  const storyType = document.getElementById('storyType');
  const storyTitle = document.getElementById('storyTitle');
  const storyBody = document.getElementById('storyBody');
  const storyList = document.getElementById('storyEntries');
  function renderStoryEntries() {
    if (!storyList) return;
    storyList.replaceChildren();
    const count = document.getElementById('storyCount');
    if (count) count.textContent = storyEntries.length + (storyEntries.length === 1 ? ' ENTRY' : ' ENTRIES');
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

  setMode(mode);
})();