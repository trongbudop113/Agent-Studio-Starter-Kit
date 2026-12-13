// One native document-lifetime subscription per window, shared by main-owned controls.
const windows=new WeakMap();
export function watchDocument(window,invalidate){let entry=windows.get(window);if(!entry){const callbacks=new Set(),notify=()=>{for(const fn of [...callbacks])fn();};entry={callbacks};windows.set(window,entry);for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])window.webContents.on(name,notify);window.on('closed',()=>{notify();callbacks.clear();});}entry.callbacks.add(invalidate);return ()=>entry.callbacks.delete(invalidate);}
