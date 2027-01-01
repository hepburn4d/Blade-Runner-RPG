(() => {
  function mount({
    character:initialCharacter,
    persist=()=>{},
    rollDie=sides=>Math.floor(Math.random()*sides)+1,
    getDieByRating=()=>({A:12,B:10,C:8,D:6}),
    getCampaignSlot=()=>"",
    addShiftRecord=()=>{},
    getCharacterFiles=()=>[],
    saveCharacterFiles=()=>{},
    getActiveCharacterFileId=()=>"",
    recordCampaignEvent=()=>{},
    refreshSignatureItemUseControl=()=>{},
    refreshCurrencyValues=()=>{},
    refreshLifecycleUI=()=>{},
    refreshSkillUpgradeControls=()=>{},
    refreshUpgradeBadge=()=>{},
    onDowntimeHeatChange=()=>{}
  }={}) {
    let characterDraft=initialCharacter||{};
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
    persist();renderStressEffect();refreshConditionUI();
  }
  function rerollCriticalStress(){
    if(!stressRoll||stressRoll.rerolled||!(characterDraft.specialties||[]).includes('Controlled'))return;
    const old=stressRoll,roll=rollDie(old.sides),entry=stressTables[old.type][Math.min(5,Math.max(0,roll-1))];
    stressRoll={...old,roll,name:entry[0],description:entry[1],rerolled:true};
    characterDraft.stressEffects=entry[0]+': '+entry[1]+' (Controlled reroll; original result discarded.)';
    characterDraft.stressRoll=stressRoll;
    const field=document.querySelector('[data-character="stressEffects"]');if(field)field.value=characterDraft.stressEffects;
    persist();renderStressEffect();
  }
  function checkStressBreak(previous,current){
    if(previous>0&&current<=0)rollCriticalStress();
    if(typeof refreshBaselineControl==='function')refreshBaselineControl();
  }
  const injuryKey='injuryRecords';
  if(!Array.isArray(characterDraft[injuryKey]))characterDraft[injuryKey]=[];
  function updateStatusTabAlert(){
    const statusTabs=document.querySelectorAll('[data-character-tab="player-status"]');
    if(!statusTabs.length)return;
    const activeStress=!!stressRoll&&Number(characterDraft.resolveCurrent||0)<=0;
    const activeInjury=(characterDraft[injuryKey]||[]).some(injury=>!['healed','dead'].includes(injury.status||'active'));
    statusTabs.forEach(statusTab=>{
      statusTab.style.setProperty('position','relative','important');
      statusTab.style.setProperty('overflow','visible','important');
      statusTab.classList.toggle('has-critical-condition',activeStress||activeInjury);
      statusTab.setAttribute('aria-label',[
        'Status',
        activeStress?'critical stress effect':'' ,
        activeInjury?'critical injury':''
      ].filter(Boolean).join(' — '));
      let indicators=statusTab.querySelector('.nav-critical-indicators');
      if(!indicators){
        indicators=document.createElement('span');
        indicators.className='nav-critical-indicators';
        indicators.setAttribute('aria-hidden','true');
        statusTab.append(indicators);
      }
      indicators.replaceChildren();
      indicators.style.setProperty('position','absolute','important');
      indicators.style.setProperty('top','4px','important');
      indicators.style.setProperty('right','6px','important');
      indicators.style.setProperty('left','auto','important');
      indicators.style.setProperty('inset','4px 6px auto auto','important');
      indicators.style.setProperty('display','grid','important');
      indicators.style.setProperty('grid-auto-flow','column','important');
      indicators.style.setProperty('grid-auto-columns','12px','important');
      indicators.style.setProperty('gap','2px','important');
      indicators.style.setProperty('width','max-content','important');
      indicators.style.setProperty('height','15px','important');
      indicators.style.setProperty('margin','0','important');
      indicators.style.setProperty('padding','0','important');
      indicators.style.setProperty('z-index','10','important');
      indicators.style.setProperty('pointer-events','none','important');
      if(activeInjury){
        const mark=document.createElement('i');
        mark.className='nav-critical-injury';
        mark.textContent='×';
        indicators.append(mark);
      }
      if(activeStress){
        const mark=document.createElement('i');
        mark.className='nav-critical-stress';
        mark.textContent='×';
        indicators.append(mark);
      }
      indicators.hidden=!(activeStress||activeInjury);
    });
  }
  function renderInjuries(){
    const host=document.getElementById('injuryRecords');if(!host){updateStatusTabAlert();return;}host.replaceChildren();
    if(!characterDraft[injuryKey].length){updateStatusTabAlert();return;}
    characterDraft[injuryKey].forEach((injury,index)=>{
      const card=document.createElement('article');card.className='injury-record';
      const head=document.createElement('div');head.className='injury-record-head';
      const title=document.createElement('strong');title.textContent=injury.name;
      const remove=document.createElement('button');remove.type='button';remove.className='outline-button injury-remove-button';remove.textContent='REMOVE';remove.addEventListener('click',()=>{characterDraft[injuryKey].splice(index,1);saveInjuries();});
      head.append(title,remove);
      const meta=document.createElement('p');meta.textContent=injury.type.toUpperCase()+' · D'+injury.die+' ROLL '+injury.roll+' · '+(injury.lethal?'LETHAL':'NON-LETHAL')+' · HEALING '+injury.healing;
      const effect=document.createElement('p');effect.textContent=injury.effect;
      const status=document.createElement('label');status.textContent='Treatment status';
      const select=document.createElement('select');
      [['active','Active'],['stabilized','Stabilized'],['healed','Healed'],['permanent','Permanent effect'],['dead','Dead']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o)});
      select.value=injury.status||'active';select.addEventListener('change',()=>{injury.status=select.value;saveInjuries()});status.append(select);
      card.append(head,meta,effect,status);
      if(injury.lethal){const save=document.createElement('p');save.className='source-note';save.textContent='Lethal injury: death save due '+injury.deathSave+'. A successful MEDICAL AID roll extends the death-save interval; follow the Core Rulebook timing.';card.append(save);if(injury.deathSave!=='—'){const deathButton=document.createElement('button');deathButton.type='button';deathButton.className='outline-button death-save-button';deathButton.textContent='ROLL DEATH SAVE';deathButton.addEventListener('click',()=>rollDeathSave(injury));card.append(deathButton);if(injury.deathSaveFailed&&Number(characterDraft.healthCurrent||0)>0&&Number(characterDraft.resolveCurrent||0)>0){const pushDeath=document.createElement('button');pushDeath.type='button';pushDeath.className='outline-button death-save-push-button';pushDeath.textContent='PUSH DEATH SAVE';pushDeath.addEventListener('click',()=>rollDeathSave(injury,true));card.append(pushDeath);}if(injury.deathSaveResult){const result=document.createElement('p');result.textContent=injury.deathSaveResult;result.style.whiteSpace='pre-line';card.append(result);}}}
      host.append(card);
    });
    updateStatusTabAlert();
  }
  function saveInjuries(){persist();renderInjuries();}
  function rollDeathSave(injury,push=false){
    const strength=getDieByRating()[characterDraft.strength||'C']||8,stamina=getDieByRating()[characterDraft.stamina||'D']||6,maxPushes=characterDraft.type==='Replicant'?2:1;
    if(!push){injury.deathSaveDice=[{sides:strength,value:rollDie(strength)},{sides:stamina,value:rollDie(stamina)}];injury.deathSavePushes=0;}
    else{
      if(Number(characterDraft.healthCurrent||0)<=0||Number(characterDraft.resolveCurrent||0)<=0||(injury.deathSavePushes||0)>=maxPushes)return;
      const ones=injury.deathSaveDice.filter(d=>d.value===1).length,costKey=characterDraft.type==='Replicant'?'resolveCurrent':'healthCurrent',beforeCost=Number(characterDraft[costKey]||0);
      characterDraft[costKey]=String(Math.max(0,beforeCost-ones));
      injury.deathSaveDice.forEach(d=>{if(d.value!==1&&(d.value<6||(d.sides>=10&&d.value<10)))d.value=rollDie(d.sides)});
      injury.deathSavePushes=(injury.deathSavePushes||0)+1;
      if(costKey==='resolveCurrent')checkStressBreak(beforeCost,Number(characterDraft.resolveCurrent||0));
      persist();refreshPlayerDashboard();
    }
    const success=injury.deathSaveDice.some(d=>d.value>=6),diceText=injury.deathSaveDice.map(d=>'D'+d.sides+' '+d.value).join(' / ');
    injury.deathSaveFailed=!success;
    if(!success&&injury.deathSavePushes>=maxPushes)injury.status='dead';
    injury.deathSaveResult=(injury.status==='dead'?'DIED':'SURVIVED')+(push?'\n'+diceText:'');
    saveInjuries();
    const h=document.getElementById('injuryResult');if(h){h.textContent=injury.deathSaveResult;h.style.whiteSpace='pre-line';}
  }
  document.getElementById('rollInjury')?.addEventListener('click',()=>{
    const type=document.getElementById('injuryType').value,die=document.getElementById('injuryDie').value,sides=Number(die.slice(1)),roll=rollDie(sides),entry=injuryTables[type][Math.min(11,roll-1)];
    const instantDeath=entry[1]&&entry[2]==='—'&&entry[3]==='—';const record={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),type,die,roll,name:entry[0],lethal:entry[1],deathSave:entry[2],healing:entry[3],effect:entry[4],status:instantDeath?'dead':'active'};
    characterDraft[injuryKey].push(record);saveInjuries();
    recordCampaignEvent('CRITICAL INJURY',record.name+' · '+(record.lethal?'Lethal':'Non-lethal')+' · '+record.type+'.',getActiveCharacterFileId());
    const result=document.getElementById('injuryResult');if(result)result.textContent='D'+sides+' · '+roll+' — '+record.name+(record.lethal?' · LETHAL':'');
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
      state.classList.remove('is-recovery','is-recovery-loss');
      const conditionLabel=characterDraft.permanentStress?'RETIRED · PERMANENT LOSS OF RESOLVE':brokenHealth&&brokenResolve?'BROKEN · DAMAGE & STRESS':brokenHealth?'BROKEN BY DAMAGE':brokenResolve?'BROKEN BY STRESS':'WITHIN OPERATIONAL LIMITS';
      state.textContent=conditionLabel;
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
    document.querySelectorAll('.character-subnav button[data-character-tab]').forEach(button=>{
      button.style.setProperty('display','flex','important');
      button.style.setProperty('flex-direction','column','important');
      const isStatus=button.dataset.characterTab==='player-status';
      button.style.setProperty('align-items',isStatus?'stretch':'center','important');
      button.style.setProperty('justify-content','center','important');
      button.style.setProperty('text-align',isStatus?'left':'center','important');
      button.style.setProperty('gap','4px','important');
      button.style.setProperty('padding',isStatus?'8px 10px':'8px 4px','important');
      button.style.setProperty('min-height','68px','important');
      button.querySelectorAll(':scope > span:not(.nav-vitals), :scope > strong').forEach(label=>{
        label.style.setProperty('display','block','important');
        label.style.setProperty('width','100%','important');
        label.style.setProperty('text-align',isStatus?'left':'center','important');
        label.style.setProperty('text-align-last',isStatus?'left':'center','important');
        label.style.setProperty('align-self','stretch','important');
        label.style.setProperty('margin','0','important');
      });
      const top=button.querySelector(':scope > span:not(.nav-vitals)');
      const bottom=button.querySelector(':scope > strong');
      if(top){top.style.setProperty('font-size','12px','important');top.style.setProperty('letter-spacing','1.4px','important');}
      if(bottom){bottom.style.setProperty('font-size','21px','important');bottom.style.setProperty('letter-spacing','2px','important');}
      const meters=button.querySelector('.nav-vitals');
      if(meters){
        meters.style.setProperty('display','grid','important');
        meters.style.setProperty('width',isStatus?'100%':'76%','important');
        meters.style.setProperty('max-width',isStatus?'none':'76px','important');
        meters.style.setProperty('gap','3px','important');
        meters.style.setProperty('margin',isStatus?'3px 0 0':'3px auto 0','important');
        const hp=healthMax>0?Math.max(0,Math.min(100,health/healthMax*100)):0;
        const rp=resolveMax>0?Math.max(0,Math.min(100,resolve/resolveMax*100)):0;
        const healthLine=meters.querySelector('.nav-vital-health');
        const resolveLine=meters.querySelector('.nav-vital-resolve');
        if(healthLine){healthLine.style.setProperty('display','block','important');healthLine.style.setProperty('height','3px','important');healthLine.style.setProperty('width','100%','important');healthLine.style.setProperty('background','linear-gradient(to right, #c46b61 '+hp+'%, rgba(160,180,180,.22) '+hp+'%)','important');}
        if(resolveLine){resolveLine.style.setProperty('display','block','important');resolveLine.style.setProperty('height','3px','important');resolveLine.style.setProperty('width','100%','important');resolveLine.style.setProperty('background','linear-gradient(to right, #f0eee7 '+rp+'%, rgba(160,180,180,.22) '+rp+'%)','important');}
      }
    });
    updateStatusTabAlert();
  }
  function showConditionFeedback(message,isLoss=false){
    const state=document.getElementById('conditionState');if(!state)return;
    state.classList.remove('is-broken');
    state.classList.toggle('is-recovery',true);
    state.classList.toggle('is-recovery-loss',!!isLoss);
    state.textContent=message;
  }
  document.querySelectorAll('[data-character-tab]').forEach(button=>button.addEventListener('click',()=>{
    if(button.dataset.characterTab==='player-status')refreshConditionUI();
  }));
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
      const empathyDie=getDieByRating()[characterDraft.empathy||'C']||8,check=rollDie(empathyDie),note=document.getElementById('recoverySummary');
      if(check===1){characterDraft.permanentResolveLoss+=1;characterDraft.resolveMax=String(Math.max(0,max-1));characterDraft.resolveCurrent=String(Math.min(current,Number(characterDraft.resolveMax)));if(Number(characterDraft.resolveMax)===0&&stressRoll){characterDraft.permanentStress=true;characterDraft.stressEffects=(characterDraft.stressEffects||'')+' · PERMANENT';}const maxField=document.querySelector('[data-character="resolveMax"]');if(maxField)maxField.value=characterDraft.resolveMax;if(note)note.innerHTML='<span class="recovery-loss">-1 Max Resolve (D'+empathyDie+'[1])</span>';}
      else{characterDraft[key]=String(Math.min(max,current+1));if(note)note.textContent='+1 Resolve (D'+empathyDie+'['+check+'])';if(current<=0&&Number(characterDraft[key])>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}}
    }else characterDraft[key]=String(Math.max(0,Math.min(max,current+delta)));
    if(key==='resolveCurrent')checkStressBreak(previous,Number(characterDraft[key]));
    const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=characterDraft[key];
    if(key==='resolveCurrent'&&Number(characterDraft[key])>0){const stressField=document.querySelector('[data-character="stressEffects"]');if(stressField)stressField.value=characterDraft.stressEffects||'';}
    persist();refreshPlayerDashboard();
    if(key==='resolveCurrent'&&delta>0){
      const feedback=Number(characterDraft.resolveMax)<max?'-1 Max Resolve (D'+(getDieByRating()[characterDraft.empathy||'C']||8)+'[1])':(Number(characterDraft[key])>current?'+1 Resolve':'Resolve unchanged');
      showConditionFeedback(feedback,feedback.startsWith('-1'));
    }
    refreshSignatureItemUseControl();
    recordCampaignEvent('CONDITION CHANGE',(key==='healthCurrent'?'Health':'Resolve')+' adjusted to '+characterDraft[key]+'.',getActiveCharacterFileId());
  }));
  document.getElementById('downtimeInfoToggle')?.addEventListener('click',()=>{
    const button=document.getElementById('downtimeInfoToggle');
    const panel=document.getElementById('downtimeInfo');
    if(!button||!panel)return;
    const expanded=button.getAttribute('aria-expanded')==='true';
    button.setAttribute('aria-expanded',String(!expanded));
    panel.hidden=expanded;
  });
  function applyDowntimeShift(){
    const healthMax=Number(characterDraft.healthMax||0),resolveMax=Number(characterDraft.resolveMax||0);
    const healthGain=characterDraft.type==='Replicant'?2:1;
    characterDraft.healthCurrent=String(Math.min(healthMax,Number(characterDraft.healthCurrent||0)+healthGain));
    const previousResolve=Number(characterDraft.resolveCurrent||0);
    let resolveRecovery='Max Resolve';
    if(previousResolve<resolveMax){
      const empathyDie=getDieByRating()[characterDraft.empathy||'C']||8,resolveCheck=rollDie(empathyDie);
      if(resolveCheck===1){
        characterDraft.permanentResolveLoss+=1;
        characterDraft.resolveMax=String(Math.max(0,resolveMax-1));
        characterDraft.resolveCurrent=String(Math.min(previousResolve,Number(characterDraft.resolveMax)));
        resolveRecovery='<span class="recovery-loss">-1 Max Resolve (D'+empathyDie+'[1])</span>';
        if(Number(characterDraft.resolveMax)===0&&stressRoll){characterDraft.permanentStress=true;characterDraft.stressEffects=(characterDraft.stressEffects||'')+' · PERMANENT';}
      }else{
        characterDraft.resolveCurrent=String(Math.min(resolveMax,previousResolve+1));
        resolveRecovery='+1 Resolve (D'+empathyDie+'['+resolveCheck+'])';
        if(previousResolve<=0&&Number(characterDraft.resolveCurrent)>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}
      }
    }
    const h=document.querySelector('[data-character="healthCurrent"]'),r=document.querySelector('[data-character="resolveCurrent"]'),rm=document.querySelector('[data-character="resolveMax"]');
    if(h)h.value=characterDraft.healthCurrent;if(r)r.value=characterDraft.resolveCurrent;if(rm)rm.value=characterDraft.resolveMax;
    const stressField=document.querySelector('[data-character="stressEffects"]');if(stressField)stressField.value=characterDraft.stressEffects||'';
    const recoveryNote=document.getElementById('recoverySummary');if(recoveryNote)recoveryNote.textContent='';
    persist();refreshPlayerDashboard();
    showConditionFeedback(resolveRecovery.replace(/<[^>]*>/g,'')+' · +'+healthGain+' HEALTH',resolveRecovery.includes('-1 Max Resolve'));
    refreshSignatureItemUseControl();
    recordCampaignEvent('DOWNTIME','Recovery completed: '+healthGain+' Health; '+resolveRecovery,getActiveCharacterFileId());onDowntimeHeatChange();
    characterDraft.downtimeUpgradeSlot=getCampaignSlot();
    addShiftRecord('downtime');
    persist();refreshSkillUpgradeControls();refreshUpgradeBadge();
  }
  document.getElementById('applyDowntime')?.addEventListener('click',applyDowntimeShift);
  document.getElementById('reportDowntime')?.addEventListener('click',applyDowntimeShift);

  // Rulebook-backed once-per-Shift recovery specialties.
  const specialtyRecoveryHost=document.getElementById('specialtyRecoveryControls');
  function renderSpecialtyRecovery(){
    if(!specialtyRecoveryHost)return;
    specialtyRecoveryHost.replaceChildren();
    const owned=['Counselor','Hip Flask','Origami','Smokes'].filter(name=>(characterDraft.specialties||[]).includes(name));
    const recoveryPanel=specialtyRecoveryHost.closest('.specialty-recovery-panel');
    if(recoveryPanel)recoveryPanel.hidden=!owned.length;
    if(!owned.length)return;
    const uses=characterDraft.specialtyRecoveryUses||{};
    owned.forEach(name=>{
      const used=uses[name]===getCampaignSlot();
      if(name==='Counselor'){
        const targets=getCharacterFiles().filter(file=>file.id!==getActiveCharacterFileId()&&file.data&&file.data.lifecycle==='active'&&Number(file.data.resolveCurrent||0)<Number(file.data.resolveMax||0));
        const select=document.createElement('select');select.setAttribute('aria-label','Character to help with Counselor');
        select.append(new Option(targets.length?'Select a character':'No character needs Resolve recovery',''));
        targets.forEach(file=>select.append(new Option(file.name||'Unnamed Runner',file.id)));
        const button=document.createElement('button');button.type='button';button.className='outline-button';button.textContent=used?'COUNSELOR · USED THIS SHIFT':'COUNSELOR · RECOVER 1 RESOLVE FOR ANOTHER RUNNER';
        button.disabled=used||!targets.length;
        button.addEventListener('click',()=>{
          const target=getCharacterFiles().find(file=>file.id===select.value),data=target?.data;
          if(uses.Counselor===getCampaignSlot()||!data||Number(data.resolveCurrent||0)>=Number(data.resolveMax||0))return;
          data.resolveCurrent=String(Math.min(Number(data.resolveMax||0),Number(data.resolveCurrent||0)+1));
          if(Number(data.resolveCurrent)>0){data.stressEffects='';data.stressRoll=null;}
          characterDraft.specialtyRecoveryUses=characterDraft.specialtyRecoveryUses||{};
          characterDraft.specialtyRecoveryUses.Counselor=getCampaignSlot();
          saveCharacterFiles();
          recordCampaignEvent('COUNSELOR',characterDraft.name+' helped '+(target.name||'another Runner')+' recover 1 Resolve.',getActiveCharacterFileId());
          persist();renderSpecialtyRecovery();
        });
        specialtyRecoveryHost.append(select,button);return;
      }
      const button=document.createElement('button');button.type='button';button.className='outline-button';button.textContent=used?name.toUpperCase()+' · USED THIS SHIFT':name.toUpperCase()+' · RECOVER 1 RESOLVE';
      button.disabled=used||Number(characterDraft.resolveCurrent||0)>=Number(characterDraft.resolveMax||0);
      button.addEventListener('click',()=>{
        const current=Number(characterDraft.resolveCurrent||0),maximum=Number(characterDraft.resolveMax||0);
        if(uses[name]===getCampaignSlot()||current>=maximum)return;
        characterDraft.resolveCurrent=String(Math.min(maximum,current+1));
        characterDraft.specialtyRecoveryUses=characterDraft.specialtyRecoveryUses||{};
        characterDraft.specialtyRecoveryUses[name]=getCampaignSlot();
        if(current<=0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}
        const field=document.querySelector('[data-character="resolveCurrent"]');if(field)field.value=characterDraft.resolveCurrent;
        recordCampaignEvent('SPECIALTY RECOVERY',name+' used to recover 1 Resolve.',getActiveCharacterFileId());
        persist();refreshPlayerDashboard();refreshSignatureItemUseControl();renderSpecialtyRecovery();
      });
      specialtyRecoveryHost.append(button);
    });
  }
  renderSpecialtyRecovery();

  // Replicant Post-Traumatic Baseline Test, Core Rulebook p. 177.
  // The CRT sequence is presentation only: responses never alter the roll.
  const baselinePanel=document.getElementById('baselinePanel');
  const baselineButton=document.getElementById('runBaselineTest');
  const baselineResult=document.getElementById('baselineResult');
  const baselineDialog=document.getElementById('baselineTestDialog');
  const baselineQuestion=document.getElementById('baselineTestQuestion');
  const baselineQuestionLabel=document.getElementById('baselineTestQuestionLabel');
  const baselineInstruction=document.getElementById('baselineTestInstruction');
  const baselineStatus=document.getElementById('baselineTestStatus');
  const baselineAnswerPanel=document.getElementById('baselineTestAnswers');
  const baselineOutcome=document.getElementById('baselineTestOutcome');
  const baselineOutcomeTitle=document.getElementById('baselineTestOutcomeTitle');
  const baselineOutcomeDetail=document.getElementById('baselineTestOutcomeDetail');
  const baselineCloseButton=document.getElementById('closeBaselineTest');
  const baselineReturnButton=document.getElementById('returnFromBaselineTest');
  let baselineRollInProgress=false;
  let baselineScanTimer=null;

  function refreshBaselineControl(){
    const isReplicant=characterDraft.type==='Replicant';
    const triggered=characterDraft.lifecycle==='active'&&(Number(characterDraft['promotion points']||0)<=0||Number(characterDraft.resolveCurrent||0)<=0);
    const failures=Math.max(0,Math.min(3,Number(characterDraft.baselineTestFailures||0)));
    if(baselinePanel)baselinePanel.hidden=!isReplicant;
    if(baselineButton)baselineButton.disabled=!triggered||characterDraft.lifecycle==='retired';
    if(baselineButton)baselineButton.textContent=triggered?'TAKE BASELINE TEST':'AVAILABLE AT ZERO PROMOTION POINTS OR WHEN BROKEN BY STRESS';
    const tallies=document.getElementById('baselineTallies');
    if(tallies){
      [...tallies.children].forEach((tally,index)=>tally.classList.toggle('filled',index<failures));
      tallies.setAttribute('aria-label','Baseline test failures: '+failures+' of 3');
    }
    const retirementAlert=document.getElementById('baselineRetirementAlert');
    if(retirementAlert)retirementAlert.hidden=failures<3;
    if(baselinePanel)baselinePanel.classList.toggle('baseline-retired',failures>=3);
  }

  // Keep the existing character roll, modifiers, rewards and failure consequences intact.
  function resolveBaselineTest(){
    if(characterDraft.type!=='Replicant'||characterDraft.lifecycle!=='active'||(Number(characterDraft['promotion points']||0)>0&&Number(characterDraft.resolveCurrent||0)>0))return null;
    const insightDie=getDieByRating()[characterDraft.insight||'D']||6,empathyDie=getDieByRating()[characterDraft.empathy||'C']||8,resolve=Number(characterDraft.resolveCurrent||0),maximum=Number(characterDraft.resolveMax||0);
    const modifier=resolve>=maximum?'advantage':resolve<maximum/2?'disadvantage':'normal';
    let dice=[{sides:empathyDie,value:rollDie(empathyDie)},{sides:insightDie,value:rollDie(insightDie)}];
    if(modifier==='advantage'){const sides=Math.min(empathyDie,insightDie);dice.push({sides,value:rollDie(sides)});}
    if(modifier==='disadvantage')dice.splice(empathyDie<=insightDie?0:1,1);
    const success=dice.some(die=>die.value>=6),diceText=dice.map(die=>'D'+die.sides+' '+die.value).join(' / '),failures=Number(characterDraft.baselineTestFailures||0);
    if(success){
      characterDraft['promotion points']=String(Number(characterDraft['promotion points']||0)+1);
      characterDraft.baselineTestFailures=0;
      baselineResult.textContent='SUCCESS · INSIGHT D'+insightDie+' + EMPATHY D'+empathyDie+' · '+diceText+' · +1 Promotion Point. Failure escalation reset.';
    }else{
      characterDraft['humanity points']=String(Number(characterDraft['humanity points']||0)+1);
      characterDraft['promotion points']=String(Math.max(0,Number(characterDraft['promotion points']||0)-1));
      characterDraft.baselineTestFailures=failures+1;
      if(characterDraft.baselineTestFailures===1){
        baselineResult.textContent='FAILURE · INSIGHT D'+insightDie+' + EMPATHY D'+empathyDie+' · '+diceText+' · +1 Humanity Point, −1 Promotion Point. Verbal warning.';
      }else if(characterDraft.baselineTestFailures===2){
        characterDraft.resolveMax=String(Math.max(0,maximum-1));
        characterDraft.resolveMaxOverride=Number(characterDraft.resolveMax);
        characterDraft.resolveCurrent=String(Number(characterDraft.resolveMax));
        characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;
        characterDraft.permanentResolveLoss=Number(characterDraft.permanentResolveLoss||0)+1;
        baselineResult.textContent='SECOND FAILURE · +1 Humanity Point, −1 Promotion Point. Recalibration required: one additional Shift; all stress cleared and maximum Resolve permanently reduced by 1.';
        recordCampaignEvent('RECALIBRATION','Mandatory Replicant recalibration completed; maximum Resolve permanently reduced by 1.',getActiveCharacterFileId());
      }else{
        characterDraft.lifecycle='retired';characterDraft.permanentStress=true;
        baselineResult.textContent='THIRD FAILURE · Immediate retirement. +1 Humanity Point and −1 Promotion Point.';
      }
    }
    recordCampaignEvent('BASELINE TEST',baselineResult.textContent,getActiveCharacterFileId());
    addShiftRecord('baseline');
    persist();refreshSignatureItemUseControl();refreshCurrencyValues();refreshConditionUI();refreshPlayerDashboard();refreshLifecycleUI();renderStressEffect();refreshBaselineControl();
    return {passed:success,text:baselineResult.textContent};
  }

  function resetBaselineDialog(){
    if(baselineScanTimer){clearTimeout(baselineScanTimer);baselineScanTimer=null;}
    baselineRollInProgress=false;
    if(!baselineDialog)return;
    baselineDialog.dataset.phase='question';
    if(baselineQuestion)baselineQuestion.textContent='A memory brings you to tears. An examiner tells you that the event never happened. What do you do?';
    if(baselineQuestionLabel)baselineQuestionLabel.textContent='PROMPT 01 · EMOTIONAL RESPONSE';
    if(baselineInstruction)baselineInstruction.textContent='SELECT THE RESPONSE THAT FEELS MOST NATURAL.';
    if(baselineStatus)baselineStatus.textContent='BIOMETRIC SYSTEM READY';
    if(baselineAnswerPanel)baselineAnswerPanel.hidden=false;
    if(baselineOutcome)baselineOutcome.hidden=true;
    if(baselineCloseButton)baselineCloseButton.hidden=false;
  }

  function openBaselineDialog(){
    if(characterDraft.type!=='Replicant'||characterDraft.lifecycle!=='active'||(Number(characterDraft['promotion points']||0)>0&&Number(characterDraft.resolveCurrent||0)>0))return;
    if(!baselineDialog){resolveBaselineTest();return;}
    resetBaselineDialog();
    if(typeof baselineDialog.showModal==='function')baselineDialog.showModal();
    else baselineDialog.setAttribute('open','');
  }

  function selectBaselineResponse(){
    if(baselineRollInProgress)return;
    baselineRollInProgress=true;
    baselineDialog.dataset.phase='scanning';
    if(baselineAnswerPanel)baselineAnswerPanel.hidden=true;
    if(baselineQuestionLabel)baselineQuestionLabel.textContent='RESPONSE RECORDED · BIOMETRIC CAPTURE';
    if(baselineQuestion)baselineQuestion.textContent='Hold position. Do not attempt to influence the reading.';
    if(baselineInstruction)baselineInstruction.textContent='CAPTURING BIOMETRIC RESPONSE · PLEASE REMAIN STILL.';
    if(baselineStatus)baselineStatus.textContent='RETINAL SCAN IN PROGRESS';
    if(baselineCloseButton)baselineCloseButton.hidden=true;
    baselineScanTimer=setTimeout(()=>{
      const result=resolveBaselineTest();
      if(baselineScanTimer){clearTimeout(baselineScanTimer);baselineScanTimer=null;}
      if(baselineQuestionLabel)baselineQuestionLabel.textContent='ASSESSMENT COMPLETE · RESULT LOGGED';
      if(baselineQuestion)baselineQuestion.textContent=result?.passed?'Your response pattern is within the established baseline.':'The measured response has deviated from the established baseline.';
      if(baselineInstruction)baselineInstruction.textContent='ASSESSMENT COMPLETE · REPORT GENERATED.';
      if(baselineOutcomeTitle)baselineOutcomeTitle.textContent=result?.passed?'BASELINE ACCEPTED':'BASELINE FAILED';
      if(baselineOutcomeDetail)baselineOutcomeDetail.textContent=result?.text||'The test could not be completed. Return to the profile and try again.';
      if(baselineStatus)baselineStatus.textContent=result?.passed?'STABILITY WITHIN PARAMETERS':'DEVIATION DETECTED';
      if(baselineDialog)baselineDialog.dataset.phase=result?.passed?'passed':'failed';
      if(baselineOutcome)baselineOutcome.hidden=false;
      baselineRollInProgress=false;
      baselineReturnButton?.focus();
    },1450);
  }

  baselineButton?.addEventListener('click',openBaselineDialog);
  baselineAnswerPanel?.querySelectorAll('[data-baseline-answer]').forEach(button=>button.addEventListener('click',selectBaselineResponse));
  baselineCloseButton?.addEventListener('click',()=>{if(!baselineRollInProgress)baselineDialog?.close();});
  baselineReturnButton?.addEventListener('click',()=>baselineDialog?.close());
  baselineDialog?.addEventListener('cancel',event=>{if(baselineRollInProgress)event.preventDefault();});
  baselineDialog?.addEventListener('close',resetBaselineDialog);
  document.getElementById('resetBaselineTest')?.addEventListener('click',()=>{
    characterDraft.baselineTestFailures=0;
    characterDraft.lifecycle='active';
    characterDraft.permanentStress=false;
    if(baselineResult)baselineResult.textContent='Baseline test tally reset.';
    persist();
    refreshBaselineControl();
    refreshLifecycleUI();
    refreshPlayerDashboard();
    recordCampaignEvent('BASELINE TEST RESET','Baseline test failure tally manually reset.',getActiveCharacterFileId());
  });
  refreshBaselineControl();


    function setCharacter(next){
      characterDraft=next||{};
      if(!Array.isArray(characterDraft[injuryKey]))characterDraft[injuryKey]=[];
      stressRoll=characterDraft.stressRoll||null;
    }
    return {
      setCharacter,
      getStressRoll:()=>stressRoll,
      setStressRoll(value){stressRoll=value||null;characterDraft.stressRoll=stressRoll;},
      clearStressEffect(){stressRoll=null;characterDraft.stressRoll=null;},
      refreshConditionUI,
      refreshPlayerDashboard,
      showConditionFeedback,
      checkStressBreak,
      renderStressEffect,
      renderInjuries,
      renderSpecialtyRecovery,
      refreshBaselineControl
    };
  }
  window.BRCharacterStatus={mount};
})();
