/* ==========================================================================
   AGENTENCLASH · SPIELREGELN (logik.js)
   --------------------------------------------------------------------------
   Reine Regeln ohne Bildschirm und ohne Datenbank. index.html (Live-Raum,
   Demo-Raum und Ein-Handy-Modus) benutzt nur diese Funktionen, der Test
   prüft sie:  node agentenclash/logik.test.js

   Bereitgestellt (global LOGIK bzw. module.exports):
     Werte      ZEITEN, PUNKTE, MUENZEN, MIN_SPIELER, MAX_SPIELER, AB_ZWEI_AGENTEN,
                RUNDEN_WAHL, MINUTEN_WAHL, CODE_ZEICHEN
     Allgemein  aktive(R), neuerCode(z), mischen(a,z), agentenAnzahl(n,wunsch)
     Runde      verteilen(spieler, ort, anzahl, z, letzte)   → {agenten, rollen}
                neueRunde(R, {orte, codewoerter}, z, jetzt)  → {patch, geheim, wissen}
                startFelder(R, jetzt)                        → Felder für „Los geht’s“
     Anklage    anklageStarten(R, von, gegen, jetzt)         → {patch} | {fehler}
                anklageStand(anklage, aktive)                → {waehler, ja, nein, offen, einstimmig, abgelehnt, fertig}
                darfStimmen(R, uid)
     Ort raten  ortTippErlaubt(R, von)
     Ende       schlussMehrheit(stimmen, aktive)             → {verdacht, zahl}
                rundenErgebnis({...})                        → {sieger, grund, punkte, helfer, …}
                aufloesungPatch(R, wissen, ergebnis, jetzt)
                schlussPatch(R, wissen, stimmen, jetzt)
                partieSieger(punkte, aktive)
     Leitung    takt(R, wissen, jetzt)                       → was die Spielleitung jetzt tun muss
                sollUebernehmen(R, uid, jetzt)               → true, wenn ICH die Leitung übernehme
     Speichern  verbuche(stand, R, uid)                      → {stand, erg} | null (genau einmal)
                hubPunkte(rundenPunkte)

   Begriffe:
     R       Raum-Dokument (Felder siehe docs/agentenclash.md)
     wissen  Lösung der laufenden Runde, nur bei der Spielleitung:
             {runde, ortId, ortName, ortEmoji, agenten:[uid], rollen:{uid:rolle|null}}
             (liegt in partien/agentenclash/liste/{id}/geheim/_leitung)
     z       Zufallsfunktion wie Math.random (für Tests austauschbar)

   Phasen einer Runde (Feld R.phase):
     karten      jeder sieht seine Geheimakte an (30 s oder bis alle „bereit“)
     fragen      Fragerunde am Tisch, Zeit aus den Einstellungen (5/7/9 Min.)
     anklage     jemand klagt an, alle anderen stimmen Ja/Nein (30 s, Uhr der Fragerunde steht)
     abstimmung  Zeit abgelaufen: jeder tippt verdeckt einen Verdächtigen (60 s)
     aufloesung  Enthüllung: Ort, Agent, Punkte (15 s), dann nächste Runde oder Ende
   ========================================================================== */
(function(root){
 const ZEITEN={karten:30000,anklage:30000,abstimmung:60000,aufloesung:15000,leiterWeg:20000,minRest:8000};
 /* Punkte je Runde:
    agentGewinnt  jeder Agent, wenn der Agent gewinnt (unentdeckt, Fehlanklage oder Ort erraten)
    dorf          jeder Nicht-Agent, wenn das Dorf gewinnt
    anklaeger     zusätzlich für den, der den Agenten erfolgreich angeklagt hat
    treffer       zusätzlich in der Schlussabstimmung für jeden, der auf einen Agenten getippt hat */
 const PUNKTE={agentGewinnt:4,dorf:1,anklaeger:2,treffer:1};
 const MUENZEN={sieg:5,sonst:1};
 const MIN_SPIELER=3,MAX_SPIELER=16,AB_ZWEI_AGENTEN=8;
 const RUNDEN_WAHL=[3,5,7,10],MINUTEN_WAHL=[5,7,9];
 /* Raum-Code: 4 Großbuchstaben ohne Verwechsler (kein I, kein O, keine Ziffern). */
 const CODE_ZEICHEN='ABCDEFGHJKLMNPQRSTUVWXYZ';

 /* ---------- Allgemein ---------- */
 const Z0=z=>typeof z==='function'?z:Math.random;
 const mischen=(arr,z)=>{z=Z0(z);const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(z()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const aktive=R=>((R&&R.players)||[]).filter(p=>!((R.weg)||[]).includes(p));
 const neuerCode=z=>{z=Z0(z);let s='';for(let i=0;i<4;i++)s+=CODE_ZEICHEN[Math.floor(z()*CODE_ZEICHEN.length)];return s};
 /* 2 Agenten nur ab 8 Spielern und nur, wenn im Warteraum gewünscht. */
 const agentenAnzahl=(n,wunsch)=>n>=AB_ZWEI_AGENTEN&&Number(wunsch)>=2?2:1;

 /* ---------- Runde verteilen ---------- */
 /* Agenten zufällig – möglichst nicht dieselben wie in der letzten Runde. */
 function waehleAgenten(spieler,anzahl,letzte,z){
  let pool=spieler.filter(p=>!(letzte||[]).includes(p));if(pool.length<anzahl)pool=spieler.slice();
  return mischen(pool,z).slice(0,anzahl);
 }
 /* Ort zufällig aus den Paketen – möglichst einer, der in dieser Partie noch nicht dran war. */
 function waehleOrt(orte,benutzt,z){z=Z0(z);const frei=orte.filter(o=>!(benutzt||[]).includes(o.id));const pool=frei.length?frei:orte;return pool[Math.floor(z()*pool.length)]}
 /* Rollen verteilen: Agenten bekommen null. Mehr Spieler als Rollen → Rollen wiederholen sich (erst alle einmal). */
 function verteilen(spieler,ort,anzahl,z,letzte){
  const agenten=waehleAgenten(spieler,Math.max(1,Math.min(anzahl||1,spieler.length-1)),letzte,z);
  const rollen={};let pool=[];
  for(const p of mischen(spieler,z)){if(agenten.includes(p)){rollen[p]=null;continue}if(!pool.length)pool=mischen(ort.rollen,z);rollen[p]=pool.pop()}
  return{agenten,rollen};
 }
 /* Felder für den Start der Partie (vor der ersten Runde). */
 function startFelder(R,jetzt){
  const punkte={};aktive(R).forEach(p=>punkte[p]=0);
  return{status:'laeuft',leiter:R.host,runde:0,punkte,verlauf:[],benutzt:[],winner:null,ergebnis:null,startedAt:jetzt,updatedAt:jetzt};
 }
 /* Neue Runde: öffentliches Patch fürs Raum-Dokument, Geheimakten je Spieler, Lösung für die Leitung. */
 function neueRunde(R,quelle,z,jetzt){
  z=Z0(z);const akt=aktive(R);const runde=(R.runde||0)+1;
  const ort=waehleOrt(quelle.orte,R.benutzt,z);
  const anzahl=agentenAnzahl(akt.length,(R.einst||{}).agenten);
  const vorher=(R.verlauf||[]).slice(-1)[0];
  const v=verteilen(akt,ort,anzahl,z,vorher&&vorher.agenten);
  const cw=quelle.codewoerter&&quelle.codewoerter.length?quelle.codewoerter:['GEHEIM'];
  const starter=akt[Math.floor(z()*akt.length)];
  const patch={runde,phase:'karten',phaseBis:jetzt+ZEITEN.karten,starter,agentenZahl:v.agenten.length,
   anklage:null,angeklagt:[],abgelehnt:null,ortTipp:null,gewaehlt:[],bereit:[],ergebnis:null,rest:0,updatedAt:jetzt};
  const geheim={};
  for(const p of akt){const agent=v.rollen[p]===null;
   geheim[p]={runde,agent,rolle:agent?null:v.rollen[p],ort:agent?null:{id:ort.id,name:ort.name,emoji:ort.emoji},
    codewort:cw[Math.floor(z()*cw.length)],agentenZahl:v.agenten.length,nr:1000+Math.floor(z()*9000)}}
  const wissen={runde,ortId:ort.id,ortName:ort.name,ortEmoji:ort.emoji,agenten:v.agenten,rollen:v.rollen};
  return{patch,geheim,wissen};
 }

 /* ---------- Anklage ---------- */
 function anklageStarten(R,von,gegen,jetzt){
  if(!R||R.status!=='laeuft'||R.phase!=='fragen'||R.ortTipp)return{fehler:'phase'};
  const akt=aktive(R);if(!akt.includes(von)||!akt.includes(gegen))return{fehler:'spieler'};
  if(von===gegen)return{fehler:'selbst'};
  if((R.angeklagt||[]).includes(von))return{fehler:'verbraucht'};
  const rest=(R.phaseBis||0)-jetzt;if(rest<=0)return{fehler:'zeit'};
  return{patch:{phase:'anklage',phaseBis:jetzt+ZEITEN.anklage,rest,anklage:{von,gegen,stimmen:{[von]:true},start:jetzt},
   angeklagt:[...(R.angeklagt||[]),von],abgelehnt:null,updatedAt:jetzt}};
 }
 /* Stand einer Anklage: abstimmen dürfen alle Aktiven außer dem Angeklagten. Einstimmig Ja = enttarnt. */
 function anklageStand(an,akt){
  const st=(an&&an.stimmen)||{};const waehler=akt.filter(p=>p!==(an&&an.gegen));
  const ja=waehler.filter(p=>st[p]===true),nein=waehler.filter(p=>st[p]===false),offen=waehler.filter(p=>st[p]!==true&&st[p]!==false);
  const einstimmig=waehler.length>0&&ja.length===waehler.length,abgelehnt=nein.length>0;
  return{waehler,ja,nein,offen,einstimmig,abgelehnt,fertig:einstimmig||abgelehnt};
 }
 const darfStimmen=(R,uid)=>!!R&&R.phase==='anklage'&&!!R.anklage&&R.anklage.gegen!==uid&&aktive(R).includes(uid);

 /* ---------- Ort raten (nur Agent, nur während der Fragerunde) ---------- */
 const ortTippErlaubt=(R,von)=>!!R&&R.status==='laeuft'&&R.phase==='fragen'&&!R.ortTipp&&aktive(R).includes(von);

 /* ---------- Rundenende ---------- */
 /* Schlussabstimmung: wer die meisten Stimmen hat (eindeutig), ist der Verdächtige. Gleichstand = keiner. */
 function schlussMehrheit(stimmen,akt){
  const zahl={};
  for(const [wer,auf] of Object.entries(stimmen||{}))if(akt.includes(wer)&&akt.includes(auf)&&wer!==auf)zahl[auf]=(zahl[auf]||0)+1;
  const l=Object.entries(zahl).sort((a,b)=>b[1]-a[1]);
  const verdacht=l.length&&(l.length===1||l[0][1]>l[1][1])?l[0][0]:null;
  return{verdacht,zahl};
 }
 /* Ergebnis einer Runde.  e = {grund:'anklage'|'ort'|'schluss'|'agentWeg', agenten, aktive,
      anklaeger, angeklagter (anklage) · tippOrt, ortId (ort) · stimmen (schluss)}
    Rückgabe: {sieger:'agent'|'dorf'|null, grund, agenten, punkte:{uid:n}, helfer:[uid], …}
    grund danach: enttarnt | fehlanklage | ortRichtig | ortFalsch | entdeckt | unentdeckt | agentWeg */
 function rundenErgebnis(e){
  const ag=e.agenten||[],akt=e.aktive||[];const dorfLeute=akt.filter(p=>!ag.includes(p));
  const punkte={};akt.forEach(p=>punkte[p]=0);
  const agentSieg=()=>{ag.forEach(p=>{if(p in punkte)punkte[p]+=PUNKTE.agentGewinnt})};
  const dorfSieg=()=>{dorfLeute.forEach(p=>punkte[p]+=PUNKTE.dorf)};
  if(e.grund==='anklage'){
   const base={angeklagter:e.angeklagter,anklaeger:e.anklaeger};
   if(ag.includes(e.angeklagter)){dorfSieg();if(dorfLeute.includes(e.anklaeger))punkte[e.anklaeger]+=PUNKTE.anklaeger;
    return{...base,sieger:'dorf',grund:'enttarnt',agenten:ag,punkte,helfer:dorfLeute.slice()}}
   agentSieg();return{...base,sieger:'agent',grund:'fehlanklage',agenten:ag,punkte,helfer:[]};
  }
  if(e.grund==='ort'){
   if(e.tippOrt&&e.tippOrt===e.ortId){agentSieg();return{sieger:'agent',grund:'ortRichtig',agenten:ag,punkte,helfer:[],tippOrt:e.tippOrt,tippVon:e.tippVon||null}}
   dorfSieg();return{sieger:'dorf',grund:'ortFalsch',agenten:ag,punkte,helfer:[],tippOrt:e.tippOrt||null,tippVon:e.tippVon||null};
  }
  if(e.grund==='schluss'){
   const m=schlussMehrheit(e.stimmen,akt);const st=e.stimmen||{};
   if(m.verdacht&&ag.includes(m.verdacht)){dorfSieg();const helfer=dorfLeute.filter(p=>ag.includes(st[p]));helfer.forEach(p=>punkte[p]+=PUNKTE.treffer);
    return{sieger:'dorf',grund:'entdeckt',agenten:ag,punkte,helfer,verdacht:m.verdacht,zahl:m.zahl}}
   agentSieg();return{sieger:'agent',grund:'unentdeckt',agenten:ag,punkte,helfer:[],verdacht:m.verdacht,zahl:m.zahl};
  }
  return{sieger:null,grund:'agentWeg',agenten:ag,punkte,helfer:[]};
 }
 /* Patch für die Enthüllung: Ergebnis öffentlich, Punkte addieren, Verlauf + benutzte Orte ergänzen. */
 function aufloesungPatch(R,w,erg,jetzt){
  const punkte={...(R.punkte||{})};for(const [p,n] of Object.entries(erg.punkte||{}))punkte[p]=(punkte[p]||0)+n;
  const ergebnis={...erg,runde:R.runde,ort:{id:w.ortId,name:w.ortName,emoji:w.ortEmoji},rollen:w.rollen||{}};
  const kurz={runde:R.runde,ort:w.ortId,agenten:erg.agenten||[],sieger:erg.sieger,grund:erg.grund,helfer:erg.helfer||[]};
  return{phase:'aufloesung',phaseBis:jetzt+ZEITEN.aufloesung,ergebnis,punkte,verlauf:[...(R.verlauf||[]),kurz],
   benutzt:[...(R.benutzt||[]),w.ortId],anklage:null,ortTipp:null,rest:0,updatedAt:jetzt};
 }
 function schlussPatch(R,w,stimmen,jetzt){
  return aufloesungPatch(R,w,rundenErgebnis({grund:'schluss',agenten:w.agenten,aktive:aktive(R),stimmen}),jetzt);
 }
 function partieSieger(punkte,akt){
  const l=(akt||[]).map(p=>[p,(punkte||{})[p]||0]).sort((a,b)=>b[1]-a[1]);
  if(!l.length)return null;return l.length>1&&l[0][1]===l[1][1]?'remis':l[0][0];
 }

 /* ---------- Spielleitung ----------
    takt(R, wissen, jetzt) sagt der Leitung, was zu tun ist (alle 700 ms aufgerufen):
      null                      nichts
      {art:'wissenFehlt'}       Lösung (geheim/_leitung) erst laden
      {art:'patch', patch}      Phasenwechsel schreiben (per Transaktion, nur wenn runde/phase gleich)
      {art:'stimmenHolen'}      Schlussabstimmung auswerten: aktionen lesen → schlussPatch()
      {art:'neueRunde'}         nächste Runde: neueRunde() + Geheimakten schreiben
    Geschrieben wird nur bei einem Phasenwechsel, nie im Sekundentakt. */
 function takt(R,w,jetzt){
  if(!R||R.status!=='laeuft')return null;
  const akt=aktive(R);
  if(akt.length<MIN_SPIELER)return{art:'patch',patch:{status:'fertig',phase:null,winner:partieSieger(R.punkte,akt),updatedAt:jetzt}};
  const ph=R.phase;
  if(['karten','fragen','anklage','abstimmung'].includes(ph)){
   if(!w||w.runde!==R.runde)return{art:'wissenFehlt'};
   if(w.agenten.some(a=>!akt.includes(a)))return{art:'patch',patch:aufloesungPatch(R,w,rundenErgebnis({grund:'agentWeg',agenten:w.agenten,aktive:akt}),jetzt)};
  }
  if(ph==='karten'){
   if(jetzt>=R.phaseBis||akt.every(p=>(R.bereit||[]).includes(p)))return{art:'patch',patch:{phase:'fragen',phaseBis:jetzt+((R.einst||{}).minuten||7)*60000,updatedAt:jetzt}};
   return null;
  }
  if(ph==='fragen'){
   if(R.ortTipp){
    if(!w.agenten.includes(R.ortTipp.von))return{art:'patch',patch:{ortTipp:null,updatedAt:jetzt}};
    return{art:'patch',patch:aufloesungPatch(R,w,rundenErgebnis({grund:'ort',agenten:w.agenten,aktive:akt,tippOrt:R.ortTipp.ort,tippVon:R.ortTipp.von,ortId:w.ortId}),jetzt)};
   }
   if(jetzt>=R.phaseBis)return{art:'patch',patch:{phase:'abstimmung',phaseBis:jetzt+ZEITEN.abstimmung,gewaehlt:[],updatedAt:jetzt}};
   return null;
  }
  if(ph==='anklage'){
   const an=R.anklage;const zurueck=extra=>({art:'patch',patch:{phase:'fragen',phaseBis:jetzt+Math.max(R.rest||0,ZEITEN.minRest),rest:0,anklage:null,updatedAt:jetzt,...extra}});
   if(!an||!akt.includes(an.gegen))return zurueck({abgelehnt:null});
   const st=anklageStand(an,akt);
   if(st.einstimmig)return{art:'patch',patch:aufloesungPatch(R,w,rundenErgebnis({grund:'anklage',agenten:w.agenten,aktive:akt,anklaeger:an.von,angeklagter:an.gegen}),jetzt)};
   if(st.abgelehnt||jetzt>=R.phaseBis)return zurueck({abgelehnt:{von:an.von,gegen:an.gegen,ja:st.ja.length,nein:st.waehler.length-st.ja.length,runde:R.runde}});
   return null;
  }
  if(ph==='abstimmung'){
   if(jetzt>=R.phaseBis||akt.every(p=>(R.gewaehlt||[]).includes(p)))return{art:'stimmenHolen'};
   return null;
  }
  if(ph==='aufloesung'){
   if(jetzt<R.phaseBis)return null;
   if((R.runde||0)>=((R.einst||{}).runden||5))return{art:'patch',patch:{status:'fertig',phase:null,winner:partieSieger(R.punkte,akt),updatedAt:jetzt}};
   return{art:'neueRunde'};
  }
  return null;
 }
 /* Leitung übernehmen? – Ist die Leitung weg (in R.weg), übernimmt der erste aktive Spieler.
    Hängt sie (Phase seit 20 s fällig, aber nichts passiert), übernimmt der nächste Spieler
    nach ihr in der Beitrittsreihenfolge; hängt auch der, nach weiteren 20 s der übernächste … */
 function sollUebernehmen(R,uid,jetzt){
  if(!R||R.status!=='laeuft')return false;
  const akt=aktive(R);if(!akt.includes(uid))return false;
  const leiter=R.leiter||R.host;if(leiter===uid)return false;
  if(!akt.includes(leiter))return akt[0]===uid;
  let faellig=R.phaseBis||0;if(R.phase==='fragen'&&R.ortTipp&&R.ortTipp.ts)faellig=Math.min(faellig,R.ortTipp.ts);
  const spaet=jetzt-faellig-ZEITEN.leiterWeg;if(spaet<0)return false;
  const i=R.players.indexOf(leiter);const reihe=[];
  for(let k=1;k<R.players.length;k++){const p=R.players[(i+k)%R.players.length];if(akt.includes(p)&&p!==leiter)reihe.push(p)}
  if(!reihe.length)return false;
  return reihe[Math.floor(spaet/ZEITEN.leiterWeg)%reihe.length]===uid;
 }

 /* ---------- Speichern ----------
    Hub-Punkte je Partie: 30 + 6 je Rundenpunkt, höchstens 120. Münzen: Sieg 5, sonst 1.
    Verbucht wird genau einmal (gezaehlt = Partie-Ids, die letzten 50). Wer gegangen ist (weg), bekommt nichts. */
 const hubPunkte=p=>Math.min(120,30+6*Math.max(0,p||0));
 const neuStand=()=>({punkte:0,muenzen:0,siege:0,spiele:0,alsAgent:0,agentSiege:0,enttarnt:0,bestePunkte:0,gezaehlt:[]});
 function verbuche(stand,R,uid){
  if(!R||R.status!=='fertig'||!(R.players||[]).includes(uid)||(R.weg||[]).includes(uid))return null;
  const st={...neuStand(),...(stand||{})};st.gezaehlt=[...(st.gezaehlt||[])];
  if(st.gezaehlt.includes(R.id))return null;
  const verlauf=(R.verlauf||[]).filter(v=>v.grund!=='agentWeg');if(!verlauf.length)return null;
  const meine=(R.punkte||{})[uid]||0;const sieg=R.winner===uid;const coins=sieg?MUENZEN.sieg:MUENZEN.sonst;const pts=hubPunkte(meine);
  const alsAgent=verlauf.filter(v=>(v.agenten||[]).includes(uid));
  st.spiele++;if(sieg)st.siege++;st.punkte+=pts;st.muenzen+=coins;
  st.alsAgent+=alsAgent.length;st.agentSiege+=alsAgent.filter(v=>v.sieger==='agent').length;
  st.enttarnt+=verlauf.filter(v=>(v.helfer||[]).includes(uid)).length;
  st.bestePunkte=Math.max(st.bestePunkte||0,meine);
  st.gezaehlt=[...st.gezaehlt,R.id].slice(-50);
  return{stand:st,erg:{pts,coins,sieg,meine}};
 }

 const LOGIK={ZEITEN,PUNKTE,MUENZEN,MIN_SPIELER,MAX_SPIELER,AB_ZWEI_AGENTEN,RUNDEN_WAHL,MINUTEN_WAHL,CODE_ZEICHEN,
  aktive,mischen,neuerCode,agentenAnzahl,waehleAgenten,waehleOrt,verteilen,startFelder,neueRunde,
  anklageStarten,anklageStand,darfStimmen,ortTippErlaubt,schlussMehrheit,rundenErgebnis,aufloesungPatch,schlussPatch,partieSieger,
  takt,sollUebernehmen,hubPunkte,neuStand,verbuche};
 if(typeof module!=='undefined'&&module.exports)module.exports=LOGIK;else root.LOGIK=LOGIK;
})(this);
