(() => {
  const views = [...document.querySelectorAll('.view')];
  const navItems = [...document.querySelectorAll('.nav-item')];
  const modeSwitch = document.getElementById('modeSwitch');
  const modeLabel = document.getElementById('modeLabel');
  const welcomeText = document.getElementById('welcomeText');
  const dialog = document.getElementById('sampleDialog');
  const openDialog = document.getElementById('openPreview');
  const closeDialog = document.getElementById('closePreview');
  let mode = localStorage.getItem('br-companion-mode') || 'runner';

  function setMode(next) {
    mode = next;
    localStorage.setItem('br-companion-mode', mode);
    document.documentElement.dataset.mode = mode;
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

  const previewCopy = {
    desk: ['01 / SYSTEM STATUS', 'All systems nominal.', 'Segmented tabs use a filled active cell, fine borders and widely tracked numerals.'],
    case: ['02 / INVESTIGATION', 'Case file selected.', 'A restrained active state keeps the interface readable without relying on bright neon.'],
    people: ['03 / PERSONNEL', 'Personnel index ready.', 'The same panel language can carry character records, contacts and suspect details.'],
    archive: ['04 / CAMPAIGN ARCHIVE', 'Continuity preserved.', 'Numbered sections make dense information feel organised and deliberate.']
  };
  const readout = document.getElementById('previewReadout');
  document.querySelectorAll('[data-preview-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-preview-tab]').forEach(other => {
        const active = other === tab;
        other.classList.toggle('active', active);
        other.setAttribute('aria-selected', String(active));
      });
      const copy = previewCopy[tab.dataset.previewTab];
      readout.innerHTML = '<span class="data-label"></span><strong></strong><p></p>';
      readout.querySelector('.data-label').textContent = copy[0];
      readout.querySelector('strong').textContent = copy[1];
      readout.querySelector('p').textContent = copy[2];
    });
  });
  if (dialog && openDialog && closeDialog) {
    openDialog.addEventListener('click', () => dialog.showModal());
    closeDialog.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }
  setMode(mode);
})();