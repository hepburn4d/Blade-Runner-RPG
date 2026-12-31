/* BUILD 0.5.441 — character portrait selection and rendering. */
(() => {
  'use strict';
  window.BRCharacterPortraits=Object.freeze({
    mount({character,persist,showDialog}) {
      let characterDraft=character;
      const persistCharacterDraft=persist;
      const showDialogWithoutControlFocus=showDialog;
// Character portraits are individual files; each character stores only its selected filename.
  const portraitFiles=Array.from({length:16},(_,index)=>'portrait-'+String(index+1).padStart(2,'0')+'.webp');
  const portraitBase='./assets/textures/';
  // Start fetching the small, fixed portrait set in the background so the picker is ready when opened.
  const portraitImageCache=new Map(portraitFiles.map(filename=>{
    const image=new Image();
    image.decoding='async';
    image.src=portraitBase+filename;
    return [filename,image];
  }));
  const portraitButton=document.getElementById('openPortraitPicker');
  const portraitDialog=document.getElementById('portraitPickerDialog');
  const portraitGrid=document.getElementById('portraitPickerGrid');
  function renderCharacterPortrait(){
    if(!portraitButton)return;
    const filename=portraitFiles.includes(characterDraft.profilePortrait)?characterDraft.profilePortrait:'';
    portraitButton.replaceChildren();
    if(filename){
      const image=document.createElement('img');
      image.src=portraitBase+filename;
      image.decoding='async';
      image.alt='Selected character portrait';
      image.className='profile-picture-image';
      portraitButton.append(image);
      portraitButton.classList.add('has-portrait');
    }else{
      const icon=document.createElement('span');
      icon.className='profile-picture-icon';
      icon.setAttribute('aria-hidden','true');
      const prompt=document.createElement('span');
      portraitButton.append(icon);
      portraitButton.classList.remove('has-portrait');
    }
  }
  function openPortraitPicker(){
    if(!portraitGrid||!portraitDialog)return;
    portraitGrid.replaceChildren();
    portraitFiles.forEach(filename=>{
      const option=document.createElement('button');
      option.type='button';
      option.className='portrait-option'+(characterDraft.profilePortrait===filename?' selected':'');
      option.setAttribute('aria-label','Select portrait '+filename.replace('portrait-','').replace('.webp',''));
      option.setAttribute('aria-pressed',String(characterDraft.profilePortrait===filename));
      const image=document.createElement('img');
      image.src=portraitBase+filename;
      image.alt='';
      image.loading='eager';
      image.decoding='async';
      option.append(image);
      option.addEventListener('click',()=>{
        characterDraft.profilePortrait=filename;
        persistCharacterDraft();
        renderCharacterPortrait();
        portraitDialog.close();
      });
      portraitGrid.append(option);
    });
    if(typeof portraitDialog.showModal==='function')showDialogWithoutControlFocus(portraitDialog);
    else portraitDialog.setAttribute('open','');
  }
  portraitButton?.addEventListener('click',openPortraitPicker);
  document.getElementById('closePortraitPicker')?.addEventListener('click',()=>portraitDialog?.close());
  document.getElementById('cancelPortraitPicker')?.addEventListener('click',()=>portraitDialog?.close());
  document.getElementById('clearPortrait')?.addEventListener('click',()=>{
    delete characterDraft.profilePortrait;
    persistCharacterDraft();
    renderCharacterPortrait();
    portraitDialog?.close();
  });
  portraitDialog?.addEventListener('click',event=>{
    if(event.target===portraitDialog)portraitDialog.close();
  });
  renderCharacterPortrait();
      return Object.freeze({render:renderCharacterPortrait,open:openPortraitPicker,setCharacter(next){characterDraft=next||{};}});
    }
  });
})();
