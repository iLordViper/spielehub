/* ==========================================================================
   PARTYCLASH · LEITER-TAKT (leiter.js)
   --------------------------------------------------------------------------
   Alles, was die Spielleitung (das Handy mit uid == raum.leiter) tut – ohne
   Bildschirm, damit es auch in Node getestet werden kann:
     node partyclash/oberflaeche.test.js   (spielt u. a. eine ganze Bot-Partie
                                           mit DemoDB gegen genau diese Funktionen)
   index.html ruft nur PCLeiter.leiten(...) im Takt auf.
   Braucht: logik.js (PCLogik) – im Browser VOR leiter.js laden.
   Vertrag: docs/partyclash-schnittstellen.md (Raum, aktionen/{uid}) und
            docs/partyspiele-bauplan.md (Leiter-Takt, Leiterwechsel).

   Bereitgestellt (global PCLeiter bzw. module.exports):
     ZEIT, DAUER, MUENZEN                Zeitlimits, Animationsdauern, Hub-Münzen
     raumCode(rng)                       4 Buchstaben ohne Verwechsler (kein I, O)
     startPatch(R, {jetzt, seed, minispiele, minispielDauer})
                                         → Patch für den Raum beim Spielstart (status 'laeuft')
     takt(R, akt, jetzt, opt)            → {patch, ereignisse} | null   (REIN, schreibt nichts)
     leiten(fs, ref, R, akt, jetzt, opt) → Promise<{patch, ereignisse} | null>
                                           (takt + EIN Schreibvorgang per Transaktion)
     neuerLeiter(R, jetzt, frist?)       → uid, die jetzt die Leitung übernehmen soll | null
     uebernehmen(fs, ref, uid, jetzt)    → Promise<bool>
     fristSchluessel(S), fristNeu(S, alt, ruheBis, opt), animDauer(ereignisse)
     neuStand(), punkteFuer(o), verbuchen(stand, R, uid) → {stand, erg} | null
     istBot(uid)                         Demo-Bots haben uids „bot-…“ (leiten nie)

   RAUM-FELDER, die nur Partyclash benutzt (zusätzlich zu den Pflichtfeldern):
     einst      {runden, haerte, ohneAlkohol, bonuspokale, brett}
     spiel      Spielstand S (PCLogik)
     seq        zählt jeden Schreibvorgang der Leitung (gegen Doppel-Schreiben)
     verarbeitet {uid: n}   letzte verarbeitete Eingabe je Spieler (aktionen/{uid}.n)
     fehler     {uid: {n, text}}   abgelehnte Eingabe (Anzeige beim Spieler)
     ev         [{n, l:[ereignisse]}]  die letzten 4 Ereignis-Pakete für die Animation
     evN        laufende Nummer des letzten Pakets
     ruheBis    ms – bis dahin spielen die Handys noch Animationen ab
     frist      {key, bis, ges} | null – Zeitlimit des aktuellen Wartens
     leiterSeit ms – wann die aktuelle Leitung übernommen hat

   EINGABEN: aktionen/{uid} = {n, e, at}. n wächst (Date.now()), e = Eingabe für
   PCLogik.eingabe. Die Leitung verarbeitet jede Eingabe genau einmal
   (n > verarbeitet[uid]) und schreibt den neuen Stand in EINEM update.

   ABLAUF EINES TAKTS (takt)
     1. Eingaben echter Spieler verarbeiten (sofort, egal ob Animationen laufen).
     2. Kam nichts: Bots (nur ?demo), Weggegangene und abgelaufene Zeitlimits –
        aber erst, wenn die Animationen durch sind (ruheBis) bzw. die Frist um ist.
        Weggegangene und Zeitlimit → PCLogik.zeitAbgelaufen.
     3. Neuer Stand + Ereignis-Paket + neue Frist → patch. Phase 'ende' → status 'fertig'.

   SO ÄNDERST DU EIN ZEITLIMIT: ZEIT unten (in ms). Die Anzeige (Ring) liest frist.ges.
   SO MACHST DU EINE ANIMATION LÄNGER: DAUER unten – grafik.js liest dieselben Werte,
     die Leitung rechnet damit ruheBis aus (wann Bots/Zeitlimits wieder dürfen).
   ========================================================================== */
(function(root){
'use strict';

function PCL(){
 if(root&&root.PCLogik)return root.PCLogik;
 if(typeof require==='function')return require('./logik.js');
 throw new Error('PCLogik fehlt – logik.js vor leiter.js laden');
}

/* ---------- Zeiten (ms) ---------- */
const ZEIT={
 wuerfeln:15000,        // Würfeln im Zug und um die Reihenfolge
 entscheidung:10000,    // Weg, Pokal, Glücksrad, Duell-Gegner
 laden:15000,           // Laden: 3 Angebote lesen braucht etwas länger (12.12.2026)
 verteilen:20000,       // Rest-Schlucke am Rundenende (Phase verteilen). Im Zug wird nicht mehr
                        // gewartet: Schluck-Guthaben verteilt man nebenbei (seit 12.12.2026).
 minispielTitel:4500,   // Titelkarte vor dem Minispiel
 minispielRest:10000,   // Countdown (2 s) + Ergebnisanzeige (1,7 s) + Puffer fürs Netz
 gnade:800,             // so viel später als angezeigt greift das Zeitlimit wirklich
 leiterFrist:20000,     // Leitung hängt, wenn die Frist so lange vorbei ist
 wegVerz:600            // Weggegangene „spielen“ so viel nach den Animationen
};
/* Animationsdauer je Ereignis (ms). grafik.js benutzt dieselben Werte. */
const DAUER={
 wurf:1000,wurfReihenfolge:450,reihenfolge:1400,dran:350,schritt:270,feld:520,maut:350,
 taler:0,trink:160,pokal:1700,pokalWandert:1100,pokalZuTeuer:500,kauf:500,ladenZu:300,bank:250,bankKassiert:1000,
 schild:700,spiegel:700,schutz:400,verteilt:200,wasserpause:0,rad:3600,gegenstand:800,gegenstandErhalten:600,
 gegenstandWeg:600,beutelVoll:400,falle:1000,teleport:900,tausch:1000,brettEreignis:2200,sperre:500,
 wasserfeld:700,duell:1500,phase:0,runde:2800,endspurt:0,minispielStart:0,minispielWert:0,
 minispielErgebnis:4600,zugEnde:150,aussetzen:0,bonuspokal:1300,ende:0
};
const MUENZEN={sieg:5,sonst:1};
const CODE_ZEICHEN='ABCDEFGHJKLMNPQRSTUVWXYZ';

const kopie=o=>JSON.parse(JSON.stringify(o));
const istBot=uid=>/^bot-/.test(String(uid||''));
function strHash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const h01=(...t)=>strHash(t.join('|'))/4294967296;

function raumCode(rng){rng=rng||Math.random;let s='';for(let i=0;i<4;i++)s+=CODE_ZEICHEN[Math.floor(rng()*CODE_ZEICHEN.length)];return s}

/* Summe der Animationsdauern eines Ereignis-Pakets. */
function animDauer(ev){
 let t=0;
 for(const e of ev||[]){
  if(e.art==='wurf')t+=e.zweck==='reihenfolge'?DAUER.wurfReihenfolge:DAUER.wurf;
  else t+=DAUER[e.art]||0;
 }
 return Math.min(t,90000);
}

/* ---------- Fristen ----------
   Schlüssel beschreibt, WORAUF gerade gewartet wird. Ändert er sich, beginnt eine
   neue Frist. Gleichzeitige Phasen (Reihenfolge, Minispiel, Verteilen) behalten
   ihre Frist, auch wenn zwischendurch jemand etwas abgibt. */
function fristSchluessel(S){
 if(!S)return'';
 switch(S.phase){
  case'reihenfolge':return'r';
  case'zug':{const o=S.offen;return o?`z:${S.runde}:${S.dran}:${o.uid}:${o.art}:${(S.zug&&S.zug.pfad&&S.zug.pfad.length)||0}:${S.zaehler}`:'z'}
  case'minispiel':return S.minispiel?`m:${S.runde}:${S.minispiel.seed}`:'m';
  case'verteilen':return`v:${S.runde}`;
  default:return S.phase||'';
 }
}
function fristLaenge(S,opt){
 opt=opt||{};
 switch(S.phase){
  case'reihenfolge':return ZEIT.wuerfeln;
  case'zug':{const a=S.offen&&S.offen.art;return a==='wuerfeln'?ZEIT.wuerfeln:a==='verteilen'?ZEIT.verteilen:a==='laden'?ZEIT.laden:ZEIT.entscheidung}
  case'minispiel':{const d=(opt.minispielDauer&&S.minispiel&&opt.minispielDauer(S.minispiel.id))||45;return ZEIT.minispielTitel+d*1000+ZEIT.minispielRest}
  case'verteilen':return ZEIT.verteilen;
  default:return 0;
 }
}
/* Neue Frist (oder die alte, wenn derselbe Schlüssel). null, wenn auf niemanden gewartet wird. */
function fristNeu(S,alt,ruheBis,opt){
 if(!S||S.phase==='ende'||!PCL().wartetAuf(S).length)return null;
 const key=fristSchluessel(S);
 if(alt&&alt.key===key)return alt;
 const ges=fristLaenge(S,opt);
 return{key,bis:(ruheBis||0)+ges,ges};
}

/* ---------- Bots (nur ?demo) ---------- */
/* Wie lange ein Bot nach den Animationen „nachdenkt“ (deterministisch). */
function botVerzoegerung(S,uid,opt){
 const x=h01(uid,S.zaehler,S.n,S.phase);
 if(S.phase==='reihenfolge')return 500+x*2500;
 if(S.phase==='minispiel'){const d=(opt&&opt.minispielDauer&&S.minispiel&&opt.minispielDauer(S.minispiel.id))||30;return ZEIT.minispielTitel+2000+d*1000*(.35+.5*x)}
 if(S.phase==='verteilen'||(S.offen&&S.offen.art==='verteilen'))return 1400+x*3000;
 return 650+x*1300;
}
function botEingabe(S,uid,opt){
 if(S.phase==='minispiel'&&S.minispiel&&opt&&opt.botWert){
  const w=opt.botWert(S.minispiel.id,S.minispiel.seed,uid);
  return{art:'minispiel',wert:typeof w==='number'&&isFinite(w)?w:null};
 }
 return PCL().botEingabe(S,uid);
}

/* ---------- Spielstart ----------
   R = Raum im Warteraum. Gibt den Patch zurück, der das Spiel startet. */
function startPatch(R,o){
 o=o||{};const jetzt=o.jetzt||Date.now();const e=R.einst||{};
 const weg=R.weg||[];
 const spieler=(R.players||[]).filter(u=>!weg.includes(u)).map(uid=>{const i=(R.info||{})[uid]||{};return{uid,name:i.name||'?',avatar:i.avatar||null}});
 const S=PCL().neuesSpiel({brett:e.brett||'partyinsel',spieler,runden:e.runden,haerte:e.haerte,ohneAlkohol:!!e.ohneAlkohol,
  bonuspokale:e.bonuspokale!==false,seed:o.seed,minispiele:o.minispiele});
 return{status:'laeuft',spiel:S,seq:(R.seq||0)+1,evN:0,ev:[],verarbeitet:{},fehler:{},ruheBis:jetzt,
  frist:fristNeu(S,null,jetzt,o),leiter:R.host,leiterSeit:jetzt,updatedAt:jetzt,winner:null};
}

/* ---------- Der Takt (rein) ----------
   R   = Raum (mit spiel, seq, verarbeitet, ruheBis, frist, weg, players)
   akt = {uid: {n, e, at}}  aus aktionen/{uid}
   opt = {bots:[uid], botWert(id, seed, uid), minispielDauer(id)}
   → {patch, ereignisse} oder null, wenn es nichts zu tun gibt. */
function takt(R,akt,jetzt,opt){
 opt=opt||{};const L=PCL();
 if(!R||R.status!=='laeuft'||!R.spiel)return null;
 let S=R.spiel;const ev=[];const verarbeitet=Object.assign({},R.verarbeitet||{});const fehler={};
 let geaendert=false;const weg=R.weg||[];
 const anwenden=(uid,e)=>{const r=L.eingabe(S,uid,e);if(r.fehler)return r.fehler;S=r.S;for(const x of r.ereignisse)ev.push(x);return null};

 /* 1. Eingaben echter Spieler */
 for(const uid of R.players||[]){
  if(weg.includes(uid)||!S.spieler[uid])continue;
  const a=(akt||{})[uid];
  if(!a||typeof a.n!=='number'||!(a.n>(verarbeitet[uid]||0)))continue;
  verarbeitet[uid]=a.n;geaendert=true;
  const f=a.e&&typeof a.e==='object'?anwenden(uid,a.e):'Ungültige Eingabe';
  if(f)fehler[uid]={n:a.n,text:String(f)};
 }

 /* 2. Bots, Weggegangene, Zeitlimit – nur wenn gerade keine Spieler-Eingabe kam */
 const ruhe=R.ruheBis||0;
 if(!ev.length&&S.phase!=='ende'){
  const frist=R.frist;
  const fristGilt=!!(frist&&frist.key===fristSchluessel(S)&&frist.bis);
  const fristUm=fristGilt&&jetzt>=frist.bis+ZEIT.gnade;
  /* Bot-Bedenkzeit zählt ab Beginn der Wartephase (= Start der Frist), nicht ab
     ruheBis: jede Abgabe schiebt ruheBis auf „jetzt“, sonst finge die Bedenkzeit
     aller anderen Bots bei jeder Abgabe neu an – bei 9 Bots im Minispiel lief
     dann die Frist ab, bevor alle abgegeben hatten. Animationen (ruheBis) laufen
     trotzdem immer erst zu Ende. */
  const botBasis=fristGilt&&frist.ges?frist.bis-frist.ges:ruhe;
  for(const uid of L.wartetAuf(S)){
   if(!L.wartetAuf(S).includes(uid))continue;          // durch eine andere Eingabe schon erledigt
   let e=null;
   if(weg.includes(uid)||!(R.players||[]).includes(uid)){if(jetzt>=ruhe+ZEIT.wegVerz)e=L.zeitAbgelaufen(S,uid)}
   else if((opt.bots||[]).includes(uid)){if(jetzt>=ruhe&&jetzt>=botBasis+botVerzoegerung(S,uid,opt))e=botEingabe(S,uid,opt)}
   if(!e&&fristUm)e=L.zeitAbgelaufen(S,uid);
   if(!e)continue;
   const f=anwenden(uid,e);
   if(f){const e2=L.zeitAbgelaufen(S,uid);if(e2)anwenden(uid,e2)}
   geaendert=true;
  }
  /* Bots verteilen ihr Schluck-Guthaben mitten im Spiel (Menschen tun das, wann sie wollen). */
  if(S.phase==='zug'||S.phase==='minispiel')for(const uid of (opt.bots||[])){
   if(!L.botGuthaben||jetzt<ruhe+700)break;
   const e=L.botGuthaben(S,uid);if(e&&!anwenden(uid,e))geaendert=true;
  }
 }
 if(!geaendert)return null;

 /* 3. Patch */
 const neuRuhe=ev.length?Math.max(jetzt,ruhe)+animDauer(ev):ruhe;
 const patch={spiel:S,seq:(R.seq||0)+1,verarbeitet,fehler,ruheBis:neuRuhe,
  frist:fristNeu(S,R.frist,Math.max(jetzt,neuRuhe),opt),updatedAt:jetzt};
 if(ev.length){const n=(R.evN||0)+1;patch.evN=n;patch.ev=(R.ev||[]).concat([{n,l:kopie(ev)}]).slice(-4)}
 if(S.phase==='ende'){patch.status='fertig';patch.winner=S.sieger||'remis';patch.frist=null}
 return{patch,ereignisse:ev};
}

/* Takt + EIN Schreibvorgang. Schreibt nur, wenn sich der Raum seit dem Lesen nicht
   verändert hat (seq) und ich noch leite. opt.ich = eigene uid (Pflicht). */
async function leiten(fs,ref,R,akt,jetzt,opt){
 const r=takt(R,akt,jetzt,opt);if(!r)return null;
 const ok=await fs.runTransaction(async tx=>{
  const s=await tx.get(ref);const d=s.exists?s.data():null;
  if(!d||d.status!=='laeuft'||d.leiter!==opt.ich||(d.seq||0)!==(R.seq||0))return false;
  tx.update(ref,r.patch);return true;
 });
 return ok?r:null;
}

/* ---------- Leiterwechsel ----------
   - Leitung ist weg (oder kein Spieler mehr) → erster aktiver echter Spieler.
   - Leitung hängt: die Frist ist seit frist ms vorbei (gemessen ab frist.bis,
     ruheBis bzw. leiterSeit) → der nächste aktive Spieler nach ihr.
   Bots (uid „bot-…“) leiten nie. */
function neuerLeiter(R,jetzt,frist){
 if(!R||R.status!=='laeuft')return null;frist=frist==null?ZEIT.leiterFrist:frist;
 const weg=R.weg||[];const akt=(R.players||[]).filter(p=>!weg.includes(p)&&!istBot(p));if(!akt.length)return null;
 const L=R.leiter||R.host;
 if(!akt.includes(L))return akt[0];
 const f=R.frist;
 if(f&&f.bis){
  const seit=Math.max(f.bis+ZEIT.gnade,R.ruheBis||0,R.leiterSeit||0);
  if(jetzt>seit+frist&&akt.length>1){
   const reihe=(R.players||[]).filter(p=>akt.includes(p)||p===L);const i=reihe.indexOf(L);
   for(let k=1;k<=reihe.length;k++){const p=reihe[(i+k)%reihe.length];if(p!==L&&akt.includes(p))return p}
  }
 }
 return null;
}
async function uebernehmen(fs,ref,uid,jetzt){
 return fs.runTransaction(async tx=>{
  const s=await tx.get(ref);const d=s.exists?s.data():null;
  if(!d||neuerLeiter(d,jetzt)!==uid)return false;
  tx.update(ref,{leiter:uid,leiterSeit:jetzt,updatedAt:jetzt});return true;
 });
}

/* ---------- Hub: Spielstand verbuchen ----------
   spielstand/partyclash/spieler/{uid}: punkte, muenzen, siege, spiele, pokale,
   schluckeVerteilt, minispielSiege, gezaehlt (letzte 50 Partie-ids). */
const neuStand=()=>({punkte:0,muenzen:0,siege:0,spiele:0,pokale:0,schluckeVerteilt:0,minispielSiege:0,gezaehlt:[]});
/* Hub-Punkte einer Partie: 30 Grundwert, Sieg +50, je Pokal +5 (max 25), je Minispielsieg +3 (max 15). Höchstens 120. */
function punkteFuer(o){return Math.min(120,30+(o.sieg?50:0)+Math.min(25,5*(o.pokale||0))+Math.min(15,3*(o.minispielSiege||0)))}
function verbuchen(stand0,R,uid){
 const st=Object.assign(neuStand(),stand0||{});st.gezaehlt=(st.gezaehlt||[]).slice();
 const S=R&&R.spiel;
 if(!R||R.status!=='fertig'||!S||!S.spieler||!S.spieler[uid]||(R.weg||[]).includes(uid)||st.gezaehlt.includes(R.id))return null;
 const p=S.spieler[uid];const sieg=S.sieger===uid;
 const platz=(PCL().rangliste(S).find(x=>x.uid===uid)||{}).platz||0;
 const ms=(p.statistik&&p.statistik.minispielSiege)||0;
 const pts=punkteFuer({sieg,pokale:p.pokale,minispielSiege:ms});const coins=sieg?MUENZEN.sieg:MUENZEN.sonst;
 st.spiele++;st.punkte+=pts;st.muenzen+=coins;if(sieg)st.siege++;
 st.pokale+=p.pokale||0;st.schluckeVerteilt+=p.verteilt||0;st.minispielSiege+=ms;
 st.gezaehlt=st.gezaehlt.concat([R.id]).slice(-50);
 return{stand:st,erg:{pts,coins,sieg,platz}};
}

const PCLeiter={ZEIT,DAUER,MUENZEN,CODE_ZEICHEN,raumCode,animDauer,fristSchluessel,fristLaenge,fristNeu,botVerzoegerung,
 startPatch,takt,leiten,neuerLeiter,uebernehmen,neuStand,punkteFuer,verbuchen,istBot};
if(typeof module!=='undefined'&&module.exports)module.exports=PCLeiter;else root.PCLeiter=PCLeiter;
})(this);
