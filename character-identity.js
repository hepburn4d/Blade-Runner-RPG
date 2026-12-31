/* BUILD 0.5.441 — character type, Replicant designation and date identity. */
(() => {
  'use strict';
  window.BRCharacterIdentity=Object.freeze({
    mount({character,persist,refreshArchetypes}) {
      let characterDraft=character;
      const persistCharacterDraft=persist;
// Replicant serial designations use the app's requested AA1-1.11-style convention.
  const replicantNicknameField=document.getElementById('replicantNicknameField');
  const characterNameField=document.querySelector('[data-character="name"]');
  const replicantNicknameInput=document.querySelector('[data-character="nickname"]');
  function generateReplicantDesignation(){
    const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const pick=max=>Math.floor(Math.random()*max);
    return letters[pick(26)]+letters[pick(26)]+pick(10)+'-'+(1+pick(9))+'.'+String(pick(100)).padStart(2,'0');
  }
  function refreshReplicantIdentity(generateIfNeeded=false){
    const isReplicant=document.querySelector('[data-character="type"]')?.value==='Replicant';
    const nameLine=document.querySelector('.identity-name-line');
    const designationPattern=/^[A-Z]{2}\\d-\\d\\.\\d{2}$/;
    if(replicantNicknameField)replicantNicknameField.hidden=!isReplicant;
    nameLine?.classList.toggle('is-replicant',isReplicant);
    if(characterNameField)characterNameField.placeholder=isReplicant?'Serial designation':'Enter your name';
    if(!isReplicant){
      if(generateIfNeeded&&characterNameField&&designationPattern.test(characterNameField.value.trim())){
        characterNameField.value=characterDraft.humanName||'';
        characterDraft.name=characterNameField.value;
        persistCharacterDraft();
      }
      return;
    }
    if(generateIfNeeded&&characterNameField&&!designationPattern.test(characterNameField.value.trim())){
      characterDraft.humanName=characterNameField.value.trim();
      characterNameField.value=generateReplicantDesignation();
      characterDraft.name=characterNameField.value;
      persistCharacterDraft();
    }
  }
  document.querySelector('[data-character="type"]')?.addEventListener('change',()=>refreshReplicantIdentity(true));
  refreshReplicantIdentity(false);

  // Keep legacy text dates when upgrading, then supply a sensible default for the selected character type.
  const birthDateField=document.querySelector('[data-character="birthDate"]');
  const birthDateLabel=document.getElementById('birthDateLabel');
  const birthDateDefaults={Human:'1990-01-01',Replicant:'2036-01-01'};
  function normaliseBirthDate(value){
    if(!value)return '';
    if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
    const match=value.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if(!match)return '';
    const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
    const month=months.findIndex(name=>name.toLowerCase()===match[2].toLowerCase());
    if(month<0)return '';
    const day=Number(match[1]),year=Number(match[3]);
    const date=new Date(Date.UTC(year,month,day));
    if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month||date.getUTCDate()!==day)return '';
    return year+'-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
  }
  function formatIdentityDate(value){
    if(!value)return '';
    const parts=value.split('-').map(Number);
    if(parts.length!==3||!parts.every(Number.isFinite))return '';
    const date=new Date(parts[0],parts[1]-1,parts[2]);
    return date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}).toUpperCase();
  }
  function refreshBirthDateDisplay(){
    if(!birthDateLabel)return;
    const type=document.querySelector('[data-character="type"]')?.value||'';
    const prefix=type==='Replicant'?'INCEPT DATE':'BIRTH DATE';
    const formatted=formatIdentityDate(birthDateField?.value||'');
    birthDateLabel.textContent=formatted?prefix+'  ·  '+formatted:'SELECT '+prefix;
    if(birthDateField)birthDateField.setAttribute('aria-label',prefix);
  }
  function refreshBirthDateType(){
    const type=document.querySelector('[data-character="type"]')?.value||'';
    if(!birthDateField||!birthDateDefaults[type]){refreshBirthDateDisplay();return;}
    const current=normaliseBirthDate(birthDateField.value||characterDraft.birthDate||'');
    if(!current||Object.values(birthDateDefaults).includes(current)){
      birthDateField.value=birthDateDefaults[type];
      characterDraft.birthDate=birthDateField.value;
      persistCharacterDraft();
    }else if(birthDateField.value!==current){
      birthDateField.value=current;
      characterDraft.birthDate=current;
      persistCharacterDraft();
    }
    refreshBirthDateDisplay();
  }
  if(birthDateField){
    const migrated=normaliseBirthDate(characterDraft.birthDate||'');
    if(migrated){birthDateField.value=migrated;characterDraft.birthDate=migrated;}
    birthDateField.addEventListener('change',()=>{characterDraft.birthDate=birthDateField.value;persistCharacterDraft();refreshBirthDateDisplay();});
    // Keep the entire visible date field reliably clickable, including browsers with a small native picker indicator.
    birthDateLabel?.parentElement?.addEventListener('click',event=>{
      if(event.target===birthDateField)return;
      if(typeof birthDateField.showPicker==='function'){
        try{birthDateField.showPicker();}catch(_){birthDateField.focus();}
      }else birthDateField.focus();
    });
  }
  document.querySelector('[data-character="type"]')?.addEventListener('change',refreshBirthDateType);
  refreshBirthDateType();
  refreshArchetypes(); // Re-filter the list after restoring the saved Human/Replicant type.
      return Object.freeze({refreshReplicantIdentity,refreshBirthDateType,refreshBirthDateDisplay,setCharacter(next){characterDraft=next||{};}});
    }
  });
})();
