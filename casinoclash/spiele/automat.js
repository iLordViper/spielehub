/* ==========================================================================
   CASINOCLASH · SPIELAUTOMAT (casinoclash/spiele/automat.js)
   --------------------------------------------------------------------------
   3 Walzen, 3 sichtbare Reihen, 5 Gewinnlinien. Drei Themen mit
   unterschiedlicher Volatilität (station.thema):
     'frucht'  Fruchtgold  – ruhig:  oft kleine Gewinne, Jackpot 50×
     'gold'    Goldrausch  – mittel: seltener, Jackpot 150×
     'weltall' Sternenfall – wild:   selten, aber Jackpot 500×
   Alle Symbole sind selbst gezeichnet (Canvas-Pfade), keine Bilder.
   Vertrag: docs/casinoclash-schnittstellen.md, Abschnitt 3.

   BEDIENUNG
     Einsatz-Chip wählen → „DREHEN“ tippen, den Hebel rechts nach unten ziehen
     oder die Leertaste drücken. Tippen auf die Walzen während des Drehens
     stoppt sie sofort (Ergebnis steht beim Start schon fest). Tippen auf das
     Leuchtschild zeigt die Gewinntabelle.

   REGELN (eine Linie, links nach rechts)
     3 gleiche Symbole → DREI[symbol] Linieneinsätze.
     Nur Fruchtgold: Kirsche ganz links zahlt auch allein (1) oder doppelt (3).
     Gold/Weltall: zwei Top-Symbole links zahlen eine kleine Trostprämie.
     Linieneinsatz = Einsatz ÷ 5 (alle 5 Linien spielen immer).
     Höchstgewinn je Dreh = Jackpot des Themas (Deckel, auch wenn mehrere
     Linien gleichzeitig treffen) → maxQuote = 500 (Sternenfall).
     extra: {jackpot:true} bei 3× Top-Symbol, faktor = gewinn ÷ einsatz.

   ZUFALL: jede der 9 Zellen wird unabhängig gewichtet gezogen (GEWICHT).
   Dadurch lässt sich die Quote exakt ausrechnen:
     Quote = Σ q³·DREI + Σ q²(1−q)·ZWEI + Σ q(1−q)·EINS   (q = Gewicht/Summe)
   (_quote(thema) rechnet das, der Test vergleicht mit 1 Mio. Simulationen).

   SO FÜGST DU EIN NEUES THEMA HINZU
     1. In THEMEN einen Eintrag anlegen (name, titel, farben, volatil 1–3,
        walze = Farbe der Walzen, symbole [[id, gewicht, drei]], zwei/eins).
        Das LETZTE Symbol ist das Jackpot-Symbol.
     2. Für neue Symbol-ids in SYMBOLE eine Zeichenfunktion (ctx, s) ergänzen
        (s = Kantenlänge, Mitte = s/2).
     3. Quote prüfen: node casinoclash/spiele/spiele.test.js (Band 94–97 %).
        Faustregel: Gewicht eines Symbols +1 → seine 3er-Wahrscheinlichkeit
        steigt stark (hoch 3!) – lieber an den Auszahlungen DREI drehen.
     4. In karte.js einer Station thema:'<neu>' geben.
   ========================================================================== */
(function(root){
'use strict';
const CC=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.CCSpiele;
const H=CC.helfer;

/* ======================= QUOTEN-TABELLE ===========================
   symbole: [id, gewicht je Zelle, Auszahlung für 3 gleiche (in Linieneinsätzen)]
   zwei:    {id: [zwei links, eins links]}  (Linieneinsätze, 0 = nichts)
   Quoten exakt (Formel oben):  frucht 95,84 %  gold 96,17 %  weltall 95,29 %
   ================================================================== */
const THEMEN={
  frucht:{name:'Fruchtgold',titel:'FRUCHTGOLD',volatil:1,farben:['#FF3D7F','#FFB23D'],walze:'hell',
    symbole:[['kirsche',7,10],['zitrone',8,15],['pflaume',7,20],['traube',5,40],['melone',4,75],['glocke',3,125],['sieben',2,250]],
    zwei:{kirsche:[3,1]}},
  gold:{name:'Goldrausch',titel:'GOLDRAUSCH',volatil:2,farben:['#FFC93D','#B8730A'],walze:'creme',
    symbole:[['klee',8,7],['hufeisen',7,15],['glocke',5,30],['barren',4,60],['diamant',2,200],['krone',1,750]],
    zwei:{krone:[10,0]}},
  weltall:{name:'Sternenfall',titel:'STERNENFALL',volatil:3,farben:['#3DE0FF','#9B4DFF'],walze:'dunkel',
    symbole:[['mond',9,4],['planet',7,10],['stern',5,30],['rakete',3,100],['kristall',2,400],['sieben7',1,2500]],
    zwei:{sieben7:[10,0]}}
};
/* Gewinnlinien: Reihe je Walze (0 oben, 1 Mitte, 2 unten) */
const LINIEN=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]];
const LINIEN_FARBE=['#FFE14D','#FF4FA0','#45E6FF','#7CFF6B','#FF8A3D'];
const ANZ_LINIEN=LINIEN.length;

/* Vorberechnet je Thema: Gewichte, Top-Symbol, Deckel */
for(const k in THEMEN){const T=THEMEN[k];T.id=k;T.ids=T.symbole.map(s=>s[0]);T.gewichte=T.symbole.map(s=>s[1]);
  T.drei={};T.symbole.forEach(s=>T.drei[s[0]]=s[2]);T.top=T.ids[T.ids.length-1];T.deckel=T.drei[T.top];}
const themaVon=x=>THEMEN[(x&&x.thema)||x]||THEMEN.frucht;

/* ---------- Regeln (rein, ohne DOM) ---------- */
/* raster[walze][reihe] = symbol-id */
function ziehen(rng,T){const g=[];for(let w=0;w<3;w++){g.push([]);for(let r=0;r<3;r++)g[w].push(T.ids[H.gewichtet(rng,T.gewichte)])}return g}
function linieWert(T,a,b,c){
  if(a===b&&b===c)return T.drei[a];
  const z=T.zwei&&T.zwei[a];if(!z)return 0;
  return a===b?z[0]:z[1];
}
/* → {einheiten (Linieneinsätze, gedeckelt), linien:[{l, wert, zellen:[[w,r]…]}], jackpot} */
function auswerten(T,g){
  let summe=0,jackpot=false;const linien=[];
  LINIEN.forEach((L,l)=>{
    const a=g[0][L[0]],b=g[1][L[1]],c=g[2][L[2]];
    const v=linieWert(T,a,b,c);if(!v)return;
    const drei=a===b&&b===c;const n=drei?3:(a===b?2:1);
    if(drei&&a===T.top)jackpot=true;
    linien.push({l,wert:v,zellen:[[0,L[0]],[1,L[1]],[2,L[2]]].slice(0,n)});summe+=v;
  });
  return {einheiten:Math.min(summe,T.deckel),linien,jackpot};
}
const auszahlung=(einsatz,einheiten)=>Math.round(einsatz*einheiten/ANZ_LINIEN);
function simulieren(rng,einsatz,wahl){
  const T=themaVon(wahl);const g=ziehen(rng,T);const e=auswerten(T,g);
  const gewinn=auszahlung(einsatz,e.einheiten);
  const extra={};if(gewinn>0)extra.faktor=Math.round(gewinn/einsatz*100)/100;if(e.jackpot)extra.jackpot=true;
  return {gewinn,extra};
}
/* Exakte Quote (ohne Deckel – der wirkt nur bei Jackpot + weiterer Linie) */
function quote(thema){
  const T=THEMEN[thema];const W=T.gewichte.reduce((a,b)=>a+b,0);let E=0;
  for(const [id,w,p] of T.symbole){const q=w/W;E+=q*q*q*p;const z=T.zwei&&T.zwei[id];if(z)E+=q*q*(1-q)*z[0]+q*(1-q)*z[1]}
  return E;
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

const SYM_FARBE={kirsche:'255,60,90',zitrone:'255,230,60',pflaume:'190,90,255',traube:'170,90,255',melone:'255,90,110',glocke:'255,200,60',sieben:'255,60,60',
  klee:'110,255,110',hufeisen:'255,200,80',barren:'255,210,70',diamant:'120,230,255',krone:'255,215,80',
  mond:'255,235,140',planet:'255,150,90',stern:'255,230,90',rakete:'255,120,80',kristall:'255,120,240',sieben7:'80,230,255'};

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
  const P=H.platte(el,opt,DEF,{farbe:T.farben,titel:'🎰 '+((opt.station&&opt.station.name)||T.name)});
  const L=P.leinwand(P.buehne);
  const c=L.ctx;
  let lay=null,hintergrund=null;

  /* --- Walzen-Zustand --- */
  const fuell=()=>T.ids[H.gewichtet(P.zufall,T.gewichte)];
  let raster=ziehen(P.zufall,T);
  const walzen=[0,1,2].map(w=>({band:[fuell(),raster[w][0],raster[w][1],raster[w][2],fuell()],k:1,von:1,start:0,dauer:0,laeuft:false,gestoppt:true,feder:0,anlauf:0,stoppTon:false,v:0}));
  let dreht=false,zug=null,ergebnis=null,gewinnZeit=0,linienZeige=[],hebel=0,hebelZiel=0,spannung=false,ledWert=0,ledSoll=0,zeit=0;

  /* --- Layout aus Bühnengröße --- */
  function layout(){
    const b=L.b,h=L.h,rand=10;
    const schild=h>=300?44:h>=236?32:0;
    const led=h>=330?26:0;
    const hebelB=b>=330?30:0;
    const verfH=h-schild-led-2*rand-10;
    const zelle=Math.max(30,Math.floor(Math.min((b-2*rand-hebelB-34)/3,verfH/3)));
    const fb=zelle*3+8,fh=zelle*3;
    const fx=Math.round((b-hebelB-fb)/2+(hebelB?4:0)),fy=Math.round(rand+schild+(verfH-fh)/2+4);
    lay={b,h,schild,led,hebelB,zelle,fb,fh,fx,fy,spalt:4,ledY:fy+fh+10,hebelX:fx+fb+16};
    hintergrund=null;
  }
  L.beiGroesse=layout;layout();

  /* --- Statischer Hintergrund (einmal je Größe gerendert) --- */
  function baueHintergrund(){
    const {b,h,fx,fy,fb,fh,schild}=lay,dpr=L.dpr;
    const cv=document.createElement('canvas');cv.width=Math.round(b*dpr);cv.height=Math.round(h*dpr);const g=cv.getContext('2d');g.scale(dpr,dpr);
    /* Gehäuse */
    const gh=g.createLinearGradient(0,0,b,0);
    gh.addColorStop(0,'rgba(0,0,0,.55)');gh.addColorStop(.5,'rgba(255,255,255,.04)');gh.addColorStop(1,'rgba(0,0,0,.55)');
    H.rundRechteck(g,6,6,b-12,h-12,18);const korpus=g.createLinearGradient(0,0,0,h);
    korpus.addColorStop(0,T.id==='weltall'?'#1A1450':T.id==='gold'?'#2A1C06':'#4A0F3A');korpus.addColorStop(1,T.id==='weltall'?'#07051C':T.id==='gold'?'#120A00':'#1A0520');
    g.fillStyle=korpus;g.fill();g.fillStyle=gh;g.fill();
    g.lineWidth=3;const chrom=g.createLinearGradient(0,0,0,h);chrom.addColorStop(0,'#FFFFFF');chrom.addColorStop(.25,'#9A9AB0');chrom.addColorStop(.5,'#F0F0FF');chrom.addColorStop(1,'#55556A');g.strokeStyle=chrom;g.stroke();
    /* Weltall: Sterne im Gehäuse */
    if(T.id==='weltall'){g.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<40;i++){const x=(i*97)%b,y=(i*53+i*i*7)%h;g.fillRect(x,y,1,1)}}
    if(T.id==='gold'){g.strokeStyle='rgba(255,200,80,.08)';g.lineWidth=1;for(let i=-h;i<b;i+=14){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke()}}
    /* Schild-Grund */
    if(schild){H.rundRechteck(g,16,12,b-32-lay.hebelB,schild-6,10);g.fillStyle='rgba(0,0,0,.55)';g.fill();g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.stroke()}
    /* Fensterrahmen */
    H.rundRechteck(g,fx-9,fy-9,fb+18,fh+18,14);const rahmen=g.createLinearGradient(0,fy-9,0,fy+fh+9);
    rahmen.addColorStop(0,'#FFF6D0');rahmen.addColorStop(.15,T.farben[1]);rahmen.addColorStop(.5,'#5A3A10');rahmen.addColorStop(.85,T.farben[1]);rahmen.addColorStop(1,'#FFF6D0');
    g.fillStyle=rahmen;g.fill();
    H.rundRechteck(g,fx-3,fy-3,fb+6,fh+6,9);g.fillStyle='#050208';g.fill();
    /* Walzen-Hintergrund (Zylinder) */
    for(let w=0;w<3;w++){const x=fx+w*(lay.zelle+lay.spalt);
      const z=g.createLinearGradient(0,fy,0,fy+fh);
      if(T.walze==='dunkel'){z.addColorStop(0,'#05061A');z.addColorStop(.5,'#1C2060');z.addColorStop(1,'#05061A')}
      else if(T.walze==='creme'){z.addColorStop(0,'#5A4A30');z.addColorStop(.18,'#F4E6C4');z.addColorStop(.5,'#FFF8E6');z.addColorStop(.82,'#F4E6C4');z.addColorStop(1,'#5A4A30')}
      else{z.addColorStop(0,'#6A5A70');z.addColorStop(.18,'#F2EEF6');z.addColorStop(.5,'#FFFFFF');z.addColorStop(.82,'#F2EEF6');z.addColorStop(1,'#6A5A70')}
      g.fillStyle=z;g.fillRect(x,fy,lay.zelle,fh)}
    /* Linien-Marken links/rechts */
    const rowY=r=>fy+lay.zelle*(r+.5);
    const marke=(x,y,n)=>{g.beginPath();g.arc(x,y,6.5,0,7);g.fillStyle=LINIEN_FARBE[n];g.fill();g.fillStyle='#1A0A20';g.font='900 9px '+H.SCHRIFT;g.textAlign='center';g.textBaseline='middle';g.fillText(String(n+1),x,y+.5)};
    if(fx>=20){marke(fx-15,rowY(1),0);marke(fx-15,rowY(0)-8,1);marke(fx-15,rowY(2)+8,2);marke(fx-15,rowY(0)+9,3);marke(fx-15,rowY(2)-9,4)}
    hintergrund=cv;
  }
  /* Glas-Spiegelung über den Walzen */
  function glas(){
    const {fx,fy,fb,fh}=lay;
    const g=c.createLinearGradient(0,fy,0,fy+fh);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(.16,'rgba(0,0,0,0)');g.addColorStop(.84,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');
    c.fillStyle=g;c.fillRect(fx,fy,fb,fh);
    c.save();c.beginPath();c.rect(fx,fy,fb,fh);c.clip();
    const s=c.createLinearGradient(fx,fy,fx+fb*.6,fy+fh);s.addColorStop(0,'rgba(255,255,255,.16)');s.addColorStop(.35,'rgba(255,255,255,.04)');s.addColorStop(.36,'rgba(255,255,255,0)');c.fillStyle=s;c.fillRect(fx,fy,fb,fh);c.restore();
  }

  /* --- Walzen-Bewegung --- */
  const STOPP_UEBER=.22;     // so weit schießt die Walze über das Ziel hinaus (in Zellen)
  const ANLAUF=.13;          // kurzes Zurückziehen vor dem Losdrehen (s)
  function walzePos(W,t){
    if(!W.laeuft)return W.k;
    const s=(t-W.start)/1000;
    if(s<ANLAUF&&W.anlauf){return W.von+.28*Math.sin(Math.PI*s/ANLAUF)}
    const u=(s-(W.anlauf?ANLAUF:0))/W.dauer;
    if(u<1){const f=1-Math.pow(1-Math.max(0,u),2.2);return W.von-(W.von-1+STOPP_UEBER)*f}
    /* Nachfedern */
    const x=(s-(W.anlauf?ANLAUF:0))-W.dauer;
    if(x<.45)return 1-STOPP_UEBER*Math.exp(-x*9)*Math.cos(x*17);
    W.laeuft=false;W.k=1;return 1;
  }
  function drehStart(){
    if(dreht||!P.aktiv)return;
    if(!P.darf()){P.hinweis('Runde vorbei – keine neuen Einsätze');return}
    const einsatz=EL.wert();
    if(einsatz<DEF.minEinsatz){P.hinweis('Zu wenig Chips');P.ton('verloren');return}
    const z=P.setzen(einsatz,{spiel:'automat',thema:T.id});
    if(!z){P.hinweis('Einsatz geht nicht');return}
    zug=z;dreht=true;spannung=false;linienZeige=[];ergebnis=null;ledSoll=0;ledWert=0;
    P.ton('walze');P.ton('chip');P.vibrieren(15);hebelZiel=1;P.nach(260,()=>{hebelZiel=0});
    /* Ergebnis steht sofort fest */
    raster=ziehen(P.zufall,T);
    const e=auswerten(T,raster);const gewinn=auszahlung(einsatz,e.einheiten);
    ergebnis={e,gewinn,einsatz};
    /* Spannung: zwei gleiche teure Symbole auf einer Linie nach Walze 1+2 → Walze 3 läuft länger */
    const teuer=T.ids.slice(-3);
    spannung=LINIEN.some(Ln=>raster[0][Ln[0]]===raster[1][Ln[1]]&&teuer.indexOf(raster[0][Ln[0]])>=0);
    const t=performance.now();
    walzen.forEach((W,w)=>{
      const dauer=(P.ruhig?.55:1.0)+w*(P.ruhig?.18:.34)+(w===2&&spannung&&!P.ruhig?1.0:0);
      const n=Math.max(6,Math.round(dauer*(P.ruhig?14:24)));
      /* Band: [füll, ziel0, ziel1, ziel2, …füll…, alt0, alt1, alt2, füll] */
      const alt=[0,1,2,3].map(j=>W.band[Math.min(W.band.length-1,Math.floor(W.k)+j)]);
      const band=[fuell(),raster[w][0],raster[w][1],raster[w][2]];
      for(let i=0;i<n;i++)band.push(fuell());
      band.push(alt[0],alt[1],alt[2],alt[3]);
      W.band=band;W.von=band.length-4;W.k=W.von;W.start=t;W.dauer=dauer;W.laeuft=true;W.gestoppt=false;W.anlauf=!P.ruhig;W.stoppTon=false;
    });
    EL.sperren(true);knopfSetzen();
  }
  /* Tippen beim Drehen: alle Walzen schnell stoppen */
  function schnellStopp(){
    if(!dreht)return;const t=performance.now();
    walzen.forEach((W,w)=>{if(!W.laeuft||W.gestoppt)return;
      const k=walzePos(W,t);if(k<1.6)return;
      W.von=k;W.start=t-(W.anlauf?ANLAUF*1000:0);W.dauer=.2+w*.09;});
  }
  function walzeGestoppt(w){
    P.ton('walzeStopp');P.vibrieren(8);
    if(w===1&&spannung){P.licht('spannung',1200)}
    if(walzen.every(W=>W.gestoppt))fertig();
  }
  function fertig(){
    dreht=false;
    const r=ergebnis;
    if(zug&&!zug.fertig){const x={};if(r.gewinn>0)x.faktor=Math.round(r.gewinn/r.einsatz*100)/100;if(r.e.jackpot)x.jackpot=true;zug.ende(r.gewinn,x)}
    zug=null;
    if(r.gewinn>0){
      linienZeige=r.e.linien;gewinnZeit=performance.now();ledSoll=r.gewinn;
      const mitte={x:lay.fx+lay.fb/2,y:lay.fy+lay.fh/2};
      P.gewinn(r.gewinn,r.einsatz,{jackpot:r.e.jackpot,x:mitte.x,y:mitte.y});
      for(const Ln of r.e.linien)for(const [w,rr] of Ln.zellen)P.funken(6,lay.fx+w*(lay.zelle+lay.spalt)+lay.zelle/2,lay.fy+rr*lay.zelle+lay.zelle/2,'rgba('+SYM_FARBE[raster[w][rr]]+',.9)');
    }
    EL.sperren(false);knopfSetzen();
  }
  /* Bei Schließen/Rundenende: Zug sofort abrechnen (Animation darf weiterlaufen) */
  function abschliessen(){
    if(zug&&!zug.fertig&&ergebnis){const r=ergebnis;const x={};if(r.gewinn>0)x.faktor=Math.round(r.gewinn/r.einsatz*100)/100;if(r.e.jackpot)x.jackpot=true;zug.ende(r.gewinn,x)}
  }

  /* --- Zeichnen --- */
  function zeichne(dt,t){
    zeit+=dt;
    const {b,h,fx,fy,fb,fh,zelle,spalt,schild}=lay;
    if(!hintergrund)baueHintergrund();
    c.clearRect(0,0,b,h);
    c.drawImage(hintergrund,0,0,b,h);
    /* Leuchtschild */
    if(schild){
      const flacker=P.ruhig?1:(.86+.14*Math.sin(zeit*7)*Math.sin(zeit*2.3));
      c.save();c.font=Math.round(schild*.52)+'px '+H.SCHRIFT;c.textAlign='center';c.textBaseline='middle';
      const sx=(b-lay.hebelB)/2,sy=12+(schild-6)/2+1;
      c.shadowColor=T.farben[0];c.shadowBlur=14*flacker;c.fillStyle='#FFFFFF';c.globalAlpha=flacker;c.fillText(T.titel,sx,sy);
      c.shadowBlur=0;c.globalAlpha=1;c.lineWidth=1;c.strokeStyle=T.farben[0];c.strokeText(T.titel,sx,sy);
      /* Volatilität als Punkte */
      c.font='900 10px '+H.SCHRIFT;c.textAlign='right';c.fillStyle='rgba(255,255,255,.75)';
      c.fillText('●'.repeat(T.volatil)+'○'.repeat(3-T.volatil),b-24-lay.hebelB,sy);c.textAlign='left';c.fillText('ⓘ',24,sy);
      c.restore();
    }
    /* Walzen */
    const px=Math.round(zelle*.84*L.dpr),ss=zelle*.84;
    c.save();c.beginPath();c.rect(fx,fy,fb,fh);c.clip();
    walzen.forEach((W,w)=>{
      const k=walzePos(W,t);
      const tempo=W.laeuft?Math.abs(k-(W._letzt==null?k:W._letzt))/Math.max(.001,dt):0;W._letzt=k;
      if(W.laeuft&&!W.gestoppt){const s=(t-W.start)/1000-(W.anlauf?ANLAUF:0);if(s>=W.dauer){W.gestoppt=true;walzeGestoppt(w)}}
      const x=fx+w*(zelle+spalt);const unscharf=tempo>9&&!P.ruhig;
      const k0=Math.floor(k);
      for(let j=-1;j<=3;j++){
        const idx=k0+j;if(idx<0||idx>=W.band.length)continue;
        const y=fy+(idx-k)*zelle;if(y>fy+fh||y+zelle<fy)continue;
        const id=W.band[idx];
        /* Gewinn-Zelle? */
        let gewinnZelle=false;
        if(!W.laeuft&&linienZeige.length&&idx>=1&&idx<=3){const r=idx-1;gewinnZelle=linienZeige.some(Ln=>Ln.zellen.some(z=>z[0]===w&&z[1]===r))}
        let skal=1;
        if(gewinnZelle){const a=(t-gewinnZeit)/1000;skal=1+.08*Math.max(0,Math.sin(a*7))*(a<6?1:.4);
          c.save();c.globalCompositeOperation='lighter';const gl=c.createRadialGradient(x+zelle/2,y+zelle/2,2,x+zelle/2,y+zelle/2,zelle*.6);
          gl.addColorStop(0,'rgba('+SYM_FARBE[id]+',.55)');gl.addColorStop(1,'rgba('+SYM_FARBE[id]+',0)');c.fillStyle=gl;c.fillRect(x,y,zelle,zelle);c.restore()}
        const bild=symbolBild(id,px,unscharf);
        const d=ss*skal;c.drawImage(bild,x+(zelle-d)/2,y+(zelle-d)/2,d,d);
      }
      /* Spannung: Walze 3 leuchtet */
      if(w===2&&spannung&&W.laeuft&&!W.gestoppt){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,80,170,'+(.14+.1*Math.sin(t/60))+')';c.fillRect(x,fy,zelle,fh);c.restore()}
    });
    c.restore();
    /* Trennstege */
    for(let w=1;w<3;w++){const x=fx+w*(zelle+spalt)-spalt;const g=c.createLinearGradient(x,0,x+spalt,0);g.addColorStop(0,'#2A2030');g.addColorStop(.5,'#9A8AA0');g.addColorStop(1,'#2A2030');c.fillStyle=g;c.fillRect(x,fy,spalt,fh)}
    glas();
    /* Gewinnlinien */
    if(linienZeige.length&&!dreht){
      const a=(t-gewinnZeit)/1000;
      /* erst alle zusammen, dann reihum */
      const zeigen=a<1.6?linienZeige:[linienZeige[Math.floor((a-1.6)/1.1)%linienZeige.length]];
      c.save();c.lineCap='round';c.lineJoin='round';
      for(const Ln of zeigen){const R=LINIEN[Ln.l];
        c.strokeStyle=LINIEN_FARBE[Ln.l];c.lineWidth=4;c.shadowColor=LINIEN_FARBE[Ln.l];c.shadowBlur=P.ruhig?0:12;c.globalAlpha=.55+.45*Math.abs(Math.sin(a*5));
        c.beginPath();c.moveTo(fx-4,fy+zelle*(R[0]+.5));for(let w=0;w<3;w++)c.lineTo(fx+w*(zelle+spalt)+zelle/2,fy+zelle*(R[w]+.5));c.lineTo(fx+fb+4,fy+zelle*(R[2]+.5));c.stroke();
        for(const [w,r] of Ln.zellen){c.lineWidth=2.5;H.rundRechteck(c,fx+w*(zelle+spalt)+3,fy+r*zelle+3,zelle-6,zelle-6,8);c.stroke()}
      }
      c.restore();
    }
    /* LED-Anzeige */
    if(lay.led){
      if(ledWert<ledSoll)ledWert=Math.min(ledSoll,ledWert+Math.max(1,(ledSoll)*dt*1.4));
      const y=lay.ledY,lx=fx,lb=fb;H.rundRechteck(c,lx,y,lb,lay.led-4,6);c.fillStyle='#0A0306';c.fill();c.strokeStyle='rgba(255,255,255,.15)';c.lineWidth=1;c.stroke();
      c.save();c.font='900 13px ui-monospace,Consolas,monospace';c.textBaseline='middle';
      c.fillStyle='rgba(255,90,60,.25)';c.textAlign='right';c.fillText('88.888.888',lx+lb-8,y+(lay.led-4)/2+1);
      c.fillStyle='#FF6A3D';c.shadowColor='#FF4020';c.shadowBlur=8;c.fillText(H.chipsText(ledWert),lx+lb-8,y+(lay.led-4)/2+1);
      c.textAlign='left';c.shadowBlur=0;c.fillStyle='rgba(255,180,120,.8)';c.font='900 10px '+H.SCHRIFT;c.fillText(dreht?'VIEL GLÜCK!':ledSoll?'GEWINN':'5 LINIEN',lx+8,y+(lay.led-4)/2+1);c.restore();
    }
    /* Hebel */
    if(lay.hebelB){
      hebel+=(hebelZiel-hebel)*Math.min(1,dt*(hebelZiel>hebel?22:9));
      const hx=lay.hebelX,oben=fy+4,unten=fy+fh*.62,ky=H.lerp(oben,unten,hebel);
      c.fillStyle='#1A1220';H.rundRechteck(c,hx-6,fy+fh*.5,12,fh*.3,4);c.fill();
      const st=c.createLinearGradient(hx-3,0,hx+3,0);st.addColorStop(0,'#666');st.addColorStop(.5,'#FFF');st.addColorStop(1,'#555');
      c.strokeStyle=st;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(hx,fy+fh*.62);c.lineTo(hx,ky);c.stroke();
      kugel(c,hx,ky,10,'#FFB0C0','#E0103A','#500010');glanz(c,hx-3,ky-3,4,.9);
    }
  }
  P.schleife(zeichne);

  /* --- Eingaben --- */
  let zugStart=null;
  const inHebel=p=>lay.hebelB&&p.x>lay.hebelX-22&&p.y>lay.fy-10&&p.y<lay.fy+lay.fh;
  const inSchild=p=>lay.schild&&p.y<lay.schild+12;
  const pos=e=>{const r=L.c.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const runter=e=>{const p=pos(e);zugStart=null;
    if(inHebel(p)&&!dreht){zugStart=p;try{L.c.setPointerCapture(e.pointerId)}catch(x){}return}
    if(dreht){schnellStopp();return}
    if(inSchild(p)){tabelle();return}};
  const bewegen=e=>{if(!zugStart)return;const p=pos(e);const d=p.y-zugStart.y;hebelZiel=H.klemm(d/(lay.fh*.5),0,1);if(d>lay.fh*.3){zugStart=null;drehStart()}};
  const hoch=()=>{if(zugStart){zugStart=null;hebelZiel=0}};
  L.c.style.touchAction='none';
  L.c.addEventListener('pointerdown',runter);L.c.addEventListener('pointermove',bewegen);L.c.addEventListener('pointerup',hoch);L.c.addEventListener('pointercancel',hoch);
  const taste=e=>{if(e.code==='Space'||e.key==='Enter'){if(e.target&&/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName))return;e.preventDefault();dreht?schnellStopp():drehStart()}};
  window.addEventListener('keydown',taste);P.beimStopp(()=>window.removeEventListener('keydown',taste));

  /* --- Gewinntabelle (Tippen aufs Schild) --- */
  function tabelle(){
    P.ton('klick');
    const o=H.el('div','cca-tab',P.buehne);
    H.el('b','',o,T.name+' · Gewinne × Einsatz');
    const g=H.el('div','cca-gitter',o);
    for(const [id,,p] of T.symbole.slice().reverse()){
      const z=H.el('div','',g);const cv=H.el('canvas','',z);cv.width=cv.height=64;cv.getContext('2d').drawImage(symbolBild(id,64,false),0,0);
      H.el('span','',z,'3× '+H.faktorText(p/ANZ_LINIEN).replace('×',''));
    }
    const zw=Object.keys(T.zwei||{})[0];
    if(zw){const z=T.zwei[zw];H.el('small','',o,(T.id==='frucht'?'Kirsche links: 1× = '+H.faktorText(z[1]/5)+', 2× = '+H.faktorText(z[0]/5):'2 Top-Symbole links = '+H.faktorText(z[0]/5))+' · je Linie')}
    H.el('small','',o,'5 Linien · Höchstgewinn '+T.deckel/ANZ_LINIEN+'× · Tippen schließt');
    o.onclick=()=>{P.ton('klick');o.remove()};
  }
  H.stil('cca-stil',`
.cca-tab{position:absolute;inset:6px;z-index:8;border-radius:16px;background:rgba(10,4,22,.94);border:1px solid rgba(255,214,120,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;animation:ccsHin .2s}
.cca-tab b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:17px;color:#FFE27A}
.cca-gitter{display:grid;grid-template-columns:repeat(4,1fr);gap:4px 8px;width:100%;max-width:330px}
.cca-gitter div{display:flex;align-items:center;gap:4px;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
.cca-gitter canvas{width:30px;height:30px;flex:none}
.cca-tab small{font-size:11.5px;color:rgba(255,255,255,.7);text-align:center}`);

  /* --- Fuß: Einsatz + DREHEN --- */
  const EL=P.einsatzLeiste(P.fuss,{beiWahl:()=>knopfSetzen()});
  const knopf=P.knopf(P.fuss,'DREHEN','',()=>{dreht?schnellStopp():drehStart()});
  function knopfSetzen(){
    if(P.vorbei()){knopf.setze('Runde vorbei');knopf.disabled=true;return}
    knopf.disabled=false;
    if(dreht){knopf.setze('STOPP','Walzen anhalten');return}
    const e=EL.wert();
    if(e<DEF.minEinsatz){knopf.setze('DREHEN','zu wenig Chips');knopf.disabled=true;return}
    knopf.setze('DREHEN','Einsatz '+H.chipsText(e));
  }
  P.beiRundenende=()=>knopfSetzen();
  const iv=setInterval(()=>{if(!dreht)knopfSetzen()},700);P.beimStopp(()=>clearInterval(iv));
  knopfSetzen();

  const inst={abschliessen};offeneInstanzen.add(inst);
  return {
    schliessen(){abschliessen();offeneInstanzen.delete(inst);P.zu()},
    rundenende(){abschliessen();knopfSetzen()}
  };
}

const DEF={
  id:'automat',name:'Spielautomat',emoji:'🎰',
  regel:'Drei gleiche Symbole auf einer der 5 Linien gewinnen.',
  anleitung:'Einsatz wählen und DREHEN tippen oder den Hebel ziehen. Fruchtgold zahlt oft und klein, Goldrausch mittel, Sternenfall selten – aber bis 500×. Tippen aufs Leuchtschild zeigt die Gewinne.',
  minEinsatz:10,maxEinsatz:null,
  maxQuote:Math.max.apply(null,Object.keys(THEMEN).map(k=>THEMEN[k].deckel/ANZ_LINIEN)),
  gemeinsam:false,
  THEMEN,LINIEN,
  simulieren,
  /* Bot: ein Dreh am Automaten seiner Station */
  bot(rng,chips,ctx){
    const thema=(ctx&&ctx.station&&ctx.station.thema)||'frucht';
    const e=H.botEinsatz(rng,chips,DEF.minEinsatz,DEF.maxEinsatz);
    if(!e)return [];
    const r=simulieren(rng,e,{thema});
    return [{einsatz:e,gewinn:r.gewinn,extra:r.extra}];
  },
  rundenende(){for(const i of offeneInstanzen)i.abschliessen()},
  oeffnen,
  _quote:quote,_auswerten:auswerten,_ziehen:ziehen
};
CC.registrieren(DEF);
})(this);
