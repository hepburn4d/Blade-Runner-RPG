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
    welcomeText.textContent = mode === 'runner'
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
      const active = item.dataset.view === name;
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    document.getElementById('mainContent').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'smooth'});
  }
  modeSwitch.addEventListener('click', () => setMode(mode === 'runner' ? 'player' : 'runner'));
  navItems.forEach(item => item.addEventListener('click', () => showView(item.dataset.view)));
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
  document.querySelectorAll('[data-character]').forEach(field => field.addEventListener('input', refreshPlayerDashboard));
  refreshPlayerDashboard();

  setMode(mode);
})();