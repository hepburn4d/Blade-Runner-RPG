/* BUILD 0.5.437 — shared browser storage and cross-feature event contracts. */
(() => {
  'use strict';

  const getStorage = () => {
    try { return window.localStorage; }
    catch (_) { return null; }
  };

  // Safe storage facade. Existing keys and serialised data remain unchanged.
  const BRStorage = {
    getItem(key) {
      try { const storage=getStorage(); return storage?storage.getItem(String(key)):null; }
      catch (_) { return null; }
    },
    setItem(key,value) {
      try {
        const storage=getStorage();
        if(!storage)return false;
        storage.setItem(String(key),String(value));
        return true;
      } catch (_) { return false; }
    },
    removeItem(key) {
      try {
        const storage=getStorage();
        if(!storage)return false;
        storage.removeItem(String(key));
        return true;
      } catch (_) { return false; }
    },
    getText(key,fallback=null) {
      const value=this.getItem(key);
      return value===null?fallback:value;
    },
    setText(key,value) { return this.setItem(key,value); },
    getJSON(key,fallback=null) {
      const value=this.getItem(key);
      if(value===null)return fallback;
      try { return JSON.parse(value); }
      catch (_) { return fallback; }
    },
    setJSON(key,value) {
      try { return this.setItem(key,JSON.stringify(value)); }
      catch (_) { return false; }
    }
  };

  // One registry for events shared between the Player, Game Runner and cases.
  const types=Object.freeze({
    SHIFT_RECORDED:'br-shift-recorded',
    SHIFT_REMOVED:'br-shift-removed',
    SOLO_LOCATION_VISITED:'br-solo-location-visited',
    SOLO_EXTRA_SHIFT:'br-solo-extra-shift',
    SOLO_AWARD_POINTS:'br-solo-award-points',
    RUNNER_HEAT_CHANGE:'br-runner-heat-change'
  });

  const BREvents={
    types,
    on(type,listener,options) {
      if(typeof listener!=='function')return ()=>{};
      window.addEventListener(type,listener,options);
      return ()=>window.removeEventListener(type,listener,options);
    },
    emit(type,detail={}) {
      // Keep detail mutable: award listeners write the applied result back to it.
      const event=new window.CustomEvent(type,{detail});
      window.dispatchEvent(event);
      return event;
    }
  };

  window.BRStorage=Object.freeze(BRStorage);
  window.BREvents=Object.freeze(BREvents);
})();