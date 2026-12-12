/* ==========================================================================
   CASINOCLASH · SPIELAUTOMAT (casinoclash/spiele/automat.js)
   --------------------------------------------------------------------------
   Großer Video-Automat: 5 Walzen × 3 Reihen, 10 Gewinnlinien, ein Symbol, das
   gleichzeitig WILD (ersetzt alles) und STREU-Symbol (zählt überall) ist,
   Freispiele und ein freiwilliges Risiko-Spiel. Läuft im VOLLBILD
   (def.vollbild = true → index.html macht die Platte so hoch wie die Halle).
   Drei Themen (station.thema), jedes mit eigenem Charakter:
     'frucht'  Fruchtgold  – ruhig:  oft kleine Gewinne. Freispiele: alle Gewinne ×2.
                             Wild = Glücksmünze.
     'gold'    Goldrausch  – mittel: Freispiele mit einem zufälligen SONDERSYMBOL,
                             das sich über ganze Walzen ausbreitet und auf allen
                             10 Linien zahlt. Wild = Schatzkarte.
     'weltall' Sternenfall – wild:   seltener, aber groß. In den Freispielen kommen
                             mehr Portale, jedes mit ×2/×3/×5 (Faktoren einer
                             Linie werden multipliziert, höchstens ×10).
                             Wild = Sternenportal.
   Alle Symbole sind selbst gezeichnet (Canvas-Pfade), keine Bilder, keine Emojis.
   Vertrag: docs/casinoclash-schnittstellen.md, Abschnitt 3.

   BEDIENUNG (alles mit dem Daumen unten)
     Einsatz-Chip wählen → DREHEN (oder Leertaste). Tippen auf die Walzen stoppt
     sie sofort (das Ergebnis steht beim Start schon fest) und beschleunigt auch
     Gewinn-Anzeigen und Freispiele.
     AUTO: 10 / 25 / 50 / ∞ / „bis Freispiele“ – stoppt bei Tipp auf STOPP,
           bei Rundenende, wenn die Chips nicht mehr reichen und (Wahl) bei Freispielen.
     TURBO: schnellere Walzen und kürzere Anzeigen (wird gemerkt).
     GEWINNE: Gewinntabelle mit Bildern, Beträge für den gewählten Einsatz.
     RISIKO (freiwillig, nur nach einem Gewinn ohne Auto): Rot oder Schwarz
           tippen – richtig = doppelt, falsch = weg. Höchstens 5×. NEHMEN bucht.
           Wer DREHEN tippt oder 10 s nichts tut, nimmt automatisch.
     ✕ Aufstehen oben rechts schließt (offene Gewinne werden sofort gebucht).

   REGELN
     Linieneinsatz = Einsatz ÷ 10, alle 10 Linien spielen immer.
     Linie: gleiche Symbole von links (Walze 1) ohne Lücke; WILD zählt als jedes
       Symbol. Nur Wilds auf einer Linie zählen wie das Top-Symbol.
       Auszahlung = PAY[symbol][anzahl−2] Linieneinsätze (2er nur, wo eingetragen).
     Streu (= Wild) irgendwo: 3/4/5 → STREU[n] × Einsatz und 10 Freispiele.
       In den Freispielen: 3+ Streu → +10 weitere (höchstens MAX_FREI insgesamt).
     Freispiele kosten nichts und laufen automatisch mit demselben Einsatz.
     Höchstgewinn je Dreh (inkl. aller Freispiele) = MAX_QUOTE × Einsatz (1000×).
     extra: {freispiele:true} wenn Freispiele ausgelöst wurden,
            {jackpot:true} ab JACKPOT_AB × Einsatz (200×), faktor = gewinn ÷ einsatz,
            risiko = Anzahl Risiko-Runden (nur wenn gespielt).

   EIN ZUG JE DREH – AUCH MIT FREISPIELEN UND RISIKO
     DREHEN → setzen(einsatz) einmal. Das GANZE Ergebnis (Basisdreh + komplette
     Freispiel-Serie) wird sofort mit opt.zufall ausgerechnet (drehen()), die
     Animation spielt es nur ab. zug.fertig(gesamt, extra) kommt genau einmal:
     nach der Anzeige, nach NEHMEN/verlorenem Risiko – oder sofort bei
     schliessen()/rundenende() mit dem schon bekannten Betrag.
     Die Logik steckt in neuerZug() (ohne DOM) und wird im Test direkt geprüft.

   ZUFALL / QUOTE
     Jede der 15 Zellen wird unabhängig gewichtet gezogen (Gewichte unten).
     Dadurch lässt sich die Quote EXAKT ausrechnen (_quote(thema)):
       Linien (alle 9^5 Kombinationen einer Linie) + Streu (Binomial über 15 Zellen)
       + P(Freispiele) × erwartete Anzahl Freispiele × Wert je Freispiel.
     Ziel (Maximilian: „bessere Chancen als normal“): 101–104 % je Thema.
       exakt: Fruchtgold 102,5 %  Goldrausch 102,5 %  Sternenfall 103,2 %
       Freispiele etwa alle 78 / 105 / 92 Drehungen,
       Treffer (Basisdreh gewinnt etwas) ≈ 47 % / 35 % / 40 %.
     Die 1-Mio.-Simulation liegt etwas darunter, weil der 1000×-Deckel greift.

   SO FÜGST DU EIN THEMA HINZU
     1. In THEMEN einen Eintrag anlegen: name, titel, volatil 1–3, farben
        [neon, akzent], walze ('hell'|'creme'|'dunkel'), korpus [oben, unten],
        wild (Symbol-id), wildGewicht, streu [0,0,0,3er,4er,5er] (× Einsatz),
        frei {art:'doppelt', faktor} | {art:'ausbreiten'} | {art:'multi',
        wildGewicht} plus text (Kurzbeschreibung), symbole [[id, gewicht,
        [2er,3er,4er,5er]]] (Linieneinsätze, günstig → teuer).
     2. Für neue Symbol-ids eine Zeichnung in SYMBOLE und eine Leuchtfarbe in
        SYM_FARBE ergänzen.
     3. node casinoclash/spiele/spiele.test.js – der Test prüft Quote (101–104 %),
        Freispiel-Häufigkeit (alle 60–120 Drehs) und Trefferquote (≥ 33 %).
        Faustregeln: wildGewicht steuert die Freispiel-Häufigkeit (≈ hoch 3!),
        Auszahlungen verschieben die Quote fast linear.
     4. In karte.js einer Station thema:'<neu>' geben.

   SO FÜGST DU EIN SYMBOL HINZU
     1. SYMBOLE.<id> = (c, s) => { … }   zeichnet in ein Quadrat der Kante s
        (Mitte s/2, ca. 10 % Rand lassen). Bausteine: kugel, glanz, blatt,
        umriss, band (Schriftband „WILD“).
     2. SYM_FARBE.<id> = 'r,g,b' (Leuchten bei Gewinn).
     3. Im Thema in symbole eintragen [id, gewicht, [2er,3er,4er,5er]] und die
        Quote mit dem Test nachstellen.
   ========================================================================== */
(function(root){
'use strict';
const CC=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.CCSpiele;
const H=CC.helfer;

/* ======================= QUOTEN-TABELLE ===========================
   symbole: [id, gewicht je Zelle, [2er, 3er, 4er, 5er] in Linieneinsätzen]
   streu:   Auszahlung für 0…5 Streu-Symbole irgendwo, × GESAMT-Einsatz
   ================================================================== */
const THEMEN={
  frucht:{name:'Fruchtgold',titel:'FRUCHTGOLD',volatil:1,farben:['#FF3D7F','#FFB23D'],walze:'hell',korpus:['#4A0F3A','#1A0520'],
    wild:'muenze',wildGewicht:2.4,streu:[0,0,0,3,15,150],
    frei:{art:'doppelt',faktor:2,text:'Alle Gewinne ×2'},
    symbole:[['kirsche',14,[2,5,15,50]],['zitrone',14,[0,5,15,60]],['pflaume',13,[0,6,20,75]],['traube',10,[0,10,30,100]],
             ['melone',8,[0,15,50,200]],['glocke',6,[0,25,100,400]],['sieben',4,[5,50,250,2000]]]},
  gold:{name:'Goldrausch',titel:'GOLDRAUSCH',volatil:2,farben:['#FFC93D','#B8730A'],walze:'creme',korpus:['#2A1C06','#120A00'],
    wild:'karte',wildGewicht:1.9,streu:[0,0,0,2,20,200],
    frei:{art:'ausbreiten',text:'Sondersymbol breitet sich aus'},
    symbole:[['klee',14,[0,4,11,58]],['hufeisen',13,[0,4,11,58]],['glocke',11,[0,5,17,75]],['barren',9,[0,6,24,100]],
             ['lore',6,[0,16,55,275]],['diamant',5,[0,22,80,450]],['krone',3,[3,55,275,2500]]]},
  weltall:{name:'Sternenfall',titel:'STERNENFALL',volatil:3,farben:['#3DE0FF','#9B4DFF'],walze:'dunkel',korpus:['#1A1450','#07051C'],
    wild:'portal',wildGewicht:1.9,streu:[0,0,0,2,20,200],
    frei:{art:'multi',wildGewicht:3.05,text:'Mehr Portale mit ×2 · ×3 · ×5'},
    symbole:[['mond',14,[0,3,10,50]],['planet',13,[0,3,10,50]],['stern',11,[0,5,15,60]],['rakete',8,[0,8,25,100]],
             ['ufo',6,[0,10,50,250]],['kristall',4,[2,20,100,500]],['sieben7',2,[5,50,500,2500]]]}
};
/* Gewinnlinien: Reihe je Walze (0 oben, 1 Mitte, 2 unten) */
const LINIEN=[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[1,0,0,0,1],[1,2,2,2,1],[0,0,1,2,2],[2,2,1,0,0],[1,0,1,2,1]];
const LINIEN_FARBE=['#FFE14D','#FF4FA0','#45E6FF','#7CFF6B','#FF8A3D','#C77DFF','#FF5A5A','#4DFFD2','#FFB0E0','#9DB7FF'];
const ANZ_LINIEN=LINIEN.length,WALZEN=5,REIHEN=3;
const FREI_START=10,FREI_NACH=10,MAX_FREI=100;     // Freispiele: Start, Nachschlag, Obergrenze
const MULTI=[[2,6],[3,3],[5,1]],MULTI_DECKEL=10;    // Sternenfall: Faktor eines Portals [wert, gewicht]
const MAX_QUOTE=1000,JACKPOT_AB=200,RISIKO_MAX=5;

/* Vorberechnet je Thema */
for(const k in THEMEN){const T=THEMEN[k];T.id=k;
  T.ids=T.symbole.map(s=>s[0]);T.pay={};T.symbole.forEach(s=>T.pay[s[0]]=s[2]);
  T.top=T.ids.reduce((a,b)=>T.pay[b][3]>T.pay[a][3]?b:a);
  T.alle=T.ids.concat([T.wild]);
  T.gew=T.symbole.map(s=>s[1]).concat([T.wildGewicht]);
  T.gewFrei=T.symbole.map(s=>s[1]).concat([T.frei.wildGewicht||T.wildGewicht])}
const themaVon=x=>THEMEN[(x&&x.thema)||x]||THEMEN.frucht;
const MULTI_GEW=MULTI.map(x=>x[1]);

/* ---------- Regeln (rein, ohne DOM) ---------- */
/* Raster R = {g:[walze][reihe] → symbol-id, m:[walze][reihe] → Portal-Faktor (sonst 1)} */
function ziehen(rng,T,frei){
  const gw=frei?T.gewFrei:T.gew,multi=frei&&T.frei.art==='multi';const g=[],m=[];
  for(let w=0;w<WALZEN;w++){g.push([]);m.push([]);
    for(let r=0;r<REIHEN;r++){const id=T.alle[H.gewichtet(rng,gw)];g[w].push(id);m[w].push(multi&&id===T.wild?MULTI[H.gewichtet(rng,MULTI_GEW)][0]:1)}}
  return {g,m};
}
/* Eine Linie (5 Symbol-ids) → {sym, n, wert} | null */
function linie(T,z){
  const W=T.wild;let nW=0;while(nW<WALZEN&&z[nW]===W)nW++;let best=null;
  if(nW<WALZEN){const s=z[nW];let n=nW+1;while(n<WALZEN&&(z[n]===s||z[n]===W))n++;const p=n>=2?T.pay[s][n-2]:0;if(p)best={sym:s,n,wert:p}}
  if(nW>=2){const p=T.pay[T.top][nW-2];if(p&&(!best||p>best.wert))best={sym:T.top,n:nW,wert:p}}
  return best;
}
/* Ein Dreh auswerten. einh = Linieneinsätze (Streu schon ×10 umgerechnet).
   → {einh, linien:[{l,sym,n,wert,mul,zellen}], streu:{n,zellen,wert}, aus:{sym,walzen,wert}|null, frei} */
function bewerten(T,R,frei,sonder){
  const g=R.g,m=R.m;let einh=0;const linien=[];
  LINIEN.forEach((L,l)=>{const z=L.map((r,w)=>g[w][r]);const b=linie(T,z);if(!b)return;
    let mul=1;for(let w=0;w<b.n;w++)if(z[w]===T.wild)mul*=m[w][L[w]];mul=Math.min(mul,MULTI_DECKEL);
    const wert=b.wert*mul;einh+=wert;linien.push({l,sym:b.sym,n:b.n,wert,mul,zellen:L.slice(0,b.n).map((r,w)=>[w,r])})});
  const sz=[];for(let w=0;w<WALZEN;w++)for(let r=0;r<REIHEN;r++)if(g[w][r]===T.wild)sz.push([w,r]);
  const sw=(T.streu[Math.min(sz.length,5)]||0)*ANZ_LINIEN;einh+=sw;
  let aus=null;
  if(frei&&sonder){const walzen=[];for(let w=0;w<WALZEN;w++)if(g[w].indexOf(sonder)>=0)walzen.push(w);
    const k=walzen.length,p=k>=3?T.pay[sonder][k-2]:0;if(p){aus={sym:sonder,walzen,wert:p*ANZ_LINIEN};einh+=p*ANZ_LINIEN}}
  const faktor=frei&&T.frei.art==='doppelt'?T.frei.faktor:1;
  return {einh:einh*faktor,faktor,linien,streu:{n:sz.length,zellen:sz,wert:sw},aus,frei:sz.length>=3};
}
/* Kompletter Dreh inkl. Freispiel-Serie – NUR rng. → {R, b, serie|null, einh (gedeckelt)} */
function drehen(rng,T){
  const R=ziehen(rng,T,false),b=bewerten(T,R,false,null);let einh=b.einh,serie=null;
  if(b.frei){
    serie={sonder:T.frei.art==='ausbreiten'?T.ids[Math.floor(rng()*T.ids.length)]:null,spiele:[],einh:0,anzahl:FREI_START};
    for(let i=0;i<serie.anzahl;i++){const Rf=ziehen(rng,T,true),e=bewerten(T,Rf,true,serie.sonder);
      if(e.frei&&serie.anzahl<MAX_FREI){serie.anzahl=Math.min(MAX_FREI,serie.anzahl+FREI_NACH);e.nach=true}
      serie.spiele.push({R:Rf,e});serie.einh+=e.einh}
    einh+=serie.einh;
  }
  return {R,b,serie,einh:Math.min(einh,MAX_QUOTE*ANZ_LINIEN)};
}
const chipsAus=(einsatz,einh)=>Math.round(einsatz*einh/ANZ_LINIEN);
function extraVon(einsatz,betrag,d,risiko){
  const x={};if(betrag>0)x.faktor=Math.round(betrag/einsatz*100)/100;
  if(d.serie){x.freispiele=true;x.anzahlFrei=d.serie.anzahl}
  if(betrag>=JACKPOT_AB*einsatz)x.jackpot=true;
  if(risiko)x.risiko=risiko;
  return x;
}
function simulieren(rng,einsatz,wahl){
  const T=themaVon(wahl),d=drehen(rng,T),gewinn=chipsAus(einsatz,d.einh);
  return {gewinn,extra:extraVon(einsatz,gewinn,d,0)};
}

/* ---------- Ein Zug (Kasse ohne DOM; die Platte und der Test benutzen sie) ----------
   setzen(einsatz, info) → {ende(gewinn, extra)} | null   (P.setzen bzw. Test-Attrappe)
   → D = {d, einsatz, gewinn, betrag, offen, stufe, risikoMoeglich(), risiko(rot) → {karte, ok}, nehmen()}
   nehmen() bucht GENAU einmal (weitere Aufrufe tun nichts). */
function neuerZug(T,einsatz,setzen,rng){
  const z=setzen(einsatz,{spiel:'automat',thema:T.id});if(!z)return null;
  const d=drehen(rng,T),gewinn=chipsAus(einsatz,d.einh);
  const D={d,einsatz,gewinn,betrag:gewinn,offen:true,stufe:0,karten:[],
    risikoMoeglich:()=>D.offen&&D.betrag>0&&D.stufe<RISIKO_MAX&&D.betrag*2<=einsatz*MAX_QUOTE,
    risiko(rot){
      if(!D.risikoMoeglich())return null;
      const istRot=rng()<.5,karte={rot:istRot,farbe:istRot?(rng()<.5?'herz':'karo'):(rng()<.5?'pik':'kreuz')};
      D.karten.push(karte);D.stufe++;const ok=istRot===!!rot;
      if(ok)D.betrag*=2;else{D.betrag=0;D.nehmen()}
      return {karte,ok};
    },
    nehmen(){if(!D.offen)return;D.offen=false;z.ende(D.betrag,extraVon(einsatz,D.betrag,d,D.stufe))}};
  return D;
}

/* ---------- Exakte Quote (ohne 1000×-Deckel) ---------- */
function binom(n,k){let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r}
const MULTI_E=(()=>{const S=MULTI_GEW.reduce((a,b)=>a+b,0),E=[];
  for(let j=0;j<=WALZEN;j++){let e=0;const rek=(i,p,prod)=>{if(i===j){e+=p*Math.min(prod,MULTI_DECKEL);return}for(const [m,w] of MULTI)rek(i+1,p*w/S,prod*m)};rek(0,1,1);E.push(e)}
  return E})();
function quote(thema){
  const T=THEMEN[thema];
  /* Erwartung einer Linie (in Einsätzen: 10 Linien × Linieneinsatz ÷ 10) */
  const lin=(gw,multi)=>{const S=gw.reduce((a,b)=>a+b,0),q=gw.map(x=>x/S),N=T.alle.length,z=[0,0,0,0,0];let E=0;
    for(let a=0;a<N;a++)for(let b=0;b<N;b++)for(let c=0;c<N;c++)for(let d=0;d<N;d++)for(let e=0;e<N;e++){
      z[0]=T.alle[a];z[1]=T.alle[b];z[2]=T.alle[c];z[3]=T.alle[d];z[4]=T.alle[e];const r=linie(T,z);if(!r)continue;
      let j=0;if(multi)for(let w=0;w<r.n;w++)if(z[w]===T.wild)j++;
      E+=q[a]*q[b]*q[c]*q[d]*q[e]*r.wert*MULTI_E[j]}
    return E};
  const streu=gw=>{const S=gw.reduce((a,b)=>a+b,0),q=gw[gw.length-1]/S;let E=0,pT=0;
    for(let n=0;n<=15;n++){const p=binom(15,n)*Math.pow(q,n)*Math.pow(1-q,15-n);E+=p*(T.streu[Math.min(n,5)]||0);if(n>=3)pT+=p}return {E,pT}};
  const lb=lin(T.gew,false),sb=streu(T.gew),sf=streu(T.gewFrei);let fs;
  if(T.frei.art==='doppelt')fs=T.frei.faktor*(lin(T.gewFrei,false)+sf.E);
  else if(T.frei.art==='multi')fs=lin(T.gewFrei,true)+sf.E;
  else{const S=T.gewFrei.reduce((a,b)=>a+b,0);let ea=0;
    for(const [id,w] of T.symbole){const r=1-Math.pow(1-w/S,3);for(let k=3;k<=5;k++)ea+=binom(5,k)*Math.pow(r,k)*Math.pow(1-r,5-k)*T.pay[id][k-2]/T.ids.length}
    fs=lin(T.gewFrei,false)+sf.E+ea}
  const anzahl=FREI_START/(1-FREI_NACH*sf.pT);
  return {quote:lb+sb.E+sb.pT*anzahl*fs,linien:lb,streu:sb.E,freispiele:sb.pT*anzahl*fs,freiAlle:1/sb.pT,freiAnzahl:anzahl,jeSerie:anzahl*fs};
}

/* ======================= SYMBOLE (selbst gezeichnet) ======================= */
const SYMBOLE={};
function glanz(c,x,y,r,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,'+(a||.85)+')');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function kugel(c,x,y,r,hell,mittel,dunkel){const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,hell);g.addColorStop(.45,mittel);g.addColorStop(1,dunkel);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function blatt(c,x,y,l,w,winkel,f1,f2){c.save();c.translate(x,y);c.rotate(winkel);const g=c.createLinearGradient(0,-w,0,w);g.addColorStop(0,f1);g.addColorStop(1,f2);c.fillStyle=g;
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,-w,l,0);c.quadraticCurveTo(l*.5,w,0,0);c.fill();c.strokeStyle='rgba(0,60,0,.35)';c.lineWidth=Math.max(1,l*.03);c.beginPath();c.moveTo(0,0);c.lineTo(l*.9,0);c.stroke();c.restore()}
function umriss(c,s){c.lineJoin='round';c.lineWidth=Math.max(1.5,s*.035);c.strokeStyle='rgba(30,10,20,.55)';c.stroke()}

SYMBOLE.kirsche=(c,s)=>{
  c.lineCap='round';c.strokeStyle='#3E7A1E';c.lineWidth=s*.045;
  c.beginPath();c.moveTo(s*.33,s*.62);c.quadraticCurveTo(s*.42,s*.3,s*.6,s*.16);c.stroke();
  c.beginPath();c.moveTo(s*.68,s*.66);c.quadraticCurveTo(s*.66,s*.36,s*.6,s*.16);c.stroke();
  blatt(c,s*.6,s*.17,s*.3,s*.1,-.35,'#8BE04A','#2F8A1E');
  for(const [x,y] of [[.32,.68],[.68,.71]]){c.beginPath();c.arc(s*x,s*y,s*.19,0,7);umriss(c,s);kugel(c,s*x,s*y,s*.19,'#FF9AA8','#E3122E','#6E0010');glanz(c,s*(x-.07),s*(y-.08),s*.07,.9)}
};
SYMBOLE.zitrone=(c,s)=>{
  c.save();c.translate(s/2,s*.52);c.rotate(-.35);
  c.beginPath();c.moveTo(-s*.4,0);c.quadraticCurveTo(-s*.36,-s*.3,0,-s*.3);c.quadraticCurveTo(s*.36,-s*.3,s*.4,0);c.quadraticCurveTo(s*.36,s*.3,0,s*.3);c.quadraticCurveTo(-s*.36,s*.3,-s*.4,0);c.closePath();
  umriss(c,s);const g=c.createRadialGradient(-s*.12,-s*.12,s*.02,0,0,s*.42);g.addColorStop(0,'#FFFBC0');g.addColorStop(.4,'#FFE23A');g.addColorStop(1,'#C98F00');c.fillStyle=g;c.fill();
  c.fillStyle='rgba(160,110,0,.25)';for(let i=0;i<14;i++){const a=i*2.4,r=(i%5)*.05+.06;c.beginPath();c.arc(Math.cos(a)*s*r*1.4,Math.sin(a)*s*r*.8,s*.012,0,7);c.fill()}
  glanz(c,-s*.12,-s*.13,s*.1,.8);c.restore();
  blatt(c,s*.68,s*.28,s*.22,s*.08,-.9,'#9BE45A','#3B8E22');
};
SYMBOLE.pflaume=(c,s)=>{
  c.beginPath();c.ellipse(s/2,s*.56,s*.3,s*.34,.15,0,7);umriss(c,s);
  const g=c.createRadialGradient(s*.4,s*.42,s*.03,s/2,s*.56,s*.38);g.addColorStop(0,'#E3A0FF');g.addColorStop(.4,'#8A2BD0');g.addColorStop(1,'#33074F');c.fillStyle=g;c.fill();
  c.strokeStyle='rgba(30,0,50,.35)';c.lineWidth=s*.02;c.beginPath();c.moveTo(s*.52,s*.26);c.quadraticCurveTo(s*.6,s*.56,s*.5,s*.88);c.stroke();
  glanz(c,s*.38,s*.42,s*.09,.75);
  c.strokeStyle='#5A3A1A';c.lineWidth=s*.035;c.lineCap='round';c.beginPath();c.moveTo(s*.52,s*.25);c.lineTo(s*.56,s*.12);c.stroke();
  blatt(c,s*.56,s*.15,s*.24,s*.08,-.4,'#8BE04A','#2F8A1E');
};
SYMBOLE.traube=(c,s)=>{
  const P=[[.5,.86],[.4,.72],[.6,.72],[.3,.58],[.5,.58],[.7,.58],[.36,.44],[.56,.44],[.46,.32],[.66,.42]];
  for(const [x,y] of P){c.beginPath();c.arc(s*x,s*y,s*.1,0,7);c.strokeStyle='rgba(20,0,40,.6)';c.lineWidth=s*.02;c.stroke();kugel(c,s*x,s*y,s*.1,'#D8B8FF','#6B2FC8','#26085A');glanz(c,s*(x-.035),s*(y-.035),s*.035,.85)}
  c.strokeStyle='#5A3A1A';c.lineWidth=s*.035;c.lineCap='round';c.beginPath();c.moveTo(s*.5,s*.24);c.quadraticCurveTo(s*.52,s*.14,s*.62,s*.1);c.stroke();
  blatt(c,s*.5,s*.22,s*.3,s*.11,-2.6,'#8BE04A','#2F8A1E');
};
SYMBOLE.melone=(c,s)=>{
  c.save();c.translate(s/2,s*.4);
  c.beginPath();c.arc(0,0,s*.42,.05*Math.PI,.95*Math.PI);c.closePath();umriss(c,s);c.fillStyle='#2D8F2E';c.fill();
  c.beginPath();c.arc(0,0,s*.38,.06*Math.PI,.94*Math.PI);c.closePath();c.fillStyle='#E9F7C8';c.fill();
  c.beginPath();c.arc(0,0,s*.34,.07*Math.PI,.93*Math.PI);c.closePath();const g=c.createRadialGradient(0,0,s*.05,0,0,s*.34);g.addColorStop(0,'#FF8C8C');g.addColorStop(1,'#E2203A');c.fillStyle=g;c.fill();
  c.fillStyle='#1A0A0A';for(const [x,y] of [[-.18,.1],[0,.13],[.18,.1],[-.09,.22],[.09,.22],[0,.04]]){c.beginPath();c.ellipse(s*x,s*y,s*.018,s*.032,0,0,7);c.fill()}
  c.restore();glanz(c,s*.35,s*.5,s*.08,.4);
};
SYMBOLE.glocke=(c,s)=>{
  c.beginPath();c.moveTo(s*.5,s*.14);c.bezierCurveTo(s*.28,s*.14,s*.27,s*.36,s*.26,s*.52);c.bezierCurveTo(s*.25,s*.66,s*.14,s*.72,s*.14,s*.78);c.lineTo(s*.86,s*.78);
  c.bezierCurveTo(s*.86,s*.72,s*.75,s*.66,s*.74,s*.52);c.bezierCurveTo(s*.73,s*.36,s*.72,s*.14,s*.5,s*.14);c.closePath();umriss(c,s);
  const g=c.createLinearGradient(s*.15,0,s*.85,0);g.addColorStop(0,'#A86A00');g.addColorStop(.3,'#FFE68A');g.addColorStop(.55,'#FFC21A');g.addColorStop(1,'#8A5200');c.fillStyle=g;c.fill();
  c.fillStyle='rgba(255,255,255,.35)';c.fillRect(s*.16,s*.7,s*.68,s*.03);
  kugel(c,s*.5,s*.84,s*.07,'#FFF3B0','#E0A000','#6E4600');kugel(c,s*.5,s*.12,s*.05,'#FFF3B0','#E0A000','#6E4600');
  glanz(c,s*.38,s*.36,s*.08,.7);
};
function sieben(c,s,f1,f2,f3,rand){
  c.save();c.translate(s*.04,0);
  c.beginPath();c.moveTo(s*.2,s*.16);c.lineTo(s*.8,s*.16);c.lineTo(s*.8,s*.3);c.bezierCurveTo(s*.62,s*.45,s*.52,s*.62,s*.5,s*.86);c.lineTo(s*.3,s*.86);
  c.bezierCurveTo(s*.33,s*.62,s*.45,s*.45,s*.58,s*.32);c.lineTo(s*.2,s*.32);c.closePath();
  c.lineJoin='round';c.lineWidth=s*.09;c.strokeStyle=rand;c.stroke();c.lineWidth=s*.035;c.strokeStyle='rgba(0,0,0,.45)';c.stroke();
  const g=c.createLinearGradient(0,s*.16,0,s*.86);g.addColorStop(0,f1);g.addColorStop(.5,f2);g.addColorStop(1,f3);c.fillStyle=g;c.fill();
  c.fillStyle='rgba(255,255,255,.45)';c.fillRect(s*.24,s*.19,s*.52,s*.035);c.restore();
}
SYMBOLE.sieben=(c,s)=>sieben(c,s,'#FF8A8A','#E0102E','#7A0012','#FFD447');
SYMBOLE.sieben7=(c,s)=>{c.shadowColor='#3DE0FF';c.shadowBlur=s*.12;sieben(c,s,'#C8FFFF','#3DE0FF','#1050C0','#FF4FD8');c.shadowBlur=0};
SYMBOLE.klee=(c,s)=>{
  c.strokeStyle='#2C7A1A';c.lineWidth=s*.04;c.lineCap='round';c.beginPath();c.moveTo(s*.5,s*.5);c.quadraticCurveTo(s*.55,s*.75,s*.68,s*.88);c.stroke();
  for(let i=0;i<4;i++){c.save();c.translate(s*.5,s*.48);c.rotate(i*Math.PI/2+Math.PI/4);
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-s*.2,-s*.08,-s*.22,-s*.3,-s*.08,-s*.3);c.quadraticCurveTo(0,-s*.3,0,-s*.22);c.quadraticCurveTo(0,-s*.3,s*.08,-s*.3);c.bezierCurveTo(s*.22,-s*.3,s*.2,-s*.08,0,0);
    umriss(c,s);const g=c.createLinearGradient(0,-s*.3,0,0);g.addColorStop(0,'#9CF26A');g.addColorStop(1,'#1F8A2A');c.fillStyle=g;c.fill();c.restore()}
  glanz(c,s*.42,s*.36,s*.07,.6);
};
SYMBOLE.hufeisen=(c,s)=>{
  c.save();c.translate(s/2,s*.5);
  c.beginPath();c.arc(0,-s*.04,s*.32,Math.PI*.95,Math.PI*2.05);c.lineTo(s*.34,s*.32);c.lineTo(s*.18,s*.32);c.lineTo(s*.17,-s*.02);c.arc(0,-s*.04,s*.17,Math.PI*2.02,Math.PI*.98,true);c.lineTo(-s*.18,s*.32);c.lineTo(-s*.34,s*.32);c.closePath();
  umriss(c,s);const g=c.createLinearGradient(-s*.34,-s*.36,s*.34,s*.32);g.addColorStop(0,'#FFF0B0');g.addColorStop(.4,'#F0B020');g.addColorStop(1,'#8A5200');c.fillStyle=g;c.fill();
  c.fillStyle='#4A2C00';for(const a of [.15,.35,.65,.85]){const w=Math.PI*(1+a);c.beginPath();c.arc(Math.cos(w)*s*.25,-s*.04+Math.sin(w)*s*.25,s*.022,0,7);c.fill()}
  for(const x of [-.26,.26]){c.beginPath();c.arc(s*x,s*.18,s*.022,0,7);c.fill()}
  c.restore();glanz(c,s*.32,s*.3,s*.07,.7);
};
SYMBOLE.barren=(c,s)=>{
  const st=(y,o)=>{c.beginPath();c.moveTo(s*(.2+o),y);c.lineTo(s*(.8+o),y);c.lineTo(s*(.9+o),y+s*.2);c.lineTo(s*(.1+o),y+s*.2);c.closePath();umriss(c,s);
    const g=c.createLinearGradient(0,y,0,y+s*.2);g.addColorStop(0,'#FFF2B0');g.addColorStop(.35,'#FFCC33');g.addColorStop(1,'#9A6200');c.fillStyle=g;c.fill();
    c.fillStyle='rgba(255,255,255,.55)';c.fillRect(s*(.24+o),y+s*.02,s*.52,s*.025);
    c.fillStyle='rgba(120,70,0,.6)';c.font='900 '+Math.round(s*.09)+'px '+H.SCHRIFT;c.textAlign='center';c.textBaseline='middle';c.fillText('999',s*(.5+o),y+s*.12)};
  st(s*.56,-.08);st(s*.56,.08);st(s*.34,0);
};
function diamant(c,s,f){
  const P={t:[.5,.82],l:[.12,.36],r:[.88,.36],tl:[.28,.18],tr:[.72,.18],m1:[.38,.36],m2:[.62,.36]};
  const pt=k=>[s*P[k][0],s*P[k][1]];
  const fl=(pts,farbe)=>{c.beginPath();pts.forEach((k,i)=>{const p=pt(k);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.closePath();c.fillStyle=farbe;c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=s*.012;c.stroke()};
  c.shadowColor=f[1];c.shadowBlur=s*.12;fl(['l','tl','tr','r','t'],f[2]);c.shadowBlur=0;
  fl(['tl','tr','m2','m1'],f[0]);fl(['l','tl','m1'],f[1]);fl(['r','tr','m2'],f[1]);
  fl(['l','m1','t'],f[2]);fl(['m1','m2','t'],f[1]);fl(['m2','r','t'],f[3]);
  glanz(c,s*.4,s*.25,s*.08,.95);glanz(c,s*.66,s*.5,s*.04,.7);
}
SYMBOLE.diamant=(c,s)=>diamant(c,s,['#E8FDFF','#7FE8FF','#2BA8E0','#0E5C99']);
SYMBOLE.kristall=(c,s)=>diamant(c,s,['#FFE6FF','#FF8AF0','#C03ADB','#5A0C7A']);
SYMBOLE.krone=(c,s)=>{
  c.beginPath();c.moveTo(s*.14,s*.72);c.lineTo(s*.1,s*.3);c.lineTo(s*.3,s*.48);c.lineTo(s*.5,s*.2);c.lineTo(s*.7,s*.48);c.lineTo(s*.9,s*.3);c.lineTo(s*.86,s*.72);c.closePath();umriss(c,s);
  const g=c.createLinearGradient(0,s*.2,0,s*.72);g.addColorStop(0,'#FFF4B8');g.addColorStop(.5,'#FFC425');g.addColorStop(1,'#A06400');c.fillStyle=g;c.fill();
  H.rundRechteck(c,s*.13,s*.68,s*.74,s*.14,s*.03);umriss(c,s);const g2=c.createLinearGradient(0,s*.68,0,s*.82);g2.addColorStop(0,'#FFD84A');g2.addColorStop(1,'#8A5200');c.fillStyle=g2;c.fill();
  kugel(c,s*.5,s*.75,s*.045,'#FFB0C0','#E0103A','#600010');kugel(c,s*.3,s*.75,s*.035,'#B0E8FF','#1080E0','#003070');kugel(c,s*.7,s*.75,s*.035,'#B0E8FF','#1080E0','#003070');
  for(const [x,y] of [[.1,.28],[.5,.18],[.9,.28]])kugel(c,s*x,s*y,s*.045,'#FFFFFF','#FFE680','#B08000');
  glanz(c,s*.36,s*.42,s*.07,.6);
};
SYMBOLE.mond=(c,s)=>{
  c.shadowColor='#FFF2A0';c.shadowBlur=s*.15;
  c.beginPath();c.arc(s*.5,s*.5,s*.34,0,7);c.arc(s*.64,s*.4,s*.28,0,7,true);c.fillStyle='#FFE98A';c.fill('evenodd');c.shadowBlur=0;
  c.save();c.beginPath();c.arc(s*.5,s*.5,s*.34,0,7);c.arc(s*.64,s*.4,s*.28,0,7,true);c.clip('evenodd');
  const g=c.createRadialGradient(s*.3,s*.4,s*.02,s*.45,s*.55,s*.4);g.addColorStop(0,'#FFFBE0');g.addColorStop(1,'#E0A930');c.fillStyle=g;c.fillRect(0,0,s,s);
  c.fillStyle='rgba(170,110,20,.35)';for(const [x,y,r] of [[.27,.55,.05],[.36,.74,.04],[.24,.38,.03]]){c.beginPath();c.arc(s*x,s*y,s*r,0,7);c.fill()}c.restore();
  c.fillStyle='#FFFFFF';for(const [x,y,r] of [[.78,.72,.025],[.84,.24,.02],[.66,.86,.015]]){c.beginPath();c.arc(s*x,s*y,s*r,0,7);c.fill()}
};
SYMBOLE.planet=(c,s)=>{
  c.save();c.translate(s/2,s/2);c.rotate(-.35);
  c.beginPath();c.ellipse(0,0,s*.44,s*.12,0,Math.PI,2*Math.PI);c.strokeStyle='#FFB86B';c.lineWidth=s*.05;c.stroke();
  c.restore();
  kugel(c,s/2,s/2,s*.25,'#FFD0A0','#E8642A','#5A1A40');
  c.save();c.beginPath();c.arc(s/2,s/2,s*.25,0,7);c.clip();c.fillStyle='rgba(255,230,200,.25)';c.fillRect(0,s*.42,s,s*.05);c.fillRect(0,s*.55,s,s*.035);c.restore();
  c.save();c.translate(s/2,s/2);c.rotate(-.35);c.beginPath();c.ellipse(0,0,s*.44,s*.12,0,0,Math.PI);c.strokeStyle='#FFD8A0';c.lineWidth=s*.05;c.stroke();c.restore();
  glanz(c,s*.42,s*.4,s*.08,.6);
};
SYMBOLE.stern=(c,s)=>{
  c.shadowColor='#FFE45A';c.shadowBlur=s*.18;c.beginPath();
  for(let i=0;i<10;i++){const r=i%2?s*.17:s*.4,w=-Math.PI/2+i*Math.PI/5;c.lineTo(s/2+Math.cos(w)*r,s*.53+Math.sin(w)*r)}c.closePath();
  const g=c.createRadialGradient(s/2,s*.45,s*.02,s/2,s*.53,s*.42);g.addColorStop(0,'#FFFFFF');g.addColorStop(.35,'#FFF07A');g.addColorStop(1,'#FF9A1A');c.fillStyle=g;c.fill();c.shadowBlur=0;
  c.strokeStyle='rgba(140,60,0,.5)';c.lineWidth=s*.025;c.lineJoin='round';c.stroke();
};
SYMBOLE.rakete=(c,s)=>{
  c.save();c.translate(s/2,s/2);c.rotate(.6);
  const fl=c.createLinearGradient(0,s*.18,0,s*.46);fl.addColorStop(0,'#FFF4A0');fl.addColorStop(.5,'#FF8A1A');fl.addColorStop(1,'rgba(255,40,0,0)');
  c.fillStyle=fl;c.beginPath();c.moveTo(-s*.08,s*.2);c.quadraticCurveTo(0,s*.5,s*.08,s*.2);c.fill();
  c.fillStyle='#E0203A';c.beginPath();c.moveTo(-s*.1,s*.05);c.lineTo(-s*.2,s*.24);c.lineTo(-s*.08,s*.2);c.fill();c.beginPath();c.moveTo(s*.1,s*.05);c.lineTo(s*.2,s*.24);c.lineTo(s*.08,s*.2);c.fill();
  c.beginPath();c.moveTo(0,-s*.4);c.bezierCurveTo(s*.16,-s*.25,s*.13,s*.1,s*.09,s*.22);c.lineTo(-s*.09,s*.22);c.bezierCurveTo(-s*.13,s*.1,-s*.16,-s*.25,0,-s*.4);c.closePath();umriss(c,s);
  const g=c.createLinearGradient(-s*.14,0,s*.14,0);g.addColorStop(0,'#9AA4C0');g.addColorStop(.4,'#FFFFFF');g.addColorStop(1,'#7A84A0');c.fillStyle=g;c.fill();
  c.fillStyle='#E0203A';c.beginPath();c.moveTo(0,-s*.4);c.bezierCurveTo(s*.08,-s*.33,s*.11,-s*.27,s*.12,-s*.22);c.lineTo(-s*.12,-s*.22);c.bezierCurveTo(-s*.11,-s*.27,-s*.08,-s*.33,0,-s*.4);c.fill();
  kugel(c,0,-s*.07,s*.06,'#E0FFFF','#3DB8FF','#0A3A80');c.strokeStyle='#5A6480';c.lineWidth=s*.02;c.beginPath();c.arc(0,-s*.07,s*.06,0,7);c.stroke();
  c.restore();
};
/* Schriftband (z. B. „WILD“) unten über dem Symbol */
function band(c,s,text,f1,f2){
  const y=s*.74,h=s*.17;c.save();
  c.beginPath();c.moveTo(s*.1,y);c.lineTo(s*.9,y);c.lineTo(s*.84,y+h/2);c.lineTo(s*.9,y+h);c.lineTo(s*.1,y+h);c.lineTo(s*.16,y+h/2);c.closePath();
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,f1);g.addColorStop(1,f2);c.fillStyle=g;c.fill();
  c.lineWidth=Math.max(1,s*.018);c.strokeStyle='rgba(255,255,255,.75)';c.stroke();
  c.font=Math.round(h*.78)+'px '+H.SCHRIFT;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#FFFFFF';
  c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=s*.02;c.fillText(text,s/2,y+h/2+s*.006);c.restore();
}
function strahlen(c,s,farbe,n){
  c.save();c.translate(s/2,s*.44);const g=c.createRadialGradient(0,0,s*.05,0,0,s*.5);g.addColorStop(0,'rgba('+farbe+',.75)');g.addColorStop(1,'rgba('+farbe+',0)');c.fillStyle=g;
  for(let i=0;i<n;i++){c.rotate(Math.PI*2/n);c.beginPath();c.moveTo(0,0);c.lineTo(-s*.06,-s*.5);c.lineTo(s*.06,-s*.5);c.closePath();c.fill()}c.restore();
}
/* Fruchtgold-Wild: Glücksmünze mit Stern */
SYMBOLE.muenze=(c,s)=>{
  strahlen(c,s,'255,220,90',12);
  const x=s/2,y=s*.44,r=s*.32;
  c.beginPath();c.arc(x,y+s*.025,r,0,7);c.fillStyle='#7A4A00';c.fill();
  kugel(c,x,y,r,'#FFF6C0','#FFC727','#A36400');
  c.lineWidth=s*.022;c.strokeStyle='rgba(255,246,200,.9)';c.beginPath();c.arc(x,y,r*.8,0,7);c.stroke();
  c.strokeStyle='rgba(140,80,0,.55)';c.setLineDash([s*.015,s*.02]);c.beginPath();c.arc(x,y,r*.92,0,7);c.stroke();c.setLineDash([]);
  c.beginPath();for(let i=0;i<10;i++){const rr=i%2?r*.27:r*.6,w=-Math.PI/2+i*Math.PI/5;c.lineTo(x+Math.cos(w)*rr,y+Math.sin(w)*rr)}c.closePath();
  const g=c.createLinearGradient(0,y-r*.6,0,y+r*.6);g.addColorStop(0,'#FF8AB0');g.addColorStop(1,'#D0104A');c.fillStyle=g;c.fill();c.lineWidth=s*.02;c.strokeStyle='#7A0026';c.stroke();
  glanz(c,x-r*.4,y-r*.45,r*.3,.9);
  band(c,s,'WILD','#FF4F8A','#B0124A');
};
/* Goldrausch-Wild: Schatzkarte mit rotem Kreuz */
SYMBOLE.karte=(c,s)=>{
  strahlen(c,s,'255,200,80',10);
  c.save();c.translate(s/2,s*.42);c.rotate(-.08);
  const b=s*.66,h=s*.5;
  c.beginPath();c.moveTo(-b/2,-h/2);for(let i=0;i<=6;i++)c.lineTo(-b/2+b*i/6,-h/2+(i%2?s*.02:0));
  c.lineTo(b/2,h/2);for(let i=6;i>=0;i--)c.lineTo(-b/2+b*i/6,h/2-(i%2?s*.02:0));c.closePath();
  const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'#FFF1C8');g.addColorStop(1,'#D9B070');c.fillStyle=g;c.fill();
  c.lineWidth=s*.02;c.strokeStyle='#7A5020';c.stroke();
  /* Rollen links/rechts */
  for(const sx of [-1,1]){const rx=sx*b/2;const rg=c.createLinearGradient(rx-s*.05,0,rx+s*.05,0);rg.addColorStop(0,'#A87838');rg.addColorStop(.5,'#FFE6B0');rg.addColorStop(1,'#8A5A20');
    c.fillStyle=rg;H.rundRechteck(c,rx-s*.05,-h/2-s*.04,s*.1,h+s*.08,s*.04);c.fill();c.strokeStyle='#5A3810';c.lineWidth=s*.015;c.stroke()}
  /* Weg und Kreuz */
  c.strokeStyle='#8A5A30';c.lineWidth=s*.022;c.setLineDash([s*.035,s*.03]);c.lineCap='round';
  c.beginPath();c.moveTo(-b*.36,h*.3);c.bezierCurveTo(-b*.2,-h*.35,b*.0,h*.4,b*.2,-h*.1);c.stroke();c.setLineDash([]);
  c.strokeStyle='#E0182E';c.lineWidth=s*.05;c.beginPath();c.moveTo(b*.17,-h*.3);c.lineTo(b*.33,-h*.02);c.moveTo(b*.33,-h*.3);c.lineTo(b*.17,-h*.02);c.stroke();
  /* Berg-Andeutung */
  c.fillStyle='rgba(90,120,60,.55)';c.beginPath();c.moveTo(-b*.4,-h*.05);c.lineTo(-b*.3,-h*.3);c.lineTo(-b*.2,-h*.05);c.fill();
  c.restore();glanz(c,s*.32,s*.28,s*.08,.6);
  band(c,s,'WILD','#3BB36A','#13703A');
};
/* Sternenfall-Wild: Sternenportal (Wirbel) */
SYMBOLE.portal=(c,s)=>{
  const x=s/2,y=s*.44,r=s*.36;
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#FFFFFF');g.addColorStop(.15,'#B8F6FF');g.addColorStop(.45,'#8A3DFF');g.addColorStop(.85,'#2A0A6A');g.addColorStop(1,'rgba(20,0,60,0)');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();
  c.save();c.translate(x,y);c.lineCap='round';
  for(let a=0;a<4;a++){c.rotate(Math.PI/2);c.beginPath();for(let i=0;i<=24;i++){const t=i/24,w=t*3.4,rr=r*.12+t*r*.8;c.lineTo(Math.cos(w)*rr,Math.sin(w)*rr)}
    c.strokeStyle=a%2?'rgba(120,240,255,.85)':'rgba(255,140,250,.8)';c.lineWidth=s*.03*(1-a*.1);c.stroke()}
  c.restore();
  c.lineWidth=s*.035;const rg=c.createLinearGradient(x-r,y-r,x+r,y+r);rg.addColorStop(0,'#E6FFFF');rg.addColorStop(.5,'#5AD8FF');rg.addColorStop(1,'#B04DFF');
  c.strokeStyle=rg;c.beginPath();c.arc(x,y,r*.95,0,7);c.stroke();
  c.fillStyle='#FFFFFF';for(const [a,d,rr] of [[.4,1.05,.025],[2.2,1.08,.02],[4.1,1.04,.03],[5.4,1.1,.018]]){c.beginPath();c.arc(x+Math.cos(a)*r*d,y+Math.sin(a)*r*d,s*rr,0,7);c.fill()}
  band(c,s,'WILD','#9B4DFF','#4A1AA0');
};
/* Goldrausch: Lore voller Goldnuggets */
SYMBOLE.lore=(c,s)=>{
  /* Nuggets */
  for(const [x,y,r] of [[.32,.36,.1],[.46,.3,.12],[.6,.34,.1],[.7,.4,.08],[.38,.44,.09],[.54,.43,.1]]){
    c.beginPath();c.moveTo(s*(x-r),s*y);c.lineTo(s*(x-r*.4),s*(y-r*.9));c.lineTo(s*(x+r*.6),s*(y-r*.8));c.lineTo(s*(x+r),s*(y+r*.1));c.lineTo(s*(x+r*.3),s*(y+r*.8));c.lineTo(s*(x-r*.7),s*(y+r*.6));c.closePath();
    const g=c.createLinearGradient(s*(x-r),s*(y-r),s*(x+r),s*(y+r));g.addColorStop(0,'#FFF7B0');g.addColorStop(.45,'#FFC21A');g.addColorStop(1,'#9A5A00');c.fillStyle=g;c.fill();c.strokeStyle='rgba(90,50,0,.6)';c.lineWidth=s*.012;c.stroke()}
  /* Wagen */
  c.beginPath();c.moveTo(s*.14,s*.44);c.lineTo(s*.86,s*.44);c.lineTo(s*.78,s*.74);c.lineTo(s*.22,s*.74);c.closePath();umriss(c,s);
  const g=c.createLinearGradient(0,s*.44,0,s*.74);g.addColorStop(0,'#B0753A');g.addColorStop(.5,'#7A4A22');g.addColorStop(1,'#4A2A10');c.fillStyle=g;c.fill();
  c.fillStyle='#5A5A68';c.fillRect(s*.13,s*.43,s*.74,s*.05);c.fillRect(s*.2,s*.6,s*.6,s*.035);
  c.fillStyle='#C8C8D8';for(const x of [.24,.38,.5,.62,.76]){c.beginPath();c.arc(s*x,s*.455,s*.012,0,7);c.fill()}
  for(const x of [.32,.68]){kugel(c,s*x,s*.8,s*.08,'#D8D8E8','#5A5A6A','#1A1A24');c.fillStyle='#2A2A34';c.beginPath();c.arc(s*x,s*.8,s*.03,0,7);c.fill()}
  c.fillStyle='#3A2A1A';c.fillRect(s*.08,s*.87,s*.84,s*.03);
  glanz(c,s*.44,s*.3,s*.07,.9);
};
/* Sternenfall: Ufo */
SYMBOLE.ufo=(c,s)=>{
  const st=c.createLinearGradient(0,s*.56,0,s*.92);st.addColorStop(0,'rgba(120,255,200,.45)');st.addColorStop(1,'rgba(120,255,200,0)');
  c.fillStyle=st;c.beginPath();c.moveTo(s*.38,s*.56);c.lineTo(s*.62,s*.56);c.lineTo(s*.78,s*.92);c.lineTo(s*.22,s*.92);c.closePath();c.fill();
  c.beginPath();c.ellipse(s/2,s*.4,s*.17,s*.16,0,Math.PI,0);const dg=c.createRadialGradient(s*.45,s*.3,s*.01,s/2,s*.38,s*.18);dg.addColorStop(0,'#FFFFFF');dg.addColorStop(.4,'#9AF6FF');dg.addColorStop(1,'#2A8AC0');c.fillStyle=dg;c.fill();
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=s*.012;c.stroke();
  /* kleines Wesen */
  c.fillStyle='#6CFF8A';c.beginPath();c.arc(s/2,s*.36,s*.06,0,7);c.fill();c.fillStyle='#10301A';c.beginPath();c.arc(s*.48,s*.35,s*.012,0,7);c.arc(s*.53,s*.35,s*.012,0,7);c.fill();
  c.beginPath();c.ellipse(s/2,s*.46,s*.42,s*.12,0,0,7);umriss(c,s);
  const g=c.createLinearGradient(0,s*.34,0,s*.58);g.addColorStop(0,'#F4F6FF');g.addColorStop(.45,'#9AA0C0');g.addColorStop(1,'#3A3F5A');c.fillStyle=g;c.fill();
  c.beginPath();c.ellipse(s/2,s*.5,s*.3,s*.05,0,0,Math.PI);c.fillStyle='rgba(20,20,40,.45)';c.fill();
  const F=['#FF4F8A','#FFD84A','#4DE0FF','#7CFF6B','#FF8A3D'];for(let i=0;i<5;i++){const x=s*(.22+i*.14);c.shadowColor=F[i];c.shadowBlur=s*.06;c.fillStyle=F[i];c.beginPath();c.arc(x,s*.47+Math.abs(i-2)*-s*.006,s*.024,0,7);c.fill()}
  c.shadowBlur=0;glanz(c,s*.4,s*.4,s*.07,.7);
};

const SYM_FARBE={kirsche:'255,60,90',zitrone:'255,230,60',pflaume:'190,90,255',traube:'170,90,255',melone:'255,90,110',glocke:'255,200,60',sieben:'255,60,60',
  klee:'110,255,110',hufeisen:'255,200,80',barren:'255,210,70',diamant:'120,230,255',krone:'255,215,80',lore:'255,200,60',
  mond:'255,235,140',planet:'255,150,90',stern:'255,230,90',rakete:'255,120,80',kristall:'255,120,240',sieben7:'80,230,255',ufo:'120,255,200',
  muenze:'255,210,80',karte:'120,255,150',portal:'190,110,255'};
const SYM_NAME={kirsche:'Kirsche',zitrone:'Zitrone',pflaume:'Pflaume',traube:'Traube',melone:'Melone',glocke:'Glocke',sieben:'Rote Sieben',
  klee:'Klee',hufeisen:'Hufeisen',barren:'Goldbarren',diamant:'Diamant',krone:'Krone',lore:'Goldlore',
  mond:'Mond',planet:'Planet',stern:'Stern',rakete:'Rakete',kristall:'Kristall',sieben7:'Sternen-Sieben',ufo:'Ufo',
  muenze:'Glücksmünze',karte:'Schatzkarte',portal:'Sternenportal'};

/* Sprite eines Symbols (scharf) bzw. bewegungsunscharf, in Gerätepixeln */
function symbolBild(id,px,unscharf){
  return H.sprite('cca-'+id+'-'+px+(unscharf?'-u':''),px,px,(c,b)=>{
    if(!unscharf){c.save();(SYMBOLE[id]||SYMBOLE.kirsche)(c,b);c.restore();return}
    const scharf=symbolBild(id,px,false);
    for(let i=-3;i<=3;i++){c.globalAlpha=.22;c.drawImage(scharf,0,i*b*.07)}c.globalAlpha=1});
}

/* ======================= Offene Platten (für def.rundenende) ======================= */
const offeneInstanzen=new Set();

/* ======================= DIE PLATTE ======================= */
function oeffnen(el,opt){
  const T=themaVon(opt&&opt.station);
  const P=H.platte(el,opt,DEF,{farbe:T.farben,titel:'🎰 '+((opt.station&&opt.station.name)||T.name),zuText:'✕ Aufstehen'});
  P.wurzel.classList.add('cca','cca-'+T.id);
  const L=P.leinwand(P.buehne);
  const c=L.ctx;
  const leiste=H.el('div','cca-leiste');P.wurzel.insertBefore(leiste,P.fuss);
  let lay=null,hintergrund=null,glasBild=null,zeit=0;

  /* --- Zustand --- */
  let modus='bereit';          // 'bereit' | 'dreht' | 'frei' | 'risiko'
  let D=null;                  // laufender Zug (neuerZug)
  let auto=null,autoT=0;       // {rest, bisFrei}
  let turbo=false;try{turbo=localStorage.getItem('cc_automat_turbo')==='1'}catch(e){}
  let zeige=null;              // Gewinn-Anzeige {e, start, n, letzt, einsatz}
  let ausbreitung=null;        // Goldrausch-Freispiele {sym, walzen, start}
  let serie=null;              // laufende Freispiele {i, anzahl, chips, sonder}
  let streuPuls=0;             // ab wann Streu-Symbole pulsieren
  let angebotT=0;              // Timer: Risiko-Angebot läuft ab
  let ledWert=0,ledSoll=0;
  let RS=null;                 // Risiko-Ansicht
  const chipsJetzt=()=>{try{return Math.floor(+opt.chips())||0}catch(e){return 0}};
  const schnell=()=>turbo||P.ruhig;

  /* --- Walzen --- */
  const fuell=frei=>T.alle[H.gewichtet(P.zufall,frei?T.gewFrei:T.gew)];
  let sichtbar=ziehen(P.zufall,T,false);sichtbar.m=sichtbar.m.map(r=>r.map(()=>1));
  const walzen=[0,1,2,3,4].map(w=>({band:[fuell(),sichtbar.g[w][0],sichtbar.g[w][1],sichtbar.g[w][2],fuell()],k:1,von:1,start:0,dauer:0,
    laeuft:false,gestoppt:true,anlauf:false,spannung:false,_letzt:null}));
  let stoppWarte=null;

  /* --- Layout aus der Bühnengröße (Vollbild: groß, sonst kompakt) --- */
  function layout(){
    const b=L.b,h=L.h,rand=b>=340?10:6;
    const schild=h>=560?72:h>=430?56:h>=330?42:h>=250?30:0;
    const info=h>=300?(h>=560?48:h>=520?40:32):0;
    const spalt=3;
    const verfH=h-schild-info-2*rand-(schild?12:0)-(info?10:0)-8;
    let zb=Math.floor((b-2*rand-14-spalt*4)/5);zb=Math.min(zb,130);
    let zh=Math.min(Math.round(zb*(h>=560?1.55:1.42)),Math.floor(verfH/3));
    if(zh<zb*.78)zb=Math.max(26,Math.floor(zh/.78));
    zh=Math.max(24,zh);
    const fb=zb*5+spalt*4,fh=zh*3;
    const block=schild+(schild?12:0)+fh+(info?10:0)+info;
    const oben=rand+Math.max(0,Math.floor((h-2*rand-block)*.45));
    const fx=Math.round((b-fb)/2),fy=oben+schild+(schild?12:0)+4;
    lay={b,h,rand,schild,info,spalt,zb,zh,fb,fh,fx,fy,schildY:oben,infoY:fy+fh+10};
    hintergrund=null;glasBild=null;
  }
  L.beiGroesse=layout;layout();
  const zelleX=w=>lay.fx+w*(lay.zb+lay.spalt);
  const zelleY=r=>lay.fy+r*lay.zh;

  /* --- Statischer Hintergrund (einmal je Größe) --- */
  function leinwandNeu(){const cv=document.createElement('canvas');cv.width=Math.round(lay.b*L.dpr);cv.height=Math.round(lay.h*L.dpr);const g=cv.getContext('2d');g.scale(L.dpr,L.dpr);return [cv,g]}
  function baueHintergrund(){
    const {b,h,fx,fy,fb,fh,schild,schildY}=lay;const [cv,g]=leinwandNeu();
    const korpus=g.createLinearGradient(0,0,0,h);korpus.addColorStop(0,T.korpus[0]);korpus.addColorStop(1,T.korpus[1]);
    g.fillStyle=korpus;g.fillRect(0,0,b,h);
    const seiten=g.createLinearGradient(0,0,b,0);seiten.addColorStop(0,'rgba(0,0,0,.5)');seiten.addColorStop(.2,'rgba(0,0,0,0)');seiten.addColorStop(.8,'rgba(0,0,0,0)');seiten.addColorStop(1,'rgba(0,0,0,.5)');
    g.fillStyle=seiten;g.fillRect(0,0,b,h);
    if(T.id==='weltall'){for(let i=0;i<90;i++){const x=(i*97.3)%b,y=(i*53.7+i*i*7.1)%h,a=.25+((i*13)%10)/14;g.fillStyle='rgba(255,255,255,'+a.toFixed(2)+')';g.fillRect(x,y,i%7?1:2,i%7?1:2)}
      const neb=g.createRadialGradient(b*.8,h*.2,4,b*.8,h*.2,b*.6);neb.addColorStop(0,'rgba(155,77,255,.28)');neb.addColorStop(1,'rgba(155,77,255,0)');g.fillStyle=neb;g.fillRect(0,0,b,h)}
    if(T.id==='gold'){g.strokeStyle='rgba(255,200,80,.07)';g.lineWidth=1;for(let i=-h;i<b;i+=14){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke()}}
    if(T.id==='frucht'){for(let i=0;i<26;i++){const x=(i*71)%b,y=(i*131)%h;const r=g.createRadialGradient(x,y,0,x,y,18);r.addColorStop(0,'rgba(255,80,160,.12)');r.addColorStop(1,'rgba(255,80,160,0)');g.fillStyle=r;g.fillRect(x-18,y-18,36,36)}}
    /* Schild-Grund */
    if(schild){H.rundRechteck(g,lay.rand+4,schildY,b-2*lay.rand-8,schild,12);g.fillStyle='rgba(0,0,0,.55)';g.fill();
      g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1;g.stroke()}
    /* Fensterrahmen (Chrom + Themenfarbe) */
    H.rundRechteck(g,fx-8,fy-8,fb+16,fh+16,14);const rahmen=g.createLinearGradient(0,fy-8,0,fy+fh+8);
    rahmen.addColorStop(0,'#FFF6D0');rahmen.addColorStop(.12,T.farben[1]);rahmen.addColorStop(.5,'#4A2E10');rahmen.addColorStop(.88,T.farben[1]);rahmen.addColorStop(1,'#FFF6D0');
    g.fillStyle=rahmen;g.fill();
    H.rundRechteck(g,fx-3,fy-3,fb+6,fh+6,9);g.fillStyle='#050208';g.fill();
    /* Walzen-Zylinder */
    for(let w=0;w<5;w++){const x=zelleX(w);const z=g.createLinearGradient(0,fy,0,fy+fh);
      if(T.walze==='dunkel'){z.addColorStop(0,'#05061A');z.addColorStop(.5,'#1C2060');z.addColorStop(1,'#05061A')}
      else if(T.walze==='creme'){z.addColorStop(0,'#5A4A30');z.addColorStop(.16,'#F4E6C4');z.addColorStop(.5,'#FFF8E6');z.addColorStop(.84,'#F4E6C4');z.addColorStop(1,'#5A4A30')}
      else{z.addColorStop(0,'#6A5A70');z.addColorStop(.16,'#F2EEF6');z.addColorStop(.5,'#FFFFFF');z.addColorStop(.84,'#F2EEF6');z.addColorStop(1,'#6A5A70')}
      g.fillStyle=z;g.fillRect(x,fy,lay.zb,fh)}
    /* Info-Leiste */
    if(lay.info){H.rundRechteck(g,fx,lay.infoY,fb,lay.info,10);g.fillStyle='#0A0306';g.fill();g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;g.stroke()}
    hintergrund=cv;
  }
  /* Glas, Schatten oben/unten, Trennstege (einmal je Größe) */
  function baueGlas(){
    const {fx,fy,fb,fh,zb,spalt}=lay;const [cv,g]=leinwandNeu();
    for(let w=1;w<5;w++){const x=zelleX(w)-spalt;const s=g.createLinearGradient(x,0,x+spalt,0);s.addColorStop(0,'#2A2030');s.addColorStop(.5,'#A898B0');s.addColorStop(1,'#2A2030');g.fillStyle=s;g.fillRect(x,fy,spalt,fh)}
    const sch=g.createLinearGradient(0,fy,0,fy+fh);sch.addColorStop(0,'rgba(0,0,0,.55)');sch.addColorStop(.13,'rgba(0,0,0,0)');sch.addColorStop(.87,'rgba(0,0,0,0)');sch.addColorStop(1,'rgba(0,0,0,.6)');
    g.fillStyle=sch;g.fillRect(fx,fy,fb,fh);
    g.save();g.beginPath();g.rect(fx,fy,fb,fh);g.clip();
    const s=g.createLinearGradient(fx,fy,fx+fb*.5,fy+fh);s.addColorStop(0,'rgba(255,255,255,.14)');s.addColorStop(.35,'rgba(255,255,255,.03)');s.addColorStop(.36,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(fx,fy,fb,fh);g.restore();
    glasBild=cv;
  }

  /* --- Walzen-Bewegung --- */
  const STOPP_UEBER=.22,ANLAUF=.12;
  function walzePos(W,t){
    if(!W.laeuft)return W.k;
    const s=(t-W.start)/1000,an=W.anlauf?ANLAUF:0;
    if(s<an)return W.von+.25*Math.sin(Math.PI*s/an);
    const u=(s-an)/W.dauer;
    if(u<1){const f=1-Math.pow(1-Math.max(0,u),2.2);return W.von-(W.von-1+STOPP_UEBER)*f}
    const x=s-an-W.dauer;
    if(x<.42)return 1-STOPP_UEBER*Math.exp(-x*9)*Math.cos(x*17);
    W.laeuft=false;W.k=1;return 1;
  }
  function walzenDrehen(R,frei){
    return new Promise(fertig=>{
      const t=performance.now(),sch=schnell();let vorher=0,extra=0,letzte=0;
      walzen.forEach((W,w)=>{
        const spannung=vorher>=2&&!sch;if(spannung)extra+=.85;
        const dauer=(sch?.3:(frei?.58:.7))+w*(sch?.07:(frei?.14:.17))+extra;letzte=dauer;
        const n=Math.max(6,Math.round(dauer*(sch?16:24)));
        const alt=[0,1,2,3].map(j=>W.band[Math.min(W.band.length-1,Math.floor(W.k)+j)]);
        const band=[fuell(frei),R.g[w][0],R.g[w][1],R.g[w][2]];
        for(let i=0;i<n;i++)band.push(fuell(frei));
        band.push(alt[0],alt[1],alt[2],alt[3]);
        Object.assign(W,{band,von:band.length-4,k:band.length-4,start:t,dauer,laeuft:true,gestoppt:false,anlauf:!sch,spannung,_letzt:null});
        vorher+=R.g[w].filter(id=>id===T.wild).length;
      });
      sichtbar=R;stoppWarte=fertig;
      P.ton('walze',Math.min(1,(letzte+.3)/2.2));
    });
  }
  function schnellStopp(){
    const t=performance.now();
    walzen.forEach((W,w)=>{if(!W.laeuft||W.gestoppt)return;const k=walzePos(W,t);if(k<1.6)return;
      W.von=k;W.start=t-(W.anlauf?ANLAUF*1000:0);W.dauer=.16+w*.06;W.spannung=false});
  }
  function walzeGestoppt(w){
    const nStreu=sichtbar.g[w].filter(id=>id===T.wild).length;
    P.ton('walzeStopp');P.vibrieren(6);
    if(nStreu){let bis=0;for(let i=0;i<=w;i++)bis+=sichtbar.g[i].filter(id=>id===T.wild).length;P.ton('streu',Math.min(1,bis/5));
      for(let r=0;r<3;r++)if(sichtbar.g[w][r]===T.wild)P.funken(8,zelleX(w)+lay.zb/2,zelleY(r)+lay.zh/2,'rgba('+SYM_FARBE[T.wild]+',.9)')}
    const naechste=walzen[w+1];if(naechste&&naechste.spannung)P.licht('spannung',1400);
    if(walzen.every(W=>W.gestoppt)){knopfSetzen();if(stoppWarte){const f=stoppWarte;stoppWarte=null;f()}}
  }

  /* --- Warten (Tippen beschleunigt) --- */
  const wartende=new Set();
  function warte(ms){return new Promise(res=>{const w={res};w.id=P.nach(ms,()=>{wartende.delete(w);res()});wartende.add(w)})}
  function beschleunigen(){
    if(walzen.some(W=>W.laeuft&&!W.gestoppt))schnellStopp();
    for(const w of wartende){clearTimeout(w.id);w.res()}wartende.clear();
  }

  /* ======================= Ablauf eines Drehs ======================= */
  async function dreh(){
    if(modus!=='bereit'||!P.aktiv)return;
    nehmen();                                    // offenes Risiko-Angebot wird gebucht
    zuMenues();
    if(!P.darf()){P.hinweis('Runde vorbei – keine neuen Einsätze');autoStopp();return}
    const einsatz=EL.wert();
    if(einsatz<DEF.minEinsatz||chipsJetzt()<einsatz){P.hinweis('Zu wenig Chips');P.ton('verloren');autoStopp();return}
    const neu=neuerZug(T,einsatz,(e,i)=>P.setzen(e,i),P.zufall);
    if(!neu){P.hinweis('Einsatz geht nicht');autoStopp();return}
    const Z=D=neu;
    modus='dreht';zeige=null;ausbreitung=null;streuPuls=0;ledSoll=0;ledWert=0;
    P.ton('chip');P.vibrieren(12);EL.sperren(true);knopfSetzen();
    await walzenDrehen(Z.d.R,false);
    const b=Z.d.b;
    if(b.streu.n>=3)streuPuls=performance.now();
    const basis=chipsAus(Z.einsatz,b.einh);
    if(basis>0)await gewinneZeigen(b,false,basis,Z);
    if(Z.d.serie)await freispiele(Z);
    nachDreh(Z);
  }
  /* Gewinnlinien und Betrag zeigen; wartet, bis jede Linie einmal zu sehen war */
  async function gewinneZeigen(e,frei,betrag,Z){
    const t=performance.now();
    zeige={e,start:t,n:e.linien.length,letzt:-2,einsatz:Z.einsatz,faktor:e.faktor||1};
    ledSoll=frei?ledSoll:betrag;
    const mx=lay.fx+lay.fb/2,my=lay.fy+lay.fh/2;
    if(!frei)P.gewinn(betrag,Z.einsatz,{jackpot:betrag>=JACKPOT_AB*Z.einsatz,x:mx,y:my,oben:my+'px'});
    else if(betrag>0){P.schwebe('+'+H.chipsText(betrag),mx,lay.fy+lay.fh*.35,'#FFE27A');P.ton(betrag>=5*Z.einsatz?'gewinnGross':'gewinnKlein');if(betrag>=Z.einsatz)P.muenzen(8,mx,my)}
    for(const Ln of e.linien)for(const [w,r] of Ln.zellen)P.funken(4,zelleX(w)+lay.zb/2,zelleY(r)+lay.zh/2,'rgba('+SYM_FARBE[sichtbar.g[w][r]]+',.9)');
    const sch=schnell(),anz=Math.min(e.linien.length,auto||frei?3:10);
    await warte((sch?300:650)+anz*(sch?260:560));
  }
  /* Freispiel-Serie abspielen (alles steht schon fest) */
  async function freispiele(Z){
    const S=Z.d.serie;modus='frei';knopfSetzen();
    P.ton('freispiele');P.licht('gross',2600);P.vibrieren([40,40,90]);
    await warte(schnell()?600:1300);
    serie={i:0,anzahl:FREI_START,chips:0,sonder:null};ledSoll=0;ledWert=0;
    await banner(FREI_START+' FREISPIELE',T.frei.text,S.sonder,S.sonder?3400:2300);
    serie.sonder=S.sonder;   // erst nach der Auslosung oben im Schild zeigen
    let einh=0;
    for(let i=0;i<S.spiele.length;i++){
      if(!P.aktiv)return;
      const sp=S.spiele[i];serie.i=i+1;zeige=null;ausbreitung=null;streuPuls=0;knopfSetzen();
      await warte(schnell()?60:160);
      await walzenDrehen(sp.R,true);
      if(sp.e.streu.n>=3)streuPuls=performance.now();
      const ohneAus=sp.e.einh-(sp.e.aus?sp.e.aus.wert*sp.e.faktor:0);
      if(ohneAus>0)await gewinneZeigen(sp.e,true,chipsAus(Z.einsatz,ohneAus),Z);
      einh+=ohneAus;serie.chips=chipsAus(Z.einsatz,einh);ledSoll=serie.chips;
      if(sp.e.aus){
        zeige=null;ausbreitung={sym:sp.e.aus.sym,walzen:sp.e.aus.walzen,start:performance.now()};
        P.ton('ausbreiten');
        for(const w of sp.e.aus.walzen)P.funken(14,zelleX(w)+lay.zb/2,lay.fy+lay.fh/2,'rgba(255,220,120,.95)');
        await warte(schnell()?450:900);
        const ch=chipsAus(Z.einsatz,sp.e.aus.wert);
        P.schwebe('+'+H.chipsText(ch),lay.fx+lay.fb/2,lay.fy+lay.fh*.5,'#FFE27A');P.ton('gewinnGross');P.licht('gewinn',1400);P.muenzen(14,lay.fx+lay.fb/2,lay.fy+lay.fh/2);
        einh+=sp.e.aus.wert;serie.chips=chipsAus(Z.einsatz,einh);ledSoll=serie.chips;
        await warte(schnell()?500:1100);
      }
      if(sp.e.nach){serie.anzahl=Math.min(MAX_FREI,serie.anzahl+FREI_NACH);knopfSetzen();P.ton('freispiele');
        await banner('+'+FREI_NACH+' FREISPIELE','Wieder 3 × '+SYM_NAME[T.wild]+' – es geht weiter',null,1700)}
    }
    if(!P.aktiv)return;
    ausbreitung=null;
    const gesamt=Z.gewinn;ledSoll=gesamt;
    P.gewinn(gesamt,Z.einsatz,{titel:gesamt>=JACKPOT_AB*Z.einsatz?'★ JACKPOT ★':'FREISPIELE GESAMT',jackpot:gesamt>=JACKPOT_AB*Z.einsatz,x:lay.fx+lay.fb/2,y:lay.fy+lay.fh/2,oben:(lay.fy+lay.fh/2)+'px'});
    if(gesamt<JACKPOT_AB*Z.einsatz&&gesamt>=10*Z.einsatz){P.licht('gross',3000);P.konfetti(40)}
    await warte(schnell()?1700:3400);
    serie=null;
  }
  function nachDreh(Z){
    if(D!==Z)return;
    modus='bereit';serie=null;EL.sperren(false);
    if(Z.offen){
      if(Z.betrag>0&&!auto&&Z.risikoMoeglich()&&P.darf())angebot();
      else Z.nehmen();
    }
    knopfSetzen();
    if(auto)autoWeiter(Z);
  }

  /* --- Großes Banner (Freispiele) – Gold: Sondersymbol wird ausgelost --- */
  function banner(titel,unter,sonder,ms){
    const o=H.el('div','cca-banner',P.buehne);
    H.el('b','',o,titel);
    let cv=null,ende=null,nameEl=null;
    if(sonder){
      const box=H.el('div','cca-wahl',o);cv=H.el('canvas','',box);const g=Math.round(110*L.dpr);cv.width=cv.height=g;
      nameEl=H.el('em','',o,'Sondersymbol wird gezogen …');
      const ctx=cv.getContext('2d');const start=performance.now(),dauer=schnell()?900:2000;let letzt=-1;
      const ziel=T.ids.indexOf(sonder);const runden=T.ids.length*3+ziel;
      ende=P.schleife(()=>{
        const u=Math.min(1,(performance.now()-start)/dauer);const pos=Math.floor(H.ausKubisch(u)*runden);
        if(pos!==letzt){letzt=pos;const id=T.ids[pos%T.ids.length];ctx.clearRect(0,0,g,g);ctx.drawImage(symbolBild(id,g,false),0,0,g,g);if(u<1)P.ton('klick')}
        if(u>=1&&ende){ende();ende=null;box.classList.add('fertig');nameEl.textContent='Sondersymbol: '+SYM_NAME[sonder];P.ton('gewinnKlein');P.funken(18,P.buehne.clientWidth/2,P.buehne.clientHeight/2,'rgba(255,220,120,.95)')}
      });
    }
    H.el('span','',o,unter);
    o.onclick=()=>beschleunigen();
    return warte(schnell()?Math.min(ms,sonder?1500:900):ms).then(()=>{if(ende)ende();o.classList.add('weg');P.nach(260,()=>o.remove())});
  }

  /* ======================= Risiko (freiwillig) ======================= */
  function angebot(){
    clearTimeout(angebotT);knopfRisiko(true);
    angebotT=P.nach(10000,()=>{if(modus==='bereit'&&D&&D.offen){nehmen();knopfSetzen()}});
  }
  function nehmen(){clearTimeout(angebotT);knopfRisiko(false);if(D&&D.offen)D.nehmen()}
  function risikoAuf(){
    if(modus!=='bereit'||!D||!D.offen||!D.risikoMoeglich())return;
    clearTimeout(angebotT);knopfRisiko(false);zuMenues();
    modus='risiko';EL.sperren(true);P.ton('karte');
    const o=H.el('div','cca-risiko',P.buehne);
    H.el('small','',o,'RISIKO · freiwillig');
    const zeile=H.el('div','cca-r-betrag',o);
    const karte=H.el('div','cca-karte',o);const inn=H.el('div','cca-k-in',karte);H.el('div','cca-k-hinten',inn);const vorne=H.el('div','cca-k-vorne',inn);const symb=H.el('span','',vorne,'');
    const verlauf=H.el('div','cca-r-verlauf',o);
    const knoepfe=H.el('div','cca-r-wahl',o);
    const rot=H.el('button','cca-r-rot',knoepfe);rot.innerHTML='<b>ROT</b><i>♥︎ ♦︎</i>';
    const schw=H.el('button','cca-r-schwarz',knoepfe);schw.innerHTML='<b>SCHWARZ</b><i>♠︎ ♣︎</i>';
    const stufe=H.el('small','',o,'');
    RS={el:o,karte,symb,vorne,zeile,verlauf,stufe,rot,schw,frei:true};
    rot.onclick=()=>risikoWahl(true);schw.onclick=()=>risikoWahl(false);
    risikoText();knopfSetzen();
  }
  function risikoText(){
    if(!RS||!D)return;
    RS.zeile.innerHTML='';H.el('span','',RS.zeile,H.chipsText(D.betrag));H.el('i','',RS.zeile,'→');H.el('b','',RS.zeile,H.chipsText(D.betrag*2));
    RS.stufe.textContent='Runde '+(D.stufe+1)+' von '+RISIKO_MAX+' · NEHMEN bucht '+H.chipsText(D.betrag);
    RS.rot.disabled=RS.schw.disabled=!RS.frei;
  }
  const FARBZEICHEN={herz:'♥︎',karo:'♦︎',pik:'♠︎',kreuz:'♣︎'};
  function risikoWahl(rot){
    if(modus!=='risiko'||!RS||!RS.frei||!D)return;
    const r=D.risiko(rot);if(!r){risikoZu();return}
    RS.frei=false;risikoText();P.ton('karte');
    RS.symb.textContent=FARBZEICHEN[r.karte.farbe];RS.vorne.className='cca-k-vorne '+(r.karte.rot?'rot':'schwarz');
    RS.karte.classList.add('auf');
    const R0=RS;
    P.nach(schnell()?300:520,()=>{
      if(RS!==R0)return;
      const m=H.el('i',r.karte.rot?'rot':'',R0.verlauf,FARBZEICHEN[r.karte.farbe]);void m;
      const kr=R0.karte.getBoundingClientRect(),br=P.buehne.getBoundingClientRect();const kx=kr.left-br.left+kr.width/2,ky=kr.top-br.top+kr.height/2;
      if(r.ok){
        R0.karte.classList.add('ok');P.ton('gewinnKlein');P.schwebe('×2',kx,ky-kr.height*.6,'#7CFF8A');P.muenzen(12,kx,ky);P.vibrieren(25);ledSoll=D.betrag;
        risikoText();knopfSetzen();
        if(!D.risikoMoeglich()){P.nach(900,()=>{if(RS!==R0)return;const b=D.betrag;nehmen();risikoZu();P.gewinn(b,D.einsatz,{titel:'GEWONNEN',x:lay.fx+lay.fb/2,y:lay.fy+lay.fh/2,oben:(lay.fy+lay.fh/2)+'px'})});return}
        P.nach(schnell()?500:850,()=>{if(RS!==R0)return;R0.karte.classList.remove('auf','ok');R0.frei=true;risikoText()});
      }else{
        R0.karte.classList.add('falsch');P.ton('verloren');P.vibrieren(90);ledSoll=0;ledWert=0;
        R0.zeile.innerHTML='';H.el('b','weg',R0.zeile,'Leider weg');
        P.nach(1400,()=>{if(RS===R0)risikoZu()});
      }
    });
  }
  function risikoNehmen(){
    if(modus!=='risiko'||!D)return;
    const b=D.betrag;nehmen();risikoZu();
    if(b>0){P.ton('muenzen');P.schwebe('+'+H.chipsText(b),lay.fx+lay.fb/2,lay.fy+lay.fh/2,'#FFE27A')}
  }
  function risikoZu(){
    if(RS){const o=RS.el;o.classList.add('weg');P.nach(220,()=>o.remove())}
    RS=null;if(modus==='risiko'){modus='bereit';EL.sperren(false)}
    knopfSetzen();
  }

  /* ======================= Auto & Turbo ======================= */
  function autoStart(n,bisFrei){
    zuMenues();if(!P.darf()){P.hinweis('Runde vorbei');return}
    auto={rest:n,bisFrei};P.ton('klick');knopfSetzen();
    if(modus==='bereit')dreh();
  }
  function autoStopp(text){
    if(!auto)return;auto=null;clearTimeout(autoT);if(text)P.hinweis(text);knopfSetzen();
  }
  function autoWeiter(Z){
    if(!auto)return;
    if(auto.bisFrei&&Z.d.serie){autoStopp('Freispiele gespielt – Auto aus');return}
    auto.rest--;
    if(auto.rest<=0){autoStopp();return}
    if(!P.darf()){autoStopp();return}
    const e=EL.wert();if(e<DEF.minEinsatz||chipsJetzt()<e){autoStopp('Zu wenig Chips – Auto aus');return}
    knopfSetzen();
    autoT=P.nach(schnell()?140:(Z.betrag>0?420:300),()=>{if(auto&&modus==='bereit')dreh()});
  }

  /* ======================= Zeichnen ======================= */
  function aktiveZellen(t){
    /* Welche Zellen gerade leuchten: aktuelle Gewinnlinie(n), Streu, ausgebreitete Walzen */
    const set=new Set();let linien=[];
    if(zeige&&zeige.n){
      const sch=schnell(),alle=sch?300:650,je=sch?260:560,a=t-zeige.start;
      if(a<alle)linien=zeige.e.linien;
      else{const idx=Math.floor((a-alle)/je)%zeige.n;linien=[zeige.e.linien[idx]];
        if(idx!==zeige.letzt&&a-alle<zeige.n*je){zeige.letzt=idx;P.ton('linie',zeige.n>1?idx/(zeige.n-1):.5)}}
      for(const Ln of linien)for(const [w,r] of Ln.zellen)set.add(w*3+r);
    }
    if(streuPuls)for(let w=0;w<5;w++)for(let r=0;r<3;r++)if(sichtbar.g[w][r]===T.wild)set.add(w*3+r);
    if(ausbreitung)for(const w of ausbreitung.walzen)for(let r=0;r<3;r++)set.add(w*3+r);
    return {set,linien};
  }
  function zeichne(dt,t){
    zeit+=dt;
    const {b,h,fx,fy,fb,fh,zb,zh,schild,schildY}=lay;
    if(!hintergrund)baueHintergrund();
    if(!glasBild)baueGlas();
    c.clearRect(0,0,b,h);
    c.drawImage(hintergrund,0,0,b,h);
    /* Leuchtschild */
    if(schild){
      const flacker=P.ruhig?1:(.88+.12*Math.sin(zeit*7)*Math.sin(zeit*2.3));
      const sy=schildY+schild/2+1;
      c.save();c.textAlign='center';c.textBaseline='middle';
      if(serie){
        c.font=Math.round(schild*.46)+'px '+H.SCHRIFT;c.shadowColor=T.farben[0];c.shadowBlur=16;c.fillStyle='#FFE27A';
        c.fillText('FREISPIELE',b/2,sy-schild*.14);c.shadowBlur=0;
        c.font='900 '+Math.max(10,Math.round(schild*.22))+'px '+H.SCHRIFT;c.fillStyle='rgba(255,255,255,.85)';c.fillText(T.frei.text,b/2,sy+schild*.27);
        if(serie.sonder){const s=schild*.8;c.drawImage(symbolBild(serie.sonder,Math.round(s*L.dpr),false),lay.rand+12,schildY+(schild-s)/2,s,s);c.drawImage(symbolBild(serie.sonder,Math.round(s*L.dpr),false),b-lay.rand-12-s,schildY+(schild-s)/2,s,s)}
      }else{
        c.font=Math.round(schild*.56)+'px '+H.SCHRIFT;c.shadowColor=T.farben[0];c.shadowBlur=14*flacker;c.globalAlpha=flacker;c.fillStyle='#FFFFFF';
        c.fillText(T.titel,b/2,sy);c.shadowBlur=0;c.globalAlpha=1;c.lineWidth=1;c.strokeStyle=T.farben[0];c.strokeText(T.titel,b/2,sy);
        c.font='900 '+Math.max(10,Math.round(schild*.2))+'px '+H.SCHRIFT;c.textAlign='right';c.fillStyle='rgba(255,255,255,.7)';
        c.fillText('●'.repeat(T.volatil)+'○'.repeat(3-T.volatil),b-lay.rand-16,sy);c.textAlign='left';c.fillText('ⓘ',lay.rand+16,sy);
      }
      c.restore();
    }
    /* Walzen */
    const ss=Math.min(zb,zh)*.88,px=Math.round(ss*L.dpr);
    const {set,linien}=aktiveZellen(t);
    const dimmen=set.size>0&&walzen.every(W=>!W.laeuft);
    c.save();c.beginPath();c.rect(fx,fy,fb,fh);c.clip();
    walzen.forEach((W,w)=>{
      const k=walzePos(W,t);
      const tempo=W.laeuft&&W._letzt!=null?Math.abs(k-W._letzt)/Math.max(.001,dt):0;W._letzt=k;
      if(W.laeuft&&!W.gestoppt){const s=(t-W.start)/1000-(W.anlauf?ANLAUF:0);if(s>=W.dauer){W.gestoppt=true;walzeGestoppt(w)}}
      const x=zelleX(w),unscharf=tempo>8&&!P.ruhig,k0=Math.floor(k);
      const aus=ausbreitung&&ausbreitung.walzen.indexOf(w)>=0&&!W.laeuft;
      const ua=aus?H.klemm((t-ausbreitung.start)/450,0,1):0;
      if(aus){c.save();const g=c.createLinearGradient(0,fy,0,fy+fh);g.addColorStop(0,'rgba(255,190,40,'+(.55*ua)+')');g.addColorStop(.5,'rgba(255,240,170,'+(.75*ua)+')');g.addColorStop(1,'rgba(255,190,40,'+(.55*ua)+')');
        c.fillStyle=g;c.fillRect(x,fy,zb,fh);c.restore()}
      for(let j=-1;j<=3;j++){
        const idx=k0+j;if(idx<0||idx>=W.band.length)continue;
        const y=fy+(idx-k)*zh;if(y>fy+fh||y+zh<fy)continue;
        let id=W.band[idx];const r=idx-1,imFenster=!W.laeuft&&r>=0&&r<3;
        if(aus&&imFenster&&id!==ausbreitung.sym){c.globalAlpha=1-ua;}
        let skal=1;
        if(imFenster&&dimmen&&set.has(w*3+r)){
          const a=(t-(zeige?zeige.start:streuPuls||t))/1000;skal=1+.07*Math.max(0,Math.sin(a*7));
          c.save();c.globalCompositeOperation='lighter';const gl=c.createRadialGradient(x+zb/2,y+zh/2,2,x+zb/2,y+zh/2,Math.max(zb,zh)*.6);
          gl.addColorStop(0,'rgba('+(SYM_FARBE[id]||'255,220,120')+',.5)');gl.addColorStop(1,'rgba('+(SYM_FARBE[id]||'255,220,120')+',0)');c.fillStyle=gl;c.fillRect(x,y,zb,zh);c.restore()}
        const d=ss*skal;c.drawImage(symbolBild(id,px,unscharf),x+(zb-d)/2,y+(zh-d)/2,d,d);
        c.globalAlpha=1;
        if(aus&&imFenster&&id!==ausbreitung.sym){const d2=ss*(.6+.4*ua);c.globalAlpha=ua;c.drawImage(symbolBild(ausbreitung.sym,px,false),x+(zb-d2)/2,y+(zh-d2)/2,d2,d2);c.globalAlpha=1}
        /* Portal-Faktor (Sternenfall-Freispiele) */
        if(imFenster&&id===T.wild&&sichtbar.m[w][r]>1){
          const mx=x+zb-14,my=y+zh-14,m=sichtbar.m[w][r];c.save();
          c.beginPath();c.arc(mx,my,12,0,7);c.fillStyle=m>=5?'#FF3D9A':m>=3?'#FFB23D':'#3DE0FF';c.shadowColor=c.fillStyle;c.shadowBlur=10;c.fill();c.shadowBlur=0;
          c.lineWidth=2;c.strokeStyle='#fff';c.stroke();c.fillStyle='#1A0A30';c.font='13px '+H.SCHRIFT;c.textAlign='center';c.textBaseline='middle';c.fillText('×'+m,mx,my+1);c.restore()}
        /* Abdunkeln, was gerade nicht gewinnt */
        if(dimmen&&imFenster&&!set.has(w*3+r)){c.fillStyle='rgba(8,2,18,.5)';c.fillRect(x,y,zb,zh)}
      }
      if(aus){c.save();c.strokeStyle='rgba(255,230,140,'+ua+')';c.lineWidth=3;c.shadowColor='#FFD447';c.shadowBlur=P.ruhig?0:14;H.rundRechteck(c,x+1.5,fy+1.5,zb-3,fh-3,8);c.stroke();c.restore()}
      if(W.spannung&&W.laeuft&&!W.gestoppt){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,80,170,'+(.14+.1*Math.sin(t/60))+')';c.fillRect(x,fy,zb,fh);c.restore()}
    });
    c.restore();
    c.drawImage(glasBild,0,0,b,h);
    /* Gewinnlinien */
    if(linien.length&&walzen.every(W=>!W.laeuft)){
      const a=(t-zeige.start)/1000;
      c.save();c.lineCap='round';c.lineJoin='round';
      for(const Ln of linien){const R=LINIEN[Ln.l],farbe=LINIEN_FARBE[Ln.l];
        c.strokeStyle=farbe;c.lineWidth=Math.max(3,zb*.06);c.shadowColor=farbe;c.shadowBlur=P.ruhig?0:12;c.globalAlpha=.6+.4*Math.abs(Math.sin(a*5));
        c.beginPath();c.moveTo(fx-2,zelleY(R[0])+zh/2);for(let w=0;w<5;w++)c.lineTo(zelleX(w)+zb/2,zelleY(R[w])+zh/2);c.lineTo(fx+fb+2,zelleY(R[4])+zh/2);c.stroke();
        c.lineWidth=2.5;for(const [w,r] of Ln.zellen){H.rundRechteck(c,zelleX(w)+2,zelleY(r)+2,zb-4,zh-4,8);c.stroke()}
        c.globalAlpha=1;c.shadowBlur=0;
        if(linien.length===1){
          const [lw,lr]=Ln.zellen[Ln.zellen.length-1];const wert=chipsAus(zeige.einsatz,Ln.wert*zeige.faktor);
          const tx=zelleX(lw)+zb/2,ty=zelleY(lr)+zh-10,text='+'+H.chipsText(wert)+(Ln.mul>1?'  (×'+Ln.mul+')':'');
          c.font='15px '+H.SCHRIFT;const tb=c.measureText(text).width+16;const bx=H.klemm(tx-tb/2,fx+2,fx+fb-tb-2);
          H.rundRechteck(c,bx,ty-12,tb,24,12);c.fillStyle='rgba(10,4,22,.88)';c.fill();c.strokeStyle=farbe;c.lineWidth=2;c.stroke();
          c.fillStyle='#FFFFFF';c.textAlign='center';c.textBaseline='middle';c.fillText(text,bx+tb/2,ty+1);
          /* Liniennummer links */
          const ny=zelleY(R[0])+zh/2;c.beginPath();c.arc(fx+11,ny,10,0,7);c.fillStyle=farbe;c.fill();c.fillStyle='#1A0A20';c.font='12px '+H.SCHRIFT;c.fillText(String(Ln.l+1),fx+11,ny+1);
        }
      }
      c.restore();
    }
    /* Info-Leiste: links Status, rechts LED-Betrag */
    if(lay.info){
      if(ledWert<ledSoll)ledWert=Math.min(ledSoll,ledWert+Math.max(1,ledSoll*dt*1.5));else if(ledWert>ledSoll)ledWert=ledSoll;
      const y=lay.infoY+lay.info/2+1,ih=lay.info;
      c.save();c.textBaseline='middle';
      const led=Math.round(ih*.46);c.font='900 '+led+'px ui-monospace,Consolas,monospace';c.textAlign='right';
      c.fillStyle='rgba(255,90,60,.18)';c.fillText('88.888.888',fx+fb-10,y);
      c.fillStyle='#FF6A3D';c.shadowColor='#FF4020';c.shadowBlur=8;c.fillText(H.chipsText(ledWert),fx+fb-10,y);c.shadowBlur=0;
      c.textAlign='left';c.font=Math.round(ih*.4)+'px '+H.SCHRIFT;
      let text,farbe='rgba(255,200,150,.9)';
      if(serie){text='FREISPIEL '+serie.i+'/'+serie.anzahl;farbe='#FFE27A'}
      else if(modus==='risiko')text='RISIKO';
      else if(D&&D.offen&&modus==='bereit'&&D.betrag>0){text='GEWINN · RISIKO?';farbe='#FFE27A'}
      else if(modus==='dreht')text=auto?'AUTO '+(auto.rest===Infinity?'∞':auto.rest):'VIEL GLÜCK!';
      else text=auto?'AUTO '+(auto.rest===Infinity?'∞':auto.rest):(ledSoll?'GEWINN':'10 LINIEN');
      c.fillStyle=farbe;c.fillText(text,fx+10,y);
      c.restore();
    }
  }
  P.schleife(zeichne);

  /* ======================= Bedienung ======================= */
  const pos=e=>{const r=L.c.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  L.c.style.touchAction='manipulation';
  L.c.addEventListener('pointerdown',e=>{
    const p=pos(e);
    if(modus==='dreht'||modus==='frei'){beschleunigen();return}
    if(lay.schild&&p.y<lay.schildY+lay.schild+6&&!serie){tabelle();return}
    if(zeige)beschleunigen();
  });
  const taste=e=>{if(e.code!=='Space'&&e.key!=='Enter')return;if(e.target&&/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName))return;e.preventDefault();hauptAktion()};
  window.addEventListener('keydown',taste);P.beimStopp(()=>window.removeEventListener('keydown',taste));

  function hauptAktion(){
    if(modus==='risiko'){risikoNehmen();return}
    if(modus==='dreht'){if(auto)autoStopp();beschleunigen();return}
    if(modus==='frei'){beschleunigen();return}
    if(auto){autoStopp();return}
    dreh();
  }

  /* --- Leiste über dem Fuß: AUTO · TURBO · GEWINNE/RISIKO --- */
  const kAuto=H.el('button','cca-k',leiste);
  const kTurbo=H.el('button','cca-k',leiste);
  const kTab=H.el('button','cca-k',leiste);
  const kRisiko=H.el('button','cca-k cca-risk',leiste);kRisiko.hidden=true;
  kAuto.onclick=()=>{P.ton('klick');if(auto){autoStopp();return}autoMenue()};
  kTurbo.onclick=()=>{turbo=!turbo;try{localStorage.setItem('cc_automat_turbo',turbo?'1':'0')}catch(e){}P.ton('klick');P.hinweis(turbo?'Turbo an – schnellere Walzen':'Turbo aus',1200);knopfSetzen()};
  kTab.onclick=()=>tabelle();
  kRisiko.onclick=()=>{P.ton('klick');risikoAuf()};
  function knopfRisiko(an){kRisiko.hidden=!an;kTab.hidden=!!an;if(an&&D)kRisiko.innerHTML='<b>RISIKO ×2</b><small>'+H.chipsText(D.betrag)+' → '+H.chipsText(D.betrag*2)+'</small>'}

  /* --- Auto-Menü --- */
  let menue=null,tabEl=null;
  function zuMenues(){if(menue){menue.remove();menue=null}if(tabEl){tabEl.remove();tabEl=null}}
  function autoMenue(){
    if(menue){zuMenues();return}
    if(modus!=='bereit'||P.vorbei())return;
    zuMenues();
    menue=H.el('div','cca-menue',P.buehne);
    H.el('b','',menue,'AUTOSTART');
    const gitter=H.el('div','cca-m-gitter',menue);
    let bisFrei=true;try{bisFrei=localStorage.getItem('cc_automat_bisfrei')!=='0'}catch(e){}
    for(const n of [10,25,50,Infinity]){const k=H.el('button','',gitter,n===Infinity?'∞':String(n));k.onclick=()=>autoStart(n,bisFrei)}
    const schalter=H.el('button','cca-m-schalter'+(bisFrei?' an':''),menue,'');
    const setzeS=()=>{schalter.className='cca-m-schalter'+(bisFrei?' an':'');schalter.innerHTML='<i></i>Bei Freispielen anhalten'};setzeS();
    schalter.onclick=()=>{bisFrei=!bisFrei;try{localStorage.setItem('cc_automat_bisfrei',bisFrei?'1':'0')}catch(e){}P.ton('klick');setzeS()};
    const zu=H.el('button','cca-m-zu',menue,'Abbrechen');zu.onclick=()=>{P.ton('klick');zuMenues()};
  }

  /* --- Gewinntabelle --- */
  function tabelle(){
    if(modus==='risiko')return;
    if(tabEl){zuMenues();P.ton('klick');return}   // zweiter Tipp schließt
    zuMenues();P.ton('klick');
    const e=Math.max(DEF.minEinsatz,EL.wert()),lin=e/ANZ_LINIEN;
    const o=tabEl=H.el('div','cca-tab',P.buehne);
    const kopf=H.el('div','cca-t-kopf',o);H.el('b','',kopf,T.name);H.el('span','',kopf,'Beträge für Einsatz '+H.chipsText(e));
    const zu=H.el('button','cca-t-zu',kopf,'✕');zu.onclick=ev=>{ev.stopPropagation();P.ton('klick');zuMenues()};
    const bild=(eltern,id,g)=>{const cv=H.el('canvas','',eltern);const px=Math.round(g*L.dpr);cv.width=cv.height=px;cv.getContext('2d').drawImage(symbolBild(id,px,false),0,0);cv.style.width=cv.style.height=g+'px';return cv};
    /* Wild/Streu */
    const w=H.el('div','cca-t-wild',o);bild(w,T.wild,54);
    const wt=H.el('div','',w);H.el('b','',wt,SYM_NAME[T.wild]+' = WILD + STREU');
    H.el('span','',wt,'Ersetzt jedes Symbol. 3 / 4 / 5 irgendwo: '+T.streu.slice(3).map(x=>H.chipsText(x*e)).join(' / ')+' und '+FREI_START+' Freispiele.');
    const f=H.el('div','cca-t-frei',o);H.el('b','',f,'FREISPIELE');
    H.el('span','',f,T.frei.art==='doppelt'?'Alle Gewinne zählen doppelt. Nochmal 3 Streu = +10.':
      T.frei.art==='ausbreiten'?'Vorher wird ein Sondersymbol gezogen. Liegt es auf 3 oder mehr Walzen, füllt es diese Walzen ganz und zahlt auf allen 10 Linien. Nochmal 3 Streu = +10.':
      'Mehr Portale, jedes mit ×2, ×3 oder ×5. Auf einer Linie werden die Faktoren malgenommen (bis ×10). Nochmal 3 Streu = +10.');
    /* Symbole, teuerste zuerst */
    const liste=H.el('div','cca-t-liste',o);
    for(const [id,,p] of T.symbole.slice().sort((a,b)=>b[2][3]-a[2][3])){
      const z=H.el('div','',liste);bild(z,id,40);const tx=H.el('div','',z);
      for(let n=5;n>=2;n--){if(!p[n-2])continue;const s=H.el('span','',tx);H.el('i','',s,n+'×');s.appendChild(document.createTextNode(' '+H.chipsText(Math.round(p[n-2]*lin))))}
    }
    /* Linien */
    H.el('b','cca-t-zw',o,'10 GEWINNLINIEN · von links nach rechts');
    const lg=H.el('div','cca-t-linien',o);
    LINIEN.forEach((Ln,l)=>{const cv=H.el('canvas','',lg);cv.width=Math.round(50*L.dpr);cv.height=Math.round(32*L.dpr);const g=cv.getContext('2d');g.scale(L.dpr,L.dpr);
      for(let w2=0;w2<5;w2++)for(let r=0;r<3;r++){g.fillStyle=Ln[w2]===r?LINIEN_FARBE[l]:'rgba(255,255,255,.14)';g.fillRect(2+w2*9.5,2+r*9.5,8,8)}
      g.fillStyle='#fff';g.font='9px '+H.SCHRIFT;g.textAlign='right';g.fillText(String(l+1),49,31)});
    H.el('small','',o,'Höchstgewinn '+MAX_QUOTE+'× Einsatz je Dreh · Rückfluss ≈ '+H.zahl(quoteCache(T.id)*100,1)+' % – mehr als im echten Casino');
    o.onclick=ev=>{if(ev.target===o){P.ton('klick');zuMenues()}};
  }

  /* --- Fuß: Einsatz + Hauptknopf --- */
  const EL=P.einsatzLeiste(P.fuss,{beiWahl:()=>knopfSetzen()});
  const knopf=P.knopf(P.fuss,'DREHEN','',hauptAktion);
  function knopfSetzen(){
    const vorbei=P.vorbei();
    kAuto.innerHTML=auto?'<b>■ AUTO</b><small>'+(auto.rest===Infinity?'∞':auto.rest)+(auto.bisFrei?' · bis Frei':'')+'</small>':'<b>AUTO</b>';
    kAuto.classList.toggle('an',!!auto);kAuto.disabled=!auto&&(vorbei||modus!=='bereit');
    kTurbo.innerHTML='<b>TURBO</b><small>'+(turbo?'an':'aus')+'</small>';kTurbo.classList.toggle('an',turbo);
    kTab.innerHTML='<b>GEWINNE</b>';kTab.disabled=modus==='risiko';
    knopf.disabled=false;knopf.classList.remove('gruen','gold');
    if(modus==='risiko'){knopf.classList.add('gruen');knopf.setze('NEHMEN','+'+H.chipsText(D?D.betrag:0));return}
    if(modus==='dreht'){if(walzen.every(W=>W.gestoppt))knopf.setze(auto?'STOPP':'WEITER',auto?'Auto beenden':'Anzeige überspringen');else knopf.setze('STOPP',auto?'Auto beenden':'schnell anhalten');return}
    if(modus==='frei'){knopf.classList.add('gold');knopf.setze('FREISPIEL',serie?serie.i+' von '+serie.anzahl:'gleich geht’s los');return}
    if(vorbei){knopf.setze('ENDE','Runde vorbei');knopf.disabled=true;return}
    if(auto){knopf.setze('STOPP','Auto · '+(auto.rest===Infinity?'∞':auto.rest));return}
    const e=EL.wert();
    if(e<DEF.minEinsatz){knopf.setze('DREHEN','zu wenig Chips');knopf.disabled=true;return}
    knopf.setze('DREHEN','Einsatz '+H.chipsText(e));
  }
  P.beiRundenende=()=>{abschliessen();knopfSetzen()};
  const iv=setInterval(()=>{if(modus==='bereit')knopfSetzen()},700);P.beimStopp(()=>clearInterval(iv));
  knopfSetzen();

  /* Bei Schließen/Rundenende: offenen Zug sofort mit dem bekannten Betrag buchen */
  function abschliessen(){
    autoStopp();zuMenues();
    if(D&&D.offen)nehmen();
    if(RS)risikoZu();
    knopfRisiko(false);
  }
  const inst={abschliessen};offeneInstanzen.add(inst);
  return {
    schliessen(){abschliessen();offeneInstanzen.delete(inst);P.zu()},
    rundenende(){abschliessen();knopfSetzen()}
  };
}

/* Quote je Thema nur einmal rechnen (für die Gewinntabelle) */
const QUOTEN={};
const quoteCache=id=>QUOTEN[id]||(QUOTEN[id]=quote(id).quote);

/* ======================= Aussehen ======================= */
H.stil&&H.imBrowser()&&H.stil('cca-stil',`
.cca-leiste{flex:none;display:flex;gap:6px;padding:7px 8px 0;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.2));position:relative;z-index:5}
.cca-k{flex:1;min-width:0;height:46px;border-radius:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;
 background:linear-gradient(180deg,#36265F,#1F1442);box-shadow:0 3px 0 rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.16);color:#fff;transition:transform .07s,filter .2s}
.cca-k b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:16px;letter-spacing:.5px}
.cca-k small{font-size:11px;font-weight:900;opacity:.85;margin-top:2px;white-space:nowrap}
.cca-k:active:not(:disabled){transform:translateY(2px)}
.cca-k:disabled{filter:grayscale(.8) brightness(.6)}
.cca-k.an{background:linear-gradient(180deg,var(--ccs-b),var(--ccs-a));box-shadow:0 3px 0 rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.4),0 0 14px rgba(255,120,180,.45)}
.cca-k.cca-risk{flex:1.6;background:linear-gradient(180deg,#FFE07A,#E39A12);color:#3A1E00;animation:ccaPuls 1.1s ease-in-out infinite}
.cca-k.cca-risk small{opacity:1}
.cca-k[hidden]{display:none}
.cca-banner{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:16px;
 background:radial-gradient(circle at 50% 45%,rgba(60,20,90,.8),rgba(8,2,18,.94) 70%);animation:ccaRein .35s cubic-bezier(.2,1.4,.4,1)}
.cca-banner.weg{opacity:0;transition:opacity .25s}
.cca-banner>b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:clamp(34px,11vw,62px);line-height:1;color:#FFE27A;
 text-shadow:0 4px 0 #7A3E00,0 0 26px rgba(255,200,60,.9),0 0 60px var(--ccs-a);animation:ccaPuls 1s ease-in-out infinite}
.cca-banner>span{font-size:16px;font-weight:900;color:#fff;max-width:300px}
.cca-banner>em{font-style:normal;font-family:var(--font-display,${H.SCHRIFT});font-size:18px;color:#FFE27A}
.cca-wahl{width:118px;height:118px;border-radius:22px;display:grid;place-items:center;background:radial-gradient(circle,#FFF4CF,#E8B640 70%,#8A5A00);box-shadow:0 0 0 3px #FFF2B0,0 0 30px rgba(255,200,60,.7)}
.cca-wahl canvas{width:104px;height:104px}
.cca-wahl.fertig{animation:ccaPop .5s cubic-bezier(.2,1.8,.4,1)}
.cca-menue{position:absolute;left:8px;right:8px;bottom:8px;z-index:8;padding:12px;border-radius:18px;background:rgba(14,6,30,.96);border:1px solid rgba(255,214,120,.35);
 box-shadow:0 10px 40px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:9px;animation:ccaRein .22s ease-out}
.cca-menue>b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:17px;color:#FFE27A;text-align:center;letter-spacing:1px}
.cca-m-gitter{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.cca-m-gitter button{height:52px;border-radius:14px;font-family:var(--font-display,${H.SCHRIFT});font-size:22px;color:#fff;background:linear-gradient(180deg,var(--ccs-b),var(--ccs-a));box-shadow:0 4px 0 rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.4)}
.cca-m-gitter button:active{transform:translateY(3px)}
.cca-m-schalter{height:44px;border-radius:12px;background:rgba(255,255,255,.07);display:flex;align-items:center;gap:10px;padding:0 12px;font-size:14px;font-weight:900;color:#fff}
.cca-m-schalter i{width:38px;height:22px;border-radius:99px;background:rgba(255,255,255,.2);position:relative;flex:none;transition:background .2s}
.cca-m-schalter i::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .2s}
.cca-m-schalter.an i{background:#2FD27E}.cca-m-schalter.an i::after{transform:translateX(16px)}
.cca-m-zu{height:44px;border-radius:12px;font-size:14px;font-weight:900;color:rgba(255,255,255,.75)}
.cca-tab{position:absolute;inset:6px;z-index:9;border-radius:16px;background:rgba(10,4,22,.97);border:1px solid rgba(255,214,120,.35);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,214,120,.4) transparent;
 padding:10px 12px 14px;display:flex;flex-direction:column;gap:10px;animation:ccaRein .2s ease-out}
.cca-t-kopf{display:flex;align-items:center;gap:8px;position:sticky;top:-10px;z-index:1;margin:-10px -12px 0;padding:8px 10px 8px 12px;background:rgba(10,4,22,.97);border-bottom:1px solid rgba(255,214,120,.18)}
.cca-t-kopf b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:20px;color:#FFE27A}
.cca-t-kopf span{flex:1;font-size:12px;color:rgba(255,255,255,.7)}
.cca-t-zu{width:44px;height:44px;border-radius:12px;font-size:20px;background:rgba(255,255,255,.08);flex:none}
.cca-t-wild{display:flex;gap:10px;align-items:center;padding:8px;border-radius:12px;background:rgba(255,214,120,.1);border:1px solid rgba(255,214,120,.3)}
.cca-t-wild b,.cca-t-frei b,.cca-t-zw{display:block;font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:15px;color:#FFE27A;letter-spacing:.4px}
.cca-t-wild span,.cca-t-frei span{font-size:13px;line-height:1.3;color:#fff}
.cca-t-frei{padding:0 4px}
.cca-t-liste{display:grid;grid-template-columns:1fr;gap:5px}
.cca-t-liste>div{display:flex;align-items:center;gap:10px;padding:3px 6px;border-radius:10px;background:rgba(255,255,255,.04)}
.cca-t-liste>div>div{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:14px;font-weight:900;font-variant-numeric:tabular-nums}
.cca-t-liste i{font-style:normal;color:rgba(255,214,120,.8);font-size:12px}
.cca-t-linien{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;justify-items:center}
.cca-t-linien canvas{width:50px;height:32px}
.cca-tab small{font-size:12px;color:rgba(255,255,255,.65);text-align:center}
.cca-risiko{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px;
 background:radial-gradient(circle at 50% 40%,rgba(40,10,60,.88),rgba(6,2,14,.96) 75%);animation:ccaRein .25s ease-out}
.cca-risiko.weg{opacity:0;transition:opacity .2s}
.cca-risiko>small{font-size:12.5px;font-weight:900;letter-spacing:1px;color:rgba(255,255,255,.7)}
.cca-r-betrag{display:flex;align-items:baseline;gap:10px;font-family:var(--font-display,${H.SCHRIFT});font-variant-numeric:tabular-nums}
.cca-r-betrag span{font-size:22px;color:#fff}.cca-r-betrag i{font-style:normal;color:rgba(255,255,255,.5)}
.cca-r-betrag b{font-weight:400;font-size:30px;color:#FFE27A;text-shadow:0 0 14px rgba(255,200,60,.7)}
.cca-r-betrag b.weg{color:#FF7A8E;text-shadow:none}
.cca-karte{width:clamp(78px,24vw,112px);aspect-ratio:5/7;perspective:600px}
.cca-k-in{position:relative;width:100%;height:100%;transition:transform .45s cubic-bezier(.3,1.3,.5,1);transform-style:preserve-3d}
.cca-karte.auf .cca-k-in{transform:rotateY(180deg)}
.cca-k-hinten,.cca-k-vorne{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 8px 20px rgba(0,0,0,.5)}
.cca-k-hinten{background:repeating-linear-gradient(45deg,#6A1FB0 0 8px,#4A1290 8px 16px);border:4px solid #fff}
.cca-k-hinten::after{content:"CC";position:absolute;inset:0;display:grid;place-items:center;font-family:var(--font-display,${H.SCHRIFT});font-size:26px;color:#FFE27A;text-shadow:0 2px 0 rgba(0,0,0,.4)}
.cca-k-vorne{transform:rotateY(180deg);background:linear-gradient(180deg,#FFFFFF,#EDE6F4);display:grid;place-items:center;font-size:clamp(46px,14vw,70px)}
.cca-k-vorne.rot{color:#E0103A}.cca-k-vorne.schwarz{color:#1A1A24}
.cca-karte.ok .cca-k-vorne{box-shadow:0 0 0 4px #4DFF9A,0 0 30px rgba(80,255,150,.8)}
.cca-karte.falsch .cca-k-vorne{box-shadow:0 0 0 4px #FF4F6A,0 0 30px rgba(255,60,90,.8)}
.cca-karte.falsch{animation:ccaWackel .4s}
.cca-r-verlauf{display:flex;gap:6px;min-height:24px;font-size:20px;color:#fff}
.cca-r-verlauf i{font-style:normal;width:24px;height:24px;border-radius:6px;background:#fff;color:#1A1A24;display:grid;place-items:center;font-size:16px}
.cca-r-verlauf i.rot{color:#E0103A}
.cca-r-wahl{display:flex;gap:10px;width:100%;max-width:340px}
.cca-r-wahl button{flex:1;height:58px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;color:#fff;box-shadow:0 5px 0 rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.35)}
.cca-r-wahl b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:20px}.cca-r-wahl i{font-style:normal;font-size:15px;opacity:.9}
.cca-r-rot{background:linear-gradient(180deg,#FF6A80,#C0103A)}.cca-r-schwarz{background:linear-gradient(180deg,#4A4A5E,#16161F)}
.cca-r-wahl button:active:not(:disabled){transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.45)}
.cca-r-wahl button:disabled{filter:brightness(.55)}
@keyframes ccaPuls{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes ccaRein{from{opacity:0;transform:scale(.94)}}
@keyframes ccaPop{0%{transform:scale(.7)}60%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes ccaWackel{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@media (prefers-reduced-motion: reduce){.cca-k.cca-risk,.cca-banner>b{animation:none}}
`);

const DEF={
  id:'automat',name:'Spielautomat',emoji:'🎰',
  regel:'Gleiche Symbole von links auf 10 Linien – 3 Wilds bringen Freispiele.',
  anleitung:'Einsatz wählen und DREHEN tippen; AUTO und TURBO helfen beim Dauerspielen. Das Wild ersetzt jedes Symbol, 3 davon irgendwo starten 10 Freispiele. Nach einem Gewinn kannst du freiwillig RISIKO spielen (Rot/Schwarz verdoppelt).',
  minEinsatz:10,maxEinsatz:null,
  maxQuote:MAX_QUOTE,
  gemeinsam:false,
  vollbild:true,
  THEMEN,LINIEN,
  simulieren,
  /* Bot: ein Dreh am Automaten seiner Station – Freispiele inklusive (ein Eintrag) */
  bot(rng,chips,ctx){
    const thema=(ctx&&ctx.station&&ctx.station.thema)||'frucht';
    const e=H.botEinsatz(rng,chips,DEF.minEinsatz,DEF.maxEinsatz);
    if(!e)return [];
    const r=simulieren(rng,e,{thema});
    return [{einsatz:e,gewinn:r.gewinn,extra:r.extra}];
  },
  rundenende(){for(const i of offeneInstanzen)i.abschliessen()},
  oeffnen,
  _quote:quote,_drehen:(rng,thema)=>drehen(rng,themaVon(thema)),_bewerten:bewerten,_ziehen:ziehen,_neuerZug:(thema,einsatz,setzen,rng)=>neuerZug(themaVon(thema),einsatz,setzen,rng),
  _konst:{MAX_QUOTE,JACKPOT_AB,RISIKO_MAX,FREI_START,MAX_FREI,ANZ_LINIEN}
};
CC.registrieren(DEF);
})(this);
