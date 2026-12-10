/* ==========================================================================
   SCHÄTZCLASH · SPIELREGELN (logik.js)
   --------------------------------------------------------------------------
   Reine Rechenfunktionen ohne Bildschirm und ohne Datenbank – darum leicht
   zu prüfen:  node schaetzclash/logik.test.js
   Im Browser als globales SCHAETZ_LOGIK, in Node per require (UMD wie
   puttclash/physik.js).

   Inhalt:
     1. Einstellungen (K)        Punkte, Quoten, Zeiten, Grenzen
     2. Zahlen                   formatZahl, parseZahl, Ziffernblock (tippe),
                                 zahlWort („1,4 Mio.“), Zahlenstrahl (skala)
     3. Wertung einer Frage      vergleich, istVolltreffer, rangfolge,
                                 wettQuoten, wertung, punkteAddieren
     4. Partie-Ablauf            startPatch, phaseFaellig, regieSchritt
                                 (die Spielleitung ruft das im Takt auf)
     5. Spielleitung             leiterSoll, leiterUebernahme
     6. Speichern                neuStand, verbuchen (genau einmal),
                                 soloPunkte, soloVerbuchen
     7. Hilfen                   neuerCode, waehleFragen, mischen, aktive

   So änderst du die Punkte: Werte in K ändern (PLATZ_PUNKTE, VOLLTREFFER_BONUS,
   CHIP_WERT …), dann logik.test.js laufen lassen und docs/schaetzclash.md
   („Wertung“) anpassen.
   ========================================================================== */
(function(root){
'use strict';

/* ---------- 1. Einstellungen ---------- */
const K={
 VOLLTREFFER:0.02,                     // höchstens 2 % daneben = Volltreffer
 PLATZ_PUNKTE:[100,70,50,35,25,15],    // Punkte für Platz 1, 2, 3 … der Schätzung
 REST_PUNKTE:10,                       // ab Platz 7 (wer überhaupt geschätzt hat)
 VOLLTREFFER_BONUS:50,
 CHIP_WERT:10,                         // 1 Chip = 10 Punkte Einsatz
 CHIPS_MIN:1, CHIPS_MAX:3,
 QUOTE_MIN:2, QUOTE_MAX:5,             // Favorit ×2 … Außenseiter ×5 (in 0,5er-Schritten)
 FINALE_FAKTOR:2,                      // letzte Frage zählt doppelt (auch Wetten)
 HUB_MIN:30, HUB_MAX:120, HUB_TEILER:20, // Hub-Punkte = 30 + Spielpunkte/20, höchstens 120
 MUENZEN:{sieg:5,sonst:1},
 SOLO_FRAGEN:10, SOLO_MAX:100,         // Solo: 10 Fragen, je höchstens 100 Punkte
 LEITER_VERSPAETUNG:20000,             // so lange nach phaseBis übernimmt ein anderer
 ZEITEN:{intro:2500,wetten:20000,aufloesung:12000,stand:6000}, // ms; Schätzzeit kommt aus einst.zeit
 CODE_ZEICHEN:'ABCDEFGHJKLMNPQRSTUVWXYZ', // ohne I und O; Ziffern (0, 1) kommen gar nicht vor
 MAX_ZAHL:1e21, MAX_ZIFFERN:22, MAX_DEZ:4,
 GEZAEHLT_MAX:50
};

/* ---------- 2. Zahlen ---------- */
const istZahl=v=>typeof v==='number'&&isFinite(v);
const tausender=s=>s.replace(/\B(?=(\d{3})+(?!\d))/g,'.');
/* Zahl im deutschen Format: 1234567.5 → „1.234.567,5“. Jahreszahlen ohne Punkt („1492“). */
function formatZahl(n,opt){
 opt=opt||{};if(!istZahl(n))return '–';
 if(opt.jahr)return String(Math.round(n));
 let dez=opt.dez==null?K.MAX_DEZ:opt.dez;const neg=n<0;const x=Math.abs(n);if(x>=1e15)dez=0;
 const f=Math.pow(10,dez);const r=dez?Math.round(x*f)/f:Math.round(x);
 let [ganz,teil]=r.toFixed(dez).split('.');teil=(teil||'').replace(/0+$/,'');
 return (neg?'−':'')+tausender(ganz)+(teil?','+teil:'');
}
/* Text → Zahl. Versteht „1.234,5“, „1234,5“, „1234.5“, „2,5 Mio“, „3 Mrd.“, „12 Tsd“.
   Punkt mit genau drei Ziffern dahinter = Tausenderpunkt. Liefert null, wenn es keine Zahl ist. */
function parseZahl(t){
 if(typeof t==='number')return istZahl(t)?t:null;
 let s=String(t==null?'':t).trim().toLowerCase().replace(/[\s ']/g,'');if(!s)return null;
 let mult=1;const m=s.match(/(tsd\.?|tausend|k|mio\.?|millionen|million|mrd\.?|milliarden|milliarde)$/);
 if(m){const w=m[0];mult=/^(tsd|tausend|k)/.test(w)?1e3:/^mio|^million/.test(w)?1e6:1e9;s=s.slice(0,-w.length);if(!s)return null}
 s=s.replace(/,$/,'');
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
 else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 if(!/^\d+(\.\d+)?$/.test(s))return null;
 const n=parseFloat(s)*mult;return istZahl(n)?n:null;
}
/* Zahl → Ziffernblock-Text („1500000“, „1,5“). */
const zahlZuRoh=n=>formatZahl(n,{dez:K.MAX_DEZ}).replace(/\./g,'');
/* Ziffernblock: roh = getippter Text (nur Ziffern und höchstens ein Komma).
   taste: '0'–'9', ',', '⌫' (löschen), 'C' (alles weg), 'tsd' / 'mio' / 'mrd' (mal 1000 / 1 Mio. / 1 Mrd.). */
function tippe(roh,taste){
 roh=roh||'';
 if(taste==='C')return '';
 if(taste==='⌫')return roh.slice(0,-1);
 if(taste===',')return roh.includes(',')?roh:(roh||'0')+',';
 if(/^\d$/.test(taste)){
  if(roh==='0')return taste;
  const [g,d]=roh.split(',');
  if(d!==undefined)return d.length>=K.MAX_DEZ?roh:roh+taste;
  return g.length>=K.MAX_ZIFFERN?roh:roh+taste;
 }
 const mult={tsd:1e3,mio:1e6,mrd:1e9}[taste];
 if(mult){const n=parseZahl(roh===''?'1':roh);if(n==null)return roh;const neu=n*mult;if(neu>K.MAX_ZAHL||neu===0)return roh;return zahlZuRoh(neu)}
 return roh;
}
/* Anzeige des getippten Textes mit Tausenderpunkten: „1234567,5“ → „1.234.567,5“. */
function formatEingabe(roh,opt){
 roh=roh||'';if(!roh)return '';
 const [g,d]=roh.split(',');const gg=opt&&opt.jahr?g:tausender(g||'0');
 return gg+(d!==undefined?','+d:'');
}
/* Große Zahlen in Worten: 1390000 → „1,39 Mio.“ (unter 1 Mio. leer). */
function zahlWort(n){
 if(!istZahl(n)||n<1e6)return '';
 const st=[[1e18,'Trillionen'],[1e15,'Billiarden'],[1e12,'Billionen'],[1e9,'Mrd.'],[1e6,'Mio.']];
 for(const [g,w] of st)if(n>=g){const v=n/g;return formatZahl(v,{dez:v<10?2:v<100?1:0})+' '+w}
 return '';
}
/* Zahlenstrahl: Bereich so wählen, dass alle Werte draufpassen. Liegen sie weit
   auseinander (größter / kleinster ≥ 30), wird logarithmisch gezeichnet.
   pos(v) liefert 0 … 1 (links … rechts). */
function skala(werte){
 const w=(werte||[]).filter(istZahl);const k01=x=>Math.max(0,Math.min(1,x));
 if(!w.length)return{log:false,min:0,max:1,pos:()=>.5};
 let min=Math.min(...w),max=Math.max(...w);
 if(min>0&&max/min>=30){let a=Math.log10(min),b=Math.log10(max);const p=(b-a)*.08;a-=p;b+=p;
  return{log:true,min:Math.pow(10,a),max:Math.pow(10,b),pos:v=>k01((Math.log10(Math.max(v,1e-12))-a)/(b-a))}}
 if(max===min){const d=Math.abs(max)*.5||1;min-=d;max+=d}
 const p=(max-min)*.08;const klein=Math.min(...w);min-=p;max+=p;if(klein>=0&&min<0)min=0;
 return{log:false,min,max,pos:v=>k01((v-min)/(max-min))};
}
/* Spuren für die Avatare auf dem Strahl: Wer zu nah am Nachbarn liegt, rutscht eine
   Reihe höher. pos = Liste 0…1, liefert Reihe je Eintrag (0 = unten). */
function spuren(pos,abstand,maxReihen){
 abstand=abstand||.09;maxReihen=maxReihen||4;const ende=[];const out=new Array(pos.length);
 pos.map((p,i)=>[p,i]).sort((a,b)=>a[0]-b[0]).forEach(([p,i])=>{
  let r=ende.findIndex(e=>p-e>=abstand);if(r<0){r=ende.length<maxReihen?ende.length:ende.indexOf(Math.min(...ende))}
  ende[r]=p;out[i]=r});
 return out;
}

/* ---------- 3. Wertung einer Frage ---------- */
const aktuellesJahr=()=>new Date().getFullYear();
/* Abstand einer Schätzung zur Antwort. rel = Abstand im Verhältnis zur Antwort.
   Jahreszahlen (jahr:true): im Verhältnis zur Zeit bis heute (bezugsjahr) –
   „1500“ statt „1492“ ist 8 von 534 Jahren daneben (1,5 %). */
function vergleich(wert,antwort,opt){
 const abstand=Math.abs(wert-antwort);
 const basis=opt&&opt.jahr?Math.max(1,((opt&&opt.bezugsjahr)||aktuellesJahr())-antwort):Math.abs(antwort)||1;
 return{abstand,rel:abstand/basis};
}
const istVolltreffer=(wert,antwort,opt)=>istZahl(wert)&&vergleich(wert,antwort,opt).rel<=K.VOLLTREFFER+1e-9;
const gleich=(a,b)=>Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
/* Rangfolge: wer am nächsten dran ist, ist vorn. Gleich weit weg = gleicher Platz (1, 1, 3 …).
   schaetzungen = {uid: Zahl}. Ohne gültige Zahl kein Platz. */
function rangfolge(schaetzungen,antwort,opt){
 const l=Object.keys(schaetzungen||{}).filter(u=>istZahl(schaetzungen[u])).map(u=>({uid:u,wert:schaetzungen[u],...vergleich(schaetzungen[u],antwort,opt)}));
 l.sort((a,b)=>gleich(a.abstand,b.abstand)?(a.uid<b.uid?-1:a.uid>b.uid?1:0):a.abstand-b.abstand);
 let platz=0;l.forEach((e,i)=>{if(i===0||!gleich(e.abstand,l[i-1].abstand))platz=i+1;e.platz=platz;e.volltreffer=e.rel<=K.VOLLTREFFER+1e-9});
 return l;
}
const wettrundeMoeglich=sch=>new Set(Object.values(sch||{}).filter(istZahl)).size>=2;
/* Wettquoten: Schätzungen nahe an der Mitte aller Schätzungen (Median, logarithmisch)
   sind Favoriten (×2), je weiter außen, desto höher (bis ×5). Gleich weit = gleiche Quote. */
function wettQuoten(sch){
 const werte=Object.values(sch||{}).filter(istZahl);if(!werte.length)return{};
 const lg=v=>Math.log(Math.max(v,1e-6));const s=[...werte].sort((a,b)=>a-b);const m=s.length;
 const med=m%2?lg(s[(m-1)/2]):(lg(s[m/2-1])+lg(s[m/2]))/2;
 const verschieden=[...new Set(werte)];const ab=v=>Math.round(Math.abs(lg(v)-med)*1e9)/1e9;
 const stufen=[...new Set(verschieden.map(ab))].sort((a,b)=>a-b);const G=stufen.length;
 const q={};verschieden.forEach(v=>{const r=stufen.indexOf(ab(v));const x=G<=1?K.QUOTE_MIN:K.QUOTE_MIN+(K.QUOTE_MAX-K.QUOTE_MIN)*r/(G-1);q[v]=Math.round(x*2)/2});
 const out={};for(const u in sch)if(istZahl(sch[u]))out[u]=q[sch[u]];return out;
}
/* Wette prüfen: {auf:uid, chips:1–3}. Nur auf vorhandene Schätzungen. */
function pruefeWette(w,sch){
 if(!w||typeof w.auf!=='string'||!sch||!istZahl(sch[w.auf]))return null;
 const c=Math.round(Number(w.chips));if(!isFinite(c))return null;
 return{auf:w.auf,chips:Math.max(K.CHIPS_MIN,Math.min(K.CHIPS_MAX,c))};
}
/* Komplette Wertung einer Frage.
   o = {schaetzungen:{uid:Zahl}, wetten:{uid:{auf,chips}}, antwort, jahr, finale, bezugsjahr, quoten?}
   Liefert {liste:[{uid,wert,platz,abstand,rel,volltreffer,platzPunkte,bonus,wette,gesamt}], sieger:[uid], quoten, volltreffer, faktor}.
   Platzpunkte + Volltreffer-Bonus + Wettgewinn (richtig: Chips × Quote × 10, falsch: −Chips × 10).
   Im Finale zählt alles doppelt. Keine undefined-Werte (Firestore mag die nicht). */
function wertung(o){
 const sch=o.schaetzungen||{};const rang=rangfolge(sch,o.antwort,o);
 const quoten=o.quoten&&Object.keys(o.quoten).length?o.quoten:wettQuoten(sch);
 const f=o.finale?K.FINALE_FAKTOR:1;const sieger=rang.filter(e=>e.platz===1).map(e=>e.uid);
 const leer=u=>({uid:u,wert:null,platz:null,abstand:null,rel:null,volltreffer:false,platzPunkte:0,bonus:0,wette:null,gesamt:0});
 const erg={};
 rang.forEach(e=>{const pp=e.platz<=K.PLATZ_PUNKTE.length?K.PLATZ_PUNKTE[e.platz-1]:K.REST_PUNKTE;
  erg[e.uid]={...leer(e.uid),wert:e.wert,platz:e.platz,abstand:e.abstand,rel:Math.round(e.rel*1e6)/1e6,volltreffer:e.volltreffer,platzPunkte:pp*f,bonus:(e.volltreffer?K.VOLLTREFFER_BONUS:0)*f}});
 if(wettrundeMoeglich(sch))for(const u of Object.keys(o.wetten||{}).sort()){
  const w=pruefeWette(o.wetten[u],sch);if(!w)continue;const q=quoten[w.auf]||K.QUOTE_MIN;const richtig=sieger.includes(w.auf);
  if(!erg[u])erg[u]=leer(u);
  erg[u].wette={auf:w.auf,chips:w.chips,quote:q,richtig,gewinn:(richtig?Math.round(w.chips*q*K.CHIP_WERT):-w.chips*K.CHIP_WERT)*f};
 }
 const liste=Object.values(erg);liste.forEach(e=>{e.gesamt=e.platzPunkte+e.bonus+(e.wette?e.wette.gewinn:0)});
 liste.sort((a,b)=>(a.platz==null)-(b.platz==null)||(a.platz||0)-(b.platz||0)||b.gesamt-a.gesamt||(a.uid<b.uid?-1:1));
 return{liste,sieger,quoten,volltreffer:rang.some(e=>e.volltreffer),faktor:f};
}
/* Gesamtpunkte fortschreiben. Nie unter 0 (eine verlorene Wette kann nicht ins Minus führen). */
function punkteAddieren(punkte,liste,spieler){
 const p={...(punkte||{})};(spieler||[]).forEach(u=>{if(!istZahl(p[u]))p[u]=0});
 (liste||[]).forEach(e=>{p[e.uid]=Math.max(0,(p[e.uid]||0)+(e.gesamt||0))});return p;
}
/* Pro Spieler mitzählen (für den Spielstand): abgegeben = Fragen mit Schätzung, volltreffer. */
function statsAddieren(stats,liste){
 const s=JSON.parse(JSON.stringify(stats||{}));
 (liste||[]).forEach(e=>{if(e.wert==null)return;const x=s[e.uid]||(s[e.uid]={abgegeben:0,volltreffer:0});x.abgegeben++;if(e.volltreffer)x.volltreffer++});
 return s;
}
/* Rangliste der Gesamtpunkte mit Gleichständen. */
function rangliste(punkte,uids){
 const l=(uids||Object.keys(punkte||{})).map(u=>({uid:u,punkte:(punkte||{})[u]||0})).sort((a,b)=>b.punkte-a.punkte||(a.uid<b.uid?-1:1));
 let platz=0;l.forEach((e,i)=>{if(i===0||e.punkte!==l[i-1].punkte)platz=i+1;e.platz=platz});return l;
}
/* Sieger der Partie: meiste Punkte; Gleichstand oben = 'remis'. */
function sieger(punkte,uids){const l=rangliste(punkte,uids);if(!l.length)return null;return l.length>1&&l[0].punkte===l[1].punkte?'remis':l[0].uid}

/* ---------- 4. Partie-Ablauf ----------
   Phasen im Raum (Feld phase):
     frage       alle tippen verdeckt (aktionen/{uid}); die ersten K.ZEITEN.intro ms
                 zeigt das Handy nur die Kategorie (Einblendung)
     wetten      alle Schätzungen sind offen (schaetzungen, quoten), jeder setzt 1–3 Chips
                 (fällt weg, wenn es weniger als 2 verschiedene Schätzungen gibt)
     aufloesung  Show mit Zahlenstrahl, ergebnis + neue punkte stehen im Raum
     stand       Zwischenstand
   Danach nächste Frage oder status 'fertig'. Abgaben melden die Spieler selbst im
   Raum unter abgabe.{uid} = '<nr>-s' (Schätzung) bzw. '<nr>-w' (Wette). */
const aktive=R=>(R&&R.players||[]).filter(p=>!(R.weg||[]).includes(p));
const zeiten=R=>({...K.ZEITEN,frage:((R&&R.einst&&R.einst.zeit)||30)*1000});
function alleAbgegeben(R,art){const a=aktive(R);return a.length>0&&a.every(p=>((R.abgabe||{})[p])===R.nr+'-'+art)}
function startPatch(R,fragenIds,jetzt){
 const punkte={};R.players.forEach(p=>punkte[p]=0);const z=zeiten(R);
 return{status:'laeuft',leiter:R.leiter||R.host,fragen:fragenIds,nr:0,phase:'frage',phaseAb:jetzt,phaseBis:jetzt+z.intro+z.frage,
  punkte,stats:{},abgabe:{},schaetzungen:{},quoten:{},ergebnis:null,winner:null};
}
/* Ist die aktuelle Phase vorbei? weiter = Spielleitung hat „Weiter“ gedrückt (nur Auflösung/Zwischenstand). */
function phaseFaellig(R,jetzt,weiter){
 if(!R||R.status!=='laeuft')return false;
 if(weiter&&(R.phase==='aufloesung'||R.phase==='stand'))return true;
 if(jetzt>R.phaseBis)return true;
 if(R.phase==='frage')return alleAbgegeben(R,'s');
 if(R.phase==='wetten')return alleAbgegeben(R,'w');
 return false;
}
const brauchtAktionen=R=>R&&(R.phase==='frage'||R.phase==='wetten');
/* Aus allen aktionen-Dokumenten die gültigen dieser Frage herauslesen. */
function schaetzungenAus(aktionen,R){const s={};for(const u in aktionen||{}){const a=aktionen[u];if(a&&a.nr===R.nr&&istZahl(a.wert)&&R.players.includes(u))s[u]=a.wert}return s}
function wettenAus(aktionen,R){const w={};for(const u in aktionen||{}){const a=aktionen[u];if(a&&a.wnr===R.nr&&typeof a.auf==='string'&&R.players.includes(u))w[u]={auf:a.auf,chips:a.chips}}return w}
/* Nächster Schritt der Spielleitung. o = {aktionen, frage:{antwort,jahr}, bezugsjahr}.
   Liefert das Änderungs-Objekt fürs Raum-Dokument (oder null). */
function regieSchritt(R,jetzt,o){
 o=o||{};const z=zeiten(R);
 const aufloesen=(sch,wetten)=>{
  const finale=R.nr===R.fragen.length-1;
  const w=wertung({schaetzungen:sch,wetten,antwort:o.frage.antwort,jahr:!!o.frage.jahr,finale,bezugsjahr:o.bezugsjahr,quoten:R.phase==='wetten'?R.quoten:null});
  return{phase:'aufloesung',phaseAb:jetzt,phaseBis:jetzt+z.aufloesung,schaetzungen:sch,
   ergebnis:{nr:R.nr,liste:w.liste,sieger:w.sieger,volltreffer:w.volltreffer,faktor:w.faktor},
   punkte:punkteAddieren(R.punkte,w.liste,R.players),stats:statsAddieren(R.stats,w.liste)};
 };
 switch(R.phase){
  case 'frage':{const sch=schaetzungenAus(o.aktionen,R);
   if(wettrundeMoeglich(sch))return{phase:'wetten',phaseAb:jetzt,phaseBis:jetzt+z.wetten,schaetzungen:sch,quoten:wettQuoten(sch)};
   return aufloesen(sch,{})}
  case 'wetten':return aufloesen(R.schaetzungen||{},wettenAus(o.aktionen,R));
  case 'aufloesung':return{phase:'stand',phaseAb:jetzt,phaseBis:jetzt+z.stand};
  case 'stand':
   if(R.nr+1>=R.fragen.length)return{status:'fertig',phase:'ende',phaseBis:0,winner:sieger(R.punkte,aktive(R))};
   return{nr:R.nr+1,phase:'frage',phaseAb:jetzt,phaseBis:jetzt+z.intro+z.frage,schaetzungen:{},quoten:{},ergebnis:null};
 }
 return null;
}

/* ---------- 5. Spielleitung ----------
   Wer soll leiten? Die bisherige Leitung – außer sie ist gegangen (weg) oder seit
   20 s überfällig (phaseBis + 20 s vorbei). Dann der erste aktive Spieler. */
function leiterSoll(R,jetzt){
 const akt=aktive(R);if(!akt.length)return null;const l=R.leiter||R.host;
 if(!akt.includes(l))return akt[0];
 if(R.status==='laeuft'&&R.phaseBis&&jetzt>R.phaseBis+K.LEITER_VERSPAETUNG){const andere=akt.filter(p=>p!==l);if(andere.length)return andere[0]}
 return l;
}
/* Änderung, mit der uid die Leitung übernimmt (oder null, wenn er nicht dran ist).
   phaseBis wird auf „jetzt“ gezogen, damit nicht gleich der Nächste übernimmt. */
function leiterUebernahme(R,uid,jetzt){
 if(leiterSoll(R,jetzt)!==uid||(R.leiter||R.host)===uid)return null;
 const p={leiter:uid};if(R.status==='laeuft')p.phaseBis=Math.min(R.phaseBis||jetzt,jetzt);return p;
}

/* ---------- 6. Speichern ---------- */
const neuStand=()=>({punkte:0,muenzen:0,siege:0,spiele:0,volltreffer:0,fragen:0,rekord:0,soloRunden:0,bestePartie:0,gezaehlt:[]});
const hubPunkte=p=>Math.min(K.HUB_MAX,K.HUB_MIN+Math.round(Math.max(0,p||0)/K.HUB_TEILER));
/* Live-Partie genau einmal verbuchen. Liefert {stand, erg} oder null (schon gezählt / nicht fertig / allein). */
function verbuchen(stand,R,uid){
 if(!R||R.status!=='fertig'||!Array.isArray(R.players)||!R.players.includes(uid)||R.players.length<2)return null;
 const st={...neuStand(),...(stand||{})};st.gezaehlt=[...(st.gezaehlt||[])];
 if(st.gezaehlt.includes(R.id))return null;
 const meine=(R.punkte||{})[uid]||0;const sieg=R.winner===uid;const coins=sieg?K.MUENZEN.sieg:K.MUENZEN.sonst;const hub=hubPunkte(meine);
 const s=(R.stats||{})[uid]||{};
 st.spiele++;if(sieg)st.siege++;st.punkte+=hub;st.muenzen+=coins;st.volltreffer+=s.volltreffer||0;st.fragen+=s.abgegeben||0;
 st.bestePartie=Math.max(st.bestePartie||0,meine);st.gezaehlt=[...st.gezaehlt,R.id].slice(-K.GEZAEHLT_MAX);
 return{stand:st,erg:{hub,coins,sieg,punkte:meine}};
}
/* Solo-Training: 0–100 Punkte je Frage nach dem Abstand (logarithmisch).
   Volltreffer = 100, doppelt/halb so viel ≈ 70, Faktor 10 daneben = 0.
   Jahreszahlen zählen als „Jahre bis heute“. */
function soloPunkte(wert,antwort,opt){
 if(!istZahl(wert))return 0;if(istVolltreffer(wert,antwort,opt))return K.SOLO_MAX;
 let a=antwort,s=wert;
 if(opt&&opt.jahr){const b=(opt.bezugsjahr)||aktuellesJahr();a=Math.max(1,b-antwort);s=Math.max(.5,b-wert)}
 const f=Math.abs(Math.log10(Math.max(s,1e-9)/Math.max(a,1e-9)));
 return Math.max(0,Math.min(K.SOLO_MAX-1,Math.round(K.SOLO_MAX*(1-f))));
}
/* Solo-Runde verbuchen: liste = [{punkte, volltreffer}]. Keine Hub-Punkte, keine Münzen. */
function soloVerbuchen(stand,liste){
 const st={...neuStand(),...(stand||{})};const summe=(liste||[]).reduce((a,e)=>a+(e.punkte||0),0);
 const neu=summe>(st.rekord||0);st.rekord=Math.max(st.rekord||0,summe);st.soloRunden=(st.soloRunden||0)+1;
 st.fragen+=(liste||[]).length;st.volltreffer+=(liste||[]).filter(e=>e.volltreffer).length;
 return{stand:st,summe,neuerRekord:neu};
}

/* ---------- 7. Hilfen ---------- */
function mischen(arr,zufall){zufall=zufall||Math.random;const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function neuerCode(zufall){zufall=zufall||Math.random;let c='';for(let i=0;i<4;i++)c+=K.CODE_ZEICHEN[Math.floor(zufall()*K.CODE_ZEICHEN.length)];return c}
/* Fragen für eine Partie: nur gewählte Kategorien, reihum gemischt (nie zweimal dieselbe
   Kategorie hintereinander, solange es mehrere gibt), kürzlich gespielte (vermeiden) zuletzt. */
function waehleFragen(alle,kats,anzahl,zufall,vermeiden){
 const v=new Set(vermeiden||[]);const pool=(alle||[]).filter(f=>!kats||!kats.length||kats.includes(f.kat));
 /* reihum aus den Kategorien ziehen; erst alle frischen Fragen, dann (falls nötig) die kürzlich gespielten */
 const ziehe=(liste,out)=>{const proKat={};liste.forEach(f=>(proKat[f.kat]=proKat[f.kat]||[]).push(f));const kl=mischen(Object.keys(proKat),zufall);let i=0;
  while(out.length<anzahl&&kl.some(k=>proKat[k].length)){const k=kl[i++%kl.length];if(proKat[k].length)out.push(proKat[k].shift())}};
 const out=[];ziehe(mischen(pool.filter(f=>!v.has(f.id)),zufall),out);ziehe(mischen(pool.filter(f=>v.has(f.id)),zufall),out);
 return out.map(f=>f.id);
}
/* Avatar aus einem Namen (Ein-Handy-Modus): immer derselbe für denselben Namen. */
function namensZahl(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0}return h}

const L={K,istZahl,formatZahl,parseZahl,tippe,formatEingabe,zahlZuRoh,zahlWort,skala,spuren,
 vergleich,istVolltreffer,rangfolge,wettrundeMoeglich,wettQuoten,pruefeWette,wertung,punkteAddieren,statsAddieren,rangliste,sieger,
 aktive,zeiten,alleAbgegeben,startPatch,phaseFaellig,brauchtAktionen,schaetzungenAus,wettenAus,regieSchritt,
 leiterSoll,leiterUebernahme,neuStand,hubPunkte,verbuchen,soloPunkte,soloVerbuchen,
 mischen,neuerCode,waehleFragen,namensZahl};
if(typeof module!=='undefined'&&module.exports)module.exports=L;else root.SCHAETZ_LOGIK=L;
})(this);
