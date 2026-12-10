/* ==========================================================================
   NACHTCLASH · SPIELREGELN (logik.js)
   --------------------------------------------------------------------------
   Reine Regeln ohne Bildschirm und ohne Datenbank – darum leicht zu prüfen:
     node nachtclash/logik.test.js
   Benutzt von nachtclash/index.html (Live-Spielleitung UND Erzähler-Modus).
   Texte, Bilder und Ansagen stehen in inhalte.js, hier nur Zahlen und Regeln.

   ZUSTAND (ein Objekt, wird nie verändert, jede Funktion liefert eine Kopie):
     rollen         {uid: rollenId}       wer welche Rolle hat (geheim!)
     lebend         [uid]                 wer noch lebt (Reihenfolge = Sitzordnung)
     tote           [{uid, grund, runde, wann}]   grund: wolf|gift|liebe|jaeger|
                                          dorf|schlafwandel|weg, wann: nacht|tag
     liebe          [a, b] | null         das Liebespaar (Amor, Nacht 1)
     traenke        {heil:bool, gift:bool}  Tränke der Hexe (true = noch da)
     schutzLetzter  uid | null            wen der Beschützer zuletzt geschützt hat
     stumm          [uid]                 enttarnte Dorftrottel (kein Stimmrecht)
     runde          Zahl ab 1             Nacht n und der Tag danach

   ABLAUF EINER RUNDE (index.html steuert, diese Datei rechnet):
     1. Nacht: jeder Lebende bekommt eine aufgabe() – echte Nachtrolle oder
        „Verdacht“. sammleNacht() wertet die Eingaben aus (Wolfs-Mehrheit).
     2. Hexen-Phase: sammleHexe() liest Heil- und Gifttrank.
     3. nachtAufloesen() rechnet Schutz, Heilung, Schlafwandler, Gift,
        Liebespaar-Kette und meldet Jäger, die noch schießen dürfen.
     4. Tag: tagAuswerten() zählt die offenen Stimmen (Gleichstand → niemand
        oder Stichwahl), hinrichten() kennt den Dorftrottel.
     5. jaegerSchuss() für jeden Jäger, der gestorben ist.
     6. sieg() nach jedem Todesfall-Block.

   So fügst du eine Rolle hinzu: siehe docs/nachtclash.md („So fügst du eine
   Rolle hinzu“). Kurz: REGELN + SONDER (Vorschlag) hier, ROLLEN in inhalte.js,
   aufgabe()/ziele() und – falls sie nachts etwas bewirkt – nachtAufloesen().
   ========================================================================== */
(function(root){
'use strict';

/* ---------- 1. Rollen-Regeln ----------
   team  'dorf' oder 'wolf' (wofür die Rolle gewinnt)
   max   höchstens so oft im Spiel
   nacht Name der Nachtaufgabe (siehe aufgabe()), null = nur „Verdacht“ */
const REGELN={
 werwolf:      {team:'wolf',max:6, nacht:'woelfe'},
 dorf:         {team:'dorf',max:16,nacht:null},
 seherin:      {team:'dorf',max:1, nacht:'seherin'},
 hexe:         {team:'dorf',max:1, nacht:'hexe'},          // eigene Phase nach den Wölfen
 jaeger:       {team:'dorf',max:1, nacht:null},
 amor:         {team:'dorf',max:1, nacht:'amor'},          // nur in Nacht 1
 beschuetzer:  {team:'dorf',max:1, nacht:'beschuetzer'},
 dorftrottel:  {team:'dorf',max:1, nacht:null},
 schlafwandler:{team:'dorf',max:1, nacht:'schlafwandler'},
 nachtwaechter:{team:'dorf',max:1, nacht:'nachtwaechter'}
};
/* Reihenfolge für Anzeigen (Rollenwahl im Warteraum, Ende-Übersicht). */
const REIHENFOLGE=['werwolf','seherin','hexe','jaeger','amor','beschuetzer','dorftrottel','schlafwandler','nachtwaechter','dorf'];
const MIN_SPIELER=5, MAX_SPIELER=16;
/* Sonderrollen für den Vorschlag: [Rolle, ab so vielen Spielern]. Der Rest wird Dorfbewohner. */
const SONDER=[['seherin',5],['hexe',5],['jaeger',6],['amor',8],['dorftrottel',8],['beschuetzer',9],['schlafwandler',11],['nachtwaechter',12]];
/* Buchstaben für den Raum-Code: keine Verwechsler (kein I, O – Ziffern gibt es gar nicht). */
const CODE_ZEICHEN='ABCDEFGHJKLMNPQRSTUVWXYZ';

const kopie=o=>JSON.parse(JSON.stringify(o));
const team=r=>(REGELN[r]||{team:'dorf'}).team;

/* ---------- 2. Zufall ----------
   zufall(seed) liefert einen wiederholbaren Zufallsgenerator (für Tests).
   Alle Funktionen nehmen rng = () => Zahl in [0,1), sonst Math.random. */
function zufall(seed){let a=(seed>>>0)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R0=rng=>rng||Math.random;
function mischen(arr,rng){const a=arr.slice();rng=R0(rng);for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function raumCode(rng){rng=R0(rng);let s='';for(let i=0;i<4;i++)s+=CODE_ZEICHEN[Math.floor(rng()*CODE_ZEICHEN.length)];return s}

/* ---------- 3. Rollen zusammenstellen ---------- */
function woelfeFuer(n){return n<=6?1:n<=9?2:n<=13?3:4}
/* Vorschlag je Spielerzahl (5–16): {rolle: anzahl}. Kleiner/größer wird auf 5/16 gesetzt. */
function vorschlag(n){
 n=Math.max(MIN_SPIELER,Math.min(MAX_SPIELER,n|0));
 const r={werwolf:woelfeFuer(n)};let rest=n-r.werwolf;
 for(const [id,ab] of SONDER)if(n>=ab&&rest>0){r[id]=1;rest--}
 r.dorf=rest;return r;
}
const summe=rollen=>Object.values(rollen||{}).reduce((a,b)=>a+(b|0),0);
/* Prüft eine Zusammenstellung. Rückgabe: Liste mit Fehlertexten (leer = in Ordnung). */
function pruefeRollen(rollen,n){
 const f=[];rollen=rollen||{};
 if(n<MIN_SPIELER)f.push(`Mindestens ${MIN_SPIELER} Spieler nötig.`);
 if(n>MAX_SPIELER)f.push(`Höchstens ${MAX_SPIELER} Spieler.`);
 for(const [id,k] of Object.entries(rollen)){
  if(!REGELN[id]){f.push(`Unbekannte Rolle: ${id}`);continue}
  if(k<0||k!==Math.floor(k))f.push(`Ungültige Anzahl bei ${id}.`);
  if(k>REGELN[id].max)f.push(`${id} höchstens ${REGELN[id].max}×.`);
 }
 const s=summe(rollen);if(s!==n)f.push(`${s} Rollen für ${n} Spieler.`);
 const w=rollen.werwolf|0;
 if(w<1)f.push('Mindestens ein Werwolf.');
 else if(w>=s-w)f.push('Zu viele Werwölfe – die hätten sofort gewonnen.');
 return f;
}
function rollenListe(rollen){const l=[];for(const id of REIHENFOLGE)for(let i=0;i<((rollen||{})[id]|0);i++)l.push(id);return l}
/* Rollen zufällig verteilen: {uid: rolle}. */
function verteilen(spieler,rollen,rng){
 const l=mischen(rollenListe(rollen),rng);if(l.length!==spieler.length)throw new Error('Rollenzahl passt nicht');
 const m={};spieler.forEach((p,i)=>m[p]=l[i]);return m;
}
function neuerZustand(spieler,rollenMap){
 return{rollen:{...rollenMap},lebend:spieler.slice(),tote:[],liebe:null,traenke:{heil:true,gift:true},schutzLetzter:null,stumm:[],runde:1};
}
const lebt=(z,uid)=>z.lebend.includes(uid);
const mitRolle=(z,rolle,nurLebend)=>Object.keys(z.rollen).filter(p=>z.rollen[p]===rolle&&(!nurLebend||lebt(z,p)));
const rudel=z=>mitRolle(z,'werwolf',false);
/* Welche Rollen sind überhaupt im Spiel (auch tote)? */
const imSpiel=z=>new Set(Object.values(z.rollen));
/* Ist das Liebespaar gemischt (Wolf + Dorf)? Dann spielt es auf eigene Rechnung. */
const gemischt=z=>!!z.liebe&&team(z.rollen[z.liebe[0]])!==team(z.rollen[z.liebe[1]]);

/* ---------- 4. Nachtaufgaben ----------
   aufgabe(z, uid, phase) → was dieser Spieler gerade tippen soll:
     phase 'nacht': woelfe | seherin | beschuetzer | amor | schlafwandler |
                    nachtwaechter | verdacht
     phase 'hexe':  hexe (nur die Hexe) | traum (alle anderen Lebenden)
   Tote bekommen null. Jeder Lebende hat immer etwas zu tippen, damit am
   Tisch niemand merkt, wer eine echte Nachtrolle hat. */
function aufgabe(z,uid,phase){
 if(!lebt(z,uid))return null;const r=z.rollen[uid];
 if(phase==='hexe')return r==='hexe'?'hexe':'traum';
 if(r==='werwolf')return'woelfe';
 if(r==='amor')return z.runde===1?'amor':'verdacht';
 const n=(REGELN[r]||{}).nacht;
 if(n&&n!=='hexe')return n;
 return'verdacht';
}
/* Erlaubte Ziele (uids) einer Aufgabe. */
function ziele(z,uid,auf){
 const andere=z.lebend.filter(p=>p!==uid);
 switch(auf){
  case'woelfe':return z.lebend.filter(p=>z.rollen[p]!=='werwolf');
  case'beschuetzer':return z.lebend.filter(p=>p!==z.schutzLetzter);
  case'amor':return z.lebend.slice();
  case'hexe':case'gift':return andere;
  case'seherin':case'schlafwandler':case'nachtwaechter':case'verdacht':case'jaeger':return andere;
  default:return[];
 }
}
const zielOk=(z,uid,auf,ziel)=>!!ziel&&ziele(z,uid,auf).includes(ziel);
/* Stimmen zählen, Gleichstand per Zufall (für die Wölfe). stimmen = {uid: ziel}. */
function mehrheit(stimmen,rng){
 const zaehlung={};for(const v of Object.values(stimmen||{}))if(v)zaehlung[v]=(zaehlung[v]||0)+1;
 const max=Math.max(0,...Object.values(zaehlung));if(!max)return{ziel:null,gleichstand:null,zaehlung};
 const top=Object.keys(zaehlung).filter(k=>zaehlung[k]===max).sort();
 if(top.length===1)return{ziel:top[0],gleichstand:null,zaehlung};
 return{ziel:top[Math.floor(R0(rng)()*top.length)],gleichstand:top,zaehlung};
}
/* Nacht-Eingaben einsammeln. docs = {uid: aktionen-Dokument}, key = Feldname der
   Nacht (z. B. 'nacht2'). Ungültige Eingaben werden still ignoriert.
   Rückgabe: {wolfStimmen, wolfZiel, wolfGleichstand, schutz, amor, schlafwandel, seher, waechter, verdacht:{uid:anzahl}} */
function sammleNacht(z,docs,key,rng){
 const e={wolfStimmen:{},wolfZiel:null,wolfGleichstand:null,schutz:null,amor:null,schlafwandel:null,seher:null,waechter:null,verdacht:{}};
 for(const uid of z.lebend){
  const auf=aufgabe(z,uid,'nacht');const x=((docs||{})[uid]||{})[key]||{};
  if(auf==='amor'){if(Array.isArray(x.amor)&&x.amor.length===2&&x.amor[0]!==x.amor[1]&&x.amor.every(p=>lebt(z,p)))e.amor=[x.amor[0],x.amor[1]];continue}
  if(!zielOk(z,uid,auf,x.ziel))continue;
  if(auf==='woelfe')e.wolfStimmen[uid]=x.ziel;
  else if(auf==='seherin')e.seher=x.ziel;
  else if(auf==='beschuetzer')e.schutz=x.ziel;
  else if(auf==='schlafwandler')e.schlafwandel=x.ziel;
  else if(auf==='nachtwaechter')e.waechter=x.ziel;
  else if(auf==='verdacht')e.verdacht[x.ziel]=(e.verdacht[x.ziel]||0)+1;
 }
 const m=mehrheit(e.wolfStimmen,rng);e.wolfZiel=m.ziel;e.wolfGleichstand=m.gleichstand;
 return e;
}
/* Hexen-Phase einsammeln. opfer = Ziel der Wölfe (oder null). Rückgabe {heil, gift, traum:{id:anzahl}}. */
function sammleHexe(z,docs,key,opfer){
 const e={heil:false,gift:null,traum:{}};
 for(const uid of z.lebend){
  const x=((docs||{})[uid]||{})[key]||{};const auf=aufgabe(z,uid,'hexe');
  if(auf==='hexe'){e.heil=!!x.heil&&!!opfer&&z.traenke.heil;e.gift=z.traenke.gift&&zielOk(z,uid,'gift',x.gift)?x.gift:null}
  else if(auf==='traum'&&x.traum)e.traum[x.traum]=(e.traum[x.traum]||0)+1;
 }
 return e;
}
/* Nachtwächter: Was sieht er am beobachteten Haus? 'licht' = dort hatte jemand eine
   echte Nachtaufgabe, 'leer' = der Schlafwandler war unterwegs, sonst 'dunkel'.
   z = Zustand VOR der Nacht, e = Nacht-Eingaben. */
function licht(z,ziel,e){
 const r=z.rollen[ziel];e=e||{};
 if(r==='schlafwandler')return e.schlafwandel?'leer':'dunkel';
 if(r==='werwolf'||r==='seherin'||r==='beschuetzer'||r==='nachtwaechter')return'licht';
 if(r==='amor')return z.runde===1?'licht':'dunkel';
 if(r==='hexe')return(z.traenke.heil||z.traenke.gift)?'licht':'dunkel';
 return'dunkel';
}

/* ---------- 5. Tod & Folgen ----------
   toeten(z, [{uid, grund}], wann) → {zustand, tote, jaeger}
   Liebespaar-Kette: stirbt einer der Verliebten, stirbt der andere (grund 'liebe').
   Jäger, die dabei sterben, landen in jaeger (sie dürfen noch jemanden mitnehmen).
   grund 'weg' (hat die Partie verlassen) löst weder Kette noch Jäger aus. */
function toeten(z0,liste,wann){
 const z=kopie(z0);const tote=[];const jaeger=[];
 const weg=(uid,grund)=>{if(!lebt(z,uid))return;z.lebend=z.lebend.filter(p=>p!==uid);const t={uid,grund,runde:z.runde,wann:wann||'nacht'};z.tote.push(t);tote.push(t);if(z.rollen[uid]==='jaeger'&&grund!=='weg')jaeger.push(uid)};
 for(const x of liste||[])weg(x.uid,x.grund);
 for(let i=0;i<tote.length;i++){const t=tote[i];if(t.grund==='weg'||!z.liebe)continue;const [a,b]=z.liebe;const p=t.uid===a?b:t.uid===b?a:null;if(p&&lebt(z,p))weg(p,'liebe')}
 return{zustand:z,tote,jaeger};
}
/* Die ganze Nacht auflösen. e = sammleNacht(...) + {heil, gift} aus sammleHexe.
   Reihenfolge: Amor → Seherin (nur fürs Protokoll) → Schlafwandler → Wolfsangriff
   (unterwegs / geschützt / geheilt?) → Gift → Liebes-Kette → Jäger.
   Rückgabe: {zustand, tote, jaeger:[uid], ereignisse:[{art,…}], seher, waechter} */
function nachtAufloesen(z0,e){
 e=e||{};let z=kopie(z0);const ev=[];
 if(z.runde===1&&!z.liebe&&Array.isArray(e.amor)&&e.amor.length===2&&e.amor[0]!==e.amor[1]&&e.amor.every(p=>lebt(z,p))){z.liebe=[e.amor[0],e.amor[1]];ev.push({art:'amor',a:e.amor[0],b:e.amor[1]})}
 const seher=e.seher&&lebt(z,e.seher)?{ziel:e.seher,rolle:z.rollen[e.seher]}:null;
 if(seher)ev.push({art:'seher',ziel:seher.ziel,rolle:seher.rolle});
 const schutzer=mitRolle(z,'beschuetzer',true)[0];
 const schutz=schutzer&&e.schutz&&lebt(z,e.schutz)&&e.schutz!==z.schutzLetzter?e.schutz:null;
 if(schutz)ev.push({art:'schutz',ziel:schutz});
 if(schutzer)z.schutzLetzter=schutz;   // ausgesetzt → nächste Nacht wieder jeder erlaubt
 const sw=mitRolle(z,'schlafwandler',true)[0];
 const swHaus=sw&&e.schlafwandel&&e.schlafwandel!==sw&&lebt(z,e.schlafwandel)?e.schlafwandel:null;
 if(swHaus)ev.push({art:'schlafwandel',ziel:swHaus});
 const waechter=e.waechter&&lebt(z,e.waechter)&&mitRolle(z,'nachtwaechter',true).length?{ziel:e.waechter,ergebnis:licht(z0,e.waechter,{schlafwandel:swHaus})}:null;
 if(waechter)ev.push({art:'waechter',ziel:waechter.ziel,ergebnis:waechter.ergebnis});
 const sterben=[];
 const hexeLebt=mitRolle(z,'hexe',true).length>0;
 const opfer=e.wolfZiel&&lebt(z,e.wolfZiel)&&z.rollen[e.wolfZiel]!=='werwolf'?e.wolfZiel:null;
 const heil=hexeLebt&&!!e.heil&&!!opfer&&z.traenke.heil;
 if(heil)z.traenke.heil=false;
 if(opfer){
  ev.push({art:'wolf',ziel:opfer});
  if(opfer===sw&&swHaus)ev.push({art:'unterwegs',ziel:opfer});
  else if(opfer===schutz)ev.push({art:'geschuetzt',ziel:opfer});
  else if(heil)ev.push({art:'geheilt',ziel:opfer});
  else{sterben.push({uid:opfer,grund:'wolf'});if(swHaus===opfer)sterben.push({uid:sw,grund:'schlafwandel'})}
 }else ev.push({art:'keinOpfer'});
 if(hexeLebt&&e.gift&&z.traenke.gift&&lebt(z,e.gift)&&z.rollen[e.gift]!=='hexe'){z.traenke.gift=false;ev.push({art:'gift',ziel:e.gift});sterben.push({uid:e.gift,grund:'gift'})}
 const t=toeten(z,sterben,'nacht');z=t.zustand;
 for(const x of t.tote)if(x.grund==='liebe'||x.grund==='schlafwandel')ev.push({art:x.grund,ziel:x.uid});
 return{zustand:z,tote:t.tote,jaeger:t.jaeger,ereignisse:ev,seher,waechter};
}

/* ---------- 6. Tag ----------
   tagAuswerten(stimmen, waehler, opt) zählt die offenen Stimmen.
     stimmen  {uid: ziel | 'niemand'}
     waehler  wer abstimmen darf (lebend, nicht stumm)
     opt      {stichwahl: bool (Einstellung), istStichwahl: bool, kandidaten: [uid] (Stichwahl), lebend: [uid]}
   Rückgabe {art, ziel, kandidaten, zaehlung, niemand}
     art 'tot'        ziel wird hingerichtet
         'stichwahl'  Gleichstand und Stichwahl eingestellt → kandidaten
         'gleichstand' Gleichstand ohne Stichwahl (oder in der Stichwahl) → niemand stirbt
         'niemand'    keine Stimmen oder „Niemand“ hat mindestens so viele wie der Beste */
function tagAuswerten(stimmen,waehler,opt){
 opt=opt||{};const zaehlung={};let niemand=0;const kand=opt.kandidaten&&opt.kandidaten.length?opt.kandidaten:null;
 for(const w of waehler||[]){const s=(stimmen||{})[w];if(!s)continue;if(s==='niemand'){niemand++;continue}
  if(kand&&!kand.includes(s))continue;if(opt.lebend&&!opt.lebend.includes(s))continue;zaehlung[s]=(zaehlung[s]||0)+1}
 const max=Math.max(0,...Object.values(zaehlung));
 if(!max||niemand>=max)return{art:'niemand',ziel:null,kandidaten:[],zaehlung,niemand};
 const top=Object.keys(zaehlung).filter(k=>zaehlung[k]===max);
 if(top.length===1)return{art:'tot',ziel:top[0],kandidaten:top,zaehlung,niemand};
 if(opt.stichwahl&&!opt.istStichwahl)return{art:'stichwahl',ziel:null,kandidaten:top,zaehlung,niemand};
 return{art:'gleichstand',ziel:null,kandidaten:top,zaehlung,niemand};
}
/* Wer darf am Tag abstimmen? Lebende ohne enttarnte Dorftrottel. */
const waehler=z=>z.lebend.filter(p=>!z.stumm.includes(p));
/* Hinrichtung. Dorftrottel überlebt die ERSTE Hinrichtung (enttarnt, ab dann stumm). */
function hinrichten(z0,uid){
 if(!lebt(z0,uid))return{zustand:kopie(z0),tote:[],jaeger:[],trottel:false};
 if(z0.rollen[uid]==='dorftrottel'&&!z0.stumm.includes(uid)){const z=kopie(z0);z.stumm.push(uid);return{zustand:z,tote:[],jaeger:[],trottel:true}}
 return{...toeten(z0,[{uid,grund:'dorf'}],'tag'),trottel:false};
}
/* Jäger nimmt jemanden mit (wann = 'nacht' | 'tag', nur fürs Protokoll). Ungültiges Ziel → niemand. */
function jaegerSchuss(z0,jaeger,ziel,wann){
 if(!ziel||ziel===jaeger||!lebt(z0,ziel))return{zustand:kopie(z0),tote:[],jaeger:[]};
 return toeten(z0,[{uid:ziel,grund:'jaeger'}],wann||'tag');
}
/* Spieler, die die Partie verlassen haben, aus dem Dorf nehmen (ohne Folgen). */
function verlassen(z0,uids){return toeten(z0,(uids||[]).filter(u=>lebt(z0,u)).map(uid=>({uid,grund:'weg'})),'tag')}

/* ---------- 7. Sieg ----------
   null = weiter, 'liebe' = gemischtes Liebespaar allein übrig, 'dorf' = alle Wölfe tot,
   'woelfe' = mindestens so viele Wölfe wie Rest, 'remis' = niemand lebt mehr. */
function sieg(z){
 const l=z.lebend;if(!l.length)return'remis';
 if(gemischt(z)&&l.length===2&&z.liebe.every(p=>l.includes(p)))return'liebe';
 const w=l.filter(p=>z.rollen[p]==='werwolf').length;
 if(!w)return'dorf';
 if(w>=l.length-w)return'woelfe';
 return null;
}
/* Wer hat gewonnen? Ein gemischtes Liebespaar gewinnt NUR mit 'liebe'. */
function gewinner(z,s){
 const alle=Object.keys(z.rollen);const imPaar=p=>gemischt(z)&&z.liebe.includes(p);
 if(s==='liebe')return z.liebe?z.liebe.slice():[];
 if(s==='dorf')return alle.filter(p=>team(z.rollen[p])==='dorf'&&!imPaar(p));
 if(s==='woelfe')return alle.filter(p=>z.rollen[p]==='werwolf'&&!imPaar(p));
 return[];
}

/* ---------- 8. Erzähler-Modus ----------
   Schritte einer Nacht für das Moderations-Handy. Rollen, die im Spiel sind
   (auch wenn tot), werden trotzdem aufgerufen – sonst merkt jeder, wer tot ist. */
function nachtSchritte(rollenImSpiel,runde){
 const da=r=>rollenImSpiel.has?rollenImSpiel.has(r):rollenImSpiel.includes(r);
 const s=['einschlafen'];
 if(runde===1&&da('amor'))s.push('amor','verliebte');
 for(const r of['beschuetzer','schlafwandler','seherin','nachtwaechter'])if(da(r))s.push(r);
 s.push('woelfe');if(da('hexe'))s.push('hexe');s.push('aufwachen');
 return s;
}

/* ---------- 9. Spielleitung ----------
   neuerLeiter(R, jetzt, frist) → uid, die jetzt die Spielleitung übernehmen soll, sonst null.
     - Leitung hat die Partie verlassen (weg) → der erste aktive Spieler.
     - Leitung hängt (Phase seit frist ms überfällig, gemessen ab phaseBis bzw.
       ab der letzten Übernahme leiterSeit) → der nächste aktive Spieler nach ihr.
   R = Raum-Dokument {host, leiter, players, weg, status, phaseBis, leiterSeit}. */
function neuerLeiter(R,jetzt,frist){
 if(!R||R.status!=='laeuft')return null;frist=frist==null?20000:frist;
 const weg=R.weg||[];const akt=(R.players||[]).filter(p=>!weg.includes(p));if(!akt.length)return null;
 const L=R.leiter||R.host;
 if(!akt.includes(L))return akt[0];
 const seit=Math.max(R.phaseBis||0,R.leiterSeit||0);
 if(R.phaseBis&&jetzt>seit+frist&&akt.length>1){const alleReihe=R.players.filter(p=>akt.includes(p)||p===L);const i=alleReihe.indexOf(L);for(let k=1;k<=alleReihe.length;k++){const p=alleReihe[(i+k)%alleReihe.length];if(p!==L&&akt.includes(p))return p}}
 return null;
}

/* ---------- 10. Punkte & Verbuchen ----------
   Hub-Punkte je Live-Partie: 30 Grund + 50 Sieg + 20 überlebt + 4 je weitere Runde (max. 20) → 30–120.
   Münzen: Sieg 5, sonst 1. Eine Partie wird genau einmal verbucht (gezaehlt, letzte 50). */
const MUENZEN={sieg:5,sonst:1};
function punkteFuer(o){return Math.min(120,30+(o.sieg?50:0)+(o.ueberlebt?20:0)+Math.min(20,4*Math.max(0,(o.runden||1)-1)))}
const neuStand=()=>({punkte:0,muenzen:0,siege:0,spiele:0,alsWolf:0,wolfSiege:0,dorfSiege:0,ueberlebt:0,gezaehlt:[]});
/* P = fertiges Raum-Dokument (status 'fertig', aufgedeckt, gewinner, lebend, runde, id). */
function verbuchen(stand0,P,uid){
 const st={...neuStand(),...(stand0||{})};st.gezaehlt=[...(st.gezaehlt||[])];
 if(!P||P.status!=='fertig'||!(P.players||[]).includes(uid)||(P.weg||[]).includes(uid)||st.gezaehlt.includes(P.id))return null;
 const rolle=(P.aufgedeckt||{})[uid]||null;const sieg=(P.gewinner||[]).includes(uid);const ueberlebt=(P.lebend||[]).includes(uid);
 const pts=punkteFuer({sieg,ueberlebt,runden:P.runde||1});const coins=sieg?MUENZEN.sieg:MUENZEN.sonst;
 st.spiele++;st.punkte+=pts;st.muenzen+=coins;if(sieg)st.siege++;if(ueberlebt)st.ueberlebt++;
 if(rolle==='werwolf'){st.alsWolf++;if(sieg)st.wolfSiege++}else if(sieg)st.dorfSiege++;
 st.gezaehlt=[...st.gezaehlt,P.id].slice(-50);
 return{stand:st,erg:{pts,coins,sieg,ueberlebt,rolle}};
}

const NACHT_LOGIK={REGELN,REIHENFOLGE,SONDER,MIN_SPIELER,MAX_SPIELER,CODE_ZEICHEN,MUENZEN,
 zufall,mischen,raumCode,team,woelfeFuer,vorschlag,summe,pruefeRollen,rollenListe,verteilen,neuerZustand,
 lebt,mitRolle,rudel,imSpiel,gemischt,aufgabe,ziele,zielOk,mehrheit,sammleNacht,sammleHexe,licht,
 toeten,nachtAufloesen,tagAuswerten,waehler,hinrichten,jaegerSchuss,verlassen,sieg,gewinner,
 nachtSchritte,neuerLeiter,punkteFuer,neuStand,verbuchen,kopie};
if(typeof module!=='undefined'&&module.exports)module.exports=NACHT_LOGIK;else root.NACHT_LOGIK=NACHT_LOGIK;
})(this);
