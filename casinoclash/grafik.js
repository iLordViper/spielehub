/* ==========================================================================
   CASINOCLASH · GRAFIK (grafik.js)  →  CCGrafik
   --------------------------------------------------------------------------
   Zeichnet das Neon-Casino auf ein <canvas>: gemusterter Teppich, Rückwand mit
   Samt, Goldpilastern und Neonschildern, Automaten mit Lauflichtern, Blackjack-
   Tische mit Geber, Roulette-Kessel mit drehendem Rad und Kugel, Kugelfall-Wände
   mit leuchtenden Stiften, Bar, Pflanzen, Säulen, Lichtkegel, schwebende
   Lichtpartikel – dazu die Figuren (Hub-Avatare, laufen wippend) und Effekte
   (Münzregen, Jackpot-Strahlen + Konfetti, Pleite-Rauch, Trink-Symbol).
   Kein Firebase, keine Spielregeln. Ansicht: leicht schräg von vorne-oben (2,5D).

   BENUTZUNG  (Vertrag: docs/casinoclash-schnittstellen.md Abschnitt 7)
     const G = CCGrafik.neu(canvas, {
        karte,                 // CCKarte (Modul) ODER nur die Daten CCKarte.KARTE; ohne → root.CCKarte
        proFrame(dt, jetzt),   // wird JEDES Bild vor dem Zeichnen gerufen (dt in s, jetzt = Uhr der Leitung in ms)
        jetzt(),               // optional: Uhr der Leitung (ms). Ohne: aus den jetzt-Werten von lage() abgeleitet
        tv:false,              // TV: ganze Karte, größere Schrift
        rand:{oben:0,unten:0}  // optional: px, die oben/unten von Leisten verdeckt sind – die Kamera hält
                               // die eigene Figur in der Mitte des freien Bereichs
     });
     G.setzeSpieler([{uid,name,avatar}], ichUid)   Figuren; avatar → Bild über root.avatarSVG (wie Partyclash)
     G.ich({x,y,vx,vy,tun})                        eigene Figur, jedes Bild aus proFrame (vx,vy in m/s)
     G.lage(uid,{x,y,vx,vy,t,tun}, jetzt)          fremde Figur (aus R.fig). Wird aus x+vx·(jetzt−t) weiter-
                                                   gerechnet (höchstens 2,5 s, mit Kollision) und weich nachgezogen
     G.blase(uid, text, ms)                        Blase über dem Kopf („💰 +800“)
     G.effekt(art, ort)                            'gewinn'|'grossgewinn'|'jackpot'|'pleite'|'trink';
                                                   ort = {x,y} | Stations-id | leer (= eigene Figur)
                                                   An einer Station flackern deren Lichter dabei wild.
     G.markiere(stationId|null)                    Station in Reichweite leuchtet (Halo, Bodenring, Schild)
     G.rundenLicht('normal'|'schluss'|'pause')     schluss = Lichter blinken rot/gold, pause = gedimmt
     G.uebersicht(an)                              ganze Karte zeigen
     G.miniKarte(el|null)                          kleine Übersichtskarte in el (Stationssymbole, Figuren-Punkte)
     G.groesse()  G.stopp()
     ZUSÄTZLICH: G.stationsLicht(id,'wild'|'aus'|'normal'|'jackpot'|'gewinn'|'freispiel',ms)
                  (jackpot/gewinn/freispiel an einem Automaten, an dem jemand spielt (tun = id): Freispiel-Leuchten –
                   alle Birnen blinken gold/pink, „★ FREISPIELE ★“-Banner über den 5 Walzen, Walzen drehen schneller)   G.fps()   G.kamera()   G.jetzt()

   AUFBAU (wo steckt was)
     Projektion   proj: X = x, Y = y·TILT − z·HZ  (Meter; z = Höhe). Kamera: cam.x/cam.y (projiziert), cam.s (px/m).
     Boden        baueBoden(): EIN Offscreen-Canvas für Teppiche (Muster je Bereich), Kessel-Intarsie, Läufer,
                  Lichtpfützen, Kontaktschatten, Platz-Teppiche, Rück-/Seitenwände, Wand-Neonschilder.
                  Dazu eine kleine Mip-Stufe (bodenKlein) für die Übersicht (ruhiges Bild ohne Flimmern).
     Möbel        baueObjekte(): je Möbel ein vorgerendertes Sprite (Automat je Thema, Kugelfall, Roulette-Tisch,
                  Blackjack-Tisch, Geber, Bar, Deko) + optionale dyn()-Funktion für das Bewegte
                  (Lauflichter, Walzen, Rad + Kugel, Stifte + Kugeln, Karten). Halo (Leuchtrand) wird erst bei
                  markiere() gebaut. Sprites haben eine halbe Mip-Stufe (klein) für die Übersicht.
     Tiefe        Möbel + Figuren werden jedes Bild nach key (≈ y der Fußlinie) sortiert. Hohe Möbel vor der
                  EIGENEN Figur werden halb durchsichtig (dahinter verschwindet man nicht).
     Lichter      über den Boden: wandernde Farbspots, Neon-Glühen; über die Möbel: Lichtkegel, Partikel.
                  Alles additive Sprites (globalCompositeOperation 'lighter'), KEIN shadowBlur pro Bild.
     Figuren      Schatten, Beine/Arme (Linien), Oberkörper-Sprite (Shirtfarbe), Avatar-Scheibe mit Farbring.
                  Namen, Blasen, Schilder: im Bildschirmraum (scharf, immer lesbar, Pille mit Schatten).

   LEISTUNG (Ziel 60 fps auf Mittelklasse-Handy)
     - devicePixelRatio höchstens 2; Auflösung der Caches PXM = px je Meter (24…84) aus Kamera-Breite.
     - Alles Teure (Verläufe, shadowBlur, Text, Emoji) nur EINMAL in Caches/Sprites; pro Bild fast nur
       drawImage (≈ 150–250 Aufrufe), wenige Pfade (Beine/Arme, Konfetti).
     - Unsichtbares wird übersprungen (sicht()), Partikelzahl gedeckelt (FX), Mini-Karte nur ~8×/s.
     - prefers-reduced-motion: keine Lauflicht-Jagd, kein Blinken, keine schwebenden Partikel/Spots,
       ein Drittel der Effekt-Teilchen, kein Bildschirmblitz.
     - Bei Größenänderung um > 20 % werden die Caches neu gebaut (sonst nur skaliert); nach dem Laden
       der Schriften einmal neu (Schilder mit „Lilita One“).

   SO FÜGST DU EINE NEUE STATION (ein neues Spiel-Möbel) HINZU
     1. karte.js: Station + Hindernis anlegen (dort „So fügst du …“).
     2. Hier in baueObjekte(): für s.spiel==='neu' ein Sprite bauen (Funktion wie baueKugelfall: Ursprung
        = linke obere Ecke der Grundfläche, projiziert; Höhe über z·HZ nach oben zeichnen) und mit
        objekt({...}) eintragen; Bewegtes in dyn(c,t,o).
     3. SPIEL_EMOJI ergänzen (Schild, Mini-Karte, Markierung). Lichtkegel: kegel.push({...}) in baueObjekte.
   SO FÜGST DU EIN AUTOMATEN-THEMA (AUSSEHEN) HINZU
     AUTOMAT_THEMEN.neu = {name, emoji, symbole[5], koerper[3 Farben hell→dunkel], rand, licht, bildschirm, muster}
     (muster: 'punkte'|'streifen'|'sterne' oder neuen Zweig in baueAutomat → Kunstfeld). In karte.js thema:'neu'.
   SO FÜGST DU EINE NEUE DEKO HINZU
     1. karte.js: deko.push({art:'neu', x, y}) (+ Hindernis, wenn sie blockiert).
     2. Hier DEKO_BAU.neu = (d) => ({sp: sprite(x0,Y0,b,h, x=>{…zeichnen…}), key, hoch?, dyn?}) –
        Ursprung = Fußpunkt (d.x, d.y·TILT). Unbekannte Arten werden übersprungen (kein Absturz).
   SO FÜGST DU EINEN NEUEN EFFEKT HINZU
     In effekt(): neuen case 'neu': Teilchen über teil({art, x,y,z, vx,vy,vz, dauer, …}) erzeugen
     (Arten: muenze, funke, konfetti, rauch, emoji, schaum) oder strahlen/ringe/textFx/blitz nutzen.
     Neue Teilchen-Art: in zeichneTeile() einen Zweig ergänzen, Physik in tickTeile().
   ========================================================================== */
(function(root){
'use strict';

/* ---------- Stellschrauben ---------- */
const TILT=0.72;            // Stauchung der Bodenebene (y)
const HZ=0.78;              // so viele projizierte Meter je Meter Höhe
const WAND_H=3.4;           // Höhe der Rückwand (m)
const SICHT_B=11;           // Kamera-Breite in m (Handy)
const SICHT_B_TV=17;        // Kamera-Breite im TV (wenn nicht Übersicht)
const PXM_MIN=24,PXM_MAX=84;// Auflösung der Caches (Pixel je Meter)
const FIG={kopfZ:1.42,kopfR:0.37,ring:0.055};   // Figur: Kopfmitte (m Höhe), Avatar-Radius, Farbring
const FX={
 muenzen:{gewinn:14,grossgewinn:32,jackpot:70},
 konfetti:90, rauch:9, funken:16, schaum:10,
 wild:{gewinn:1600,grossgewinn:3200,jackpot:5200,pleite:1800,trink:900},
 motes:34,                  // schwebende Lichtpartikel
 schwerkraft:9.8,
 blaseMs:2200,
 maxTeile:420
};
const EMOJI='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
const SCHRIFT='"Lilita One","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
const TEXT='"Nunito",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const FARBEN=['#FF4D6D','#3D8BFF','#2FD27A','#FFC53D','#B38CFF','#FF8A3D','#00D1C1','#FF7AD9','#9BE15D','#F4EFE6'];
const NEON={pink:'#ff3ea5',tuerkis:'#00e5ff',gold:'#ffc53d',lila:'#b38cff',gruen:'#3dff9e',rot:'#ff3e5e'};
const SPIEL_EMOJI={automat:'🎰',blackjack:'🃏',roulette:'🎡',kugelfall:'🔻',bar:'🍸',kasse:'💱'};
const AUTOMAT_THEMEN={
 frucht:{name:'FRUCHTGOLD',emoji:'🍒',symbole:['🍒','🍋','🍉','🔔','🍇'],koerper:['#ff4d6d','#b3123f','#4a0618'],rand:'#ffd23f',licht:'#ffd23f',bildschirm:'#fff6e0',muster:'punkte'},
 gold:{name:'GOLDRAUSCH',emoji:'💰',symbole:['💰','💎','👑','⭐','🔔'],koerper:['#4a3510','#221806','#0b0802'],rand:'#ffcf4a',licht:'#ffe9a0',bildschirm:'#fff3c4',muster:'streifen'},
 weltall:{name:'STERNENFAHRT',emoji:'🚀',symbole:['🚀','🪐','⭐','👾','🌙'],koerper:['#7b3dff','#3a1680','#140638'],rand:'#00e5ff',licht:'#00e5ff',bildschirm:'#10143a',muster:'sterne'}
};
const ROT_ZAHLEN=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const RAD_FOLGE=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

/* ---------- kleine Helfer ---------- */
const klemm=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const ausKubisch=t=>1-Math.pow(1-klemm(t,0,1),3);
const ausZurueck=t=>{t=klemm(t,0,1)-1;return 1+2.70158*t*t*t+1.70158*t*t};
function hash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function zufallsFolge(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function farbe(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;
 if(f<0){r*=1+f;g*=1+f;b*=1+f}else{r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}
 return'#'+[r,g,b].map(v=>Math.round(klemm(v,0,255)).toString(16).padStart(2,'0')).join('')}
function rgba(hex,a){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${(n>>8)&255},${n&255},${a})`}
function ellipse(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,Math.max(.001,rx),Math.max(.001,ry),0,0,Math.PI*2)}
function rundRechteck(c,x,y,b,h,r){r=Math.max(0,Math.min(r,b/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+b,y,x+b,y+h,r);c.arcTo(x+b,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+b,y,r);c.closePath()}
function neuCanvas(b,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(b));c.height=Math.max(1,Math.ceil(h));return c}
/* Text in Weltmetern zeichnen, aber mit „normaler“ Schriftgröße (sehr kleine px-Werte vermeiden).
   gr = Schrifthöhe in m. o: {farbe, glut (Farbe), blur (m), rand (Farbe), randB (m), ausr ('center'), gewicht} */
function weltText(x,s,X,Y,gr,schrift,o){
 o=o||{};x.save();x.translate(X,Y);x.scale(1/64,1/64);
 x.font=`${o.gewicht||''} ${gr*64}px ${schrift}`.trim();x.textAlign=o.ausr||'center';x.textBaseline='middle';
 if(o.rand){x.lineJoin='round';x.lineWidth=(o.randB||gr*.18)*64;x.strokeStyle=o.rand;x.strokeText(s,0,0)}
 if(o.glut){x.shadowColor=o.glut;x.shadowBlur=(o.blur||.12)*64*(x.getTransform?Math.abs(x.getTransform().a):1)}
 x.fillStyle=o.farbe||'#fff';x.fillText(s,0,0);
 if(o.glut&&o.doppelt){x.fillText(s,0,0)}
 x.restore();
}
function textBreite(x,s,gr,schrift,gewicht){x.save();x.font=`${gewicht||''} ${gr*64}px ${schrift}`.trim();const w=x.measureText(s).width/64;x.restore();return w}
function reduziertePrefs(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}
function karteApi(k){
 const CK=root.CCKarte;
 if(k&&k.KARTE&&typeof k.bewegen==='function')return k;
 if(k&&Array.isArray(k.stationen))return(CK&&CK.fuer)?CK.fuer(k):{KARTE:k,TEMPO:7,FIGUR_R:.35,bewegen:null};
 if(CK)return CK;
 throw new Error('CCGrafik: Karte fehlt (karte.js laden oder opt.karte geben)');
}

/* ======================================================================
   neu(canvas, opt)
   ====================================================================== */
function neu(cv,opt){
 opt=opt||{};
 const KA=karteApi(opt.karte);const K=KA.KARTE;const TEMPO=KA.TEMPO||7;
 const TV=!!opt.tv;const SF=TV?1.35:1;          // Schriftfaktor Bildschirm-Beschriftungen
 const ctx=cv.getContext('2d',{alpha:false});
 const reduziert=reduziertePrefs();
 const PH=K.hoehe*TILT;                          // projizierte Bodentiefe
 const WP=WAND_H*HZ;                             // projizierte Wandhöhe
 const BX0=-1.2,BX1=K.breite+1.2,BY0=-WP-2.2,BY1=PH+1.4;  // Ausschnitt des Boden-Caches (projiziert)
 const STA={};for(const s of K.stationen)STA[s.id]=s;

 /* Zustand */
 let W=1,H=1,dpr=1,PXM=0,gestoppt=false,raf=0,tLetzt=0,schriftenFertig=false;
 const cam={x:K.breite/2,y:PH/2,s:30,bereit:false};
 let ueber=TV,markId=null,markSeit=0,rLicht='normal',rLichtSeit=0;
 const figs={};let ichUid=null;
 let uhrVersatz=null;
 const stLicht={};                               // id → {art, bis}
 const teile=[],strahlen=[],ringe=[],textFx=[];let blitz=null;
 let mini=null;
 let boden=null,bodenKlein=null,vignette=null;
 let objekte=[],kegel=[],wandGlut=[],wandBirnen=[],saeulenRinge=[];
 const S={};                                     // allgemeine Sprites (Punkte, Schatten, Münze …)
 const motes=[];
 let fpsN=0,fpsT=0,fpsWert=0;
 const liste=[];                                 // Zeichenliste je Bild (wiederverwendet)

 const perf=()=>(root.performance&&performance.now)?performance.now():Date.now();
 const jetzt=()=>{if(typeof opt.jetzt==='function'){try{const v=opt.jetzt();if(isFinite(v))return v}catch(e){}}
  return perf()+(uhrVersatz||0)};

 /* ======================================================================
    SPRITES – Grundlagen
    ====================================================================== */
 /* Sprite in lokalen projizierten Metern: Bereich (x0,Y0,b,h), fn zeichnet mit Ursprung = Anker. */
 function sprite(x0,Y0,b,h,fn){
  const c=neuCanvas(b*PXM,h*PXM);const x=c.getContext('2d');x.scale(c.width/b,c.height/h);x.translate(-x0,-Y0);fn(x);
  return{c,x0,Y0,b,h,klein:null,halo:null};
 }
 /* halbe Auflösung für die Übersicht (lazy) */
 function bild(sp,fein){
  if(fein||!sp.c.width)return sp.c;
  if(!sp.klein){const k=neuCanvas(sp.c.width/2,sp.c.height/2);const x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(sp.c,0,0,k.width,k.height);sp.klein=k}
  return sp.klein;
 }
 /* Leuchtrand eines Sprites (für markiere / Gewinn), einmal gebaut */
 function halo(sp,col){
  const key='h'+col;if(sp[key])return sp[key];
  const m=.3;const c=neuCanvas((sp.b+2*m)*PXM,(sp.h+2*m)*PXM);const x=c.getContext('2d');
  x.shadowColor=col;x.shadowBlur=.22*PXM;x.drawImage(sp.c,m*PXM,m*PXM,sp.b*PXM,sp.h*PXM);x.drawImage(sp.c,m*PXM,m*PXM,sp.b*PXM,sp.h*PXM);
  x.shadowBlur=0;x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);
  return sp[key]={c,x0:sp.x0-m,Y0:sp.Y0-m,b:sp.b+2*m,h:sp.h+2*m};
 }
 function rundSprite(n,stops){const c=neuCanvas(n,n);const x=c.getContext('2d');const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);stops.forEach(([o,f])=>g.addColorStop(o,f));x.fillStyle=g;x.fillRect(0,0,n,n);return c}
 const punktCache={};
 const punkt=col=>punktCache[col]||(punktCache[col]=rundSprite(32,[[0,'rgba(255,255,255,1)'],[.22,rgba(col,1)],[.5,rgba(col,.35)],[1,rgba(col,0)]]));
 const glutCache={};
 const glut=col=>glutCache[col]||(glutCache[col]=rundSprite(64,[[0,rgba(col,.9)],[.4,rgba(col,.35)],[1,rgba(col,0)]]));
 const emojiCache={};
 function emojiSprite(e,px){const k=e+'|'+px;if(emojiCache[k])return emojiCache[k];const c=neuCanvas(px*1.3,px*1.3);const x=c.getContext('2d');
  x.font=`${px}px ${EMOJI}`;x.textAlign='center';x.textBaseline='middle';x.fillText(e,c.width/2,c.height/2+px*.06);return emojiCache[k]=c}
 function baueGrundSprites(){
  S.schatten=rundSprite(64,[[0,'rgba(0,0,0,.55)'],[.5,'rgba(0,0,0,.3)'],[1,'rgba(0,0,0,0)']]);
  S.rauch=rundSprite(64,[[0,'rgba(170,165,185,.75)'],[.5,'rgba(120,115,135,.45)'],[1,'rgba(90,85,100,0)']]);
  S.weiss=rundSprite(64,[[0,'rgba(255,255,255,1)'],[.3,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']]);
  /* Münze */
  {const r=12,px=4,b=r*2+2;const c=neuCanvas(b*px,b*px);const x=c.getContext('2d');x.scale(px,px);x.translate(b/2,b/2);
   x.fillStyle='#9a6a08';x.beginPath();x.arc(0,1,r,0,7);x.fill();
   const g=x.createRadialGradient(-4,-4,1,0,0,r);g.addColorStop(0,'#fff6c2');g.addColorStop(.5,'#ffd23f');g.addColorStop(1,'#e09a0f');x.fillStyle=g;x.beginPath();x.arc(0,0,r-.8,0,7);x.fill();
   x.strokeStyle='rgba(150,95,0,.6)';x.lineWidth=1.4;x.beginPath();x.arc(0,0,r*.66,0,7);x.stroke();
   x.fillStyle='rgba(150,95,0,.7)';x.font='bold 13px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('C',0,1);
   x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(-4,-5,3,1.6,-.5,0,7);x.fill();S.muenze=c}
  /* Strahlenkranz */
  {const r=100,b=r*2;const c=neuCanvas(b,b);const x=c.getContext('2d');x.translate(r,r);
   const g=x.createRadialGradient(0,0,4,0,0,r*.8);g.addColorStop(0,'rgba(255,240,170,.9)');g.addColorStop(1,'rgba(255,200,60,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,r*.8,0,7);x.fill();
   for(let i=0;i<16;i++){x.rotate(Math.PI/8);const s=x.createLinearGradient(0,0,0,-r);s.addColorStop(0,'rgba(255,236,160,.75)');s.addColorStop(1,'rgba(255,236,160,0)');
    x.fillStyle=s;const w=i%2?5:11;x.beginPath();x.moveTo(0,0);x.lineTo(-w,-r);x.lineTo(w,-r);x.closePath();x.fill()}S.strahlen=c}
  /* Stern (Funke) */
  {const b=32;const c=neuCanvas(b,b);const x=c.getContext('2d');x.translate(b/2,b/2);
   const g=x.createRadialGradient(0,0,0,0,0,16);g.addColorStop(0,'rgba(255,255,235,1)');g.addColorStop(.3,'rgba(255,225,130,.7)');g.addColorStop(1,'rgba(255,200,80,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,16,0,7);x.fill();
   x.fillStyle='#fffbe6';x.beginPath();x.moveTo(0,-15);x.quadraticCurveTo(1.5,-1.5,15,0);x.quadraticCurveTo(1.5,1.5,0,15);x.quadraticCurveTo(-1.5,1.5,-15,0);x.quadraticCurveTo(-1.5,-1.5,0,-15);x.fill();S.stern=c}
  /* Bodenspot (Ellipse, wird gestaucht gezeichnet) */
  S.spot=rundSprite(128,[[0,'rgba(255,255,255,.9)'],[.45,'rgba(255,255,255,.35)'],[1,'rgba(255,255,255,0)']]);
  /* Spielkarten */
  const karte=(t,col)=>{const w=40,h=56;const c=neuCanvas(w,h);const x=c.getContext('2d');x.fillStyle='#fdfbf5';rundRechteck(x,1,1,w-2,h-2,5);x.fill();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=1.5;x.stroke();
   x.fillStyle=col;x.font='bold 22px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h/2+1);return c};
  S.karteA=karte('A♥','#d4102a');S.karteK=karte('K♠','#141414');
  {const w=40,h=56;const c=neuCanvas(w,h);const x=c.getContext('2d');x.fillStyle='#8a1030';rundRechteck(x,1,1,w-2,h-2,5);x.fill();x.strokeStyle='#ffd23f';x.lineWidth=2;rundRechteck(x,5,5,w-10,h-10,3);x.stroke();S.karteR=c}
 }

 /* Lichtkegel je Farbe (Strahl von oben + Lichtfleck am Boden), Maße: Breite 2, Höhe 2 (skaliert) */
 const kegelCache={};
 function kegelSprite(col){
  if(kegelCache[col])return kegelCache[col];
  const b=128,h=256;const c=neuCanvas(b,h);const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,rgba(col,0));g.addColorStop(.7,rgba(col,.22));g.addColorStop(1,rgba(col,.38));
  x.fillStyle=g;x.beginPath();x.moveTo(b*.38,0);x.lineTo(b*.62,0);x.lineTo(b,h-b*.18);x.lineTo(0,h-b*.18);x.closePath();x.fill();
  x.save();x.translate(b/2,h-b*.18);x.scale(1,.36);const r=x.createRadialGradient(0,0,2,0,0,b/2);r.addColorStop(0,rgba(col,.75));r.addColorStop(1,rgba(col,0));x.fillStyle=r;x.beginPath();x.arc(0,0,b/2,0,7);x.fill();x.restore();
  return kegelCache[col]=c;
 }

 /* ======================================================================
    BODEN (Teppiche, Zonen, Wände) – einmal in einen Canvas
    ====================================================================== */
 function muster(art){
  const T=art==='marmor'?2.4:art==='holz'?2.0:1.6;
  const tw=Math.max(8,Math.round(T*PXM)),th=Math.max(6,Math.round(T*TILT*PXM));
  const c=neuCanvas(tw,th);const x=c.getContext('2d');x.scale(tw/T,th/T);const r=zufallsFolge(hash(art));
  const kreis=(cx,cy,rr)=>{x.beginPath();x.arc(cx,cy,rr,0,7)};
  if(art==='a'){              // Weinrot-Violett mit Rauten, Medaillons, Eckblüten
   x.fillStyle='#2a0a25';x.fillRect(0,0,T,T);
   x.strokeStyle='rgba(255,90,170,.14)';x.lineWidth=.035;x.beginPath();x.moveTo(0,T/2);x.lineTo(T/2,0);x.lineTo(T,T/2);x.lineTo(T/2,T);x.closePath();x.stroke();
   x.strokeStyle='rgba(255,197,61,.17)';x.lineWidth=.02;x.beginPath();x.moveTo(T*.25,T/2);x.lineTo(T/2,T*.25);x.lineTo(T*.75,T/2);x.lineTo(T/2,T*.75);x.closePath();x.stroke();
   for(let i=0;i<8;i++){const a=i*Math.PI/4;x.fillStyle=i%2?'rgba(120,28,90,.95)':'rgba(165,38,112,.9)';x.beginPath();x.ellipse(T/2+Math.cos(a)*.12,T/2+Math.sin(a)*.12,.09,.04,a,0,7);x.fill()}
   x.fillStyle='rgba(40,200,200,.5)';kreis(T/2,T/2,.045);x.fill();
   x.strokeStyle='rgba(255,197,61,.3)';x.lineWidth=.018;kreis(T/2,T/2,.23);x.stroke();
   for(const [cx,cy] of [[0,0],[T,0],[0,T],[T,T]]){for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;x.fillStyle='rgba(88,18,68,.95)';x.beginPath();x.ellipse(cx+Math.cos(a)*.1,cy+Math.sin(a)*.1,.1,.05,a,0,7);x.fill()}
    x.fillStyle='rgba(255,197,61,.4)';kreis(cx,cy,.035);x.fill()}
   for(const [cx,cy] of [[T/2,0],[0,T/2],[T,T/2],[T/2,T]]){x.fillStyle='rgba(0,229,255,.25)';kreis(cx,cy,.025);x.fill()}
   for(let i=0;i<80;i++){x.fillStyle=r()<.5?'rgba(255,255,255,.04)':'rgba(0,0,0,.14)';x.fillRect(r()*T,r()*T,.02,.02)}
  }else if(art==='b'){        // Indigo mit verschlungenen Kreisen und Goldsternen (Tische)
   x.fillStyle='#150c32';x.fillRect(0,0,T,T);
   x.strokeStyle='rgba(150,120,255,.17)';x.lineWidth=.03;for(const [cx,cy] of [[0,0],[T,0],[0,T],[T,T]]){kreis(cx,cy,T/2);x.stroke()}
   x.strokeStyle='rgba(0,229,255,.12)';x.lineWidth=.02;kreis(T/2,T/2,T*.3);x.stroke();
   const stern=(cx,cy,R,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?R*.35:R;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.closePath();x.fill()};
   stern(T/2,T/2,.14,'rgba(255,197,61,.32)');for(const [cx,cy] of [[0,0],[T,0],[0,T],[T,T]])stern(cx,cy,.08,'rgba(255,62,165,.3)');
   for(let i=0;i<80;i++){x.fillStyle=r()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.15)';x.fillRect(r()*T,r()*T,.02,.02)}
  }else if(art==='marmor'){   // dunkler Marmor, Schachbrett 1,2 m, feine Adern
   const q=T/2;for(let i=0;i<2;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#2b2238':'#3b3050';x.fillRect(i*q,j*q,q,q)}
   for(let k=0;k<7;k++){x.strokeStyle=`rgba(255,255,255,${.04+r()*.06})`;x.lineWidth=.008+r()*.012;x.beginPath();let px=r()*T,py=r()*T;x.moveTo(px,py);for(let s=0;s<4;s++){px+=(r()-.5)*.9;py+=(r()-.3)*.7;x.lineTo(px,py)}x.stroke()}
   x.strokeStyle='rgba(255,197,61,.22)';x.lineWidth=.012;x.strokeRect(0,0,q,q);x.strokeRect(q,q,q,q);x.strokeRect(q,0,q,q);x.strokeRect(0,q,q,q);
  }else if(art==='holz'){     // Dielen (Bar)
   const n=8,hh=T/n;for(let i=0;i<n;i++){x.fillStyle=['#3a2214','#45291a','#33200f','#402616'][i%4];x.fillRect(0,i*hh,T,hh);
    const fuge=(i%2?.35:.85)*T;x.fillStyle='rgba(0,0,0,.45)';x.fillRect(fuge,i*hh,.015,hh);x.fillRect(0,i*hh,T,.012);
    for(let k=0;k<3;k++){x.strokeStyle='rgba(255,220,170,.06)';x.lineWidth=.008;x.beginPath();x.moveTo(0,i*hh+hh*(.25+k*.25));x.bezierCurveTo(T*.3,i*hh+hh*(.2+k*.25),T*.6,i*hh+hh*(.32+k*.25),T,i*hh+hh*(.25+k*.25));x.stroke()}}
  }
  return c;
 }
 function musterFuellen(x,m,pfad){x.save();pfad();x.clip();x.setTransform(1,0,0,1,0,0);x.fillStyle=x.createPattern(m,'repeat');x.fillRect(0,0,x.canvas.width,x.canvas.height);x.restore()}
 function pool(x,cx,cy,rx,ry,col,a){x.save();x.translate(cx,cy*TILT);x.scale(1,TILT*ry/rx);const g=x.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,rgba(col,a));g.addColorStop(.6,rgba(col,a*.35));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.beginPath();x.arc(0,0,rx,0,7);x.fill();x.restore()}
 function formPfad(x,o,d){d=d||0;
  if(o.form==='rund'){const R=Math.min(o.b,o.h)/2+d;ellipse(x,o.x+o.b/2,(o.y+o.h/2)*TILT,R,R*TILT);return}
  if(o.form==='halbrund'){const R=o.b/2+d;x.beginPath();x.ellipse(o.x+o.b/2,o.y*TILT,R,R*TILT,0,0,Math.PI);x.lineTo(o.x-d,(o.y-d)*TILT);x.lineTo(o.x+o.b+d,(o.y-d)*TILT);x.closePath();return}
  rundRechteck(x,o.x-d,(o.y-d)*TILT,o.b+2*d,(o.h+2*d)*TILT,.08)}

 function baueBoden(){
  const bw=BX1-BX0,bh=BY1-BY0;
  const c=neuCanvas(bw*PXM,bh*PXM);const x=c.getContext('2d');
  x.setTransform(c.width/bw,0,0,c.height/bh,-BX0*c.width/bw,-BY0*c.height/bh);
  const r=zufallsFolge(7);
  /* Hintergrund + Grundteppich */
  x.fillStyle='#07030d';x.fillRect(BX0,BY0,bw,bh);
  const mA=muster('a'),mB=muster('b'),mM=muster('marmor'),mH=muster('holz');
  musterFuellen(x,mA,()=>{x.beginPath();x.rect(0,0,K.breite,PH)});
  /* Zonen */
  for(const b of K.bereiche){
   const R=[b.x,b.y*TILT,b.b,b.h*TILT];const pf=()=>{x.beginPath();x.rect(...R)};
   let rand='rgba(255,197,61,.38)';
   if(b.art==='tische')musterFuellen(x,mB,pf);
   else if(b.art==='bar'){musterFuellen(x,mH,pf);rand='rgba(255,170,80,.4)'}
   else if(b.art==='eingang')musterFuellen(x,mM,pf);
   else if(b.art==='kugelfall'){x.fillStyle='rgba(0,180,255,.07)';x.fillRect(...R);rand='rgba(0,229,255,.4)'}
   else if(b.art==='automaten'){x.fillStyle='rgba(255,40,120,.05)';x.fillRect(...R)}
   if(b.art==='kessel')continue;
   x.strokeStyle=rand;x.lineWidth=.05;x.strokeRect(R[0]+.14,R[1]+.14*TILT,R[2]-.28,R[3]-.28*TILT);
   x.strokeStyle=rand.replace(/[\d.]+\)$/,'.18)');x.lineWidth=.025;x.strokeRect(R[0]+.28,R[1]+.28*TILT,R[2]-.56,R[3]-.56*TILT);
   x.fillStyle=rand;for(const [ex,ey] of [[R[0]+.14,R[1]+.14*TILT],[R[0]+R[2]-.14,R[1]+.14*TILT],[R[0]+.14,R[1]+R[3]-.14*TILT],[R[0]+R[2]-.14,R[1]+R[3]-.14*TILT]]){x.beginPath();x.moveTo(ex,ey-.1);x.lineTo(ex+.1,ey);x.lineTo(ex,ey+.1);x.lineTo(ex-.1,ey);x.closePath();x.fill()}
  }
  /* Roter Läufer vom Eingang zum Kessel */
  for(const d of K.deko)if(d.art==='teppichlaeufer'){
   const X0=d.x,Y0=d.y*TILT,B=d.b,Hh=d.h*TILT;
   const g=x.createLinearGradient(X0,0,X0+B,0);g.addColorStop(0,'#5a0818');g.addColorStop(.5,'#8e1228');g.addColorStop(1,'#5a0818');x.fillStyle=g;x.fillRect(X0,Y0,B,Hh);
   x.strokeStyle='rgba(255,197,61,.7)';x.lineWidth=.05;x.beginPath();x.moveTo(X0+.16,Y0);x.lineTo(X0+.16,Y0+Hh);x.moveTo(X0+B-.16,Y0);x.lineTo(X0+B-.16,Y0+Hh);x.stroke();
   x.strokeStyle='rgba(255,197,61,.3)';x.lineWidth=.02;x.beginPath();x.moveTo(X0+.28,Y0);x.lineTo(X0+.28,Y0+Hh);x.moveTo(X0+B-.28,Y0);x.lineTo(X0+B-.28,Y0+Hh);x.stroke();
   x.fillStyle='rgba(255,197,61,.28)';for(let yy=d.y+.6;yy<d.y+d.h;yy+=1.1){const cy=yy*TILT;x.beginPath();x.moveTo(X0+B/2,cy-.22);x.lineTo(X0+B/2+.32,cy);x.lineTo(X0+B/2,cy+.22);x.lineTo(X0+B/2-.32,cy);x.closePath();x.fill()}
  }
  /* Kessel-Intarsie (rund um das Roulette) */
  const rou=K.stationen.find(s=>s.spiel==='roulette');
  if(rou){const cx=rou.x+rou.b/2,cy=(rou.y+rou.h/2)*TILT,R=rou.b/2+2.2;
   x.save();x.translate(cx,cy);x.scale(1,TILT);
   const g=x.createRadialGradient(0,0,R*.3,0,0,R);g.addColorStop(0,'#2a0b22');g.addColorStop(1,'#16061a');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();
   for(let i=0;i<32;i++){const a0=i/32*Math.PI*2,a1=(i+1)/32*Math.PI*2;x.fillStyle=i%2?'rgba(255,62,165,.10)':'rgba(255,197,61,.09)';x.beginPath();x.arc(0,0,R-.25,a0,a1);x.arc(0,0,R*.62,a1,a0,true);x.closePath();x.fill()}
   x.strokeStyle='rgba(255,197,61,.7)';x.lineWidth=.08;x.beginPath();x.arc(0,0,R-.06,0,7);x.stroke();
   x.strokeStyle='rgba(255,197,61,.35)';x.lineWidth=.03;x.beginPath();x.arc(0,0,R-.28,0,7);x.stroke();x.beginPath();x.arc(0,0,R*.62,0,7);x.stroke();
   x.fillStyle='rgba(255,197,61,.55)';for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const px=Math.cos(a)*(R-.17),py=Math.sin(a)*(R-.17);x.beginPath();x.moveTo(px,py-.09);x.lineTo(px+.09,py);x.lineTo(px,py+.09);x.lineTo(px-.09,py);x.closePath();x.fill()}
   x.restore()}
  /* Lichtpfützen (additiv) */
  x.globalCompositeOperation='lighter';
  for(const s of K.stationen){
   if(s.spiel==='automat'&&s.id.endsWith(String((s.reihe+1)*3-1))){const A=AUTOMAT_THEMEN[s.thema]||AUTOMAT_THEMEN.frucht;pool(x,s.x+s.b/2,s.y+s.h+1.1,4.3,1.6,A.licht,.16)}
   if(s.spiel==='kugelfall')pool(x,s.x+s.b/2,s.y+s.h+1.1,2.4,1.5,NEON.tuerkis,.15);
  }
  if(rou){const cx=rou.x+rou.b/2,cy=rou.y+rou.h/2;pool(x,cx,cy,5.2,5.2,'#ffcf6a',.12);pool(x,cx,cy,3,3,NEON.pink,.06)}
  const tische={};for(const s of K.stationen)if(s.spiel==='blackjack')tische[s.tisch]=s;
  for(const k in tische){const s=tische[k];pool(x,s.x+s.b/2,s.y+.8,3.6,2.8,'#ffe3a0',.13)}
  for(const d of K.deko){
   if(d.art==='bar'){pool(x,d.x-.6,d.y+d.h/2,1.6,d.h/2+.6,'#ffb050',.14);
    const g=x.createLinearGradient(d.x-.8,0,d.x,0);g.addColorStop(0,rgba(NEON.pink,0));g.addColorStop(1,rgba(NEON.pink,.22));x.fillStyle=g;x.fillRect(d.x-.8,d.y*TILT,.8,d.h*TILT)}
   if(d.art==='lounge')pool(x,d.x,d.y,1.8,1.8,'#ffb36a',.12);
  }
  /* Eingang: warmes Licht von draußen + Spiegelungen im Marmor */
  pool(x,K.breite/2,K.hoehe-.2,3.2,2.2,'#fff0d0',.18);
  for(let i=0;i<5;i++){const xx=K.breite/2-1.4+i*.7;const g=x.createLinearGradient(0,(K.hoehe-.1)*TILT,0,(K.hoehe-2.6)*TILT);g.addColorStop(0,'rgba(255,230,190,.12)');g.addColorStop(1,'rgba(255,230,190,0)');x.fillStyle=g;x.fillRect(xx-.06,(K.hoehe-2.6)*TILT,.12,2.5*TILT)}
  x.globalCompositeOperation='source-over';
  /* Kontaktschatten unter allen Hindernissen */
  x.save();x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=.3*PXM;
  for(const o of K.hindernisse){x.fillStyle='rgba(0,0,0,.5)';formPfad(x,o,.05);x.fill()}
  x.restore();
  /* Plätze: kleine runde Teppiche (Tische, mit Nummer) bzw. Standringe (Automaten, Kugelfall) */
  for(const s of K.stationen){const px=s.platz.x,py=s.platz.y*TILT;
   if(s.tisch){x.fillStyle='rgba(0,0,0,.35)';ellipse(x,px,py+.03,.44,.44*TILT);x.fill();
    const g=x.createRadialGradient(px,py,.05,px,py,.42);g.addColorStop(0,'#5e1238');g.addColorStop(1,'#33081f');x.fillStyle=g;ellipse(x,px,py,.42,.42*TILT);x.fill();
    x.strokeStyle='rgba(255,197,61,.65)';x.lineWidth=.03;ellipse(x,px,py,.4,.4*TILT);x.stroke();
    weltText(x,String((s.sitz||0)+1),px,py+.01,.2,SCHRIFT,{farbe:'rgba(255,214,120,.55)'});}
   else{x.strokeStyle='rgba(255,197,61,.42)';x.lineWidth=.035;ellipse(x,px,py,.46,.46*TILT);x.stroke();
    x.strokeStyle='rgba(255,197,61,.2)';x.lineWidth=.02;ellipse(x,px,py,.34,.34*TILT);x.stroke();
    x.fillStyle='rgba(255,197,61,.5)';x.beginPath();x.moveTo(px-.12,py-.3*TILT);x.lineTo(px,py-.44*TILT);x.lineTo(px+.12,py-.3*TILT);x.closePath();x.fill()}}
  /* Seitenränder + Schatten an den Wänden */
  x.fillStyle='#120818';x.fillRect(-.4,-WP,.4,PH+WP);x.fillRect(K.breite,-WP,.4,PH+WP);
  {let g=x.createLinearGradient(0,0,.8,0);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,.8,PH);
   g=x.createLinearGradient(K.breite,0,K.breite-.8,0);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(K.breite-.8,0,.8,PH);
   g=x.createLinearGradient(0,0,0,.7);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,K.breite,.7)}
  x.strokeStyle='rgba(255,197,61,.55)';x.lineWidth=.04;x.beginPath();x.moveTo(0,-WP);x.lineTo(0,PH);x.moveTo(K.breite,-WP);x.lineTo(K.breite,PH);x.stroke();
  /* Vorderkante (Sockel) mit Eingangslücke */
  const tL=K.breite/2-1.85,tR=K.breite/2+1.85;
  {const g=x.createLinearGradient(0,PH,0,PH+.5);g.addColorStop(0,'#2a1030');g.addColorStop(1,'#0c0510');x.fillStyle=g;x.fillRect(-.4,PH,tL+.4,.5);x.fillRect(tR,PH,K.breite-tR+.4,.5);
   x.fillStyle='rgba(255,197,61,.6)';x.fillRect(-.4,PH,tL+.4,.035);x.fillRect(tR,PH,K.breite-tR+.4,.035);
   const s=x.createLinearGradient(0,PH,0,PH+.9);s.addColorStop(0,'#8e1228');s.addColorStop(1,'rgba(90,8,24,0)');x.fillStyle=s;x.fillRect(tL,PH,tR-tL,.9);
   for(let i=0;i<3;i++){x.fillStyle=`rgba(255,220,170,${.18-i*.05})`;x.fillRect(tL,PH+.12+i*.2,tR-tL,.025)}
   x.fillStyle='#d9a933';x.fillRect(tL-.12,PH-.05,.12,.6);x.fillRect(tR,PH-.05,.12,.6)}
  /* Rückwand */
  baueRueckwand(x);
  /* fertig: kleine Mip-Stufe für die Übersicht */
  boden=c;
  let q=c;while(q.width>c.width*.42){const k=neuCanvas(q.width/2,q.height/2);const kx=k.getContext('2d');kx.imageSmoothingQuality='high';kx.drawImage(q,0,0,k.width,k.height);q=k}
  bodenKlein=q;
 }
 function baueRueckwand(x){
  const top=-WP;wandGlut.length=0;wandBirnen.length=0;
  x.fillStyle='#06020b';x.fillRect(BX0,BY0,BX1-BX0,top-BY0);
  let g=x.createLinearGradient(0,top,0,0);g.addColorStop(0,'#12051c');g.addColorStop(1,'#260b34');x.fillStyle=g;x.fillRect(0,top,K.breite,WP);
  const P=[];for(let px=0;px<=K.breite+.01;px+=K.breite/8)P.push(px);
  const tY=-1.0*HZ;   // Oberkante Täfelung
  for(let i=0;i<P.length-1;i++){const x0=P[i]+.22,x1=P[i+1]-.22,y0=top+.42,y1=tY-.12;
   g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#2e0820');g.addColorStop(.5,'#4a0c2c');g.addColorStop(1,'#330920');x.fillStyle=g;x.fillRect(x0,y0,x1-x0,y1-y0);
   for(let yy=y0+.12;yy<y1-.05;yy+=.2)for(let xx=x0+.12+((Math.round((yy-y0)/.2))%2)*.1;xx<x1-.05;xx+=.2){x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.arc(xx,yy,.022,0,7);x.fill();x.fillStyle='rgba(255,140,190,.12)';x.beginPath();x.arc(xx-.008,yy-.01,.01,0,7);x.fill()}
   x.strokeStyle='rgba(255,197,61,.45)';x.lineWidth=.02;x.strokeRect(x0,y0,x1-x0,y1-y0);}
  g=x.createLinearGradient(0,tY,0,0);g.addColorStop(0,'#3a1d10');g.addColorStop(1,'#160904');x.fillStyle=g;x.fillRect(0,tY,K.breite,-tY);
  x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=.02;for(let xx=.7;xx<K.breite;xx+=1.375){x.strokeRect(xx-.55,tY+.1,1.1,-tY-.18)}
  g=x.createLinearGradient(0,tY-.06,0,tY+.02);g.addColorStop(0,'#fff0a8');g.addColorStop(.5,'#d9a933');g.addColorStop(1,'#7a5410');x.fillStyle=g;x.fillRect(0,tY-.06,K.breite,.08);
  for(const px of P){g=x.createLinearGradient(px-.13,0,px+.13,0);g.addColorStop(0,'#6b4a12');g.addColorStop(.45,'#f6d77a');g.addColorStop(.6,'#c99a2e');g.addColorStop(1,'#5a3c0c');
   x.fillStyle=g;x.fillRect(px-.13,top+.12,.26,WP-.12);x.fillRect(px-.19,top+.12,.38,.14);x.fillRect(px-.19,-.16,.38,.16)}
  g=x.createLinearGradient(0,top,0,top+.16);g.addColorStop(0,'#fff0a8');g.addColorStop(1,'#8a6416');x.fillStyle=g;x.fillRect(0,top,K.breite,.14);
  /* Neonleiste oben */
  x.save();x.shadowColor=NEON.pink;x.shadowBlur=.25*PXM;x.strokeStyle='#ffd0ea';x.lineWidth=.045;x.beginPath();x.moveTo(.2,top+.27);x.lineTo(K.breite-.2,top+.27);x.stroke();x.stroke();x.restore();
  wandGlut.push({art:'leiste',x0:.2,x1:K.breite-.2,Y:top+.27,col:NEON.pink});
  /* Wandleuchten auf den inneren Pilastern */
  for(let i=1;i<P.length-1;i++){const px=P[i],py=-1.85;
   x.globalCompositeOperation='lighter';const r=x.createRadialGradient(px,py,0,px,py,.8);r.addColorStop(0,'rgba(255,200,120,.45)');r.addColorStop(1,'rgba(255,170,80,0)');x.fillStyle=r;x.beginPath();x.arc(px,py,.8,0,7);x.fill();x.globalCompositeOperation='source-over';
   x.fillStyle='#e9c35a';x.beginPath();x.moveTo(px-.12,py);x.lineTo(px+.12,py);x.lineTo(px+.07,py+.14);x.lineTo(px-.07,py+.14);x.closePath();x.fill();x.fillStyle='#fff6d0';ellipse(x,px,py,.12,.04);x.fill()}
  /* Neonschilder an der Wand */
  for(const d of K.deko){if(d.art!=='neonschild'||!d.wand)continue;
   const gr=.46*(d.gross||1),col=d.farbe||NEON.pink,cy=-2.0;
   const w=textBreite(x,d.text,gr,SCHRIFT)+.5*(d.gross||1);
   if((d.gross||1)>=1){ /* Marquee-Rahmen mit Glühbirnen */
    const h=gr*1.75,x0=d.x-w/2-.2,y0=cy-h/2;
    x.fillStyle='rgba(12,4,20,.92)';rundRechteck(x,x0,y0,w+.4,h,.16);x.fill();
    x.strokeStyle='#d9a933';x.lineWidth=.06;rundRechteck(x,x0,y0,w+.4,h,.16);x.stroke();
    const n=Math.round((w+.4)/.22);for(let i=0;i<=n;i++){const bx=x0+.1+i*((w+.2)/n);for(const by of [y0+.09,y0+h-.09]){x.fillStyle='rgba(255,240,200,.35)';x.beginPath();x.arc(bx,by,.035,0,7);x.fill();wandBirnen.push({x:bx,Y:by,i:wandBirnen.length})}}
    const m=Math.max(2,Math.round((h-.18)/.22));for(let i=1;i<m;i++){const by=y0+.09+i*((h-.18)/m);for(const bx of [x0+.09,x0+w+.31]){x.fillStyle='rgba(255,240,200,.35)';x.beginPath();x.arc(bx,by,.035,0,7);x.fill();wandBirnen.push({x:bx,Y:by,i:wandBirnen.length})}}
   }else{x.save();x.shadowColor=col;x.shadowBlur=.15*PXM;x.strokeStyle=farbe(col,.4);x.lineWidth=.03;rundRechteck(x,d.x-w/2,cy-gr*.85,w,gr*1.7,.14);x.stroke();x.restore()}
   weltText(x,d.text,d.x,cy+gr*.04,gr,SCHRIFT,{farbe:farbe(col,.25),glut:col,blur:.16,doppelt:true});
   weltText(x,d.text,d.x,cy+gr*.04,gr,SCHRIFT,{farbe:farbe(col,.75)});
   /* Glüh-Sprite für das Pulsieren */
   const gb=w+1.2,gh=gr*3;const gc=sprite(-gb/2,-gh/2,gb,gh,y=>{y.globalAlpha=.9;weltText(y,d.text,0,gr*.04,gr*1.05,SCHRIFT,{farbe:col,glut:col,blur:.35,doppelt:true})});
   wandGlut.push({art:'schild',sp:gc,x:d.x,Y:cy,col,ph:hash(d.text)%100});
  }
 }

 /* ======================================================================
    MÖBEL-SPRITES
    ====================================================================== */
 /* --- Spielautomat (Ursprung = linke obere Ecke der Grundfläche) --- */
 const automatCache={};
 function baueAutomat(th,b,d){
  const k=th+'|'+b+'|'+d;if(automatCache[k])return automatCache[k];
  const A=AUTOMAT_THEMEN[th]||AUTOMAT_THEMEN.frucht;const Z=2.1;
  const yF=d*TILT,yT=yF-Z*HZ,yBT=-Z*HZ;
  const birnen=[],fenster=[];
  const ax=b/2,ay=yT+.02,arx=b*.44,ary=.62;
  for(let i=0;i<=12;i++){const a=Math.PI+i/12*Math.PI;birnen.push({x:ax+Math.cos(a)*(arx-.06),Y:ay+Math.sin(a)*(ary-.06)})}
  for(let i=0;i<5;i++){const yy=yT+.12+i*.12;birnen.push({x:.075,Y:yy});birnen.push({x:b-.075,Y:yy})}
  /* 5 Walzen (5×3-Raster, 10 Gewinnlinien): Walzenbereich wx0…wx1, dazwischen schmale Goldstege.
     Links/rechts bleibt je eine Leiste für die farbigen Linien-Marken. */
  const WALZEN=5,steg=.02,wx0=.21,wx1=b-.21,fw=(wx1-wx0-steg*(WALZEN-1))/WALZEN;
  for(let i=0;i<WALZEN;i++)fenster.push({x:wx0+i*(fw+steg),Y:yT+.12,w:fw,h:.5});
  const LINIEN_FARBEN=['#ff2d4a','#ffd23f','#3dff9e','#3da5ff','#ff7ad9'];
  const sp=sprite(-.15,yBT-.7,b+.4,yF+.12-(yBT-.7),x=>{
   /* Deckel */
   x.fillStyle=farbe(A.koerper[2],-.25);rundRechteck(x,.04,yBT,b-.08,yT-yBT+.03,.06);x.fill();
   x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=.015;for(let i=1;i<5;i++){x.beginPath();x.moveTo(.3,yBT+i*(yT-yBT)/5);x.lineTo(b-.3,yBT+i*(yT-yBT)/5);x.stroke()}
   /* Korpus vorne */
   let g=x.createLinearGradient(0,yT,0,yF);g.addColorStop(0,A.koerper[0]);g.addColorStop(.5,A.koerper[1]);g.addColorStop(1,A.koerper[2]);
   x.fillStyle=g;rundRechteck(x,0,yT,b,yF-yT,.07);x.fill();
   g=x.createLinearGradient(0,0,b,0);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.1,'rgba(0,0,0,0)');g.addColorStop(.45,'rgba(255,255,255,.07)');g.addColorStop(.9,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');
   x.fillStyle=g;rundRechteck(x,0,yT,b,yF-yT,.07);x.fill();
   x.strokeStyle=A.rand;x.lineWidth=.025;rundRechteck(x,.035,yT+.035,b-.07,yF-yT-.17,.05);x.stroke();
   /* Bildschirm mit fünf Walzen */
   x.fillStyle='#08060c';rundRechteck(x,.13,yT+.07,b-.26,.6,.05);x.fill();x.strokeStyle=A.rand;x.lineWidth=.03;x.stroke();
   for(let i=0;i<fenster.length;i++){const f=fenster[i];
    g=x.createLinearGradient(0,f.Y,0,f.Y+f.h);g.addColorStop(0,farbe(A.bildschirm,-.55));g.addColorStop(.5,A.bildschirm);g.addColorStop(1,farbe(A.bildschirm,-.55));
    x.fillStyle=g;x.fillRect(f.x,f.Y,f.w,f.h);
    x.save();x.beginPath();x.rect(f.x,f.Y,f.w,f.h);x.clip();
    const sy=[f.Y+.085,f.Y+.25,f.Y+.415],sym=A.symbole;
    for(let r=0;r<3;r++){x.globalAlpha=r===1?1:.7;weltText(x,sym[(i*2+r*3+1)%sym.length],f.x+f.w/2,sy[r],Math.min(.15,f.w*.72),EMOJI)}
    x.globalAlpha=1;x.restore()}
   /* Goldstege zwischen den Walzen */
   x.fillStyle=farbe(A.rand,-.1);for(let i=1;i<fenster.length;i++){const f=fenster[i];x.fillRect(f.x-steg,f.Y-.01,steg,f.h+.02)}
   /* Linien-Marken links/rechts (10 Linien: je 5 Marken in Linienfarben) + Mittellinie */
   for(let k=0;k<5;k++){const yy=yT+.15+k*.1;x.fillStyle=LINIEN_FARBEN[k];
    for(const [sx,dx] of [[.145,1],[b-.145,-1]]){x.beginPath();x.moveTo(sx,yy-.035);x.lineTo(sx+dx*.05,yy);x.lineTo(sx,yy+.035);x.closePath();x.fill()}}
   x.strokeStyle='rgba(255,45,74,.75)';x.lineWidth=.012;x.beginPath();x.moveTo(wx0,yT+.37);x.lineTo(wx1,yT+.37);x.stroke();
   x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(.2,yT+.1);x.lineTo(.56,yT+.1);x.lineTo(.34,yT+.64);x.lineTo(.18,yT+.64);x.closePath();x.fill();
   /* Tastenpult */
   g=x.createLinearGradient(0,yT+.69,0,yT+.88);g.addColorStop(0,farbe(A.rand,-.15));g.addColorStop(1,farbe(A.rand,-.6));x.fillStyle=g;rundRechteck(x,.08,yT+.69,b-.16,.19,.04);x.fill();
   x.fillStyle='#1a0505';x.fillRect(.18,yT+.73,.32,.11);weltText(x,'888',.34,yT+.79,.08,'monospace',{farbe:'#ff4040'});
   [['#ff3b5c',.72],['#ffd23f',.96],['#3dff9e',1.2]].forEach(([col,bx])=>{if(bx>b-.2)return;x.fillStyle=farbe(col,-.5);ellipse(x,bx,yT+.8,.06,.04);x.fill();x.fillStyle=col;ellipse(x,bx,yT+.785,.055,.035);x.fill();x.fillStyle='rgba(255,255,255,.6)';ellipse(x,bx-.015,yT+.775,.02,.01);x.fill()});
   /* Kunstfeld unten */
   const k0=yT+.92,k1=yF-.36;x.save();x.beginPath();x.rect(.1,k0,b-.2,k1-k0);x.clip();
   x.fillStyle=farbe(A.koerper[1],-.25);x.fillRect(.1,k0,b-.2,k1-k0);
   const zr=zufallsFolge(hash(th));
   if(A.muster==='punkte'){for(let yy=k0+.06;yy<k1;yy+=.12)for(let xx=.16+((Math.round((yy-k0)/.12))%2)*.06;xx<b-.1;xx+=.12){x.fillStyle='rgba(255,255,255,.13)';x.beginPath();x.arc(xx,yy,.025,0,7);x.fill()}}
   else if(A.muster==='streifen'){x.strokeStyle='rgba(255,207,74,.22)';x.lineWidth=.05;for(let xx=-1;xx<b+1;xx+=.16){x.beginPath();x.moveTo(xx,k1);x.lineTo(xx+.5,k0);x.stroke()}}
   else{for(let i=0;i<40;i++){x.fillStyle=`rgba(255,255,255,${.25+zr()*.6})`;x.beginPath();x.arc(.1+zr()*(b-.2),k0+zr()*(k1-k0),.006+zr()*.014,0,7);x.fill()}}
   weltText(x,A.emoji,b/2,(k0+k1)/2,.28,EMOJI);
   x.restore();x.strokeStyle=rgba(A.rand,.6);x.lineWidth=.015;x.strokeRect(.1,k0,b-.2,k1-k0);
   /* Münzschale */
   x.fillStyle='#0b0b10';rundRechteck(x,b*.22,yF-.33,b*.56,.13,.04);x.fill();x.strokeStyle='#c9ced8';x.lineWidth=.02;x.stroke();
   for(let i=0;i<4;i++){x.fillStyle=i%2?'#ffd23f':'#e8a91a';ellipse(x,b*.32+i*.15,yF-.25,.06,.025);x.fill()}
   /* Sockel */
   x.fillStyle='#0d0710';x.fillRect(0,yF-.12,b,.12);x.fillStyle='#b8bfcc';x.fillRect(.02,yF-.125,b-.04,.018);
   x.fillStyle='rgba(255,255,255,.22)';x.fillRect(.03,yT+.08,.018,yF-yT-.25);
   /* Hebel rechts */
   x.fillStyle='#2a2a33';x.fillRect(b-.02,yT+.55,.12,.14);
   g=x.createLinearGradient(b+.02,0,b+.07,0);g.addColorStop(0,'#7c8494');g.addColorStop(.5,'#f2f5fa');g.addColorStop(1,'#6b7282');x.fillStyle=g;x.fillRect(b+.025,yT+.15,.04,.45);
   g=x.createRadialGradient(b+.025,yT+.11,.01,b+.045,yT+.14,.08);g.addColorStop(0,'#ffb3b3');g.addColorStop(.4,'#ff2d4a');g.addColorStop(1,'#7a0012');x.fillStyle=g;x.beginPath();x.arc(b+.045,yT+.14,.075,0,7);x.fill();
   /* Aufsatz (Bogen) mit Name und Symbol */
   x.beginPath();x.moveTo(ax-arx,ay);x.ellipse(ax,ay,arx,ary,0,Math.PI,0);x.closePath();
   g=x.createLinearGradient(0,ay-ary,0,ay);g.addColorStop(0,farbe(A.rand,.35));g.addColorStop(1,farbe(A.rand,-.35));x.fillStyle=g;x.fill();
   x.beginPath();x.moveTo(ax-arx+.11,ay);x.ellipse(ax,ay,arx-.11,ary-.11,0,Math.PI,0);x.closePath();
   g=x.createLinearGradient(0,ay-ary,0,ay);g.addColorStop(0,A.koerper[1]);g.addColorStop(1,A.koerper[2]);x.fillStyle=g;x.fill();
   weltText(x,A.emoji,ax,ay-.3,.22,EMOJI);
   weltText(x,A.name,ax,ay-.1,Math.min(.12,(b-.3)/A.name.length*1.75),SCHRIFT,{farbe:'#fff',glut:A.licht,blur:.08,doppelt:true});
   for(const bn of birnen){x.fillStyle='rgba(255,240,200,.32)';x.beginPath();x.arc(bn.x,bn.Y,.028,0,7);x.fill()}
  });
  /* Walzenstreifen (für das Drehen): ALLE 5 Walzen nebeneinander in EINEM Sprite, jede Walze mit
     eigener Symbolfolge und versetzt – so kostet das Drehen nur 1 drawImage (+1 Clip) pro Automat.
     Der Streifen ist doppelt so hoch wie ein Umlauf (sh), damit er nahtlos durchläuft. */
  const sh=A.symbole.length*.18,sw=wx1-wx0;const streifen=sprite(0,0,sw,sh*2,x=>{
   for(let i=0;i<WALZEN;i++){const f=fenster[i],fx=f.x-wx0;
    const g=x.createLinearGradient(fx,0,fx+fw,0);g.addColorStop(0,farbe(A.bildschirm,-.35));g.addColorStop(.5,A.bildschirm);g.addColorStop(1,farbe(A.bildschirm,-.35));x.fillStyle=g;x.fillRect(fx,0,fw,sh*2);
    const vers=i*.071;
    for(let r=-1;r<A.symbole.length*2+1;r++){const y=r*.18+.09+vers;const sym=A.symbole[((r+i*2)%A.symbole.length+A.symbole.length)%A.symbole.length];
     for(let q=-2;q<=2;q++){x.globalAlpha=q===0?.55:.18;weltText(x,sym,fx+fw/2,y+q*.035,Math.min(.15,fw*.72),EMOJI)}}
    x.globalAlpha=1;if(i)x.fillStyle=farbe(A.rand,-.1),x.fillRect(fx-steg,0,steg,sh*2)}});
  /* Freispiel-Banner (einmal gebaut): liegt bei Freispiel-Licht blinkend über dem Walzenfenster */
  const fsw=b-.26;const freispiel=sprite(0,0,fsw,.6,x=>{
   const g=x.createLinearGradient(0,0,0,.6);g.addColorStop(0,'rgba(255,210,63,.0)');g.addColorStop(.35,'rgba(255,210,63,.55)');g.addColorStop(.65,'rgba(255,210,63,.55)');g.addColorStop(1,'rgba(255,210,63,0)');
   x.fillStyle=g;x.fillRect(0,0,fsw,.6);
   weltText(x,'★ FREISPIELE ★',fsw/2,.3,Math.min(.15,fsw/14*1.6),SCHRIFT,{farbe:'#fff',glut:NEON.pink,blur:.08,doppelt:true})});
  return automatCache[k]={sp,birnen,fenster,streifen,sh,wx0,A,yT,yF,freispiel};
 }
 /* --- Kugelfall-Wand --- */
 function baueKugelfall(b,d){
  const Z=3.0,yF=d*TILT,yT=yF-Z*HZ,yBT=-Z*HZ;const stifte=[],faecher=[];const mx=b/2;
  const reihen=9,dx=Math.min(.2,(b-.5)/11),y0=yT+.56,dy=Math.min(.135,(yF-.5-y0)/reihen);
  for(let r=0;r<reihen;r++){const n=r+3;for(let k=0;k<n;k++)stifte.push({x:mx+(k-(n-1)/2)*dx,Y:y0+r*dy,r,k,n})}
  const fy=y0+reihen*dy+.02;const ZAHL=['10×','3×','1,5','1×','½','0,2','½','1×','1,5','3×','10×'];
  const FC=['#ff2d55','#ff6a3d','#ffa53d','#ffd23f','#9be15d','#3dd6ff','#9be15d','#ffd23f','#ffa53d','#ff6a3d','#ff2d55'];
  for(let k=0;k<11;k++)faecher.push({x:mx+(k-5)*dx,Y:fy,w:dx*.9,h:.2,col:FC[k],t:ZAHL[k]});
  const sp=sprite(-.15,yBT-.15,b+.3,yF+.12-(yBT-.15),x=>{
   x.fillStyle='#0a1430';rundRechteck(x,.03,yBT,b-.06,yT-yBT+.03,.05);x.fill();x.strokeStyle=rgba(NEON.tuerkis,.5);x.lineWidth=.02;x.stroke();
   let g=x.createLinearGradient(0,yT,0,yF);g.addColorStop(0,'#10245a');g.addColorStop(.6,'#081538');g.addColorStop(1,'#050b22');x.fillStyle=g;rundRechteck(x,0,yT,b,yF-yT,.08);x.fill();
   g=x.createLinearGradient(0,0,b,0);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.08,'rgba(0,0,0,0)');g.addColorStop(.92,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=g;rundRechteck(x,0,yT,b,yF-yT,.08);x.fill();
   x.strokeStyle='#9fb3cc';x.lineWidth=.035;rundRechteck(x,.03,yT+.03,b-.06,yF-yT-.06,.07);x.stroke();
   x.save();x.shadowColor=NEON.tuerkis;x.shadowBlur=.18*PXM;x.strokeStyle='#bff8ff';x.lineWidth=.025;
   x.beginPath();x.moveTo(.08,yT+.12);x.lineTo(.08,fy+.2);x.moveTo(b-.08,yT+.12);x.lineTo(b-.08,fy+.2);x.stroke();x.stroke();x.restore();
   /* Kopfschild */
   x.fillStyle='#061033';rundRechteck(x,.14,yT+.06,b-.28,.28,.07);x.fill();x.strokeStyle=NEON.tuerkis;x.lineWidth=.02;x.stroke();
   weltText(x,'🔻 KUGELFALL',mx,yT+.205,.15,SCHRIFT,{farbe:'#e6fdff',glut:NEON.tuerkis,blur:.1,doppelt:true});
   x.fillStyle='#ffd23f';x.beginPath();x.moveTo(mx-.2,yT+.37);x.lineTo(mx+.2,yT+.37);x.lineTo(mx+.05,yT+.47);x.lineTo(mx-.05,yT+.47);x.closePath();x.fill();
   /* Stifte (gedimmt) */
   for(const s of stifte){x.fillStyle=rgba(NEON.tuerkis,.22);x.beginPath();x.arc(s.x,s.Y,.045,0,7);x.fill();x.fillStyle='#d8efff';x.beginPath();x.arc(s.x,s.Y,.022,0,7);x.fill()}
   /* Fächer */
   for(const f of faecher){x.fillStyle=farbe(f.col,-.35);x.fillRect(f.x-f.w/2,f.Y,f.w,f.h);x.fillStyle=f.col;x.fillRect(f.x-f.w/2,f.Y,f.w,.04);
    weltText(x,f.t,f.x,f.Y+.12,Math.min(.075,f.w*.42),TEXT,{farbe:'#fff',gewicht:900})}
   /* Sockel */
   x.fillStyle='#050816';x.fillRect(.05,fy+.24,b-.1,yF-fy-.3);x.fillStyle='#b8bfcc';x.fillRect(.05,fy+.24,b-.1,.02);
   x.fillStyle='#1b2b55';rundRechteck(x,mx-.3,yF-.24,.6,.1,.03);x.fill();
  });
  return{sp,stifte,faecher,dx,dy,y0,fy,mx};
 }
 /* --- Roulette-Tisch + Rad --- */
 function baueRoulette(s){
  const R=Math.min(s.b,s.h)/2,cx=s.b/2,cyF=s.h/2*TILT,Zt=.95,Yc=cyF-Zt*HZ,ry=R*TILT;
  const sp=sprite(-.15,-3.4,s.b+.3,cyF+ry+.2+3.4,x=>{
   /* Seitenband */
   x.beginPath();x.ellipse(cx,cyF,R,ry,0,0,Math.PI);x.lineTo(cx-R,Yc);x.ellipse(cx,Yc,R,ry,0,Math.PI,0,true);x.closePath();
   let g=x.createLinearGradient(cx-R,0,cx+R,0);g.addColorStop(0,'#2a0e05');g.addColorStop(.35,'#8a3a1a');g.addColorStop(.5,'#a8522a');g.addColorStop(1,'#2a0e05');x.fillStyle=g;x.fill();
   x.strokeStyle='rgba(255,197,61,.65)';x.lineWidth=.03;for(const o of [.12,.6]){x.beginPath();x.ellipse(cx,Yc+o,R,ry,0,0,Math.PI);x.stroke()}
   /* Oberseite (rund, gestaucht) */
   x.save();x.translate(cx,Yc);x.scale(1,TILT);
   g=x.createRadialGradient(-R*.3,-R*.3,.2,0,0,R);g.addColorStop(0,'#8a3416');g.addColorStop(1,'#3e1608');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();
   x.fillStyle='#24100a';x.beginPath();x.arc(0,0,R-.02,0,7);x.arc(0,0,R-.26,0,7,true);x.fill();
   x.strokeStyle='rgba(255,255,255,.14)';x.lineWidth=.05;x.beginPath();x.arc(0,0,R-.13,Math.PI*1.05,Math.PI*1.6);x.stroke();
   x.strokeStyle='#e0b84a';x.lineWidth=.03;x.beginPath();x.arc(0,0,R-.28,0,7);x.stroke();
   g=x.createRadialGradient(0,0,R*.3,0,0,R-.3);g.addColorStop(0,'#26a85c');g.addColorStop(1,'#0e5a2e');x.fillStyle=g;x.beginPath();x.arc(0,0,R-.3,0,7);x.fill();
   x.strokeStyle='rgba(255,215,120,.45)';x.lineWidth=.02;x.beginPath();x.arc(0,0,R-.5,0,7);x.stroke();
   for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const px=Math.cos(a)*(R-.4),py=Math.sin(a)*(R-.4);x.fillStyle='rgba(255,215,120,.6)';x.beginPath();x.moveTo(px,py-.05);x.lineTo(px+.05,py);x.lineTo(px,py+.05);x.lineTo(px-.05,py);x.closePath();x.fill()}
   const CH=['#e8323c','#2f6fe0','#1a1a1a','#3dbf6a','#8a5cf6','#ffb02e'];
   for(let i=0;i<7;i++){const a=.4+i*.83;const px=Math.cos(a)*(R-.62),py=Math.sin(a)*(R-.62);const col=CH[i%CH.length];
    for(let k=0;k<3;k++){x.fillStyle=farbe(col,-.35);x.beginPath();x.arc(px,py-k*.03+.01,.075,0,7);x.fill();x.fillStyle=col;x.beginPath();x.arc(px,py-k*.03,.075,0,7);x.fill()}
    x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=.012;x.setLineDash([.03,.03]);x.beginPath();x.arc(px,py-.06,.055,0,7);x.stroke();x.setLineDash([])}
   /* Kessel (Schüssel) */
   g=x.createRadialGradient(0,0,.9,0,0,1.42);g.addColorStop(0,'#1a0904');g.addColorStop(1,'#3a1a0c');x.fillStyle=g;x.beginPath();x.arc(0,0,1.42,0,7);x.fill();
   x.strokeStyle='#e0b84a';x.lineWidth=.035;x.stroke();
   g=x.createRadialGradient(0,0,1.12,0,0,1.38);g.addColorStop(0,'#6b3418');g.addColorStop(.5,'#c4844e');g.addColorStop(1,'#7a4020');x.fillStyle=g;x.beginPath();x.arc(0,0,1.38,0,7);x.arc(0,0,1.12,0,7,true);x.fill();
   for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.2;const px=Math.cos(a)*1.25,py=Math.sin(a)*1.25;x.fillStyle='#ffe08a';x.beginPath();x.moveTo(px,py-.05);x.lineTo(px+.03,py);x.lineTo(px,py+.05);x.lineTo(px-.03,py);x.closePath();x.fill()}
   x.restore();
   /* Hängeschild */
   haengeschild(x,'🎡 ROULETTE',cx,-2.55,NEON.pink,.4);
  });
  /* Rad (Draufsicht, wird gedreht) */
  const RR=1.12;const rad=sprite(-RR,-RR,2*RR,2*RR,x=>{
   for(let i=0;i<37;i++){const a0=i/37*Math.PI*2-Math.PI/2,a1=(i+1)/37*Math.PI*2-Math.PI/2,z=RAD_FOLGE[i];
    x.fillStyle=z===0?'#0a9a42':ROT_ZAHLEN.has(z)?'#c8102e':'#151515';x.beginPath();x.arc(0,0,RR-.01,a0,a1);x.arc(0,0,.8,a1,a0,true);x.closePath();x.fill();
    x.strokeStyle='#e8c25a';x.lineWidth=.01;x.beginPath();x.moveTo(Math.cos(a0)*.8,Math.sin(a0)*.8);x.lineTo(Math.cos(a0)*(RR-.01),Math.sin(a0)*(RR-.01));x.stroke();
    const am=(a0+a1)/2;x.save();x.translate(Math.cos(am)*1.0,Math.sin(am)*1.0);x.rotate(am+Math.PI/2);weltText(x,String(z),0,0,.075,TEXT,{farbe:'#fff',gewicht:900});x.restore()}
   x.strokeStyle='#e8c25a';x.lineWidth=.03;x.beginPath();x.arc(0,0,RR-.02,0,7);x.stroke();x.beginPath();x.arc(0,0,.8,0,7);x.stroke();
   let g=x.createRadialGradient(0,0,.15,0,0,.78);g.addColorStop(0,'#d99a5c');g.addColorStop(1,'#6b3a18');x.fillStyle=g;x.beginPath();x.arc(0,0,.78,0,7);x.fill();
   x.strokeStyle='#e8c25a';x.lineWidth=.035;for(let i=0;i<4;i++){const a=i*Math.PI/2;x.beginPath();x.moveTo(Math.cos(a)*.18,Math.sin(a)*.18);x.lineTo(Math.cos(a)*.62,Math.sin(a)*.62);x.stroke()}
   g=x.createRadialGradient(-.04,-.04,.01,0,0,.16);g.addColorStop(0,'#fff6c8');g.addColorStop(1,'#b07d16');x.fillStyle=g;x.beginPath();x.arc(0,0,.15,0,7);x.fill();
   x.strokeStyle='#c99a2e';x.lineWidth=.04;for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a)*.32,Math.sin(a)*.32);x.stroke();x.fillStyle='#ffe08a';x.beginPath();x.arc(Math.cos(a)*.34,Math.sin(a)*.34,.045,0,7);x.fill()}
  });
  const glanz=sprite(-RR,-RR,2*RR,2*RR,x=>{const g=x.createRadialGradient(0,0,RR*.55,0,0,RR);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');x.fillStyle=g;x.beginPath();x.arc(0,0,RR,0,7);x.fill();
   x.strokeStyle='rgba(255,255,255,.22)';x.lineWidth=.06;x.beginPath();x.arc(0,0,RR*.9,Math.PI*1.1,Math.PI*1.5);x.stroke()});
  return{sp,rad,glanz,cx,Yc,R};
 }
 /* --- Blackjack-Tisch (halbrund, gerade Kante oben) --- */
 function baueBlackjack(s){
  const R=s.b/2,cx=R,ry=R*TILT,Zt=.9,Yt=-Zt*HZ;const kreise=[];
  [165,127.5,90,52.5,15].forEach(w=>{const a=w*Math.PI/180;kreise.push({x:cx+Math.cos(a)*(R-.5),Y:Yt+Math.sin(a)*(R-.5)*TILT})});
  const sp=sprite(-.15,Yt-.35,s.b+.3,ry+.2-(Yt-.35),x=>{
   x.beginPath();x.ellipse(cx,0,R,ry,0,0,Math.PI);x.lineTo(0,Yt);x.ellipse(cx,Yt,R,ry,0,Math.PI,0,true);x.closePath();
   let g=x.createLinearGradient(0,0,s.b,0);g.addColorStop(0,'#1e0d06');g.addColorStop(.4,'#6e3418');g.addColorStop(.55,'#8a4422');g.addColorStop(1,'#1e0d06');x.fillStyle=g;x.fill();
   x.strokeStyle='rgba(255,197,61,.6)';x.lineWidth=.025;x.beginPath();x.ellipse(cx,Yt+.1,R,ry,0,0,Math.PI);x.stroke();
   x.save();x.translate(cx,Yt);x.scale(1,TILT);
   x.beginPath();x.arc(0,0,R,0,Math.PI);x.closePath();g=x.createRadialGradient(0,0,R*.6,0,0,R);g.addColorStop(0,'#3a1a10');g.addColorStop(1,'#1c0a05');x.fillStyle=g;x.fill();
   x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=.05;x.beginPath();x.arc(0,0,R-.12,Math.PI*.15,Math.PI*.5);x.stroke();
   x.beginPath();x.arc(0,0,R-.25,0,Math.PI);x.closePath();g=x.createRadialGradient(0,R*.2,.2,0,0,R);g.addColorStop(0,'#2bb565');g.addColorStop(1,'#0d5c2f');x.fillStyle=g;x.fill();
   x.strokeStyle='#e0b84a';x.lineWidth=.025;x.beginPath();x.arc(0,0,R-.26,0,Math.PI);x.stroke();
   const bogen=(t,rr,gr,col)=>{const n=t.length;const sp_=(Math.PI*.62)/n;let a=Math.PI/2+sp_*(n-1)/2;
    for(const ch of t){x.save();x.translate(Math.cos(a)*rr,Math.sin(a)*rr);x.rotate(a-Math.PI/2);weltText(x,ch,0,0,gr,SCHRIFT,{farbe:col});x.restore();a-=sp_}};
   bogen('BLACKJACK ZAHLT 3:2',R*.6,.12,'#ffd86a');bogen('GEBER ZIEHT BIS 16',R*.42,.075,'rgba(255,255,255,.55)');
   x.strokeStyle='rgba(255,255,255,.6)';x.lineWidth=.02;
   [165,127.5,90,52.5,15].forEach(w=>{const a=w*Math.PI/180;x.beginPath();x.arc(Math.cos(a)*(R-.5),Math.sin(a)*(R-.5),.15,0,7);x.stroke()});
   x.restore();
   /* gerade Kante: Holzleiste, Chipablage, Kartenschlitten */
   x.fillStyle='#3a1a0c';x.fillRect(0,Yt-.06,s.b,.07);x.fillStyle='#e0b84a';x.fillRect(0,Yt-.005,s.b,.015);
   x.fillStyle='#121212';rundRechteck(x,cx-.55,Yt-.17,1.1,.17,.03);x.fill();x.strokeStyle='#b8bfcc';x.lineWidth=.015;x.stroke();
   const CC=['#e8323c','#2f6fe0','#1a1a1a','#3dbf6a','#8a5cf6','#ffb02e','#f4efe6','#e8323c'];
   CC.forEach((col,i)=>{const px=cx-.48+i*.137;for(let k=0;k<3;k++){x.fillStyle=k===2?col:farbe(col,-.3);ellipse(x,px,Yt-.13+k*.035,.055,.02);x.fill()}});
   x.fillStyle='#7a1020';rundRechteck(x,s.b-.85,Yt-.02,.3,.16,.02);x.fill();x.fillStyle='#fff';x.fillRect(s.b-.82,Yt+.0,.24,.03);
  });
  return{sp,kreise,cx,Yt};
 }
 /* --- Person (Geber, Barkeeper) --- */
 function personZeichnen(x,o){
  const hz=z=>-z*HZ;
  x.fillStyle='rgba(0,0,0,.25)';ellipse(x,0,0,.3,.11);x.fill();
  x.fillStyle='#14121c';x.fillRect(-.16,hz(.8),.32,.8*HZ);
  let g=x.createLinearGradient(-.3,0,.3,0);g.addColorStop(0,farbe(o.hemd,-.3));g.addColorStop(.5,o.hemd);g.addColorStop(1,farbe(o.hemd,-.35));
  x.fillStyle=g;rundRechteck(x,-.3,hz(1.42),.6,.66*HZ,.12);x.fill();
  x.fillStyle=o.weste;x.beginPath();x.moveTo(-.2,hz(1.4));x.lineTo(-.04,hz(1.05));x.lineTo(.04,hz(1.05));x.lineTo(.2,hz(1.4));x.lineTo(.22,hz(.8));x.lineTo(-.22,hz(.8));x.closePath();x.fill();
  x.fillStyle=o.fliege;x.beginPath();x.moveTo(0,hz(1.38));x.lineTo(-.09,hz(1.42));x.lineTo(-.09,hz(1.33));x.closePath();x.moveTo(0,hz(1.38));x.lineTo(.09,hz(1.42));x.lineTo(.09,hz(1.33));x.closePath();x.fill();
  x.fillStyle='#e8b48a';x.beginPath();x.arc(0,hz(1.66),.19,0,7);x.fill();
  x.fillStyle=o.haar;x.beginPath();x.arc(0,hz(1.7),.2,Math.PI*1.05,Math.PI*1.95);x.fill();x.fillRect(-.2,hz(1.73),.4,.05);
  x.fillStyle='#2a1a12';x.beginPath();x.arc(-.07,hz(1.66),.022,0,7);x.arc(.07,hz(1.66),.022,0,7);x.fill();
  x.strokeStyle='#8a3a2a';x.lineWidth=.02;x.beginPath();x.arc(0,hz(1.6),.06,.2,Math.PI-.2);x.stroke();
  x.fillStyle='#e8b48a';x.beginPath();x.arc(-.3,hz(.95),.06,0,7);x.arc(.3,hz(.95),.06,0,7);x.fill();
 }
 function haengeschild(x,txt,cx,cy,col,gr){
  const w=textBreite(x,txt,gr,SCHRIFT)+.55,h=gr*2.1;
  x.strokeStyle='rgba(255,197,61,.45)';x.lineWidth=.018;x.beginPath();x.moveTo(cx-w/2+.25,cy-h/2);x.lineTo(cx-w/2+.25,cy-h/2-.5);x.moveTo(cx+w/2-.25,cy-h/2);x.lineTo(cx+w/2-.25,cy-h/2-.5);x.stroke();
  x.fillStyle='rgba(16,5,24,.94)';rundRechteck(x,cx-w/2,cy-h/2,w,h,h/2);x.fill();
  x.save();x.shadowColor=col;x.shadowBlur=.14*PXM;x.strokeStyle=farbe(col,.5);x.lineWidth=.03;rundRechteck(x,cx-w/2,cy-h/2,w,h,h/2);x.stroke();x.restore();
  weltText(x,txt,cx,cy+gr*.05,gr,SCHRIFT,{farbe:'#fff',glut:col,blur:.08,doppelt:true});
 }
 function baueGeber(){
  return sprite(-1.9,-3.6,3.8,3.75,x=>{personZeichnen(x,{hemd:'#f4f1ea',weste:'#1a1420',fliege:'#d4102a',haar:'#2a1a12'});haengeschild(x,'🃏 BLACKJACK',0,-2.6,NEON.gold,.34)});
 }
 /* --- Deko-Bau: (d) → {sp, key, hoch?, dyn?} ; Ursprung = Fußpunkt (d.x, d.y·TILT), bei Rechteck-Deko linke obere Ecke --- */
 const DEKO_BAU={
  pflanze(){return{sp:sprite(-.95,-2.2,1.9,2.4,x=>{
   const hz=z=>-z*HZ;
   x.fillStyle='rgba(0,0,0,.3)';ellipse(x,0,.02,.42,.16);x.fill();
   let g=x.createLinearGradient(-.36,0,.36,0);g.addColorStop(0,'#120a22');g.addColorStop(.45,'#3a2a5a');g.addColorStop(1,'#0c0616');
   x.fillStyle=g;x.beginPath();x.ellipse(0,0,.3,.11,0,0,Math.PI);x.lineTo(-.36,hz(.6));x.ellipse(0,hz(.6),.36,.13,0,Math.PI,0,true);x.closePath();x.fill();
   x.fillStyle='#d9a933';x.fillRect(-.35,hz(.5),.7,.04);
   x.fillStyle='#1a0e08';ellipse(x,0,hz(.6),.33,.11);x.fill();
   const r=zufallsFolge(5);
   const blatt=(a,l,col)=>{x.save();x.translate(0,hz(.62));x.rotate(a);const gg=x.createLinearGradient(0,0,0,-l);gg.addColorStop(0,farbe(col,-.4));gg.addColorStop(1,col);x.fillStyle=gg;
    x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.32,-l*.5,0,-l);x.quadraticCurveTo(-l*.32,-l*.5,0,0);x.fill();
    x.strokeStyle='rgba(10,40,20,.6)';x.lineWidth=.012;x.beginPath();x.moveTo(0,0);x.lineTo(0,-l*.95);x.stroke();x.restore()};
   for(let i=0;i<11;i++){const a=-1.25+i*.25+(r()-.5)*.15;blatt(a,.75+r()*.5,i%3?'#2f9a52':'#46c06a')}
   for(let i=0;i<5;i++){blatt(-.6+i*.3,.55+r()*.25,'#5ad47c')}
  }),hoch:true}},
  saeule(){const RS=.4,top=WAND_H;return{sp:sprite(-.6,-top*HZ-.2,1.2,top*HZ+.42,x=>{
   const hz=z=>-z*HZ;
   x.fillStyle='#0c0812';ellipse(x,0,0,.5,.18);x.fill();x.fillRect(-.5,hz(.25),1,.25*HZ);ellipse(x,0,hz(.25),.5,.18);x.fill();
   x.fillStyle='#d9a933';x.fillRect(-.5,hz(.27),1,.03);
   let g=x.createLinearGradient(-RS,0,RS,0);g.addColorStop(0,'#0a0610');g.addColorStop(.35,'#2c2238');g.addColorStop(.5,'#4a3a5e');g.addColorStop(1,'#08050c');
   x.fillStyle=g;x.fillRect(-RS,hz(top-.3),RS*2,(top-.55)*HZ);
   x.strokeStyle='rgba(255,197,61,.35)';x.lineWidth=.012;for(let i=-3;i<=3;i++){const xx=i*RS/3.6;x.beginPath();x.moveTo(xx,hz(.3));x.lineTo(xx,hz(top-.32));x.stroke()}
   x.save();x.shadowColor=NEON.pink;x.shadowBlur=.14*PXM;x.strokeStyle='#ffc8e6';x.lineWidth=.035;x.beginPath();x.ellipse(0,hz(1.35),RS+.01,.13,0,0,Math.PI);x.stroke();x.restore();
   g=x.createLinearGradient(-.5,0,.5,0);g.addColorStop(0,'#6b4a12');g.addColorStop(.45,'#f6d77a');g.addColorStop(1,'#5a3c0c');x.fillStyle=g;
   x.fillRect(-.5,hz(top),1,.3*HZ);x.fillStyle='#2a1a08';ellipse(x,0,hz(top),.5,.16);x.fill();
  }),hoch:true,ring:{z:1.35,r:RS+.01}}},
  hocker(){return{sp:sprite(-.3,-.8,.6,.9,x=>{const hz=z=>-z*HZ;
   x.fillStyle='rgba(0,0,0,.3)';ellipse(x,0,0,.2,.08);x.fill();x.fillStyle='#9aa3b4';x.fillRect(-.025,hz(.7),.05,.7*HZ);ellipse(x,0,0,.16,.06);x.fill();
   x.fillStyle='#4a0a1e';x.fillRect(-.21,hz(.74),.42,.06);x.fillStyle='#8e1238';ellipse(x,0,hz(.74),.21,.09);x.fill();x.fillStyle='rgba(255,255,255,.18)';ellipse(x,-.05,hz(.76),.08,.03);x.fill()})}},
  geber(){return{sp:baueGeber()}},
  kordel(d){const L=d.h*TILT;return{sp:sprite(-.25,-1.0,.5,L+1.15,x=>{const hz=z=>-z*HZ;
   for(const yy of [0,L]){x.fillStyle='rgba(0,0,0,.35)';ellipse(x,0,yy+.02,.14,.06);x.fill();x.fillStyle='#d9a933';ellipse(x,0,yy,.12,.05);x.fill();
    const g=x.createLinearGradient(-.04,0,.04,0);g.addColorStop(0,'#8a6416');g.addColorStop(.5,'#fff0a8');g.addColorStop(1,'#8a6416');x.fillStyle=g;x.fillRect(-.035,yy+hz(.95),.07,.95*HZ);
    x.fillStyle='#ffe08a';x.beginPath();x.arc(0,yy+hz(.98),.07,0,7);x.fill()}
   x.strokeStyle='#a0102e';x.lineWidth=.07;x.lineCap='round';x.beginPath();x.moveTo(0,hz(.88));x.quadraticCurveTo(.06,L/2+hz(.55),0,L+hz(.88));x.stroke();
   x.strokeStyle='rgba(255,150,170,.35)';x.lineWidth=.02;x.beginPath();x.moveTo(-.01,hz(.9));x.quadraticCurveTo(.05,L/2+hz(.57),-.01,L+hz(.9));x.stroke()}),key:d.y+d.h/2}},
  lounge(){return{sp:sprite(-1.1,-1.6,2.2,2.4,x=>{const hz=z=>-z*HZ;const R=.9;
   x.fillStyle='#2a0c3a';x.beginPath();x.ellipse(0,0,R,R*TILT,0,0,Math.PI);x.lineTo(-R,hz(.45));x.ellipse(0,hz(.45),R,R*TILT,0,Math.PI,0,true);x.closePath();x.fill();
   x.fillStyle='#5a1a7a';x.beginPath();x.ellipse(0,hz(.45),R,R*TILT,0,0,7);x.fill();
   x.fillStyle='#3a0f52';x.beginPath();x.ellipse(0,hz(.45)-.02,R,R*TILT,0,Math.PI,0);x.lineTo(R,hz(.95));x.ellipse(0,hz(.95),R,R*TILT,0,0,Math.PI,true);x.closePath();x.fill();
   x.fillStyle='#24082f';ellipse(x,0,hz(.47),.5,.5*TILT);x.fill();
   x.fillStyle='#d9a933';ellipse(x,0,hz(.55),.28,.28*TILT);x.fill();x.fillStyle='#1a0e08';ellipse(x,0,hz(.56),.24,.24*TILT);x.fill();
   x.fillStyle='#fff6d0';x.fillRect(-.03,hz(.75),.06,.18);x.fillStyle='#ffb347';ellipse(x,0,hz(.78),.03,.05);x.fill();
   x.strokeStyle='rgba(255,197,61,.6)';x.lineWidth=.02;x.beginPath();x.ellipse(0,hz(.45),R,R*TILT,0,0,Math.PI);x.stroke()}),dynLicht:{z:.78,col:'#ffb347'}}},
  bar(d){const Dp=d.h*TILT,c1=1.0,zc=1.1*HZ,sx=1.85,zs=2.0*HZ;return{sp:sprite(-1.2,-2.5,d.b+1.35,Dp+2.65,x=>{
   const r=zufallsFolge(9);
   /* Regal hinten */
   x.fillStyle='#1e0f08';x.fillRect(sx,-zs,d.b-sx,Dp);let g=x.createLinearGradient(0,Dp-zs,0,Dp);g.addColorStop(0,'#3a1d10');g.addColorStop(1,'#160904');x.fillStyle=g;x.fillRect(sx,Dp-zs,d.b-sx,zs);
   x.globalCompositeOperation='lighter';g=x.createLinearGradient(sx,0,d.b,0);g.addColorStop(0,'rgba(255,170,60,.0)');g.addColorStop(.5,'rgba(255,170,60,.25)');g.addColorStop(1,'rgba(255,170,60,0)');x.fillStyle=g;x.fillRect(sx,-zs,d.b-sx,Dp);x.globalCompositeOperation='source-over';
   const FL=['#2fbf71','#e8a33d','#c0392b','#7fd4ff','#f4d03f','#9b59b6','#ecf0f1'];
   for(let yy=.3;yy<d.h-.2;yy+=.34)for(const bx of [sx+.2,sx+.55]){const by=yy*TILT-zs;const col=FL[Math.floor(r()*FL.length)];const hb=.3+r()*.14;
    x.fillStyle=rgba(col,.85);rundRechteck(x,bx-.055,by-hb,.11,hb,.03);x.fill();x.fillRect(bx-.02,by-hb-.1,.04,.12);x.fillStyle='#222';x.fillRect(bx-.022,by-hb-.12,.044,.03);
    x.fillStyle='rgba(255,255,255,.45)';x.fillRect(bx-.035,by-hb+.04,.015,hb-.08)}
   /* Barkeeper */
   x.save();x.translate(1.42,3.6*TILT);personZeichnen(x,{hemd:'#1c1a26',weste:'#7a1030',fliege:'#ffd23f',haar:'#6b4226'});x.restore();
   /* Theke */
   x.fillStyle='#0d0a10';x.fillRect(0,-zc,c1,Dp);g=x.createLinearGradient(0,0,c1,0);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(.4,'rgba(255,255,255,.02)');g.addColorStop(1,'rgba(255,255,255,.08)');x.fillStyle=g;x.fillRect(0,-zc,c1,Dp);
   for(let i=0;i<9;i++){x.strokeStyle='rgba(255,255,255,.05)';x.lineWidth=.01;x.beginPath();const yy=r()*Dp-zc;x.moveTo(0,yy);x.lineTo(c1,yy+.4);x.stroke()}
   x.fillStyle='#d9a933';x.fillRect(0,-zc,.03,Dp);x.fillRect(c1-.03,-zc,.03,Dp);
   g=x.createLinearGradient(0,Dp-zc,0,Dp);g.addColorStop(0,'#5a2a14');g.addColorStop(1,'#1e0c05');x.fillStyle=g;x.fillRect(0,Dp-zc,c1,zc);x.fillStyle='#d9a933';x.fillRect(0,Dp-zc,c1,.03);
   x.save();x.shadowColor=NEON.pink;x.shadowBlur=.16*PXM;x.strokeStyle='#ffc8e6';x.lineWidth=.035;x.beginPath();x.moveTo(.02,-zc+.05);x.lineTo(.02,Dp-zc);x.lineTo(c1,Dp-zc);x.stroke();x.restore();
   for(const yy of [1.2,2.7,5.6,6.6]){weltText(x,'🍸',.45,yy*TILT-zc-.1,.24,EMOJI)}
   for(const yy of [4.0,4.25,4.5]){x.fillStyle='#c9ced8';x.fillRect(.55,yy*TILT-zc-.32,.04,.32);x.fillStyle='#ffd23f';x.beginPath();x.arc(.57,yy*TILT-zc-.34,.04,0,7);x.fill()}
   haengeschild(x,'🍸 BAR',.5,3.75*TILT-2.85*HZ,NEON.pink,.34);
  }),key:d.y+d.h*.5,hoch:true}},
  kasse(d){const Dp=d.h*TILT,zc=1.15*HZ;return{sp:sprite(-.1,-3.0,d.b+.2,Dp+3.1,x=>{
   x.fillStyle='#1a0e14';x.fillRect(0,-zc,d.b,Dp);let g=x.createLinearGradient(0,-zc,0,Dp-zc);g.addColorStop(0,'#3b3050');g.addColorStop(1,'#241c33');x.fillStyle=g;x.fillRect(.08,-zc+.06,d.b-.16,Dp-.12);
   x.fillStyle='#d9a933';x.fillRect(0,-zc,d.b,.03);x.fillRect(0,Dp-zc-.03,d.b,.03);
   g=x.createLinearGradient(0,Dp-zc,0,Dp);g.addColorStop(0,'#5a2a14');g.addColorStop(1,'#1e0c05');x.fillStyle=g;x.fillRect(0,Dp-zc,d.b,zc);
   x.fillStyle='rgba(255,197,61,.5)';for(let xx=.3;xx<d.b;xx+=.6)x.fillRect(xx,Dp-zc+.1,.02,zc-.2);
   x.fillStyle='rgba(160,220,255,.12)';x.fillRect(.1,-zc-.9,d.b-.2,.9);x.strokeStyle='rgba(200,240,255,.5)';x.lineWidth=.02;x.strokeRect(.1,-zc-.9,d.b-.2,.9);
   x.save();x.translate(d.b*.38,.15);personZeichnen(x,{hemd:'#f4f1ea',weste:'#2a3f5f',fliege:'#ffd23f',haar:'#c9873b'});x.restore();
   for(let i=0;i<4;i++){x.fillStyle=['#e8323c','#2f6fe0','#3dbf6a','#ffb02e'][i];ellipse(x,d.b*.72+i*.14,Dp-zc-.2,.06,.025);x.fill()}
   haengeschild(x,'💱 KASSE',d.b/2,-zc-1.25,NEON.gruen,.3);
  }),key:d.y+d.h*.5,hoch:true}}
 };

 /* ======================================================================
    OBJEKTE (Möbel + Deko) aus der Karte
    ====================================================================== */
 function objekt(o){o.alpha=1;o.ax=o.ax||0;o.aY=o.aY||0;objekte.push(o);return o}
 function baueObjekte(){
  objekte=[];kegel=[];saeulenRinge=[];
  const tische={};
  for(const s of K.stationen){
   if(s.spiel==='automat'){const A=baueAutomat(s.thema,s.b,s.h);
    objekt({art:'automat',st:s,ids:[s.id],sp:A.sp,ax:s.x,aY:s.y*TILT,key:s.y+s.h*.5,hoch:true,A,ph:hash(s.id)%97,
     top:{x:s.x+s.b/2,Y:s.y*TILT-2.85*HZ},dyn:dynAutomat})}
   else if(s.spiel==='kugelfall'){const P=baueKugelfall(s.b,s.h);
    objekt({art:'kugelfall',st:s,ids:[s.id],sp:P.sp,ax:s.x,aY:s.y*TILT,key:s.y+s.h,hoch:true,P,ph:hash(s.id)%53,
     top:{x:s.x+s.b/2,Y:s.y*TILT-3.3*HZ},dyn:dynKugelfall});
    kegel.push({x:s.x+s.b/2,y:s.y+s.h+.9,r:1.7,col:NEON.tuerkis,ids:[s.id]})}
   else if(s.tisch){(tische[s.tisch]=tische[s.tisch]||[]).push(s)}
  }
  for(const t in tische){const L=tische[t],s=L[0];
   if(s.spiel==='roulette'){const R=baueRoulette(s);
    objekt({art:'roulette',st:s,ids:L.map(q=>q.id),plaetze:L,sp:R.sp,ax:s.x,aY:s.y*TILT,key:s.y+s.h*.5,R,
     top:{x:s.x+s.b/2,Y:(s.y+s.h/2)*TILT-3.4*HZ},dyn:dynRoulette});
    kegel.push({x:s.x+s.b/2,y:s.y+s.h/2,r:3.0,col:'#ffd27a',ids:L.map(q=>q.id),gross:true})}
   else if(s.spiel==='blackjack'){const B=baueBlackjack(s);
    objekt({art:'blackjack',st:s,ids:L.map(q=>q.id),plaetze:L,sp:B.sp,ax:s.x,aY:s.y*TILT,key:s.y+s.h*.5,B,
     top:{x:s.x+s.b/2,Y:(s.y+.3)*TILT-2.0*HZ},dyn:dynBlackjack});
    kegel.push({x:s.x+s.b/2,y:s.y+.9,r:2.3,col:'#fff0c8',ids:L.map(q=>q.id)})}
  }
  /* Automaten-Reihen: ein Kegel je Reihe */
  const reihen={};for(const s of K.stationen)if(s.spiel==='automat'){const r=reihen[s.reihe]=reihen[s.reihe]||{x0:1e9,x1:-1e9,y:s.y+s.h,ids:[],th:s.thema};r.x0=Math.min(r.x0,s.x);r.x1=Math.max(r.x1,s.x+s.b);r.ids.push(s.id)}
  for(const k in reihen){const r=reihen[k];const A=AUTOMAT_THEMEN[r.th]||AUTOMAT_THEMEN.frucht;kegel.push({x:(r.x0+r.x1)/2,y:r.y+.5,r:(r.x1-r.x0)/2+.3,col:A.licht,ids:r.ids,flach:true})}
  for(const d of K.deko){const f=DEKO_BAU[d.art];if(!f)continue;let o;try{o=f(d)}catch(e){continue}if(!o||!o.sp)continue;
   const ob=objekt({art:d.art,d,sp:o.sp,ax:d.x,aY:d.y*TILT,key:o.key!==undefined?o.key:d.y,hoch:!!o.hoch,top:null});
   if(o.ring)saeulenRinge.push({x:d.x,Y:d.y*TILT-o.ring.z*HZ,r:o.ring.r,ph:hash(d.x+','+d.y)%40});
   if(o.dynLicht){ob.dyn=(c,t)=>{const fl=.8+.2*Math.sin(t*9+d.x)*Math.sin(t*5.3);c.globalCompositeOperation='lighter';c.globalAlpha=.55*fl;const g=glut(o.dynLicht.col);c.drawImage(g,d.x-.5,d.y*TILT-o.dynLicht.z*HZ-.5,1,1);c.globalCompositeOperation='source-over';c.globalAlpha=1}}
   if(d.art==='bar')kegel.push({x:d.x-.3,y:d.y+d.h/2,r:1.4,col:'#ffb050',lang:d.h/2});
  }
  for(const o of objekte){const sp=o.sp;o.bx0=o.ax+sp.x0;o.bY0=o.aY+sp.Y0;o.bx1=o.bx0+sp.b;o.bY1=o.bY0+sp.h}
 }

 /* ======================================================================
    BEWEGTES AN DEN MÖBELN (dyn)
    ====================================================================== */
 const T_=()=>perf()/1000;
 function lichtArt(ids,t){let art='normal';for(const id of ids){const l=stLicht[id];if(l&&l.bis>t*1000){if(l.art==='wild')return'wild';art=l.art}}return art}
 function benutzt(id){for(const u in figs){const f=figs[u];if(f.tun===id)return true}return false}
 function dynAutomat(c,t,o){
  const A=o.A,ax=o.ax,aY=o.aY,la=lichtArt(o.ids,t);
  const schluss=rLicht==='schluss',pause=rLicht==='pause';
  /* Walzen drehen, wenn jemand spielt */
  const spielt=benutzt(o.st.id);
  /* Freispiel-Leuchten: stationsLicht(id,'jackpot'|'gewinn'|'freispiel') während dort jemand spielt */
  const frei=spielt&&(la==='jackpot'||la==='gewinn'||la==='freispiel');
  if(spielt){const f0=A.fenster[0];const v=(t*(frei?5.5:3.6)+o.ph)%1;
   c.save();c.beginPath();c.rect(ax+A.wx0,aY+f0.Y,A.streifen.b,f0.h);c.clip();c.drawImage(A.streifen.c,ax+A.wx0,aY+f0.Y-v*A.sh,A.streifen.b,A.sh*2);c.restore()}
  /* Bildschirm-Schimmer (bei Freispiel stattdessen das blinkende Banner – gleiche Zahl Aufrufe) */
  if(frei){c.globalAlpha=reduziert?.9:(Math.floor(t*6)%2?1:.45);c.drawImage(A.freispiel.c,ax+.13,aY+A.yT+.07,o.st.b-.26,.6);c.globalAlpha=1}
  else{const fl=la==='wild'?(Math.sin(t*30)>0?.55:.15):la==='aus'?0:.06+.04*Math.sin(t*2+o.ph);
  if(fl>0){c.globalCompositeOperation='lighter';c.globalAlpha=fl;c.fillStyle=la==='wild'?A.licht:'#ffffff';c.fillRect(ax+.13,aY+A.yT+.07,o.st.b-.26,.6);c.globalAlpha=1;c.globalCompositeOperation='source-over'}}
  if(la==='aus'){c.globalAlpha=.55;c.fillStyle='#000';c.fillRect(ax+.13,aY+A.yT+.07,o.st.b-.26,.6);c.globalAlpha=1;return}
  if(pause)return;
  /* Lauflichter */
  const g=punkt(frei?(Math.floor(t*8)%2?NEON.gold:NEON.pink):la==='wild'?(Math.floor(t*10)%2?'#ffffff':A.licht):schluss?(Math.floor(t*4)%2?NEON.rot:NEON.gold):A.licht);
  const n=A.birnen.length;const schritt=reduziert?0:Math.floor(t*(frei?16:la==='wild'?14:schluss?11:6));
  c.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){let an;
   if(frei)an=reduziert||(i+schritt)%3!==0;else if(la==='wild')an=(i+schritt)%2===0;else if(reduziert)an=i%3===0;else an=((i+schritt)%4===0)||(schluss&&(i+schritt)%4===2);
   if(!an)continue;const b=A.birnen[i];const s=frei?.24:la==='wild'?.2:.15;c.drawImage(g,ax+b.x-s/2,aY+b.Y-s/2,s,s)}
  c.globalCompositeOperation='source-over';
 }
 function dynKugelfall(c,t,o){
  const P=o.P,ax=o.ax,aY=o.aY,la=lichtArt(o.ids,t);if(rLicht==='pause'&&la!=='wild')return;
  c.globalCompositeOperation='lighter';
  const gS=punkt(la==='wild'?'#ffffff':NEON.tuerkis);
  /* Stift-Wellen */
  if(!reduziert||la==='wild'){for(const s of P.stifte){const v=la==='wild'?Math.sin(t*20+s.r*1.3+s.k):Math.sin(t*2.4-s.r*.75+(s.k-(s.n-1)/2)*.35+o.ph);
   if(v>(la==='wild'?.2:.86)){c.globalAlpha=la==='wild'?1:(v-.86)/.14;c.drawImage(gS,ax+s.x-.07,aY+s.Y-.07,.14,.14)}}c.globalAlpha=1}
  /* fallende Deko-Kugeln */
  const per=2.8,n=benutzt(o.st.id)?3:2;
  for(let b=0;b<n;b++){const tt=t+b*per/n+o.ph;const zyk=Math.floor(tt/per),p=(tt%per)/per;const rr=zufallsFolge(zyk*31+b*7+o.ph);
   const reihen=9;const pos=p*(reihen+1.2);const i=Math.min(reihen,Math.floor(pos));let off=0;const offs=[0];for(let k=0;k<=reihen;k++){off+=rr()<.5?-.5:.5;offs.push(off)}
   const f=pos-i;const xA=P.mx+offs[i]*P.dx,xB=P.mx+offs[Math.min(reihen,i+1)]*P.dx;
   const X=ax+lerp(xA,xB,ausKubisch(f)),Y=aY+P.y0-.12+(i+f)*P.dy-Math.sin(f*Math.PI)*.05;
   if(i>=reihen){const fk=klemm(Math.round(offs[reihen]+5),0,10);const fa=P.faecher[fk];c.globalAlpha=.6*(1-f);c.drawImage(punkt(fa.col),ax+fa.x-.2,aY+fa.Y-.1,.4,.4);c.globalAlpha=1;continue}
   c.globalCompositeOperation='source-over';c.fillStyle='#fff';c.beginPath();c.arc(X,Y,.05,0,7);c.fill();c.fillStyle='rgba(120,200,255,.7)';c.beginPath();c.arc(X+.012,Y+.015,.025,0,7);c.fill();
   c.globalCompositeOperation='lighter';c.drawImage(gS,X-.1,Y-.1,.2,.2);
   const st=P.stifte.find(q=>q.r===i&&Math.abs(q.x-xA)<P.dx*.6);if(st)c.drawImage(punkt('#ffffff'),ax+st.x-.09,aY+st.Y-.09,.18,.18)}
  c.globalCompositeOperation='source-over';
 }
 function dynRoulette(c,t,o){
  const R=o.R,cx=o.ax+R.cx,cy=o.aY+R.Yc;const w=reduziert?.25:.6;const rot=t*w;
  c.save();c.translate(cx,cy);c.scale(1,TILT);
  c.save();c.rotate(rot);c.drawImage(R.rad.c,-1.12,-1.12,2.24,2.24);c.restore();
  /* Kugel: kreist gegen die Drehrichtung, bremst, fällt ins Fach, fährt mit */
  const zyk=10,t0=Math.floor(t/zyk)*zyk,ph=t-t0;const A0=(hash(t0)%628)/100;
  const w0=7,w1=1.2,T1=5.5,dec=(w0-w1)/T1;const angT=p=>A0-(w0*p-.5*dec*p*p);
  let ang,r;
  if(ph<T1){ang=angT(ph);r=1.26}
  else if(ph<6.5){const q=ph-T1;ang=angT(T1)-w1*q;r=1.26-.32*ausKubisch(q)+Math.abs(Math.sin(q*9))*.05*(1-q)}
  else{const a65=angT(T1)-w1;ang=rot+(a65-(t0+6.5)*w);r=.94}
  if(reduziert){ang=rot+1;r=.94}
  const bx=Math.cos(ang)*r,by=Math.sin(ang)*r;
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(bx+.02,by+.03,.06,0,7);c.fill();
  const g=c.createRadialGradient(bx-.02,by-.02,.005,bx,by,.06);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#b9c0cc');c.fillStyle=g;c.beginPath();c.arc(bx,by,.055,0,7);c.fill();
  c.drawImage(R.glanz.c,-1.12,-1.12,2.24,2.24);
  c.restore();
 }
 function dynBlackjack(c,t,o){
  const B=o.B;let jemand=false;
  o.plaetze.forEach((s,i)=>{if(!benutzt(s.id))return;jemand=true;const k=B.kreise[i];const X=o.ax+k.x,Y=o.aY+k.Y;
   c.drawImage(S.karteA,X-.17,Y-.16,.2,.28*TILT+.05);c.drawImage(S.karteK,X-.05,Y-.18,.2,.28*TILT+.05)});
  if(jemand){const X=o.ax+B.cx,Y=o.aY+B.Yt+.22;c.drawImage(S.karteK,X-.22,Y-.1,.2,.25);c.drawImage(S.karteR,X+.02,Y-.1,.2,.25)}
 }

 /* ======================================================================
    FIGUREN
    ====================================================================== */
 function setzeSpieler(liste,ich){
  if(ich!==undefined)ichUid=ich;
  const da={};
  (liste||[]).forEach((p,i)=>{if(!p||!p.uid)return;let f=figs[p.uid];
   if(!f){const sp=KA.startPunkt?KA.startPunkt(i):{x:K.start.x,y:K.start.y};
    f=figs[p.uid]={uid:p.uid,x:sp.x,y:sp.y,pred:{x:sp.x,y:sp.y},predAlter:9,L:null,dvx:0,dvy:0,ph:hash(p.uid)%7,tun:'',blase:null,da:false,erschienen:0,alpha:1}}
   f.name=String(p.name||'?').slice(0,18);f.farbe=FARBEN[i%FARBEN.length];f.ich=p.uid===ichUid;
   const sig=JSON.stringify(p.avatar||null)+'|'+f.name+'|'+f.farbe+'|'+f.ich;
   if(f.sig!==sig){f.sig=sig;f.avatar=p.avatar||null;f.shirt=(p.avatar&&p.avatar.shirt)||f.farbe;f.bild=null;f.kopf=null;f.rumpf=null;f.schild=null;ladeAvatar(f)}
   da[p.uid]=1});
  for(const u in figs)if(!da[u])delete figs[u];
 }
 function ladeAvatar(f){
  if(typeof root.avatarSVG!=='function'||typeof Image==='undefined')return;
  const img=new Image();const sig=f.sig;img.onload=()=>{if(f.sig!==sig)return;f.bild=img;f.kopf=null};
  try{img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(root.avatarSVG(f.avatar))}catch(e){}
 }
 /* Avatar-Scheibe mit Farbring (Sprite) */
 function kopfSprite(f){
  const RA=FIG.kopfR,g=(RA+FIG.ring+.04)*2,px=Math.max(48,PXM*1.3);const c=neuCanvas(g*px,g*px);const x=c.getContext('2d');x.scale(px,px);x.translate(g/2,g/2);
  x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.arc(0,.025,RA+FIG.ring+.01,0,7);x.fill();
  const rg=x.createLinearGradient(0,-RA,0,RA);rg.addColorStop(0,farbe(f.farbe,.35));rg.addColorStop(1,farbe(f.farbe,-.3));x.fillStyle=rg;x.beginPath();x.arc(0,0,RA+FIG.ring,0,7);x.fill();
  x.save();x.beginPath();x.arc(0,0,RA,0,7);x.clip();
  if(f.bild&&f.bild.complete&&f.bild.naturalWidth)x.drawImage(f.bild,-RA,-RA,RA*2,RA*2);
  else{x.fillStyle=farbe(f.farbe,-.35);x.fillRect(-RA,-RA,RA*2,RA*2);weltText(x,(f.name||'?').slice(0,1).toUpperCase(),0,.02,RA*1.1,SCHRIFT,{farbe:'#fff'})}
  x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.ellipse(-RA*.1,-RA*.6,RA*.75,RA*.35,0,0,7);x.fill();
  x.restore();x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=.022;x.beginPath();x.arc(0,0,RA+.01,0,7);x.stroke();
  f.kopf=c;f.kopfG=g;
 }
 function rumpfSprite(f){
  const b=.62,h=.8,px=Math.max(40,PXM*1.2);const c=neuCanvas(b*px,h*px);const x=c.getContext('2d');x.scale(px,px);x.translate(b/2,h);
  const hz=z=>-(z-.38)*HZ;   // Fuß des Sprites liegt bei z .38
  const col=f.shirt;const g=x.createLinearGradient(-.26,0,.26,0);g.addColorStop(0,farbe(col,-.4));g.addColorStop(.4,farbe(col,.12));g.addColorStop(1,farbe(col,-.45));
  x.fillStyle=g;x.beginPath();x.moveTo(-.2,hz(.42));x.lineTo(-.25,hz(1.02));x.quadraticCurveTo(0,hz(1.12),.25,hz(1.02));x.lineTo(.2,hz(.42));x.quadraticCurveTo(0,hz(.38),-.2,hz(.42));x.closePath();x.fill();
  x.fillStyle='rgba(0,0,0,.18)';x.fillRect(-.2,hz(.5),.4,.05);
  x.fillStyle=farbe(f.farbe,-.1);x.beginPath();x.ellipse(0,hz(1.04),.1,.04,0,0,7);x.fill();
  f.rumpf=c;f.rumpfB=b;f.rumpfH=h;
 }
 /* Namensschild (Bildschirm-Pixel, scharf) */
 function schildSprite(f){
  const fs=Math.round(12*SF),pad=7*SF,h=Math.round(20*SF);const m=document.createElement('canvas').getContext('2d');m.font=`800 ${fs}px ${TEXT}`;
  const tw=Math.ceil(m.measureText(f.name).width);const punktW=f.ich?0:10*SF;const w=Math.ceil(tw+pad*2+punktW);
  const c=neuCanvas((w+6)*dpr,(h+6)*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);x.translate(3,2);
  x.fillStyle='rgba(0,0,0,.4)';rundRechteck(x,0,2,w,h,h/2);x.fill();
  x.fillStyle=f.ich?'#ffc53d':'rgba(14,8,30,.86)';rundRechteck(x,0,0,w,h,h/2);x.fill();
  x.strokeStyle=f.ich?'#fff3c4':rgba(f.farbe,.85);x.lineWidth=1.4;rundRechteck(x,.7,.7,w-1.4,h-1.4,h/2-.7);x.stroke();
  if(!f.ich){x.fillStyle=f.farbe;x.beginPath();x.arc(pad+3*SF,h/2,3.6*SF,0,7);x.fill()}
  x.font=`800 ${fs}px ${TEXT}`;x.textAlign='left';x.textBaseline='middle';x.fillStyle=f.ich?'#2a1600':'#fff';x.fillText(f.name,pad+punktW,h/2+.5);
  f.schild=c;f.schildW=w+6;f.schildH=h+6;
 }
 function blasenSprite(text){
  const fs=Math.round(14*SF),pad=9*SF,h=Math.round(26*SF);const m=document.createElement('canvas').getContext('2d');m.font=`900 ${fs}px ${TEXT}`;
  const w=Math.ceil(m.measureText(text).width+pad*2);const c=neuCanvas((w+8)*dpr,(h+14)*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);x.translate(4,2);
  x.fillStyle='rgba(0,0,0,.35)';rundRechteck(x,0,3,w,h,10*SF);x.fill();
  x.fillStyle='#ffffff';rundRechteck(x,0,0,w,h,10*SF);x.fill();x.beginPath();x.moveTo(w/2-6,h-1);x.lineTo(w/2,h+8);x.lineTo(w/2+6,h-1);x.closePath();x.fill();
  x.font=`900 ${fs}px ${TEXT}`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#1d1340';x.fillText(text,w/2,h/2+1);
  return{c,w:w+8,h:h+14};
 }
 function ich(L){
  if(!ichUid||!figs[ichUid]||!L)return;const f=figs[ichUid];
  const x=Number(L.x),y=Number(L.y);if(!isFinite(x)||!isFinite(y))return;
  if(!f.da){f.da=true;f.erschienen=perf()}
  f.x=x;f.y=y;f.pred.x=x;f.pred.y=y;f.vxIn=Number(L.vx)||0;f.vyIn=Number(L.vy)||0;f.tun=L.tun||'';f.direkt=true;
 }
 function bewegeVor(p,vx,vy,d){
  if(!(d>0)||!(vx||vy))return p;
  if(typeof KA.bewegen==='function'){let q=p;let rest=d;const dir={x:vx/TEMPO,y:vy/TEMPO};while(rest>1e-4){const s=Math.min(.5,rest);q=KA.bewegen(q,dir,s);rest-=s}return q}
  return{x:klemm(p.x+vx*d,.3,K.breite-.3),y:klemm(p.y+vy*d,.3,K.hoehe-.3)};
 }
 function lage(uid,L,j){
  const f=figs[uid];if(!f||!L||uid===ichUid)return;
  if(typeof j==='number'&&isFinite(j)&&typeof opt.jetzt!=='function')uhrVersatz=j-perf();
  const x=Number(L.x),y=Number(L.y);if(!isFinite(x)||!isFinite(y))return;
  const vx=Number(L.vx)||0,vy=Number(L.vy)||0;const jn=jetzt();
  const alter=klemm(((typeof L.t==='number'&&isFinite(L.t))?(jn-L.t):0)/1000,0,2.5);
  f.L={x,y,vx,vy};f.tun=L.tun||'';
  f.pred=bewegeVor({x,y},vx,vy,alter);f.predAlter=alter;
  if(!f.da){f.da=true;f.x=f.pred.x;f.y=f.pred.y;f.erschienen=perf()}
 }
 function tickFiguren(dt){
  for(const u in figs){const f=figs[u];const ox=f.x,oy=f.y;
   if(f.ich&&f.direkt){/* eigene Figur kommt jedes Bild exakt */}
   else if(f.L){
    if(f.predAlter<2.5&&(f.L.vx||f.L.vy)){const d=Math.min(dt,2.5-f.predAlter);f.pred=bewegeVor(f.pred,f.L.vx,f.L.vy,d)}
    f.predAlter+=dt;
    const dx=f.pred.x-f.x,dy=f.pred.y-f.y,d=Math.hypot(dx,dy);
    if(d>6){f.x=f.pred.x;f.y=f.pred.y}else{const k=1-Math.exp(-dt*7);f.x+=dx*k;f.y+=dy*k}
   }
   const k=1-Math.exp(-dt*12);
   let vx,vy;if(f.ich&&f.direkt&&(f.vxIn||f.vyIn)){vx=f.vxIn;vy=f.vyIn}else{vx=dt>0?(f.x-ox)/dt:0;vy=dt>0?(f.y-oy)/dt:0}
   if(Math.hypot(vx,vy)>TEMPO*1.6){vx=0;vy=0}
   f.dvx+=(vx-f.dvx)*k;f.dvy+=(vy-f.dvy)*k;
   const sp=Math.hypot(f.dvx,f.dvy);const lauf=klemm(sp/(TEMPO*.55),0,1);
   if(lauf>.04)f.ph+=dt*(5+9*lauf);else{const ziel=Math.round(f.ph/Math.PI)*Math.PI;f.ph+=(ziel-f.ph)*Math.min(1,dt*10)}
   f.lauf=lauf;
   if(f.blase&&perf()>f.blase.bis)f.blase=null;
  }
 }
 function zeichneFigur(c,f,t){
  if(!f.da)return;
  const X=f.x,Yf=f.y*TILT;const lauf=f.lauf||0;
  const pop=f.erschienen?ausZurueck(klemm((perf()-f.erschienen)/450,0,1)):1;if(pop<=.01)return;
  c.globalAlpha=f.alpha;
  c.drawImage(S.schatten,X-.45,Yf-.17,.9,.34);
  if(f.ich){const p=reduziert?.5:.5+.5*Math.sin(t*4);c.strokeStyle=`rgba(255,213,74,${.6+.35*p})`;c.lineWidth=.055;ellipse(c,X,Yf,.52+.05*p,(.52+.05*p)*TILT);c.stroke();
   c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.02;ellipse(c,X,Yf,.42,.42*TILT);c.stroke()}
  const sp=Math.hypot(f.dvx,f.dvy)||1,dx=f.dvx/sp,dy=f.dvy/sp;
  const bob=lauf*Math.abs(Math.sin(f.ph))*.07;const lean=klemm(f.dvx/TEMPO,-1,1)*.12*lauf;
  c.save();c.translate(X,Yf);if(lean)c.rotate(lean);if(pop!==1)c.scale(pop,pop);
  const hz=z=>-(z+bob)*HZ;
  /* Beine */
  c.lineCap='round';
  for(const s of [-1,1]){const k=s*Math.sin(f.ph)*lauf;const fx=s*.085+dx*k*.14,fy=dy*k*.12*TILT-Math.max(0,s*Math.cos(f.ph))*lauf*.07;
   c.strokeStyle='#1e1a36';c.lineWidth=.11;c.beginPath();c.moveTo(s*.075,hz(.5));c.lineTo(fx,fy-.05);c.stroke();
   c.fillStyle='#0d0b16';ellipse(c,fx+dx*.03,fy-.03,.075,.045);c.fill()}
  /* Arme hinten/vorne + Rumpf */
  if(!f.rumpf)rumpfSprite(f);
  const arm=(s)=>{const k=-s*Math.sin(f.ph)*lauf;c.strokeStyle=farbe(f.shirt,-.25);c.lineWidth=.085;c.beginPath();c.moveTo(s*.2,hz(.98));c.lineTo(s*.27+dx*k*.12,hz(.62)+dy*k*.06);c.stroke();
   c.fillStyle='#e8b48a';c.beginPath();c.arc(s*.27+dx*k*.12,hz(.6)+dy*k*.06,.05,0,7);c.fill()};
  arm(-1);
  c.drawImage(f.rumpf,-f.rumpfB/2,hz(.38)-f.rumpfH,f.rumpfB,f.rumpfH);
  arm(1);
  if(!f.kopf)kopfSprite(f);
  const g=f.kopfG;c.drawImage(f.kopf,-g/2,hz(FIG.kopfZ)-g/2,g,g);
  c.restore();c.globalAlpha=1;
  f.sx=X;f.sY=Yf-(FIG.kopfZ+FIG.kopfR+.12+bob)*HZ;
 }

 /* ======================================================================
    EFFEKTE
    ====================================================================== */
 function ortVon(o){
  if(typeof o==='string'){const s=STA[o];if(!s)return null;
   if(s.tisch)return{x:s.platz.x,y:s.platz.y,z:1.4,st:s};
   return{x:s.x+s.b/2,y:s.y+s.h+.15,z:s.spiel==='automat'?1.9:2.4,st:s}}
  if(o&&isFinite(o.x)&&isFinite(o.y))return{x:Number(o.x),y:Number(o.y),z:1.4};
  const f=ichUid&&figs[ichUid];if(f)return{x:f.x,y:f.y,z:1.4};
  return{x:K.start.x,y:K.start.y,z:1.4};
 }
 function teil(p){if(teile.length>=FX.maxTeile)teile.shift();p.t0=perf();teile.push(p);return p}
 const anz=n=>Math.max(1,Math.round(n*(reduziert?.33:1)));
 function muenzen(O,n,regen){const r=zufallsFolge((perf()*1000)|0);
  for(let i=0;i<anz(n);i++){const a=r()*Math.PI*2,v=1+r()*2.2;
   if(regen)teil({art:'muenze',x:O.x+(r()-.5)*5,y:O.y+(r()-.5)*3.4,z:4+r()*3,vx:0,vy:0,vz:-r()*2,spin:r()*6,spinV:8+r()*10,dauer:2600+r()*900,sp:.2+r()*.08,boden:0});
   else teil({art:'muenze',x:O.x,y:O.y,z:O.z,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6,vz:3+r()*3.2,spin:r()*6,spinV:8+r()*10,dauer:1700+r()*700,sp:.18+r()*.06,boden:0})}}
 function funken(O,n,col){const r=zufallsFolge((perf()*1000)|0^99);for(let i=0;i<anz(n);i++){const a=r()*Math.PI*2,v=1.5+r()*2.5;teil({art:'funke',x:O.x,y:O.y,z:O.z,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5,vz:(r()-.3)*3,dauer:600+r()*500,col:col||NEON.gold,sp:.16+r()*.1})}}
 function effekt(art,ort){
  const O=ortVon(ort);if(!O)return;const t=perf();
  const wild=(id,ms,a)=>{stLicht[id]={art:a||'wild',bis:t+ms}};
  if(O.st){const ids=O.st.tisch?K.stationen.filter(s=>s.tisch===O.st.tisch).map(s=>s.id):[O.st.id];const ms=FX.wild[art]||1200;ids.forEach(id=>wild(id,ms,art==='pleite'?'aus':'wild'))}
  switch(art){
   case'gewinn':muenzen(O,FX.muenzen.gewinn);funken(O,FX.funken*.6);ringe.push({x:O.x,y:O.y,t0:t,dauer:700,col:NEON.gold});break;
   case'grossgewinn':muenzen(O,FX.muenzen.grossgewinn);funken(O,FX.funken);ringe.push({x:O.x,y:O.y,t0:t,dauer:900,col:NEON.gold},{x:O.x,y:O.y,t0:t+200,dauer:900,col:NEON.pink});
    strahlen.push({x:O.x,y:O.y,z:O.z,t0:t,dauer:2200,gr:2.4});textFx.push({text:'GROSSER GEWINN!',x:O.x,y:O.y,z:O.z+1.4,t0:t,dauer:2200,col:'#ffd23f',gr:22});
    if(!reduziert)blitz={t0:t,dauer:350,col:'#ffe9a0',a:.25};break;
   case'jackpot':
    muenzen(O,FX.muenzen.jackpot*.4);muenzen(O,FX.muenzen.jackpot*.6,true);funken(O,FX.funken*1.5);
    strahlen.push({x:O.x,y:O.y,z:O.z,t0:t,dauer:3600,gr:4.2});ringe.push({x:O.x,y:O.y,t0:t,dauer:1100,col:NEON.gold},{x:O.x,y:O.y,t0:t+250,dauer:1100,col:NEON.pink},{x:O.x,y:O.y,t0:t+500,dauer:1100,col:NEON.tuerkis});
    {const r=zufallsFolge((t*7)|0);const KF=['#ff3ea5','#00e5ff','#ffc53d','#3dff9e','#b38cff','#ff6a3d','#ffffff'];
     for(let i=0;i<anz(FX.konfetti);i++){const a=r()*Math.PI*2,v=1+r()*3;teil({art:'konfetti',x:O.x+(r()-.5)*.6,y:O.y,z:O.z+.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5,vz:3+r()*4,dauer:2800+r()*1200,col:KF[i%KF.length],rot:r()*6,rotV:(r()-.5)*14,w:.07+r()*.05,h:.04+r()*.04})}}
    textFx.push({text:'JACKPOT!',x:O.x,y:O.y,z:O.z+1.6,t0:t,dauer:3000,col:'#ffd23f',gr:34});
    for(const s of K.stationen)if(s.spiel==='automat')wild(s.id,3200,'wild');if(O.st)wild(O.st.id,FX.wild.jackpot,'wild');
    if(!reduziert)blitz={t0:t,dauer:500,col:'#fff2b0',a:.4};break;
   case'pleite':{const r=zufallsFolge((t*3)|0);for(let i=0;i<anz(FX.rauch);i++)teil({art:'rauch',x:O.x+(r()-.5)*.5,y:O.y+(r()-.5)*.3,z:O.z-.2+r()*.4,vx:(r()-.5)*.5,vy:0,vz:.5+r()*.6,dauer:1500+r()*700,gr:.35+r()*.25});
    teil({art:'emoji',e:'💸',x:O.x,y:O.y,z:O.z+.4,vx:.2,vy:0,vz:.8,dauer:1500,gr:.6});ringe.push({x:O.x,y:O.y,t0:t,dauer:600,col:'#8a8494'});break}
   case'trink':teil({art:'emoji',e:'🍺',x:O.x,y:O.y,z:O.z+.5,vx:0,vy:0,vz:.35,dauer:1700,gr:.75,wackel:true});
    {const r=zufallsFolge((t*5)|0);for(let i=0;i<anz(FX.schaum);i++)teil({art:'schaum',x:O.x+(r()-.5)*.5,y:O.y,z:O.z+.4+r()*.4,vx:(r()-.5)*.4,vy:0,vz:.6+r()*.8,dauer:900+r()*700,gr:.05+r()*.06})}
    ringe.push({x:O.x,y:O.y,t0:t,dauer:700,col:'#ffd23f'});break;
   default:funken(O,FX.funken*.5);
  }
 }
 function tickTeile(dt){
  const t=perf();
  for(let i=teile.length-1;i>=0;i--){const p=teile[i];const k=(t-p.t0)/p.dauer;if(k>=1){teile.splice(i,1);continue}
   if(p.art==='muenze'){p.vz-=FX.schwerkraft*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.spin+=p.spinV*dt;if(p.z<0){p.z=0;if(p.boden<2){p.vz=-p.vz*.38;p.vx*=.6;p.vy*=.6;p.boden++}else{p.vz=0;p.vx*=.9;p.vy*=.9}}}
   else if(p.art==='funke'){p.vz-=3*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(0,p.z+p.vz*dt);p.vx*=.97;p.vy*=.97}
   else if(p.art==='konfetti'){p.vz-=4.2*dt;p.vz=Math.max(p.vz,-1.1);p.vx*=.985;p.vy*=.985;p.x+=p.vx*dt+Math.sin(t/200+p.rot)*.25*dt;p.y+=p.vy*dt;p.z=Math.max(0,p.z+p.vz*dt);p.rot+=p.rotV*dt}
   else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}
 }
 function zeichneTeile(c,t){
  const jt=perf();
  for(const p of teile){const k=(jt-p.t0)/p.dauer;const X=p.x,Y=p.y*TILT-p.z*HZ;if(!sicht(X-1,Y-1,2,2))continue;
   if(p.art==='muenze'){const a=k>.8?(1-k)/.2:1;c.globalAlpha=a;const w=Math.max(.04,Math.abs(Math.cos(p.spin)))*p.sp;c.drawImage(S.muenze,X-w/2,Y-p.sp/2,w,p.sp)}
   else if(p.art==='funke'){c.globalCompositeOperation='lighter';c.globalAlpha=1-k;c.drawImage(S.stern,X-p.sp/2,Y-p.sp/2,p.sp,p.sp);c.globalCompositeOperation='source-over'}
   else if(p.art==='konfetti'){c.globalAlpha=k>.8?(1-k)/.2:1;c.fillStyle=p.col;c.save();c.translate(X,Y);c.rotate(p.rot);c.scale(1,Math.cos(p.rot*1.7));c.fillRect(-p.w/2,-p.h/2,p.w,p.h);c.restore()}
   else if(p.art==='rauch'){const g=p.gr*(1+k*1.8);c.globalAlpha=(1-k)*.8;c.drawImage(S.rauch,X-g,Y-g,g*2,g*2)}
   else if(p.art==='schaum'){c.globalAlpha=(1-k)*.9;c.fillStyle='#fffbe8';c.beginPath();c.arc(X,Y,p.gr,0,7);c.fill();c.strokeStyle='rgba(200,160,60,.6)';c.lineWidth=.01;c.stroke()}
   else if(p.art==='emoji'){const s=p.gr*ausZurueck(klemm(k*4,0,1));const w=p.wackel?Math.sin(k*18)*.18*(1-k):0;c.globalAlpha=k>.75?(1-k)/.25:1;
    const sp=emojiSprite(p.e,96);c.save();c.translate(X,Y);c.rotate(w);c.drawImage(sp,-s*.65,-s*.65,s*1.3,s*1.3);c.restore()}}
  c.globalAlpha=1;
  for(let i=ringe.length-1;i>=0;i--){const r=ringe[i];const k=(jt-r.t0)/r.dauer;if(k>=1){ringe.splice(i,1);continue}if(k<0)continue;const e=ausKubisch(k);
   c.globalCompositeOperation='lighter';c.globalAlpha=(1-k)*.9;c.strokeStyle=r.col;c.lineWidth=.08*(1-k)+.02;const rr=.4+e*2.2;ellipse(c,r.x,r.y*TILT,rr,rr*TILT);c.stroke();c.globalCompositeOperation='source-over'}
  for(let i=strahlen.length-1;i>=0;i--){const s=strahlen[i];const k=(jt-s.t0)/s.dauer;if(k>=1){strahlen.splice(i,1);continue}
   const a=k<.15?k/.15:k>.7?(1-k)/.3:1;const g=s.gr*(.7+.3*ausKubisch(k*2));c.globalCompositeOperation='lighter';c.globalAlpha=a*.85;
   c.save();c.translate(s.x,s.y*TILT-s.z*HZ);c.rotate(reduziert?0:jt/1400);c.drawImage(S.strahlen,-g,-g,2*g,2*g);c.restore();c.globalCompositeOperation='source-over'}
  c.globalAlpha=1;
 }

 /* ======================================================================
    KAMERA
    ====================================================================== */
 const sB=()=>W/(TV?SICHT_B_TV:SICHT_B);
 const sU=()=>Math.min(W/(K.breite+1.4),H/(BY1-BY0+.2));
 function kameraZiel(){
  const me=ichUid&&figs[ichUid];let s,x,y;
  if(ueber||!me||!me.da){s=sU();x=K.breite/2;y=(BY0+BY1)/2+.2}
  else{s=sB();x=me.x+klemm(me.dvx,-TEMPO,TEMPO)*.22;y=(me.y+klemm(me.dvy,-TEMPO,TEMPO)*.22)*TILT-.9}
  const ro=Number(opt.rand&&opt.rand.oben)||0,ru=Number(opt.rand&&opt.rand.unten)||0;
  y-=(ro-ru)/2/s;                                   // Figur in die Mitte des freien Bereichs
  const hw=W/2/s,hh=H/2/s;
  x=(BX1-BX0-.4<=2*hw)?K.breite/2:klemm(x,BX0+.2+hw,BX1-.2-hw);
  const y0=BY0+.3+hh-ro/s,y1=BY1-.1-hh+ru/s;
  y=(y1<=y0)?(y0+y1)/2:klemm(y,y0,y1);
  return{x,y,s};
 }
 let VX0=0,VY0=0,VX1=1,VY1=1;
 const sicht=(x,y,b,h)=>!(x>VX1||y>VY1||x+b<VX0||y+h<VY0);

 /* ======================================================================
    GRÖSSE / CACHES
    ====================================================================== */
 let ro=null;
 function groesse(){
  const r=cv.getBoundingClientRect();const nd=Math.min(2,root.devicePixelRatio||1);
  const nw=Math.max(1,Math.round(r.width)),nh=Math.max(1,Math.round(r.height));
  const groesser=nw!==W||nh!==H||nd!==dpr;
  W=nw;H=nh;dpr=nd;if(groesser){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const ziel=klemm(Math.round(sB()*dpr*(TV?1.4:1)),PXM_MIN,PXM_MAX);
  if(!PXM||Math.abs(ziel-PXM)/PXM>.2){PXM=ziel;baueAlles()}
  if(groesser){vignette=null;for(const u in figs){figs[u].schild=null}}
 }
 function baueAlles(){
  for(const k in automatCache)delete automatCache[k];
  baueGrundSprites();baueBoden();baueObjekte();
  for(const u in figs){const f=figs[u];f.kopf=null;f.rumpf=null;f.schild=null}
  motes.length=0;const r=zufallsFolge(77);const MC=[NEON.gold,NEON.pink,NEON.tuerkis,'#ffffff'];
  for(let i=0;i<(reduziert?0:FX.motes);i++)motes.push({x:r()*K.breite,y:r()*K.hoehe,z:.4+r()*3.2,vz:.05+r()*.12,ph:r()*6,col:MC[i%MC.length],gr:.05+r()*.07});
 }
 function vignetteBauen(){
  const c=neuCanvas(W*dpr,H*dpr);const x=c.getContext('2d');const g=x.createRadialGradient(c.width/2,c.height*.45,Math.min(c.width,c.height)*.35,c.width/2,c.height*.5,Math.max(c.width,c.height)*.75);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(4,0,10,.62)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);vignette=c;
 }

 /* ======================================================================
    ZEICHNEN
    ====================================================================== */
 function zeichne(dt){
  const t=perf()/1000;const c=ctx;
  /* Kamera */
  const z=kameraZiel();
  if(!cam.bereit){cam.x=z.x;cam.y=z.y;cam.s=z.s;cam.bereit=true}
  else{const k=1-Math.exp(-dt*(ueber?4:6));cam.x+=(z.x-cam.x)*k;cam.y+=(z.y-cam.y)*k;cam.s*=Math.pow(z.s/cam.s,1-Math.exp(-dt*4))}
  const s=cam.s;VX0=cam.x-W/2/s;VX1=cam.x+W/2/s;VY0=cam.y-H/2/s;VY1=cam.y+H/2/s;
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.fillStyle='#06020b';c.fillRect(0,0,cv.width,cv.height);
  c.setTransform(dpr*s,0,0,dpr*s,dpr*(W/2-cam.x*s),dpr*(H/2-cam.y*s));
  /* Boden (nur der sichtbare Ausschnitt) */
  const fein=s*dpr>=PXM*.55;const bb=fein?boden:bodenKlein;const kx=bb.width/(BX1-BX0),ky=bb.height/(BY1-BY0);
  {const x0=Math.max(BX0,VX0-.1),y0=Math.max(BY0,VY0-.1),x1=Math.min(BX1,VX1+.1),y1=Math.min(BY1,VY1+.1);
   if(x1>x0&&y1>y0)c.drawImage(bb,(x0-BX0)*kx,(y0-BY0)*ky,(x1-x0)*kx,(y1-y0)*ky,x0,y0,x1-x0,y1-y0)}
  const schluss=rLicht==='schluss',pause=rLicht==='pause';
  /* Wand-Neon pulsiert, Marquee-Birnen jagen */
  c.globalCompositeOperation='lighter';
  for(const w of wandGlut){
   if(w.art==='schild'){if(!sicht(w.x-w.sp.b/2,w.Y-w.sp.h/2,w.sp.b,w.sp.h))continue;
    let a=pause?.12:.38+(reduziert?0:.12*Math.sin(t*2.3+w.ph));if(!reduziert&&!pause&&((Math.floor(t*8)+w.ph)%67===0))a=.05;if(schluss&&!reduziert)a=Math.floor(t*4+w.ph)%2?.7:.2;
    c.globalAlpha=a;c.drawImage(w.sp.c,w.x+w.sp.x0,w.Y+w.sp.Y0,w.sp.b,w.sp.h)}
   else if(w.art==='leiste'&&!reduziert&&!pause){const L=w.x1-w.x0;const g=glut(schluss?NEON.rot:w.col);c.globalAlpha=.7;
    for(let i=0;i<3;i++){const px=w.x0+((t*2.4+i/3*L)%L);c.drawImage(g,px-.9,w.Y-.3,1.8,.6)}}}
  c.globalAlpha=1;
  if(wandBirnen.length&&!pause){const g=punkt(schluss?(Math.floor(t*4)%2?NEON.rot:NEON.gold):'#ffe9a0');const st=Math.floor(t*(schluss?12:7));
   for(const b of wandBirnen){if(!reduziert&&(b.i+st)%3!==0)continue;if(reduziert&&b.i%2)continue;c.drawImage(g,b.x-.09,b.Y-.09,.18,.18)}}
  /* wandernde Farbspots auf dem Teppich */
  if(!reduziert&&!pause){const SP=schluss?[NEON.rot,NEON.gold,NEON.rot]:[NEON.pink,NEON.tuerkis,NEON.gold];const v=schluss?2.2:1;
   for(let i=0;i<3;i++){const x=K.breite/2+Math.sin(t*.13*v+i*2.1)*K.breite*.4,y=K.hoehe/2+Math.cos(t*.1*v+i*1.3)*K.hoehe*.38;const r=2.4;
    c.globalAlpha=schluss?.16:.1;c.drawImage(tint(S.spot,SP[i]),x-r,y*TILT-r*TILT,2*r,2*r*TILT)}}
  c.globalAlpha=1;
  /* Markierte Station: Bodenring */
  const mS=markId&&STA[markId];
  if(mS){const p=reduziert?.5:.5+.5*Math.sin(t*5);const px=mS.platz.x,py=mS.platz.y*TILT;
   c.globalAlpha=.35+.3*p;c.drawImage(glut(NEON.gold),px-.8,py-.8*TILT,1.6,1.6*TILT);c.globalAlpha=1;
   c.strokeStyle=`rgba(255,220,120,${.7+.3*p})`;c.lineWidth=.05;ellipse(c,px,py,.5+.08*p,(.5+.08*p)*TILT);c.stroke();
   if(!reduziert){const k=(t*1.2)%1;c.strokeStyle=`rgba(255,220,120,${1-k})`;c.lineWidth=.03;ellipse(c,px,py,.5+k*.6,(.5+k*.6)*TILT);c.stroke()}}
  c.globalCompositeOperation='source-over';
  /* Möbel + Figuren nach Tiefe sortiert */
  liste.length=0;
  for(const o of objekte)if(sicht(o.bx0,o.bY0,o.bx1-o.bx0,o.bY1-o.bY0)){o.sk=o.key;liste.push(o)}
  for(const u in figs){const f=figs[u];if(!f.da)continue;f.sk=f.y;f.istFig=true;if(sicht(f.x-.8,f.y*TILT-2,1.6,2.3))liste.push(f)}
  liste.sort((a,b)=>a.sk-b.sk);
  const me=ichUid&&figs[ichUid];
  for(const o of liste){
   if(o.istFig){zeichneFigur(c,o,t);continue}
   /* hohe Möbel vor der eigenen Figur halb durchsichtig */
   let zielA=1;if(o.hoch&&me&&me.da&&me.y<o.key&&me.x>o.bx0-.3&&me.x<o.bx1+.3){const mY=me.y*TILT;if(mY>o.bY0&&mY-1.4<o.bY1)zielA=.5}
   o.alpha+=(zielA-o.alpha)*Math.min(1,dt*8);
   const markiert=mS&&o.ids&&o.ids.indexOf(markId)>=0;const la=o.ids?lichtArt(o.ids,t):'normal';
   if(markiert||la==='wild'){const h=halo(o.sp,markiert?'#ffd54a':(o.A?o.A.A.licht:NEON.pink));const p=reduziert?.6:la==='wild'?(Math.sin(t*22)>0?.95:.35):.55+.35*Math.sin(t*5);
    c.globalCompositeOperation='lighter';c.globalAlpha=p*o.alpha;c.drawImage(h.c,o.ax+h.x0,o.aY+h.Y0,h.b,h.h);c.globalCompositeOperation='source-over'}
   c.globalAlpha=o.alpha;c.drawImage(bild(o.sp,fein),o.ax+o.sp.x0,o.aY+o.sp.Y0,o.sp.b,o.sp.h);
   if(o.dyn){try{o.dyn(c,t,o)}catch(e){}}
   if(markiert){c.globalCompositeOperation='lighter';c.globalAlpha=(.12+.1*Math.sin(t*5))*o.alpha;c.drawImage(bild(o.sp,fein),o.ax+o.sp.x0,o.aY+o.sp.Y0,o.sp.b,o.sp.h);c.globalCompositeOperation='source-over'}
   c.globalAlpha=1}
  /* Säulen-Neonringe glühen */
  c.globalCompositeOperation='lighter';
  if(!pause)for(const r of saeulenRinge){if(!sicht(r.x-1,r.Y-.5,2,1))continue;c.globalAlpha=(schluss&&!reduziert)?(Math.floor(t*4+r.ph)%2?.8:.25):.45+(reduziert?0:.15*Math.sin(t*1.7+r.ph));c.drawImage(glut(schluss?NEON.rot:NEON.pink),r.x-.8,r.Y-.35,1.6,.7)}
  /* Lichtkegel */
  for(const k of kegel){const la=lichtArt(k.ids||[],t);const H6=5.5*HZ;const fy=k.y*TILT;const w=k.r*2,hh=H6+k.r*TILT*.4;
   if(!sicht(k.x-k.r,fy-H6,w,hh+1))continue;
   let col=k.col,a=k.gross?.22:.16;
   if(la==='wild'){col=Math.floor(t*12)%2?'#ffffff':k.col;a=.38}
   else if(la==='aus')a=.03;
   else if(schluss&&!reduziert){col=Math.floor(t*3+k.x)%2?NEON.rot:NEON.gold;a=.24}
   else if(pause)a=.06;
   else if(!reduziert)a*=.88+.12*Math.sin(t*1.3+k.x);
   c.globalAlpha=a;const sp=kegelSprite(col);const sx=k.lang?w:w*1.05;c.drawImage(sp,k.x-sx/2,fy-H6,sx,hh+(k.lang?k.lang*TILT:0))}
  /* schwebende Lichtpartikel */
  if(motes.length&&!pause){for(const m of motes){m.z+=m.vz*dt;if(m.z>4.2){m.z=.3}const X=m.x+Math.sin(t*.4+m.ph)*.4,Y=m.y*TILT-m.z*HZ;if(!sicht(X-.2,Y-.2,.4,.4))continue;
   c.globalAlpha=.35+.35*Math.sin(t*2+m.ph*3);c.drawImage(punkt(m.col),X-m.gr,Y-m.gr,m.gr*2,m.gr*2)}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  /* Effekt-Teilchen */
  zeichneTeile(c,t);
  /* ---------- Bildschirmraum ---------- */
  c.setTransform(dpr,0,0,dpr,0,0);
  if(!vignette)vignetteBauen();c.drawImage(vignette,0,0,W,H);
  if(pause){c.fillStyle='rgba(4,0,12,.38)';c.fillRect(0,0,W,H)}
  if(schluss){const p=reduziert?.5:.5+.5*Math.sin(t*6);const g=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.72);g.addColorStop(0,'rgba(255,30,60,0)');g.addColorStop(1,`rgba(255,30,60,${.18+.17*p})`);c.fillStyle=g;c.fillRect(0,0,W,H)}
  const zuS=(X,Y)=>({x:(X-cam.x)*s+W/2,y:(Y-cam.y)*s+H/2});
  /* Schild über der markierten Station */
  if(mS){const o=objekte.find(q=>q.ids&&q.ids.indexOf(markId)>=0);if(o&&o.top){const p=zuS(o.top.x,o.top.Y);const hop=reduziert?0:Math.abs(Math.sin(t*3.2))*7;const r=17*SF;
   const e=SPIEL_EMOJI[mS.spiel]||'⭐';c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(p.x,p.y-hop+3,r,0,7);c.fill();
   const g=c.createLinearGradient(0,p.y-hop-r,0,p.y-hop+r);g.addColorStop(0,'#fff0a8');g.addColorStop(1,'#e0a10f');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y-hop,r,0,7);c.fill();
   c.beginPath();c.moveTo(p.x-7,p.y-hop+r-3);c.lineTo(p.x,p.y-hop+r+8);c.lineTo(p.x+7,p.y-hop+r-3);c.closePath();c.fill();
   c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y-hop,r,0,7);c.stroke();
   const es=emojiSprite(e,64);c.drawImage(es,p.x-r*.95,p.y-hop-r*.95,r*1.9,r*1.9)}}
  /* Namen, „spielt gerade“-Abzeichen, Blasen */
  const nk=ueber&&!TV?.82:1;
  const sortiert=liste.filter(o=>o.istFig);
  for(const f of sortiert){if(f.sx===undefined)continue;const p=zuS(f.sx,f.sY);
   if(!f.schild)schildSprite(f);const w=f.schildW*nk,h=f.schildH*nk;c.drawImage(f.schild,p.x-w/2,p.y-h,w,h);
   if(f.tun&&STA[f.tun]){const e=SPIEL_EMOJI[STA[f.tun].spiel]||'⭐';const es=emojiSprite(e,48);const r=11*SF*nk;const hop=reduziert?0:Math.sin(t*6+f.ph)*1.5;
    c.fillStyle='rgba(14,8,30,.9)';c.beginPath();c.arc(p.x+w/2+r*.3,p.y-h/2+hop,r,0,7);c.fill();c.strokeStyle=f.farbe;c.lineWidth=1.5;c.stroke();c.drawImage(es,p.x+w/2+r*.3-r*.85,p.y-h/2+hop-r*.85,r*1.7,r*1.7)}
   if(f.blase){const b=f.blase;const k=(perf()-b.t0)/(b.bis-b.t0);const sc=ausZurueck(klemm((perf()-b.t0)/260,0,1))*nk;const a=k>.85?(1-k)/.15:1;
    c.globalAlpha=a;const bw=b.sp.w*sc,bh=b.sp.h*sc;c.drawImage(b.sp.c,p.x-bw/2,p.y-h-bh-2-k*6,bw,bh);c.globalAlpha=1}}
  /* große Effekt-Texte */
  for(let i=textFx.length-1;i>=0;i--){const e=textFx[i];const k=(perf()-e.t0)/e.dauer;if(k>=1){textFx.splice(i,1);continue}
   if(!e.sp)e.sp=effektTextSprite(e.text,e.col,e.gr*SF);const p=zuS(e.x,e.y*TILT-e.z*HZ);const sc=ausZurueck(klemm(k*5,0,1))*(1+k*.08);const a=k>.8?(1-k)/.2:1;
   c.globalAlpha=a;const w=e.sp.w*sc,h=e.sp.h*sc;c.drawImage(e.sp.c,klemm(p.x-w/2,4,W-w-4),p.y-h/2-k*18,w,h);c.globalAlpha=1}
  if(blitz){const k=(perf()-blitz.t0)/blitz.dauer;if(k>=1)blitz=null;else{c.globalAlpha=blitz.a*(1-k);c.fillStyle=blitz.col;c.fillRect(0,0,W,H);c.globalAlpha=1}}
 }
 const tintCache=new WeakMap();
 function tint(sp,col){const k=col;let m=tintCache.get(sp);if(!m){m={};tintCache.set(sp,m)}if(m[k])return m[k];
  const c=neuCanvas(sp.width,sp.height);const x=c.getContext('2d');x.drawImage(sp,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);
  x.globalCompositeOperation='destination-in';x.drawImage(sp,0,0);return m[k]=c}
 function effektTextSprite(text,col,px){
  const m=document.createElement('canvas').getContext('2d');m.font=`${px}px ${SCHRIFT}`;const w=Math.ceil(m.measureText(text).width+px*.9),h=Math.ceil(px*1.7);
  const c=neuCanvas(w*dpr,h*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);x.font=`${px}px ${SCHRIFT}`;x.textAlign='center';x.textBaseline='middle';
  x.lineJoin='round';x.lineWidth=px*.28;x.strokeStyle='#3a1500';x.strokeText(text,w/2,h/2+px*.06);
  const g=x.createLinearGradient(0,h/2-px/2,0,h/2+px/2);g.addColorStop(0,'#fffbe0');g.addColorStop(.45,col);g.addColorStop(1,farbe(col,-.35));
  x.shadowColor=col;x.shadowBlur=px*.5;x.fillStyle=g;x.fillText(text,w/2,h/2);x.shadowBlur=0;x.fillText(text,w/2,h/2);
  return{c,w,h};
 }

 /* ======================================================================
    MINI-KARTE
    ====================================================================== */
 function miniKarte(el){
  if(mini){try{mini.c.remove()}catch(e){}mini=null}
  if(!el)return;
  const c=document.createElement('canvas');c.style.cssText='display:block;width:100%;height:100%';el.appendChild(c);
  mini={el,c,stat:null,w:0,h:0,t:0};
 }
 function miniStatisch(){
  const r=mini.el.getBoundingClientRect();const w=Math.max(20,Math.round(r.width)),h=Math.max(20,Math.round(r.height));
  if(mini.stat&&mini.w===w&&mini.h===h)return;
  mini.w=w;mini.h=h;mini.c.width=Math.round(w*dpr);mini.c.height=Math.round(h*dpr);
  const sc=Math.min((w-8)/K.breite,(h-8)/K.hoehe);const ox=(w-K.breite*sc)/2,oy=(h-K.hoehe*sc)/2;mini.sc=sc;mini.ox=ox;mini.oy=oy;
  const st=neuCanvas(w*dpr,h*dpr);const x=st.getContext('2d');x.scale(dpr,dpr);
  x.fillStyle='rgba(10,4,20,.88)';rundRechteck(x,0,0,w,h,8);x.fill();
  x.save();x.translate(ox,oy);x.scale(sc,sc);
  x.fillStyle='#2a0a25';x.fillRect(0,0,K.breite,K.hoehe);
  const ZF={automaten:'#3a0c30',kugelfall:'#0c2440',bar:'#3a2214',kessel:'#24081e',tische:'#170d36',eingang:'#2b2238'};
  for(const b of K.bereiche){x.fillStyle=ZF[b.art]||'#2a0a25';if(b.art==='kessel'){x.beginPath();x.arc(b.x+b.b/2,b.y+b.h/2,Math.min(b.b,b.h)/2,0,7);x.fill()}else x.fillRect(b.x,b.y,b.b,b.h)}
  for(const o of K.hindernisse){x.fillStyle='#6b5a86';
   if(o.form==='rund'){x.beginPath();x.arc(o.x+o.b/2,o.y+o.h/2,Math.min(o.b,o.h)/2,0,7);x.fill()}
   else if(o.form==='halbrund'){x.beginPath();x.arc(o.x+o.b/2,o.y,o.b/2,0,Math.PI);x.closePath();x.fill()}
   else x.fillRect(o.x,o.y,o.b,o.h)}
  for(const s of K.stationen){if(s.spiel==='roulette'||s.spiel==='blackjack')continue;x.fillStyle=s.spiel==='automat'?(AUTOMAT_THEMEN[s.thema]||{}).rand||'#ffd23f':NEON.tuerkis;x.fillRect(s.x,s.y,s.b,s.h)}
  for(const s of K.stationen)if(s.spiel==='roulette'&&s.sitz===0){x.fillStyle='#1a8a4a';x.beginPath();x.arc(s.x+s.b/2,s.y+s.h/2,s.b/2,0,7);x.fill()}
  for(const s of K.stationen)if(s.spiel==='blackjack'&&s.sitz===0){x.fillStyle='#1a8a4a';x.beginPath();x.arc(s.x+s.b/2,s.y,s.b/2,0,Math.PI);x.closePath();x.fill()}
  x.strokeStyle='rgba(255,197,61,.7)';x.lineWidth=.3;x.strokeRect(0,0,K.breite,K.hoehe);
  x.restore();
  /* Symbole je Gruppe */
  const grp={};for(const s of K.stationen){const g=s.tisch||(s.spiel==='automat'?'reihe'+s.reihe:s.id);(grp[g]=grp[g]||[]).push(s)}
  const es=Math.max(10,Math.min(16,sc*2.2));
  for(const g in grp){const L=grp[g];let cx=0,cy=0;for(const s of L){cx+=s.x+s.b/2;cy+=s.y+s.h/2}cx/=L.length;cy/=L.length;if(L[0].spiel==='blackjack')cy=L[0].y+.6;
   const e=SPIEL_EMOJI[L[0].spiel];if(!e)continue;const sp=emojiSprite(e,48);x.drawImage(sp,ox+cx*sc-es*.65,oy+cy*sc-es*.65,es*1.3,es*1.3)}
  for(const d of K.deko)if(d.art==='bar'){const sp=emojiSprite('🍸',48);x.drawImage(sp,ox+(d.x+d.b/2)*sc-es*.6,oy+(d.y+d.h/2)*sc-es*.6,es*1.2,es*1.2)}
  mini.stat=st;
 }
 function zeichneMini(t){
  if(!mini)return;if(t-mini.t<120)return;mini.t=t;
  miniStatisch();const x=mini.c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,mini.c.width,mini.c.height);x.drawImage(mini.stat,0,0);
  x.setTransform(dpr,0,0,dpr,0,0);const sc=mini.sc,ox=mini.ox,oy=mini.oy;
  if(markId&&STA[markId]){const s=STA[markId];x.strokeStyle='#ffd23f';x.lineWidth=1.5;x.beginPath();x.arc(ox+s.platz.x*sc,oy+s.platz.y*sc,4+Math.sin(t/150)*1.2,0,7);x.stroke()}
  let me=null;
  for(const u in figs){const f=figs[u];if(!f.da)continue;if(f.ich){me=f;continue}x.fillStyle=f.farbe;x.strokeStyle='rgba(0,0,0,.7)';x.lineWidth=1;x.beginPath();x.arc(ox+f.x*sc,oy+f.y*sc,3,0,7);x.fill();x.stroke()}
  if(me){const px=ox+me.x*sc,py=oy+me.y*sc;x.fillStyle='rgba(255,197,61,.35)';x.beginPath();x.arc(px,py,6+Math.sin(t/180)*1.5,0,7);x.fill();x.fillStyle='#ffc53d';x.strokeStyle='#fff';x.lineWidth=1.6;x.beginPath();x.arc(px,py,3.8,0,7);x.fill();x.stroke()}
  if(!ueber&&me){const s=cam.s;x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1;x.strokeRect(ox+VX0*sc,oy+(VY0/TILT)*sc,(VX1-VX0)*sc,((VY1-VY0)/TILT)*sc)}
 }

 /* ======================================================================
    SCHLEIFE
    ====================================================================== */
 function bildSchleife(ts){
  if(gestoppt)return;raf=requestAnimationFrame(bildSchleife);
  const dt=tLetzt?klemm((ts-tLetzt)/1000,0,.1):1/60;tLetzt=ts;
  fpsN++;if(ts-fpsT>=1000){fpsWert=Math.round(fpsN*1000/(ts-fpsT));fpsN=0;fpsT=ts}
  if(opt.proFrame){try{opt.proFrame(dt,jetzt())}catch(e){if(root.console)console.error(e)}}
  tickFiguren(dt);tickTeile(dt);
  zeichne(dt);
  zeichneMini(ts);
 }

 /* Start */
 groesse();
 if(typeof ResizeObserver!=='undefined'){ro=new ResizeObserver(()=>{if(!gestoppt)groesse()});ro.observe(cv)}
 else if(root.addEventListener)root.addEventListener('resize',groesse);
 try{if(root.document&&document.fonts&&document.fonts.status!=='loaded'){document.fonts.ready.then(()=>{if(gestoppt||schriftenFertig)return;schriftenFertig=true;PXM=0;groesse()})}}catch(e){}
 raf=requestAnimationFrame(bildSchleife);

 return{
  setzeSpieler,ich,lage,
  blase(uid,text,ms){const f=figs[uid];if(!f||!text)return;const t=perf();f.blase={sp:blasenSprite(String(text)),t0:t,bis:t+(ms||FX.blaseMs)}},
  effekt,
  markiere(id){const n=id&&STA[id]?id:null;if(n!==markId){markId=n;markSeit=perf()}},
  rundenLicht(art){rLicht=(art==='schluss'||art==='pause')?art:'normal';rLichtSeit=perf()},
  uebersicht(an){ueber=an===undefined?!ueber:!!an;for(const u in figs)figs[u].schild=null},
  miniKarte,groesse,
  stationsLicht(id,art,ms){if(!STA[id])return;stLicht[id]={art:art||'wild',bis:perf()+(ms||1500)}},
  fps:()=>fpsWert,
  kamera:()=>({x:cam.x,y:cam.y,s:cam.s,pxm:PXM,dpr}),
  jetzt,
  stopp(){gestoppt=true;cancelAnimationFrame(raf);if(ro)ro.disconnect();else if(root.removeEventListener)root.removeEventListener('resize',groesse);miniKarte(null)}
 };
}

const CCGrafik={neu,TILT,HZ,FARBEN,AUTOMAT_THEMEN,SPIEL_EMOJI,FX};
if(typeof module!=='undefined'&&module.exports)module.exports=CCGrafik;else root.CCGrafik=CCGrafik;
})(this);
