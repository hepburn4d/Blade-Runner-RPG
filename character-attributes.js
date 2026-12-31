(() => {
  // Attributes, skills, starting allocation and skill advancement.
  // The main app retains ownership of character data and persistence.
  function mount({character:initialCharacter,persist=()=>{},getCampaignPosition=()=>({}),recordCampaignEvent=()=>{},refreshCurrencyValues=()=>{}}={}) {
    let characterDraft=initialCharacter||{};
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
  const completeButton=document.getElementById('completeCharacterCreation');
  const specialtyMessage=document.getElementById('specialtyMessage');
  function skillUpgradeCost(rating){return ({D:5,C:10,B:15})[rating]||null;}
  function canUpgradeSkill(key){
    const cost=skillUpgradeCost(characterDraft[key]||'D');
    return characterDraft.lifecycle==='active'&&cost!==null&&cost<=Number(characterDraft['humanity points']||0);
  }
  function refreshSkillUpgradeControls(){
    document.querySelectorAll('.attribute-skill-group:not(.vehicle-skill-group)').forEach(panel=>panel.classList.remove('has-upgrade-available'));
    skillKeys.forEach(key=>{
      const button=document.querySelector('[data-upgrade-skill="'+key+'"]');
      const row=document.querySelector('[data-skill-row="'+key+'"]');
      const available=canUpgradeSkill(key);
      if(button)button.hidden=!available;
      if(row)row.classList.toggle('can-upgrade',available);
      if(available)row?.closest('.attribute-skill-group')?.classList.add('has-upgrade-available');
    });
  }
  function upgradeSkill(key){
    const rating=characterDraft[key]||'D',cost=skillUpgradeCost(rating),points=Number(characterDraft['humanity points']||0);
    if(!key||cost===null||points<cost||characterDraft.lifecycle!=='active')return;
    const next=({D:'C',C:'B',B:'A'})[rating];
    characterDraft['humanity points']=String(points-cost);characterDraft[key]=next;
    characterDraft.advancementHistory=Array.isArray(characterDraft.advancementHistory)?characterDraft.advancementHistory:[];
    const position=getCampaignPosition()||{};
    characterDraft.advancementHistory.push({type:'skill',skill:key,from:rating,to:next,cost,day:position.day,shift:position.shift,date:new Date().toISOString()});
    recordCampaignEvent('SKILL ADVANCEMENT',skillLabels[key]+' increased '+rating+' → '+next+' for '+cost+' Humanity Points.');
    persist();
    const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=next;
    refreshCurrencyValues();refreshLifecycleUI();refreshCharacterCalculations();
  }
  function refreshUpgradeBadge(){
    const tabs=document.querySelectorAll('[data-character-tab="player-stats"]');
    const active=characterDraft.lifecycle==='active';
    const humanity=Number(characterDraft['humanity points']||0);
    const promotion=Number(characterDraft['promotion points']||0);
    let availableSkills=0,availableSpecialties=0;
    if(active){
      availableSkills=skillKeys.some(key=>canUpgradeSkill(key))?1:0;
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
    document.getElementById('specialtiesPanel')?.classList.toggle('has-available-upgrade',availableSpecialties>0);
    const total=availableSkills+availableSpecialties;
    tabs.forEach(tab=>{
      let badge=tab.querySelector('.upgrade-notification');
      if(total<=0){badge?.remove();return;}
      if(!badge){badge=document.createElement('span');badge.className='upgrade-notification';badge.setAttribute('aria-label','Available upgrades');tab.append(badge);}
      badge.textContent=String(total);
      badge.hidden=false;
      badge.removeAttribute('aria-hidden');
      badge.style.removeProperty('display');
    });
  }
  function refreshLifecycleUI(){
    const active=characterDraft.lifecycle==='active',retired=characterDraft.lifecycle==='retired';
    const allocationSummary=document.querySelector('.allocation-summary');
    if(allocationSummary)allocationSummary.hidden=active||retired;
    if(completeButton)completeButton.hidden=active||retired;
    if(lifecycleMessage)lifecycleMessage.textContent=active?'CHARACTER ACTIVE · Starting allocations approved.':retired?'CHARACTER RETIRED':'Complete all starting allocations to approve this character.';
    refreshSkillUpgradeControls();
    refreshUpgradeBadge();
    document.querySelectorAll('[data-character]').forEach(field=>{const key=field.dataset.character;if(attributeKeys.includes(key)||skillKeys.includes(key)||key==='years')field.disabled=active||retired;});
    const sp=document.getElementById('specialtyPicker'),ab=document.getElementById('addSpecialty');
    if(sp)sp.disabled=retired;if(ab)ab.disabled=retired;
  }
  completeButton?.addEventListener('click',()=>{
    if(document.getElementById('allocationBadge')?.textContent!=='VALID'){if(lifecycleMessage)lifecycleMessage.textContent='Complete all starting allocations before approval.';return;}
    characterDraft.lifecycle='active';persist();refreshLifecycleUI();refreshCharacterCalculations();
  });
  document.querySelectorAll('[data-upgrade-skill]').forEach(button=>button.addEventListener('click',()=>upgradeSkill(button.dataset.upgradeSkill)));
  const yearSelect = document.getElementById('yearSelect');
  const yearOptions = yearSelect ? [...yearSelect.options].map(option => ({value:option.value,text:option.textContent})) : [];
  function refreshExperienceOptions() {
    if (!yearSelect) return;
    const current = characterDraft.years || yearSelect.value || 'Rookie · 0–1 years';
    yearSelect.replaceChildren();
    yearOptions.forEach(option => {
      const node = document.createElement('option'); node.value = option.value; node.textContent = option.text; yearSelect.append(node);
    });
    yearSelect.value = current;
    yearSelect.disabled = characterDraft.lifecycle==='active' || characterDraft.lifecycle==='retired';
    characterDraft.years=current;
    persist();
  }
  function increasesUsed(keys, baseline) {
    return keys.reduce((total,key) => {
      const rating = characterDraft[key];
      if (!dieSizes[rating]) return null;
      return total + ({D:-1,C:0,B:1,A:2}[rating] - baseline);
    }, 0);
  }
  function applyStartingBaselines() {
    if (!experienceRules[characterDraft.years]) return;
    [...attributeKeys].forEach(key => { if (!characterDraft[key]) characterDraft[key] = 'C'; });
    [...skillKeys].forEach(key => { if (!characterDraft[key]) characterDraft[key] = 'D'; });
    document.querySelectorAll('[data-character]').forEach(field => {
      if (Object.prototype.hasOwnProperty.call(characterDraft, field.dataset.character)) field.value = characterDraft[field.dataset.character];
    });
    persist();
  }
  function refreshCharacterCalculations() {
    const get = key => characterDraft[key] || '';
    const completeAttributes = attributeKeys.every(key => dieSizes[get(key)]);
    const completeSkills = skillKeys.every(key => dieSizes[get(key)]);
    const type = get('type') || 'Human';
    const years = get('years');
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
    const allocationValid = !!rule && allRatingsComplete && attributeValid && skillValid && attributeUsed === attributeBudget && skillUsed === skillBudget && specialtyCount === rule.specialties;
    const warning = !isActive && !!rule && allRatingsComplete && (!attributeValid || !skillValid || attributeUsed !== attributeBudget || skillUsed !== skillBudget || !replicantBonusValid || specialtyCount > rule.specialties);
    const badge = document.getElementById('allocationBadge');
    if (badge) {
      badge.textContent = isActive ? 'ACTIVE' : allocationValid ? 'VALID' : warning ? 'CHECK REQUIRED' : 'IN PROGRESS';
      badge.classList.toggle('is-valid', isActive || allocationValid);
      badge.classList.toggle('is-warning', warning);
    }
    if (status) {
      status.hidden = isActive || !warning;
      status.textContent = isActive ? '' : !replicantBonusValid ? 'Replicant bonus: spend the additional increase on Strength or Agility.' : attributeUsed !== attributeBudget ? 'Spend all starting attribute increases before approval.' : skillUsed !== skillBudget ? 'Spend all starting skill increases before approval.' : !attributeValid ? 'Attribute increases exceed the starting allowance or rating limits.' : !skillValid ? 'Skill increases exceed the starting allowance.' : specialtyCount > rule.specialties ? 'Too many starting specialties selected.' : '';
    }
    if (isActive) {
      if (attributeCheck) attributeCheck.textContent = 'LOCKED';
      if (skillCheck) skillCheck.textContent = 'LOCKED';
      if (specialtyCheck) specialtyCheck.textContent = 'ADVANCEMENT';
    }
    persist();
  }

    return {
      setCharacter(next){characterDraft=next||{};},
      refreshCharacterCalculations,
      refreshLifecycleUI,
      refreshExperienceOptions,
      applyStartingBaselines,
      refreshSkillUpgradeControls,
      refreshUpgradeBadge,
      yearSelect
    };
  }
  window.BRCharacterAttributes={mount};
})();
