/* BUILD 0.5.440 — shared browser storage, events and mobile dialog scroll containment. */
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


  // Native dialogs are top-layer elements, but mobile Safari can still allow
  // the document behind them to move. Lock the document while any dialog is open.
  const dialogScrollLock = (() => {
    let locked=false;
    let scrollY=0;
    const sync=() => {
      const hasOpenDialog=!!document.querySelector('dialog[open]');
      if(hasOpenDialog&&!locked){
        scrollY=window.scrollY||window.pageYOffset||0;
        document.body.style.setProperty('--br-dialog-scroll-top',(-scrollY)+'px');
        document.body.classList.add('br-dialog-scroll-locked');
        locked=true;
      }else if(!hasOpenDialog&&locked){
        document.body.classList.remove('br-dialog-scroll-locked');
        document.body.style.removeProperty('--br-dialog-scroll-top');
        locked=false;
        window.scrollTo(0,scrollY);
      }
    };
    const proto=window.HTMLDialogElement&&window.HTMLDialogElement.prototype;
    if(proto){
      const nativeShow=proto.showModal;
      const nativeClose=proto.close;
      if(typeof nativeShow==='function'){
        proto.showModal=function(...args){
          const result=nativeShow.apply(this,args);
          sync();
          return result;
        };
      }
      if(typeof nativeClose==='function'){
        proto.close=function(...args){
          const result=nativeClose.apply(this,args);
          sync();
          return result;
        };
      }
    }
    const observer=new MutationObserver(sync);
    observer.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']});
    document.addEventListener('close',sync,true);
    document.addEventListener('DOMContentLoaded',sync,{once:true});
    return Object.freeze({sync});
  })();

  window.BRStorage=Object.freeze(BRStorage);
  window.BREvents=Object.freeze(BREvents);
})();