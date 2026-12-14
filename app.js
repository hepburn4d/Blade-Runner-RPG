(() => {
  const views = [...document.querySelectorAll('.view')];
  const navItems = [...document.querySelectorAll('.nav-item')];
  const modeSwitch = document.getElementById('modeSwitch');
  const modeLabel = document.getElementById('modeLabel');
  const welcomeText = document.getElementById('welcomeText');
  let mode = localStorage.getItem('br-companion-mode') || 'runner';

  function setMode(next) {
    mode = next;
    localStorage.setItem('br-companion-mode', mode);
    modeLabel.textContent = mode === 'runner' ? 'GAME RUNNER' : 'PLAYER';
    welcomeText.textContent = mode === 'runner'
      ? 'Your cases, your crew, and everything in between.'
      : 'Your character, your story, and the city around you.';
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
  setMode(mode);
})();