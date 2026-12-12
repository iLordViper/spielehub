/* ==========================================================================
   PARTYCLASH · DEMO-DATENBANK (demo-db.js)
   --------------------------------------------------------------------------
   Kopie von agentenclash/demo-db.js (bitte beide gleich halten).
   Eine winzige Datenbank im Speicher, die sich wie der Teil von Firestore
   verhält, den Partyclash benutzt. Damit läuft im Testmodus (?demo) der
   ECHTE Live-Code – Raum, Warteraum, Leiter-Takt (leiter.js), aktionen/{uid},
   Spielstand – nur eben ohne Internet und mit Bots als Mitspieler. Nichts
   wird gespeichert, nach dem Neuladen ist alles weg.
   Auch der Node-Test partyclash/oberflaeche.test.js spielt damit eine
   komplette Bot-Partie gegen die echte Leiter-Funktion.

   Benutzung:  const fs = DemoDB.neu();   // statt firebase.firestore()
               DemoDB.FieldValue          // statt firebase.firestore.FieldValue

   Unterstützt:
     fs.doc(pfad)           get, set (auch {merge:true}), update (auch 'a.b.c'), delete,
                            onSnapshot, collection(name)
     fs.collection(pfad)    doc(id?), add, where(feld,'=='|'array-contains',wert),
                            orderBy(feld), limit(n), limitToLast(n), get, onSnapshot
     fs.runTransaction(fn)  tx.get / tx.set / tx.update / tx.delete (Schreiben am Ende)
     fs.batch()             set / update / delete / commit
     FieldValue             arrayUnion, arrayRemove, increment, delete
   Meldungen an onSnapshot kommen (wie bei Firestore) kurz NACH dem Schreiben.
   ========================================================================== */
(function(root){
 const kopie=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
 /* Platzhalter für FieldValue-Operationen */
 class FW{constructor(art,wert){this.art=art;this.wert=wert}}
 const FieldValue={
  arrayUnion:(...v)=>new FW('union',v),arrayRemove:(...v)=>new FW('remove',v),
  increment:n=>new FW('inc',n),delete:()=>new FW('del'),serverTimestamp:()=>new FW('zeit')
 };
 const gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function anwenden(alt,neu){
  if(!(neu instanceof FW))return kopie(neu);
  if(neu.art==='union'){const a=Array.isArray(alt)?alt.slice():[];neu.wert.forEach(v=>{if(!a.some(x=>gleich(x,v)))a.push(kopie(v))});return a}
  if(neu.art==='remove'){return (Array.isArray(alt)?alt:[]).filter(x=>!neu.wert.some(v=>gleich(x,v)))}
  if(neu.art==='inc')return (Number(alt)||0)+neu.wert;
  if(neu.art==='zeit')return Date.now();
  return undefined;
 }
 function setzePfad(obj,pfad,wert){
  const teile=pfad.split('.');let o=obj;
  for(let i=0;i<teile.length-1;i++){if(!o[teile[i]]||typeof o[teile[i]]!=='object'||Array.isArray(o[teile[i]]))o[teile[i]]={};o=o[teile[i]]}
  const k=teile[teile.length-1];
  if(wert instanceof FW&&wert.art==='del'){delete o[k];return}
  o[k]=anwenden(o[k],wert);
 }
 function mischeTief(ziel,quelle){
  for(const k in quelle){const v=quelle[k];
   if(v&&typeof v==='object'&&!Array.isArray(v)&&!(v instanceof FW)){if(!ziel[k]||typeof ziel[k]!=='object'||Array.isArray(ziel[k]))ziel[k]={};mischeTief(ziel[k],v)}
   else if(v instanceof FW&&v.art==='del')delete ziel[k];
   else ziel[k]=anwenden(ziel[k],v)}
  return ziel;
 }
 function ohneFW(o){if(o instanceof FW)return anwenden(undefined,o);if(Array.isArray(o))return o.map(ohneFW);if(o&&typeof o==='object'){const r={};for(const k in o){const v=ohneFW(o[k]);if(v!==undefined)r[k]=v}return r}return o}

 function neu(){
  const daten=new Map();           // pfad → Objekt
  const docHoerer=new Map();       // pfad → Set(cb)
  const abfragen=new Set();        // {spalte, filter, sort, grenze, ende, cb, zuletzt:Map}
  let zaehler=0;
  const neueId=()=>Date.now().toString(36)+(zaehler++).toString(36)+Math.random().toString(36).slice(2,6);
  const spalteVon=pfad=>pfad.split('/').slice(0,-1).join('/');
  const spaeter=f=>setTimeout(f,0);

  function docSnap(pfad){const d=daten.get(pfad);const id=pfad.split('/').pop();
   return{id,exists:d!==undefined,data:()=>kopie(d),ref:docRef(pfad)}}
  function benachrichtige(pfad){
   const hs=docHoerer.get(pfad);if(hs)hs.forEach(cb=>spaeter(()=>{if(hs.has(cb))cb(docSnap(pfad))}));
   const sp=spalteVon(pfad);abfragen.forEach(q=>{if(q.spalte===sp)spaeter(()=>{if(abfragen.has(q))melde(q)})});
  }
  function schreibe(pfad,wert){if(wert===undefined)daten.delete(pfad);else daten.set(pfad,wert);benachrichtige(pfad)}

  /* Abfrage auswerten */
  function ergebnis(q){
   let l=[];for(const [p,d] of daten)if(spalteVon(p)===q.spalte)l.push({id:p.split('/').pop(),pfad:p,d});
   for(const [f,op,w] of q.filter)l=l.filter(x=>op==='=='?gleich(x.d[f],w):op==='array-contains'?Array.isArray(x.d[f])&&x.d[f].some(v=>gleich(v,w)):op==='>'?x.d[f]>w:op==='<'?x.d[f]<w:true);
   if(q.sort)l.sort((a,b)=>(a.d[q.sort]>b.d[q.sort])-(a.d[q.sort]<b.d[q.sort]));
   if(q.grenze)l=q.ende?l.slice(-q.grenze):l.slice(0,q.grenze);
   return l;
  }
  function querySnap(l,aenderungen){
   const docs=l.map(x=>({id:x.id,exists:true,data:()=>kopie(x.d),ref:docRef(x.pfad)}));
   return{docs,size:docs.length,empty:!docs.length,forEach:f=>docs.forEach(f),docChanges:()=>aenderungen||docs.map(doc=>({type:'added',doc}))};
  }
  function melde(q){
   const l=ergebnis(q);const neuMap=new Map(l.map(x=>[x.id,JSON.stringify(x.d)]));const ch=[];
   l.forEach(x=>{const alt=q.zuletzt.get(x.id);const doc={id:x.id,exists:true,data:()=>kopie(x.d),ref:docRef(x.pfad)};
    if(alt===undefined)ch.push({type:'added',doc});else if(alt!==neuMap.get(x.id))ch.push({type:'modified',doc})});
   for(const [id,alt] of q.zuletzt)if(!neuMap.has(id))ch.push({type:'removed',doc:{id,exists:false,data:()=>JSON.parse(alt)}});
   q.zuletzt=neuMap;if(ch.length||q.erst){q.erst=false;q.cb(querySnap(l,ch))}
  }

  function abfrage(spalte,filter,sort,grenze,ende){
   const q={
    where:(f,op,w)=>abfrage(spalte,[...filter,[f,op,w]],sort,grenze,ende),
    orderBy:f=>abfrage(spalte,filter,f,grenze,ende),
    limit:n=>abfrage(spalte,filter,sort,n,false),
    limitToLast:n=>abfrage(spalte,filter,sort,n,true),
    get:async()=>querySnap(ergebnis({spalte,filter,sort,grenze,ende})),
    onSnapshot(cb){const h={spalte,filter,sort,grenze,ende,cb,zuletzt:new Map(),erst:true};abfragen.add(h);spaeter(()=>{if(abfragen.has(h))melde(h)});return()=>abfragen.delete(h)}
   };
   return q;
  }
  function spalteRef(spalte){
   return Object.assign(abfrage(spalte,[],null,0,false),{
    id:spalte.split('/').pop(),path:spalte,
    doc:id=>docRef(spalte+'/'+(id||neueId())),
    add:async d=>{const r=docRef(spalte+'/'+neueId());await r.set(d);return r}
   });
  }
  function docRef(pfad){
   const r={id:pfad.split('/').pop(),path:pfad,
    get:async()=>docSnap(pfad),
    set:async(d,opt)=>{const alt=daten.get(pfad);schreibe(pfad,opt&&opt.merge&&alt?mischeTief(kopie(alt),d):ohneFW(d))},
    update:async patch=>{const alt=daten.get(pfad);if(alt===undefined){const e=new Error('Dokument fehlt: '+pfad);e.code='not-found';throw e}
     const n=kopie(alt);for(const k in patch)setzePfad(n,k,patch[k]);schreibe(pfad,n)},
    delete:async()=>schreibe(pfad,undefined),
    onSnapshot(cb){let s=docHoerer.get(pfad);if(!s)docHoerer.set(pfad,s=new Set());const f=x=>cb(x);s.add(f);spaeter(()=>{if(s.has(f))f(docSnap(pfad))});return()=>s.delete(f)},
    collection:name=>spalteRef(pfad+'/'+name)
   };
   return r;
  }
  async function runTransaction(fn){
   const schreiben=[];
   const tx={get:ref=>ref.get(),set:(ref,d,o)=>{schreiben.push(()=>ref.set(d,o));return tx},update:(ref,p)=>{schreiben.push(()=>ref.update(p));return tx},delete:ref=>{schreiben.push(()=>ref.delete());return tx}};
   const erg=await fn(tx);for(const w of schreiben)await w();return erg;
  }
  function batch(){const w=[];const b={set:(r,d,o)=>{w.push(()=>r.set(d,o));return b},update:(r,p)=>{w.push(()=>r.update(p));return b},delete:r=>{w.push(()=>r.delete());return b},commit:async()=>{for(const f of w)await f()}};return b}
  return{doc:docRef,collection:spalteRef,runTransaction,batch,FieldValue,_daten:daten};
 }
 const DemoDB={neu,FieldValue};
 if(typeof module!=='undefined'&&module.exports)module.exports=DemoDB;else root.DemoDB=DemoDB;
})(this);
