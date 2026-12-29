/* Guarda todo en este dispositivo (IndexedDB). Cada documento es "coleccion/id". */
window.almacen=(()=>{
  const docs=new Map(),subs=[];let idb=null;
  const canal='BroadcastChannel'in window?new BroadcastChannel('panaderia'):null;
  const esObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const mezcla=(a,b)=>{const o={...a};for(const k in b)o[k]=esObj(b[k])?mezcla(esObj(o[k])?o[k]:{},b[k]):b[k];return o};
  const fin=tx=>new Promise((ok,no)=>{tx.oncomplete=()=>ok();tx.onerror=tx.onabort=()=>no(tx.error?.name==='QuotaExceededError'?{code:'quota_exceeded'}:tx.error||{code:'local'})});
  const avisa=c=>subs.filter(s=>!c||s.c===c).forEach(s=>s.f(vista(s.c)));
  const vista=c=>{const d=[];for(const[k,v]of docs)if(k.startsWith(c+'/'))d.push({id:k.slice(c.length+1),exists:true,data:()=>v});return{docs:d,size:d.length,empty:!d.length,metadata:{fromCache:false}}};
  async function lee(){const tx=idb.transaction('docs'),s=tx.objectStore('docs'),k=s.getAllKeys(),v=s.getAll();await fin(tx);docs.clear();k.result.forEach((x,i)=>docs.set(x,v.result[i]))}
  async function cambia(clave,f){const tx=idb.transaction('docs','readwrite'),s=tx.objectStore('docs');let nuevo;const r=s.get(clave);r.onsuccess=()=>{nuevo=f(r.result);s.put(nuevo,clave)};await fin(tx);docs.set(clave,nuevo);avisa(clave.split('/')[0]);canal?.postMessage(1)}
  const col=c=>({orderBy(){return this},limit(){return this},
    onSnapshot(f){subs.push({c,f});queueMicrotask(()=>f(vista(c)))},
    doc:id=>({get:async()=>({exists:docs.has(c+'/'+id),metadata:{fromCache:false}}),set:d=>cambia(c+'/'+id,()=>d),update:d=>cambia(c+'/'+id,v=>mezcla(v||{},d))})});
  return{
    async abrir(){idb=await new Promise((ok,no)=>{const r=indexedDB.open('panaderia',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
      await lee();if(canal)canal.onmessage=async()=>{await lee();avisa()};navigator.storage?.persist?.().catch(()=>{});return{collection:col}},
    copia:()=>({app:'panaderia',version:1,fecha:new Date().toISOString(),docs:Object.fromEntries(docs)}),
    valida(x){const C=['ajustes','insumos','productos','pedidos','dias'];return x?.app==='panaderia'&&x.version===1&&esObj(x.docs)&&Object.entries(x.docs).every(([k,v])=>C.includes(k.split('/')[0])&&k.split('/').length===2&&esObj(v))},
    async recupera(x){const tx=idb.transaction('docs','readwrite'),s=tx.objectStore('docs');s.clear();for(const[k,v]of Object.entries(x.docs))s.put(v,k);await fin(tx);await lee();avisa();canal?.postMessage(1)},
    /* En el teléfono abre el menú de compartir (Archivos, WhatsApp, correo); si no, descarga. */
    async archivo(nombre,texto,tipo){const f=new File([texto],nombre,{type:tipo});
      if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
      const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nombre;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return true}
  }})();
