/* BUILD 0.5.478 — lightweight Game Runner combat encounter tracker. */
(() => {
  'use strict';

  const STORAGE_KEY = 'br-runner-encounter-state';
  const ARMOR_RATINGS = {
    'Police Heavy Duty Street Gear': 'B',
    'Police Undershirt Armor': 'C',
    'Police Multi-Tool Bracer': 'D'
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'runner-encounter-dialog';
  dialog.setAttribute('aria-labelledby', 'encounterTitle');
  dialog.innerHTML = `
    <div class="encounter-frame">
      <header class="encounter-header">
        <div><span class="data-label">LAPD RDU · TACTICAL CONSOLE</span><h2 id="encounterTitle">ENCOUNTER TRACKER</h2></div>
        <button type="button" class="outline-button reference-close" data-encounter-close aria-label="Close encounter tracker">×</button>
      </header>
      <label class="encounter-name-label">ENCOUNTER / SCENE<input id="encounterName" type="text" maxlength="90" placeholder="Name this encounter"></label>
      <div class="encounter-status-strip">
        <div><span class="data-label">CURRENT ROUND</span><strong id="encounterRound">—</strong></div>
        <div><span class="data-label">ACTIVE COMBATANT</span><strong id="encounterActive">NOT STARTED</strong></div>
        <span class="encounter-state" id="encounterState">SETUP</span>
      </div>
      <p class="encounter-rules-note">Enter the initiative card number dealt at the table. Lower numbers act first. Initiative is drawn at the start of combat and normally stays fixed for the encounter. CORE RULEBOOK · PP. 065–067.</p>
      <div class="encounter-controls">
        <button type="button" class="outline-button" id="startEncounter">START ENCOUNTER</button>
        <button type="button" class="outline-button" id="nextEncounterTurn" disabled>NEXT TURN</button>
        <button type="button" class="outline-button" id="endEncounter" disabled>END ENCOUNTER</button>
      </div>
      <section class="encounter-import-panel">
        <div><span class="data-label">PLAYER CHARACTERS</span><p>Import a saved character as an encounter snapshot. Combat changes here do not alter the character file.</p></div>
        <div class="encounter-import-row"><select id="encounterCharacterPicker" aria-label="Select a saved player character"><option value="">Select saved character…</option></select><button type="button" class="outline-button" id="importEncounterCharacter">IMPORT</button></div>
      </section>
      <section class="encounter-add-panel">
        <button type="button" class="encounter-add-toggle" id="toggleEncounterAdd" aria-expanded="false">+ ADD NPC / OTHER COMBATANT</button>
        <form id="encounterAddForm" class="encounter-add-form" hidden>
          <label>NAME<input id="newCombatantName" type="text" maxlength="90" required placeholder="NPC or group name"></label>
          <div class="encounter-form-grid">
            <label>ROLE<select id="newCombatantRole"><option>NPC</option><option>ALLY</option><option>OTHER</option></select></label>
            <label>INITIATIVE CARD<select id="newCombatantInitiative"></select></label>
            <label>HEALTH<input id="newCombatantHealth" type="number" min="0" max="99" value="3"></label>
            <label>MAX HEALTH<input id="newCombatantHealthMax" type="number" min="0" max="99" value="3"></label>
            <label>RESOLVE<input id="newCombatantResolve" type="number" min="0" max="99" value="0"></label>
            <label>MAX RESOLVE<input id="newCombatantResolveMax" type="number" min="0" max="99" value="0"></label>
            <label>ARMOUR RATING<select id="newCombatantArmor"><option value="">None</option><option>A</option><option>B</option><option>C</option><option>D</option></select></label>
          </div>
          <label>CRITICAL INJURIES<textarea id="newCombatantInjuries" rows="2" placeholder="Any active critical injuries or notes"></textarea></label>
          <div class="encounter-form-actions"><button type="button" class="outline-button" id="cancelEncounterAdd">CANCEL</button><button type="submit" class="outline-button">ADD COMBATANT</button></div>
        </form>
      </section>
      <div class="encounter-list-heading"><span class="data-label">INITIATIVE ORDER</span><span id="encounterCount" class="encounter-count">0 COMBATANTS</span></div>
      <div id="encounterCombatants" class="encounter-combatants" aria-live="polite"></div>
      <div class="encounter-footer-actions"><button type="button" class="text-button" id="resetEncounter">CLEAR / NEW ENCOUNTER</button><span class="source-note">TRACKER ONLY · DAMAGE AND CONDITION CHANGES MUST BE RECORDED ON THE CHARACTER FILE AFTER COMBAT.</span></div>
    </div>`;
  document.body.append(dialog);

  const $ = selector => dialog.querySelector(selector);
  const number = value => Number.isFinite(Number(value)) ? Math.max(0, Math.min(99, Math.floor(Number(value)))) : 0;
  const safeText = value => String(value ?? '');
  const uid = () => 'enc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

  function loadState() {
    try {
      const saved = BRStorage.getJSON(STORAGE_KEY, null);
      if (!saved || typeof saved !== 'object' || !Array.isArray(saved.combatants)) return emptyState();
      const combatants = saved.combatants.filter(item => item && typeof item === 'object' && typeof item.id === 'string').map(item => ({
        id: item.id,
        name: safeText(item.name || 'Unnamed combatant'),
        role: safeText(item.role || 'NPC'),
        initiative: Math.max(1, Math.min(10, number(item.initiative) || 1)),
        health: number(item.health),
        healthMax: number(item.healthMax),
        resolve: number(item.resolve),
        resolveMax: number(item.resolveMax),
        armor: ['A', 'B', 'C', 'D'].includes(item.armor) ? item.armor : '',
        armorName: safeText(item.armorName || ''),
        injuries: safeText(item.injuries || ''),
        sourceFileId: safeText(item.sourceFileId || '')
      }));
      return {
        name: safeText(saved.name || ''),
        round: Math.max(1, number(saved.round) || 1),
        status: ['setup', 'active', 'ended'].includes(saved.status) ? saved.status : 'setup',
        activeTurnId: safeText(saved.activeTurnId || ''),
        combatants
      };
    } catch (_) { return emptyState(); }
  }

  function emptyState() {
    return { name: '', round: 1, status: 'setup', activeTurnId: '', combatants: [] };
  }

  let state = loadState();
  function save() {
    BRStorage.setJSON(STORAGE_KEY, state);
  }

  function orderedCombatants() {
    return [...state.combatants].sort((a, b) => a.initiative - b.initiative || state.combatants.indexOf(a) - state.combatants.indexOf(b));
  }

  function createLabel(text, className = '') {
    const label = document.createElement('label');
    label.className = className;
    const span = document.createElement('span');
    span.textContent = text;
    label.append(span);
    return label;
  }

  function addInput(labelText, value, id, type = 'number') {
    const label = createLabel(labelText, 'encounter-field');
    const input = document.createElement('input');
    input.type = type;
    input.value = safeText(value);
    input.dataset.combatantId = id;
    input.dataset.field = labelText.toLowerCase().replace(/[^a-z]+/g, '');
    if (type === 'number') {
      input.min = '0';
      input.max = '99';
      input.inputMode = 'numeric';
    }
    label.append(input);
    return label;
  }

  function addArmorSelect(combatant) {
    const label = createLabel('ARMOUR', 'encounter-field');
    const select = document.createElement('select');
    select.dataset.combatantId = combatant.id;
    select.dataset.field = 'armor';
    [['', 'None'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D']].forEach(([value, text]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.append(option);
    });
    select.value = combatant.armor || '';
    label.append(select);
    return label;
  }

  function renderCharacterPicker() {
    const picker = $('#encounterCharacterPicker');
    if (!picker) return;
    const files = BRStorage.getJSON('br-player-character-files', []);
    const activeId = BRStorage.getItem('br-player-active-file') || '';
    picker.replaceChildren();
    const first = document.createElement('option');
    first.value = '';
    first.textContent = 'Select saved character…';
    picker.append(first);
    (Array.isArray(files) ? files : []).forEach(file => {
      if (!file || !file.id) return;
      const option = document.createElement('option');
      option.value = file.id;
      option.textContent = (file.name || file.data?.name || 'Untitled file') + (file.id === activeId ? ' · ACTIVE' : '');
      option.disabled = state.combatants.some(item => item.sourceFileId === file.id);
      picker.append(option);
    });
  }

  function importCharacter() {
    const id = $('#encounterCharacterPicker')?.value;
    if (!id) return;
    const files = BRStorage.getJSON('br-player-character-files', []);
    const file = Array.isArray(files) ? files.find(item => item?.id === id) : null;
    if (!file) return;
    if (state.combatants.some(item => item.sourceFileId === file.id)) {
      $('#encounterMessage').textContent = 'That character is already in this encounter.';
      return;
    }
    const data = file.data && typeof file.data === 'object' ? file.data : {};
    const injuries = Array.isArray(data.injuryRecords)
      ? data.injuryRecords.filter(item => item && !['healed', 'dead'].includes(item.status || 'active')).map(item => item.name + (item.lethal ? ' · LETHAL' : '')).join('\n')
      : '';
    const armorName = data.armorEquipped ? safeText(data.armor || '') : '';
    state.combatants.push({
      id: uid(),
      name: safeText(data.name || file.name || 'Unnamed Blade Runner'),
      role: 'PLAYER',
      initiative: 10,
      health: number(data.healthCurrent),
      healthMax: number(data.healthMax),
      resolve: number(data.resolveCurrent),
      resolveMax: number(data.resolveMax),
      armor: armorName ? (ARMOR_RATINGS[armorName] || '') : '',
      armorName,
      injuries,
      sourceFileId: file.id
    });
    if (state.status === 'active' && !state.activeTurnId) state.activeTurnId = orderedCombatants()[0]?.id || '';
    save();
    renderCharacterPicker();
    render();
  }

  function makeCombatantCard(combatant, index) {
    const card = document.createElement('article');
    card.className = 'encounter-combatant';
    if (state.status === 'active' && state.activeTurnId === combatant.id) card.classList.add('is-active-turn');

    const header = document.createElement('div');
    header.className = 'encounter-combatant-header';
    const identity = document.createElement('div');
    identity.className = 'encounter-combatant-identity';
    const initiative = document.createElement('span');
    initiative.className = 'encounter-initiative';
    initiative.textContent = String(combatant.initiative).padStart(2, '0');
    const copy = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = combatant.name;
    const role = document.createElement('small');
    role.textContent = combatant.role + (combatant.sourceFileId ? ' · CHARACTER SNAPSHOT' : '');
    copy.append(name, role);
    identity.append(initiative, copy);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'text-button encounter-remove';
    remove.textContent = 'REMOVE';
    remove.setAttribute('aria-label', 'Remove ' + combatant.name);
    remove.addEventListener('click', () => removeCombatant(combatant.id));
    header.append(identity, remove);

    const fields = document.createElement('div');
    fields.className = 'encounter-status-fields';
    fields.append(
      addInput('INITIATIVE', combatant.initiative, combatant.id),
      addInput('HEALTH', combatant.health, combatant.id),
      addInput('MAX HEALTH', combatant.healthMax, combatant.id),
      addInput('RESOLVE', combatant.resolve, combatant.id),
      addInput('MAX RESOLVE', combatant.resolveMax, combatant.id),
      addArmorSelect(combatant)
    );
    const armorNote = document.createElement('small');
    armorNote.className = 'encounter-armor-note';
    armorNote.textContent = combatant.armorName ? 'EQUIPPED · ' + combatant.armorName : 'ARMOUR RATING · ' + (combatant.armor || 'NONE');
    fields.append(armorNote);

    const injuries = createLabel('CRITICAL INJURIES / CONDITIONS', 'encounter-field encounter-injuries');
    const textarea = document.createElement('textarea');
    textarea.rows = 2;
    textarea.value = combatant.injuries;
    textarea.dataset.combatantId = combatant.id;
    textarea.dataset.field = 'injuries';
    textarea.placeholder = 'No critical injuries recorded';
    injuries.append(textarea);

    card.append(header, fields, injuries);
    return card;
  }

  function updateTurnReadout() {
    const ordered = orderedCombatants();
    const active = ordered.find(item => item.id === state.activeTurnId);
    $('#encounterRound').textContent = state.status === 'setup' ? '—' : String(state.round).padStart(2, '0');
    $('#encounterActive').textContent = state.status === 'active' && active ? active.name : state.status === 'ended' ? 'ENCOUNTER ENDED' : 'NOT STARTED';
    $('#encounterState').textContent = state.status.toUpperCase();
    $('#encounterState').dataset.state = state.status;
    $('#startEncounter').disabled = state.combatants.length === 0 || state.status === 'active';
    $('#nextEncounterTurn').disabled = state.status !== 'active' || ordered.length < 1;
    $('#endEncounter').disabled = state.status !== 'active';
  }

  function render() {
    $('#encounterName').value = state.name;
    updateTurnReadout();
    const ordered = orderedCombatants();
    $('#encounterCount').textContent = ordered.length + (ordered.length === 1 ? ' COMBATANT' : ' COMBATANTS');
    const host = $('#encounterCombatants');
    host.replaceChildren();
    if (!ordered.length) {
      const empty = document.createElement('p');
      empty.className = 'muted encounter-empty';
      empty.textContent = 'No combatants recorded. Import a player character or add an NPC to build the initiative order.';
      host.append(empty);
      return;
    }
    ordered.forEach((combatant, index) => host.append(makeCombatantCard(combatant, index)));
  }

  function startEncounter() {
    if (!state.combatants.length) return;
    state.round = 1;
    state.status = 'active';
    state.activeTurnId = orderedCombatants()[0].id;
    save();
    render();
  }

  function nextTurn() {
    const ordered = orderedCombatants();
    if (state.status !== 'active' || !ordered.length) return;
    const currentIndex = Math.max(0, ordered.findIndex(item => item.id === state.activeTurnId));
    const nextIndex = (currentIndex + 1) % ordered.length;
    if (nextIndex === 0) state.round += 1;
    state.activeTurnId = ordered[nextIndex].id;
    save();
    render();
  }

  function removeCombatant(id) {
    const wasActive = state.activeTurnId === id;
    const orderedBefore = orderedCombatants();
    const indexBefore = orderedBefore.findIndex(item => item.id === id);
    state.combatants = state.combatants.filter(item => item.id !== id);
    if (!state.combatants.length) {
      state.activeTurnId = '';
      state.status = 'setup';
      state.round = 1;
    } else if (wasActive && state.status === 'active') {
      const next = orderedCombatants();
      state.activeTurnId = next[Math.min(indexBefore, next.length - 1)].id;
    }
    save();
    renderCharacterPicker();
    render();
  }

  function addCombatant(event) {
    event.preventDefault();
    const name = $('#newCombatantName').value.trim();
    if (!name) return;
    const maxHealth = number($('#newCombatantHealthMax').value);
    const maxResolve = number($('#newCombatantResolveMax').value);
    const combatant = {
      id: uid(),
      name,
      role: $('#newCombatantRole').value,
      initiative: Math.max(1, Math.min(10, number($('#newCombatantInitiative').value) || 10)),
      health: Math.min(maxHealth, number($('#newCombatantHealth').value)),
      healthMax: maxHealth,
      resolve: Math.min(maxResolve, number($('#newCombatantResolve').value)),
      resolveMax: maxResolve,
      armor: $('#newCombatantArmor').value,
      armorName: '',
      injuries: $('#newCombatantInjuries').value.trim(),
      sourceFileId: ''
    };
    state.combatants.push(combatant);
    if (state.status === 'active' && !state.activeTurnId) state.activeTurnId = orderedCombatants()[0]?.id || '';
    save();
    $('#encounterAddForm').reset();
    $('#newCombatantHealth').value = '3';
    $('#newCombatantHealthMax').value = '3';
    $('#newCombatantResolve').value = '0';
    $('#newCombatantResolveMax').value = '0';
    $('#toggleEncounterAdd').setAttribute('aria-expanded', 'false');
    $('#encounterAddForm').hidden = true;
    renderCharacterPicker();
    render();
  }

  function updateCombatantField(target) {
    const combatant = state.combatants.find(item => item.id === target.dataset.combatantId);
    if (!combatant) return;
    const field = target.dataset.field;
    if (field === 'injuries') combatant.injuries = target.value;
    else if (field === 'armor') {
      combatant.armor = target.value;
      combatant.armorName = '';
    } else {
      const key = ({ initiative: 'initiative', health: 'health', maxhealth: 'healthMax', resolve: 'resolve', maxresolve: 'resolveMax' })[field];
      if (!key) return;
      const value = number(target.value);
      combatant[key] = field === 'initiative' ? Math.max(1, Math.min(10, value || 10)) : value;
      if (field === 'health' || field === 'maxhealth') {
        combatant.health = Math.min(combatant.health, combatant.healthMax);
        const currentField = [...dialog.querySelectorAll('[data-combatant-id]')].find(node => node.dataset.combatantId === combatant.id && node.dataset.field === 'health');
        if (currentField) currentField.value = String(combatant.health);
      }
      if (field === 'resolve' || field === 'maxresolve') {
        combatant.resolve = Math.min(combatant.resolve, combatant.resolveMax);
        const currentField = [...dialog.querySelectorAll('[data-combatant-id]')].find(node => node.dataset.combatantId === combatant.id && node.dataset.field === 'resolve');
        if (currentField) currentField.value = String(combatant.resolve);
      }
    }
    save();
    if (field === 'initiative') render();
    else if (field === 'armor') render();
    else updateTurnReadout();
  }

  function openDialog() {
    renderCharacterPicker();
    render();
    if (!dialog.open) dialog.showModal();
  }

  document.querySelectorAll('[data-open-encounter-tracker]').forEach(button => button.addEventListener('click', openDialog));
  $('[data-encounter-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  $('#encounterName').addEventListener('change', event => { state.name = event.target.value.trim(); save(); });
  $('#startEncounter').addEventListener('click', startEncounter);
  $('#nextEncounterTurn').addEventListener('click', nextTurn);
  $('#endEncounter').addEventListener('click', () => {
    if (!window.confirm('End this encounter? The combatant records will be retained until you clear or replace them.')) return;
    state.status = 'ended';
    state.activeTurnId = '';
    save();
    render();
  });
  $('#resetEncounter').addEventListener('click', () => {
    if (state.combatants.length && !window.confirm('Clear this encounter and all its combatant records?')) return;
    state = emptyState();
    save();
    renderCharacterPicker();
    render();
  });
  $('#importEncounterCharacter').addEventListener('click', importCharacter);
  $('#toggleEncounterAdd').addEventListener('click', () => {
    const form = $('#encounterAddForm');
    form.hidden = !form.hidden;
    $('#toggleEncounterAdd').setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) $('#newCombatantName').focus();
  });
  $('#cancelEncounterAdd').addEventListener('click', () => {
    $('#encounterAddForm').reset();
    $('#encounterAddForm').hidden = true;
    $('#toggleEncounterAdd').setAttribute('aria-expanded', 'false');
  });
  $('#encounterAddForm').addEventListener('submit', addCombatant);
  $('#encounterCombatants').addEventListener('change', event => {
    if (event.target?.dataset?.combatantId) updateCombatantField(event.target);
  });

  const initiativePicker = $('#newCombatantInitiative');
  for (let value = 1; value <= 10; value++) {
    const option = document.createElement('option');
    option.value = String(value);
    option.textContent = 'Card #' + value;
    initiativePicker.append(option);
  }
  initiativePicker.value = '10';
  render();
})();
