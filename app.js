(() => {
  const views = [...document.querySelectorAll('.view')];
  const navItems = [...document.querySelectorAll('.nav-item')];
  const playerNav = document.getElementById('playerNav');
  const modeSwitch = document.getElementById('modeSwitch');
  const modeLabel = document.getElementById('modeLabel');
  const welcomeText = document.getElementById('welcomeText');
  let mode = localStorage.getItem('br-companion-mode') || 'runner';
  const lastViewKeys = { runner: 'br-last-runner-view', player: 'br-last-player-view' };
  const defaultViews = { runner: 'cases', player: 'player-profile' };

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
    const rememberedView = localStorage.getItem(lastViewKeys[mode]);
    showView(rememberedView || defaultViews[mode]);
  }
  function showView(name) {
    if(name!=='cases'&&document.body.classList.contains('case-file-open')&&document.documentElement.dataset.mode==='runner')document.querySelector('#caseWorkspace .case-overlay-close')?.click();
    const target = document.getElementById('view-' + name);
    if (!target) return;
    const activeMode = document.documentElement.dataset.mode === 'player' ? 'player' : 'runner';
    const belongsToMode = activeMode === 'player'
      ? (target.classList.contains('player-view') || name.startsWith('player-'))
      : (!target.classList.contains('player-view') && !name.startsWith('player-'));
    if (belongsToMode) {
      try { localStorage.setItem(lastViewKeys[activeMode], name); } catch (_) {}
    }
    views.forEach(view => {
      const active = view === target;
      view.classList.toggle('active', active);
      view.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    navItems.forEach(item => {
      const active = item.dataset.view === name || (item.dataset.view === 'player-profile' && ['player-profile','player-stats','player-gear','player-status'].includes(name)) || (item.dataset.view === 'player-more' && name === 'player-city-map');
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    const brandSubtitle=document.getElementById('brandSubtitle');
    if(brandSubtitle)brandSubtitle.textContent=({
      'cases':'CASE FILE',
      'runner-locations':'LOCATION DATABASE',
      'campaign':'INCIDENT DATABASE',
      'runner-more':'RESTRICTED ARCHIVES',
      'player-story':'TIME REPORT',
      'player-dice':'IMPACT ASSESSMENT',
      'player-more':'ARCHIVES'
    })[name]||(document.documentElement.dataset.mode==='runner'?'CASE FILE':'PROFILE DATABASE');
    document.querySelectorAll('[data-character-tab]').forEach(item => {
      const active = item.dataset.characterTab === name;
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    document.getElementById('mainContent')?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'auto'});
  }
  modeSwitch.addEventListener('click', () => setMode(mode === 'runner' ? 'player' : 'runner'));
  navItems.forEach(item => item.addEventListener('click', () => showView(item.dataset.view)));
  document.querySelectorAll('[data-character-tab]').forEach(item => item.addEventListener('click', () => showView(item.dataset.characterTab)));

  // Game Runner location index, stored locally on this device.
  const locationEnvironments=['Abandoned','Bleak','Blocked','Breached','Chaotic','Claustrophobic','Cluttered','Confined','Crowded','Damaged','Dangerous','Dark','Decaying','Empty','Familiar','Garish','Hazy','Hidden','Isolated','Large','Lavish','Luxurious','Maze-like','Neon-lit','Noisy','Open','Rain-soaked','Ruined','Safe','Secret','Silent','Simple','Small','Stinking','Subsurface','Towering'];
  const locationPlaces=['Alley','Apartment','Arcade','Bank','Bar','Bazaar','Casino','Clinic','Club','Construction site','Data Center','Dock','Facility','Factory','Garage','Headquarters','Home','Hospital','Hotel','Lab','Library','Lobby','Monument','Municipal building','Nightclub','Office','Restaurant','Rooftop','Ruin','Safehouse','Shop','Street','Transit hub','Tunnel','Viaduct','Warehouse'];
  const locationStorageKey='br-runner-locations';
  const officialLocationSeed=[["Sector 1 — Entertainment District","Nightclub Row",["1–2 The Snake Pit","3–4 Early Q","5–6 Metropolis"]],["Sector 1 — Entertainment District","Red Light District",["1–2 Happy Jack’s Casino","3–4 Paradise Evolution","5–6 Kumite"]],["Sector 1 — Entertainment District","Beauty Parlors",["1–2 Bright Eyes Beauty Salon","3–4 Aphrodite","5–6 Roxbox"]],["Sector 1 — Entertainment District","Mid-City",["1–2 Rag Row","3–4 Magazine Mile","5–6 A & B Sports Arena"]],["Sector 2 — Arts District","Hysteria Hall",["1–2 Arcade","3–4 Multiplex","5–6 Crazy Legs Larry Used Autos"]],["Sector 2 — Arts District","University of Los Angeles",["1–2 University Library","3–4 Dean’s Office","5–6 Student Dorms"]],["Sector 2 — Arts District","University of Los Angeles Medical Center",["1–2 Medical Research Lab","3–4 Coma Ward","5–6 Hospital Basement"]],["Sector 4 — Industrial District","Wallace HQ",["1–2 Reception Area","3 Wallace Records Library","4 Memory Vaults","5–6 Executive Suite"]],["Sector 4 — Industrial District","Chinatown",["1–2 Ona Bar","3–4 Shanghai Export & Import","5–6 Hutong Alley"]],["Sector 4 — Industrial District","DNA Row",["1–2 MirrorWare Industries","3–4 Atinko Biowares","5–6 Nekko Corporation"]],["Sector 4 — Industrial District","Hawker’s Circle",["1 Kingston Kitchen","2 Runner Surplus","3 Piss Alley","4 Howey Lee’s","5 Karma Bar","6 Kabukicho Arcade"]],["Sector 4 — Industrial District","Animoid Row",["1 Van Ness Pet Hospital","2 The Fish Ladies","3 Runciters Zoological","4 The Dragonfly","5 Prawn Shop & Aquatic Emporium","6 Abdul Ben Hassan’s Reptiles"]],["Sector 5 — Central District","LAPD Headquarters",["1 Rep Detect Unit","2 Armory","3 Crime Lab","4 Mainframe","5 Morgue","6 Training Grounds"]],["Sector 5 — Central District","City Hall",["1 City Hall Grand Stairs","2 LA Courthouse","3 Press Area","4 Independent Sentinel","5 Mayor’s Office","6 District Attorney’s Office"]],["Sector 5 — Central District","Little Tokyo Shopping District",["1 White Dragon Noodle Bar","2 Burger Burger Burger","3 Shinjuku Alley","4–5 Vending Mall","6 Edo Megastore"]],["Sector 5 — Central District","Bar District",["1–2 Naplopo","3–4 Bibi’s Bar","5–6 Level 44"]],["Sector 5 — Central District","LAPD Housing",["1–2 Burt Jackson Block","3–4 Venderton Gardens","5–6 Black’n’Blue Bar"]],["Sector 9 — Commercial District","Fashion District",["1–2 Razdora Eatery","3–4 Markova Ballroom","5–6 Ogilvy’s Auction"]],["Sector 9 — Commercial District","Financial District",["1–2 LA Stock Exchange","3–4 Walton Gardens","5–6 Shaw Financial"]],["Sector 9 — Commercial District","Grand Central Market",["1–2 Wakasani’s Seafood","3–4 Mumbai Spice Co","5–6 Walter & Knecht Antique Books"]],["Sector 9 — Commercial District","La Central Library",["1–2 Grand Lobby","3–4 Newspaper Archive","5–6 Special Collection Vault"]],["Sector 9 — Commercial District","Retirement Row",["1–2 LA Viaduct","3–4 Abandoned Subway Station","5–6 Crashed Spinner"]],["Sector 12 — LAX Spaceport","LAX",["1–2 Off-World Spaceport Terminal","3 On-World Domestic Terminal","4 Control Tower","5 Customs Office","6 Hotel Madison"]],["Sector 12 — LAX Spaceport","Warehouse District",["1–2 Logistics Hub D","3–4 Maeve’s Bar","5–6 Container Crane 141"]],["Sector 12 — LAX Spaceport","Sea Wall Docks",["1–2 LA Queen, Smuggler Ship","3–4 Sea Wall Watch Station","5–6 Wreck of Empress Sarah"]],["Beyond Downtown","The Energy Empire",["1–2 Protein Farm","3–4 Power Plant","5–6 Transport Hub"]],["Beyond Downtown","Los Angeles Hills",["1–2 Refugee Camp","3–4 Low Income Housing Project","5–6 Abandoned Building Site"]],["Beyond Downtown","Santa Barbara",["1–2 De Vries Mansion","3–4 Jenkins Family Estate","5–6 Abandoned Resort"]],["Beyond Downtown","San Diego Trash Mesa",["1–2 Labor Camp","3–4 Off-Grid R&D Lab","5–6 Scavenge Yard"]],["Beyond Downtown","The Kipple",["1–2 Crashed Transport","3–4 Scavenger Camp","5–6 Waste Processing Station"]]];
  const officialLocationSeedKey='br-runner-official-locations-p226-227';

  let runnerLocations=[];try{runnerLocations=JSON.parse(localStorage.getItem(locationStorageKey)||'[]')}catch(_){runnerLocations=[]}
  if(!Array.isArray(runnerLocations))runnerLocations=[];
  if(!localStorage.getItem(officialLocationSeedKey)){
    const existingIds=new Set(runnerLocations.map(item=>item.id));
    officialLocationSeed.forEach(([sector,area,entries],index)=>{
      const id='official-p226-227-'+String(index+1).padStart(2,'0');
      if(!existingIds.has(id))runnerLocations.push({id,name:area,place:'',environment:'DEFAULT LOCATION',sector,description:entries.join('\\n')+'\\n\\nSource: Core Rulebook, pp. 226–227.',official:true});
    });
    try{localStorage.setItem(locationStorageKey,JSON.stringify(runnerLocations));localStorage.setItem(officialLocationSeedKey,'1');}catch(_){}
  }

  const shopDataSeed=[{"id":"shop-runner-surplus","name":"RUNNER SURPLUS","place":"Hawker’s Circle · Chinatown","sector":"Sector 4 — Industrial District","environment":"BLACK MARKET ARMOURER","description":"An unlicensed backroom dealer dealing in civilian weapons and equipment. Prices are steep, serial numbers are sometimes filed away, and anything resembling LAPD issue is conspicuously absent.","shop":true,"stock":[".357 Subcompact",".357 Magnum","PK-D M1887 20 Gauge","Ender Scope Rifle","Ender Assault Rifle","Survival Knife","Brass Knuckles","Pepper Spray"]},{"id":"shop-mirrorware","name":"MIRRORWARE EXCHANGE","place":"DNA Row · Chinatown","sector":"Sector 4 — Industrial District","environment":"SYNTHETIC SYSTEMS & AUGMENTATION","description":"A polished showroom of biometric interfaces, ocular systems and discreet synthetic upgrades. The sales staff never ask why you need a replacement part.","shop":true,"stock":["Biometric Reader","Ocular Implant","Cochlear Implants","Medical Implant","Prosthetic Arm","Prosthetic Leg","Synaptic Implants"]},{"id":"shop-piss-alley","name":"NEON NECESSITIES","place":"Piss Alley · Chinatown","sector":"Sector 4 — Industrial District","environment":"STREET MARKET / GENERAL GOODS","description":"A narrow counter beneath flickering signage, selling field essentials, medical supplies and small conveniences to people who prefer not to be remembered. No official LAPD equipment is stocked.","shop":true,"stock":["Glue Medical Adhesive","Instant Fix","Soviet Happy","Ko-Kuma","Premium clothes"]},{"id":"shop-lapd-armory","name":"LAPD RDU ARMORY","place":"LAPD Tower · Sector 5","sector":"Sector 5 — Central District","environment":"AUTHORISED DEPARTMENT ISSUE","description":"The primary source for police equipment, service weapons, approved ammunition and protective gear. Purchases are recorded against the officer’s personnel file and supplied at standard issue prices.","shop":true,"restricted":false,"stock":["PK-D 5223 Blaster","PK-D FKM890 Blaster","Police Undershirt Armor","Police Multi-Tool Bracer","Police Heavy Duty Street Gear","Police Truncheon","PK-D 5223 Blaster · .44 Caseless","PK-D 5223 Blaster · Sonic Round","PK-D 5223 Blaster · .222 Rifle Round","PK-D FKM890 · Sonic Round","PK-D FKM890 · Sonic Blast"]}];
  const shopSeedKey='br-runner-shop-locations-v2';
  if(!localStorage.getItem(shopSeedKey)){
    shopDataSeed.forEach(shop=>{const existing=runnerLocations.find(x=>x.id===shop.id);if(existing){existing.stock=shop.stock;existing.description=shop.description;existing.restricted=shop.restricted||false;existing.environment=shop.environment;}else runnerLocations.push({...shop,official:true});});
    try{localStorage.setItem(locationStorageKey,JSON.stringify(runnerLocations));localStorage.setItem(shopSeedKey,'1');}catch(_){}
  }
  runnerLocations.sort((x,y)=>(x.name||x.place||'').localeCompare(y.name||y.place||'',undefined,{sensitivity:'base'}));
  const locationList=document.getElementById('runnerLocationList');
  const locationSectorFilter=document.getElementById('locationSectorFilter');
  const locationTypeFilter=document.getElementById('locationTypeFilter');
  const locationFilterCurrent=document.getElementById('locationFilterCurrent');
  const locationDialog=document.getElementById('createLocationDialog');
  const locationEnvironment=document.getElementById('locationEnvironment');
  const locationPlace=document.getElementById('locationPlace');
  const locationDescription=document.getElementById('locationDescription');
  const locationName=document.getElementById('locationName');
  const locationSector=document.getElementById('locationSector');
  const locationTitle=document.getElementById('createLocationTitle');
  const locationSaveButton=document.getElementById('saveLocation');
  let editingLocationId=null;
  function getShopPrice(name){
    if(weaponData[name])return {category:name.includes(' · ')?'AMMO':'WEAPON',cost:Number(weaponData[name].cost)||1,description:weaponData[name].notes||weaponData[name].type};
    if(armorData[name])return {category:'ARMOR',cost:Number(armorData[name].cost)||1,description:armorData[name].effect};
    const synthetic={'Altered Appearance':{cost:4,description:'Cosmetic reconstruction; premium surgical service.'},'Biometric Reader':{cost:6,description:'Proximity and touch personal identification.'},'Ocular Implant':{cost:8,description:'Advantage to OBSERVATION in darkness; KIA uplink.'},'Cochlear Implants':{cost:8,description:'Advantage to OBSERVATION when listening.'},'Medical Implant':{cost:6,description:'Removes the permanent effect of a critical injury.'},'Prosthetic Arm':{cost:10,description:'Advantage to FORCE when using arm strength; base Damage 2 for unarmed attacks.'},'Prosthetic Leg':{cost:10,description:'Advantage to MOBILITY when running or jumping.'},'Synaptic Implants':{cost:12,description:'Draw an extra initiative card and choose which to use.'}};
    if(synthetic[name])return {category:'UPGRADE',...synthetic[name]};
    const basic={'Badge':{cost:1,category:'GEAR'},'Knowledge Integration Assistant':{cost:2,category:'GEAR'},'Voight-Kampff Machine':{cost:2,category:'GEAR'},'Baseline Test Machine':{cost:2,category:'GEAR'},'Police Shield':{cost:2,category:'GEAR'},'Zip Ties':{cost:1,category:'GEAR'},'Standard Handcuffs':{cost:1,category:'GEAR'},'Tear Gas Grenade':{cost:1,category:'GEAR'},'Flash-Bang Grenade':{cost:1,category:'GEAR'},'Sonic Grenade':{cost:1,category:'GEAR'},'Sonic Charge':{cost:2,category:'GEAR'},'Glue Medical Adhesive':{cost:1,category:'GEAR'},'Surgeon’s Field Kit':{cost:2,category:'GEAR'},'Instant Fix':{cost:1,category:'GEAR'},'Soviet Happy':{cost:1,category:'GEAR'},'Ko-Kuma':{cost:1,category:'GEAR'},'Premium clothes':{cost:1,category:'GEAR'}};
    return basic[name]?{...basic[name],description:gearData[name]||'Core Rulebook equipment.'}:null;
  }
  function isItemOwned(name,category){return category==='WEAPON'?(characterDraft.weaponsList||[]).includes(name):category==='AMMO'?false:category==='ARMOR'?characterDraft.armor===name:(characterDraft.additionalGear||[]).includes(name)}
  function buyShopItem(name,price){const balance=Number(characterDraft['chinyen points']||0);if(balance<price.cost||isItemOwned(name,price.category))return;characterDraft['chinyen points']=String(balance-price.cost);if(price.category==='WEAPON'){if(!Array.isArray(characterDraft.weaponsList))characterDraft.weaponsList=[];if(characterDraft.weaponsList.length>=3){alert('Your Field Kit already has the maximum of three weapons.');characterDraft['chinyen points']=String(balance);return;}characterDraft.weaponsList.push(name)}else if(price.category==='ARMOR'){characterDraft.armor=name;characterDraft.armorEquipped=false}else{if(!Array.isArray(characterDraft.additionalGear))characterDraft.additionalGear=[];characterDraft.additionalGear.push(name)}persistCharacterDraft();refreshCurrencyValues();refreshCharacterCalculations();refreshInventorySummary();renderSelectionList('gearList','additionalGear','No additional gear recorded.');renderSelectionList('weaponList','weaponsList','No weapons recorded.');refreshArmorDetails();}
  function sellFieldKitItem(name,category){const issued=new Set(['Badge','Knowledge Integration Assistant','PK-D 5223 Blaster','PK-D FKM890 Blaster','Police Undershirt Armor','Police Multi-Tool Bracer','Detective Special Spinner','Police Truncheon']);if((characterDraft.lapdIssuedItems||[]).includes(name)||issued.has(name)){alert('LAPD-issued equipment cannot be sold.');return}const price=getShopPrice(name);if(!price){alert('This item has no resale value in the shop catalogue.');return}const resale=Math.max(1,Math.ceil(price.cost/2));if(!confirm('Sell '+name+' for '+resale+' Chinyen Point'+(resale===1?'':'s')+'?'))return;if(category==='WEAPON'){characterDraft.weaponsList=(characterDraft.weaponsList||[]).filter(x=>x!==name);characterDraft.equippedWeapons=(characterDraft.equippedWeapons||[]).filter(x=>x!==name)}else if(category==='ARMOR'){characterDraft.armor='';characterDraft.armorEquipped=false}else characterDraft.additionalGear=(characterDraft.additionalGear||[]).filter(x=>x!==name);characterDraft['chinyen points']=String(Number(characterDraft['chinyen points']||0)+resale);persistCharacterDraft();refreshCurrencyValues();refreshCharacterCalculations();refreshInventorySummary();renderSelectionList('gearList','additionalGear','No additional gear recorded.');renderSelectionList('weaponList','weaponsList','No weapons recorded.');refreshArmorDetails();renderRunnerLocations();}
  function renderRunnerLocations(){
    if(!locationList)return;
    locationList.replaceChildren();
    const activeSector=locationSectorFilter?.value||'';
    if(locationFilterCurrent)locationFilterCurrent.textContent=activeSector||'ALL SECTORS';
    const activeType=locationTypeFilter?.value||'all';
    const visibleLocations=runnerLocations.filter(location=>(!activeSector||location.sector===activeSector)&&(activeType==='hidden'?!!location.hidden:!location.hidden&&(activeType==='all'||(activeType==='official'?!!location.official&&!location.shop:activeType==='shop'?!!location.shop:activeType==='case'?!!location.caseGenerated:activeType==='created'?(!location.official&&!location.caseGenerated):false))));
    if(!visibleLocations.length){const empty=document.createElement('p');empty.className='muted location-empty';empty.textContent=runnerLocations.length?'No locations found in this sector.':'No locations recorded. Create a location to begin building your city index.';locationList.append(empty);return;}
    visibleLocations.forEach(location=>{
      const card=document.createElement('article');card.className='runner-location-card';
      if(location.official)card.classList.add('official-location-card');
      const top=document.createElement('div');top.className='runner-location-card-top';top.setAttribute('role','button');top.setAttribute('tabindex','0');top.setAttribute('aria-expanded','false');top.setAttribute('aria-label','Expand '+(location.name||location.place));
      const details=document.createElement('div');details.className='runner-location-card-details';
      const environment=document.createElement('span');environment.className='data-label';environment.textContent=location.environment;
      const place=document.createElement('h2');place.textContent=location.name||location.place;
      const subline=document.createElement('div');subline.className='runner-location-card-subline';
      const placeText=document.createElement('span');placeText.textContent=location.name?location.place:'';
      subline.append(placeText);
      if(location.sector){const sector=document.createElement('span');sector.textContent=location.sector;subline.append(sector);}
      if(location.official){details.append(place,subline);}else{details.append(environment,place,subline);}top.append(details);
      const descriptionPanel=document.createElement('div');descriptionPanel.className='runner-location-description';descriptionPanel.hidden=true;
      const toggleLocation=()=>{const expanded=!descriptionPanel.hidden;descriptionPanel.hidden=expanded;top.setAttribute('aria-expanded',String(!expanded));};
      top.addEventListener('click',toggleLocation);
      top.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleLocation();}});
      if(location.caseEntries?.length){const list=document.createElement('ul');list.className='location-entry-list';location.caseEntries.forEach(entry=>{const item=document.createElement('li');item.textContent=(entry.caseTitle||'CASE')+' · '+(entry.whyVisited||'Investigation')+' — '+(entry.description||'');list.append(item)});descriptionPanel.append(list)}else if(location.description){
        if(location.official){
          const list=document.createElement('ul');list.className='location-entry-list';
          location.description.split('\\n').filter(line=>line&&!line.startsWith('Source:')).forEach(line=>{const item=document.createElement('li');item.textContent=line;list.append(item);});
          descriptionPanel.append(list);
          const source=document.createElement('span');source.className='location-source-tag';source.textContent='CORE RULEBOOK · PP. 226–227';descriptionPanel.append(source);
        }else{const description=document.createElement('p');description.textContent=location.description;descriptionPanel.append(description);}
      }
      if(location.shop){
        const shop=document.createElement('section');shop.className='runner-shop-panel';
        const balance=document.createElement('div');balance.className='shop-balance';const current=Number(characterDraft['chinyen points']||0);balance.textContent='CURRENT CHINYEN · '+current;shop.append(balance);
        const intro=document.createElement('p');intro.className='shop-intro';intro.textContent=location.restricted?'Department issue is not available for private purchase. Use the official LAPD requisition process.':'Prices are listed in Chinyen Points. Purchased items are added directly to the active character’s Field Kit.';shop.append(intro);
        (location.stock||[]).forEach(itemName=>{const price=getShopPrice(itemName);if(!price)return;const row=document.createElement('div');row.className='shop-stock-row';const info=document.createElement('div');info.className='shop-stock-info';const title=document.createElement('strong');title.textContent=itemName;const meta=document.createElement('small');meta.textContent=price.category+' · '+price.cost+' CHINYEN';const desc=document.createElement('p');desc.textContent=price.description||'';info.append(title,meta,desc);const buy=document.createElement('button');buy.type='button';buy.className='outline-button shop-buy';const policeOnly=['Police Truncheon','Police Heavy Duty Street Gear','Police Undershirt Armor','Police Multi-Tool Bracer','Police Shield','Badge','Knowledge Integration Assistant','PK-D 5223 Blaster','PK-D FKM890 Blaster'];const policeItem=policeOnly.includes(itemName);const blackMarketMarkup=location.id==='shop-lapd-armory'?1:(price.category==='WEAPON'||price.category==='AMMO'?2:1);const askingPrice=price.cost*blackMarketMarkup;meta.textContent=price.category+' · '+askingPrice+' CHINYEN'+(blackMarketMarkup>1?' · UNOFFICIAL SUPPLIER ×2':'');buy.textContent='BUY';buy.disabled=(policeItem&&location.id!=='shop-lapd-armory')||current<askingPrice||isItemOwned(itemName,price.category);buy.addEventListener('click',event=>{event.stopPropagation();buyShopItem(itemName,{...price,cost:askingPrice});renderRunnerLocations();});row.append(info,buy);shop.append(row)});
        descriptionPanel.append(shop);
      }
            const actions=document.createElement('div');actions.className='runner-location-actions';
      if(location.official){
        const visibility=document.createElement('button');visibility.type='button';visibility.className='outline-button runner-location-visibility';visibility.textContent=location.hidden?'SHOW':'HIDE';
        visibility.setAttribute('aria-label',(location.hidden?'Show ':'Hide ')+(location.name||location.place));
        visibility.addEventListener('click',event=>{event.stopPropagation();location.hidden=!location.hidden;try{localStorage.setItem(locationStorageKey,JSON.stringify(runnerLocations));}catch(_){}renderRunnerLocations();});
        actions.append(visibility);
      }else{
        const remove=document.createElement('button');remove.type='button';remove.className='outline-button danger-outline runner-location-delete';remove.textContent='DELETE';remove.setAttribute('aria-label','Delete '+(location.name||location.place));
        remove.addEventListener('click',event=>{event.stopPropagation();runnerLocations=runnerLocations.filter(item=>item.id!==location.id);localStorage.setItem(locationStorageKey,JSON.stringify(runnerLocations));renderRunnerLocations();});
        const edit=document.createElement('button');edit.type='button';edit.className='outline-button runner-location-edit';edit.textContent='EDIT';edit.setAttribute('aria-label','Edit '+(location.name||location.place));
        edit.addEventListener('click',event=>{event.stopPropagation();openEditLocation(location.id);});actions.append(edit,remove);
      }
      descriptionPanel.append(actions);
      card.append(top,descriptionPanel);
      locationList.append(card);
    });
  }
  locationSectorFilter?.addEventListener('change',renderRunnerLocations);
  locationTypeFilter?.addEventListener('change',renderRunnerLocations);
  function openCreateLocation(){
    if(!locationDialog)return;
    editingLocationId=null;
    if(locationTitle)locationTitle.textContent='CREATE LOCATION';
    if(locationSaveButton)locationSaveButton.textContent='SAVE LOCATION';
    locationEnvironment.value='';locationPlace.value='';locationDescription.value='';locationName.value='';locationSector.value='';
    showDialogWithoutControlFocus(locationDialog);
  }
  function openEditLocation(id){
    const location=runnerLocations.find(item=>item.id===id);if(!location||!locationDialog)return;
    editingLocationId=id;
    if(locationTitle)locationTitle.textContent='EDIT LOCATION';
    if(locationSaveButton)locationSaveButton.textContent='SAVE CHANGES';
    locationEnvironment.value=location.environment||'';
    locationPlace.value=location.place||'';
    locationDescription.value=location.description||'';
    locationName.value=location.name||'';
    locationSector.value=location.sector||'';
    showDialogWithoutControlFocus(locationDialog);
  }
  document.getElementById('openCreateLocation')?.addEventListener('click',openCreateLocation);
  document.getElementById('closeCreateLocation')?.addEventListener('click',()=>locationDialog?.close());
  locationDialog?.addEventListener('click',event=>{if(event.target===locationDialog)locationDialog.close();});
  document.getElementById('generateLocation')?.addEventListener('click',()=>{
    locationEnvironment.value=locationEnvironments[Math.floor(Math.random()*locationEnvironments.length)];
    locationPlace.value=locationPlaces[Math.floor(Math.random()*locationPlaces.length)];
  });
  document.getElementById('saveLocation')?.addEventListener('click',()=>{
    const environment=locationEnvironment.value.trim(),place=locationPlace.value.trim(),description=locationDescription.value.trim(),name=locationName.value.trim(),sector=locationSector.value;
    if(!environment||!place){(!environment?locationEnvironment:locationPlace).focus();return;}
    if(editingLocationId){
      const index=runnerLocations.findIndex(item=>item.id===editingLocationId);
      if(index>=0)runnerLocations[index]={...runnerLocations[index],name,environment,place,sector,description,updatedAt:new Date().toISOString()};
    }else{
      runnerLocations.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,environment,place,sector,description,createdAt:new Date().toISOString()});
    }
    runnerLocations.sort((x,y)=>(x.name||x.place).localeCompare(y.name||y.place,undefined,{sensitivity:'base'}));
    try{localStorage.setItem(locationStorageKey,JSON.stringify(runnerLocations));}catch(_){}
    renderRunnerLocations();editingLocationId=null;locationDialog.close();
  });
  // Initial location rendering is deferred until character and shop data are initialized.

  // Return to the exact Game Runner or Player section that opened the city map.
  let mapReturnView='player-more';
  function openCityMapFrom(returnView){
    mapReturnView=returnView;
    const image=document.getElementById('cityMapImage');
    if(image&&!image.hasAttribute('src')&&image.dataset.src){
      image.src=image.dataset.src;
    }
    showView('player-city-map');
  }
  document.getElementById('openRunnerCityMap')?.addEventListener('click',()=>{
    openCityMapFrom('runner-more');
  });
  document.getElementById('closeCityMap')?.addEventListener('click',()=>showView(mapReturnView));

  document.querySelectorAll('[data-go]').forEach(item => item.addEventListener('click', () => {
    const destination=item.dataset.go;
    if(destination==='player-city-map'){
      const activeView=views.find(view=>view.classList.contains('active'));
      const returnView=activeView?.id.replace(/^view-/,'')||(mode==='player'?'player-more':'runner-more');
      openCityMapFrom(returnView);
      return;
    }
    showView(destination);
  }));

  // Game Runner NPC files — private browser-local records.
  const runnerNpcStorageKey='br-runner-npc-files';
  let runnerNpcFiles=[];
  try{runnerNpcFiles=JSON.parse(localStorage.getItem(runnerNpcStorageKey)||'[]');}catch(_){runnerNpcFiles=[];}
  if(!Array.isArray(runnerNpcFiles))runnerNpcFiles=[];
  const runnerNpcDialog=document.getElementById('runnerNpcDialog');
  const createRunnerNpcDialog=document.getElementById('createRunnerNpcDialog');
  const runnerNpcList=document.getElementById('runnerNpcList');
  const runnerNpcForm=document.getElementById('runnerNpcForm');
  let editingRunnerNpcId=null;
  function saveRunnerNpcFiles(){try{localStorage.setItem(runnerNpcStorageKey,JSON.stringify(runnerNpcFiles));}catch(_){}renderRunnerNpcFiles();}
  function renderRunnerNpcFiles(){
    if(!runnerNpcList)return;runnerNpcList.replaceChildren();
    if(!runnerNpcFiles.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No NPC files recorded. Create an NPC to begin your personnel index.';runnerNpcList.append(empty);return;}
    [...runnerNpcFiles].sort((x,y)=>(x.name||'').localeCompare(y.name||'')).forEach(npc=>{
      const card=document.createElement('article');card.className='runner-npc-card';
      const header=document.createElement('button');header.type='button';header.className='runner-npc-card-header';header.setAttribute('aria-expanded','false');
      const title=document.createElement('strong');title.textContent=npc.name||'Unnamed NPC';
      const attitude=(['FAVOURABLE','INDIFFERENT','HOSTILE'].includes(npc.attitude)?npc.attitude:'INDIFFERENT');
      const disposition=document.createElement('span');disposition.className='npc-attitude npc-attitude-'+attitude.toLowerCase();disposition.textContent=attitude;
      const role=document.createElement('small');role.textContent=npc.role||'PERSONNEL FILE';
      const indicator=document.createElement('span');indicator.className='runner-npc-indicator';indicator.textContent='+';
      const details=document.createElement('div');details.className='runner-npc-card-details';details.hidden=true;
      header.append(document.createElement('span'));header.firstChild.className='runner-npc-card-copy';header.firstChild.append(title,role,disposition);header.append(indicator);
      const addField=(label,value)=>{if(!value)return;const wrap=document.createElement('div');wrap.className='runner-npc-detail';const cap=document.createElement('span');cap.className='data-label';cap.textContent=label;const text=document.createElement('p');text.textContent=value;wrap.append(cap,text);details.append(wrap);};
      addField('RELATIONSHIP WITH INVESTIGATOR',attitude==='FAVOURABLE'?'Favourable · Optional campaign tracker: advantage on appropriate checks when this contact chooses to help. They may still have their own agenda.':attitude==='HOSTILE'?'Hostile · Optional campaign tracker: disadvantage on cooperative checks. Hostility may still create leverage, warnings or access through rivals.':'Indifferent · Optional campaign tracker: no relationship modifier.');
      addField('ROLE / AFFILIATION',npc.role);addField('APPEARANCE / QUIRK',npc.appearance);addField('DESCRIPTION',npc.description);addField('GOAL / MOTIVATION',npc.goal);addField('INVESTIGATION CONNECTION',npc.connection);const relationshipHistory=(npc.relationshipHistory||[]).slice(-5).reverse().map(x=>(x.caseTitle||x.caseId||'CASE')+': '+(x.previous||'')+' → '+(x.current||'')+'. '+(x.note||'')).join(' ');addField('CASE RELATIONSHIP HISTORY',relationshipHistory);
      const attitudeActions=document.createElement('div');attitudeActions.className='npc-attitude-actions';
      const improve=document.createElement('button');improve.type='button';improve.className='outline-button';improve.textContent='IMPROVE';improve.disabled=attitude==='FAVOURABLE';improve.addEventListener('click',()=>{const order=['HOSTILE','INDIFFERENT','FAVOURABLE'];npc.attitude=order[Math.min(2,order.indexOf(attitude)+1)];saveRunnerNpcFiles()});
      const worsen=document.createElement('button');worsen.type='button';worsen.className='outline-button';worsen.textContent='WORSEN';worsen.disabled=attitude==='HOSTILE';worsen.addEventListener('click',()=>{const order=['HOSTILE','INDIFFERENT','FAVOURABLE'];npc.attitude=order[Math.max(0,order.indexOf(attitude)-1)];saveRunnerNpcFiles()});
      attitudeActions.append(improve,worsen);details.append(attitudeActions);
      const actions=document.createElement('div');actions.className='runner-npc-actions';
      const edit=document.createElement('button');edit.type='button';edit.className='outline-button';edit.textContent='EDIT';edit.addEventListener('click',()=>openRunnerNpcEditor(npc.id));
      const remove=document.createElement('button');remove.type='button';remove.className='outline-button danger-outline';remove.textContent='DELETE';remove.addEventListener('click',()=>{runnerNpcFiles=runnerNpcFiles.filter(item=>item.id!==npc.id);saveRunnerNpcFiles();});
      actions.append(edit,remove);details.append(actions);
      header.addEventListener('click',()=>{details.hidden=!details.hidden;header.setAttribute('aria-expanded',String(!details.hidden));indicator.textContent=details.hidden?'+':'−';});
      card.append(header,details);runnerNpcList.append(card);
    });
  }
  // Core Rulebook p.225 Case Table 3: Main NPCs (D8 category, D6 sub-tables).
  const npcRollTables=[
    {type:'Corporate',occupations:['Corporate Agent','Lab Worker','Administrator','Manager','Security Officer','Liaison Officer'],quirks:['Secret allegiance','Serial liar','Constant flirt','Overuses perfume','Twitching eye','Sarcastic'],first:['Alexia','Rami','Clara','Maximilian','Priya','Sandor'],last:['Reisch','Shalhoub','Stratton','Voldokov','Singh','Pentecost']},
    {type:'Security',occupations:['Cop','Security Guard','Bouncer','Mercenary','Soldier','Bodyguard'],quirks:['Overly sentimental','High-strung','Always chewing on something','Constant comedian','Drug user','Aloof'],first:['Prei','Magda','Wade','Kilo','Alexander','Luna'],last:['Haden','Leyoun','Kawasaki','Bharat','Marsten','Farahani']},
    {type:'Entertainment',occupations:['Actor','Singer','Poet','Dancer','Celeb','Designer'],quirks:['Fast talker','Oily skin','Instantly likable','Moves constantly','Patronizing','Glamorous'],first:['Ariana','Joshua','Dot','Gabor','Ava','Seo-joon'],last:['Polokov','Izzo','McMillan','Nanjiani','Rodriguez','Jeong']},
    {type:'Street',occupations:['Food Worker','Maintenance Worker','Scavenger','Street Rat','Cultist','Store Owner'],quirks:['Smelly','Grubby clothes','Fidgety','Full of attitude','Whispers','Eccentric'],first:['Vladislav','Rhea','Harley','Dara','Radhi','Cass'],last:['Lang','Mandell','Beck','Yang','Molo','Ibrahim']},
    {type:'Crime',occupations:['Gang Member','Hitman','Hustler','Burglar','Drug Dealer','Syndicate Member'],quirks:['Ruthless','Limps','Extravagant haircut','Plain','Suspicious','Tattooed'],first:['Aurora','Niko','Rue','Luca','Jean','Haru'],last:['Zhao','Mercer','Hoskins','De Vries','Wozniak','Giordano']},
    {type:'Science',occupations:['Student','Scholar','Researcher','Scientist','Analyst','Biochemist'],quirks:['Tired','Touchy','Intense','Bald','Booming voice','Wiry'],first:['Saidah','Constance','Reinhard','Ivana','Bwana','Eve'],last:['Linton','Sawadogo','Meier','Leck','Siddiqi','Ricci']},
    {type:'Tech',occupations:['Technician','Bioengineer','Mechanic','Engineer','Mechanic','Programmer'],quirks:['Corpulent','Mumbling','Impatient','Bejeweled','Dry wit','Arrogant'],first:['Bill','Kat','Amar','Alejandro','Eitan','Mei'],last:['Banks','Atwood','Mirai','Morales','Chakrabarti','Teng']},
    {type:'Other',occupations:['Clerk','Journalist','TV Host','Cityspeaker','Kid','Politician'],quirks:['Overly eager','Brusque','Elegant','Old','Fashionable','Argumentative'],first:['Feng','Shira','Sanjay','Dmitry','Libby','Nombeko'],last:['Wyman','da Silva','Kamarr','Kebede','Esposito','Koslovski']}
  ];
  function rollRunnerNpc(){
    const die=max=>Math.floor(Math.random()*max);
    const group=npcRollTables[die(8)],occupation=group.occupations[die(6)],quirk=group.quirks[die(6)];
    const name=group.first[die(6)]+' '+group.last[die(6)];
    document.getElementById('runnerNpcName').value=name;
    document.getElementById('runnerNpcRole').value=group.type+' · '+occupation;
    document.getElementById('runnerNpcAppearance').value=quirk;
    document.getElementById('runnerNpcGoal').value='';
    document.getElementById('runnerNpcConnection').value='';
  }
  document.getElementById('rollRunnerNpc')?.addEventListener('click',rollRunnerNpc);
  function openRunnerNpcEditor(id){
    editingRunnerNpcId=id||null;const npc=runnerNpcFiles.find(item=>item.id===id)||{};
    document.getElementById('createRunnerNpcTitle').textContent=id?'EDIT NPC':'CREATE NPC';
    document.getElementById('runnerNpcName').value=npc.name||'';
    document.getElementById('runnerNpcRole').value=npc.role||'';
    document.getElementById('runnerNpcAppearance').value=npc.appearance||'';document.getElementById('runnerNpcDescription').value=npc.description||'';
    document.getElementById('runnerNpcGoal').value=npc.goal||'';
    document.getElementById('runnerNpcConnection').value=npc.connection||'';
    showDialogWithoutControlFocus(createRunnerNpcDialog);
  }
  document.getElementById('openRunnerNpcFiles')?.addEventListener('click',()=>{renderRunnerNpcFiles();showDialogWithoutControlFocus(runnerNpcDialog);});
  document.getElementById('closeRunnerNpcDialog')?.addEventListener('click',()=>runnerNpcDialog?.close());
  document.getElementById('createRunnerNpc')?.addEventListener('click',()=>openRunnerNpcEditor(null));
  document.getElementById('closeCreateRunnerNpc')?.addEventListener('click',()=>createRunnerNpcDialog?.close());
  runnerNpcForm?.addEventListener('submit',event=>{
    event.preventDefault();const name=document.getElementById('runnerNpcName').value.trim();if(!name)return;
    const existing=runnerNpcFiles.find(item=>item.id===editingRunnerNpcId)||{};const record={...existing,id:editingRunnerNpcId||('npc-'+Date.now().toString(36)),name,attitude:existing.attitude||'INDIFFERENT',role:document.getElementById('runnerNpcRole').value.trim(),appearance:document.getElementById('runnerNpcAppearance').value.trim(),description:document.getElementById('runnerNpcDescription').value.trim(),goal:document.getElementById('runnerNpcGoal').value.trim(),connection:document.getElementById('runnerNpcConnection').value.trim()};
    const index=runnerNpcFiles.findIndex(item=>item.id===record.id);if(index>=0)runnerNpcFiles[index]=record;else runnerNpcFiles.push(record);
    saveRunnerNpcFiles();createRunnerNpcDialog?.close();renderRunnerNpcFiles();
  });
  renderRunnerNpcFiles();
  document.getElementById('openRunnerRulesReference')?.addEventListener('click',()=>openPlayerReference('Archetypes'));
  const requisitionDialog=document.getElementById('requisitionDialog'),shopsDialog=document.getElementById('shopsDialog');
  const requisitionItems=[
    {name:'PK-D 5223 Blaster',tier:'STANDARD',location:'LAPD RDU Armory',turnaround:'Instant',cost:1,skill:'Connections'},
    {name:'Police Truncheon',tier:'STANDARD',location:'LAPD RDU Armory',turnaround:'Instant',cost:1,skill:'Connections'},
    {name:'PK-D 5223 Blaster · .44 Caseless',tier:'STANDARD',location:'LAPD RDU Armory',turnaround:'Instant',cost:1,skill:'Connections'},
    {name:'PK-D 5223 Blaster · .222 Rifle Round',tier:'STANDARD',location:'LAPD RDU Armory',turnaround:'Instant',cost:1,skill:'Connections'},
    {name:'PK-D 5223 Blaster · Sonic Round',tier:'PREMIUM',location:'LAPD RDU Armory',turnaround:'A Shift',cost:2,skill:'Connections'},
    {name:'Police Undershirt Armor',tier:'PREMIUM',location:'LAPD RDU Armory',turnaround:'A Shift',cost:2,skill:'Connections'},
    {name:'Police Multi-Tool Bracer',tier:'PREMIUM',location:'LAPD RDU Armory',turnaround:'A Shift',cost:2,skill:'Connections'},
    {name:'Police Heavy Duty Street Gear',tier:'PREMIUM',location:'LAPD RDU Armory',turnaround:'A Shift',cost:2,skill:'Connections'},
    {name:'PK-D FKM890 Blaster',tier:'RARE',location:'LAPD RDU Armory',turnaround:'A day or more',cost:3,skill:'Connections'},
    {name:'PK-D FKM890 · Sonic Round',tier:'RARE',location:'LAPD RDU Armory',turnaround:'A day or more',cost:3,skill:'Connections'},
    {name:'PK-D FKM890 · Sonic Blast',tier:'RARE',location:'LAPD RDU Armory',turnaround:'A day or more',cost:3,skill:'Connections'}
  ];
  function renderRequisition(){
    const host=document.getElementById('requisitionItems'),balance=Number(characterDraft['promotion points']||0);
    document.getElementById('requisitionBalance').textContent='AVAILABLE PROMOTION POINTS · '+balance;
    host.replaceChildren();
    requisitionItems.forEach(item=>{
      const row=document.createElement('article');row.className='service-item'+(balance<item.cost?' service-unaffordable':'');
      const info=document.createElement('div');info.className='service-item-info';
      const name=document.createElement('strong');name.textContent=item.name;
      const tier=document.createElement('span');tier.className='service-tier';tier.textContent=item.tier+' EQUIPMENT';
      const meta=document.createElement('p');meta.textContent='LOCATION · '+item.location+'\nTURNAROUND · '+item.turnaround+'\nPROMOTION POINTS · '+item.cost+'\nSKILL · '+item.skill;
      info.append(name,tier,meta);
      const cost=document.createElement('span');cost.className='service-cost';cost.textContent=item.cost+' PP';
      row.append(info,cost);host.append(row);
    });
  }
  function renderShopsDirectory(){
    const host=document.getElementById('shopsDirectory');if(!host)return;host.replaceChildren();
    runnerLocations.filter(x=>x.shop&&x.id!=='shop-lapd-armory').sort((a,b)=>a.name.localeCompare(b.name)).forEach(shop=>{
      const section=document.createElement('section');section.className='service-shop';
      const heading=document.createElement('h3');heading.textContent=shop.name;
      const location=document.createElement('span');location.className='service-shop-location';location.textContent=(shop.place||'')+' · '+(shop.sector||'');
      const description=document.createElement('p');description.textContent=shop.description||'';
      const tableWrap=document.createElement('div');tableWrap.className='service-shop-table-wrap';
      const table=document.createElement('table');table.className='service-shop-table';
      const thead=document.createElement('thead'),headRow=document.createElement('tr');
      ['ITEM','BENEFITS / DESCRIPTION','GAME STATS','CHINYEN POINTS'].forEach(label=>{const th=document.createElement('th');th.scope='col';th.textContent=label;headRow.append(th)});
      thead.append(headRow);const tbody=document.createElement('tbody');
      (shop.stock||[]).forEach(itemName=>{
        const price=getShopPrice(itemName);if(!price)return;
        const row=document.createElement('tr');
        const item=document.createElement('th');item.scope='row';item.textContent=itemName;
        const benefit=document.createElement('td');benefit.textContent=price.description||'No additional benefit listed.';
        const stats=document.createElement('td');stats.className='service-shop-stats';
        if(weaponData[itemName]){
          const w=weaponData[itemName];stats.textContent='Damage '+w.damage+' · Crit '+w.crit+' · '+w.type+' · '+w.min+'–'+w.max+' range';
        }else if(armorData[itemName]){
          const a=armorData[itemName];stats.textContent='Armor '+a.rating+' · '+a.availability+' availability';
        }else{
          stats.textContent=(price.category||'GEAR')+(price.availability?' · '+price.availability+' availability':'');
        }
        const cost=document.createElement('td');cost.className='service-shop-cost';cost.textContent=price.cost+' CHINYEN';
        row.append(item,benefit,stats,cost);tbody.append(row);
      });
      table.append(thead,tbody);tableWrap.append(table);
      section.append(heading,location,description,tableWrap);host.append(section);
    });
  }
  document.getElementById('openRequisition')?.addEventListener('click',()=>{renderRequisition();showDialogWithoutControlFocus(requisitionDialog);});
  document.getElementById('closeRequisition')?.addEventListener('click',()=>requisitionDialog?.close());
  document.getElementById('openShops')?.addEventListener('click',()=>{renderShopsDirectory();showDialogWithoutControlFocus(shopsDialog);});
  document.getElementById('closeShops')?.addEventListener('click',()=>shopsDialog?.close());


  // Persistent four-Shift clock.
  const shifts = ['MORNING','DAY','EVENING','NIGHT'];
  const storedCampaignClock=localStorage.getItem('br-campaign-state')||localStorage.getItem('br-runner-shift');
  let existingShiftSlots=0;
  try{const savedCharacterDraft=JSON.parse(localStorage.getItem('br-player-character-draft')||'{}');existingShiftSlots=Array.isArray(savedCharacterDraft.shiftHistory)?savedCharacterDraft.shiftHistory.length:0;}catch(_){}
  let shiftState = JSON.parse(storedCampaignClock || JSON.stringify({day:Math.floor(existingShiftSlots/4)+1,shift:existingShiftSlots%4}));
  if(!Number.isInteger(shiftState.day)||shiftState.day<1)shiftState.day=1;
  if(!Number.isInteger(shiftState.shift)||shiftState.shift<0||shiftState.shift>3)shiftState.shift=0;
  const campaignEventKey='br-campaign-events';
  let campaignEvents=[];try{campaignEvents=JSON.parse(localStorage.getItem(campaignEventKey)||'[]')}catch(_){campaignEvents=[]}
  if(!Array.isArray(campaignEvents))campaignEvents=[];
  function renderCampaignEvents(){
    const host=document.getElementById('campaignEventFeed');if(!host)return;
    host.replaceChildren();
    if(!campaignEvents.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No campaign activity recorded yet.';host.append(empty);return;}
    campaignEvents.slice(0,30).forEach(event=>{
      const row=document.createElement('article');row.className='campaign-event-row';
      const meta=document.createElement('small');meta.textContent='DAY '+String(event.day||1).padStart(2,'0')+' · '+(event.shift||'MORNING')+' · '+(event.type||'EVENT');
      const detail=document.createElement('p');detail.textContent=event.detail||'';
      row.append(meta,detail);host.append(row);
    });
  }
  function saveCampaignState(){localStorage.setItem('br-campaign-state',JSON.stringify(shiftState));localStorage.setItem('br-runner-shift',JSON.stringify(shiftState));}
  function recordCampaignEvent(type,detail,characterId=localStorage.getItem('br-player-active-file')||''){
    campaignEvents.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),type,detail,characterId,day:shiftState.day,shift:shifts[shiftState.shift],createdAt:new Date().toISOString()});
    campaignEvents=campaignEvents.slice(0,250);localStorage.setItem(campaignEventKey,JSON.stringify(campaignEvents));renderCampaignEvents();
  }
  function refreshCampaignClockDependents(){
    if(typeof renderSpecialtyRecovery==='function')renderSpecialtyRecovery();
    if(typeof refreshSkillUpgradeControls==='function')refreshSkillUpgradeControls();
    if(typeof refreshSignatureItemUseControl==='function')refreshSignatureItemUseControl();
  }
  function renderShift() {
    const name = document.getElementById('shiftName');
    const day = document.getElementById('shiftDay');
    if (!name || !day) return;
    name.textContent = shifts[shiftState.shift];
    day.textContent = 'DAY ' + String(shiftState.day).padStart(2,'0');
  }
  renderShift();renderCampaignEvents();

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
  const rollStartingChinyen=()=>String(Math.floor(Math.random()*8)+1);
  if(!characterFiles.length){
    const initialId='file-'+Date.now();
    if(!Object.keys(characterDraft).length)characterDraft['chinyen points']=rollStartingChinyen();
    characterFiles=[{id:initialId,name:characterDraft.name||'Untitled file',data:characterDraft}];
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    localStorage.setItem('br-player-active-file',initialId);
  }
  let activeCharacterFileId=localStorage.getItem('br-player-active-file')||characterFiles[0].id;
  let activeCharacterFile=characterFiles.find(file=>file.id===activeCharacterFileId)||characterFiles[0];
  activeCharacterFileId=activeCharacterFile.id;
  characterDraft=activeCharacterFile.data||characterDraft;
  characterDraft.permanentResolveLoss=Number(characterDraft.permanentResolveLoss||0);
  if(!characterDraft.weaponAmmo||typeof characterDraft.weaponAmmo!=='object')characterDraft.weaponAmmo={};
  if(!characterDraft.weaponAmmo['PK-D 5223 Blaster'])characterDraft.weaponAmmo['PK-D 5223 Blaster']='.44 Caseless';
  localStorage.setItem(characterKey,JSON.stringify(characterDraft));
  function persistCharacterDraft(){
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));
    const file=characterFiles.find(item=>item.id===activeCharacterFileId);
    if(file){file.data=characterDraft;file.name=(characterDraft.name||'Untitled file').trim()||'Untitled file';}
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
  }

  // Each character keeps a chronological shift history, grouped into four blocks per day.
  if(!Array.isArray(characterDraft.shiftHistory))characterDraft.shiftHistory=[];
  function showDialogWithoutControlFocus(dialog){if(!dialog||dialog.open)return;dialog.showModal();dialog.focus({preventScroll:true});}
  const shiftTimeline=document.getElementById('shiftTimeline'),shiftDayReadout=document.getElementById('shiftDayReadout'),shiftStressNotice=document.getElementById('shiftStressNotice');
  const shiftTypeLabels={normal:'Normal shift',downtime:'Downtime',baseline:'Baseline test'};
  const shiftEntryDialog=document.getElementById('shiftEntryDialog');
  const shiftEntryDetails=document.getElementById('shiftEntryDetails');
  function renderShiftTimeline(){
    if(!shiftTimeline)return;const entries=Array.isArray(characterDraft.shiftHistory)?characterDraft.shiftHistory:[],currentDay=Math.floor(entries.length/4)+1,lastIndex=entries.length-1;
    shiftTimeline.replaceChildren();
    for(let day=0;day<Math.max(1,currentDay);day++){
      const row=document.createElement('div');row.className='shift-day-row';const label=document.createElement('span');label.className='shift-day-label';label.textContent='DAY '+(day+1);
      const blocks=document.createElement('div');blocks.className='shift-day-blocks';
      for(let slot=0;slot<4;slot++){const index=day*4+slot,entry=entries[index],block=entry?document.createElement('button'):document.createElement('span');block.className='shift-block'+(entry?' shift-block-'+entry.type:' shift-block-empty');block.setAttribute('aria-label',entry?('Day '+(day+1)+', '+shiftTypeLabels[entry.type]):('Day '+(day+1)+', unused shift '+(slot+1)));if(entry){block.type='button';block.title=shiftTypeLabels[entry.type]+(entry.stressApplied?' · 1 stress applied':'');block.textContent=String(slot+1);if(entry.stressApplied)block.classList.add('shift-block-stress');if(index===lastIndex){block.classList.add('shift-block-last');block.setAttribute('aria-label','View and remove last shift: '+shiftTypeLabels[entry.type]);block.addEventListener('click',()=>openShiftEntry(entry,index));}else{block.disabled=true;block.tabIndex=-1;}}blocks.append(block);}
      row.append(label,blocks);shiftTimeline.append(row);
    }
    if(shiftDayReadout)shiftDayReadout.textContent='DAY '+currentDay;
  }
  function openShiftEntry(entry,index){
    if(!shiftEntryDialog||!shiftEntryDetails)return;
    const day=Math.floor(index/4)+1,slot=index%4;
    shiftEntryDetails.replaceChildren();
    const lines=[shiftTypeLabels[entry.type]||'Shift', 'DAY '+day+' · '+shifts[slot], entry.stressApplied?'Stress applied: −1 Resolve':'No stress applied'];if(entry.caseTitle)lines.push(entry.caseTitle);if(entry.location)lines.push('LOCATION · '+entry.location);
    if(entry.recordedAt)lines.push(new Date(entry.recordedAt).toLocaleString());
    lines.forEach(value=>{const p=document.createElement('p');p.textContent=value;shiftEntryDetails.append(p);});
    shiftEntryDialog.dataset.index=String(index);
    showDialogWithoutControlFocus(shiftEntryDialog);
  }
  function removeLastShift(){
    const history=characterDraft.shiftHistory||[];if(!history.length)return;
    const entry=history[history.length-1];history.pop();
    if(Number.isInteger(entry.campaignDay)&&Number.isInteger(shifts.indexOf(entry.campaignShift))&&shifts.indexOf(entry.campaignShift)>=0){shiftState.day=Math.max(1,entry.campaignDay);shiftState.shift=shifts.indexOf(entry.campaignShift)}
    else if(shiftState.shift>0){shiftState.shift--}else if(shiftState.day>1){shiftState.day--;shiftState.shift=3}else{shiftState.day=1;shiftState.shift=0}
    saveCampaignState();renderShift();window.dispatchEvent(new CustomEvent('br-shift-removed',{detail:{...entry}}));
    if(entry.stressApplied){
      characterDraft.resolveCurrent=String(Math.min(6,Number(characterDraft.resolveCurrent||0)+1));
      const resolveField=document.querySelector('[data-character="resolveCurrent"]');if(resolveField)resolveField.value=characterDraft.resolveCurrent;
      if(entry.previousStressRoll!==undefined){stressRoll=entry.previousStressRoll;characterDraft.stressRoll=entry.previousStressRoll;}
      if(entry.previousStressEffects!==undefined){characterDraft.stressEffects=entry.previousStressEffects;const field=document.querySelector('[data-character="stressEffects"]');if(field)field.value=entry.previousStressEffects;}
      if(typeof renderStressEffect==='function')renderStressEffect();
      if(typeof refreshConditionUI==='function')refreshConditionUI();
      if(typeof refreshPlayerDashboard==='function')refreshPlayerDashboard();
    }
    if(shiftStressNotice){shiftStressNotice.hidden=true;shiftStressNotice.textContent='';}
    persistCharacterDraft();renderShiftTimeline();shiftEntryDialog?.close();
  }
  document.getElementById('removeLastShift')?.addEventListener('click',removeLastShift);
  document.getElementById('closeShiftEntry')?.addEventListener('click',()=>shiftEntryDialog?.close());
  document.getElementById('resetShifts')?.addEventListener('click',()=>{
    if(!characterDraft.shiftHistory?.length)return;
    if(!window.confirm('Reset all recorded shifts? This will clear every shift block and return the shift history to 0.'))return;
    while(characterDraft.shiftHistory.length)removeLastShift();
    if(shiftStressNotice){shiftStressNotice.hidden=true;shiftStressNotice.textContent='';}
    persistCharacterDraft();renderShiftTimeline();
  });
  function addShiftRecord(type,context={}){
    if(!['normal','downtime','baseline'].includes(type))return;if(!Array.isArray(characterDraft.shiftHistory))characterDraft.shiftHistory=[];
    const history=characterDraft.shiftHistory;let consecutive=0;for(let i=history.length-1;i>=0;i--){if(history[i].type==='downtime')break;consecutive++;}
    const threshold=(characterDraft.specialties||[]).includes('Married to the Job')?4:3;
    let countdownCaseIds=[];try{const caseState=JSON.parse(localStorage.getItem('br-case-workspace-v1')||'{}');if(caseState.mode==='solo'){const completed=caseState.completed||[],cold=caseState.coldCases||[];countdownCaseIds=Object.entries(caseState.progress||{}).filter(([id,progress])=>progress?.countdownStarted&&!completed.includes(id)&&!cold.includes(id)).map(([id])=>id)}}catch(_){}
    const record={type,recordedAt:new Date().toISOString(),stressApplied:false,source:context.source||'player-clock',caseId:context.caseId||'',caseTitle:context.caseTitle||'',location:context.location||'',countdownCaseIds,countdownEventIndex:Number.isInteger(context.countdownEventIndex)?context.countdownEventIndex:null,visitId:context.visitId||'',campaignDay:shiftState.day,campaignShift:shifts[shiftState.shift]};
    if(type==='downtime'){history.push(record);if(shiftStressNotice){shiftStressNotice.hidden=true;shiftStressNotice.textContent='';}}
    else{
      consecutive++;
      if(consecutive>threshold){
        const before=Number(characterDraft.resolveCurrent||0),after=Math.max(0,before-1);record.previousResolve=before;record.previousStressRoll=characterDraft.stressRoll??null;record.previousStressEffects=characterDraft.stressEffects??'';characterDraft.resolveCurrent=String(after);record.stressApplied=true;
        if(typeof checkStressBreak==='function')checkStressBreak(before,after);
        const resolveField=document.querySelector('[data-character="resolveCurrent"]');if(resolveField)resolveField.value=String(after);
        if(typeof refreshPlayerDashboard==='function')refreshPlayerDashboard();if(typeof refreshConditionUI==='function')refreshConditionUI();
        if(shiftStressNotice){shiftStressNotice.hidden=false;shiftStressNotice.textContent='STRESS APPLIED · −1 RESOLVE. '+(after===0?'Resolve is now 0 — critical stress applies.':'Current Resolve: '+after+'. Downtime is required to recover.');}
        recordCampaignEvent('SHIFT STRESS','1 stress suffered for going '+consecutive+' Shifts without Downtime. Resolve '+before+' → '+after+'.',activeCharacterFileId);
      }else if(shiftStressNotice){shiftStressNotice.hidden=true;shiftStressNotice.textContent='';}
      history.push(record);
    }
    if(type!=='downtime'&&!record.stressApplied){let consecutiveAfter=0;for(let i=history.length-1;i>=0;i--){if(history[i].type==='downtime')break;consecutiveAfter++;}if(consecutiveAfter>=threshold&&shiftStressNotice){shiftStressNotice.hidden=false;shiftStressNotice.textContent='DOWNTIME DUE · '+consecutiveAfter+' consecutive Shifts completed. Take one Shift of Downtime before the next investigation Shift to avoid losing Resolve.';}}
if(context.source==='solo-case-visit')recordCampaignEvent('LOCATION VISIT',(context.caseTitle||'CASE')+' · '+(context.location||'LOCATION')+' · one investigation Shift used.',activeCharacterFileId);
if(context.source==='solo-event-intervention')recordCampaignEvent('COUNTDOWN INTERVENTION',(context.caseTitle||'CASE')+' · '+(context.location||'EVENT')+' · one additional Shift spent trying to avert the event.',activeCharacterFileId);
if(context.source==='scene-check-complication')recordCampaignEvent('SCENE COMPLICATION',(context.caseTitle||'CASE')+' · '+(context.location||'LOCATION')+' · one extra Shift spent overcoming a complicated arrival.',activeCharacterFileId);
const consumedDay=shiftState.day,consumedShift=shifts[shiftState.shift];shiftState.shift++;if(shiftState.shift>=4){shiftState.shift=0;shiftState.day++;}saveCampaignState();renderShift();
persistCharacterDraft();renderShiftTimeline();window.dispatchEvent(new CustomEvent('br-shift-recorded',{detail:{type,source:context.source||'player-clock',caseId:context.caseId||'',caseTitle:context.caseTitle||'',location:context.location||'',countdownCaseIds:record.countdownCaseIds,countdownEventIndex:record.countdownEventIndex,visitId:record.visitId,consumedDay,consumedShift}}));
  }
  window.addEventListener('br-solo-location-visited',event=>{const detail=event.detail||{};addShiftRecord('normal',{...detail,source:'solo-case-visit'})});
  window.addEventListener('br-solo-extra-shift',event=>{const detail=event.detail||{};addShiftRecord('normal',{...detail,source:detail.source||'solo-event-intervention'})});
  window.addEventListener('br-solo-award-points',event=>{
    const detail=event.detail||{},requestedPromotion=Number(detail.promotion||0),requestedHumanity=Number(detail.humanity||0);
    const beforePromotion=Number(characterDraft['promotion points']||0),beforeHumanity=Number(characterDraft['humanity points']||0);
    const afterPromotion=Math.max(0,beforePromotion+requestedPromotion),afterHumanity=Math.max(0,beforeHumanity+requestedHumanity);
    characterDraft['promotion points']=String(afterPromotion);characterDraft['humanity points']=String(afterHumanity);
    persistCharacterDraft();refreshCurrencyValues();refreshLifecycleUI();refreshCharacterCalculations();
    const applied={promotion:afterPromotion-beforePromotion,humanity:afterHumanity-beforeHumanity};detail.applied=applied;
    recordCampaignEvent('CASE MILESTONE REWARD',(detail.caseTitle||'CASE')+' · '+(applied.promotion>=0?'+':'')+applied.promotion+' Promotion Points · '+(applied.humanity>=0?'+':'')+applied.humanity+' Humanity Points.',activeCharacterFileId);
  });
  document.getElementById('nextShift')?.addEventListener('click',()=>addShiftRecord('normal'));renderShiftTimeline();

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

  // Core Rulebook character creation picklists; narrative fields stay editable.
  const characterOptions = {"origin":["In the wake of a traumatic incident, your dreams invade your waking life. You're not sure what's real anymore.","Your vice has gotten the better of you before. To others, you're a liability.","Your methods are unorthodox and reckless, but you always get results.","You had a partner, but the case went bad. They lost their life, and you lost a friend.","You reported a crooked cop. Others don't trust you.","You've got a knack for finding trouble, and a reputation for collateral damage:","An ongoing investigation into recent actions makes you the department pariah.","After a traumatic childhood, you struggled all your life to make connections.","You returned from off-world. Earth has changed, and so have you.","A desperate gunfight left civilians bleeding in the street. You took the blame.","Amid a sensational case, you drew too much media attention.","You're part of the old guard, and your methods seem dated to young Blade Runners."],"archetypes":{"Human":["Analyst","Cityspeaker","Enforcer","Fixer","Inspector","Skimmer"],"Replicant":["Analyst","Doxie","Enforcer","Fixer","Inspector"]},"memoryWhen":["When you were a small child — now a fleeting vision","During childhood — you remember it like yesterday","When you were a young teen — it defined your view of adulthood","When you were an older teenager, turning into a young adult","Some years back","Just a few weeks ago"],"memoryWhere":["Standing in the rain on a city street corner in downtown LA","In a lavish penthouse suite overlooking the Fashion District","While ogling the synthetic fish tanks on Animoid Row","Lost in a seething crowd in a loud, dimly lit nightclub","In a serene, exclusive corporate headquarters","In the derelict housing projects of Los Angeles Hills","Off the grid in the Kibble wastelands","On a protein farm deep within the Energy Empire","On a distant farmstead, in the stillness of the rural countryside","In a wintry landscape, covered by snow","In a foreign land, surrounded by crowds speaking a language you didn’t understand","Somewhere in the off-world colonies"],"memoryWho":["Your parent(s)","Your sibling","A superior or authority figure","Your romantic partner","A trusted friend","An LAPD cop","A Blade Runner","A throng of faceless people","Masked killers","A perfect stranger","A hunted Replicant","No one but you"],"memoryWhat":["You saw something extraordinary that you cannot explain","You took part in a violent crime, or witnessed one","You witnessed a natural phenomenon","You took part in a battle or a massacre","You were physically attacked or abused","You were psychologically abused","You suffered a breach of trust or betrayal","You made an unforgivable compromise","You suffered or witnessed a horrible accident","You made or witnessed a selfless sacrifice","You suffered a moment of weakness","You witnessed a miracle"],"memoryFeeling":["Hopeful","Lost","Vulnerable","Jaded","Haunted","Blessed","Loved","Bold","Disgusted","Shameful","Terrified","Tempted"],"relationshipWho":["Parent","Sibling","Child","Spouse","Romantic partner","Old friend","Colleague","Superior","Suspect","Neighbor","Doxie","DiJi"],"relationshipNature":["Friendly","Loving","Passionate","Trusting","Protective","Estranged","Violent","Deceitful","One-sided","Hateful","Distant","Only in your head"],"relationshipSituation":["You’re in a fight about something","They have gone missing","They want something from you","They want you to quit your job","You think they are hiding something","They constantly disappoint you","You constantly disappoint them","They need help with something","Their life is in danger","They are suspected of a crime","They know your deepest secret","They threaten you with something"],"signatureItem":["A photograph","A book","A ring","A necklace","A musical instrument","An old coat","A dog tag","An origami bird","A cheap souvenir","A second-hand animoid pet","An open stool at your favorite bar","A tombstone","Create your own…"],"home":["A sparsely furnished LAPD housing apartment in Sector 5","A condo filled with old mementos and a balcony overlooking the neon-lit streets of Little Tokyo","A cheap run-down hotel room by Hawker’s Circle","A huge but dilapidated old apartment in an abandoned building on Retirement Row","A dingy flat on top of a seedy bar off Nightclub Row","A cluttered warehouse off Animoid Row, hidden from prying eyes","A serene luxury penthouse hotel suite in the Financial District","No home — drifting around and spending every night in a different place","With your Key Relationship"]};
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
    Object.assign(fresh,{lifecycle:'creating',permanentResolveLoss:0,'chinyen points':rollStartingChinyen(),specialties:[],standardGear:[],standardGearMigrated:true,additionalGear:['Badge','Knowledge Integration Assistant'],currentVehicle:'Detective Special Spinner',weaponsList:['PK-D 5223 Blaster'],injuryRecords:[],stressEffects:[],advancementHistory:[]});
    characterFiles.push({id,name:'Untitled file',data:fresh});
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    loadCharacterFileInPlace(id);
  });
  document.getElementById('deleteCharacterFile')?.addEventListener('click',()=>{
    if(!confirm('Delete this character file? This cannot be undone.'))return;
    characterFiles=characterFiles.filter(file=>file.id!==activeCharacterFileId);
    if(!characterFiles.length){
      const id='file-'+Date.now();
      characterFiles=[{id,name:'Untitled file',data:{lifecycle:'creating',permanentResolveLoss:0,'chinyen points':rollStartingChinyen(),specialties:[],standardGear:[],standardGearMigrated:true,additionalGear:['Badge','Knowledge Integration Assistant','Detective Special Spinner'],weaponsList:['PK-D 5223 Blaster']}}];
    }
    const next=characterFiles[0];
    localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
    loadCharacterFileInPlace(next.id);
    refreshCharacterFileControls();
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
      if(who)narrative+='Who was there: '+who+'. ';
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
  function currentCampaignSlot(){return shiftState.day+'-'+shiftState.shift;}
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
    characterDraft.advancementHistory.push({type:'skill',skill:key,from:rating,to:next,cost,day:shiftState.day,shift:shifts[shiftState.shift],date:new Date().toISOString()});
    recordCampaignEvent('SKILL ADVANCEMENT',skillLabels[key]+' increased '+rating+' → '+next+' for '+cost+' Humanity Points.');
    persistCharacterDraft();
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
    characterDraft.lifecycle='active';persistCharacterDraft();refreshLifecycleUI();refreshCharacterCalculations();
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
    persistCharacterDraft();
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
    persistCharacterDraft();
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
    persistCharacterDraft();renderStressEffect();refreshConditionUI();
  }
  function rerollCriticalStress(){
    if(!stressRoll||stressRoll.rerolled||!(characterDraft.specialties||[]).includes('Controlled'))return;
    const old=stressRoll,roll=dieRoll(old.sides),entry=stressTables[old.type][Math.min(5,Math.max(0,roll-1))];
    stressRoll={...old,roll,name:entry[0],description:entry[1],rerolled:true};
    characterDraft.stressEffects=entry[0]+': '+entry[1]+' (Controlled reroll; original result discarded.)';
    characterDraft.stressRoll=stressRoll;
    const field=document.querySelector('[data-character="stressEffects"]');if(field)field.value=characterDraft.stressEffects;
    persistCharacterDraft();renderStressEffect();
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
    if(!characterDraft[injuryKey].length){const p=document.createElement('p');p.className='muted';p.textContent='No critical injuries recorded.';host.append(p);updateStatusTabAlert();return;}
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
    updateStatusTabAlert();
  }
  function saveInjuries(){persistCharacterDraft();renderInjuries();}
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
      persistCharacterDraft();refreshPlayerDashboard();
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
    recordCampaignEvent('CRITICAL INJURY',record.name+' · '+(record.lethal?'Lethal':'Non-lethal')+' · '+record.type+'.',activeCharacterFileId);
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
      const empathyDie=dieByRating[characterDraft.empathy||'C']||8,check=dieRoll(empathyDie),note=document.getElementById('recoverySummary');
      if(check===1){characterDraft.permanentResolveLoss+=1;characterDraft.resolveMax=String(Math.max(0,max-1));characterDraft.resolveCurrent=String(Math.min(current,Number(characterDraft.resolveMax)));if(Number(characterDraft.resolveMax)===0&&stressRoll){characterDraft.permanentStress=true;characterDraft.stressEffects=(characterDraft.stressEffects||'')+' · PERMANENT';}const maxField=document.querySelector('[data-character="resolveMax"]');if(maxField)maxField.value=characterDraft.resolveMax;if(note)note.innerHTML='<span class="recovery-loss">-1 Max Resolve (D'+empathyDie+'[1])</span>';}
      else{characterDraft[key]=String(Math.min(max,current+1));if(note)note.textContent='+1 Resolve (D'+empathyDie+'['+check+'])';if(current<=0&&Number(characterDraft[key])>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}}
    }else characterDraft[key]=String(Math.max(0,Math.min(max,current+delta)));
    if(key==='resolveCurrent')checkStressBreak(previous,Number(characterDraft[key]));
    const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=characterDraft[key];
    if(key==='resolveCurrent'&&Number(characterDraft[key])>0){const stressField=document.querySelector('[data-character="stressEffects"]');if(stressField)stressField.value=characterDraft.stressEffects||'';}
    persistCharacterDraft();refreshPlayerDashboard();
    if(key==='resolveCurrent'&&delta>0){
      const feedback=Number(characterDraft.resolveMax)<max?'-1 Max Resolve (D'+(dieByRating[characterDraft.empathy||'C']||8)+'[1])':(Number(characterDraft[key])>current?'+1 Resolve':'Resolve unchanged');
      showConditionFeedback(feedback,feedback.startsWith('-1'));
    }
    refreshSignatureItemUseControl();
    recordCampaignEvent('CONDITION CHANGE',(key==='healthCurrent'?'Health':'Resolve')+' adjusted to '+characterDraft[key]+'.',activeCharacterFileId);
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
      const empathyDie=dieByRating[characterDraft.empathy||'C']||8,resolveCheck=dieRoll(empathyDie);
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
    persistCharacterDraft();refreshPlayerDashboard();
    showConditionFeedback(resolveRecovery.replace(/<[^>]*>/g,'')+' · +'+healthGain+' HEALTH',resolveRecovery.includes('-1 Max Resolve'));
    refreshSignatureItemUseControl();
    recordCampaignEvent('DOWNTIME','Recovery completed: '+healthGain+' Health; '+resolveRecovery,activeCharacterFileId);if(reportHeat>1)changeReportHeat(-1,'A full Downtime shift gives the team time to break surveillance, move contacts and lower its profile.','downtime');
    characterDraft.downtimeUpgradeSlot=currentCampaignSlot();
    addShiftRecord('downtime');
    persistCharacterDraft();refreshSkillUpgradeControls();refreshUpgradeBadge();
  }
  document.getElementById('applyDowntime')?.addEventListener('click',applyDowntimeShift);
  document.getElementById('reportDowntime')?.addEventListener('click',applyDowntimeShift);
  const currencyDialog=document.getElementById('currencyDialog');
  const currencyDialogValue=document.getElementById('currencyDialogValue');
  let editingCurrencyKey='';
  function refreshCurrencyValues(){
    document.querySelectorAll('[data-edit-currency]').forEach(button=>{
      const key=button.dataset.editCurrency;
      const value=Math.max(0,Number(characterDraft[key]||0));
      button.replaceChildren();
      const track=document.createElement('span');
      track.className='currency-point-track';
      track.setAttribute('aria-hidden','true');
      const isChinyen=key==='chinyen points';
      const squareCount=isChinyen?value:20;
      for(let i=0;i<squareCount;i++){
        const square=document.createElement('span');
        square.className='currency-point-square'+(i<value?' filled':'');
        track.append(square);
      }
      track.classList.toggle('currency-point-track-chinyen',isChinyen);
      track.classList.toggle('currency-point-track-character',!isChinyen);
      button.append(track);
      button.setAttribute('aria-label',(key==='promotion points'?'Promotion Points':key==='humanity points'?'Humanity Points':'Chinyen Points')+': '+value+'. Activate to edit.');
      button.title=value+' points — tap to edit';
    });
    refreshSkillUpgradeControls();
    refreshUpgradeBadge();
  }
  document.querySelectorAll('[data-edit-currency]').forEach(button=>button.addEventListener('click',()=>{
    editingCurrencyKey=button.dataset.editCurrency;
    document.getElementById('currencyDialogTitle').textContent='Edit '+({'promotion points':'Promotion Points','humanity points':'Humanity Points','chinyen points':'Chinyen Points'}[editingCurrencyKey]||'Currency');
    currencyDialogValue.value=String(Number(characterDraft[editingCurrencyKey]||0));
    if(typeof currencyDialog.showModal==='function')showDialogWithoutControlFocus(currencyDialog);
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
    persistCharacterDraft();
    // Close immediately after the value is safely stored; UI refreshes must not
    // leave the dialog open if a secondary refresh encounters an error.
    currencyDialog.close();
    refreshCurrencyValues();refreshBaselineControl();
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
    if(typeof maximumDialog.showModal==='function')showDialogWithoutControlFocus(maximumDialog);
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
    persistCharacterDraft();
    // The saved value is committed before closing. Keep the close action ahead
    // of dependent UI refreshes so SAVE always dismisses the dialog.
    maximumDialog.close();
    refreshConditionUI();
    refreshPlayerDashboard();
  });
  document.querySelectorAll('[data-character]').forEach(field => field.addEventListener('input', () => { if(field.dataset.character==='resolveCurrent'){const previous=Number(field.dataset.previousValue??characterDraft.resolveCurrent??0),current=Number(field.value||0);checkStressBreak(previous,current);if(previous<=0&&current>0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}} field.dataset.previousValue=field.value; refreshCharacterCalculations(); refreshPlayerDashboard(); }));
  document.querySelector('[data-character="type"]')?.addEventListener('change', event => { characterDraft.type=event.currentTarget.value; refreshExperienceOptions(); refreshArchetypes(); refreshCharacterCalculations(); refreshBaselineControl(); refreshPlayerDashboard(); persistCharacterDraft(); });
  yearSelect?.addEventListener('change', () => { characterDraft.years = yearSelect.value; applyStartingBaselines(); refreshCharacterCalculations(); });
  refreshExperienceOptions();
  applyStartingBaselines();
  refreshCharacterCalculations();
  refreshLifecycleUI();
  refreshPlayerDashboard();

  // Rulebook-backed specialties, archetype gear suggestions and equipment lists.
  const specialtyOptions = ['Bodyguard','Cashflow','Controlled','Counselor','Fast Reflexes','Gutter Rat','Hardened','Hip Flask','Insider','Interrogator','Kickbacks','Killer','Married to the Job','Martial Arts','Merciful','Musician','Origami','People Person','Protected','Scientist','Smokes','Sniper','Sycophant','Tough'];
  const specialtyDescriptions = {
    'Bodyguard':'Protect someone close to you from an attack.\n\nWhen someone within Short range is hit, you may dive in and roll Mobility to take the hit instead. This does not count as an action in combat; you can push the roll.',
    'Cashflow':'Maintain an off-the-books source of cash.\n\nGain one Chinyen Point at the start of every Case File.',
    'Controlled':'Keep control when a critical stress effect occurs.\n\nWhen rolling for a critical stress effect, you may reroll once. If you do, you must keep the new result.',
    'Counselor':'Help another character recover from stress through conversation.\n\nOnce per Shift, heal one point of stress from another character by talking to them for a few minutes. You cannot use this on yourself.',
    'Fast Reflexes':'React quickly when combat begins.\n\nDraw one additional initiative card at the start of combat, then choose which card to use.',
    'Gutter Rat':'Navigate Los Angeles on foot using local knowledge.\n\nMove to a new location in LA on foot without rolling Connections.',
    'Hardened':'Increase your maximum Resolve.\n\nMaximum Resolve increases by 1. You may take this specialty up to three times.',
    'Hip Flask':'Use a drink to steady yourself.\n\nOnce per Shift, take a swig to heal one point of stress.',
    'Insider':'Use LAPD contacts to obtain resources.\n\nGain an advantage on Connections rolls to acquire gear or other resources from the LAPD.',
    'Interrogator':'Extract information from prisoners or witnesses.\n\nGain an advantage on Manipulation rolls to extract information from a prisoner or a witness in court.',
    'Kickbacks':'Work the black market.\n\nGain an advantage on Connections rolls to buy or sell things on the black market.',
    'Killer':'Choose between critical injury results when inflicting a critical hit.\n\nYou may roll an extra Critical Die when inflicting a critical hit and choose the result you prefer.',
    'Married to the Job':'Work longer before needing downtime.\n\nYou can go for four Shifts without Downtime before suffering stress, instead of the normal three.',
    'Martial Arts':'Improve unarmed close-combat technique.\n\nGain an advantage on all Close Combat rolls when fighting unarmed.',
    'Merciful':'Make your critical injuries less lethal.\n\nWhen you inflict a critical injury, you may reduce the Critical Die rolled if you wish.',
    'Musician':'Use music to support persuasion.\n\nGain an advantage on Manipulation rolls when singing or playing an instrument is helpful. The Game Runner has final say.',
    'Origami':'Use origami as a way to recover stress.\n\nFolding an origami figure takes a few minutes and heals one point of stress. Usable once per Shift.',
    'People Person':'Build a second key relationship.\n\nYou gain a second key relationship, with the same rules effects as your first.',
    'Protected':'Call on connections to limit losses in Promotion Points.\n\nWhen you lose Promotion Points due to failures in your duties, roll Connections. Each success reduces the points lost by one, to a minimum of zero.',
    'Scientist':'Apply scientific expertise to assessments.\n\nGain an advantage on Tech or Medical Aid rolls for assessments requiring knowledge of physics, biology, geology, forensics or another natural science.',
    'Smokes':'Use a cigarette break to recover stress.\n\nOnce per Shift, light up to heal one point of stress.',
    'Sniper':'Improve a carefully prepared long-range shot.\n\nGain an advantage on Firearms rolls when firing a single shot (not full auto) at Long range or more, from a hidden position.',
    'Sycophant':'Gain influence with your superiors.\n\nGain one additional Promotion Point at the end of each session.',
    'Tough':'Increase your maximum Health.\n\nMaximum Health increases by 1. You may take this specialty up to three times.'
  };
  const weaponData = {
    'PK-D 5223 Blaster': {damage:'—',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Standard Blade Runner sidearm. Five-shot cylinder loaded with .44 10mm caseless rounds. The double-set trigger supports careful precision shooting. The optional single-shot bolt-action long-range barrel accepts one .222 cartridge; fitting or removing it takes one combat action. Sonic cartridges are rechargeable and activated with the switch on the right side (no action). The muzzle blast is a distinctive public alarm.'},
    'PK-D FKM890 Blaster': {damage:'—',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'2',notes:'Rechargeable sonic blaster platform. Choose the Sonic Round or Sonic Blast ammunition profile below. Firing too often can overheat the battery, slowing recharge and reducing the number of available shots.'},
    '.357 Subcompact': {damage:'1',crit:'D8',type:'Piercing',min:'Engaged',max:'Short',availability:'Standard',cost:'1',notes:'Concealable four-shot pistol. Requires an OBSERVATION roll to spot.'},
    '.357 Magnum': {damage:'2',crit:'D10',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'1',notes:'Heavy .357 Magnum revolver.'},
    'PK-D M1887 20 Gauge': {damage:'3',crit:'D10',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'2',notes:'Lever-action 20-gauge shotgun with a 5 + 1 round capacity.'},
    'Ender Scope Rifle': {damage:'2',crit:'D12',type:'Piercing',min:'Medium',max:'Extreme',availability:'Premium',cost:'2',notes:'Lever-action scoped rifle. An optional detachable silencer is available.'},
    'Ender Assault Rifle': {damage:'2',crit:'D10',type:'Piercing',min:'Medium',max:'Long',availability:'Premium',cost:'3',notes:'Assault rifle with a 30-round magazine and fully automatic fire capability.'},
    'PK-D 5223 Blaster · .44 Caseless': {damage:'2',crit:'D12',type:'Piercing',min:'Short',max:'Medium',availability:'Standard',cost:'1',notes:'Standard five-shot cylinder ammunition: .44 10mm caseless rounds.'},
    'PK-D 5223 Blaster · Sonic Round': {damage:'1',crit:'D6',type:'Crushing',min:'Short',max:'Medium',availability:'Standard',cost:'1',notes:'Rechargeable non-lethal sonic ammunition that temporarily stuns and incapacitates the target. Prime the cartridge using the switch on the right side of the housing (no action).'},
    'PK-D 5223 Blaster · .222 Rifle Round': {damage:'2',crit:'D10',type:'Piercing',min:'Medium',max:'Long',availability:'Standard',cost:'1',notes:'Single-shot .222 cartridge for the optional long-range bolt-action barrel. Fitting or removing the barrel takes one combat action.'},
    'PK-D FKM890 · Sonic Round': {damage:'1',crit:'D6',type:'Crushing',min:'Short',max:'Long',availability:'Standard',cost:'2',notes:'Rechargeable sonic round. Temporarily stuns and incapacitates the target.'},
    'PK-D FKM890 · Sonic Blast': {damage:'2',crit:'D10',type:'Crushing',min:'Short',max:'Medium',availability:'Standard',cost:'2',notes:'Fires both barrels together for a more forceful sonic blast.'},
    'Unarmed': {damage:'1',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'—',cost:'—',notes:'An unarmed close-combat attack. Blunt attacks use the attacker’s Strength die as the Crit Die.'},
    'Blunt Object': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Incidental',cost:'—',notes:'Improvised blunt weapon. One use only. Blunt attacks use the attacker’s Strength die as the Crit Die.'},
    'Police Truncheon': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Standard police close-combat weapon. Blunt attacks use the attacker’s Strength die as the Crit Die.'},
    'Folding Knife': {damage:'1',crit:'D8',type:'Piercing',min:'—',max:'—',availability:'Incidental',cost:'—',notes:'Concealed blade. Requires an OBSERVATION roll to spot.'},
    'Survival Knife': {damage:'1',crit:'D10',type:'Piercing',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Sturdy knife intended for survival use.'},
    'Brass Knuckles': {damage:'2',crit:'Strength*',type:'Crushing',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Concealable blunt close-combat weapon. Requires an OBSERVATION roll to spot. Blunt attacks use the attacker’s Strength die as the Crit Die.'},
    'Pepper Spray': {damage:'1',crit:'—',type:'—',min:'—',max:'—',availability:'Standard',cost:'1',notes:'Cannot inflict a critical injury.'}
  };
  const weaponOptions = Object.keys(weaponData).filter(name=>!name.startsWith('PK-D 5223 Blaster · '));
  const armorData = {
    'Police Heavy Duty Street Gear': {rating:'B',effect:'Disadvantage to wearer’s MOBILITY, STEALTH, OBSERVATION, CONNECTIONS and MANIPULATION.',availability:'Premium',cost:'2'},
    'Police Undershirt Armor': {rating:'C',effect:'Disadvantage to wearer’s MOBILITY and STEALTH.',availability:'Standard',cost:'1'},
    'Police Multi-Tool Bracer': {rating:'D',effect:'Includes tools and folding knife. Disadvantage to wearer’s STEALTH.',availability:'Standard',cost:'1'},
  };
  const gearData = {
    'Badge': 'Individualized, scannable identification. Blade Runners must carry and present it when interacting with the public in service of the law.',
    'Knowledge Integration Assistant': 'Personal data manager linked to the LAPD Mainframe. Includes a bioscanner, an Esper-enabled audio/video recorder and encrypted communications with the precinct.',
        'Voight-Kampff Machine': 'Portable device used to administer an Empathy Test by monitoring involuntary biological responses.',
    'Baseline Test Machine': 'Machine used to administer the Post-Traumatic Baseline Test required of Replicant Blade Runners.',
    'Police Heavy Duty Street Gear': 'Armor rating B. The wearer suffers disadvantage on MOBILITY, STEALTH, OBSERVATION, CONNECTIONS and MANIPULATION rolls.',
    'Police Undershirt Armor': 'Armor rating C. The wearer suffers disadvantage on MOBILITY and STEALTH rolls.',
    'Police Multi-Tool Bracer': 'Armor rating D. Includes tools and a folding knife. The wearer suffers disadvantage on STEALTH rolls.',
    'Police Shield': 'When facing the shield bearer, attackers have disadvantage on close-combat and ranged attacks. The wearer suffers disadvantage on MOBILITY, STEALTH, CONNECTIONS and MANIPULATION rolls.',
    'Zip Ties': 'Applying zip ties takes one action. A restrained character must make a FORCE roll to break free.',
    'Standard Handcuffs': 'Applying handcuffs takes one action. A restrained character must make a FORCE roll with disadvantage to break free.',
    'Grenade': 'Blast Power C. Can be thrown up to MEDIUM range. The explosion causes piercing damage.',
    'Explosive': 'Blast Power A–C. Cannot be thrown. The explosion causes piercing damage. Cost is 1 for Blast Power C and doubles for each step up in Blast Power.',
    'Tear Gas Grenade': 'Can be thrown up to MEDIUM range. Everyone in the zone must roll STAMINA (no action) on their turn or lose their action. The gas lingers for D6 Rounds.',
    'Flash-Bang Grenade': 'Can be thrown up to MEDIUM range. Everyone in the zone must roll OBSERVATION (no action) or lose their next turn.',
    'Sonic Grenade': 'Blast Power C. Can be thrown up to MEDIUM range. The explosion causes crushing damage.',
    'Sonic Charge': 'Blast Power B. Cannot be thrown. The explosion causes crushing damage.',
    'Glue Medical Adhesive': 'Gives an advantage on a MEDICAL AID roll to perform first aid on a Broken individual.',
    'MedChecker Kiosk': 'Heals one point of Health and one point of Resolve, even outside Downtime. Can be used only once per Shift.',
    'Surgeon’s Field Kit': 'Gives an advantage on a MEDICAL AID roll to stabilize a lethal critical injury.',
    'Regular Medical Procedure': 'A MEDICAL AID roll using attribute and skill level B, with advantage, to stabilize a lethal critical injury.',
    'Emergency Medical Procedure': 'A MEDICAL AID roll using attribute and skill level A, with advantage, to stabilize a lethal critical injury.',
    'Instant Fix': 'Health pill, decontamination pill and painkiller. Immediately heals one point of Health. Can be used only once per Shift.',
    'Soviet Happy': 'Happy pills. Immediately heals one point of Resolve. Can be used only once per Shift.',
    'Ko-Kuma': 'Energy drink.',
    'Experience': 'Light narcotic.',
    'ZLLSH': 'Hard narcotic. No skill rolls can be made for a Shift after use.',
    'Premium clothes': 'Non-standard clothing. The equipment table specifies no additional mechanical effect.'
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
  const vehicleOptions=['Detective Special Spinner','LAPD Spinner – DMV 137','Spinner Carrier','Spinner Squad Transport','Civilian Ground Car','Civilian Ground Truck','LAPD Spinner Cycle – Detective Special 08-3'];
  if(!characterDraft.currentVehicle)characterDraft.currentVehicle='Detective Special Spinner';
  if(characterDraft.additionalGear.includes('Detective Special Spinner'))characterDraft.additionalGear=characterDraft.additionalGear.filter(item=>item!=='Detective Special Spinner');
  if(typeof characterDraft.weaponsList==='string')characterDraft.weaponsList=characterDraft.weaponsList.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);
  if(!Array.isArray(characterDraft.weaponsList))characterDraft.weaponsList=[];
  // Migrate the old generic sidearm label to the actual weapon catalogue entry.
  characterDraft.weaponsList=characterDraft.weaponsList.map(name=>name==='PK-D Blaster'?'PK-D 5223 Blaster':name);
  characterDraft.equippedWeapons=(Array.isArray(characterDraft.equippedWeapons)?characterDraft.equippedWeapons:[]).map(name=>name==='PK-D Blaster'?'PK-D 5223 Blaster':name);
  if(!Array.isArray(characterDraft.equippedWeapons))characterDraft.equippedWeapons=[];
  characterDraft.armorEquipped=!!characterDraft.armorEquipped;
  if(!Array.isArray(characterDraft.standardGear))characterDraft.standardGear=['Badge','PK-D 5223 Blaster','Knowledge Integration Assistant','Detective Special Spinner'];
  // One-time migration: move legacy LAPD standard issue into the normal gear and weapon lists.
  if(!Array.isArray(characterDraft.lapdIssuedItems))characterDraft.lapdIssuedItems=[];
  if(!characterDraft.standardGearMigrated){
    const legacy=[...characterDraft.standardGear];
    legacy.forEach(name=>{if(!characterDraft.lapdIssuedItems.includes(name))characterDraft.lapdIssuedItems.push(name)});
    const sidearm=legacy.find(name=>['PK-D Blaster','PK-D 5223 Blaster','.357 Subcompact'].includes(name));
    const canonicalSidearm=sidearm==='PK-D Blaster'?'PK-D 5223 Blaster':sidearm;
    if(canonicalSidearm&&!characterDraft.weaponsList.includes(canonicalSidearm))characterDraft.weaponsList.unshift(canonicalSidearm);
    legacy.filter(name=>!['PK-D Blaster','PK-D 5223 Blaster','.357 Subcompact'].includes(name)).forEach(name=>{if(!characterDraft.additionalGear.includes(name))characterDraft.additionalGear.push(name);});
    characterDraft.standardGear=[];
    characterDraft.standardGearMigrated=true;
  }
  characterDraft.additionalGear=characterDraft.additionalGear.filter(item=>item!=='Detective Special Spinner');
  populatePicker('specialtyPicker',specialtyOptions);populatePicker('gearPicker',[...additionalGearOptions].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'})));populatePicker('weaponPicker',[...weaponOptions].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'})));populatePicker('armorPicker',Object.keys(armorData));
  // Picker options are rebuilt after the general character restore; reapply the saved armour afterwards.
  const armorPicker=document.getElementById('armorPicker');
  if(armorPicker&&characterDraft.armor){
    if(![...armorPicker.options].some(option=>option.value===characterDraft.armor)){
      const savedArmorOption=document.createElement('option');savedArmorOption.value=characterDraft.armor;savedArmorOption.textContent=characterDraft.armor;armorPicker.append(savedArmorOption);
    }
    armorPicker.value=characterDraft.armor;
  }
  const pkd5223AmmoProfiles={
    '.44 Caseless':'PK-D 5223 Blaster · .44 Caseless',
    'Sonic Round':'PK-D 5223 Blaster · Sonic Round',
    '.222 Rifle Round':'PK-D 5223 Blaster · .222 Rifle Round'
  };
  function getWeaponProfile(name){
    if(name==='PK-D 5223 Blaster')return weaponData[pkd5223AmmoProfiles[characterDraft.weaponAmmo?.[name]||'.44 Caseless']];
    return weaponData[name];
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
      const saleCategory=key==='weaponsList'?'WEAPON':key==='specialties'?'NONE':'GEAR';
      if(saleCategory!=='NONE'&&!((characterDraft.lapdIssuedItems||[]).includes(value)||['Badge','Knowledge Integration Assistant','PK-D 5223 Blaster','PK-D FKM890 Blaster','Police Undershirt Armor','Police Multi-Tool Bracer','Detective Special Spinner','Police Truncheon'].includes(value))){const sell=document.createElement('button');sell.type='button';sell.className='outline-button shop-sell';sell.textContent='SELL · '+Math.max(1,Math.ceil((getShopPrice(value)?.cost||1)/2))+' CHINYEN';sell.addEventListener('click',()=>sellFieldKitItem(value,saleCategory));actions.append(sell)}
            if(key==='weaponsList'){
        const equip=document.createElement('button');equip.type='button';equip.className='outline-button equip-toggle';equip.textContent=characterDraft.equippedWeapons.includes(value)?'UNEQUIP':'EQUIP';
        equip.addEventListener('click',()=>{const owned=characterDraft.equippedWeapons||[];characterDraft.equippedWeapons=owned.includes(value)?owned.filter(item=>item!==value):[...owned,value];persistCharacterDraft();renderSelectionList(id,key,emptyText);refreshInventorySummary();});
        actions.append(equip);
      }
      const remove=document.createElement('button');remove.type='button';remove.className='outline-button';remove.textContent='REMOVE';
      remove.addEventListener('click',()=>{characterDraft[key].splice(index,1);characterDraft.equippedWeapons=(characterDraft.equippedWeapons||[]).filter(item=>item!==value);persistCharacterDraft();renderSelectionList(id,key,emptyText);refreshCharacterCalculations();refreshInventorySummary();});
      actions.append(remove);head.append(label,actions);card.append(head);
      const details=document.createElement('div');details.className='equipment-details';
      if(key==='specialties'&&specialtyDescriptions[value]){
        details.classList.add('specialty-description');
        const parts=specialtyDescriptions[value].split(/\\n\s*\\n/);
        const lead=document.createElement('p');lead.className='specialty-description-lead';lead.textContent=parts.shift()||'';
        details.append(lead);
        if(parts.length){const body=document.createElement('p');body.className='specialty-description-body';body.textContent=parts.join(' ');details.append(body);}
      }
      if(key==='weaponsList'&&weaponData[value]){
        details.classList.add('weapon-spec-grid');
        if(value==='PK-D 5223 Blaster'){
          const ammoLabel=document.createElement('label');ammoLabel.className='weapon-ammo-label weapon-spec-full';ammoLabel.textContent='AMMUNITION';
          const ammo=document.createElement('select');ammo.className='weapon-ammo-select';
          Object.keys(pkd5223AmmoProfiles).forEach(optionValue=>ammo.append(new Option(optionValue,optionValue)));
          ammo.value=characterDraft.weaponAmmo?.[value]||'.44 Caseless';
          ammo.addEventListener('change',()=>{characterDraft.weaponAmmo=characterDraft.weaponAmmo||{};characterDraft.weaponAmmo[value]=ammo.value;persistCharacterDraft();renderSelectionList(id,key,emptyText);refreshRollWeapon();});
          ammoLabel.append(ammo);details.append(ammoLabel);
        }
        const d=getWeaponProfile(value)||weaponData[value];
        [['DAMAGE',d.damage],['CRIT DIE',d.crit],['TYPE',d.type],['COST',d.cost],['MIN RANGE',d.min],['MAX RANGE',d.max],['AVAILABILITY',d.availability]].forEach(([k,v])=>{
          const cell=document.createElement('div');cell.className='weapon-spec-cell';
          const title=document.createElement('span');title.className='weapon-spec-label';title.textContent=k;
          const result=document.createElement('strong');result.className='weapon-spec-value';result.textContent=String(v??'—');
          cell.append(title,result);details.append(cell);
        });
        if(d.notes){
          const notes=document.createElement('div');notes.className='weapon-spec-notes weapon-spec-full';
          const title=document.createElement('span');title.className='weapon-spec-label';title.textContent='NOTES';
          const body=document.createElement('p');body.textContent=d.notes;
          notes.append(title,body);details.append(notes);
        }
      } else if(key==='additionalGear'&&gearData[value]) details.textContent=gearData[value];
      card.append(details);list.append(card);
    });
  }
  function refreshInventorySummary(){
    const host=document.getElementById('inventoryGrid'),count=document.getElementById('inventoryItemCount');
    if(!host)return;
    host.replaceChildren();
    const groups=[
      ['SIGNATURE',characterDraft.signatureItem?(characterDraft.signatureItem==='Create your own…'?(characterDraft.signatureItemDescription?.trim()?[characterDraft.signatureItemDescription.trim()]:[]):[characterDraft.signatureItem]):[]],
      ['ARMOR',characterDraft.armor?[characterDraft.armor]:[]],
      ['WEAPONS',(characterDraft.weaponsList||[])],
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
      card.classList.toggle('is-signature-item',!!weaponData[name]&&category!=='SIGNATURE');
      const info=document.createElement('div');info.className='inventory-item-info';
      const type=document.createElement('small');type.textContent=category==='SIGNATURE'?'SIGNATURE ITEM':category;
      const title=document.createElement('strong');title.textContent=name;
      info.append(type,title);card.append(info);host.append(card);
    });
    if(!total){const empty=document.createElement('p');empty.className='inventory-empty';empty.textContent='No equipment selected yet. Add items using the sections below.';host.append(empty);}
  }
  if(characterDraft.armor&&!characterDraft.lapdIssuedItems)characterDraft.lapdIssuedItems=[];
  function refreshArmorDetails(){
    const name=characterDraft.armor||'',data=armorData[name],rating=document.querySelector('[data-character="armorRating"]'),details=document.getElementById('armorDetails');
    if(rating){rating.value=data?.rating||'';const ratingLabel=rating.closest('label');if(ratingLabel){ratingLabel.hidden=!data;ratingLabel.style.display=data?'':'none';}}
    if(details){details.textContent='';if(data){const p=document.createElement('p');p.textContent=data.effect;details.append(p);const meta=document.createElement('p');meta.className='equipment-detail';meta.textContent='AVAILABILITY · '+data.availability+'  /  COST · '+data.cost;details.append(meta);if(!(characterDraft.lapdIssuedItems||[]).includes(name)&&!['Police Undershirt Armor','Police Multi-Tool Bracer','Police Heavy Duty Street Gear'].includes(name)){const sell=document.createElement('button');sell.type='button';sell.className='outline-button shop-sell';sell.textContent='SELL · '+Math.max(1,Math.ceil(Number(data.cost||1)/2))+' CHINYEN';sell.addEventListener('click',()=>sellFieldKitItem(name,'ARMOR'));details.append(sell)}}}
  }
  function refreshWeaponAddControl(){
    const picker=document.getElementById('weaponPicker'),button=document.getElementById('addWeapon');
    if(button)button.hidden=!picker?.value||characterDraft.weaponsList.length>=3;
  }
  const weaponPickerControl=document.getElementById('weaponPicker');
  weaponPickerControl?.addEventListener('change',refreshWeaponAddControl);
  refreshWeaponAddControl();
  function addSelected(id,key,listId,emptyText){
    const select=document.getElementById(id),value=select?.value;if(!value)return;
    if(key==='specialties'){
      const count=characterDraft.specialties.filter(item=>item===value).length;
      if(count>0&&!['Hardened','Tough'].includes(value))return;
      if(count>=3)return;
    } else if(characterDraft[key].includes(value))return;
    if(key==='weaponsList'&&characterDraft.weaponsList.length>=3){const message=document.getElementById('weaponMessage');if(message)message.textContent='Weapon limit reached. Remove a weapon before adding another.';return;}
    characterDraft[key].push(value);
    persistCharacterDraft();select.value='';renderSelectionList(listId,key,emptyText);if(key==='specialties')renderSpecialtyRecovery();refreshCharacterCalculations();refreshInventorySummary();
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
      persistCharacterDraft();select.value='';refreshSpecialtyAddControl();
      renderSelectionList('specialtyList','specialties','No specialties selected.');renderSpecialtyRecovery();refreshCharacterCalculations();
      refreshCurrencyValues();
      if(specialtyMessage)specialtyMessage.textContent=value+' learned. 5 Promotion Points spent; record one Shift at the LAPD Training Grounds.';
      return;
    }
    if(specialtyMessage)specialtyMessage.textContent='';
    addSelected('specialtyPicker','specialties','specialtyList','No specialties selected.');refreshSpecialtyAddControl();
  });
  function refreshSpecialtyAddControl(){
    const picker=document.getElementById('specialtyPicker'),button=document.getElementById('addSpecialty');
    if(button)button.hidden=!picker?.value;
  }
  document.getElementById('specialtyPicker')?.addEventListener('change',refreshSpecialtyAddControl);
  refreshSpecialtyAddControl();
  function refreshGearAddControl(){
    const picker=document.getElementById('gearPicker'),button=document.getElementById('addGear');
    if(button)button.hidden=!picker?.value;
  }
  document.getElementById('gearPicker')?.addEventListener('change',refreshGearAddControl);
  refreshGearAddControl();
  document.getElementById('addGear')?.addEventListener('click',()=>{
    addSelected('gearPicker','additionalGear','gearList','No additional gear recorded.');
    refreshGearAddControl();
  });
  const signatureItemPicker=document.querySelector('[data-character="signatureItem"]');
  const signatureItemCustomField=document.getElementById('signatureItemCustomField');
  const signatureItemDescription=document.querySelector('[data-character="signatureItemDescription"]');
  function refreshSignatureItemCustomField(){
    if(signatureItemCustomField)signatureItemCustomField.hidden=signatureItemPicker?.value!=='Create your own…';
  }
  signatureItemPicker?.addEventListener('change',event=>{
    characterDraft.signatureItem=event.currentTarget.value;
    refreshSignatureItemCustomField();
    persistCharacterDraft();
    refreshInventorySummary();
    refreshSignatureItemUseControl();
  });
  signatureItemDescription?.addEventListener('input',refreshInventorySummary);
  refreshSignatureItemCustomField();
  document.getElementById('addWeapon')?.addEventListener('click',()=>{
    const message=document.getElementById('weaponMessage');
    if(characterDraft.weaponsList.length>=3){if(message)message.textContent='Weapon limit reached. Remove a weapon before adding another.';return;}
    if(message)message.textContent='Up to three weapons, including your standard-issue sidearm.';
    addSelected('weaponPicker','weaponsList','weaponList','No weapons recorded.');
    refreshWeaponAddControl();
  });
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
        const d=weaponData[sidearm];host.append(detailLine('DAMAGE',d.damage),detailLine('CRIT DIE',d.crit),detailLine('TYPE',d.type),detailLine('COST',d.cost),detailLine('RANGE',d.min+'–'+d.max),detailLine('AVAILABILITY',d.availability));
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

  const archetypeGuidance={
    Analyst:{attribute:'intelligence',skills:['observation','medical aid','tech']},
    Cityspeaker:{attribute:'empathy',skills:['mobility','connections','insight']},
    Doxie:{attribute:'agility',skills:['close combat','mobility','manipulation']},
    Enforcer:{attribute:'strength',skills:['close combat','stamina','firearms']},
    Fixer:{attribute:'empathy',skills:['connections','manipulation','insight']},
    Inspector:{attribute:'agility',skills:['firearms','observation','connections']},
    Skimmer:{attribute:'empathy',skills:['firearms','connections','manipulation']}
  };
  function refreshArchetypeHighlights(){
    const guidance=archetypeGuidance[characterDraft.archetype];
    document.querySelectorAll('.attribute-skill-group').forEach(group=>{
      group.classList.toggle('archetype-key-attribute',!!guidance&&group.querySelector('[data-character="'+(guidance?.attribute||'')+'"]')!==null);
    });
    document.querySelectorAll('[data-skill-row]').forEach(row=>{
      row.classList.toggle('archetype-key-skill',!!guidance&&guidance.skills.includes(row.dataset.skillRow));
    });
  }
  document.querySelector('[data-character="archetype"]')?.addEventListener('change',()=>{
    characterDraft.archetype=document.querySelector('[data-character="archetype"]').value;
    refreshArchetypeHighlights();
    persistCharacterDraft();
  });
  refreshArchetypeHighlights();
  function refreshArmorEquipControl(){
    const host=document.getElementById('armorDetails');if(!host)return;
    host.querySelectorAll('.armor-equip-toggle').forEach(button=>button.remove());
    if(!characterDraft.armor)return;
    const button=document.createElement('button');button.type='button';button.className='outline-button equip-toggle armor-equip-toggle';button.textContent=characterDraft.armorEquipped?'UNEQUIP ARMOUR':'EQUIP ARMOUR';
    button.addEventListener('click',()=>{characterDraft.armorEquipped=!characterDraft.armorEquipped;persistCharacterDraft();refreshArmorEquipControl();refreshInventorySummary();refreshRollPreview();});
    host.append(button);
  }
  document.querySelector('[data-character="armor"]')?.addEventListener('change',()=>{characterDraft.armor=document.querySelector('[data-character="armor"]').value;characterDraft.armorEquipped=false;refreshArmorDetails();refreshArmorEquipControl();refreshInventorySummary();refreshRollPreview();});
  renderSelectionList('specialtyList','specialties','No specialties selected.');renderSelectionList('gearList','additionalGear','No additional gear recorded.');renderSelectionList('weaponList','weaponsList','No additional weapons recorded.');refreshArmorDetails();refreshArmorEquipControl();refreshStandardGearDetails();refreshCharacterCalculations();refreshInventorySummary();

  // Player skill roller, following Core Rulebook Base Dice and pushing rules.
  const dieByRating={A:12,B:10,C:8,D:6};
  const skillAttribute={'close combat':'strength','force':'strength','stamina':'strength','firearms':'agility','mobility':'agility','stealth':'agility','medical aid':'intelligence','observation':'intelligence','tech':'intelligence','connections':'empathy','manipulation':'empathy','insight':'empathy'};
  const rollKey='br-player-roll-history';
  let rollHistory=[];try{rollHistory=JSON.parse(localStorage.getItem(rollKey)||'[]')}catch(_){rollHistory=[]}
  let activeRoll=null;
  const rollSkill=document.getElementById('rollSkill'),rollModifier=document.getElementById('rollModifier'),rollPreview=document.getElementById('rollPoolPreview'),rollResult=document.getElementById('rollResult'),pushButton=document.getElementById('pushDice'),pushInfoButton=document.getElementById('pushInfo');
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
    const names=[...(characterDraft.weaponsList||[]),...(characterDraft.standardGear||[]).filter(name=>['PK-D Blaster','PK-D 5223 Blaster','.357 Subcompact'].includes(name))];
    const unique=[...new Set(names)].filter(name=>(characterDraft.equippedWeapons||[]).includes(name)&&getWeaponProfile(name)&&getWeaponProfile(name).damage!=='—');
    return unique.filter(name=>skill==='firearms'?getWeaponProfile(name).max!=='—':getWeaponProfile(name).max==='—');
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
    const name=rollWeaponSelect.value,d=getWeaponProfile(name);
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
    rollPreview.textContent=(vehicle?'VEHICLE MANEUVERABILITY':p.attribute.toUpperCase())+' D'+p.attributeDie+'  +  '+rollName(p.skill)+' D'+p.skillDie;
    refreshRollWeapon();
  }
  function dieRoll(sides){return Math.floor(Math.random()*sides)+1}
  function successes(dice){return dice.reduce((n,d)=>n+(d.value>=10?2:d.value>=6?1:0),0)}
  const criticalSuccessRewards = [
    {name:"OBSERVANT",effect:"Notice an unexpected detail or opening. If you act on it before leaving this scene, gain an advantage on the next relevant skill roll."},
    {name:"CONFIDENT",effect:"The success steadies you. Recover 1 point of lost Resolve."},
    {name:"UNNOTICED",effect:"You complete the action with quiet or subtlety. Gain an advantage on your next Stealth roll in this scene."},
    {name:"INTIMIDATING",effect:"Your success makes an NPC hesitate. Choose one affected NPC; they suffer a disadvantage on their next relevant skill roll this scene."},
    {name:"IMPRESSIVE",effect:"You make a lasting impression on an NPC who witnessed the action. Once this scene, gain an advantage on Manipulation against that NPC."},
    {name:"HELPFUL",effect:"Your action creates an opening for an ally or NPC. Choose one; they gain an advantage on their next relevant skill roll this scene."},
    {name:"QUICK",effect:"You act faster than expected. If someone or something would immediately react to the delay, you complete the action before that reaction."},
    {name:"LUCKY",effect:"A fortunate break removes one minor obstacle or complication from this scene, as agreed with the Game Runner."},
  ];
  function isGeneralCriticalRewardEligible(){return !!activeRoll&&!['close combat','firearms'].includes(activeRoll.skill)}
  function renderRollResult(){
    if(!activeRoll||!rollResult)return;
    rollResult.hidden=false;
    rollResult.replaceChildren();
    const totalSuccesses=successes(activeRoll.dice),generalCritical=isGeneralCriticalRewardEligible()&&totalSuccesses>=2;const title=document.createElement('strong');title.className='roll-total'+(generalCritical?' roll-total-critical':'');title.textContent=totalSuccesses+' SUCCESS'+(totalSuccesses===1?'':'ES')+(generalCritical?' · CRITICAL SUCCESS':'');
    const dice=document.createElement('div');dice.className='roll-dice';
    activeRoll.dice.forEach((d,index)=>{
      const chip=document.createElement('button');
      chip.type='button';
      chip.className='roll-die die-d'+d.sides+(d.value===1?' is-one':d.value>=6?' is-success':'')+(d.selected?' is-selected':'');
      chip.disabled=d.value===1||!activeRoll.canPush||activeRoll.pushes>=activeRoll.maxPushes;
      chip.setAttribute('aria-pressed',String(!!d.selected));
      chip.setAttribute('aria-label','D'+d.sides+' showing '+d.value+(d.value===1?', locked and cannot be pushed':d.selected?', selected to push':', select to push'));
      chip.title=d.value===1?'A 1 cannot be rerolled when pushing.':d.selected?'Selected for the next push.':'Select this die to reroll when pushing.';
      chip.addEventListener('click',()=>{
        if(!activeRoll||d.value===1||!activeRoll.canPush||activeRoll.pushes>=activeRoll.maxPushes)return;
        d.selected=!d.selected;
        renderRollResult();
      });
      const type=document.createElement('small');type.textContent='D'+d.sides;
      const value=document.createElement('strong');value.textContent=String(d.value);
      chip.append(type,value);
      if(d.value===1||d.value>=6){
        const symbol=document.createElement('span');
        symbol.className='roll-symbol '+(d.value===1?'roll-symbol-unicorn':d.value>=10?'roll-symbol-eye roll-symbol-double':'roll-symbol-eye');
        symbol.setAttribute('role','img');
        symbol.setAttribute('aria-label',d.value===1?'One face: stress or damage consequence when pushing':'Success'+(d.value>=10?' — counts as two successes':''));
        symbol.title=d.value===1?'The 1 face. A 1 rolled when pushing causes stress or damage.':(d.value>=10?'Two successes':'One success');
        symbol.innerHTML=d.value===1
          ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 16 5.1 9.1 7.1 9.7 8.9 3.3 10.4 7.1 16.8 2.1 13.8 9.3 11.4 15.7 7.2 13.2Z M6.1 12.8 4.2 18 M10.2 14.2 10.1 18 M13.1 12.5 15.1 17.5" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter"/></svg>'
          : (d.value>=10
            ? '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M.6 10C2.2 6.8 7.8 6.8 9.4 10 7.8 13.2 2.2 13.2 .6 10Z" stroke-width="1.05"/><path d="M6.6 7.9c-1.7-.2-2.8.8-2.8 2.1 0 1.1.8 1.9 1.9 1.9-.6-.4-.6-1-.3-1.5.4-.6 1.1-.6 1.6-.1.3-1 .1-1.8-.4-2.4Z" stroke-width=".95"/><path d="M10.6 10c1.6-3.2 7.2-3.2 8.8 0-1.6 3.2-7.2 3.2-8.8 0Z" stroke-width="1.05"/><path d="M16.6 7.9c-1.7-.2-2.8.8-2.8 2.1 0 1.1.8 1.9 1.9 1.9-.6-.4-.6-1-.3-1.5.4-.6 1.1-.6 1.6-.1.3-1 .1-1.8-.4-2.4Z" stroke-width=".95"/></g></svg>'
            : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.5 10C5 4.1 15 4.1 18.5 10 15 15.9 5 15.9 1.5 10Z" fill="none" stroke="currentColor" stroke-width="1.45"/><path d="M11.6 6.1c-3.2-.4-5.6 1.5-5.6 4.1 0 2.1 1.7 3.7 3.8 3.7-1.1-.8-1.2-2-.5-2.9.8-1.1 2.2-1.1 3-.2.6-1.9.2-3.6-.7-4.7Z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>');
        chip.append(symbol);
      }
      dice.append(chip);
    });
    const cost=document.createElement('p');cost.className='roll-cost';cost.textContent=activeRoll.pushes?(activeRoll.costType==='manual'?'Driving push: resolve vehicle consequences with the Game Runner.':'Push cost applied: '+activeRoll.cost+' '+activeRoll.costType+'.'):'';
    const pushControls=document.createElement('div');pushControls.className='roll-push-controls';pushControls.append(pushButton,pushInfoButton);pushControls.hidden=false;
    const resultRow=document.createElement('div');resultRow.className='roll-result-row';resultRow.append(dice,pushControls);
    rollResult.append(title,resultRow,cost);
    const session=Number(localStorage.getItem('br-campaign-session')||1);
    const memoryButton=document.createElement('button');memoryButton.type='button';memoryButton.className='outline-button key-memory-use-button';
    memoryButton.textContent='USE KEY MEMORY · ADD D'+Math.min(activeRoll.attributeDie,activeRoll.skillDie);
    memoryButton.disabled=!!activeRoll.finalized;
    memoryButton.title='Use your Key Memory to add a die to this skill roll.';
    memoryButton.addEventListener('click',()=>{
      if(!activeRoll)return;
      const sides=Math.min(activeRoll.attributeDie,activeRoll.skillDie);
      const usedAt=new Date();
      activeRoll.dice.push({sides,kind:'key-memory',value:dieRoll(sides)});
      activeRoll.keyMemoryUsed=true;activeRoll.criticalReward=null;activeRoll.finalized=false;characterDraft.keyMemoryUsedSession=session;characterDraft.keyMemoryLastUsedAt=usedAt.toISOString();
      recordCampaignEvent('KEY MEMORY','Key Memory invoked after the initial roll; added D'+sides+'. Last used '+usedAt.toLocaleString()+'.',activeCharacterFileId);
      persistCharacterDraft();refreshKeyMemoryControl();renderRollResult();
    });
    const memoryControlRow=document.createElement('div');memoryControlRow.className='key-memory-control-row';
    memoryControlRow.append(memoryButton);
    const memoryStamp=document.createElement('small');memoryStamp.className='key-memory-last-used';
    const lastMemoryUse=characterDraft.keyMemoryLastUsedAt?new Date(characterDraft.keyMemoryLastUsedAt):null;
    memoryStamp.textContent=lastMemoryUse&&!Number.isNaN(lastMemoryUse.getTime())?'LAST USED '+lastMemoryUse.toLocaleString(undefined,{weekday:'short',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'NOT USED YET';
    memoryControlRow.append(memoryStamp);rollResult.append(memoryControlRow);
    if(generalCritical){
      const rewardBox=document.createElement('section');rewardBox.className='critical-success-reward';
      const label=document.createElement('span');label.className='data-label';label.textContent='OPTIONAL CRITICAL SUCCESS REWARD · D8';rewardBox.append(label);
      if(activeRoll.criticalReward){
        const result=document.createElement('strong');result.className='critical-reward-result';result.textContent='D8 · '+activeRoll.criticalReward.roll+'  /  '+activeRoll.criticalReward.name;rewardBox.append(result);
        const effect=document.createElement('p');effect.textContent=activeRoll.criticalReward.effect;rewardBox.append(effect);
        const note=document.createElement('small');note.textContent='NOTE THIS EFFECT IF YOU USE IT. The app does not track it. The Game Runner can adapt it to the action and scene.';rewardBox.append(note);
      }else{
        const explain=document.createElement('p');explain.textContent='Finish any pushing or Key Memory additions first, then roll once for a situational bonus. This optional table is for non-combat skill checks.';rewardBox.append(explain);
        const rollBonus=document.createElement('button');rollBonus.type='button';rollBonus.className='outline-button critical-reward-button';rollBonus.textContent='FINISH ROLL · ROLL D8 BONUS';
        rollBonus.addEventListener('click',()=>{if(!activeRoll||successes(activeRoll.dice)<2||!isGeneralCriticalRewardEligible())return;const roll=dieRoll(8);activeRoll.criticalReward={roll,...criticalSuccessRewards[roll-1]};activeRoll.finalized=true;renderRollResult();saveRollHistory()});
        rewardBox.append(rollBonus);
      }
      rollResult.append(rewardBox);
    }
    if(activeRoll.weapon){const weapon=document.createElement('p');weapon.className='roll-weapon-outcome';weapon.textContent=activeRoll.weapon.name+' · DAMAGE '+activeRoll.weapon.damage+' · CRIT '+activeRoll.weapon.crit+' · '+activeRoll.weapon.type+' · '+activeRoll.weapon.range+' RANGE'+(activeRoll.weapon.outOfRange?' · DISADVANTAGE: BEYOND MAX RANGE':'');rollResult.append(weapon);}
    pushButton.disabled=!!activeRoll.finalized||!activeRoll.canPush||activeRoll.pushes>=activeRoll.maxPushes||!activeRoll.dice.some(d=>d.selected&&d.value!==1);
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
    const armorSkills={'Police Heavy Duty Street Gear':['mobility','stealth','observation','connections','manipulation'],'Police Undershirt Armor':['mobility','stealth'],'Police Multi-Tool Bracer':['stealth']};
    const armorPenalty=!!characterDraft.armorEquipped&&!!armorSkills[characterDraft.armor]?.includes(skill);
    const stressName=(stressRoll?.name||'').toLowerCase();
    const blocked=['to live in fear','too bad she won’t live','no choice, pal','twice as quit','time to die','more human than human','i’ve seen things'];
    const stressBlocked=blocked.includes(stressName);
    const shakes=stressName==='shakes? me too';
    return {injuryPenalty,armorPenalty,stressBlocked,shakes};
  }
  function rollInitial(){
    const p=poolRatings(),conditions=rollCondition();
    let advantages=(rollModifier.value==='advantage'?1:0)+(specialtySelect?.value?1:0);
    let disadvantages=(rollModifier.value==='disadvantage'?1:0)+(conditions.injuryPenalty||conditions.armorPenalty||conditions.shakes?1:0);
    const selectedWeapon=rollWeaponControls&&!rollWeaponControls.hidden?getWeaponProfile(rollWeaponSelect?.value):null;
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
    activeRoll={skill:p.skill,dice,pushes:0,maxPushes:conditions.shakes?0:(characterDraft.type==='Replicant'?2:1),costType:type,cost:0,attribute:p.attribute,attributeDie:p.attributeDie,skillDie:p.skillDie,canPush:!conditions.shakes,keyMemoryUsed:false,weapon:selectedWeapon?{name:selectedWeaponName,...selectedWeapon,range:selectedRange,outOfRange}:null};
    renderRollResult();saveRollHistory();refreshKeyMemoryControl();
  }
  function pushActiveRoll(){
    if(!activeRoll||activeRoll.pushes>=activeRoll.maxPushes)return;
    const selectedDice=activeRoll.dice.filter(d=>d.selected&&d.value!==1);
    if(!selectedDice.length)return;
    const ones=activeRoll.dice.filter(d=>d.value===1).length;
    const cost=ones;
    if(cost&&activeRoll.costType!=='manual'){
      const key=activeRoll.costType==='damage'?'healthCurrent':'resolveCurrent',maxKey=activeRoll.costType==='damage'?'healthMax':'resolveMax';
      const max=Number(characterDraft[maxKey]||0),current=Number(characterDraft[key]||0);
      characterDraft[key]=String(Math.max(0,current-cost));
      if(key==='resolveCurrent')checkStressBreak(current,Number(characterDraft[key]));
      const field=document.querySelector('[data-character="'+key+'"]');if(field)field.value=characterDraft[key];
      persistCharacterDraft();
      refreshPlayerDashboard();
      recordCampaignEvent('PUSH CONSEQUENCE',cost+' '+(activeRoll.costType==='damage'?'Health':'Resolve')+' lost from pushing '+rollName(activeRoll.skill)+'.',activeCharacterFileId);refreshSignatureItemUseControl();
    }
    selectedDice.forEach(d=>{
      d.value=dieRoll(d.sides);
      d.selected=false;
    });
    activeRoll.pushes++;activeRoll.cost+=cost;activeRoll.criticalReward=null;activeRoll.finalized=false;
    if(activeRoll.keyMemoryUsed&&successes(activeRoll.dice)===0&&activeRoll.pushes>=activeRoll.maxPushes){
      const before=Number(characterDraft.resolveCurrent||0);characterDraft.resolveCurrent=String(Math.max(0,before-1));
      checkStressBreak(before,Number(characterDraft.resolveCurrent));const field=document.querySelector('[data-character="resolveCurrent"]');if(field)field.value=characterDraft.resolveCurrent;
      recordCampaignEvent('KEY MEMORY CONSEQUENCE','Key Memory roll failed after pushing; 1 Resolve lost.',activeCharacterFileId);persistCharacterDraft();refreshPlayerDashboard();refreshSignatureItemUseControl();
    }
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
  const keyMemoryStatus=document.getElementById('keyMemoryStatus');
  function refreshKeyMemoryControl(){
    const session=Number(localStorage.getItem('br-campaign-session')||1),hasMemory=['memoryWhen','memoryWho','memoryWhere','memoryWhat','memoryFeeling','memory'].some(key=>String(characterDraft[key]||'').trim()),available=characterDraft.keyMemoryUsedSession!==session&&hasMemory;
    if(keyMemoryStatus)keyMemoryStatus.textContent=!hasMemory?'ADD A KEY MEMORY TO YOUR PROFILE':available?'AVAILABLE · ONCE PER GAME SESSION':'USED THIS SESSION';
  }
  document.querySelectorAll('#personalHistoryEditor [data-character]').forEach(field=>field.addEventListener('input',refreshKeyMemoryControl));
  document.getElementById('newGameSession')?.addEventListener('click',()=>{
    const session=Number(localStorage.getItem('br-campaign-session')||1)+1;localStorage.setItem('br-campaign-session',String(session));
    if((characterDraft.specialties||[]).includes('Sycophant')){characterDraft['promotion points']=String(Number(characterDraft['promotion points']||0)+1);recordCampaignEvent('SESSION AWARD','Sycophant: +1 Promotion Point for the completed session.',activeCharacterFileId);persistCharacterDraft();refreshCurrencyValues();}
    recordCampaignEvent('SESSION','New game session started · SESSION '+session,activeCharacterFileId);refreshKeyMemoryControl();refreshSignatureItemUseControl();
  });
  const signatureItemButton=document.getElementById('useSignatureItem');
  function refreshSignatureItemUseControl(){
    if(!signatureItemButton)return;
    const current=Number(characterDraft.resolveCurrent||0),maximum=Number(characterDraft.resolveMax||0);
    const hasItem=!!String(characterDraft.signatureItem||'').trim();
    const lastUsed=characterDraft.signatureItemLastUsedAt?new Date(characterDraft.signatureItemLastUsedAt):null;
    const stamp=lastUsed&&!Number.isNaN(lastUsed.getTime())?lastUsed.toLocaleString(undefined,{weekday:'short',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
    signatureItemButton.hidden=!hasItem||current>=maximum;
    signatureItemButton.textContent='USE SIGNATURE ITEM · RECOVER 1 RESOLVE';
    signatureItemButton.disabled=!hasItem||current>=maximum;
    signatureItemButton.title='Recover 1 Resolve by interacting with your Signature Item.';
    let signatureStamp=document.getElementById('signatureItemLastUsed');
    let signatureControlRow=document.getElementById('signatureItemControlRow');
    if(!signatureControlRow){signatureControlRow=document.createElement('div');signatureControlRow.id='signatureItemControlRow';signatureControlRow.className='signature-item-control-row';signatureItemButton.parentNode.insertBefore(signatureControlRow,signatureItemButton);signatureControlRow.append(signatureItemButton);}
    if(!signatureStamp){signatureStamp=document.createElement('small');signatureStamp.id='signatureItemLastUsed';signatureStamp.className='signature-item-last-used';}
    if(signatureStamp.parentNode!==signatureControlRow)signatureControlRow.append(signatureStamp);
    signatureStamp.textContent=stamp?'LAST USED '+stamp:'NOT USED YET';
    signatureStamp.hidden=!hasItem;
    signatureItemButton.disabled=!hasItem||current<=0||current>=maximum;
    signatureItemButton.title=stamp?'Last used '+stamp:'No previous use recorded.';
  }
  signatureItemButton?.addEventListener('click',()=>{
    const current=Number(characterDraft.resolveCurrent||0),maximum=Number(characterDraft.resolveMax||0);
    if(!characterDraft.signatureItem||current>=maximum)return;
    characterDraft.resolveCurrent=String(Math.min(maximum,current+1));
    characterDraft.signatureItemLastUsedAt=new Date().toISOString();
    const field=document.querySelector('[data-character="resolveCurrent"]');if(field)field.value=characterDraft.resolveCurrent;
    recordCampaignEvent('SIGNATURE ITEM','Interacted with signature item; recovered 1 Resolve. Last used '+new Date(characterDraft.signatureItemLastUsedAt).toLocaleString()+'.',activeCharacterFileId);
    persistCharacterDraft();refreshPlayerDashboard();refreshSignatureItemUseControl();
    showConditionFeedback('+1 Resolve - Signature item.');
  });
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
      rollResult.hidden=false;rollResult.replaceChildren();const p=document.createElement('p');p.textContent='You are Broken and cannot make skill rolls until you recover.';rollResult.append(p);return;
    }
    if(characterDraft.permanentStress){rollResult.hidden=false;rollResult.replaceChildren();const p=document.createElement('p');p.textContent='This character has permanently lost their final Resolve point and is retired from service.';rollResult.append(p);return;}
    if(rollCondition().stressBlocked){rollResult.hidden=false;rollResult.replaceChildren();const p=document.createElement('p');p.textContent='Your current critical stress effect prevents skill rolls. Recover Resolve to clear the effect.';rollResult.append(p);return;}
    rollInitial();
  });
  const pushInfoDialog=document.getElementById('pushInfoDialog');
  pushInfoButton?.addEventListener('click',()=>showDialogWithoutControlFocus(pushInfoDialog));
  document.getElementById('closePushInfo')?.addEventListener('click',()=>pushInfoDialog?.close());
  pushInfoDialog?.addEventListener('click',event=>{if(event.target===pushInfoDialog)pushInfoDialog.close();});
  pushButton?.addEventListener('click',pushActiveRoll);
  document.getElementById('clearRollHistory')?.addEventListener('click',()=>{rollHistory=[];localStorage.removeItem(rollKey);renderRollHistory()});
  refreshRollPreview();refreshSpecialtyOptions();renderRollHistory();refreshKeyMemoryControl();refreshSignatureItemUseControl();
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
      const used=uses[name]===currentCampaignSlot();
      if(name==='Counselor'){
        const targets=characterFiles.filter(file=>file.id!==activeCharacterFileId&&file.data&&file.data.lifecycle==='active'&&Number(file.data.resolveCurrent||0)<Number(file.data.resolveMax||0));
        const select=document.createElement('select');select.setAttribute('aria-label','Character to help with Counselor');
        select.append(new Option(targets.length?'Select a character':'No character needs Resolve recovery',''));
        targets.forEach(file=>select.append(new Option(file.name||'Unnamed Runner',file.id)));
        const button=document.createElement('button');button.type='button';button.className='outline-button';button.textContent=used?'COUNSELOR · USED THIS SHIFT':'COUNSELOR · RECOVER 1 RESOLVE FOR ANOTHER RUNNER';
        button.disabled=used||!targets.length;
        button.addEventListener('click',()=>{
          const target=characterFiles.find(file=>file.id===select.value),data=target?.data;
          if(uses.Counselor===currentCampaignSlot()||!data||Number(data.resolveCurrent||0)>=Number(data.resolveMax||0))return;
          data.resolveCurrent=String(Math.min(Number(data.resolveMax||0),Number(data.resolveCurrent||0)+1));
          if(Number(data.resolveCurrent)>0){data.stressEffects='';data.stressRoll=null;}
          characterDraft.specialtyRecoveryUses=characterDraft.specialtyRecoveryUses||{};
          characterDraft.specialtyRecoveryUses.Counselor=currentCampaignSlot();
          localStorage.setItem(characterFilesKey,JSON.stringify(characterFiles));
          recordCampaignEvent('COUNSELOR',characterDraft.name+' helped '+(target.name||'another Runner')+' recover 1 Resolve.',activeCharacterFileId);
          persistCharacterDraft();renderSpecialtyRecovery();
        });
        specialtyRecoveryHost.append(select,button);return;
      }
      const button=document.createElement('button');button.type='button';button.className='outline-button';button.textContent=used?name.toUpperCase()+' · USED THIS SHIFT':name.toUpperCase()+' · RECOVER 1 RESOLVE';
      button.disabled=used||Number(characterDraft.resolveCurrent||0)>=Number(characterDraft.resolveMax||0);
      button.addEventListener('click',()=>{
        const current=Number(characterDraft.resolveCurrent||0),maximum=Number(characterDraft.resolveMax||0);
        if(uses[name]===currentCampaignSlot()||current>=maximum)return;
        characterDraft.resolveCurrent=String(Math.min(maximum,current+1));
        characterDraft.specialtyRecoveryUses=characterDraft.specialtyRecoveryUses||{};
        characterDraft.specialtyRecoveryUses[name]=currentCampaignSlot();
        if(current<=0){characterDraft.stressEffects='';characterDraft.stressRoll=null;stressRoll=null;renderStressEffect();}
        const field=document.querySelector('[data-character="resolveCurrent"]');if(field)field.value=characterDraft.resolveCurrent;
        recordCampaignEvent('SPECIALTY RECOVERY',name+' used to recover 1 Resolve.',activeCharacterFileId);
        persistCharacterDraft();refreshPlayerDashboard();refreshSignatureItemUseControl();renderSpecialtyRecovery();
      });
      specialtyRecoveryHost.append(button);
    });
  }
  renderSpecialtyRecovery();

  // Replicant Post-Traumatic Baseline Test, Core Rulebook p. 177.
  const baselinePanel=document.getElementById('baselinePanel');
  const baselineButton=document.getElementById('runBaselineTest');
  const baselineResult=document.getElementById('baselineResult');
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
  baselineButton?.addEventListener('click',()=>{
    if(characterDraft.type!=='Replicant'||characterDraft.lifecycle!=='active'||(Number(characterDraft['promotion points']||0)>0&&Number(characterDraft.resolveCurrent||0)>0))return;
    const insightDie=dieByRating[characterDraft.insight||'D']||6,empathyDie=dieByRating[characterDraft.empathy||'C']||8,resolve=Number(characterDraft.resolveCurrent||0),maximum=Number(characterDraft.resolveMax||0);
    const modifier=resolve>=maximum?'advantage':resolve<maximum/2?'disadvantage':'normal';
    let dice=[{sides:empathyDie,value:dieRoll(empathyDie)},{sides:insightDie,value:dieRoll(insightDie)}];
    if(modifier==='advantage'){const sides=Math.min(empathyDie,insightDie);dice.push({sides,value:dieRoll(sides)});}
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
        recordCampaignEvent('RECALIBRATION','Mandatory Replicant recalibration completed; maximum Resolve permanently reduced by 1.',activeCharacterFileId);
      }else{
        characterDraft.lifecycle='retired';characterDraft.permanentStress=true;
        baselineResult.textContent='THIRD FAILURE · Immediate retirement. +1 Humanity Point and −1 Promotion Point.';
      }
    }
    recordCampaignEvent('BASELINE TEST',baselineResult.textContent,activeCharacterFileId);
    addShiftRecord('baseline');
    persistCharacterDraft();refreshSignatureItemUseControl();refreshCurrencyValues();refreshConditionUI();refreshPlayerDashboard();refreshLifecycleUI();renderStressEffect();refreshBaselineControl();
  });
  document.getElementById('resetBaselineTest')?.addEventListener('click',()=>{
    characterDraft.baselineTestFailures=0;
    characterDraft.lifecycle='active';
    characterDraft.permanentStress=false;
    if(baselineResult)baselineResult.textContent='Baseline test tally reset.';
    persistCharacterDraft();
    refreshBaselineControl();
    refreshLifecycleUI();
    refreshPlayerDashboard();
    recordCampaignEvent('BASELINE TEST RESET','Baseline test failure tally manually reset.',activeCharacterFileId);
  });
  refreshBaselineControl();

  // Compact, character-specific Heat selector.
  const reportHeatKey='br-runner-event-heat';
  const heatValue=document.getElementById('reportHeatValue');
  const heatDialog=document.getElementById('reportHeatDialog');
  let reportHeat=Number(localStorage.getItem(reportHeatKey)||1);
  if(!Number.isInteger(reportHeat)||reportHeat<1||reportHeat>6)reportHeat=1;
  const heatDescriptions=[
    ['QUIET','The investigation is largely under the radar. Routine enquiries attract little notice.'],
    ['NOTICED','Someone has begun to notice the Blade Runners’ activity. Questions or minor scrutiny may follow.'],
    ['WATCHED','People connected to the case are alert to the investigation. Information may become harder to obtain.'],
    ['EXPOSED','The investigation is becoming visible. Subjects may obstruct, mislead or try to influence the Blade Runners.'],
    ['ESCALATING','Significant pressure is building. Active interference, threats or official scrutiny are plausible.'],
    ['CRITICAL','The case is at breaking point. The opposition is fully alert and serious consequences are imminent.']
  ];
  function renderReportHeat(){
    const heatColours=['#b8d99b','#b8cf79','#d1c45e','#d6a34f','#d47b45','#c94b43'];
    const description=document.getElementById('currentHeatDescription');
    if(description){
      const [level,detail]=heatDescriptions[reportHeat-1];
      description.textContent=level+' — '+detail;
    }
    if(heatValue){
      heatValue.textContent=String(reportHeat);
      heatValue.style.setProperty('--heat-colour',heatColours[reportHeat-1]);
      heatValue.setAttribute('aria-label','Change Heat level, currently '+reportHeat+' of 6');
    }
    heatDialog?.querySelectorAll('[data-report-heat]').forEach(button=>{
      const active=Number(button.dataset.reportHeat)===reportHeat;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
  }
  heatValue?.addEventListener('click',()=>showDialogWithoutControlFocus(heatDialog));
  document.getElementById('closeReportHeat')?.addEventListener('click',()=>heatDialog?.close());
  heatDialog?.addEventListener('click',event=>{
    if(event.target===heatDialog){heatDialog.close();return;}
    const button=event.target.closest('[data-report-heat]');
    if(!button)return;
    reportHeat=Number(button.dataset.reportHeat);
    localStorage.setItem(reportHeatKey,String(reportHeat));
    renderReportHeat();
    heatDialog.close();
  });
  renderReportHeat();
  function changeReportHeat(delta,reason,source='case-event'){
    const previous=reportHeat,next=Math.max(1,Math.min(6,previous+Number(delta||0)));
    if(next===previous)return false;
    reportHeat=next;localStorage.setItem(reportHeatKey,String(reportHeat));renderReportHeat();
    recordCampaignEvent(next>previous?'HEAT INCREASED':'HEAT REDUCED',previous+' → '+next+' · '+(reason||source||'Investigation attention changed.'),activeCharacterFileId);
    return true;
  }
  window.addEventListener('br-runner-heat-change',event=>{
    const detail=event.detail||{};changeReportHeat(detail.delta,detail.reason,detail.source||'case-event');
  });
  document.getElementById('resetReportHeat')?.addEventListener('click',()=>{
    if(reportHeat>1)changeReportHeat(1-reportHeat,'The Game Runner deliberately clears the current attention level.','manual-reset');
    heatDialog?.close();
  });

  // BUILD 0.5.415 — travel interruptions are location-independent events, drawn without repeats until the deck cycles.
  const countdownKey='br-runner-countdown-timer';
  const countdownStages=[[6],[8],[10],[12],[12,6],[12,8],[12,10],[12,12]];
  const countdownEvents=[
    {id:'smog-wall',name:'A Wall of Yellow Smog',type:'WEATHER / VISIBILITY',setup:'A dense smog bank rolls across the route. Headlights become pale cones and the road markings disappear. The investigator can slow down, follow another vehicle, or pull over until visibility improves.',opposition:'No adversary. Visibility, impatient traffic and the risk of losing the route create the pressure.',check:'OBSERVATION to read the road and surrounding traffic, or DRIVING to maintain safe progress. TECH may help calibrate sensors if the vehicle has suitable equipment.',success:'The investigator navigates the smog without delay and notices a useful detail: a vehicle, sign or figure moving against the flow.',failure:'The vehicle must slow or pull over, costing time. A passing driver or public traffic feed can still confirm the route.',continuity:'The destination remains reachable. The weather changes the journey, not the case location.'},
    {id:'radio-priority-call',name:'Priority Call on the Radio',type:'LAPD / RADIO',setup:'Dispatch breaks into the radio channel with a priority request for nearby units. The call concerns an unrelated incident and competes with the investigator’s current assignment.',opposition:'No physical opposition. The pressure is procedural: whether to acknowledge, assist remotely or remain focused on the case.',check:'No roll is required to decide. CONNECTIONS may help coordinate another unit; INSIGHT may help assess whether the call is genuinely urgent.',success:'Another unit takes the call and dispatch confirms the investigator can continue without interruption.',failure:'The investigator spends time relaying information or waiting for a unit to respond. The current destination and case remain active.',continuity:'This is radio traffic, not a new investigation scene. No visit to LAPD Tower is required.'},
    {id:'spinner-tail',chaseType:'ground',name:'A Vehicle Is Keeping Pace',type:'SURVEILLANCE / PRESSURE',setup:'A dark spinner has been matching the investigator’s speed and turns for several blocks. It stays just far enough back to avoid an obvious confrontation.',opposition:'One unknown driver in a surveillance vehicle. Their immediate aim is to identify the investigator’s route, not start a fight.',check:'OBSERVATION to confirm the tail, then DRIVING to lose it. TECH may disrupt a tracker if the investigator has a plausible way to locate one.',success:'The tail is shaken or misdirected. A brief glimpse of its markings may provide an optional detail for later.',failure:'The vehicle follows long enough to record the investigator’s direction of travel, then disappears. The destination remains accessible.',continuity:'The event creates a sense of being watched; it does not force a detour or a new location visit.'},
    {id:'traffic-gridlock',name:'Gridlock at the Junction',type:'TRAFFIC / DELAY',setup:'A sequence of traffic lights fails and vehicles lock together across the junction. Drivers are shouting, horns blare and a public transit vehicle blocks the obvious route.',opposition:'No enemies. Confused drivers, stalled traffic and an unreliable signal system are the obstacle.',check:'DRIVING to find a safe way through, or TECH to identify whether the signals can be safely reset. The investigator can also wait or take a different street.',success:'The investigator clears the junction and gets moving. A driver mentions seeing something unusual nearby.',failure:'The route is delayed and the investigator loses time before traffic begins to move. No roll is needed to continue once a safe route opens.',continuity:'The event is resolved on the journey. Do not create a mandatory traffic-control location.'},
    {id:'radio-static',name:'Static on the Secure Channel',type:'COMMS / TECH',setup:'The secure radio channel fills with bursts of static and fragments of another conversation. Dispatch cannot hear the investigator clearly and the interference follows the vehicle for a short distance.',opposition:'No visible adversary. The cause may be atmospheric interference, damaged equipment or deliberate jamming.',check:'TECH to diagnose or switch channels. CONNECTIONS can relay a short message through another unit if communications remain unreliable.',success:'The channel clears and the investigator catches a fragment of a call sign or location reference.',failure:'The investigator loses radio contact temporarily. Dispatch logs the gap and normal communications return later.',continuity:'No one needs to travel to a communications facility. The event is a brief interruption to contact.'},
    {id:'roadside-ambush',chaseType:'ground',name:'Ambush from the Overpass',type:'AMBUSH / COMBAT',setup:'As the vehicle passes beneath an elevated road, a thrown object strikes the roof and a figure steps into view. The attack is brief and opportunistic; the attackers are not guarding a case location.',opposition:'One or two attackers at most, using suitable NPC profiles from the Core Rulebook. They want to intimidate or damage the vehicle and will break off if the investigator responds decisively.',check:'OBSERVATION to spot movement before the attack, then use the normal combat or chase rules if the investigator engages. DRIVING can be used to escape the danger.',success:'The investigator avoids the attack or drives the attackers off. A distinctive vehicle or clothing detail may be remembered.',failure:'The vehicle takes superficial damage or the investigator loses time getting clear. Essential equipment and case evidence remain safe.',continuity:'The attackers do not block the road permanently. The investigator can continue to the intended destination.'},
    {id:'street-riot',name:'A Riot Spills into the Road',type:'CIVIL UNREST / CROWD',setup:'A protest has become a fast-moving street disturbance. People surge across the road, a shopfront alarm sounds and emergency sirens approach from another direction.',opposition:'A volatile crowd, not a single enemy. Avoid treating everyone present as hostile; most people are trying to get away safely.',check:'OBSERVATION to read the crowd, MANIPULATION to calm or redirect people, or DRIVING to withdraw safely. Force should be a last resort.',success:'The investigator finds a safe passage and may help someone caught in the crush.',failure:'The route becomes impassable for a time and the investigator must wait or take another street. The crowd does not become a required combat encounter.',continuity:'The disturbance is a moving street event. No riot location or battle map is required.'},
    {id:'spinner-fault',name:'Spinner Warning: Power Cell',type:'VEHICLE / TECH',setup:'A warning flashes across the vehicle display: the power cell temperature is climbing. The vehicle remains controllable, but continuing at speed risks a shutdown.',opposition:'No enemies. The problem is a developing mechanical fault and limited time.',check:'TECH to diagnose and stabilise the system. DRIVING can be used to reach a safe stopping point without worsening the fault.',success:'The warning clears and the investigator can continue. The fault appears to have been caused by wear rather than sabotage.',failure:'The investigator must stop briefly or switch to ground transport, costing time. The spinner can be repaired later.',continuity:'The vehicle is delayed, not stranded. No auto-repair shop visit is required during the event.'},
    {id:'anonymous-call',name:'An Anonymous Vid-Phone Call',type:'COMMS / MYSTERY',setup:'The investigator receives a call from a blocked number. A distorted voice gives a short warning about the case, then disconnects before questions can be asked.',opposition:'No immediate threat. The caller may be frightened, manipulative or trying to draw attention away from something else.',check:'INSIGHT to assess the caller’s tone and intent, or TECH to preserve call metadata before it disappears.',success:'A partial trace or distinctive background sound is preserved as an optional lead.',failure:'The call cannot be traced, but its wording can be recorded in the case notes. The caller may contact the investigator again.',continuity:'The message is a radio/phone interruption, not a destination or mandatory clue.'},
    {id:'spinner-checkpoint',name:'Unscheduled Road Check',type:'LAPD / PRESSURE',setup:'A temporary road checkpoint is stopping vehicles after a reported security incident. An officer recognises the investigator’s spinner and asks why they are travelling through the area.',opposition:'A small LAPD patrol. They are cautious, not corrupt or automatically hostile.',check:'MANIPULATION to explain the journey, CONNECTIONS to confirm the assignment, or show appropriate credentials without a roll.',success:'The officer waves the investigator through and shares a short traffic warning.',failure:'The vehicle and assignment are logged, costing a little time. The officer does not confiscate evidence or prevent the journey.',continuity:'This is a brief roadside interaction. It does not require a visit to a police station.'},
    {id:'drone-shadow',name:'A Survey Drone overhead',type:'SURVEILLANCE / TECH',setup:'A small survey drone tracks the investigator’s vehicle from above, pausing whenever the vehicle stops. Its markings are obscured and it keeps just outside easy reach.',opposition:'One remote operator, not physically present. The drone is observing rather than attacking.',check:'OBSERVATION to spot the pattern, then TECH to identify or disrupt the control signal. STEALTH can break line of sight without engaging it.',success:'The investigator identifies the signal source or makes the drone leave. The source is an optional lead.',failure:'The drone records the vehicle and direction of travel before disappearing. If using the Heat Meter, increase Heat by 1.',continuity:'A signal trace or image may be reviewed later. The drone does not steal case evidence.'},
    {id:'power-flicker',name:'District Power Flicker',type:'INFRASTRUCTURE / HAZARD',setup:'Streetlights and building signs flicker out in a wave. Traffic signals switch to backup mode and the spinner’s navigation display briefly loses its map overlay.',opposition:'No enemies. The hazard is reduced visibility and unreliable infrastructure.',check:'DRIVING to proceed safely, or TECH to restore reliable navigation. The investigator can simply pause until the backup systems settle.',success:'The route is recalculated and the investigator notices which blocks remain lit.',failure:'The journey is delayed while the systems reboot. The investigator can still follow road signs or another vehicle.',continuity:'The outage affects travel only. It does not require a visit to a power station.'},
    {id:'emergency-convoy',name:'Emergency Convoy',type:'TRAFFIC / CHOICE',setup:'An emergency convoy approaches with sirens and flashing lights. Other drivers panic and pull across lanes, leaving the investigator with little room to manoeuvre.',opposition:'No adversary. The challenge is to give the convoy room without becoming trapped or causing a collision.',check:'DRIVING to move clear safely. OBSERVATION may help identify the best place to yield.',success:'The convoy passes and the investigator resumes the journey. A paramedic gives a quick warning about an incident further along the route.',failure:'The investigator is held in place until the convoy passes, losing time but avoiding harm.',continuity:'The event resolves on the road. It does not require the investigator to attend the emergency.'},
    {id:'smog-alert',name:'Citywide Smog Alert',type:'WEATHER / PUBLIC WARNING',setup:'A public warning advises residents to stay indoors as air quality drops sharply. Visibility and breathing conditions worsen, and the vehicle’s external sensors begin returning unreliable readings.',opposition:'No adversary. The environment creates pressure and discomfort.',check:'TECH to recalibrate sensors, or DRIVING to choose a safer route and speed. The investigator may use protective equipment if available.',success:'The investigator maintains a safe pace and reaches the destination without additional delay.',failure:'The investigator takes a cautious detour or waits for the worst of the smog to pass. The case remains active.',continuity:'The alert changes the journey, not the location plan.'},
    {id:'street-fight',name:'Violence on the Pavement',type:'CIVILIAN INCIDENT / CHOICE',setup:'A fight breaks out on the pavement beside the route. One person is trying to escape while another is being held down. Bystanders are filming rather than helping.',opposition:'A small number of aggressors. Their intentions are unclear until the investigator intervenes; do not assume every participant is a criminal.',check:'OBSERVATION to read what is happening, MANIPULATION to order people apart, or use standard combat rules if the investigator chooses to intervene.',success:'The violence stops and the investigator can continue. A bystander may offer a short account of what started it.',failure:'The aggressors scatter before the investigator can act, or the investigator spends time waiting for backup. The victim remains available to give a statement later.',continuity:'The incident is a roadside interruption, not a new case location.'},
    {id:'missing-signal',name:'Dispatch Cannot Raise a Unit',type:'RADIO / LAPD',setup:'Dispatch repeatedly calls a nearby patrol unit and receives no answer. The dispatcher asks the investigator to relay a short message while continuing their current assignment.',opposition:'No physical opposition. The uncertainty and radio workload create the pressure.',check:'CONNECTIONS to coordinate with dispatch, or TECH to relay through an alternate channel if the investigator has suitable equipment.',success:'A second unit confirms contact and dispatch thanks the investigator.',failure:'The unit remains out of contact for now. Dispatch records the concern and sends another patrol; the investigator is not diverted.',continuity:'No trip to the missing unit’s last known location is required.'},
    {id:'road-debris',name:'Debris Across the Carriageway',type:'ROAD HAZARD',setup:'A cargo container has split open and scattered lightweight debris across the road. Drivers are swerving at the last moment and a second collision is close.',opposition:'No enemies. The hazard is moving traffic and unstable debris.',check:'DRIVING to guide the vehicle through safely, or OBSERVATION to identify a clear path. The investigator can stop and warn approaching traffic.',success:'The investigator gets through and may help prevent a collision.',failure:'The route is temporarily blocked and the investigator loses time waiting for clearance or taking a side street.',continuity:'The obstacle is cleared by traffic crews. No warehouse or loading-bay scene is created.'},
    {id:'public-screen-warning',name:'Public Screens Flash a Warning',type:'CITYWIDE ALERT / INFORMATION',setup:'Every public screen along the route switches to an emergency bulletin. The message is vague, but one phrase appears to refer to the investigator’s current case.',opposition:'No immediate threat. The bulletin may be accurate, mistaken or deliberately misleading.',check:'INSIGHT to judge the wording and likely source, or TECH to preserve the broadcast before it changes.',success:'The investigator captures the bulletin and can compare it with the case evidence later.',failure:'The screens revert to advertising before a recording can be made. The wording can still be noted from memory.',continuity:'This is a passing broadcast. It does not direct the player to a new scene.'},
    {id:'tail-lost-in-crowd',name:'The Tail Disappears into the Crowd',type:'SURVEILLANCE / UNCERTAINTY',setup:'The investigator spots the same unmarked vehicle again, but it turns into a crowded avenue and vanishes among taxis and delivery traffic.',opposition:'An unknown observer who avoids direct confrontation.',check:'OBSERVATION to memorise identifying details, or DRIVING to follow without creating a public incident.',success:'A partial registration or vehicle feature is recorded.',failure:'The vehicle is lost. The investigator cannot identify the driver, but the repeated appearance can be noted for later.',continuity:'The event does not require a pursuit or a map-based chase.'},
    {id:'radio-code-red',name:'Code Red Interrupts the Channel',type:'RADIO / EMERGENCY',setup:'A Code Red call interrupts the channel. Dispatch asks nearby units to stand by while emergency services coordinate a response elsewhere in the city.',opposition:'No physical opposition. Radio discipline and competing priorities are the challenge.',check:'No roll is needed to acknowledge the call and hold position. CONNECTIONS may help clarify whether the investigator is needed.',success:'Dispatch confirms the investigator is not required and clears the channel.',failure:'The investigator spends a little time on standby before being released. The current case remains assigned.',continuity:'The emergency happens elsewhere; do not create a new destination.'},
    {id:'street-vendor-warning',name:'A Vendor Warns of Trouble Ahead',type:'CIVILIAN / WARNING',setup:'A street vendor flags down the investigator and warns that a group has been stopping vehicles further along the route. The vendor is unsure whether the group is dangerous or simply collecting an unofficial toll.',opposition:'No immediate opposition. The warning may be exaggerated or out of date.',check:'INSIGHT to assess the vendor’s reliability, or CONNECTIONS to ask whether the warning fits local patterns.',success:'The investigator receives a useful warning and can choose another street or proceed cautiously.',failure:'The warning proves vague. The investigator loses no time and can make their own assessment.',continuity:'The vendor does not need to become an NPC contact or a separate location visit.'},
    {id:'communications-jam',name:'A Burst of Deliberate Jamming',type:'COMMS / TECH',setup:'The radio and vehicle navigation briefly lose signal together. A sharp pulse of interference suggests deliberate jamming, but its source is not immediately clear.',opposition:'An unknown transmitter. There is no direct attacker on the scene.',check:'TECH to isolate the interference pattern, or use a prearranged radio procedure to continue safely without live guidance.',success:'A short signal signature is captured for later analysis.',failure:'The signal fades before it can be traced. Communications return after a short interruption.',continuity:'The investigator can continue using the planned route. No transmitter site is added to the case.'},
    {id:'sudden-downpour',name:'Acid Rain on the Expressway',type:'WEATHER / ROAD HAZARD',setup:'A sudden rain squall sweeps across the expressway. Spray reduces visibility, the road surface becomes slick and other drivers brake unpredictably.',opposition:'No enemies. The weather and surrounding traffic create the risk.',check:'DRIVING to maintain control and distance, or OBSERVATION to read the traffic ahead.',success:'The investigator maintains control and avoids the worst of the congestion.',failure:'The vehicle must slow until conditions improve, costing time but preventing a crash.',continuity:'The weather passes. No additional location or encounter map is needed.'},
    {id:'street-demonstration',name:'Demonstration Blocks the Route',type:'CIVIL UNREST / CROWD',setup:'A peaceful demonstration has occupied part of the road. The crowd is chanting and holding signs; a smaller group is arguing with police at the edge.',opposition:'No automatic combatants. Most demonstrators are peaceful and should not be treated as hostile.',check:'MANIPULATION to negotiate a passage, CONNECTIONS to ask an organiser for help, or DRIVING to take a safe alternative route.',success:'The investigator is allowed through or receives a clear alternate route.',failure:'The investigator waits for the crowd to move or chooses another street, losing time.',continuity:'The demonstration is a passing public event, not a required location visit.'},
    {id:'vehicle-breakdown-nearby',name:'A Stranded Driver Needs Help',type:'CIVILIAN / RESCUE',setup:'A stranded driver waves from the roadside beside a disabled vehicle. Their passenger is unwell and traffic is passing too close for comfort.',opposition:'No enemies. The risk is traffic and the passenger’s condition.',check:'MEDICAL AID to assess the passenger, or DRIVING to position the spinner safely and protect the roadside.',success:'The passenger is stable and emergency help is on the way. The driver offers a brief piece of local information.',failure:'The investigator cannot safely help without backup and calls emergency services. The journey is delayed but the passenger is not abandoned.',continuity:'The investigator can leave once help is on the way; no clinic or hospital visit is required.'},
    {id:'checkpoint-confusion',name:'Conflicting Checkpoint Instructions',type:'LAPD / RADIO',setup:'Two nearby patrols give conflicting instructions over the radio about a temporary road closure. Dispatch is busy and cannot immediately resolve the contradiction.',opposition:'No hostile officers. The problem is confusion and poor coordination.',check:'CONNECTIONS to clarify the instruction through a known officer, or INSIGHT to decide which instruction is credible. The investigator can wait for confirmation.',success:'Dispatch confirms the correct route and the investigator proceeds.',failure:'The investigator takes the longer safe route or waits for confirmation, costing time.',continuity:'No checkpoint scene is required. Resolve the confusion through comms or travel choice.'}
  ];
  const countdownDice=document.getElementById('countdownDice');
  const countdownLastRoll=document.getElementById('countdownLastRoll');
  const countdownResult=document.getElementById('countdownEventResult');
  let countdownState={stage:0,misses:0,lastRoll:null,event:null,drawnEvents:[]};
  try{
    const saved=JSON.parse(localStorage.getItem(countdownKey)||'null');
    if(saved&&Number.isInteger(saved.stage)){
      countdownState={...countdownState,...saved,stage:Math.max(0,Math.min(7,saved.stage)),misses:Math.max(0,Math.min(8,Number(saved.misses)||0)),drawnEvents:Array.isArray(saved.drawnEvents)?saved.drawnEvents:[]};
      if(countdownState.event&&!countdownState.event.id)countdownState.event=null;
    }
  }catch(_){}
  function countdownDiceLabel(){return countdownStages[countdownState.stage].map(size=>'D'+size).join(' / ');}
  function renderCountdown(){
    if(countdownDice)countdownDice.textContent=countdownDiceLabel();
    const progress=document.getElementById('countdownProgress');
    if(progress){
      const dots=[...progress.children];
      dots.forEach((dot,index)=>dot.classList.toggle('filled',index>=8-countdownState.misses));
      progress.setAttribute('aria-label',countdownState.misses+' of 8 countdown checks without an event');
    }
    if(countdownLastRoll)countdownLastRoll.textContent=countdownState.lastRoll||'AWAITING FIRST COUNTDOWN CHECK';
    if(countdownResult){
      const event=countdownState.event;
      countdownResult.hidden=!event;
      const type=document.getElementById('countdownEventType');
      const name=document.getElementById('countdownEventName');
      const summary=document.getElementById('countdownEventSummary');
      const detailHost=document.getElementById('countdownEventDetails');
      if(event){
        if(type)type.textContent=event.type||'TRAVEL EVENT';
        if(name)name.textContent=event.name||'A STREET-LEVEL EVENT';
        if(summary)summary.textContent=event.setup||'';
        const roll=document.getElementById('countdownEventRoll');
        if(roll)roll.textContent='EVENT '+String(event.roll||'').padStart(2,'0')+' / '+countdownEvents.length;
        if(detailHost){
          detailHost.replaceChildren();
          [['MAP / SCENE',event.map],['OPPOSITION',event.opposition],['CHECK / APPROACH',event.check]].forEach(([label,value])=>{
            if(!value)return;
            const section=document.createElement('section');section.className='countdown-event-detail';
            const heading=document.createElement('span');heading.className='data-label';heading.textContent=label;
            const body=document.createElement('p');body.textContent=value;
            section.append(heading,body);detailHost.append(section);
          });
          const revealGroup=document.createElement('div');revealGroup.className='countdown-event-reveals';
          [['SUCCESS',event.success,false],['FAIL',event.failure,true]].forEach(([label,value,isFailure])=>{
            if(!value)return;
            const button=document.createElement('button');button.type='button';button.className='outline-button countdown-reveal-button';button.textContent='REVEAL '+label;
            const section=document.createElement('section');section.className='countdown-event-detail countdown-event-outcome';section.hidden=true;
            const heading=document.createElement('span');heading.className='data-label';heading.textContent=isFailure?'IF FAILED / WITHDRAWING':'IF SUCCESSFUL';
            const body=document.createElement('p');body.textContent=value;section.append(heading,body);
            if(isFailure&&event.continuity){const keep=document.createElement('div');keep.className='countdown-event-detail countdown-event-continuity';const keepHeading=document.createElement('span');keepHeading.className='data-label';keepHeading.textContent='KEEP THE CASE MOVING';const keepBody=document.createElement('p');keepBody.textContent=event.continuity;keep.append(keepHeading,keepBody);section.append(keep)}
            button.addEventListener('click',()=>{section.hidden=!section.hidden;button.textContent=(section.hidden?'REVEAL ':'HIDE ')+label;});
            revealGroup.append(button,section);
          });
          detailHost.append(revealGroup);
          if(event.chaseType&&window.BRChase){const chaseButton=document.createElement('button');chaseButton.type='button';chaseButton.className='outline-button countdown-start-chase';chaseButton.textContent='CHASE INITIATED · OPEN CHASE SEQUENCE';const chaseHost=document.createElement('div');chaseHost.className='countdown-chase-mount';chaseHost.hidden=true;chaseButton.addEventListener('click',()=>{chaseHost.hidden=!chaseHost.hidden;if(!chaseHost.dataset.ready){window.BRChase.mount(chaseHost,{type:event.chaseType,storageKey:'br-countdown-chase-'+event.id});chaseHost.dataset.ready='true'}});detailHost.append(chaseButton,chaseHost);}
        }
      }else if(detailHost){detailHost.replaceChildren();}
    }
  }
  function saveCountdown(){try{localStorage.setItem(countdownKey,JSON.stringify(countdownState));}catch(_){}renderCountdown();}
  document.getElementById('rollCountdown')?.addEventListener('click',()=>{
    const dice=countdownStages[countdownState.stage];
    const rolls=dice.map(size=>({size,value:Math.floor(Math.random()*size)+1,success:false,successes:0}));
    rolls.forEach(die=>{die.success=die.value>=6;die.successes=die.value>=10&&(die.size===10||die.size===12)?2:(die.success?1:0);});
    const rollText=rolls.map(die=>'D'+die.size+' ['+die.value+']').join(' · ');
    if(rolls.some(die=>die.successes>0)){
      let available=countdownEvents.filter(event=>!countdownState.drawnEvents.includes(event.id));
      if(!available.length){countdownState.drawnEvents=[];available=countdownEvents.slice();}
      const event=available[Math.floor(Math.random()*available.length)];
      const eventRoll=countdownEvents.findIndex(item=>item.id===event.id)+1;
      countdownState.drawnEvents.push(event.id);
      countdownState.lastRoll=rollText+' — EVENT '+String(eventRoll).padStart(2,'0')+'/'+countdownEvents.length+' TRIGGERED';
      countdownState.event={...event,roll:eventRoll};
      countdownState.stage=0;
      countdownState.misses=0;
    }else{
      countdownState.lastRoll=rollText+' — NO EVENT';
      countdownState.event=null;
      countdownState.misses=Math.min(8,countdownState.misses+1);
      if(countdownState.stage<7)countdownState.stage++;
    }
    saveCountdown();
  });
  document.getElementById('resetCountdown')?.addEventListener('click',()=>{
    countdownState={stage:0,misses:0,lastRoll:'Timer reset to D6.',event:null,drawnEvents:[]};saveCountdown();
  });
  renderCountdown();

  // Downtime Events: D12 core prompts with the D8 expanded table as optional inspiration.
  // Combined Downtime Event tables: 12 core prompts + 8 additional prompts = D20.
  const downtimeTables={
    home:[
      'You experience a dream related to the current case.',
      'You experience a dream in which you relive your key memory — with a crucial difference.',
      'You are contacted or visited by someone involved in the current case.',
      'You are contacted or visited by someone involved in an old case.',
      'You receive a cryptic message or delivery.',
      'You catch sight of a device or person surveilling your home.',
      'Media reports reveal an unexpected aspect of the current case.',
      'You are contacted or visited by your key relationship or other connection. They need something.',
      'Outside your home, cops swarm to a nearby incident.',
      'A noise or disturbance interrupts a restless sleep.',
      'Time passes without your awareness, hours slipping by.',
      'You find comfort in solitude. Heal an extra point of stress.',
      'Nothing out of the ordinary occurs. Let the player describe what the character does.',
      'Nothing out of the ordinary occurs. Let the player describe what the character does.',
      'The character relives their key memory in a dream. Parts of the memory are strange or distorted. This Downtime Shift heals no stress — instead the dream is a Stress Factor 2 event. If the character’s INSIGHT roll to resist the stress succeeds, they also gain a clue to the current case from the dream.',
      'The character’s key relationship contacts the character via Vid-Phone. The NPC wants something — it could be help, revenge, love, or just a deep conversation. The NPC might know something relevant to the current case.',
      'The character plays soothing music, watches an old film, or enjoys some time with a DiJi, healing an extra point of stress.',
      'The character’s key relationship rings the buzzer on their door. The NPC claims to be in trouble and needs help — or wants to warn the character that they are in trouble. This might be a setup related to the current case.',
      'Deputy Chief Holden calls up the character via Vid-Phone. He wants a report on the progress of the case — and the performance of the other characters.',
      'An NPC from the current or a previous Case File calls the character via Vid-Phone. They have information to offer but want something in return.'
    ],
    street:[
      'You catch a glimpse of someone or something involved in the current case.',
      'You spot some element of your key memory in the streets.',
      'You are confronted by someone involved in the current case.',
      'You are confronted by someone involved in an old case.',
      'You encounter a stranger who delivers a message or warning.',
      'You catch sight of someone watching or following you.',
      'You encounter an advertisement that evokes an aspect of the current case.',
      'You encounter your key relationship or other connection. They need something.',
      'You come upon a crime scene or the aftermath of an incident.',
      'You are caught in a dangerous encounter or disturbance.',
      'You find yourself in an unfamiliar location, barely remembering the path that led you there.',
      'You find comfort or companionship among the crowds. Heal an extra point of stress.',
      'Nothing out of the ordinary occurs. Let the player describe what the character does.',
      'Nothing out of the ordinary occurs. Let the player describe what the character does.',
      'The character spots a person or object from their key memory in the street. This is a Stress Factor 1 event. If this is an NPC, the person can be hostile and might chase or even attack the character.',
      'The character’s key relationship confronts the character in the street. The NPC wants something from the character — it could be help, revenge, love, or just a deep conversation. The NPC might know something relevant to the current case.',
      'The character is mugged in the street by two thugs. They will take a Chinyen Point or a piece of gear if not stopped. The mugging might be a setup related to the current case or the character’s key relationship.',
      'A Doxie approaches the character, chatting them up. This can lead to a romantic encounter, or just a talk. The Doxie might be a setup by the character’s key relationship or someone involved in the current case.',
      'The character is confronted by an animated advertisement that they find utterly enthralling. The character must make an INSIGHT roll — if failed, they cannot recover stress until they have paid one Chinyen Point to purchase the product.',
      'An NPC from the current or a previous Case File seeks out the character in the street. They have information to offer but want something in return.'
    ]
  };
  let downtimeMode='home';
  const downtimeResult=document.getElementById('downtimeEventResult');
  document.querySelectorAll('[data-downtime-mode]').forEach(button=>button.addEventListener('click',()=>{
    downtimeMode=button.dataset.downtimeMode;
    document.querySelectorAll('[data-downtime-mode]').forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
  }));
  document.getElementById('rollDowntimeEvent')?.addEventListener('click',()=>{
    const d20=Math.floor(Math.random()*20)+1;
    document.getElementById('downtimeEventModeLabel').textContent=downtimeMode.toUpperCase()+' EVENT';
    document.getElementById('downtimeEventRoll').textContent='D20 · '+d20;
    document.getElementById('downtimeEventPrimary').textContent=downtimeTables[downtimeMode][d20-1];
    downtimeResult.hidden=false;
  });

  const heatInfoDialog=document.getElementById('heatInfoDialog');
  document.getElementById('heatInfoToggle')?.addEventListener('click',()=>{
    showDialogWithoutControlFocus(heatInfoDialog);
  });
  document.getElementById('closeHeatInfo')?.addEventListener('click',()=>heatInfoDialog?.close());
  heatInfoDialog?.addEventListener('click',event=>{
    if(event.target===heatInfoDialog)heatInfoDialog.close();
  });
  // Question Check: D10 interpretation from the Core Rulebook reference.
  const questionCheckButton=document.getElementById('rollQuestionCheck');
  questionCheckButton?.addEventListener('click',()=>{
    const roll=Math.floor(Math.random()*10)+1;
    let outcome='NO';
    if(roll===1)outcome='EXTREME NO';
    else if(roll>=6&&roll<=9)outcome='YES';
    else if(roll===10)outcome='EXTREME YES';
    document.getElementById('questionCheckOutcome').textContent=outcome;
    document.getElementById('questionCheckRoll').textContent='D10 · ['+roll+']';
    document.getElementById('questionCheckResult').hidden=false;
  });

  // Player journal: entries open directly on the narrative field; case-file name persists between entries.
  const storyKey='br-player-story-journal',storyCaseNameKey='br-player-story-case-name';
  let storyEntries=[];try{storyEntries=JSON.parse(localStorage.getItem(storyKey)||'[]')}catch(_){storyEntries=[]}
  const storyCaseName=document.getElementById('storyCaseName'),storyDay=document.getElementById('storyDay'),storyShift=document.getElementById('storyShift'),storyBody=document.getElementById('storyBody'),storyList=document.getElementById('storyEntries'),storyDialog=document.getElementById('storyEntryDialog');
  if(storyCaseName)storyCaseName.value=localStorage.getItem(storyCaseNameKey)||'';
  storyCaseName?.addEventListener('change',()=>localStorage.setItem(storyCaseNameKey,storyCaseName.value.trim()));
  function refreshHomeJournal(){
    const latestButton=document.getElementById('homeLatestEntry'),empty=document.getElementById('homeJournalEmpty'),meta=document.getElementById('homeLatestMeta'),title=document.getElementById('homeLatestTitle'),body=document.getElementById('homeLatestBody');
    const latest=storyEntries.length?[...storyEntries].sort((x,y)=>new Date(y.createdAt)-new Date(x.createdAt))[0]:null;if(latestButton)latestButton.hidden=!latest;if(empty)empty.hidden=!!latest;
    if(latest){if(meta)meta.textContent='DAY '+(latest.day||1)+' · SHIFT '+(latest.shift||1)+' · '+new Date(latest.createdAt).toLocaleDateString();if(title)title.textContent=latest.caseName||'Untitled case file';if(body)body.textContent=latest.body||'';}
  }
  function renderStoryEntries(){
    if(!storyList)return;storyList.replaceChildren();const count=document.getElementById('storyCount');if(count)count.textContent=storyEntries.length+(storyEntries.length===1?' ENTRY':' ENTRIES');refreshHomeJournal();
    if(!storyEntries.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='Your case journal is empty. Record your first discovery.';storyList.append(empty);return;}
    [...storyEntries].reverse().forEach(entry=>{const article=document.createElement('article');article.className='story-entry';const header=document.createElement('div');header.className='story-entry-header';const title=document.createElement('strong');title.textContent='DAY '+(entry.day||1)+' · SHIFT '+(entry.shift||1);const meta=document.createElement('div');meta.className='story-entry-meta';meta.textContent=(entry.caseName||'Untitled case file')+' · '+new Date(entry.createdAt).toLocaleString('en-GB');const body=document.createElement('p');body.textContent=entry.body;const remove=document.createElement('button');remove.type='button';remove.className='outline-button delete-entry-button';remove.textContent='DELETE ENTRY';remove.addEventListener('click',()=>{storyEntries=storyEntries.filter(item=>item.id!==entry.id);localStorage.setItem(storyKey,JSON.stringify(storyEntries));renderStoryEntries();});header.append(title,remove);article.append(header,meta,body);storyList.append(article);});
  }
  function refreshStoryDayOptions(){
    if(!storyDay)return;const count=Array.isArray(characterDraft.shiftHistory)?characterDraft.shiftHistory.length:0,suggestedDay=Math.floor(count/4)+1,selected=Math.max(1,Number(storyDay.value)||suggestedDay),maxDay=Math.max(7,suggestedDay+7,selected,...storyEntries.map(entry=>Number(entry.day)||1));
    storyDay.replaceChildren(...Array.from({length:maxDay},(_,i)=>{const option=document.createElement('option');option.value=String(i+1);option.textContent='Day '+(i+1);return option;}));storyDay.value=String(selected);
  }
  function openStoryEntry(){if(!storyDialog)return;const count=Array.isArray(characterDraft.shiftHistory)?characterDraft.shiftHistory.length:0;if(storyDay)storyDay.value=String(Math.floor(count/4)+1);if(storyShift)storyShift.value=String(count%4+1);refreshStoryDayOptions();storyDialog.showModal();storyBody?.focus();}
  document.getElementById('newStoryEntry')?.addEventListener('click',openStoryEntry);
  document.getElementById('closeStoryEntry')?.addEventListener('click',()=>storyDialog?.close());
  storyDialog?.addEventListener('click',event=>{if(event.target===storyDialog)storyDialog.close();});
  document.getElementById('saveStoryEntry')?.addEventListener('click',()=>{const caseName=storyCaseName?.value.trim(),body=storyBody?.value.trim();if(!caseName||!body){(!caseName?storyCaseName:storyBody)?.focus();return;}localStorage.setItem(storyCaseNameKey,caseName);const entryDay=Math.max(1,Number(storyDay?.value)||1),entryShift=Math.min(4,Math.max(1,Number(storyShift?.value)||1));storyEntries.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),caseName,day:entryDay,shift:entryShift,body,createdAt:new Date().toISOString()});recordCampaignEvent('JOURNAL ENTRY',caseName+': '+body.slice(0,160),activeCharacterFileId);localStorage.setItem(storyKey,JSON.stringify(storyEntries));storyBody.value='';renderStoryEntries();storyDialog?.close();});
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
    [...gearView.querySelectorAll('.compact-panel.player-form:not(.currency-panel)')].forEach(panel => makeDisclosure(panel, false));
  }
  // Status tools stay permanently visible for quick access; only their order is managed in the markup.

  setMode(mode);


  // BUILD 0.5.65 — player-facing, searchable Core Rulebook reference.
  const playerReferenceEntries = [
    {category:'Archetypes',topic:'Analyst',page:'039',summary:'Forensics and crime-lab specialist focused on evidence, research and technical analysis.',detail:'Key attribute: Intelligence. Key skills: Observation, Medical Aid and Tech. Available to Humans and Replicants.',tags:'forensics crime lab science'},
    {category:'Archetypes',topic:'Cityspeaker',page:'041',summary:'Undercover street operator with deep knowledge of Los Angeles communities and networks.',detail:'Key attribute: Empathy. Key skills: Mobility, Connections and Insight. Human and Replicant options are available.',tags:'undercover street vice'},
    {category:'Archetypes',topic:'Doxie',page:'042',summary:'Replicant specialist combining physical precision, social manipulation and close-combat capability.',detail:'Key attribute: Agility. Key skills: Close Combat, Mobility and Manipulation. Favored gear: .357 Subcompact. Reserved for Replicant characters.',tags:'replicant physical social'},
    {category:'Archetypes',topic:'Enforcer',page:'045',summary:'Combat-hardened operator experienced in dangerous, hostile situations.',detail:'Key attribute: Strength. Key skills: Close Combat, Stamina and Firearms. Available to Humans and Replicants.',tags:'combat military weapons'},
    {category:'Archetypes',topic:'Fixer',page:'047',summary:'Political operator who works relationships, influence and institutional leverage.',detail:'Key attribute: Empathy. Key skills: Connections, Manipulation and Insight. Available to Humans and Replicants.',tags:'politics influence connections'},
    {category:'Archetypes',topic:'Inspector',page:'049',summary:'Traditional detective who pushes into difficult situations and reads people.',detail:'Key attribute: Agility. Key skills: Firearms, Observation and Connections. Available to Humans and Replicants.',tags:'detective investigation'},
    {category:'Archetypes',topic:'Skimmer',page:'051',summary:'A human Blade Runner with a specialist role in driving and vehicle work.',detail:'Human characters only. The archetype’s full profile and starting options are described on page 051.',tags:'human vehicle driving'},
    {category:'Specialties',topic:'Bodyguard',page:'061',summary:'Protect someone close to you from an attack.',detail:'When someone within Short range is hit, you may dive in and roll Mobility to take the hit instead. This does not count as an action in combat; you can push the roll.',tags:'protect defend mobility'},
    {category:'Specialties',topic:'Cashflow',page:'061',summary:'Maintain an off-the-books source of cash.',detail:'Gain one Chinyen Point at the start of every Case File.',tags:'money chinyen'},
    {category:'Specialties',topic:'Controlled',page:'061',summary:'Keep control when a critical stress effect occurs.',detail:'When rolling for a critical stress effect, you may reroll once. If you do, you must keep the new result.',tags:'stress reroll'},
    {category:'Specialties',topic:'Counselor',page:'061',summary:'Help another character recover from stress through conversation.',detail:'Once per Shift, heal one point of stress from another character by talking to them for a few minutes. You cannot use this on yourself.',tags:'stress healing support'},
    {category:'Specialties',topic:'Fast Reflexes',page:'061',summary:'React quickly when combat begins.',detail:'Draw one additional initiative card at the start of combat, then choose which card to use.',tags:'initiative combat'},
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
    {category:'Vehicles',topic:'Detective Special Spinner',page:'197–200',summary:'Unmarked LAPD cruiser assigned to Blade Runners.',detail:'Detective Special Model 294-02. Two passengers; Maneuverability B; Hull 4; Armor C. Average speed 120 km/h, top speed 250 km/h. Features include vertical lift-off, land/air capability, Esper 360° camera array, encrypted LAPD communications and tactical defensive systems. CORE RULEBOOK PP. 196–200.',tags:'spinner detective special LAPD vehicle'},
    {category:'Vehicles',topic:'LAPD Spinner – DMV 137',page:'200',summary:'Standard marked LAPD Spinner cruiser.',detail:'Two passengers; Maneuverability C; Hull 5; Armor C. Standard features include vertical lift-off, retractable wheels, flood lamps, Esper 360° camera array, encrypted LAPD communications and Mainframe datalink. CORE RULEBOOK P. 200.',tags:'spinner standard LAPD vehicle'},
    {category:'Vehicles',topic:'Spinner Carrier',page:'201',summary:'Large aerial transport for substantial teams.',detail:'Capacity: 20 passengers; Maneuverability D; Hull 8; Armor C; Availability Luxury; Cost 10. CORE RULEBOOK P. 201.',tags:'spinner carrier transport'},
    {category:'Vehicles',topic:'Spinner Squad Transport',page:'201',summary:'Aerial transport for a small operational team.',detail:'Capacity: 6 passengers; Maneuverability B; Hull 6; Armor C; Availability Rare; Cost 6. CORE RULEBOOK P. 201.',tags:'spinner squad transport'},
    {category:'Vehicles',topic:'Civilian Ground Car',page:'201',summary:'Conventional civilian road vehicle.',detail:'Capacity: 4 passengers; Maneuverability C; Hull 4; Armor D; Availability Premium; Cost 3. CORE RULEBOOK P. 201.',tags:'civilian car ground vehicle'},
    {category:'Vehicles',topic:'Civilian Ground Truck',page:'201',summary:'Conventional civilian utility truck.',detail:'Capacity: 3 passengers; Maneuverability D; Hull 8; Armor D; Availability Rare; Cost 4. CORE RULEBOOK P. 201.',tags:'civilian truck ground vehicle'},
    {category:'Vehicles',topic:'LAPD Spinner Cycle – Detective Special 08-3',page:'202',summary:'Fast, discreet one-person aerial surveillance cycle.',detail:'One passenger; Maneuverability A; Hull 2; no Armor; Availability Rare; Cost 5. Average speed 100 km/h, top speed 295 km/h. Designed for stealth surveillance and reconnaissance, with an Omnivision camera/sensor array, encrypted LAPD communications and infrared helmet HUD. Offensive weaponry is not included. CORE RULEBOOK P. 202.',tags:'spinner cycle motorcycle surveillance'},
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
    {category:'Recovery',topic:'Stress & critical stress',page:'074–077',summary:'Stress accumulates and can trigger a critical stress effect.',detail:'When Resolve reaches zero, roll on the relevant critical stress table. Controlled allows one reroll, and the new result must be kept.',tags:'stress resolve critical'},
    {category:'Attributes & Skills',topic:'Advantage & disadvantage',page:'056',summary:'External circumstances can add or remove a die from a skill roll.',detail:'Advantage adds a third Base Die of the same type as the lower die. Disadvantage removes the lower Base Die. Opposing modifiers cancel one another; after balancing, a roll can have at most one advantage or one disadvantage.',tags:'dice modifier help hindrance'},
    {category:'Attributes & Skills',topic:'Helping others',page:'057',summary:'Another character can contribute their skill die to an action.',detail:'Help must be declared before the roll, make sense in the fiction, and the helper must be present and able to assist. The helper contributes their skill Base Die rather than adding the normal advantage die. The Game Runner has final say.',tags:'group assist teamwork'},
    {category:'Attributes & Skills',topic:'Opposed rolls',page:'057',summary:'Some actions require beating an opponent rather than simply rolling a success.',detail:'Use an opposed roll when another character actively resists the action. Compare the successes rolled; the acting character must achieve more successes to win. The relevant skill and consequences depend on the situation.',tags:'contest resist'},
    {category:'Character',topic:'Baseline Test',page:'177',summary:'A Replicant assessment used to evaluate emotional stability and compliance.',detail:'The Baseline Test is performed by Replicants using Insight. It takes one Shift and is not Downtime. The rulebook describes the test and its consequences on page 177.',tags:'replicant insight assessment'},
    {category:'Character',topic:'Humanity Points',page:'037, 220',summary:'A reward and progression resource tied to choices and personal conduct.',detail:'Humanity Points are awarded for specified roleplaying and casework choices and can be used in character advancement as described in the rulebook. See pages 037 and 220.',tags:'advancement reward'},
    {category:'Character',topic:'Key Memory',page:'030, 056',summary:'A defining memory can support a skill roll and shape the character’s story.',detail:'Once per game session, explain how the memory helps and activate it after the initial roll but before pushing. It grants advantage. If the roll still fails after pushing, suffer one point of stress. Interacting with the memory also earns a Humanity Point at session end.',tags:'memory advantage stress humanity'},
    {category:'Character',topic:'Key Relationship',page:'032',summary:'An important NPC relationship provides a personal anchor and story connection.',detail:'The relationship is a central part of the character’s personal life and can be used by the Game Runner to create events and dilemmas. See page 032 for creating the relationship.',tags:'npc relationship personal'},
    {category:'Character',topic:'Promotion Points',page:'036, 220',summary:'LAPD advancement currency used for progression and official resources.',detail:'Promotion Points are gained or lost through case performance and can be spent on character advancement and official LAPD resources as described in the rulebook.',tags:'advancement lapd progression'},
    {category:'Combat & Chases',topic:'Actions & turns',page:'065–067',summary:'Combat is organised into rounds and turns with defined action options.',detail:'Combat begins with initiative. On your turn, you normally perform one action and one manoeuvre; some activities are free actions. The action and movement rules define what can be done during a turn.',tags:'round initiative action manoeuvre'},
    {category:'Combat & Chases',topic:'Critical injuries',page:'071–073',summary:'Severe damage can cause lasting injuries with specific effects.',detail:'Critical injuries are determined when the relevant combat conditions are met. Some are immediately lethal unless treated; others impose ongoing effects. Use the injury tables and treatment rules in the Core Rulebook.',tags:'damage injury healing'},
    {category:'Combat & Chases',topic:'Initiative & surprise',page:'065',summary:'Initiative cards determine who acts first when combat starts.',detail:'Draw initiative cards at the start of combat and use their order to determine turns. Surprise can affect how combat begins; see the initiative and surprise rules on page 065.',tags:'combat turn order ambush'},
    {category:'Combat & Chases',topic:'Ranged combat & aiming',page:'069–070',summary:'Ranged attacks use weapon range, line of sight and combat actions.',detail:'Check range categories and line of sight when making a Firearms attack. Careful Aim and Called Shots have specific action and roll effects. Full Auto Fire is handled by its own rule.',tags:'firearms line of sight range full auto'},
    {category:'Combat & Chases',topic:'Vehicle combat & damage',page:'078–081',summary:'Vehicles have attributes, take damage and can be involved in dangerous collisions.',detail:'Vehicles use Maneuverability, Hull and Armor. Vehicle damage, ramming, fire and repairs are covered in the vehicle rules; use the vehicle’s listed statistics.',tags:'spinner hull armor ramming'},
    {category:'Investigation',topic:'Case Files & clues',page:'213–217',summary:'Case Files organise the investigation into locations, NPCs, clues and developments.',detail:'Characters investigate locations and gather clues from people, physical evidence and handouts. Avoid dead ends: no single clue should block progress, and multiple paths should lead to important locations.',tags:'case clue evidence location'},
    {category:'Investigation',topic:'Esper photos',page:'216',summary:'Enhanced images can reveal details that are not obvious in the initial photograph.',detail:'Esper photo handouts include an initial image and at least one enhanced detail image. Characters typically make a Tech roll to access the enhanced image.',tags:'esper tech image evidence'},
    {category:'Investigation',topic:'KIA & remote access',page:'218',summary:'KIA units keep investigators connected and provide remote access to LAPD information.',detail:'Characters can communicate and share evidence through their KIAs. They can remotely access the LAPD Mainframe, but more powerful tools in the LAPD Tower provide an advantage to Tech rolls. The Esper Wall cannot be accessed remotely.',tags:'kia mainframe communications'},
    {category:'Investigation',topic:'Reporting evidence',page:'218',summary:'Evidence found during an investigation is expected to be uploaded to the LAPD Mainframe.',detail:'Blade Runners report evidence through their KIAs. Choosing to omit information or lie in a report can have Humanity Point implications; the rulebook encourages the Game Runner to ask whether evidence was uploaded.',tags:'lapd report humanity evidence'},
    {category:'Time & Casework',topic:'Shifts & tracking time',page:'022, 215',summary:'Time is tracked in Shifts and is a key pressure during casework.',detail:'A Shift is the core unit used to track investigation activities and travel. The Case File and Time Tracker establish how events advance and how much time remains.',tags:'time shift countdown'},
    {category:'Time & Casework',topic:'Three investigation Shifts',page:'071, 218',summary:'Characters need Downtime after three Shifts of investigation.',detail:'After three investigation Shifts, each character needs one Shift of Downtime or starts suffering stress. The Married to the Job specialty changes this threshold to four Shifts.',tags:'downtime stress shifts'},
    {category:'Vehicles',topic:'Vehicle attributes',page:'078',summary:'Vehicle performance is defined by Maneuverability, Hull and Armor.',detail:'Maneuverability is used with Driving; Hull represents structural integrity and Armor provides protection. Vehicle statistics are used in vehicle actions and chases.',tags:'driving hull armor'},
    {category:'Vehicles',topic:'Vehicle chases',page:'081–087',summary:'Chases use manoeuvres and obstacles to resolve pursuit and escape.',detail:'Chase rules cover pursuit, fleeing, cutting off, blocking, ramming and other manoeuvres, with obstacles tailored to aerial and ground vehicles.',tags:'spinner pursuit chase obstacles'}
  ,
    {category:'Attributes & Skills',topic:'Critical success rewards · Optional table',source:'OPTIONAL TABLE · RULES BASIS: CORE RULEBOOK P. 054',summary:'An optional D8 reward prompt for critical successes on non-combat skill rolls. The Game Runner may adapt or decline a result if it does not fit the action.',detail:"1 · OBSERVANT: Notice an unexpected detail or opening. If you act on it before leaving this scene, gain an advantage on the next relevant skill roll.\n2 · CONFIDENT: The success steadies you. Recover 1 point of lost Resolve.\n3 · UNNOTICED: You complete the action with quiet or subtlety. Gain an advantage on your next Stealth roll in this scene.\n4 · INTIMIDATING: Your success makes an NPC hesitate. Choose one affected NPC; they suffer a disadvantage on their next relevant skill roll this scene.\n5 · IMPRESSIVE: You make a lasting impression on an NPC who witnessed the action. Once this scene, gain an advantage on Manipulation against that NPC.\n6 · HELPFUL: Your action creates an opening for an ally or NPC. Choose one; they gain an advantage on their next relevant skill roll this scene.\n7 · QUICK: You act faster than expected. If someone or something would immediately react to the delay, you complete the action before that reaction.\n8 · LUCKY: A fortunate break removes one minor obstacle or complication from this scene, as agreed with the Game Runner.",tags:'critical success bonus d8 optional house rule'},
    {category:'Combat & Chases',topic:'NPC tactics · Optional table',source:'OPTIONAL TABLE · HOUSE RULE',summary:'Roll one D8 for each enemy when a combat encounter begins. Show the result beside their identifying name; use the behaviour below to guide their decisions.',detail:"1 · RECKLESS: Closes distance, ignores caution and prioritises damage.\n2–4 · STRATEGIC: Chooses valuable targets, moves decisively, surrounds and flanks.\n5–7 · CAREFUL: Uses cover, coordinates with allies and attacks when the opportunity is favourable.\n8 · COWARDLY: Stays hidden, looks for a chance to flee and lashes out when cornered.",tags:'npc enemy tactics reckless strategic careful cowardly'}
  ,
    {category:'Investigation',topic:'Scene check · Optional Solo procedure',source:'OPTIONAL SOLO PROCEDURE · ADAPTED FROM PLAYER-PROVIDED GUIDANCE',summary:'Roll one D8 when entering a location to establish the overall scene difficulty. This is a scene-level prompt, not a substitute for judging individual actions.',detail:"1 · COMPLICATED: Overcoming the situation may require extra time, a different approach, more resources, additional risk or Disadvantage.\n2–5 · CHALLENGING: Requires one or more skill rolls to proceed.\n6–7 · ROUTINE: Probably does not require a skill roll.\n8 · FAVOURABLE: Probably does not require a roll; if one is needed, it is made with Advantage." ,tags:'solo scene check complicated challenging routine favourable advantage d8'},
    {category:'Time & Casework',topic:'Solo campaign time & Downtime',source:'CORE RULEBOOK PP. 215–218 · SOLO IMPLEMENTATION',summary:'The Solo Mode clock follows the Core Rulebook Shift structure. Each visited case location consumes one Shift; Countdown events advance with time regardless of the location being investigated.',detail:"There are four Shifts per in-game day: Morning, Day, Evening and Night. A character can normally visit one Case File location per Shift (p. 215). A Detective Special Spinner reaches city locations within minutes; failed ground travel adds one Shift on top of the location visit (p. 216). After three Shifts of investigation, take one Shift of Downtime or begin suffering stress (pp. 71, 218). Countdown events occur on their scheduled Shifts even when the investigators are elsewhere (p. 215)." ,tags:'solo time tracker shifts downtime countdown travel'},
  ];
  const referenceDialog=document.getElementById('playerReferenceDialog');
  const referenceResults=document.getElementById('playerReferenceResults');
  const referenceCategoryPicker=document.getElementById('playerReferenceCategoryPicker');
  let playerReferenceCategory='Archetypes';
  function renderPlayerReference(){
    if(!referenceResults)return;
    const entries=playerReferenceEntries.filter(entry=>entry.category===playerReferenceCategory).sort((a,b)=>a.topic.localeCompare(b.topic,undefined,{sensitivity:'base'}));
    referenceResults.replaceChildren();
    if(!entries.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No reference entries in this category.';referenceResults.append(empty);return;}
    entries.forEach(entry=>{
      const article=document.createElement('article');article.className='player-reference-entry';
      const meta=document.createElement('span');meta.className='data-label';meta.textContent=entry.source||entry.category.toUpperCase()+' · CORE RULEBOOK P. '+entry.page;
      const title=document.createElement('h3');title.textContent=entry.topic;
      const summary=document.createElement('p');summary.className='reference-entry-summary';summary.textContent=entry.summary;
      const detail=document.createElement('p');detail.className='reference-entry-detail';detail.textContent=entry.detail;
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
    showDialogWithoutControlFocus(referenceDialog);
  }
  document.getElementById('openPlayerReference')?.addEventListener('click',()=>openPlayerReference('Archetypes'));
  document.getElementById('closePlayerReference')?.addEventListener('click',()=>referenceDialog?.close());
  referenceCategoryPicker?.addEventListener('change',()=>{playerReferenceCategory=referenceCategoryPicker.value;renderPlayerReference();});
  document.querySelectorAll('[data-reference-open]').forEach(button=>button.addEventListener('click',()=>openPlayerReference(button.dataset.referenceOpen)));

  // Switch character files in place; do not reload the application.
  function loadCharacterFileInPlace(fileId){
    if(fileId===activeCharacterFileId)return;
    persistCharacterDraft();
    const selected=characterFiles.find(file=>file.id===fileId);
    if(!selected)return;

    activeCharacterFileId=selected.id;
    activeCharacterFile=selected;
    characterDraft=selected.data&&typeof selected.data==='object'?selected.data:{};
    // The profile portrait is character-specific; refresh it immediately on file switch.
    renderCharacterPortrait();
    characterDraft.permanentResolveLoss=Number(characterDraft.permanentResolveLoss||0);
    if(!characterDraft.weaponAmmo||typeof characterDraft.weaponAmmo!=='object')characterDraft.weaponAmmo={};
    if(!characterDraft.weaponAmmo['PK-D 5223 Blaster'])characterDraft.weaponAmmo['PK-D 5223 Blaster']='.44 Caseless';
    if(!Array.isArray(characterDraft.specialties))characterDraft.specialties=[];
    if(!Array.isArray(characterDraft.additionalGear))characterDraft.additionalGear=[];
    if(!Array.isArray(characterDraft.weaponsList))characterDraft.weaponsList=[];
    if(!Array.isArray(characterDraft.equippedWeapons))characterDraft.equippedWeapons=[];
    if(!Array.isArray(characterDraft.standardGear))characterDraft.standardGear=[];
    if(!Array.isArray(characterDraft[injuryKey]))characterDraft[injuryKey]=[];

    localStorage.setItem('br-player-active-file',selected.id);
    localStorage.setItem(characterKey,JSON.stringify(characterDraft));

    // Restore every character field, adding saved legacy/custom select values where needed.
    document.querySelectorAll('[data-character]').forEach(field=>{
      const key=field.dataset.character;
      const value=characterDraft[key]===undefined||characterDraft[key]===null?'':String(characterDraft[key]);
      if(field.tagName==='SELECT'&&value&&![...field.options].some(option=>option.value===value)){
        const option=document.createElement('option');option.value=value;option.textContent=value;field.append(option);
      }
      field.value=value;
    });

    refreshCharacterFileControls();
    refreshArchetypes();
    refreshReplicantIdentity(false);
    refreshBirthDateType();
    refreshExperienceOptions();
    applyStartingBaselines();
    refreshLifecycleUI();
    refreshCharacterCalculations();

    // Rebuild character-dependent history, condition, inventory and picker displays.
    stressRoll=characterDraft.stressRoll||null;
    renderPersonalHistory();
    renderStressEffect();
    renderInjuries();
    renderSelectionList('specialtyList','specialties','No specialties selected.');
    renderSelectionList('gearList','additionalGear','No additional gear recorded.');
    renderSelectionList('weaponList','weaponsList','No additional weapons recorded.');
    renderSpecialtyRecovery();refreshBaselineControl();
    refreshArmorDetails();
    refreshArmorEquipControl();
    refreshStandardGearDetails();
    refreshSignatureItemCustomField();
    refreshInventorySummary();refreshKeyMemoryControl();refreshSignatureItemUseControl();
    refreshCurrencyValues();
    refreshConditionUI();
    refreshPlayerDashboard();
    refreshSpecialtyAddControl();
    refreshGearAddControl();
    refreshWeaponAddControl();
    refreshRollPreview();
    refreshSpecialtyOptions();

    if(rollResult)rollResult.hidden=true;
    activeRoll=null;
    reportHeat=Number(characterDraft.reportHeat||1);
    if(!Number.isInteger(reportHeat)||reportHeat<1||reportHeat>6)reportHeat=1;
    renderReportHeat();
    renderShiftTimeline();
  }
  document.getElementById('selectCharacterFile')?.addEventListener('change',event=>{
    loadCharacterFileInPlace(event.target.value);
  });


  // BUILD 0.5.277 — roll starting Chinyen for new character files.
  const cityStage=document.getElementById('cityMapStage'), cityImage=document.getElementById('cityMapImage');
  if(cityStage&&cityImage){
    const target=document.getElementById('cityMapTarget'),flash=document.getElementById('cityMapFlash'),readout=document.getElementById('cityMapReadout'),zoomInButton=document.getElementById('cityMapZoomIn'),zoomOutButton=document.getElementById('cityMapZoomOut');
    const MIN_ZOOM=2.6,MAX_ZOOM=10;
    let scale=MIN_ZOOM,x=0,y=0,busy=false,down=null,moved=false;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    function limits(){
      const r=cityStage.getBoundingClientRect(),iw=cityImage.naturalWidth||r.width,ih=cityImage.naturalHeight||r.height;
      const fit=Math.min(r.width/iw,r.height/ih),w=iw*fit*scale,h=ih*fit*scale;
      return {x:Math.max(0,(w-r.width)/2),y:Math.max(0,(h-r.height)/2)};
    }
    const constrain=()=>{const l=limits();x=clamp(x,-l.x,l.x);y=clamp(y,-l.y,l.y);};
    const paint=()=>{constrain();cityImage.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale('+scale+')';readout.textContent='ZOOM '+scale.toFixed(1)+'×';if(zoomInButton)zoomInButton.hidden=scale>=MAX_ZOOM-.001;if(zoomOutButton)zoomOutButton.hidden=scale<=MIN_ZOOM+.001;};
    function transition(ns,nx,ny,tx,ty){
      if(busy)return;busy=true;
      const os=scale,ox=x,oy=y;
      target.style.left=clamp(tx,0,cityStage.clientWidth)+'px';
      target.style.top=clamp(ty,0,cityStage.clientHeight)+'px';
      const showTarget=ns>os+.001;
      // The targeting boxes only appear while zooming in; the scan flash plays in both directions.
      if(showTarget){
        target.style.width='78%';target.style.height='68%';
        target.style.transform='translate(-50%,-50%) scale(1)';
        target.classList.add('active');
      }else{
        target.classList.remove('active');
      }
      flash.classList.remove('flicker');void flash.offsetWidth;flash.classList.add('flicker');
      // Use identical, visibly stepped timing on touch and desktop instead of a continuous easing curve.
      const zoomRatio=Math.max(ns,os)/Math.max(.001,Math.min(ns,os));
      const stages=clamp(Math.ceil(Math.log(zoomRatio)/Math.log(1.35)),2,5);
      const stageDuration=250;
      let stage=0;
      const step=()=>{
        stage++;
        const t=stage/stages;
        scale=os+(ns-os)*t;x=ox+(nx-ox)*t;y=oy+(ny-oy)*t;
        if(showTarget)target.style.transform='translate(-50%,-50%) scale('+(1-.72*t)+','+(1-.72*t)+')';
        paint();
        if(stage<stages){setTimeout(step,stageDuration);return;}
        scale=ns;x=nx;y=ny;paint();
        target.classList.remove('active');
        target.style.transform='translate(-50%,-50%)';
        busy=false;
      };
      setTimeout(step,stageDuration);
    }
    function zoomAt(cx,cy,factor){
      const r=cityStage.getBoundingClientRect(),px=cx-r.left-r.width/2,py=cy-r.top-r.height/2,n=clamp(scale*factor,MIN_ZOOM,MAX_ZOOM),ratio=n/scale;
      const l=limits(),nx=clamp(px-(px-x)*ratio,-Math.max(0,(cityImage.naturalWidth*Math.min(r.width/cityImage.naturalWidth,r.height/cityImage.naturalHeight)*n-r.width)/2),Math.max(0,(cityImage.naturalWidth*Math.min(r.width/cityImage.naturalWidth,r.height/cityImage.naturalHeight)*n-r.width)/2));
      const ny=py-(py-y)*ratio,ty=cy-r.top,tx=cx-r.left;
      transition(n,nx,ny,tx,ty);
    }
    cityStage.addEventListener('click',e=>{if(busy||moved||e.target.closest('button')||scale>=MAX_ZOOM-.001)return;zoomAt(e.clientX,e.clientY,2.15);});
    const activePointers=new Map();let pinchStart=0,pinchScale=1;
    cityStage.addEventListener('pointerdown',e=>{
      if(busy||e.target.closest('button'))return;cityStage.setPointerCapture(e.pointerId);activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activePointers.size===1){moved=false;down={id:e.pointerId,x:e.clientX,y:e.clientY,mx:x,my:y};}
      else if(activePointers.size===2){const pts=[...activePointers.values()];pinchStart=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);pinchScale=scale;down=null;}
    });
    cityStage.addEventListener('pointermove',e=>{
      if(!activePointers.has(e.pointerId)||busy)return;activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activePointers.size===2){const pts=[...activePointers.values()],dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);if(pinchStart>0&&Math.abs(dist-pinchStart)>3){moved=true;scale=clamp(pinchScale*dist/pinchStart,MIN_ZOOM,MAX_ZOOM);paint();}}
      else if(down&&down.id===e.pointerId){const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)+Math.abs(dy)>7)moved=true;if(moved){x=down.mx+dx;y=down.my+dy;paint();}}
    });
    const endPointer=e=>{activePointers.delete(e.pointerId);if(activePointers.size<2)pinchStart=0;if(!activePointers.size)down=null;};
    cityStage.addEventListener('pointerup',endPointer);cityStage.addEventListener('pointercancel',endPointer);
    cityStage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.2:.84);},{passive:false});
    const center=()=>{const r=cityStage.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
    zoomInButton?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const [a,b]=center();zoomAt(a,b,1.5);});
    document.getElementById('cityMapZoomOut')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const [a,b]=center();zoomAt(a,b,.67);});
    document.getElementById('cityMapReset')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(busy){return;}const r=cityStage.getBoundingClientRect();transition(MIN_ZOOM,0,0,r.width-82,r.height-82);});
    cityImage.addEventListener('load',paint);
    if(cityImage.complete)paint();
    window.addEventListener('resize',paint);
  }
  renderRunnerLocations();

})();