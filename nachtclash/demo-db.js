/* ==========================================================================
   NACHTCLASH · DEMO-DATENBANK (demo-db.js)
   --------------------------------------------------------------------------
   Winzige Nachbildung der Firestore-Schnittstelle (compat), die NUR im
   Speicher des Browsers lebt. Damit läuft im Testmodus (?demo) ein ganzer
   Live-Raum mit Bots – genau derselbe Code wie online, nur ohne Internet.
   Auch der Rauchtest (Node) benutzt sie.

   Unterstützt (genau das, was nachtclash/index.html braucht):
     db.doc(pfad)          → get, set(daten,{merge}), update(patch), delete, onSnapshot, collection
     db.collection(pfad)   → doc(id?), add, where(feld,'=='|'array-contains',wert), orderBy(feld),
                             limitToLast(n), onSnapshot(cb), get
     db.runTransaction(fn) → tx.get / tx.set / tx.update / tx.delete
     db.batch()            → set / update / delete / commit
     db.FieldValue         → arrayUnion, arrayRemove, increment, delete
   Schlüssel mit Punkt in update() ('info.abc') wirken wie in Firestore auf
   verschachtelte Felder. Meldungen an onSnapshot kommen leicht verzögert
   (setTimeout 0), wie bei der echten Datenbank. Keine Regeln, keine Rechte.
   ========================================================================== */
(function(root){
'use strict';
const kop=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
const FV={arrayUnion:(...v)=>({__fv:'union',v}),arrayRemove:(...v)=>({__fv:'remove',v}),increment:n=>({__fv:'inc',v:n}),delete:()=>({__fv:'del'})};
const istFV=x=>x&&typeof x==='object'&&x.__fv;
const istObj=x=>x&&typeof x==='object'&&!Array.isArray(x)&&!istFV(x);
/* Wert mit FieldValue gegen alten Wert auflösen. */
function loese(alt,neu){
 if(!istFV(neu))return istObj(neu)?loeseObj({},neu):kop(neu);
 const a=Array.isArray(alt)?alt.slice():[];
 if(neu.__fv==='union'){for(const x of neu.v)if(!a.some(y=>JSON.stringify(y)===JSON.stringify(x)))a.push(kop(x));return a}
 if(neu.__fv==='remove')return a.filter(y=>!neu.v.some(x=>JSON.stringify(x)===JSON.stringify(y)));
 if(neu.__fv==='inc')return(Number(alt)||0)+neu.v;
 return undefined;
}
function loeseObj(ziel,neu){for(const k in neu){const v=loese(ziel[k],neu[k]);if(v===undefined)delete ziel[k];else ziel[k]=v}return ziel}
function tiefMischen(ziel,neu){for(const k in neu){const v=neu[k];if(istObj(v)){if(!istObj(ziel[k]))ziel[k]={};tiefMischen(ziel[k],v)}else{const r=loese(ziel[k],v);if(r===undefined)delete ziel[k];else ziel[k]=r}}return ziel}
function setzePfad(ziel,pfad,wert){const t=pfad.split('.');let o=ziel;for(let i=0;i<t.length-1;i++){if(!istObj(o[t[i]]))o[t[i]]={};o=o[t[i]]}const r=loese(o[t[t.length-1]],wert);if(r===undefined)delete o[t[t.length-1]];else o[t[t.length-1]]=r}
const feld=(d,f)=>f.split('.').reduce((o,k)=>o==null?undefined:o[k],d);
/* Wie Firestore: Felder mit undefined sind verboten (fällt so schon im Test auf). */
function pruefeFelder(x,pfad){if(x===undefined){const e=new Error('undefined im Feld '+pfad);e.code='invalid-argument';throw e}if(x&&typeof x==='object'&&!istFV(x))for(const k in x)pruefeFelder(x[k],pfad+'.'+k)}

function DemoDB(){
 const daten=new Map();const hoerer=new Set();let auto=0;let geplant=false;
 const neueId=()=>'d'+(++auto).toString(36)+Math.random().toString(36).slice(2,8);
 const snapDoc=(pfad)=>{const d=daten.get(pfad);return{id:pfad.split('/').pop(),exists:d!==undefined,ref:docRef(pfad),data:()=>kop(d)}};
 function melde(){if(geplant)return;geplant=true;setTimeout(()=>{geplant=false;for(const h of[...hoerer])h.pruefe()},0)}
 function schreibe(pfad,fn){const alt=daten.get(pfad);const neu=fn(alt===undefined?undefined:kop(alt));if(neu===undefined)daten.delete(pfad);else daten.set(pfad,neu);melde()}
 const ops={
  set(pfad,d,o){pruefeFelder(d,pfad);schreibe(pfad,alt=>o&&o.merge?tiefMischen(alt||{},d):loeseObj({},d))},
  update(pfad,p){pruefeFelder(p,pfad);if(!daten.has(pfad)){const e=new Error('Kein Dokument: '+pfad);e.code='not-found';throw e}schreibe(pfad,alt=>{for(const k in p)setzePfad(alt,k,p[k]);return alt})},
  del(pfad){schreibe(pfad,()=>undefined)}
 };
 function docRef(pfad){return{id:pfad.split('/').pop(),path:pfad,
  get:async()=>snapDoc(pfad),
  set:async(d,o)=>ops.set(pfad,d,o),
  update:async p=>ops.update(pfad,p),
  delete:async()=>ops.del(pfad),
  collection:n=>colRef(pfad+'/'+n),
  onSnapshot(cb,err){let letzt='\u0000';const h={pruefe(){const j=JSON.stringify(daten.get(pfad));if(j===letzt)return;letzt=j;try{cb(snapDoc(pfad))}catch(e){console.error(e);err&&err(e)}}};hoerer.add(h);setTimeout(()=>h.pruefe(),0);return()=>hoerer.delete(h)}}}
 function abfrage(pfad,filter,ordnung,grenze){
  const liste=()=>{let l=[];for(const [p,d] of daten){const i=p.lastIndexOf('/');if(p.slice(0,i)!==pfad)continue;if(filter.every(([f,op,w])=>op==='=='?JSON.stringify(feld(d,f))===JSON.stringify(w):op==='array-contains'?Array.isArray(feld(d,f))&&feld(d,f).includes(w):true))l.push(p)}
   if(ordnung)l.sort((a,b)=>(feld(daten.get(a),ordnung)||0)-(feld(daten.get(b),ordnung)||0));if(grenze)l=l.slice(-grenze);return l};
  const snap=(l,aend)=>({docs:l.map(snapDoc),size:l.length,empty:!l.length,docChanges:()=>aend});
  return{
   where:(f,op,w)=>abfrage(pfad,[...filter,[f,op,w]],ordnung,grenze),
   orderBy:f=>abfrage(pfad,filter,f,grenze),
   limitToLast:n=>abfrage(pfad,filter,ordnung,n),limit:n=>abfrage(pfad,filter,ordnung,n),
   get:async()=>snap(liste(),liste().map(p=>({type:'added',doc:snapDoc(p)}))),
   onSnapshot(cb,err){let alt=new Map();let erst=true;const h={pruefe(){const l=liste();const neu=new Map(l.map(p=>[p,JSON.stringify(daten.get(p))]));const aend=[];
     for(const [p,j] of neu){if(!alt.has(p))aend.push({type:'added',doc:snapDoc(p)});else if(alt.get(p)!==j)aend.push({type:'modified',doc:snapDoc(p)})}
     for(const p of alt.keys())if(!neu.has(p))aend.push({type:'removed',doc:{id:p.split('/').pop(),exists:false,data:()=>undefined}});
     alt=neu;if(!aend.length&&!erst)return;erst=false;try{cb(snap(l,aend))}catch(e){console.error(e);err&&err(e)}}};
    hoerer.add(h);setTimeout(()=>h.pruefe(),0);return()=>hoerer.delete(h)}
  };
 }
 function colRef(pfad){const q=abfrage(pfad,[],null,0);return{...q,id:pfad.split('/').pop(),path:pfad,doc:id=>docRef(pfad+'/'+(id||neueId())),add:async d=>{const r=docRef(pfad+'/'+neueId());ops.set(r.path,d);return r}}}
 return{
  FieldValue:FV,
  doc:docRef,collection:colRef,
  async runTransaction(fn){const w=[];const tx={get:async r=>snapDoc(r.path),set:(r,d,o)=>{w.push(()=>ops.set(r.path,d,o));return tx},update:(r,p)=>{w.push(()=>ops.update(r.path,p));return tx},delete:r=>{w.push(()=>ops.del(r.path));return tx}};
   const erg=await fn(tx);for(const x of w)x();return erg},
  batch(){const w=[];const b={set:(r,d,o)=>{w.push(()=>ops.set(r.path,d,o));return b},update:(r,p)=>{w.push(()=>ops.update(r.path,p));return b},delete:r=>{w.push(()=>ops.del(r.path));return b},commit:async()=>{for(const x of w)x()}};return b},
  /* nur für Tests/Bots: alles roh ansehen */
  _roh:pfad=>kop(daten.get(pfad)),_alle:()=>[...daten.keys()]
 };
}
if(typeof module!=='undefined'&&module.exports)module.exports=DemoDB;else root.DemoDB=DemoDB;
})(this);
