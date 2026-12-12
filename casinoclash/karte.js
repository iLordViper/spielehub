/* ==========================================================================
   CASINOCLASH · KARTE (karte.js)  →  CCKarte
   --------------------------------------------------------------------------
   Der Grundriss des Neon-Casinos als reine Daten + alles, was man zum Laufen
   braucht: Kollision (frei), Laufen mit Gleiten an Hindernissen (bewegen),
   Stationen in Reichweite (naheStation) und Wege für Bots (weg, Gitter-A*).
   Kein DOM, kein Zufall, kein Firebase – läuft genauso in Node (karte.test.js).

   KOORDINATEN
     Meter. x nach rechts, y nach unten. (0,0) = linke obere Ecke = hinten links
     (dort ist die Rückwand mit den Neonschildern), unten (y = hoehe) ist der Eingang.
     Die Grafik (grafik.js) zeigt das schräg von vorne-oben (2,5D) – davon weiß
     diese Datei nichts.

   API  (Vertrag: docs/casinoclash-schnittstellen.md Abschnitt 2)
     CCKarte.KARTE                       die Start-Karte (siehe unten „AUFBAU“)
     CCKarte.TEMPO                       m/s bei vollem Joystick (7 → Ecke→Ecke ≈ 5,3 s)
     CCKarte.FIGUR_R                     Radius der Figur für die Kollision (m)
     CCKarte.frei(x, y, r?)              → bool  Figur (Radius r, Standard FIGUR_R) passt hin
     CCKarte.bewegen(pos, richtung, dt)  → {x, y}  richtung {x,y} Länge 0…1, dt in s.
                                           Gleitet an Hindernissen entlang (Herausdrücken
                                           entlang der Normalen), verlässt nie die Karte.
                                           Steht pos selbst im Hindernis, wird zuerst auf den
                                           nächsten freien Punkt geschoben.
     CCKarte.naheStation(x, y)           → station | null  (nächster platz innerhalb radius)
     CCKarte.station(id)                 → station | null
     CCKarte.weg(von, nach)              → [{x,y}, …]  Wegpunkte (ohne von, letzter = nach),
                                           [] wenn unmöglich. Gitter-A* (ZELLE m) mit etwas
                                           Sicherheitsabstand, danach geglättet (Sichtlinie).
     CCKarte.stationenFuer(spiel)        → [station]
     ZUSÄTZLICH (nicht im Vertrag nötig, aber praktisch):
     CCKarte.startPunkt(i)               → {x,y}  freier Platz Nr. i rund um den Eingang
                                           („leicht verteilt“ – Figur 0, 1, 2 … stehen nebeneinander)
     CCKarte.naechsterFreier(x, y)       → {x,y}  nächster freier Punkt (für kaputte Positionen)
     CCKarte.fuer(K)                     → dieselbe API für eine ANDERE Karte K (zweites Casino)
     CCKarte.abstand(o, x, y)            → vorzeichenbehafteter Abstand Punkt↔Hindernis o (m)

   AUFBAU EINER KARTE (Felder wie im Vertrag, plus optionale Zusätze)
     breite, hoehe, start{x,y}
     hindernisse [{x,y,b,h, form?}]      form: fehlt = Rechteck · 'rund' = Kreis im Rechteck
                                         (Durchmesser = min(b,h)) · 'halbrund' = Halbkreis mit
                                         gerader Kante OBEN bei y, Radius b/2, Rundung nach unten
                                         (h sollte b/2 sein). ZUSATZ zum Vertrag (abwärtskompatibel).
     bereiche [{id,name,x,y,b,h,art}]    Bodenzonen für die Grafik
     stationen [{id,spiel,name,thema?,tisch?,sitz?,form?,x,y,b,h,platz{x,y},radius}]
                                         tisch = gemeinsame Kennung aller Plätze eines Tisches
                                         ('blackjack-1', 'roulette'); sitz = 0…n-1. Alle Plätze
                                         eines Tisches haben dasselbe Möbel-Rechteck (x,y,b,h).
     deko [{art,x,y,…}]                  nur Grafik. Blockiert nur, wenn ein passendes Rechteck
                                         auch in hindernisse steht (Feld blockiert:true als Hinweis).

   DIE START-KARTE „Neon-Palast“ (22 × 30 m)
       y=0   ┌──────── Rückwand mit Neonschildern ─────────┐
             │ 🎰🎰🎰 Fruchtgold       [CASINO]   🔻    🔻     │  Kugelfall-Wände
             │ 🎰🎰🎰 Goldrausch                       ┌Bar┐ │
             │ 🎰🎰🎰 Sternenfahrt                     │   │ │
             │   ▪              (🎡 Roulette)      ▪  └───┘ │  ▪ = Säulen
             │   ▪                                 ▪       │
             │   🃏 Blackjack 1               🃏 Blackjack 2 │
             │ [Kasse]          ┃Eingang┃        Lounge   │
       y=30  └──────────────────┘       └─────────────────┘
     Stations-ids:
       automat-1 … automat-3   thema 'frucht'  (obere Reihe, an der Rückwand)
       automat-4 … automat-6   thema 'gold'    (mittlere Reihe)
       automat-7 … automat-9   thema 'weltall' (untere Reihe)
       blackjack-1a … blackjack-1e   Tisch links  (tisch 'blackjack-1', 5 Plätze)
       blackjack-2a … blackjack-2e   Tisch rechts (tisch 'blackjack-2', 5 Plätze)
       roulette-1 … roulette-8       Plätze rund um den Kessel (tisch 'roulette')
       kugelfall-1, kugelfall-2      Plinko-Wände oben rechts
     Bar (rechts) ist Deko + Hindernis; die Bar-Station kommt in Abschnitt B.

   SO FÜGST DU EINE NEUE STATION HINZU (Beispiel: Würfeltisch)
     1. In baueStartKarte() Möbel-Rechteck mit H(x,y,b,h,{form}) als Hindernis anlegen.
     2. stationen.push({id:'wuerfel-1', spiel:'wuerfel', name:'Würfeltisch', x,y,b,h,
        platz:{x,y}, radius:1.3}) – platz muss frei sein (≥ FIGUR_R vom Möbel weg) und
        ≥ 1 m von anderen Plätzen; für mehrere Plätze an einem Tisch: tisch/sitz setzen.
     3. node casinoclash/karte.test.js – prüft Erreichbarkeit, Abstände, Überlappungen.
     4. In grafik.js ein Möbel-Aussehen für das neue spiel ergänzen (dort „So fügst du …“).
   SO FÜGST DU DEKO HINZU
     deko.push({art:'pflanze', x, y}) – soll sie blockieren, zusätzlich H(...) mit
     passendem Rechteck (für Rundes form:'rund'). Aussehen: grafik.js → DEKO.
   SO BAUST DU EIN ZWEITES CASINO
     Eigene Funktion wie baueStartKarte() schreiben, dann const K2=CCKarte.fuer(karte2) –
     K2 hat frei/bewegen/weg/… für diese Karte. Die Grafik bekommt {karte:karte2}.
   ========================================================================== */
(function(root){
'use strict';

const TEMPO=7.0;          // m/s bei vollem Joystick
const FIGUR_R=0.35;       // Radius der Figur (m)
const ZELLE=0.25;         // Gitter für weg() (m)
const RAND_WEG=0.12;      // zusätzlicher Abstand, den Bot-Wege zu Möbeln halten (m)
const SCHRITT=0.1;        // größte Teilstrecke je Kollisionsprüfung in bewegen() (m)
const EPS=1e-6;

const klemm=(v,a,b)=>v<a?a:v>b?b:v;

/* ======================================================================
   DIE START-KARTE
   ====================================================================== */
function baueStartKarte(){
 const K={id:'neonpalast',name:'Neon-Palast',breite:22,hoehe:30,start:{x:11,y:26.6},
  hindernisse:[],bereiche:[],stationen:[],deko:[]};
 const H=(x,y,b,h,form)=>{const o={x,y,b,h};if(form)o.form=form;K.hindernisse.push(o);return o};
 const r2=v=>Math.round(v*100)/100;

 /* --- Bodenzonen (nur Grafik) --- */
 K.bereiche.push(
  {id:'halle',name:'Automaten-Halle',x:0,y:0,b:10.6,h:11.3,art:'automaten'},
  {id:'kugelwand',name:'Kugelfall',x:11.4,y:0,b:8.6,h:4.0,art:'kugelfall'},
  {id:'bar',name:'Bar',x:16.4,y:4.4,b:5.6,h:9.4,art:'bar'},
  {id:'kessel',name:'Großer Kessel',x:6.2,y:11.3,b:9.6,h:7.4,art:'kessel'},
  {id:'tische',name:'Tische',x:0,y:18.7,b:22,h:6.4,art:'tische'},
  {id:'eingang',name:'Eingang',x:0,y:25.4,b:22,h:4.6,art:'eingang'}
 );

 /* --- Spielautomaten: 3 Reihen à 3, jede Reihe ein Thema --- */
 const THEMEN=[['frucht','Fruchtgold'],['gold','Goldrausch'],['weltall','Sternenfahrt']];
 const REIHE_Y=[0.35,4.35,8.35],SPALTE_X=[1.0,3.7,6.4],AB=1.6,AH=1.0;
 let n=0;
 THEMEN.forEach(([thema,name],r)=>{SPALTE_X.forEach((x,s)=>{n++;const y=REIHE_Y[r];H(x,y,AB,AH);
  K.stationen.push({id:'automat-'+n,spiel:'automat',name:name+' '+(s+1),thema,reihe:r,x,y,b:AB,h:AH,
   platz:{x:r2(x+AB/2),y:r2(y+AH+0.75)},radius:1.4})})});

 /* --- Kugelfall-Wände (Plinko) an der Rückwand rechts --- */
 [12.4,16.4].forEach((x,i)=>{const y=0.3,b=2.6,h=0.9;H(x,y,b,h);
  K.stationen.push({id:'kugelfall-'+(i+1),spiel:'kugelfall',name:'Kugelfall '+(i+1),x,y,b,h,
   platz:{x:r2(x+b/2),y:r2(y+h+0.75)},radius:1.4})});

 /* --- Roulette: ein großer Kessel in der Mitte, 8 Plätze ringsum --- */
 {const cx=11,cy=14.6,R=2.1,x=cx-R,y=cy-R,b=2*R,h=2*R;H(x,y,b,h,'rund');
  const RS=R+0.75;
  for(let k=0;k<8;k++){const a=(22.5+45*k)*Math.PI/180;
   K.stationen.push({id:'roulette-'+(k+1),spiel:'roulette',name:'Roulette · Platz '+(k+1),tisch:'roulette',sitz:k,form:'rund',
    x,y,b,h,platz:{x:r2(cx+Math.cos(a)*RS),y:r2(cy+Math.sin(a)*RS)},radius:1.25})}}

 /* --- Blackjack: zwei halbrunde Tische, je 5 Plätze an der Rundung, Geber hinten --- */
 [[5.2,'1','links'],[16.8,'2','rechts']].forEach(([cx,nr,seite])=>{
  const cy=20.6,R=1.8,x=cx-R,y=cy,b=2*R,h=R;H(x,y,b,h,'halbrund');
  H(cx-1.1,cy-1.05,2.2,0.95);                                   // Geber-Pult hinter der geraden Kante
  K.deko.push({art:'geber',x:cx,y:cy-0.55,tisch:'blackjack-'+nr,blockiert:true});
  const RS=R+0.7,W=[165,127.5,90,52.5,15];                      // Plätze von links nach rechts
  W.forEach((w,i)=>{const a=w*Math.PI/180;
   K.stationen.push({id:'blackjack-'+nr+'abcde'[i],spiel:'blackjack',name:'Blackjack '+seite+' · Platz '+(i+1),
    tisch:'blackjack-'+nr,sitz:i,form:'halbrund',x,y,b,h,platz:{x:r2(cx+Math.cos(a)*RS),y:r2(cy+Math.sin(a)*RS)},radius:1.0})});
 });

 /* --- Bar (Deko + Hindernis, Station folgt in Abschnitt B) --- */
 H(19.3,5.0,2.7,7.5);
 K.deko.push({art:'bar',x:19.3,y:5.0,b:2.7,h:7.5,blockiert:true});
 [6.1,7.4,8.7,10.0,11.3].forEach(y=>K.deko.push({art:'hocker',x:18.75,y}));

 /* --- Säulen um den Kessel --- */
 [[5.9,11.7],[16.1,11.7],[6.2,17.8],[15.8,17.8]].forEach(([x,y])=>{H(x-0.45,y-0.45,0.9,0.9,'rund');K.deko.push({art:'saeule',x,y,blockiert:true})});

 /* --- Pflanzen --- */
 [[21.55,0.5],[9.75,0.95],[0.85,12.3],[21.1,14.4],[0.85,25.9],[21.1,25.9],[7.0,29.1],[15.0,29.1]].forEach(([x,y])=>{
  H(x-0.42,y-0.42,0.84,0.84,'rund');K.deko.push({art:'pflanze',x,y,blockiert:true})});

 /* --- Eingang: Kassenschalter, Absperrkordeln, Lounge --- */
 H(0,27.4,3.6,2.6);K.deko.push({art:'kasse',x:0,y:27.4,b:3.6,h:2.6,blockiert:true});
 H(9.0,28.2,0.3,1.8);H(12.7,28.2,0.3,1.8);
 K.deko.push({art:'kordel',x:9.15,y:28.2,h:1.8,blockiert:true},{art:'kordel',x:12.85,y:28.2,h:1.8,blockiert:true});
 H(18.2,27.0,1.8,1.8,'rund');K.deko.push({art:'lounge',x:19.1,y:27.9,blockiert:true});

 /* --- Wand-Deko (Rückwand, blockiert nicht) --- */
 K.deko.push(
  {art:'neonschild',wand:true,x:11.0,y:0,text:'CASINO',farbe:'#ff3ea5',gross:1.25},
  {art:'neonschild',wand:true,x:4.6,y:0,text:'JACKPOT',farbe:'#ffc53d',gross:0.8},
  {art:'neonschild',wand:true,x:17.7,y:0,text:'KUGELFALL',farbe:'#00e5ff',gross:0.7},
  {art:'teppichlaeufer',x:9.6,y:18.6,b:2.8,h:11.4}
 );
 return K;
}

/* ======================================================================
   GEOMETRIE
   ====================================================================== */
/* Vorzeichenbehafteter Abstand Punkt→Hindernis (negativ = drinnen) und Normale nach außen.
   Ergebnis in out = {d, nx, ny}. */
function sd(o,x,y,out){
 if(o.form==='rund'){
  const R=Math.min(o.b,o.h)/2,cx=o.x+o.b/2,cy=o.y+o.h/2;const vx=x-cx,vy=y-cy;const L=Math.hypot(vx,vy);
  out.d=L-R;if(L>1e-9){out.nx=vx/L;out.ny=vy/L}else{out.nx=0;out.ny=1}return out;
 }
 if(o.form==='halbrund'){
  const R=o.b/2,cx=o.x+R,cy=o.y;
  if(y<cy){const qx=klemm(x,cx-R,cx+R);const vx=x-qx,vy=y-cy;const L=Math.hypot(vx,vy);out.d=L;
   if(L>1e-9){out.nx=vx/L;out.ny=vy/L}else{out.nx=0;out.ny=-1}return out}
  const vx=x-cx,vy=y-cy;const L=Math.hypot(vx,vy);
  if(L>=R){out.d=L-R;out.nx=vx/L;out.ny=vy/L;return out}
  const zuBogen=R-L,zuKante=y-cy;                                   // drinnen: kürzester Weg hinaus
  if(zuKante<zuBogen){out.d=-zuKante;out.nx=0;out.ny=-1}
  else{out.d=-zuBogen;if(L>1e-9){out.nx=vx/L;out.ny=vy/L}else{out.nx=0;out.ny=1}}
  return out;
 }
 const qx=klemm(x,o.x,o.x+o.b),qy=klemm(y,o.y,o.y+o.h);
 if(qx!==x||qy!==y){const vx=x-qx,vy=y-qy;const L=Math.hypot(vx,vy);out.d=L;out.nx=vx/L;out.ny=vy/L;return out}
 const l=x-o.x,r=o.x+o.b-x,t=y-o.y,u=o.y+o.h-y;const m=Math.min(l,r,t,u);out.d=-m;
 if(m===l){out.nx=-1;out.ny=0}else if(m===r){out.nx=1;out.ny=0}else if(m===t){out.nx=0;out.ny=-1}else{out.nx=0;out.ny=1}
 return out;
}

/* ======================================================================
   API für eine Karte K
   ====================================================================== */
function fuer(K){
 const HI=K.hindernisse||[];const ST=K.stationen||[];
 const NACH_ID={};for(const s of ST)NACH_ID[s.id]=s;
 const tmp={d:0,nx:0,ny:0};
 const nahe=(o,x,y,r)=>!(x<o.x-r||x>o.x+o.b+r||y<o.y-r||y>o.y+o.h+r);

 function frei(x,y,r){
  if(r===undefined)r=FIGUR_R;
  if(!(x>=r-EPS&&x<=K.breite-r+EPS&&y>=r-EPS&&y<=K.hoehe-r+EPS))return false;
  for(let i=0;i<HI.length;i++){const o=HI[i];if(!nahe(o,x,y,r))continue;if(sd(o,x,y,tmp).d<r-1e-9)return false}
  return true;
 }
 /* Punkt aus Hindernissen und Rand herausdrücken (einige Runden, weil sich Hindernisse berühren können) */
 function loesen(x,y){
  const r=FIGUR_R;
  x=klemm(x,r,K.breite-r);y=klemm(y,r,K.hoehe-r);
  for(let it=0;it<5;it++){let bewegt=false;
   for(let i=0;i<HI.length;i++){const o=HI[i];if(!nahe(o,x,y,r))continue;sd(o,x,y,tmp);
    if(tmp.d<r){const k=r-tmp.d+EPS;x+=tmp.nx*k;y+=tmp.ny*k;bewegt=true}}
   x=klemm(x,r,K.breite-r);y=klemm(y,r,K.hoehe-r);
   if(!bewegt)break}
  return{x,y};
 }
 function naechsterFreier(x,y){
  x=Number(x);y=Number(y);if(!isFinite(x)||!isFinite(y)){x=K.start.x;y=K.start.y}
  const g=loesen(x,y);if(frei(g.x,g.y))return g;
  for(let ring=1;ring<=60;ring++){const rr=ring*0.1;const n=Math.max(8,Math.round(rr*40));let best=null,bd=1e9;
   for(let k=0;k<n;k++){const a=k/n*Math.PI*2;const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;if(frei(px,py)){const d=Math.hypot(px-x,py-y);if(d<bd){bd=d;best={x:px,y:py}}}}
   if(best)return best}
  return{x:K.start.x,y:K.start.y};
 }
 /* Ein Teilschritt. Das Herausdrücken darf nie weiter tragen als der Schritt selbst
    (sonst wäre man an runden Ecken minimal schneller als TEMPO). */
 function kappen(p,c,L){const dx=c.x-p.x,dy=c.y-p.y,d=Math.hypot(dx,dy);if(d<=L)return c;
  const k={x:p.x+dx*L/d,y:p.y+dy*L/d};return frei(k.x,k.y)?k:p}
 function schritt(p,dx,dy){
  const L=Math.hypot(dx,dy);
  let c=loesen(p.x+dx,p.y+dy);if(frei(c.x,c.y))return kappen(p,c,L);
  if(dx){c=loesen(p.x+dx,p.y);if(frei(c.x,c.y))return kappen(p,c,L)}
  if(dy){c=loesen(p.x,p.y+dy);if(frei(c.x,c.y))return kappen(p,c,L)}
  return p;
 }
 function bewegen(pos,richtung,dt){
  let p={x:Number(pos&&pos.x),y:Number(pos&&pos.y)};
  if(!frei(p.x,p.y))p=naechsterFreier(p.x,p.y);
  let rx=Number(richtung&&richtung.x)||0,ry=Number(richtung&&richtung.y)||0;
  const l=Math.hypot(rx,ry);dt=Number(dt)||0;
  if(!(l>1e-6)||!(dt>0))return p;
  if(l>1){rx/=l;ry/=l}
  const zeit=Math.min(dt,0.5);                          // Ruckler nach Tab-Wechsel nicht durch Wände tunneln lassen
  const sx=rx*TEMPO*zeit,sy=ry*TEMPO*zeit;const n=Math.max(1,Math.ceil(Math.hypot(sx,sy)/SCHRITT));
  for(let i=0;i<n;i++)p=schritt(p,sx/n,sy/n);
  return p;
 }
 function naheStation(x,y){
  let best=null,bd=1e9;
  for(const s of ST){const d=Math.hypot(s.platz.x-x,s.platz.y-y);if(d<=s.radius&&d<bd){bd=d;best=s}}
  return best;
 }
 const station=id=>NACH_ID[id]||null;
 const stationenFuer=spiel=>ST.filter(s=>s.spiel===spiel);

 /* ---------- Gitter-A* ---------- */
 const GX=Math.ceil(K.breite/ZELLE),GY=Math.ceil(K.hoehe/ZELLE);
 let gitter=null;
 /* Gitter: 2 = bequem frei (mit RAND_WEG Abstand), 1 = knapp frei (kostet KNAPP-fach), 0 = blockiert */
 const KNAPP=4;
 function baueGitter(){gitter=new Uint8Array(GX*GY);
  for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const x=(i+.5)*ZELLE,y=(j+.5)*ZELLE;
   gitter[j*GX+i]=frei(x,y,FIGUR_R+RAND_WEG)?2:frei(x,y,FIGUR_R+0.03)?1:0}}
 const zx=i=>(i+.5)*ZELLE,zy=j=>(j+.5)*ZELLE;
 /* nächste begehbare Zelle, die man von (x,y) aus in gerader Linie erreicht */
 function naechsteZelle(x,y){
  const ci=klemm(Math.floor(x/ZELLE),0,GX-1),cj=klemm(Math.floor(y/ZELLE),0,GY-1);
  for(let r=0;r<14;r++){const kand=[];
   for(let j=cj-r;j<=cj+r;j++)for(let i=ci-r;i<=ci+r;i++){
    if(i<0||j<0||i>=GX||j>=GY)continue;if(Math.max(Math.abs(i-ci),Math.abs(j-cj))!==r)continue;
    const c=j*GX+i;if(gitter[c])kand.push([Math.hypot(zx(i)-x,zy(j)-y)+(gitter[c]===1?0.3:0),c])}
   kand.sort((a,b)=>a[0]-b[0]);
   for(const k of kand)if(sicht(x,y,zx(k[1]%GX),zy((k[1]/GX)|0),FIGUR_R))return k[1]}
  return -1;
 }
 /* Sichtlinie: Strecke in kleinen Schritten prüfen */
 function sicht(ax,ay,bx,by,r){
  const L=Math.hypot(bx-ax,by-ay);const n=Math.max(1,Math.ceil(L/0.05));
  for(let k=0;k<=n;k++){const t=k/n;if(!frei(ax+(bx-ax)*t,ay+(by-ay)*t,r))return false}
  return true;
 }
 function weg(von,nach){
  if(!von||!nach)return[];
  if(!gitter)baueGitter();
  let a={x:Number(von.x),y:Number(von.y)},z={x:Number(nach.x),y:Number(nach.y)};
  if(!frei(a.x,a.y))a=naechsterFreier(a.x,a.y);
  if(!frei(z.x,z.y))z=naechsterFreier(z.x,z.y);
  if(sicht(a.x,a.y,z.x,z.y,FIGUR_R))return[{x:z.x,y:z.y}];
  const s=naechsteZelle(a.x,a.y),e=naechsteZelle(z.x,z.y);if(s<0||e<0)return[];
  /* A* mit Binärheap, 8 Nachbarn, keine Ecken abschneiden */
  const N=GX*GY;const g=new Float32Array(N).fill(1e9);const von_=new Int32Array(N).fill(-1);const zu=new Uint8Array(N);
  const heap=[];const fW=new Float32Array(N);
  const ex=e%GX,ey=(e/GX)|0;
  const h=(i)=>{const dx=Math.abs(i%GX-ex),dy=Math.abs(((i/GX)|0)-ey);return(Math.max(dx,dy)+0.41421356*Math.min(dx,dy))};
  const push=i=>{heap.push(i);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(fW[heap[p]]<=fW[heap[k]])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const top=heap[0];const last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;
   if(l<heap.length&&fW[heap[l]]<fW[heap[m]])m=l;if(r<heap.length&&fW[heap[r]]<fW[heap[m]])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
  g[s]=0;fW[s]=h(s);push(s);
  const NB=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41421356],[1,-1,1.41421356],[-1,1,1.41421356],[-1,-1,1.41421356]];
  let gefunden=false;
  while(heap.length){const c=pop();if(zu[c])continue;zu[c]=1;if(c===e){gefunden=true;break}
   const ci=c%GX,cj=(c/GX)|0;
   for(const [di,dj,w] of NB){const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GX||nj>=GY)continue;const nb=nj*GX+ni;if(!gitter[nb]||zu[nb])continue;
    if(di&&dj&&(!gitter[cj*GX+ni]||!gitter[nj*GX+ci]))continue;
    const ng=g[c]+w*(gitter[nb]===1?KNAPP:1);if(ng<g[nb]){g[nb]=ng;von_[nb]=c;fW[nb]=ng+h(nb);push(nb)}}}
  if(!gefunden)return[];
  const zellen=[];for(let c=e;c>=0;c=von_[c])zellen.push(c);zellen.reverse();
  const pkt=[a].concat(zellen.map(c=>({x:zx(c%GX),y:zy((c/GX)|0)})),[z]);
  /* Glätten: vom Anker aus den entferntesten Punkt mit freier Sichtlinie nehmen */
  const aus=[];let k=0;
  while(k<pkt.length-1){let best=k+1;
   for(let m=pkt.length-1;m>k+1;m--){const r=(k===0||m===pkt.length-1)?FIGUR_R:FIGUR_R+RAND_WEG*0.5;
    if(sicht(pkt[k].x,pkt[k].y,pkt[m].x,pkt[m].y,r)){best=m;break}}
   aus.push({x:Math.round(pkt[best].x*1000)/1000,y:Math.round(pkt[best].y*1000)/1000});k=best}
  aus[aus.length-1]={x:z.x,y:z.y};
  return aus;
 }
 /* Startplätze rund um den Eingang: Reihen nebeneinander, alle frei */
 const startListe=[];
 (function(){const S=K.start;const OF=[[0,0],[-0.9,0],[0.9,0],[-0.45,-0.85],[0.45,-0.85],[-1.35,-0.85],[1.35,-0.85],[-0.9,-1.7],[0,-1.7],[0.9,-1.7],[-1.8,0],[1.8,0]];
  for(const [dx,dy] of OF){const x=S.x+dx,y=S.y+dy;if(frei(x,y))startListe.push({x,y})}
  if(!startListe.length)startListe.push(naechsterFreier(S.x,S.y))})();
 const startPunkt=i=>{const p=startListe[((i|0)%startListe.length+startListe.length)%startListe.length];return{x:p.x,y:p.y}};

 return{KARTE:K,TEMPO,FIGUR_R,ZELLE,frei,bewegen,naheStation,station,weg,stationenFuer,startPunkt,naechsterFreier,
  abstand:(o,x,y)=>sd(o,x,y,{d:0,nx:0,ny:0}).d};
}

const CCKarte=fuer(baueStartKarte());
CCKarte.fuer=fuer;
CCKarte.baueStartKarte=baueStartKarte;

if(typeof module!=='undefined'&&module.exports)module.exports=CCKarte;else root.CCKarte=CCKarte;
})(this);
