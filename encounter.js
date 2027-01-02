/* BUILD 0.5.629 — reusable, case-scoped encounter tracker for Solo Case Files. */
(() => {
  'use strict';

  const DEFAULT_STORAGE_KEY = 'br-runner-encounter-state';

  function initialise(view, options = {}) {
  const mount = options.mount || view?.querySelector?.('#runnerEncounterMount') || view;
  if (!mount) return null;
  const STORAGE_KEY = options.storageKey || DEFAULT_STORAGE_KEY;
  const ARMOR_RATINGS = {
    'Police Heavy Duty Street Gear': 'B',
    'Police Undershirt Armor': 'C',
    'Police Multi-Tool Bracer': 'D'
  };

  // Typical NPC profiles are transcribed from the Core Rulebook, pp. 221–222.
  // The generator only composes those example profiles; it does not invent NPC skill values.
  const NPC_PROFILES = [
    {name:'Uniformed LAPD Officer', attributes:'STR B · AGL C · INT C · EMP C', skills:'Close Combat C · Firearms C · Driving C', health:5, gear:'Truncheon · Police Heavy Duty Street Gear', armor:'B'},
    {name:'Blade Runner', attributes:'STR B · AGL B · INT B · EMP C', skills:'Close Combat C · Firearms B · Stealth C · Observation B · Insight B · Driving C', health:5, gear:'PK-D 5223 Blaster'},
    {name:'Street Urchin', attributes:'STR D · AGL B · INT C · EMP C', skills:'Mobility C · Stealth C', health:4, gear:'Knife'},
    {name:'Street Thug', attributes:'STR B · AGL C · INT D · EMP D', skills:'Close Combat C · Firearms C', health:5, gear:'Knife or Brass Knuckles'},
    {name:'Street Hustler', attributes:'STR C · AGL C · INT B · EMP B', skills:'Mobility C · Manipulation B', health:4, gear:'Folding Knife'},
    {name:'Metrokab Driver', attributes:'STR C · AGL C · INT C · EMP B', skills:'Observation C · Insight C', health:4, gear:'Metrokab'},
    {name:'Newsrag Reporter', attributes:'STR C · AGL C · INT B · EMP B', skills:'Observation C · Manipulation C · Insight B', health:4, gear:'Camera'},
    {name:'Doxie', attributes:'STR C · AGL A · INT C · EMP B', skills:'Stealth C · Manipulation B', health:7, gear:'None', replicant:true},
    {name:'Replicant Sympathizer', attributes:'STR C · AGL B · INT C · EMP B', skills:'Mobility C · Stealth C', health:5, gear:'Folding Knife'},
    {name:'Human Supremacist', attributes:'STR B · AGL C · INT D · EMP D', skills:'Close Combat C', health:5, gear:'Club'},
    {name:'Business Executive', attributes:'STR C · AGL C · INT B · EMP B', skills:'Observation C · Manipulation C · Insight C', health:4, gear:'.357 Subcompact'},
    {name:'Corporate Killer', attributes:'STR B · AGL B · INT C · EMP D', skills:'Close Combat C · Firearms B · Stealth C · Driving C', health:5, gear:'Ender Assault Rifle or PK-D M1887 20 Gauge'},
    {name:'Lab Technician', attributes:'STR C · AGL C · INT B · EMP C', skills:'Observation C · Tech B', health:4, gear:'None'},
    {name:'Medical Doctor', attributes:'STR C · AGL C · INT B · EMP C', skills:'Observation C · Medical Aid B', health:4, gear:'Surgeon’s Field Kit'}
  ];

  const ENCOUNTER_PROFILES = {
    low: ['Street Urchin', 'Street Thug'],
    standard: ['Uniformed LAPD Officer', 'Street Thug', 'Doxie'],
    high: ['Corporate Killer', 'Blade Runner', 'Uniformed LAPD Officer', 'Street Thug']
  };

    mount.innerHTML = [
    '<div class="encounter-frame encounter-page-frame">',
      '<div class="encounter-header"><div><span class="data-label">GAME RUNNER · COMBAT SUPPORT</span><h2 id="encounterTitle">ENCOUNTER TRACKER</h2></div></div>',
      '<p class="encounter-intro">Build the scene, add the Blade Runners and opposition, then record the initiative cards drawn at the table.</p>',
      '<label class="encounter-name-label">ENCOUNTER / SCENE<input id="encounterName" type="text" maxlength="90" placeholder="e.g. LAPD Tower · Records Floor"></label>',
      '<div class="encounter-status-strip">',
        '<div><span class="data-label">ROUND</span><strong id="encounterRound">SETUP</strong></div>',
        '<div><span class="data-label">ACTIVE COMBATANT</span><strong id="encounterActive">AWAITING SETUP</strong></div>',
        '<span class="encounter-state" id="encounterState">SETUP</span>',
      '</div>',
      '<section class="encounter-build-section">',
        '<div class="encounter-section-heading"><span class="data-label">01 / BUILD YOUR ENCOUNTER</span><span class="encounter-count" id="encounterCount">0 COMBATANTS</span></div>',
        '<div class="encounter-build-grid">',
          '<section class="encounter-panel">',
            '<span class="data-label">PLAYER CHARACTERS</span>',
            '<p>Bring saved Blade Runner profiles into this encounter as snapshots. Changes here will not overwrite their character files.</p>',
            '<label class="encounter-field">SELECT CHARACTER<select id="encounterCharacterPicker" aria-label="Select a saved player character"><option value="">Select saved character…</option></select></label>',
            '<button type="button" class="outline-button encounter-panel-action" id="importEncounterCharacter">IMPORT CHARACTER</button>',
          '</section>',
          '<section class="encounter-panel">',
            '<span class="data-label">GENERATE NPC</span>',
            '<p>Use a typical NPC profile from the Core Rulebook. Edit their initiative, Health and other encounter details afterwards.</p>',
            '<label class="encounter-field">NPC PROFILE<select id="encounterNpcProfile"></select></label>',
            '<button type="button" class="outline-button encounter-panel-action" id="generateNpc">GENERATE NPC</button>',
          '</section>',
          '<section class="encounter-panel encounter-generator-panel">',
            '<span class="data-label">GENERATE ENCOUNTER</span>',
            '<p>Build a ready-made opposition group using typical NPC profiles.</p>',
            '<label class="encounter-field">THREAT PROFILE<select id="encounterThreatProfile"><option value="low">LOW · 2 NPCs</option><option value="standard" selected>STANDARD · 3 NPCs</option><option value="high">HIGH · 4 NPCs</option></select></label>',
            '<p class="encounter-generator-caveat">Optional composition guidance only. This is not an official difficulty rating; actual danger depends on weapons, terrain, objectives and player choices.</p>',
            '<button type="button" class="outline-button encounter-panel-action" id="generateEncounter">GENERATE ENCOUNTER</button>',
          '</section>',
          '<section class="encounter-panel encounter-manual-panel">',
            '<span class="data-label">MANUAL ENTRY</span>',
            '<p>Add a custom NPC, ally, creature or other combatant when a published profile is not suitable.</p>',
            '<button type="button" class="outline-button encounter-panel-action" id="toggleEncounterAdd" aria-expanded="false">ADD COMBATANT MANUALLY</button>',
            '<form id="encounterAddForm" class="encounter-add-form" hidden>',
              '<label class="encounter-field">NAME<input id="newCombatantName" type="text" maxlength="90" required placeholder="Combatant name"></label>',
              '<div class="encounter-form-grid">',
                '<label class="encounter-field">ROLE<select id="newCombatantRole"><option value="NPC">NPC</option><option value="ALLY">ALLY</option><option value="OTHER">OTHER</option></select></label>',
                '<label class="encounter-field">HEALTH<input id="newCombatantHealth" type="number" min="0" max="99" value="3" inputmode="numeric"></label>',
                '<label class="encounter-field">MAX HEALTH<input id="newCombatantHealthMax" type="number" min="0" max="99" value="3" inputmode="numeric"></label>',
                '<label class="encounter-field">RESOLVE<input id="newCombatantResolve" type="number" min="0" max="99" value="0" inputmode="numeric"></label>',
                '<label class="encounter-field">MAX RESOLVE<input id="newCombatantResolveMax" type="number" min="0" max="99" value="0" inputmode="numeric"></label>',
                '<label class="encounter-field">ARMOUR RATING<select id="newCombatantArmor"><option value="">None</option><option>A</option><option>B</option><option>C</option><option>D</option></select></label>',
              '</div>',
              '<label class="encounter-field">CRITICAL INJURIES / NOTES<textarea id="newCombatantInjuries" rows="2" placeholder="Optional conditions or notes"></textarea></label>',
              '<div class="encounter-form-actions"><button type="button" class="outline-button" id="cancelEncounterAdd">CANCEL</button><button type="submit" class="outline-button">ADD COMBATANT</button></div>',
            '</form>',
          '</section>',
        '</div>',
      '</section>',
      '<section class="encounter-roster-section">',
        '<div class="encounter-section-heading"><span class="data-label">02 / COMBAT ROSTER</span><span class="encounter-roster-hint">LOWEST INITIATIVE ACTS FIRST</span></div>',
        '<div class="encounter-initiative-guidance" id="encounterInitiativeGuidance"><strong>SET INITIATIVE BEFORE STARTING</strong><span>Draw initiative cards using the Core Rulebook procedure, then enter each card number (1–10) below. A fully surprising opening attack gives the attacker card #1.</span></div>',
        '<div id="encounterCombatants" class="encounter-combatants" aria-live="polite"></div>',
      '</section>',
      '<section class="encounter-play-section">',
        '<div class="encounter-play-readout" id="encounterPlayReadout" aria-live="polite">Add combatants to prepare the encounter.</div>',
        '<button type="button" class="outline-button encounter-primary-action" id="startEncounter" disabled>START COMBAT</button>',
        '<button type="button" class="outline-button encounter-primary-action" id="nextEncounterTurn" hidden>NEXT TURN</button>',
        '<button type="button" class="outline-button encounter-secondary-action" id="endEncounter" hidden>END COMBAT</button>',
      '</section>',
      '<div class="encounter-footer-actions"><button type="button" class="text-button" id="resetEncounter">CLEAR ENCOUNTER / START NEW</button><span class="source-note">TRACKER ONLY · RECORD FINAL HEALTH, RESOLVE AND INJURIES ON THE CHARACTER FILE AFTER COMBAT.</span></div>',
    '</div>'
  ].join('');

  if (options.caseMode) {
    mount.classList.add('case-encounter-embedded');
    const kicker = mount.querySelector('.encounter-header .data-label');
    const title = mount.querySelector('#encounterTitle');
    const intro = mount.querySelector('.encounter-intro');
    if (kicker) kicker.textContent = 'LAPD CASE FILE · ACTIVE INCIDENT';
    if (title) title.textContent = 'TACTICAL ENCOUNTER';
    if (intro) intro.hidden = true;
  }

  const $ = selector => mount.querySelector(selector);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Math.floor(Number(value) || 0)));
  const safeText = value => String(value === undefined || value === null ? '' : value);
  const uid = () => 'enc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const sortedInitiative = value => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 10 ? Number(value) : 99;

  function emptyState() {
    return {name:'', round:1, status:'setup', activeTurnId:'', combatants:[]};
  }

  function loadState() {
    try {
      const saved = BRStorage.getJSON(STORAGE_KEY, null);
      if (!saved || typeof saved !== 'object' || !Array.isArray(saved.combatants)) return emptyState();
      return {
        name:safeText(saved.name),
        round:Math.max(1, clamp(saved.round || 1, 1, 999)),
        status:['setup','active','ended'].includes(saved.status) ? saved.status : 'setup',
        activeTurnId:safeText(saved.activeTurnId),
        combatants:saved.combatants.filter(item => item && typeof item === 'object' && typeof item.id === 'string').map(item => ({
          id:item.id,
          name:safeText(item.name || 'Unnamed combatant'),
          role:safeText(item.role || 'NPC'),
          initiative:clamp(item.initiative || 10, 1, 10),
          initiativeAssigned:item.initiativeAssigned === undefined ? Number(item.initiative) >= 1 : !!item.initiativeAssigned,
          health:clamp(item.health, 0, 99),
          healthMax:clamp(item.healthMax, 0, 99),
          resolve:clamp(item.resolve, 0, 99),
          resolveMax:clamp(item.resolveMax, 0, 99),
          armor:['A','B','C','D'].includes(item.armor) ? item.armor : '',
          armorName:safeText(item.armorName),
          injuries:safeText(item.injuries),
          attributes:safeText(item.attributes),
          skills:safeText(item.skills),
          gear:safeText(item.gear),
          npcProfile:safeText(item.npcProfile),
          sourceFileId:safeText(item.sourceFileId)
        }))
      };
    } catch (_) {
      return emptyState();
    }
  }

  let state = loadState();
  if (!state.name && options.encounterName) state.name = String(options.encounterName);

  function save() {
    BRStorage.setJSON(STORAGE_KEY, state);
  }

  function initiativeGroupKey(item) {
    if (item.role !== 'NPC' || !item.initiativeAssigned) return 'individual:' + item.id;
    if (item.npcProfile) return 'npc:' + item.npcProfile;
    if (item.attributes && item.skills) return 'npc:' + item.attributes + '|' + item.skills + '|' + item.healthMax;
    return 'individual:' + item.id;
  }

  function orderedCombatants() {
    return [...state.combatants].sort((a,b) =>
      sortedInitiative(a.initiative) - sortedInitiative(b.initiative) ||
      initiativeGroupKey(a).localeCompare(initiativeGroupKey(b)) ||
      state.combatants.indexOf(a) - state.combatants.indexOf(b)
    );
  }

  function shareInitiativeGroup(a,b) {
    if (!a || !b || a.id === b.id) return !!a && !!b && a.id === b.id;
    if (a.role !== 'NPC' || b.role !== 'NPC' || !a.initiativeAssigned || !b.initiativeAssigned || a.initiative !== b.initiative) return false;
    if (a.npcProfile && b.npcProfile) return a.npcProfile === b.npcProfile;
    return !!a.attributes && !!a.skills && a.attributes === b.attributes && a.skills === b.skills && a.healthMax === b.healthMax;
  }

  function activeInitiativeGroup() {
    const ordered = orderedCombatants();
    const active = ordered.find(item => item.id === state.activeTurnId);
    return active ? ordered.filter(item => shareInitiativeGroup(active,item)) : [];
  }

  function uniqueName(base) {
    const prefix = base + ' ';
    const existing = state.combatants
      .filter(item => item.name === base || item.name.startsWith(prefix))
      .length;
    return base + ' ' + String(existing + 1).padStart(2, '0');
  }

  function createCombatant(data) {
    return Object.assign({
      id:uid(),
      name:'Unnamed combatant',
      role:'NPC',
      initiative:10,
      initiativeAssigned:false,
      health:3,
      healthMax:3,
      resolve:0,
      resolveMax:0,
      armor:'',
      armorName:'',
      injuries:'',
      attributes:'',
      skills:'',
      gear:'',
      npcProfile:'',
      sourceFileId:''
    }, data || {});
  }

  function addCombatants(combatants) {
    if (!Array.isArray(combatants) || !combatants.length) return;
    if (state.status === 'active') {
      if (!window.confirm('Add these combatants to an encounter already in progress? Assign initiative cards before they can take a turn.')) return;
    }
    state.combatants.push(...combatants);
    save();
    renderCharacterPicker();
    render();
  }

  function populateNpcPicker() {
    const picker = $('#encounterNpcProfile');
    picker.replaceChildren();
    const random = document.createElement('option');
    random.value = 'random';
    random.textContent = 'Random combat-ready NPC';
    picker.append(random);
    NPC_PROFILES.forEach(profile => {
      const option = document.createElement('option');
      option.value = profile.name;
      option.textContent = profile.name;
      picker.append(option);
    });
  }

  function renderCharacterPicker() {
    const picker = $('#encounterCharacterPicker');
    const files = BRStorage.getJSON('br-player-character-files', []);
    const activeId = BRStorage.getItem('br-player-active-file') || '';
    picker.replaceChildren();
    const first = document.createElement('option');
    first.value = '';
    first.textContent = Array.isArray(files) && files.length ? 'Select saved character…' : 'No saved character files';
    picker.append(first);
    (Array.isArray(files) ? files : []).forEach(file => {
      if (!file || !file.id) return;
      const option = document.createElement('option');
      option.value = file.id;
      option.textContent = (file.name || file.data?.name || 'Untitled file') + (file.id === activeId ? ' · ACTIVE' : '');
      option.disabled = state.combatants.some(item => item.sourceFileId === file.id);
      picker.append(option);
    });
    $('#importEncounterCharacter').disabled = !(Array.isArray(files) && files.some(file => file && file.id && file.id === picker.value));
  }

  function importCharacter() {
    const id = $('#encounterCharacterPicker').value;
    if (!id) return;
    const files = BRStorage.getJSON('br-player-character-files', []);
    const file = Array.isArray(files) ? files.find(item => item && item.id === id) : null;
    if (!file || state.combatants.some(item => item.sourceFileId === file.id)) return;
    const data = file.data && typeof file.data === 'object' ? file.data : {};
    const injuries = Array.isArray(data.injuryRecords)
      ? data.injuryRecords.filter(item => item && !['healed','dead'].includes(item.status || 'active')).map(item => item.name + (item.lethal ? ' · LETHAL' : '')).join('\n')
      : '';
    const armorName = data.armorEquipped ? safeText(data.armor || '') : '';
    addCombatants([createCombatant({
      name:safeText(data.name || file.name || 'Unnamed Blade Runner'),
      role:'PLAYER',
      health:clamp(data.healthCurrent,0,99),
      healthMax:clamp(data.healthMax,0,99),
      resolve:clamp(data.resolveCurrent,0,99),
      resolveMax:clamp(data.resolveMax,0,99),
      armor:armorName ? (ARMOR_RATINGS[armorName] || '') : '',
      armorName,
      injuries,
      attributes:['STR '+(data.strength||'—'),'AGL '+(data.agility||'—'),'INT '+(data.intelligence||'—'),'EMP '+(data.empathy||'—')].join(' · '),
      sourceFileId:file.id
    })]);
    $('#encounterCharacterPicker').value = '';
    renderCharacterPicker();
    render();
  }

  function buildNpc(profile) {
    const armorName = profile.armor ? 'Police Heavy Duty Street Gear' : '';
    const gear = profile.name === 'Street Thug'
      ? (Math.random() < .5 ? 'Knife' : 'Brass Knuckles')
      : profile.name === 'Corporate Killer'
        ? (Math.random() < .5 ? 'Ender Assault Rifle' : 'PK-D M1887 20 Gauge')
        : profile.gear;
    return createCombatant({
      name:uniqueName(profile.name),
      role:'NPC',
      health:profile.health,
      healthMax:profile.health,
      armor:profile.armor || '',
      armorName,
      attributes:profile.attributes,
      skills:profile.skills,
      gear,
      npcProfile:profile.name + (profile.replicant ? ' · Replicant NPC adjustments applied' : '')
    });
  }

  function generateNpc() {
    const selected = $('#encounterNpcProfile').value;
    const combatReady = ['Uniformed LAPD Officer','Blade Runner','Street Urchin','Street Thug','Doxie','Human Supremacist','Corporate Killer'];
    let profile = NPC_PROFILES.find(item => item.name === selected);
    if (selected === 'random' || !profile) {
      const options = NPC_PROFILES.filter(item => combatReady.includes(item.name));
      profile = options[Math.floor(Math.random() * options.length)];
    }
    addCombatants([buildNpc(profile)]);
  }

  function generateEncounter() {
    const level = $('#encounterThreatProfile').value;
    const names = ENCOUNTER_PROFILES[level] || ENCOUNTER_PROFILES.standard;
    addCombatants(names.map(name => buildNpc(NPC_PROFILES.find(item => item.name === name))));
  }

  function createLabel(text, className) {
    const label = document.createElement('label');
    label.className = className || 'encounter-field';
    const span = document.createElement('span');
    span.textContent = text;
    label.append(span);
    return label;
  }

  function addInput(labelText, value, combatant, field, type) {
    const label = createLabel(labelText, 'encounter-field');
    const input = document.createElement('input');
    input.type = type || 'number';
    input.value = value === undefined || value === null ? '' : safeText(value);
    input.dataset.combatantId = combatant.id;
    input.dataset.field = field;
    if (input.type === 'number') {
      input.min = field === 'initiative' ? '1' : '0';
      input.max = field === 'initiative' ? '10' : '99';
      input.step = '1';
      input.inputMode = 'numeric';
      if (field === 'initiative') input.placeholder = '1–10';
    }
    label.append(input);
    return label;
  }

  function addArmorSelect(combatant) {
    const label = createLabel('ARMOUR RATING', 'encounter-field');
    const select = document.createElement('select');
    select.dataset.combatantId = combatant.id;
    select.dataset.field = 'armor';
    [['','None'],['A','A'],['B','B'],['C','C'],['D','D']].forEach(([value,text]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.append(option);
    });
    select.value = combatant.armor || '';
    label.append(select);
    return label;
  }

  function makeCombatantCard(combatant) {
    const card = document.createElement('article');
    card.className = 'encounter-combatant';
    if (state.status === 'active' && activeInitiativeGroup().some(item => item.id === combatant.id)) card.classList.add('is-active-turn');

    const header = document.createElement('div');
    header.className = 'encounter-combatant-header';
    const identity = document.createElement('div');
    identity.className = 'encounter-combatant-identity';
    const initiative = document.createElement('span');
    initiative.className = 'encounter-initiative';
    initiative.textContent = combatant.initiativeAssigned ? String(combatant.initiative).padStart(2,'0') : '—';
    initiative.setAttribute('aria-label', combatant.initiativeAssigned ? 'Initiative card '+combatant.initiative : 'Initiative not assigned');
    const copy = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = combatant.name;
    const role = document.createElement('small');
    role.textContent = combatant.role + (combatant.sourceFileId ? ' · CHARACTER SNAPSHOT' : '') + (combatant.npcProfile ? ' · RULEBOOK NPC' : '');
    copy.append(name,role);
    identity.append(initiative,copy);
    header.append(identity);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'text-button encounter-remove';
    remove.textContent = 'REMOVE';
    remove.setAttribute('aria-label','Remove '+combatant.name);
    remove.addEventListener('click',() => removeCombatant(combatant.id));
    header.append(remove);

    const fields = document.createElement('div');
    fields.className = 'encounter-status-fields';
    fields.append(
      addInput('INITIATIVE CARD',combatant.initiativeAssigned ? combatant.initiative : '',combatant,'initiative'),
      addInput('HEALTH',combatant.health,combatant,'health'),
      addInput('MAX HEALTH',combatant.healthMax,combatant,'maxhealth'),
      addInput('RESOLVE',combatant.resolve,combatant,'resolve'),
      addInput('MAX RESOLVE',combatant.resolveMax,combatant,'maxresolve'),
      addArmorSelect(combatant)
    );

    const injuries = createLabel('CRITICAL INJURIES / CONDITIONS','encounter-field encounter-injuries');
    const textarea = document.createElement('textarea');
    textarea.rows = 2;
    textarea.value = combatant.injuries || '';
    textarea.dataset.combatantId = combatant.id;
    textarea.dataset.field = 'injuries';
    textarea.placeholder = 'No critical injuries recorded';
    injuries.append(textarea);

    card.append(header,fields,injuries);

    if (combatant.attributes || combatant.skills || combatant.gear) {
      const details = document.createElement('details');
      details.className = 'encounter-profile-details';
      const summary = document.createElement('summary');
      summary.textContent = 'NPC PROFILE / ATTRIBUTES / SKILLS / GEAR';
      details.append(summary);
      const profile = document.createElement('div');
      profile.className = 'encounter-profile-copy';
      [['ATTRIBUTES',combatant.attributes],['SKILLS',combatant.skills],['GEAR',combatant.gear]].forEach(([labelText,value]) => {
        if (!value) return;
        const row = document.createElement('p');
        const strong = document.createElement('strong');
        strong.textContent = labelText + ' · ';
        row.append(strong,document.createTextNode(value));
        profile.append(row);
      });
      details.append(profile);
      card.append(details);
    }

    return card;
  }

  function updateStatusAndActions() {
    const ordered = orderedCombatants();
    const active = ordered.find(item => item.id === state.activeTurnId);
    const missingInitiative = state.combatants.filter(item => !item.initiativeAssigned).length;
    $('#encounterRound').textContent = state.status === 'setup' ? 'SETUP' : String(state.round).padStart(2,'0');
    const activeGroup = activeInitiativeGroup();
    $('#encounterActive').textContent = state.status === 'active' && active
      ? active.name + (activeGroup.length > 1 ? ' +' + (activeGroup.length - 1) + ' NPC' + (activeGroup.length > 2 ? 'S' : '') : '')
      : state.status === 'ended' ? 'COMBAT ENDED' : 'AWAITING SETUP';
    $('#encounterState').textContent = state.status.toUpperCase();
    $('#encounterState').dataset.state = state.status;
    $('#startEncounter').hidden = state.status === 'active';
    $('#startEncounter').textContent = state.status === 'ended' ? 'RESUME COMBAT' : 'START COMBAT';
    $('#startEncounter').disabled = !state.combatants.length || (state.status !== 'active' && missingInitiative > 0);
    $('#nextEncounterTurn').hidden = state.status !== 'active';
    $('#endEncounter').hidden = state.status !== 'active';
    $('#encounterCount').textContent = state.combatants.length + (state.combatants.length === 1 ? ' COMBATANT' : ' COMBATANTS');
    const guidance = $('#encounterInitiativeGuidance');
    guidance.hidden = state.status === 'active' && missingInitiative === 0;
    if (missingInitiative > 0) {
      guidance.querySelector('strong').textContent = state.status === 'active' ? 'ASSIGN INITIATIVE TO REINFORCEMENTS' : 'SET INITIATIVE BEFORE STARTING';
      guidance.querySelector('span').textContent = 'Draw initiative cards at the table, then enter a card number from 1–10 for each unassigned combatant. The tracker will not advance while a new combatant has no card.';
    } else {
      guidance.querySelector('strong').textContent = 'SET INITIATIVE BEFORE STARTING';
      guidance.querySelector('span').textContent = 'Draw initiative cards using the Core Rulebook procedure, then enter each card number (1–10) below. A fully surprising opening attack gives the attacker card #1.';
    }
    if (state.status === 'setup') {
      $('#encounterPlayReadout').textContent = !state.combatants.length
        ? 'Add at least one player character and one or more opposing combatants.'
        : missingInitiative
          ? 'Initiative cards still needed for '+missingInitiative+' combatant'+(missingInitiative === 1 ? '' : 's')+'.'
          : 'Roster ready. Start combat when the table is ready.';
    } else if (state.status === 'active') {
      $('#encounterPlayReadout').textContent = missingInitiative
        ? 'Assign initiative to the new combatant'+(missingInitiative === 1 ? '' : 's')+' before advancing the turn.'
        : active
          ? 'It is '+active.name+'’s turn. Resolve one action and one move, then advance the tracker.'
          : 'Advance to the first combatant.';
    } else {
      $('#encounterPlayReadout').textContent = missingInitiative
        ? 'Assign initiative to every new combatant before resuming.'
        : 'The encounter is paused. Resume to continue from the current Round.';
    }
  }

  function render() {
    $('#encounterName').value = state.name;
    updateStatusAndActions();
    const host = $('#encounterCombatants');
    host.replaceChildren();
    const ordered = orderedCombatants();
    if (!ordered.length) {
      const empty = document.createElement('p');
      empty.className = 'encounter-empty';
      empty.textContent = 'No combatants yet. Import a saved Blade Runner, generate an NPC or add a custom combatant to begin.';
      host.append(empty);
    } else {
      ordered.forEach(item => host.append(makeCombatantCard(item)));
    }
  }

  function startEncounter() {
    if (!state.combatants.length) return;
    if (state.combatants.some(item => !item.initiativeAssigned)) {
      $('#encounterPlayReadout').textContent = 'Assign an initiative card (1–10) to every combatant before starting or resuming.';
      const firstMissing = mount.querySelector('[data-field="initiative"]');
      firstMissing?.focus();
      return;
    }
    if (state.status === 'ended') {
      state.status = 'active';
      state.activeTurnId = state.activeTurnId || orderedCombatants()[0].id;
    } else {
      state.round = 1;
      state.status = 'active';
      state.activeTurnId = orderedCombatants()[0].id;
    }
    save();
    render();
  }

  function nextTurn() {
    const ordered = orderedCombatants();
    if (state.status !== 'active' || !ordered.length) return;
    if (state.combatants.some(item => !item.initiativeAssigned)) {
      $('#encounterPlayReadout').textContent = 'Assign initiative to every new combatant before advancing the turn.';
      mount.querySelector('[data-field="initiative"]')?.focus();
      return;
    }
    const current = ordered.find(item => item.id === state.activeTurnId) || ordered[0];
    const groupIndexes = ordered.map((item,index) => shareInitiativeGroup(current,item) ? index : -1).filter(index => index >= 0);
    const lastGroupIndex = groupIndexes.length ? Math.max(...groupIndexes) : ordered.findIndex(item => item.id === current.id);
    const next = ordered.slice(lastGroupIndex + 1).find(item => !shareInitiativeGroup(current,item));
    if (next) {
      state.activeTurnId = next.id;
    } else {
      state.round += 1;
      state.activeTurnId = ordered[0].id;
    }
    save();
    render();
  }

  function removeCombatant(id) {
    const wasActive = state.activeTurnId === id;
    const before = orderedCombatants();
    const index = before.findIndex(item => item.id === id);
    state.combatants = state.combatants.filter(item => item.id !== id);
    if (!state.combatants.length) {
      state.status = 'setup';
      state.round = 1;
      state.activeTurnId = '';
    } else if (wasActive && state.status === 'active') {
      const ordered = orderedCombatants();
      state.activeTurnId = ordered[Math.min(index,ordered.length - 1)].id;
    }
    save();
    renderCharacterPicker();
    render();
  }

  function addManualCombatant(event) {
    event.preventDefault();
    const name = $('#newCombatantName').value.trim();
    if (!name) return;
    const maxHealth = clamp($('#newCombatantHealthMax').value,0,99);
    const maxResolve = clamp($('#newCombatantResolveMax').value,0,99);
    addCombatants([createCombatant({
      name,
      role:$('#newCombatantRole').value,
      health:Math.min(maxHealth,clamp($('#newCombatantHealth').value,0,99)),
      healthMax:maxHealth,
      resolve:Math.min(maxResolve,clamp($('#newCombatantResolve').value,0,99)),
      resolveMax:maxResolve,
      armor:$('#newCombatantArmor').value,
      injuries:$('#newCombatantInjuries').value.trim()
    })]);
    $('#encounterAddForm').reset();
    $('#newCombatantHealth').value = '3';
    $('#newCombatantHealthMax').value = '3';
    $('#newCombatantResolve').value = '0';
    $('#newCombatantResolveMax').value = '0';
    $('#encounterAddForm').hidden = true;
    $('#toggleEncounterAdd').setAttribute('aria-expanded','false');
    $('#toggleEncounterAdd').textContent = 'ADD COMBATANT MANUALLY';
  }

  function updateCombatantField(target) {
    const combatant = state.combatants.find(item => item.id === target.dataset.combatantId);
    if (!combatant) return;
    const field = target.dataset.field;
    if (field === 'injuries') combatant.injuries = target.value;
    else if (field === 'armor') {
      combatant.armor = target.value;
      combatant.armorName = '';
    } else if (field === 'initiative') {
      const raw = target.value.trim();
      combatant.initiativeAssigned = raw !== '' && Number(raw) >= 1 && Number(raw) <= 10 && Number.isInteger(Number(raw));
      combatant.initiative = combatant.initiativeAssigned ? Number(raw) : 10;
    } else {
      const key = ({health:'health',maxhealth:'healthMax',resolve:'resolve',maxresolve:'resolveMax'})[field];
      if (!key) return;
      combatant[key] = clamp(target.value,0,99);
      if (field === 'health' || field === 'maxhealth') {
        combatant.health = Math.min(combatant.health,combatant.healthMax);
      }
      if (field === 'resolve' || field === 'maxresolve') {
        combatant.resolve = Math.min(combatant.resolve,combatant.resolveMax);
      }
    }
    save();
    const scrollTop = $('.encounter-frame').scrollTop;
    renderCharacterPicker();
    render();
    $('.encounter-frame').scrollTop = scrollTop;
  }

  if (options.listenViewEvents) {
    window.addEventListener('br:view-shown',event=>{
      if(event.detail?.view==='runner-encounter'){
        renderCharacterPicker();
        populateNpcPicker();
        render();
      }
    });
  }

  $('#encounterName').addEventListener('change',event => {
    state.name = event.target.value.trim();
    save();
  });
  $('#encounterCharacterPicker').addEventListener('change',() => {
    const files = BRStorage.getJSON('br-player-character-files',[]);
    $('#importEncounterCharacter').disabled = !(Array.isArray(files) && files.some(file => file && file.id === $('#encounterCharacterPicker').value));
  });
  $('#importEncounterCharacter').addEventListener('click',importCharacter);
  $('#generateNpc').addEventListener('click',generateNpc);
  $('#generateEncounter').addEventListener('click',generateEncounter);
  $('#startEncounter').addEventListener('click',startEncounter);
  $('#nextEncounterTurn').addEventListener('click',nextTurn);
  $('#endEncounter').addEventListener('click',() => {
    state.status = 'ended';
    save();
    render();
    if (typeof options.onEnd === 'function') options.onEnd({status:state.status,name:state.name,round:state.round,combatants:state.combatants.length});
  });
  $('#resetEncounter').addEventListener('click',() => {
    if (state.combatants.length && !window.confirm('Clear this encounter and all its combatant records?')) return;
    state = emptyState();
    save();
    renderCharacterPicker();
    render();
  });
  $('#toggleEncounterAdd').addEventListener('click',() => {
    const form = $('#encounterAddForm');
    form.hidden = !form.hidden;
    $('#toggleEncounterAdd').setAttribute('aria-expanded',String(!form.hidden));
    $('#toggleEncounterAdd').textContent = form.hidden ? 'ADD COMBATANT MANUALLY' : 'CLOSE MANUAL ENTRY';
    if (!form.hidden) $('#newCombatantName').focus();
  });
  $('#cancelEncounterAdd').addEventListener('click',() => {
    $('#encounterAddForm').reset();
    $('#encounterAddForm').hidden = true;
    $('#toggleEncounterAdd').setAttribute('aria-expanded','false');
    $('#toggleEncounterAdd').textContent = 'ADD COMBATANT MANUALLY';
  });
  $('#encounterAddForm').addEventListener('submit',addManualCombatant);
  $('#encounterCombatants').addEventListener('change',event => {
    if (event.target?.dataset?.combatantId) updateCombatantField(event.target);
  });
  populateNpcPicker();
  renderCharacterPicker();
  render();
  return {getState:()=>JSON.parse(JSON.stringify(state)),refresh:()=>{renderCharacterPicker();populateNpcPicker();render();}};
  }

  const defaultView = document.getElementById('view-runner-encounter');
  const defaultMount = document.getElementById('runnerEncounterMount');
  if (defaultView && defaultMount) initialise(defaultView,{mount:defaultMount,listenViewEvents:true});
  window.BREncounter = {
    mount:(host,options={})=>initialise(host,{...options,mount:host})
  };
})();
