/* BUILD 0.5.516 — render Key Memory companions as natural read-mode sentences. */
(() => {
  'use strict';
  window.BRCharacterHistory=Object.freeze({
    mount({character}) {
      let characterDraft=character;
// Personal history: keep the Core Rulebook prompts for editing, but present saved details as a readable character biography.
  const personalHistoryPanel=document.getElementById('personalHistoryPanel');
  const personalHistoryReading=document.getElementById('personalHistoryReading');
  const personalHistoryEditor=document.getElementById('personalHistoryEditor');
  const personalHistoryReadingHeading=document.querySelector('.personal-history-reading-heading');
  const editPersonalHistory=document.getElementById('editPersonalHistory');
  const donePersonalHistory=document.getElementById('donePersonalHistory');
  function addHistoryText(parent, value, className){
    if(!value)return;
    const node=document.createElement('p');
    if(className)node.className=className;
    node.textContent=value;
    parent.append(node);
  }

  function whoWasThereSentence(who){
    const phrases={
      'Your parent(s)':'Your parent or parents were there.',
      'Your sibling':'Your sibling was there.',
      'A superior or authority figure':'A superior or authority figure was there.',
      'Your romantic partner':'Your romantic partner was there.',
      'A trusted friend':'A trusted friend was there.',
      'An LAPD cop':'An LAPD cop was there.',
      'A Blade Runner':'A Blade Runner was there.',
      'A throng of faceless people':'A throng of faceless people was there.',
      'Masked killers':'Masked killers were there.',
      'A perfect stranger':'A perfect stranger was there.',
      'A hunted Replicant':'A hunted Replicant was there.',
      'No one but you':'No one else was there.'
    };
    return phrases[who]||who+' was there.';
  }
  function renderPersonalHistory(){
    if(!personalHistoryPanel)return;
    const get=key=>String(characterDraft[key]||'').trim();
    const story=document.getElementById('personalHistoryStory');
    const details=document.getElementById('personalHistoryDetails');
    const title=document.getElementById('personalHistoryTitle');
    story.replaceChildren();details.replaceChildren();
    const origin=get('origin');
    const originBlock=document.getElementById('personalHistoryOrigin');
    const originText=document.getElementById('personalHistoryOriginText');
    if(originBlock){originBlock.hidden=!origin;if(originText)originText.textContent=origin;}
    const when=get('memoryWhen'),who=get('memoryWho'),where=get('memoryWhere'),what=get('memoryWhat'),feeling=get('memoryFeeling'),memory=get('memory');
    const hasMemory=[origin,when,who,where,what,feeling,memory].some(Boolean);
    title.textContent=hasMemory?'A memory worth keeping.':'Your story begins here.';
    if(memory)addHistoryText(story,memory,'personal-history-free-text');
    const selected=[when,who,where,what,feeling].filter(Boolean);
    if(selected.length){
      let narrative='';
      if(when)narrative+='You remember a moment from '+when.charAt(0).toLowerCase()+when.slice(1)+'. ';
      if(who)narrative+=whoWasThereSentence(who)+' ';
      if(where)narrative+=where+'. ';
      if(what)narrative+=what+'. ';
      if(feeling)narrative+='It left you feeling '+feeling.toLowerCase()+'.';
      addHistoryText(story,narrative.trim());
    }
    if(!hasMemory)addHistoryText(story,'The moments, people and places that shaped this character will live here. Choose EDIT HISTORY to begin.');
    const relationship=[get('relationshipWho'),get('relationshipNature'),get('relationshipSituation'),get('relationship')];
    if(relationship.some(Boolean)){
      const section=document.createElement('section');section.className='personal-history-section';
      const heading=document.createElement('span');heading.className='personal-history-kicker';heading.textContent='KEY RELATIONSHIP';section.append(heading);
      const [relationWho,relationNature,relationSituation,relationDetails]=relationship;
      if(relationWho&&relationNature)addHistoryText(section,'Your relationship with '+relationWho.toLowerCase()+' is '+relationNature.toLowerCase()+'.');
      else if(relationWho)addHistoryText(section,'Your key relationship is with '+relationWho.toLowerCase()+'.');
      else if(relationNature)addHistoryText(section,'The relationship is '+relationNature.toLowerCase()+'.');
      addHistoryText(section,relationSituation);addHistoryText(section,relationDetails,'personal-history-free-text');details.append(section);
    }
    const home=get('home'),appearance=get('appearance');
    if(home||appearance){
      const section=document.createElement('section');section.className='personal-history-section';
      if(home){
        const homeHeading=document.createElement('span');homeHeading.className='personal-history-kicker';homeHeading.textContent='HOME';section.append(homeHeading);
        addHistoryText(section,home,'personal-history-detail-value');
      }
      if(appearance){
        const appearanceHeading=document.createElement('span');appearanceHeading.className='personal-history-kicker';appearanceHeading.textContent='APPEARANCE';section.append(appearanceHeading);
        addHistoryText(section,appearance,'personal-history-free-text');
      }
      details.append(section);
    }
    const editing=!personalHistoryEditor.hidden;
    personalHistoryReading.hidden=editing;
    if(personalHistoryReadingHeading)personalHistoryReadingHeading.hidden=editing;
    editPersonalHistory.hidden=editing;
  }
  function setPersonalHistoryEditing(editing){
    personalHistoryEditor.hidden=!editing;
    personalHistoryReading.hidden=editing;
    if(personalHistoryReadingHeading)personalHistoryReadingHeading.hidden=editing;
    editPersonalHistory.hidden=editing;
    if(!editing)renderPersonalHistory();
    // Move focus before hiding the control that was just pressed. This avoids
    // iOS Safari recalculating the visual viewport around a hidden focused button.
    requestAnimationFrame(()=>{
      if(editing){
        personalHistoryEditor.setAttribute('tabindex','-1');
        personalHistoryEditor.focus({preventScroll:true});
      }else{
        editPersonalHistory?.focus({preventScroll:true});
      }
    });
  }
  editPersonalHistory?.addEventListener('click',()=>setPersonalHistoryEditing(true));
  donePersonalHistory?.addEventListener('click',()=>setPersonalHistoryEditing(false));
  document.getElementById('randomPersonalHistory')?.addEventListener('click',()=>{
    personalHistoryEditor?.querySelectorAll('select[data-character]').forEach(select=>{
      const choices=Array.from(select.options).filter(option=>option.value!=='');
      if(!choices.length)return;
      const chosen=choices[Math.floor(Math.random()*choices.length)];
      select.value=chosen.value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    });
    renderPersonalHistory();
  });
  document.querySelectorAll('#personalHistoryEditor [data-character]').forEach(field=>{
    field.addEventListener('input',renderPersonalHistory);
    field.addEventListener('change',renderPersonalHistory);
  });
  renderPersonalHistory();
  if(!['origin','memoryWhen','memoryWho','memoryWhere','memoryWhat','memoryFeeling','memory','relationshipWho','relationshipNature','relationshipSituation','relationship','home','appearance'].some(key=>String(characterDraft[key]||'').trim()))setPersonalHistoryEditing(true);
      return Object.freeze({render:renderPersonalHistory,setEditing:setPersonalHistoryEditing,setCharacter(next){characterDraft=next||{};}});
    }
  });
})();
