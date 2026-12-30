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
    modeLabel.textContent = mode === 'runner' ? 'GAME RUNNER' : 'BLADE RUNNER';
    if (welcomeText) welcomeText.textContent = mode === 'runner'
      ? 'Your cases, your crew, and everything in between.'
      : 'Your character, your story, and the city around you.';
    document.querySelectorAll('.bottom-nav > .nav-item').forEach(item => item.hidden = mode !== 'runner');
    if (playerNav) playerNav.hidden = mode !== 'player';
    document.querySelectorAll('.runner-home').forEach(item => item.hidden = mode !== 'runner');
    showView(mode === 'player' ? 'player-profile' : 'cases');
  }
  function showView(name) {
    const target = document.getElementById('view-' + name);
    if (!target) return;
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