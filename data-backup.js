/* BUILD 0.5.484 — whole-app backup and validated restore. */
(() => {
  'use strict';

  const FORMAT = 'blade-runner-rpg-backup';
  const SCHEMA_VERSION = 1;
  const APP_VERSION = '0.5.484';
  const PREFIX = 'br-';
  const MAX_FILE_BYTES = 25 * 1024 * 1024;
  const MAX_ENTRIES = 2000;

  const dialog = document.createElement('dialog');
  dialog.className = 'app-backup-dialog lapd-standard-dialog';
  dialog.setAttribute('aria-labelledby', 'appBackupTitle');
  dialog.innerHTML = `
    <div class="app-backup-frame lapd-standard-shell">
      <div class="lapd-dialog-header">
        <div class="lapd-dialog-header-copy"><span class="lapd-dialog-kicker">LAPD SYSTEMS · LOCAL DATA</span></div>
        <button type="button" class="outline-button reference-close lapd-dialog-close" data-backup-close aria-label="Close data backup">×</button>
      </div>
      <h2 class="lapd-dialog-title" id="appBackupTitle">DATA BACKUP</h2>
      <p class="app-backup-intro">Protect your characters and investigations. Backups include all saved Blade Runner companion data on this device.</p>
      <section class="app-backup-section">
        <span class="data-label">01 / EXPORT CURRENT DATA</span>
        <p>Download a dated JSON file containing characters, cases, campaign records, locations, NPCs, journals, preferences and saved reference bookmarks.</p>
        <button type="button" class="outline-button app-backup-action" id="exportAppBackup">EXPORT BACKUP FILE</button>
      </section>
      <section class="app-backup-section">
        <span class="data-label">02 / RESTORE FROM BACKUP</span>
        <p>Choose a backup file to validate it before anything is changed. Restoring replaces the current companion data on this device.</p>
        <label class="app-backup-file-label" for="appBackupFile">SELECT BACKUP FILE<input id="appBackupFile" type="file" accept=".json,application/json"></label>
        <div class="app-backup-validation" id="appBackupValidation" role="status" aria-live="polite">NO BACKUP FILE SELECTED</div>
        <button type="button" class="outline-button app-backup-action app-backup-restore" id="restoreAppBackup" disabled>RESTORE VALIDATED BACKUP</button>
      </section>
      <p class="app-backup-footnote">Backups are stored wherever you choose to save the downloaded file. They are not uploaded to a server. Keep a copy somewhere safe.</p>
    </div>`;
  document.body.append(dialog);

  const validation = dialog.querySelector('#appBackupValidation');
  const fileInput = dialog.querySelector('#appBackupFile');
  const restoreButton = dialog.querySelector('#restoreAppBackup');
  let pendingBackup = null;
  let pendingFileName = '';

  function storage() {
    try { return window.localStorage; } catch (_) { return null; }
  }

  function appEntries(store = storage()) {
    if (!store) throw new Error('Browser storage is unavailable.');
    const entries = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key && key.startsWith(PREFIX)) {
        const value = store.getItem(key);
        if (value !== null) entries.push({ key, value });
      }
    }
    return entries.sort((a, b) => a.key.localeCompare(b.key));
  }

  function setValidation(message, state = 'neutral') {
    validation.textContent = message;
    validation.dataset.state = state;
  }

  function makeBackup() {
    const entries = appEntries();
    return {
      format: FORMAT,
      schemaVersion: SCHEMA_VERSION,
      application: 'Blade Runner RPG Companion',
      appVersion: APP_VERSION,
      createdAt: new Date().toISOString(),
      entryCount: entries.length,
      entries
    };
  }

  function downloadBackup() {
    try {
      const backup = makeBackup();
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'blade-runner-backup-' + stamp + '.json';
      anchor.hidden = true;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setValidation('BACKUP EXPORTED · ' + entries.length + ' APP RECORDS', 'success');
    } catch (error) {
      setValidation('EXPORT FAILED · ' + (error.message || 'Unable to read browser storage.'), 'error');
    }
  }

  function validateBackup(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('The file does not contain a backup object.');
    if (input.format !== FORMAT) throw new Error('This is not a Blade Runner RPG companion backup.');
    if (input.schemaVersion !== SCHEMA_VERSION) throw new Error('Unsupported backup version. Expected schema version ' + SCHEMA_VERSION + '.');
    if (!Array.isArray(input.entries)) throw new Error('The backup is missing its data records.');
    if (input.entries.length < 1 || input.entries.length > MAX_ENTRIES) throw new Error('The backup contains an invalid number of data records.');
    if (typeof input.createdAt !== 'string' || !Number.isFinite(Date.parse(input.createdAt))) throw new Error('The backup date is missing or invalid.');

    const seen = new Set();
    let totalCharacters = 0;
    const entries = input.entries.map((entry, index) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error('Invalid record at position ' + (index + 1) + '.');
      if (typeof entry.key !== 'string' || !entry.key.startsWith(PREFIX) || entry.key.length > 256) throw new Error('A record contains an unrecognised storage key.');
      if (typeof entry.value !== 'string') throw new Error('A record contains an invalid value.');
      if (seen.has(entry.key)) throw new Error('The backup contains a duplicate storage key: ' + entry.key);
      seen.add(entry.key);
      totalCharacters += entry.key.length + entry.value.length;
      if (totalCharacters > MAX_FILE_BYTES) throw new Error('The backup is larger than the supported size.');
      return { key: entry.key, value: entry.value };
    });

    return {
      format: FORMAT,
      schemaVersion: SCHEMA_VERSION,
      createdAt: input.createdAt,
      appVersion: typeof input.appVersion === 'string' ? input.appVersion : 'Unknown',
      entries
    };
  }

  async function readBackupFile(file) {
    pendingBackup = null;
    pendingFileName = '';
    restoreButton.disabled = true;
    if (!file) {
      setValidation('NO BACKUP FILE SELECTED');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setValidation('VALIDATION FAILED · FILE EXCEEDS 25 MB', 'error');
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      const validated = validateBackup(parsed);
      pendingBackup = validated;
      pendingFileName = file.name;
      setValidation(
        'VALID BACKUP · ' + validated.entries.length + ' RECORDS · CREATED ' +
        new Date(validated.createdAt).toLocaleString('en-GB') + ' · BUILD ' + validated.appVersion,
        'success'
      );
      restoreButton.disabled = false;
    } catch (error) {
      setValidation('VALIDATION FAILED · ' + (error.message || 'The file could not be read.'), 'error');
    }
  }

  function restoreBackup() {
    if (!pendingBackup) return;
    const store = storage();
    if (!store) {
      setValidation('RESTORE FAILED · BROWSER STORAGE IS UNAVAILABLE', 'error');
      return;
    }
    const currentEntries = appEntries(store);
    try {
      const confirmed = window.confirm(
        'Restore ' + pendingBackup.entries.length + ' records from "' + pendingFileName +
        '"? This will replace all current Blade Runner companion data on this device. Export a backup of the current data first if you may need it.'
      );
      if (!confirmed) return;

      try {
        currentEntries.forEach(entry => store.removeItem(entry.key));
        pendingBackup.entries.forEach(entry => store.setItem(entry.key, entry.value));
      } catch (writeError) {
        // Roll back to the original app data if storage refuses any part of the restore.
        for (let i = store.length - 1; i >= 0; i--) {
          const key = store.key(i);
          if (key && key.startsWith(PREFIX)) store.removeItem(key);
        }
        currentEntries.forEach(entry => store.setItem(entry.key, entry.value));
        throw writeError;
      }

      setValidation('RESTORE COMPLETE · RELOADING THE COMPANION', 'success');
      window.location.reload();
    } catch (error) {
      setValidation('RESTORE FAILED · ' + (error.message || 'Storage could not be updated.'), 'error');
    }
  }

  function openDialog() {
    pendingBackup = null;
    pendingFileName = '';
    fileInput.value = '';
    restoreButton.disabled = true;
    setValidation('NO BACKUP FILE SELECTED');
    if (!dialog.open) dialog.showModal();
  }

  document.querySelectorAll('[data-open-data-backup]').forEach(button => button.addEventListener('click', openDialog));
  dialog.querySelector('[data-backup-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.querySelector('#exportAppBackup')?.addEventListener('click', downloadBackup);
  fileInput.addEventListener('change', () => readBackupFile(fileInput.files?.[0]));
  restoreButton.addEventListener('click', restoreBackup);
})();
