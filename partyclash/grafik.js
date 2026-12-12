/* ==========================================================================
   PARTYCLASH · BRETT-GRAFIK (grafik.js)
   --------------------------------------------------------------------------
   Zeichnet das Spielbrett auf ein <canvas>: Meer mit Wellen, Insel aus dem
   Umriss (Strand, Gras, Klippe), Wege mit dezenten Pfeilen, runde Felder in
   Typfarbe mit Symbol, Pokal, Fallen, Sperren, alle Deko-Arten, Figuren
   (Hub-Avatare auf Spielsteinen mit Namen) und Effekte (Würfel, Hüpfer,
   Taler-Zahlen, Konfetti, Glücksrad, Wackeln, Pokal-Glanz).
   Leichte 2.5D-Draufsicht: y wird mit TILT gestaucht, Dinge stehen „aufrecht“.

   Kein Firebase, keine Spielregeln: index.html gibt den Spielstand S und die
   Ereignisse aus PCLogik herein. Ereignisse werden über eine WARTESCHLANGE
   nacheinander abgespielt (Dauer je Ereignis aus PCLeiter.DAUER – dieselben
   Werte, mit denen die Spielleitung rechnet), mit ueberspringen().
   Lädt auch in Node (für den Rauchtest), zeichnet dort aber nichts.

   BENUTZUNG
     const G = PCGrafik.neu(canvas, {brett:'partyinsel', ich:uid,
                 ton(name), vibrieren(ms), bei(ereignis, sofort), feldInfo(feld),
                 tv:true|false  – TV-Ansicht: mehr Brett im Bild, größere Schrift});
     G.setzeSpieler([{uid, name, avatar}])   Figuren (Avatar als Bild vorgerendert)
     G.setzeStand(S)                         alles sofort auf den Stand S setzen
     G.abspielen(ereignisse)                 an die Warteschlange hängen
     G.ueberspringen()  G.laeuft()  G.restDauer()  G.beiLeer(fn)
     G.wegWahl(optionen|null, fn)            Pfeile an der Kreuzung, Antippen → fn(feldId)
     G.feldWahl(optionen|null, fn)           Felder markieren (Falle), Antippen → fn(feldId)
     G.ganzesBrett()  G.folgen(uid?)  G.modus()  ('folge' | 'frei' | 'ganz')
     G.pausieren(an)  G.groesse()  G.konfetti(n)  G.zerstoeren()
   Finger: ziehen = verschieben, zwei Finger = zoomen, tippen = Feld-Info / Wahl.
   Akku: 60 fps nur, solange etwas animiert; sonst ruhige Umgebung (~12 fps,
   Rauch, Leuchtturm, Pokal-Glanz, Brandung, Fensterlichter) und bei verstecktem Tab gar
   nichts. Ausnahme: solange Kreuzungs-Pfeile warten, ~25 fps (FX.wahlTakt).
   prefers-reduced-motion: keine Umgebungsanimation, keine Teilchen/Konfetti/Wackeln,
   kein Würfel-Flug, kein Ducken/Strecken, kürzere Effekte.

   OPTIK (Politur 12.12.2026) – was wo steckt
     Felder      feldZeichnen(): Plättchen mit Seitenkante (Zylinder), weichem Schatten, Rand,
                 Glanzlicht, Symbol mit Schlagschatten. Sonderfelder (SONDER, etwas größer):
                 start = Zielflaggen-Rand + „START“, laden = eckig mit Markisen-Streifen,
                 bank = Münzstapel mit Riffelkante, teleport = Portal mit Wirbel.
                 Sprites in drei Auflösungen (MIP) – nah scharf, weit (TV/ganzes Brett) ruhig.
     Figuren     steinSprite() (Sockel + Hals je Farbe), figSprite() (Avatar mit Ring/Glanz),
                 schattenSprite. Hüpfer mit Ducken–Strecken–Ducken INNERHALB der Schrittdauer,
                 Staubring beim Aufsetzen (staubAn), aktive Figur wippt, Lichtkegel + Ring.
                 Mehrere Figuren je Feld: faecherPlaetze() (2/3/Kreis/2 Kreise), aktive vorne,
                 Figuren gleiten in ihre Plätze; Namensschilder einer Gruppe gemeinsam gestapelt.
     Effekte     Würfel: zeichneWuerfel (Flug mit Drall, Aufprall, Zahl ploppt mit Lichtring).
                 Landen: ring() = Lichtblitz + Ring + Funken in Feldfarbe. Taler: muenzen()
                 (+ fallen in die Figur, − springen heraus). Pokal: Strahlenkranz + Sterne +
                 Konfetti (flattert). Pech/Falle: Wackeln + Vignette (vignetteAn). Teleport:
                 Wirbel + eingesogene Funken. Schluck-Befehle: Bierschaum-Blase (zeichneBlase).
                 Schwebetexte ploppen auf und stapeln sich je Figur.
     Weg         Weg-Vorschau (vorschauSetzen): nach dem Wurf und bei jedem Schritt die
                 erreichbaren Felder mit Goldschein, mögliche Zielfelder mit Ring. Kreuzung:
                 große Pfeile schweben über den Zielfeldern (pfeilLage, PFEIL_HOEHE).
     Umgebung    Insel: gebündelte Wellen, Brandung (brandung), Glitzersterne.
                 Stadt: Neon-Reflexe je Farbe gebündelt, Fensterlichter (fensterListe).
     Stellschrauben: FX (Funken, Münzen, Vignette, Sprunghöhe, Wahl-Takt), SONDER, MIP, FELD_DY.
     Teuer ist nur der Sprite-Bau (einmalig); pro Bild fast nur drawImage. Effekt-Zeiten
     hängen an DAUER (leiter.js) und enden nie später – die Spielleitung wartet genau so lange.

   BRETT-STILE (B.stil aus bretter.js, ohne Angabe 'insel')
     insel  Partyinsel: Meer mit Wellen und Funkeln, Insel aus B.umriss (Strand, Gras),
            Wege als helle Sandpfade, Hängebrücke aus Holz.
     stadt  Neon-Stadt: Nacht-Asphalt mit Häuserblöcken im Raster (erleuchtete Fenster),
            beleuchtetes Viertel = B.umriss, außen gedimmte Stadt; Gewässer aus B.gewaesser
            (Kaimauern, Spiegelungen der Uferlichter, bunte Reflexe als Umgebungsanimation);
            Wege als Straßen (Leuchtsaum, Gehweg, Fahrbahn, gestrichelte Mittellinie – Farbe
            je Bereich aus thema.wegBereich), Felder mit farbigem Lichtschein darunter,
            Brücken über Wasser, wo zwei Felder „…brücke“ heißen; Namensschilder mit Neon-Rand.
     Stellen im Code: baueCache (inselBoden/stadtBoden, wegeZeichnen/wegeStadt, feldLeuchten),
     funkeln (Meer bzw. Gewässer), zeichne (Hintergrundfarbe, Funkeln, Feldnamen-Schilder),
     HANDLER.maut (B.mautSymbol).
   DEKO-ARTEN
     Insel: palme vulkan leuchtturm club strandbar lagune schiff schlucht huette steg felsen
            sonnenschirm schatzkiste busch
     Stadt: hochhaus neonschild laterne taxi kiosk nachtclub bar baum brunnen ubahn bruecke
            spielhalle partyboot  (blinkende Leuchtreklame, Lauflichter, Suchscheinwerfer,
            Wasserspiel – alles nur im ruhigen Umgebungs-Takt, bei reduzierter Bewegung still)

   SO FÜGST DU EINE DEKO-ART HINZU
     1. Art in PCBretter.DEKO_ARTEN (bretter.js) eintragen und im Brett benutzen.
     2. Unten in DEKO einen Eintrag {boden:true|false, platz?:[b,h], zeichne(c,g,d), anim?(c,g,t,d)}:
        Ursprung (0,0) = Fußpunkt, Einheiten = Weltkoordinaten, g = Größe, d = die Deko selbst
        (d.text = Aufschrift; Position für feste Varianten: hash(dk(d))).
        boden:true = wird VOR den Wegen gezeichnet (Lagune, Schlucht, Brücke …).
        platz = [halbe Breite, Höhe]: so viel lassen die Häuserblöcke (Stil 'stadt') frei.
        anim = bewegter Teil (Rauch, Licht) – wird jedes Bild neu gezeichnet. Teuer nur hier:
        keine shadowBlur in anim (im zeichne() für den Cache ist das in Ordnung).
     3. node partyclash/oberflaeche.test.js prüft, dass jede Art gezeichnet wird.
   SO FÜGST DU EINEN BRETT-STIL HINZU (z. B. 'schnee' für eine Après-Ski-Hütte)
     1. Stil in PCBretter.STILE (bretter.js) eintragen, im Brett stil:'schnee' setzen.
     2. Hier in neu(): const SCHNEE=B.stil==='schnee'; in baueCache einen eigenen Untergrund
        schneeBoden(c,CW,CH) neben inselBoden/stadtBoden; bei Bedarf eigene Wege (wie wegeStadt),
        eigenes Funkeln (funkeln + zeichne) und eigene Hintergrundfarbe in zeichne().
     3. Die bestehenden Zweige NICHT verändern – die Partyinsel muss genauso aussehen wie vorher.
     4. Neue Farben in thema des Bretts (bretter.test.js prüft Pflichtfarben), Deko-Arten wie oben.
   SO ÄNDERST DU EIN FELD-SYMBOL: SYMBOL unten (Emoji, leer = gezeichnetes +/−).
   ========================================================================== */
(function(root){
'use strict';

const TILT=0.8;            // Stauchung der y-Achse (Schrägsicht)
const FELD_R=30;           // Feldradius in Welteinheiten
const RAND=200;            // Meer rund um das Brett (Welteinheiten)
const MIP=[3,1.5,.75];     // Pixel je Einheit der Feld-Sprite-Stufen (nah → weit; weit = ruhiges Bild ohne Flimmern)
const SPF=3;               // Pixel je Einheit in den Figuren-Sprites
const RA=23;               // Avatar-Radius
const FELD_DY=-3;          // Oberseite des Feld-Plättchens sitzt so viel über dem Feldpunkt
const SONDER={start:1.08,laden:1.08,bank:1.08,teleport:1.08}; // Sonderfelder: eigenes Plättchen, etwas größer (Faktor)
/* Effekt-Stellschrauben (alles in ms bzw. Welteinheiten) */
const FX={
 funken:10,          // Funken beim Landen auf einem Feld
 muenzenMax:8,       // höchstens so viele springende Münzen je Taler-Ereignis
 vignette:650,       // rote Vignette bei Pech/Falle
 hupfHoehe:32,       // Sprunghöhe je Schritt
 wahlTakt:40         // Bildabstand (ms), solange Kreuzungs-Pfeile pulsieren (sonst Umgebung ~80 ms)
};
const EMOJI='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
const SCHRIFT='"Lilita One","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
const TEXT='"Nunito",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const SYMBOL={start:'🚩',blau:'',rot:'',schluck:'🍺',shot:'🥃',ereignis:'❗',glueck:'🍀',pech:'💀',duell:'⚔️',laden:'🛒',bank:'🎰',teleport:'🌀'};
/* Spielerfarben (Spielstein, Rand) in Zugreihenfolge. */
const FARBEN=['#FF4D6D','#3D8BFF','#2FD27A','#FFC53D','#B38CFF','#FF8A3D','#00D1C1','#FF7AD9','#9BE15D','#F4EFE6'];
/* Ersatzwerte, falls leiter.js fehlt (eigentlich immer da). */
const DAUER_STD={wurf:1000,wurfReihenfolge:450,reihenfolge:1400,dran:350,schritt:270,feld:520,maut:350,trink:160,pokal:1700,
 pokalWandert:1100,pokalZuTeuer:500,kauf:500,ladenZu:300,bank:250,bankKassiert:1000,schild:700,spiegel:700,schutz:400,verteilt:200,
 rad:3600,gegenstand:800,gegenstandErhalten:600,gegenstandWeg:600,beutelVoll:400,falle:1000,teleport:900,tausch:1000,
 brettEreignis:2200,sperre:500,wasserfeld:700,duell:1500,runde:2800,minispielErgebnis:4600,zugEnde:150,bonuspokal:1300};

/* ---------- kleine Helfer ---------- */
const klemm=(x,a,b)=>x<a?a:x>b?b:x;
const lerp=(a,b,t)=>a+(b-a)*t;
const ausKubisch=t=>1-Math.pow(1-klemm(t,0,1),3);
const ausZurueck=t=>{t=klemm(t,0,1)-1;return 1+2.70158*t*t*t+1.70158*t*t};   // schießt kurz über das Ziel (Aufploppen)
function hash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function zufallsFolge(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function farbe(hex,f){/* f<0 dunkler, f>0 heller */const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;
 if(f<0){r*=1+f;g*=1+f;b*=1+f}else{r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}
 return'#'+[r,g,b].map(v=>Math.round(klemm(v,0,255)).toString(16).padStart(2,'0')).join('')}
function rgba(hex,a){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${(n>>8)&255},${n&255},${a})`}
function ellipse(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2)}
function rundRechteck(c,x,y,b,h,r){r=Math.min(r,b/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+b,y,x+b,y+h,r);c.arcTo(x+b,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+b,y,r);c.closePath()}
function emoji(c,t,x,y,px){c.font=`${px}px ${EMOJI}`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y)}
function punktInVieleck(x,y,p){let drin=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)drin=!drin}return drin}
/* Eckiger Vieleck-Pfad (Kaimauern, Becken), y wird gestaucht. */
function vieleckPfad(c,pts){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y*TILT):c.moveTo(p.x,p.y*TILT));c.closePath()}
/* Neonfarben der Stadt-Deko (dieselben wie thema.neon der Neon-Stadt). */
const NEON=['#ff3ea5','#00e5ff','#ffc53d','#b38cff','#3dff9e'];
/* Schlüssel einer Deko für feste Varianten (gleiche Stelle = gleiches Aussehen). */
const dk=d=>d?(d.x+','+d.y):'0';
/* Leuchtschrift (nur im Hintergrund-Cache: shadowBlur ist hier einmalig und billig). */
function neonText(c,text,x,y,px,col){
 c.font=`${px}px ${SCHRIFT}`;c.textAlign='center';c.textBaseline='middle';
 c.shadowColor=col;c.shadowBlur=10;c.fillStyle=farbe(col,.55);c.fillText(text,x,y);c.shadowBlur=0;
}
/* Kurzes Flackern einer Leuchtreklame: true = gerade aus (ca. 2 von 50 Takten). */
const flackertAus=(t,ph)=>{const k=Math.floor(t*7)+ph;return k%50===0||k%50===2};
/* Weicher Lichtfleck (für anim). */
function lichtfleck(c,x,y,r,col,a){const gl=c.createRadialGradient(x,y,1,x,y,r);gl.addColorStop(0,rgba(col,a));gl.addColorStop(1,rgba(col,0));c.fillStyle=gl;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
/* Weicher Inselpfad (Quadratkurven durch die Mittelpunkte), y schon gestaucht. */
function inselPfad(c,pts,dy){
 const P=pts.map(p=>({x:p.x,y:p.y*TILT+(dy||0)}));const n=P.length;c.beginPath();
 const m=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});let s=m(P[n-1],P[0]);c.moveTo(s.x,s.y);
 for(let i=0;i<n;i++){const q=m(P[i],P[(i+1)%n]);c.quadraticCurveTo(P[i].x,P[i].y,q.x,q.y)}c.closePath();
}

/* ======================================================================
   DEKO – alle Arten aus PCBretter.DEKO_ARTEN.
   (0,0) = Fußpunkt (y schon gestaucht), Einheiten = Welt, g = Größe.
   ====================================================================== */
function schatten(c,rx,ry){c.fillStyle='rgba(0,0,0,.2)';ellipse(c,0,0,rx,ry);c.fill()}
const DEKO={
 palme:{zeichne(c){
  schatten(c,28,9);
  c.strokeStyle='#8a5a2b';c.lineWidth=10;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-12,-42,12,-82);c.stroke();
  c.strokeStyle='rgba(60,35,10,.45)';c.lineWidth=2;for(let i=1;i<7;i++){const t=i/7;const x=lerp(lerp(0,-12,t),lerp(-12,12,t),t),y=lerp(lerp(0,-42,t),lerp(-42,-82,t),t);c.beginPath();c.moveTo(x-5,y);c.lineTo(x+5,y-2);c.stroke()}
  const blatt=(a,l,f)=>{c.save();c.translate(12,-84);c.rotate(a);c.fillStyle=f;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,-16,l,6);c.quadraticCurveTo(l*.5,-2,0,0);c.fill();c.strokeStyle='rgba(20,90,40,.6)';c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,-8,l,6);c.stroke();c.restore()};
  [[-2.7,50,'#2b9a48'],[-.45,52,'#2b9a48'],[-1.6,44,'#3dbb5a'],[-2.2,48,'#45c463'],[-.95,48,'#45c463'],[.35,42,'#3dbb5a'],[2.6,40,'#3dbb5a']].forEach(([a,l,f])=>blatt(a,l,f));
  c.fillStyle='#6b4423';[[6,-80],[16,-78],[11,-74]].forEach(([x,y])=>{c.beginPath();c.arc(x,y,4.5,0,7);c.fill()});
 }},
 vulkan:{boden:true,zeichne(c){
  c.fillStyle='rgba(60,40,30,.25)';ellipse(c,0,8,205,46);c.fill();
  const gr=c.createLinearGradient(0,-210,0,0);gr.addColorStop(0,'#5d4a42');gr.addColorStop(1,'#8b7468');
  c.fillStyle=gr;c.beginPath();c.moveTo(-200,0);c.quadraticCurveTo(-120,-40,-62,-200);c.lineTo(62,-200);c.quadraticCurveTo(120,-40,200,0);c.quadraticCurveTo(0,26,-200,0);c.fill();
  c.fillStyle='rgba(255,255,255,.08)';c.beginPath();c.moveTo(-62,-200);c.quadraticCurveTo(-110,-60,-170,-6);c.lineTo(-120,-4);c.quadraticCurveTo(-70,-70,-40,-198);c.fill();
  c.strokeStyle='#ff6a1f';c.lineCap='round';
  [[-30,-196,-52,-120,-40,-60,8],[10,-198,20,-140,48,-90,6],[34,-196,70,-150,96,-60,5]].forEach(([x1,y1,x2,y2,x3,y3,w])=>{c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(x2,y2,x3,y3);c.stroke()});
  c.strokeStyle='rgba(255,200,80,.8)';c.lineWidth=2;c.beginPath();c.moveTo(-30,-196);c.quadraticCurveTo(-52,-120,-40,-60);c.stroke();
  const kr=c.createRadialGradient(0,-202,4,0,-202,64);kr.addColorStop(0,'#ffe08a');kr.addColorStop(.5,'#ff7a1f');kr.addColorStop(1,'#b8361a');
  c.fillStyle=kr;ellipse(c,0,-201,62,17);c.fill();c.strokeStyle='#4a3a34';c.lineWidth=4;c.stroke();
  c.fillStyle='#6f5c52';[[-150,-14,18],[130,-10,14],[-90,-30,10],[160,-20,9]].forEach(([x,y,r])=>{ellipse(c,x,y,r,r*.6);c.fill()});
 },anim(c,g,t){
  const glut=.55+.25*Math.sin(t*2.1);const gl=c.createRadialGradient(0,-205,5,0,-205,110);gl.addColorStop(0,`rgba(255,140,40,${.45*glut})`);gl.addColorStop(1,'rgba(255,90,20,0)');
  c.fillStyle=gl;ellipse(c,0,-205,110,60);c.fill();
  for(let i=0;i<6;i++){const p=((t*.16+i/6)%1);const x=Math.sin(i*2.3+t*.7)*18*p+p*36;const y=-215-p*190;const r=14+p*42;
   c.fillStyle=`rgba(${120-p*30},${110-p*30},${110-p*30},${.5*(1-p)})`;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 }},
 leuchtturm:{zeichne(c){
  c.fillStyle='#7d7369';ellipse(c,0,2,46,16);c.fill();c.fillStyle='#958a7f';ellipse(c,0,-3,40,13);c.fill();
  const band=['#f4efe6','#e5484d','#f4efe6','#e5484d','#f4efe6'];
  for(let i=0;i<5;i++){const y0=-i*30,y1=y0-30;const w0=22-i*1.8,w1=22-(i+1)*1.8;c.fillStyle=band[i];c.beginPath();c.moveTo(-w0,y0);c.lineTo(-w1,y1);c.lineTo(w1,y1);c.lineTo(w0,y0);c.fill()}
  c.fillStyle='rgba(0,0,0,.12)';c.beginPath();c.moveTo(6,0);c.lineTo(5,-150);c.lineTo(13,-150);c.lineTo(22,0);c.fill();
  c.fillStyle='#2a3f5f';c.fillRect(-18,-156,36,7);
  c.fillStyle='#fff3b0';c.fillRect(-11,-178,22,22);c.strokeStyle='#2a3f5f';c.lineWidth=2.5;c.strokeRect(-11,-178,22,22);
  c.fillStyle='#e5484d';c.beginPath();c.moveTo(-15,-178);c.lineTo(0,-198);c.lineTo(15,-178);c.fill();
  c.fillStyle='#3b2a6e';c.fillRect(-5,-22,10,22);
 },anim(c,g,t){
  const a=t*.9;const L=320;const lx=0,ly=-167;
  const vorne=Math.sin(a)>0;const x=Math.cos(a)*L,y=Math.sin(a)*L*.35;const b=.22;
  const x1=Math.cos(a-b)*L,y1=Math.sin(a-b)*L*.35,x2=Math.cos(a+b)*L,y2=Math.sin(a+b)*L*.35;
  const gr=c.createLinearGradient(lx,ly,lx+x,ly+y);gr.addColorStop(0,`rgba(255,244,170,${vorne?.55:.3})`);gr.addColorStop(1,'rgba(255,244,170,0)');
  c.fillStyle=gr;c.beginPath();c.moveTo(lx,ly);c.lineTo(lx+x1,ly+y1);c.lineTo(lx+x2,ly+y2);c.closePath();c.fill();
  const hg=c.createRadialGradient(lx,ly,1,lx,ly,26);hg.addColorStop(0,'rgba(255,250,200,.95)');hg.addColorStop(1,'rgba(255,240,150,0)');c.fillStyle=hg;c.beginPath();c.arc(lx,ly,26,0,7);c.fill();
 }},
 club:{zeichne(c){
  schatten(c,86,18);
  c.fillStyle='#2b1458';c.beginPath();c.moveTo(-72,0);c.lineTo(-72,-78);c.lineTo(72,-78);c.lineTo(72,0);c.fill();
  c.fillStyle='#3d1d7a';c.fillRect(-72,-78,144,12);
  c.fillStyle='#1a0b36';c.fillRect(-14,-38,28,38);
  [[-50,-56],[30,-56],[-50,-30],[40,-30]].forEach(([x,y],i)=>{c.fillStyle=['#ff3ea5','#00d1c1','#ffc53d','#b38cff'][i];c.fillRect(x,y,14,12)});
  rundRechteck(c,-46,-104,92,26,8);c.fillStyle='#1a0b36';c.fill();c.strokeStyle='#ff3ea5';c.lineWidth=3;c.stroke();
  c.fillStyle='#ff7ad9';c.font=`20px ${SCHRIFT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('CLUB',0,-90);
 },anim(c,g,t){
  const f=['#ff3ea5','#00d1c1','#ffc53d','#b38cff','#3d8bff'];
  for(let i=0;i<4;i++){const ph=t*1.6+i*1.3;const x=-54+i*36;const col=f[(Math.floor(t*3)+i)%f.length];
   c.save();c.translate(x,-104);c.rotate(Math.sin(ph)*.45);const gr=c.createLinearGradient(0,0,0,-170);gr.addColorStop(0,rgba(col,.45));gr.addColorStop(1,rgba(col,0));
   c.fillStyle=gr;c.beginPath();c.moveTo(-4,0);c.lineTo(-26,-170);c.lineTo(26,-170);c.lineTo(4,0);c.fill();c.restore()}
  c.shadowColor='#ff3ea5';c.shadowBlur=12+6*Math.sin(t*4);c.strokeStyle='rgba(255,62,165,.9)';c.lineWidth=2;rundRechteck(c,-46,-104,92,26,8);c.stroke();c.shadowBlur=0;
 }},
 strandbar:{zeichne(c){
  schatten(c,70,16);
  c.fillStyle='#8a5a2b';[[-52,0],[52,0],[-40,-6],[40,-6]].forEach(([x,y])=>c.fillRect(x-3,y-66,6,66));
  c.fillStyle='#b07a45';c.fillRect(-48,-30,96,30);c.fillStyle='#d59a5a';c.fillRect(-52,-34,104,7);
  c.fillStyle='#e8c066';c.beginPath();c.moveTo(-70,-58);c.lineTo(0,-100);c.lineTo(70,-58);c.closePath();c.fill();
  c.strokeStyle='#c99a3e';c.lineWidth=2;for(let x=-66;x<=66;x+=8){c.beginPath();c.moveTo(x,-58);c.lineTo(x+(x<0?-2:2),-50);c.stroke()}
  c.fillStyle='#fff';rundRechteck(c,-26,-86,52,18,6);c.fill();c.fillStyle='#ff3ea5';c.font=`14px ${SCHRIFT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('BAR',0,-76.5);
  c.fillStyle='#6b4423';[[-34,10],[0,12],[34,10]].forEach(([x,y])=>{ellipse(c,x,y,8,4);c.fill()});
  emoji(c,'🍹',-26,-44,16);emoji(c,'🍺',22,-44,15);
 }},
 lagune:{boden:true,zeichne(c){
  c.fillStyle='#ecd28a';ellipse(c,0,0,200,104);c.fill();
  const gr=c.createRadialGradient(-20,-10,10,0,0,190);gr.addColorStop(0,'#8ff0f5');gr.addColorStop(.55,'#3fd0e2');gr.addColorStop(1,'#1fa7c9');
  c.fillStyle=gr;ellipse(c,0,0,184,92);c.fill();
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2.5;[[-80,-20,30],[40,30,40],[90,-30,24],[-30,40,26]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,Math.PI*1.15,Math.PI*1.85);c.stroke()});
  c.strokeStyle='#3a8f45';c.lineWidth=3;[[-170,10],[-160,30],[165,-10],[150,24]].forEach(([x,y])=>{c.beginPath();c.moveTo(x,y);c.lineTo(x-4,y-22);c.moveTo(x,y);c.lineTo(x+5,y-18);c.stroke()});
 }},
 schiff:{zeichne(c){
  c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=3;ellipse(c,0,14,92,16);c.stroke();
  c.fillStyle='#6b3f1f';c.beginPath();c.moveTo(-80,-12);c.lineTo(84,-12);c.lineTo(62,18);c.lineTo(-60,18);c.closePath();c.fill();
  c.fillStyle='#8a5a2b';c.fillRect(-72,-12,150,8);c.fillStyle='#3a2210';[-40,-10,20,50].forEach(x=>{c.beginPath();c.arc(x,4,4,0,7);c.fill()});
  c.fillStyle='#4a2a12';c.beginPath();c.moveTo(-80,-12);c.lineTo(-96,-34);c.lineTo(-66,-12);c.fill();
  c.strokeStyle='#3a2210';c.lineWidth=5;c.beginPath();c.moveTo(0,-12);c.lineTo(0,-132);c.stroke();
  c.fillStyle='#1d1d26';c.beginPath();c.moveTo(-44,-118);c.quadraticCurveTo(0,-108,44,-118);c.lineTo(50,-34);c.quadraticCurveTo(0,-26,-50,-34);c.closePath();c.fill();
  emoji(c,'☠️',0,-76,34);
  c.fillStyle='#e5484d';c.beginPath();c.moveTo(0,-132);c.lineTo(26,-124);c.lineTo(0,-116);c.fill();
 }},
 schlucht:{boden:true,zeichne(c){
  c.fillStyle='#b89c6a';c.beginPath();c.moveTo(-180,-6);c.quadraticCurveTo(-100,-52,0,-40);c.quadraticCurveTo(120,-44,190,0);c.quadraticCurveTo(110,44,0,40);c.quadraticCurveTo(-110,46,-180,-6);c.fill();
  const gr=c.createLinearGradient(0,-36,0,36);gr.addColorStop(0,'#2a1a12');gr.addColorStop(.6,'#120a06');gr.addColorStop(1,'#3a2a1c');
  c.fillStyle=gr;c.beginPath();c.moveTo(-160,-4);c.quadraticCurveTo(-90,-36,0,-26);c.quadraticCurveTo(110,-30,170,0);c.quadraticCurveTo(100,28,0,24);c.quadraticCurveTo(-100,30,-160,-4);c.fill();
  c.strokeStyle='rgba(120,90,60,.8)';c.lineWidth=4;c.beginPath();c.moveTo(-150,-8);c.quadraticCurveTo(-80,-34,0,-24);c.quadraticCurveTo(100,-28,160,-2);c.stroke();
  c.strokeStyle='rgba(80,200,255,.5)';c.lineWidth=2;c.beginPath();c.moveTo(-120,6);c.quadraticCurveTo(0,0,130,8);c.stroke();
 }},
 huette:{zeichne(c){
  schatten(c,40,11);
  c.fillStyle='#c98a4b';c.fillRect(-28,-34,56,34);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(8,-34,20,34);
  c.fillStyle='#4a2a12';c.fillRect(-8,-22,16,22);c.fillStyle='#ffe28a';c.fillRect(14,-26,9,9);
  c.fillStyle='#e0b04f';c.beginPath();c.moveTo(-40,-30);c.lineTo(0,-66);c.lineTo(40,-30);c.closePath();c.fill();
  c.strokeStyle='#b88a34';c.lineWidth=2;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(i*5,-62);c.lineTo(i*12,-31);c.stroke()}
 }},
 steg:{boden:true,zeichne(c){
  c.fillStyle='rgba(0,40,70,.25)';c.fillRect(-20,8,48,170);
  c.fillStyle='#b07a45';c.fillRect(-24,0,48,176);
  c.strokeStyle='#7d5128';c.lineWidth=2;for(let y=10;y<176;y+=13){c.beginPath();c.moveTo(-24,y);c.lineTo(24,y);c.stroke()}
  c.fillStyle='#6b4423';[[-27,20],[24,20],[-27,90],[24,90],[-27,166],[24,166]].forEach(([x,y])=>{c.fillRect(x,y-14,6,22)});
  c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=2;[[-27,172],[27,172]].forEach(([x,y])=>{ellipse(c,x,y+6,10,3);c.stroke()});
 }},
 felsen:{zeichne(c){
  schatten(c,40,11);
  const stein=(x,y,r,f)=>{const gr=c.createLinearGradient(x,y-r,x,y+r*.4);gr.addColorStop(0,farbe(f,.25));gr.addColorStop(1,farbe(f,-.25));c.fillStyle=gr;
   c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.7,y-r*.8);c.lineTo(x-r*.1,y-r*1.05);c.lineTo(x+r*.6,y-r*.75);c.lineTo(x+r,y-r*.1);c.lineTo(x+r*.6,y+r*.15);c.lineTo(x-r*.6,y+r*.15);c.closePath();c.fill()};
  stein(-14,0,24,'#8b8178');stein(16,2,17,'#9a9088');stein(2,8,12,'#7a7068');
 }},
 sonnenschirm:{zeichne(c){
  c.save();c.rotate(-.25);c.fillStyle='#3d8bff';c.fillRect(-26,-6,40,16);c.fillStyle='#fff';c.fillRect(-26,0,40,3);c.restore();
  c.strokeStyle='#ddd';c.lineWidth=3;c.beginPath();c.moveTo(4,4);c.lineTo(4,-62);c.stroke();
  for(let i=0;i<8;i++){const a0=Math.PI+i*Math.PI/8,a1=a0+Math.PI/8;c.fillStyle=i%2?'#fff':'#ff4d6d';c.beginPath();c.moveTo(4,-62);c.ellipse(4,-60,40,18,0,a0,a1);c.closePath();c.fill()}
 }},
 schatzkiste:{zeichne(c){
  schatten(c,30,9);
  c.fillStyle='#ffd23f';[[-24,4],[-14,8],[22,6],[14,9]].forEach(([x,y])=>{ellipse(c,x,y,6,3);c.fill()});
  c.fillStyle='#7a4a22';c.fillRect(-22,-22,44,22);c.fillStyle='#e2b13c';c.fillRect(-22,-22,44,4);c.fillRect(-3,-22,6,22);
  c.fillStyle='#5d3517';c.beginPath();c.moveTo(-22,-22);c.lineTo(-18,-44);c.lineTo(26,-44);c.lineTo(22,-22);c.fill();
  c.fillStyle='#ffd23f';ellipse(c,0,-22,18,5);c.fill();
  c.fillStyle='#fff';[[-6,-30],[10,-34]].forEach(([x,y])=>{c.beginPath();c.moveTo(x,y-5);c.lineTo(x+1.5,y);c.lineTo(x,y+5);c.lineTo(x-1.5,y);c.fill()});
 }},
 busch:{zeichne(c){
  schatten(c,34,10);
  [[-18,-12,18,'#2f9446'],[16,-12,17,'#2f9446'],[0,-22,21,'#3fae52'],[-10,-6,15,'#46b85a'],[12,-6,14,'#46b85a']].forEach(([x,y,r,f])=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()});
  [[-8,-26,'#ff7ad9'],[10,-20,'#ffd23f'],[-16,-12,'#fff'],[4,-8,'#ff7ad9']].forEach(([x,y,f])=>{c.fillStyle=f;c.beginPath();c.arc(x,y,3,0,7);c.fill()});
 }},

 /* ---------- Neon-Stadt (stil 'stadt') ----------
    platz:[halbe Breite, Höhe] = Fläche, die die Häuserblöcke im Hintergrund frei lassen.
    zeichne(c,g,d) bekommt die Deko d: d.text = Aufschrift, Position → feste Variante. */
 hochhaus:{platz:[78,275],zeichne(c,g,d){
  const m=hochhausMass(d),r=m.r,w=m.w,h=m.h,t=m.t;
  schatten(c,w*.75,12);
  c.fillStyle='#16132a';c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2+t,-t*.7);c.lineTo(w/2+t,-h-t*.7);c.lineTo(w/2,-h);c.closePath();c.fill();
  const gr=c.createLinearGradient(0,-h,0,0);gr.addColorStop(0,'#342f5a');gr.addColorStop(1,'#1c1934');c.fillStyle=gr;c.fillRect(-w/2,-h,w,h);
  c.fillStyle='#3f3a6a';c.beginPath();c.moveTo(-w/2,-h);c.lineTo(w/2,-h);c.lineTo(w/2+t,-h-t*.7);c.lineTo(-w/2+t,-h-t*.7);c.closePath();c.fill();
  c.strokeStyle=m.neon;c.lineWidth=2.5;c.beginPath();c.moveTo(-w/2,-h);c.lineTo(w/2,-h);c.lineTo(w/2+t,-h-t*.7);c.stroke();
  /* Fenster: zufällig erleuchtet (meist warm, manchmal Fernseh-Blau oder Pink) */
  const sp=Math.floor((w-14)/14),zl=Math.floor((h-30)/17),x0=-sp*7+3;
  for(let i=0;i<zl;i++)for(let j=0;j<sp;j++){const a=r(),b=r();c.fillStyle=a<.38?(b<.75?'#ffd98a':b<.88?'#8fe9ff':'#ff9ad5'):'#141126';c.fillRect(x0+j*14,-h+12+i*17,8,10)}
  c.fillStyle='rgba(255,217,138,.3)';
  for(let i=0;i<zl;i+=2){if(r()<.45){const y=-h+14+i*17;c.beginPath();c.moveTo(w/2+4,y);c.lineTo(w/2+t-4,y-t*.5);c.lineTo(w/2+t-4,y-t*.5+8);c.lineTo(w/2+4,y+8);c.closePath();c.fill()}}
  c.fillStyle='#ffe9b0';c.fillRect(-9,-16,18,16);c.fillStyle='rgba(255,233,176,.25)';ellipse(c,0,2,22,6);c.fill();
  c.strokeStyle='#8a86a8';c.lineWidth=2;c.beginPath();c.moveTo(t/2,-h-t*.35);c.lineTo(t/2,-h-30);c.stroke();
  c.fillStyle='#7a1d2a';c.beginPath();c.arc(t/2,-h-31,3,0,7);c.fill();
 },anim(c,g,tz,d){
  /* rotes Warnlicht auf der Antenne blinkt */
  const m=hochhausMass(d);if(Math.sin(tz*2.2+m.ph)<.55)return;
  lichtfleck(c,m.t/2,-m.h-31,11,'#ff3b4e',.8);c.fillStyle='#ff6b7a';c.beginPath();c.arc(m.t/2,-m.h-31,3,0,7);c.fill();
 }},
 neonschild:{platz:[46,118],zeichne(c,g,d){
  const m=schildMass(d);
  schatten(c,14,5);
  c.fillStyle='#2b2842';c.fillRect(-3,-80,6,80);c.fillStyle='#3a3656';c.fillRect(-7,-4,14,4);
  rundRechteck(c,-m.b/2,-112,m.b,32,8);c.fillStyle='#0d0a1c';c.fill();c.strokeStyle=m.col;c.lineWidth=2.5;c.stroke();
  neonText(c,m.text,0,-95.5,m.px,m.col);
 },anim(c,g,t,d){
  const m=schildMass(d);
  if(flackertAus(t,m.ph)){rundRechteck(c,-m.b/2+3,-109,m.b-6,26,6);c.fillStyle='rgba(13,10,28,.88)';c.fill();return}
  lichtfleck(c,0,-96,m.b*.72,m.col,.16+.1*Math.sin(t*2.6+m.ph));
 }},
 laterne:{platz:[22,80],zeichne(c){
  const gl=c.createRadialGradient(10,0,2,10,0,50);gl.addColorStop(0,'rgba(255,214,120,.36)');gl.addColorStop(1,'rgba(255,214,120,0)');c.fillStyle=gl;ellipse(c,10,0,50,18);c.fill();
  c.fillStyle='rgba(0,0,0,.3)';ellipse(c,0,0,8,3);c.fill();
  c.strokeStyle='#2e2b45';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(0,-62);c.quadraticCurveTo(0,-72,12,-72);c.stroke();
  c.fillStyle='#3a3656';c.beginPath();c.moveTo(5,-73);c.lineTo(21,-73);c.lineTo(17,-66);c.lineTo(9,-66);c.closePath();c.fill();
  lichtfleck(c,13,-65,16,'#fff0be',.95);
 }},
 taxi:{platz:[42,48],zeichne(c){
  schatten(c,40,8);
  c.fillStyle='#d99a00';rundRechteck(c,-38,-22,76,16,6);c.fill();
  c.fillStyle='#ffc53d';rundRechteck(c,-38,-27,76,16,6);c.fill();
  c.beginPath();c.moveTo(-20,-26);c.lineTo(-12,-40);c.lineTo(14,-40);c.lineTo(24,-26);c.closePath();c.fill();
  c.fillStyle='#24325a';c.beginPath();c.moveTo(-15,-27);c.lineTo(-10,-37);c.lineTo(-1,-37);c.lineTo(-1,-27);c.closePath();c.fill();
  c.beginPath();c.moveTo(2,-27);c.lineTo(2,-37);c.lineTo(12,-37);c.lineTo(19,-27);c.closePath();c.fill();
  for(let i=0;i<12;i++){c.fillStyle=i%2?'#1a1a1a':'#fff7d6';c.fillRect(-36+i*6,-19,6,3)}
  c.fillStyle='#fff7d6';rundRechteck(c,-10,-47,20,7,2);c.fill();
  c.fillStyle='#1a1a1a';c.font=`6px ${SCHRIFT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('TAXI',0,-43.3);
  c.fillStyle='#111';[-22,22].forEach(x=>{c.beginPath();c.arc(x,-8,7,0,7);c.fill()});c.fillStyle='#777';[-22,22].forEach(x=>{c.beginPath();c.arc(x,-8,3,0,7);c.fill()});
  c.fillStyle='#fff3b0';c.fillRect(34,-25,4,5);c.fillStyle='#ff3b4e';c.fillRect(-38,-25,3,5);
 },anim(c,g,t,d){
  /* Scheinwerfer leuchten, Dachschild „frei“ blinkt */
  const ph=hash('taxi'+dk(d))%7;
  const gr=c.createLinearGradient(38,-22,110,-14);gr.addColorStop(0,'rgba(255,243,176,.4)');gr.addColorStop(1,'rgba(255,243,176,0)');
  c.fillStyle=gr;c.beginPath();c.moveTo(38,-25);c.lineTo(110,-36);c.lineTo(110,-6);c.lineTo(38,-20);c.closePath();c.fill();
  if(Math.sin(t*1.7+ph)>0)lichtfleck(c,0,-44,14,'#ffe678',.7);
 }},
 kiosk:{platz:[48,84],zeichne(c,g,d){
  const text=(d&&d.text)||'KIOSK';
  schatten(c,48,10);
  c.fillStyle='#2a2546';c.fillRect(-40,-56,80,56);c.fillStyle='#1d1a33';c.fillRect(22,-56,18,56);
  c.fillStyle='#ffe3a3';c.fillRect(-32,-44,46,24);
  for(let i=0;i<8;i++){c.fillStyle=NEON[i%5];c.fillRect(-30+i*5.4,-30,4,9)}
  for(let i=0;i<6;i++){c.fillStyle=NEON[(i+2)%5];c.fillRect(-29+i*7,-41,5,7)}
  c.fillStyle='#4a4468';c.fillRect(-36,-21,54,5);
  for(let i=0;i<8;i++){c.fillStyle=i%2?'#f4efe6':'#ff3ea5';c.beginPath();c.moveTo(-44+i*11,-57);c.lineTo(-33+i*11,-57);c.lineTo(-31+i*11,-47);c.lineTo(-42+i*11,-47);c.closePath();c.fill()}
  rundRechteck(c,-38,-82,76,21,6);c.fillStyle='#0d0a1c';c.fill();c.strokeStyle='#00e5ff';c.lineWidth=2;c.stroke();
  neonText(c,text,0,-71,text.length>5?11:13,'#00e5ff');
  c.fillStyle='rgba(255,227,163,.18)';ellipse(c,-8,6,40,9);c.fill();
 }},
 nachtclub:{platz:[112,150],zeichne(c){
  schatten(c,108,18);
  c.fillStyle='#120d26';c.beginPath();c.moveTo(96,0);c.lineTo(112,-10);c.lineTo(112,-110);c.lineTo(96,-100);c.closePath();c.fill();
  const gr=c.createLinearGradient(0,-100,0,0);gr.addColorStop(0,'#2a1650');gr.addColorStop(1,'#170c30');c.fillStyle=gr;c.fillRect(-96,-100,192,100);
  c.fillStyle='#3a2270';c.beginPath();c.moveTo(-96,-100);c.lineTo(96,-100);c.lineTo(112,-110);c.lineTo(-80,-110);c.closePath();c.fill();
  c.strokeStyle='rgba(255,255,255,.05)';c.lineWidth=2;for(let x=-90;x<96;x+=8){c.beginPath();c.moveTo(x,-98);c.lineTo(x,-4);c.stroke()}
  /* Eingang mit Bogen, roter Teppich, Absperrkordel */
  c.fillStyle='#07040f';c.beginPath();c.moveTo(-20,0);c.lineTo(-20,-40);c.arc(0,-40,20,Math.PI,0);c.lineTo(20,0);c.closePath();c.fill();
  c.strokeStyle='#ff3ea5';c.lineWidth=3;c.stroke();
  c.fillStyle='#b3123a';c.beginPath();c.moveTo(-16,0);c.lineTo(16,0);c.lineTo(22,14);c.lineTo(-22,14);c.closePath();c.fill();
  c.fillStyle='#d9c27a';[-62,-34].forEach(x=>{c.fillRect(x-2,-14,4,22);c.beginPath();c.arc(x,-15,3.5,0,7);c.fill()});
  c.strokeStyle='#c0143c';c.lineWidth=3;c.beginPath();c.moveTo(-62,-10);c.quadraticCurveTo(-48,0,-34,-10);c.stroke();
  /* Türsteher mit Sonnenbrille */
  c.fillStyle='#05030b';rundRechteck(c,26,-38,20,40,7);c.fill();c.beginPath();c.arc(36,-45,8,0,7);c.fill();
  c.fillStyle='#00e5ff';c.fillRect(31,-47,10,2.5);
  /* Warteschlange */
  [[-100,10,'#ffd84d'],[-86,6,'#ff7ad9'],[-74,10,'#7fd8ff']].forEach(([x,y,f])=>{c.fillStyle='#0a0716';rundRechteck(c,x-6,y-26,12,26,5);c.fill();c.beginPath();c.arc(x,y-31,6,0,7);c.fill();c.fillStyle=f;c.fillRect(x-6,y-20,12,3)});
  /* Bullaugen */
  [-66,66].forEach(x=>{c.fillStyle='#ff3ea5';c.beginPath();c.arc(x,-66,11,0,7);c.fill();c.fillStyle='#ffb3dd';c.beginPath();c.arc(x,-66,6,0,7);c.fill()});
  /* Leuchtschrift mit Falter */
  rundRechteck(c,-82,-148,164,34,10);c.fillStyle='#0b0718';c.fill();c.strokeStyle='#ff3ea5';c.lineWidth=3;c.stroke();
  neonText(c,'NACHTFALTER',8,-130.5,17,'#ff3ea5');
  c.fillStyle='rgba(255,243,176,.22)';for(let i=0;i<18;i++){const x=-76+i*(152/17);c.beginPath();c.arc(x,-151,2.6,0,7);c.fill();c.beginPath();c.arc(x,-111,2.6,0,7);c.fill()}
  c.fillStyle='#00e5ff';[[-1,1],[1,1]].forEach(([s])=>{ellipse(c,-70+s*5,-134,5,7);c.fill();ellipse(c,-70+s*4,-125,3.5,4.5);c.fill()});
 },anim(c,g,t){
  /* zwei Suchscheinwerfer über dem Dach, Lauflichter, Bass im Eingang */
  for(let i=0;i<2;i++){const col=i?'#00e5ff':'#ff3ea5';c.save();c.translate(i?70:-70,-112);c.rotate(Math.sin(t*.8+i*Math.PI)*.55);
   const gr=c.createLinearGradient(0,0,0,-220);gr.addColorStop(0,rgba(col,.38));gr.addColorStop(1,rgba(col,0));c.fillStyle=gr;
   c.beginPath();c.moveTo(-5,0);c.lineTo(-30,-220);c.lineTo(30,-220);c.lineTo(5,0);c.closePath();c.fill();c.restore()}
  const n=18,k=Math.floor(t*8);
  c.fillStyle='#fff3b0';for(let i=0;i<n;i++){if((i+k)%3)continue;const x=-76+i*(152/(n-1));c.beginPath();c.arc(x,-151,2.6,0,7);c.fill();c.beginPath();c.arc(x,-111,2.6,0,7);c.fill()}
  const p=.5+.5*Math.sin(t*8);c.fillStyle=`rgba(255,62,165,${.15+.22*p})`;c.beginPath();c.moveTo(-18,0);c.lineTo(-18,-40);c.arc(0,-40,18,Math.PI,0);c.lineTo(18,0);c.closePath();c.fill();
 }},
 bar:{platz:[70,106],zeichne(c,g,d){
  const m=barMass(d);
  schatten(c,66,12);
  c.fillStyle='#1a1430';c.beginPath();c.moveTo(56,0);c.lineTo(68,-8);c.lineTo(68,-86);c.lineTo(56,-78);c.closePath();c.fill();
  c.fillStyle='#4a1f2e';c.fillRect(-56,-78,112,78);
  c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=1;for(let y=-72;y<0;y+=8){c.beginPath();c.moveTo(-56,y);c.lineTo(56,y);c.stroke()}
  c.fillStyle='#5e2a3c';c.beginPath();c.moveTo(-56,-78);c.lineTo(56,-78);c.lineTo(68,-86);c.lineTo(-44,-86);c.closePath();c.fill();
  const gr=c.createLinearGradient(0,-56,0,-18);gr.addColorStop(0,'#ffcf7a');gr.addColorStop(1,'#ff9a3d');c.fillStyle=gr;c.fillRect(-48,-56,58,38);
  c.fillStyle='rgba(70,25,10,.55)';[[-40,-31],[-24,-35],[-6,-30]].forEach(([x,y])=>{c.beginPath();c.arc(x,y,5,0,7);c.fill();c.fillRect(x-5,y+3,10,12)});
  c.strokeStyle='#2a1020';c.lineWidth=3;c.strokeRect(-48,-56,58,38);c.beginPath();c.moveTo(-19,-56);c.lineTo(-19,-18);c.stroke();
  c.fillStyle='#24101c';c.fillRect(20,-46,26,46);c.fillStyle='#ffcf7a';c.fillRect(24,-42,18,12);
  for(let i=0;i<6;i++){c.fillStyle=i%2?'#1a1430':m.col;c.fillRect(-52+i*11,-66,11,8)}
  rundRechteck(c,-m.b/2,-106,m.b,23,7);c.fillStyle='#0d0a1c';c.fill();c.strokeStyle=m.col;c.lineWidth=2;c.stroke();
  neonText(c,m.text,0,-94,m.px,m.col);
  c.fillStyle='rgba(255,180,90,.2)';ellipse(c,-18,6,46,10);c.fill();
 },anim(c,g,t,d){
  const m=barMass(d);
  if(flackertAus(t,m.ph)){rundRechteck(c,-m.b/2+3,-103,m.b-6,17,5);c.fillStyle='rgba(13,10,28,.88)';c.fill();return}
  lichtfleck(c,0,-94,m.b*.7,m.col,.14+.08*Math.sin(t*2.2+m.ph));
 }},
 baum:{platz:[32,76],zeichne(c){
  schatten(c,26,8);
  c.fillStyle='#3a3656';ellipse(c,0,-1,18,7);c.fill();c.fillStyle='#4a4668';ellipse(c,0,-4,18,7);c.fill();
  c.fillStyle='#3b2a22';c.fillRect(-3,-36,6,32);
  [[-14,-42,16,'#173f2e'],[14,-44,15,'#173f2e'],[0,-58,19,'#1f5540'],[-6,-46,14,'#2a654b'],[8,-51,12,'#2a654b']].forEach(([x,y,r,f])=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()});
  c.fillStyle='#ffe9a8';BAUM_LICHT.forEach(([x,y])=>{c.beginPath();c.arc(x,y,1.8,0,7);c.fill()});
 },anim(c,g,t,d){
  /* Lichterkette funkelt */
  const ph=hash('baum'+dk(d))%9;
  BAUM_LICHT.forEach(([x,y],i)=>{const a=.5+.5*Math.sin(t*2+i*1.7+ph);if(a>.6){c.fillStyle=`rgba(255,233,168,${(a-.6)*1.5})`;c.beginPath();c.arc(x,y,4,0,7);c.fill()}});
 }},
 brunnen:{platz:[66,60],zeichne(c){
  c.fillStyle='rgba(0,0,0,.3)';ellipse(c,0,4,66,22);c.fill();
  c.fillStyle='#4d4a6a';ellipse(c,0,0,62,22);c.fill();c.fillStyle='#625f84';ellipse(c,0,-5,62,22);c.fill();
  const gr=c.createRadialGradient(0,-6,4,0,-6,56);gr.addColorStop(0,'#46d6ff');gr.addColorStop(1,'#1f4a8a');c.fillStyle=gr;ellipse(c,0,-6,52,17);c.fill();
  c.fillStyle='#6d6a8a';c.fillRect(-6,-40,12,34);c.fillStyle='#7d7a9c';ellipse(c,0,-40,14,5);c.fill();
  c.fillStyle='#5f5c80';ellipse(c,0,-43,20,6);c.fill();
  c.strokeStyle='rgba(190,240,255,.7)';c.lineWidth=2.5;[-1,1].forEach(s=>{c.beginPath();c.moveTo(0,-48);c.quadraticCurveTo(s*16,-64,s*30,-12);c.stroke()});
  c.beginPath();c.moveTo(0,-45);c.lineTo(0,-62);c.stroke();
 },anim(c,g,t){
  /* Tropfen auf Bögen und Wellenringe */
  for(let i=0;i<10;i++){const p=(t*.9+i/10)%1;const s=i%2?1:-1;const x=s*30*p,y=-48-36*p+72*p*p;c.fillStyle=`rgba(200,245,255,${.9*(1-p)})`;c.beginPath();c.arc(x,y,2.2,0,7);c.fill()}
  for(let i=0;i<2;i++){const p=(t*.4+i/2)%1;c.strokeStyle=`rgba(200,245,255,${.45*(1-p)})`;c.lineWidth=1.5;ellipse(c,0,-6,12+p*36,(12+p*36)*.33);c.stroke()}
 }},
 ubahn:{platz:[48,84],zeichne(c){
  schatten(c,40,10);
  c.fillStyle='#4d4a6a';c.fillRect(-36,-14,52,22);c.fillStyle='#08060f';c.fillRect(-30,-10,40,16);
  c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1.5;for(let i=0;i<5;i++){c.beginPath();c.moveTo(-30,-8+i*3.4);c.lineTo(10,-8+i*3.4);c.stroke()}
  c.strokeStyle='#9a97b8';c.lineWidth=2.5;c.beginPath();c.moveTo(-32,-12);c.lineTo(-32,-26);c.lineTo(12,-26);c.lineTo(12,-12);c.stroke();
  c.fillStyle='#2e2b45';c.fillRect(27,-60,5,60);
  rundRechteck(c,16,-84,27,27,4);c.fillStyle='#1f5bd8';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
  c.fillStyle='#fff';c.font=`19px ${SCHRIFT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('U',29.5,-69.5);
 },anim(c,g,t,d){lichtfleck(c,29.5,-70,30,'#5096ff',.2+.15*Math.sin(t*1.6+hash('u'+dk(d))%5))}},
 bruecke:{boden:true,zeichne(c){
  /* Fußgängerbrücke vom Ufer über den Fluss (nach unten), mit Laternen */
  c.fillStyle='rgba(0,0,0,.35)';c.fillRect(-30,24,66,200);
  c.fillStyle='#4d4a6a';c.fillRect(-28,-8,56,232);c.fillStyle='#625f84';c.fillRect(-23,-8,46,232);
  c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=1.5;for(let y=4;y<222;y+=14){c.beginPath();c.moveTo(-23,y);c.lineTo(23,y);c.stroke()}
  c.strokeStyle='#c9c6e0';c.lineWidth=2.5;[-27,27].forEach(x=>{c.beginPath();c.moveTo(x,-8);c.lineTo(x,224);c.stroke()});
  BRUECKE_LAMPEN.forEach(([x,y])=>{c.fillStyle='#2e2b45';c.fillRect(x-1.5,y-24,3,24);lichtfleck(c,x,y-25,12,'#fff0be',.9);
   c.fillStyle='rgba(255,220,140,.16)';c.fillRect(x+(x<0?-22:8),y+6,14,60)});
 },anim(c,g,t){BRUECKE_LAMPEN.forEach(([x,y],i)=>{const a=.1+.08*Math.sin(t*1.3+i*2.1);c.fillStyle=`rgba(255,220,140,${a})`;c.fillRect(x+(x<0?-20:10)+Math.sin(t*1.8+i)*2,y+14,10,46)})}},
 spielhalle:{platz:[110,150],zeichne(c){
  schatten(c,108,16);
  c.fillStyle='#160c28';c.beginPath();c.moveTo(96,0);c.lineTo(110,-9);c.lineTo(110,-104);c.lineTo(96,-96);c.closePath();c.fill();
  const gr=c.createLinearGradient(0,-96,0,0);gr.addColorStop(0,'#3a1658');gr.addColorStop(1,'#1e0b33');c.fillStyle=gr;c.fillRect(-96,-96,192,96);
  c.fillStyle='#e2b13c';[-96,-40,40,92].forEach(x=>c.fillRect(x,-96,4,96));
  /* Glastür mit rotem Teppich */
  c.fillStyle='#ffe9b0';c.fillRect(-20,-50,40,50);c.strokeStyle='#e2b13c';c.lineWidth=3;c.strokeRect(-20,-50,40,50);c.beginPath();c.moveTo(0,-50);c.lineTo(0,0);c.stroke();
  c.fillStyle='#b3123a';c.beginPath();c.moveTo(-18,0);c.lineTo(18,0);c.lineTo(24,14);c.lineTo(-24,14);c.closePath();c.fill();
  /* Fenster mit Automaten-Symbolen */
  [[-68,-46,'🎰'],[66,-46,'🎲']].forEach(([x,y,e])=>{c.fillStyle='#120820';c.fillRect(x-22,y-22,44,40);c.strokeStyle='#ff3ea5';c.lineWidth=2;c.strokeRect(x-22,y-22,44,40);emoji(c,e,x,y-2,24)});
  /* Schild mit Glühbirnen-Rahmen */
  rundRechteck(c,-90,-140,180,36,8);c.fillStyle='#14081f';c.fill();c.strokeStyle='#ffc53d';c.lineWidth=3;c.stroke();
  neonText(c,'SPIELHALLE',0,-121.5,20,'#ffc53d');
  c.fillStyle='rgba(255,197,61,.35)';SPIELHALLE_BIRNEN.forEach(([x,y])=>{c.beginPath();c.arc(x,y,2.6,0,7);c.fill()});
  c.fillStyle='rgba(255,233,176,.2)';ellipse(c,0,8,60,12);c.fill();
 },anim(c,g,t){
  const k=Math.floor(t*9);
  SPIELHALLE_BIRNEN.forEach(([x,y],i)=>{if((i+k)%4<2){c.fillStyle='#fff3b0';c.beginPath();c.arc(x,y,2.8,0,7);c.fill();c.fillStyle='rgba(255,197,61,.3)';c.beginPath();c.arc(x,y,6,0,7);c.fill()}});
 }},
 partyboot:{platz:[100,82],zeichne(c){
  c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=2;ellipse(c,0,6,106,12);c.stroke();
  c.fillStyle='#1b2440';c.beginPath();c.moveTo(-96,-14);c.lineTo(100,-14);c.lineTo(80,8);c.lineTo(-84,8);c.closePath();c.fill();
  c.fillStyle='#f4efe6';c.fillRect(-90,-12,184,4);
  c.fillStyle='#2c2a4a';rundRechteck(c,-60,-44,112,30,6);c.fill();
  for(let i=0;i<7;i++){c.fillStyle=i%3===1?'#ff9ad5':'#ffd98a';c.fillRect(-52+i*14,-36,9,12)}
  c.strokeStyle='#9a97b8';c.lineWidth=2;c.beginPath();c.moveTo(-62,-50);c.lineTo(54,-50);c.stroke();
  [-74,74].forEach(x=>{c.beginPath();c.moveTo(x,-14);c.lineTo(x,-80);c.stroke()});
  c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;c.beginPath();c.moveTo(-74,-80);c.quadraticCurveTo(0,-48,74,-80);c.stroke();
  BOOT_LICHT.forEach(([x,y],i)=>{c.fillStyle=rgba(NEON[i%5],.55);c.beginPath();c.arc(x,y,2.6,0,7);c.fill()});
 },anim(c,g,t){
  BOOT_LICHT.forEach(([x,y],i)=>{if(Math.sin(t*3+i*1.1)>.2){const col=NEON[i%5];lichtfleck(c,x,y,7,col,.8)}});
  for(let i=0;i<5;i++){const col=NEON[i];c.strokeStyle=rgba(col,.22);c.lineWidth=3;const x=-70+i*34+Math.sin(t*1.4+i)*4;c.beginPath();c.moveTo(x-10,18+i%2*6);c.lineTo(x+10,18+i%2*6);c.stroke()}
 }}
};
/* Feste Maße/Varianten der Stadt-Deko (gleiche Deko = gleiches Aussehen in Cache und Animation). */
function hochhausMass(d){const r=zufallsFolge(hash('hh'+dk(d)));return{r,w:86+Math.floor(r()*4)*10,h:150+Math.floor(r()*5)*20,t:18,neon:NEON[Math.floor(r()*5)],ph:Math.floor(r()*7)}}
function schildMass(d){
 const h=hash('ns'+dk(d));const text=String((d&&d.text)||['BAR','OPEN','LIVE','24/7','HOTEL','DISCO'][h%6]).slice(0,12);
 const px=text.length>7?13:17;return{text,px,b:Math.max(64,text.length*px*.72+20),col:NEON[(h>>>3)%5],ph:h%50};
}
function barMass(d){
 const h=hash('bar'+dk(d));const text=String((d&&d.text)||['BAR','PUB','KNEIPE'][h%3]).slice(0,12);
 const px=text.length>7?12:15;return{text,px,b:Math.max(60,text.length*px*.72+20),col:NEON[(h>>>3)%5],ph:h%50};
}
const BAUM_LICHT=[[-20,-40],[-10,-50],[0,-44],[10,-54],[18,-42],[-4,-66],[8,-62],[-16,-53]];
const BRUECKE_LAMPEN=[[-27,30],[27,90],[-27,150],[27,210]];
const SPIELHALLE_BIRNEN=(()=>{const p=[];for(let x=-84;x<=84;x+=12){p.push([x,-143]);p.push([x,-101])}[-128,-115].forEach(y=>{p.push([-93,y]);p.push([93,y])});return p})();
const BOOT_LICHT=(()=>{const p=[];for(let i=1;i<12;i++){const s=i/12;const x=-74+148*s;const y=(1-s)*(1-s)*-80+2*(1-s)*s*-48+s*s*-80;p.push([x,y])}return p})();

/* ======================================================================
   neu(canvas, opt) – eine Brett-Ansicht
   ====================================================================== */
function neu(cv,opt){
 opt=opt||{};
 const SF=opt.tv?1.45:1;   // Schriftfaktor für Schilder/Zahlen auf dem Brett (TV: größer)
 const PCB=root.PCBretter,PCL=root.PCLogik,PCI=root.PCInhalte;
 const B=PCB.hole(opt.brett||'partyinsel');if(!B)throw new Error('Brett fehlt');
 const TH=B.thema||{};const FT=TH.felder||{};
 /* Brett-Stil: 'insel' (Standard, Partyinsel) oder 'stadt' (Neon-Stadt) – siehe Kopfkommentar */
 const STADT=(B.stil||'insel')==='stadt';
 const NEON_B=(Array.isArray(TH.neon)&&TH.neon.length)?TH.neon:NEON;
 const DAUER=Object.assign({},DAUER_STD,(root.PCLeiter&&root.PCLeiter.DAUER)||{});
 const ctx=cv.getContext('2d');
 const reduziert=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}})();
 const ton=n=>{try{opt.ton&&opt.ton(n)}catch(e){}};
 const vib=ms=>{try{opt.vibrieren&&opt.vibrieren(ms)}catch(e){}};
 const BW=B.groesse.b,BH=B.groesse.h*TILT;
 const FELD={};B.felder.forEach(f=>FELD[f.id]=f);
 const pj=f=>({x:f.x,y:f.y*TILT});            // Feld → projizierte Koordinaten

 /* Zustand */
 let W=1,H=1,dpr=1,zerstoert=false,pausiert=false;
 const cam={x:BW/2,y:BH/2,z:.3,zt:.3,tx:BW/2,ty:BH/2};
 let modus='folge',folgeUid=null,aktivUid=null,blick=null;   // blick = {x,y,bis} kurzer Schwenk
 let S=null;let pokalFeld=null,fallen={},sperren={};
 const figs={};let reihe=[];                     // uid → Figur
 const queue=[];let aktuell=null;let leerFns=[];
 const floats=[],konf=[],ringe=[];let wuerfelFx=null,radFx=null,wackel=null,glanz=null;
 const teile=[];let vignette=null;               // Teilchen (Funken, Münzen, Sterne – Weltkoordinaten), rote Vignette
 let vorschau=null,vorschauKarte=null;           // Weg-Vorschau {uid,feld,rest} → Karte feldId→Abstand
 let faecherUnruhig=false,dtS=1/60;              // Figuren gleiten noch in ihre Fächer-Plätze; Sekunden seit letztem Bild
 let wahl=null;                                  // {art:'weg'|'feld', optionen, fn, von}
 const zeiger=new Map();let geste=null;let letzteBeruehrung=0;

 /* ---------- Sprites ---------- */
 const neuCanvas=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(b));c.height=Math.max(1,Math.ceil(h));return c};
 /* Alles Teure (Verläufe, weiche Schatten, Glanz) wird hier EINMAL in kleine Canvas-Sprites
    gezeichnet; pro Bild kostet ein Feld/eine Figur/ein Effekt dann nur noch drawImage. */
 const feldSprite={};
 /* Ein Feld-Plättchen zeichnen. Ursprung = Mitte der Oberseite, Welteinheiten, px = Pixel je Einheit.
    Normale Felder: runde Scheibe mit Kante, Glanz, Symbol. Sonderfelder mit eigenem Charakter:
    start = Zielflaggen-Rand + „START“, laden = eckiges Plättchen mit Markisen-Streifen,
    bank = Münzstapel mit geriffelter Kante, teleport = Portal mit Wirbel. */
 function feldZeichnen(x,typ,px){
  const fb=FT[typ]||'#888';const R=FELD_R*(SONDER[typ]||1);const ry=R*TILT;
  const eckig=typ==='laden';const D=typ==='bank'?10:7;const hb=eckig?R*.92:R;
  const form=(dy,ein)=>{const r=R-(ein||0);
   if(eckig){x.save();x.translate(0,dy);x.scale(1,TILT);rundRechteck(x,-r*.92,-r*.92,r*1.84,r*1.84,r*.42);x.restore()}
   else ellipse(x,0,dy,r,r*TILT)};
  /* weicher Schatten: zarte Ellipsen übereinander (wirkt wie Unschärfe, kostet nur hier) */
  for(let i=0;i<5;i++){const r=R+9-i*2.4;x.fillStyle='rgba(0,0,0,.075)';ellipse(x,3,D+5,r,r*TILT);x.fill()}
  /* Bank: zweite Münze darunter (Stapel) */
  if(typ==='bank'){x.fillStyle=farbe(fb,-.55);ellipse(x,3,D+5,R,ry);x.fill();x.fillRect(-R+3,D-1,2*R,6)}
  /* Seitenkante: Zylinder mit Rundungs-Verlauf */
  const sg=x.createLinearGradient(-hb,0,hb,0);sg.addColorStop(0,farbe(fb,-.62));sg.addColorStop(.3,farbe(fb,-.22));sg.addColorStop(.62,farbe(fb,-.36));sg.addColorStop(1,farbe(fb,-.66));
  x.fillStyle=sg;form(D);x.fill();x.fillRect(-hb,0,2*hb,D);
  if(typ==='bank'){x.strokeStyle='rgba(90,55,0,.35)';x.lineWidth=.9;x.beginPath();
   for(let xx=-R+2;xx<R-1;xx+=3.2){const ys=ry*Math.sqrt(Math.max(0,1-(xx/R)*(xx/R)));x.moveTo(xx,ys+1);x.lineTo(xx,ys+D-.5)}x.stroke()}
  if(eckig){/* Markise: Streifen auf der Vorderkante */
   x.save();form(D);x.rect(-hb,0,2*hb,D);x.clip();x.fillStyle='rgba(255,255,255,.85)';
   for(let xx=-hb;xx<hb;xx+=R*.36)x.fillRect(xx,0,R*.18,ry+D+2);x.restore()}
  /* Oberseite */
  let tg;
  if(typ==='teleport'){tg=x.createRadialGradient(0,0,1,0,0,R);tg.addColorStop(0,'#ffffff');tg.addColorStop(.28,farbe(fb,.4));tg.addColorStop(.7,fb);tg.addColorStop(1,farbe(fb,-.5))}
  else{tg=x.createRadialGradient(-R*.32,-ry*.7,1,0,0,R*1.1);tg.addColorStop(0,farbe(fb,.5));tg.addColorStop(.55,fb);tg.addColorStop(1,farbe(fb,-.16))}
  x.fillStyle=tg;form(0);x.fill();
  /* Rand */
  if(typ==='start'){/* Zielflaggen-Rand: schwarz-weiße Felder rundherum */
   const n=18;for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;x.fillStyle=i%2?'#1d2133':'#ffffff';
    x.beginPath();x.ellipse(0,0,R-.8,(R-.8)*TILT,0,a0,a1);x.ellipse(0,0,R-7,(R-7)*TILT,0,a1,a0,true);x.closePath();x.fill()}
   x.strokeStyle='rgba(29,33,51,.55)';x.lineWidth=1.2;ellipse(x,0,0,R-7,(R-7)*TILT);x.stroke()}
  else if(typ==='bank'){x.strokeStyle='#fff1b0';x.lineWidth=2.4;form(0,1.4);x.stroke();
   x.strokeStyle='rgba(120,80,0,.45)';x.lineWidth=2;form(0,R*.28);x.stroke();
   x.strokeStyle='rgba(255,255,255,.45)';x.lineWidth=1;ellipse(x,0,1.4,R*.72,R*.72*TILT);x.stroke()}
  else if(typ==='teleport'){x.strokeStyle='#d9c9ff';x.lineWidth=2.5;form(0,1.4);x.stroke();
   for(let a=0;a<3;a++)for(let j=0;j<14;j++){const t=j/13,w=a*2.094+t*4.2,rr=R*.14+t*R*.72;x.fillStyle=`rgba(255,255,255,${.85-.45*t})`;
    x.beginPath();x.arc(Math.cos(w)*rr,Math.sin(w)*rr*TILT,.8+1.6*t,0,7);x.fill()}
   for(let i=0;i<10;i++){const w=i/10*Math.PI*2;x.fillStyle=i%2?'#7CF5E8':'#ffffff';x.beginPath();x.arc(Math.cos(w)*(R-4.5),Math.sin(w)*(R-4.5)*TILT,1.6,0,7);x.fill()}}
  else{x.lineWidth=3;x.strokeStyle='rgba(255,255,255,.95)';form(0,1.6);x.stroke();
   x.lineWidth=1.4;x.strokeStyle='rgba(0,0,0,.13)';form(0,5.6);x.stroke()}
  /* Glanzlicht */
  x.fillStyle='rgba(255,255,255,.3)';ellipse(x,-R*.16,-ry*.46,R*.55,R*.16);x.fill();
  x.fillStyle='rgba(255,255,255,.75)';ellipse(x,-R*.52,-ry*.36,2.6,1.6);x.fill();
  /* Symbol (mit leichtem Schlagschatten, nur im Sprite) */
  const sym=SYMBOL[typ];
  if(sym){x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=2.5*px;x.shadowOffsetY=1.2*px;
   emoji(x,sym,0,typ==='start'?-5:-2,R*(typ==='start'?.74:typ==='teleport'?.72:.92));x.restore()}
  else{const a=R*.4,lw=R*.25;x.lineCap='round';
   const strich=(col,dy)=>{x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.moveTo(-a,dy-1);x.lineTo(a,dy-1);if(typ==='blau'){x.moveTo(0,dy-1-a*.85);x.lineTo(0,dy-1+a*.85)}x.stroke()};
   strich('rgba(0,0,0,.22)',1.8);strich('#ffffff',0)}
  if(typ==='start'){x.fillStyle='#2a3f5f';x.font=`${R*.27}px ${SCHRIFT}`;x.textAlign='center';x.textBaseline='middle';x.fillText('START',0,ry*.52)}
 }
 /* Feld-Sprite in drei Auflösungen (MIP): nah scharf, weit ohne Flimmern. */
 function baueFeldSprite(typ){
  const R=FELD_R*(SONDER[typ]||1);const gross=Math.ceil((R+18)*2);
  const stufen=MIP.map(px=>{const c=neuCanvas(gross*px,gross*px);const x=c.getContext('2d');x.scale(px,px);x.translate(gross/2,gross/2);feldZeichnen(x,typ,px);return c});
  feldSprite[typ]={stufen,b:gross,h:gross};
 }
 let pokalSprite=null,falleSprite=null,sperreSprite=null;
 function baueKleinSprite(t,px){const c=neuCanvas(px*1.3,px*1.3);const x=c.getContext('2d');emoji(x,t,c.width/2,c.height/2+px*.05,px);return c}
 /* Avatar-Scheibe: Spielerfarbe als Ring (Verlauf), dunkle Kante für Kontrast, Glanz oben. */
 function figSprite(f){
  const g=(RA+6)*2;const c=neuCanvas(g*SPF,g*SPF);const x=c.getContext('2d');x.scale(SPF,SPF);x.translate(g/2,g/2);
  x.fillStyle='rgba(0,0,0,.32)';x.beginPath();x.arc(0,1.3,RA+5,0,7);x.fill();
  const rg=x.createLinearGradient(0,-RA-4,0,RA+4);rg.addColorStop(0,farbe(f.farbe,.35));rg.addColorStop(1,farbe(f.farbe,-.3));
  x.fillStyle=rg;x.beginPath();x.arc(0,0,RA+4,0,7);x.fill();
  x.save();x.beginPath();x.arc(0,0,RA,0,7);x.clip();
  if(f.bild&&f.bild.complete&&f.bild.naturalWidth)x.drawImage(f.bild,-RA,-RA,RA*2,RA*2);
  else{x.fillStyle=farbe(f.farbe,-.3);x.fillRect(-RA,-RA,RA*2,RA*2);x.fillStyle='#fff';x.font=`${RA}px ${SCHRIFT}`;x.textAlign='center';x.textBaseline='middle';x.fillText((f.name||'?').slice(0,1).toUpperCase(),0,1)}
  x.fillStyle='rgba(255,255,255,.2)';ellipse(x,-RA*.1,-RA*.58,RA*.8,RA*.4);x.fill();
  x.fillStyle='rgba(0,0,0,.12)';ellipse(x,0,RA*.98,RA*1.1,RA*.45);x.fill();
  x.restore();x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=1.6;x.beginPath();x.arc(0,0,RA+.8,0,7);x.stroke();
  x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.4;x.beginPath();x.arc(0,0,RA+3,Math.PI*1.12,Math.PI*1.62);x.stroke();
  f.sprite=c;f.spriteG=g;
 }
 /* Spielstein (Sockel + Hals) je Spielerfarbe, Fußpunkt bei fy. */
 const steinCache={};
 function steinSprite(col){
  if(steinCache[col])return steinCache[col];
  const b=44,h=44,fy=34;const c=neuCanvas(b*SPF,h*SPF);const x=c.getContext('2d');x.scale(SPF,SPF);x.translate(b/2,fy);
  const sg=x.createLinearGradient(-18,0,18,0);sg.addColorStop(0,farbe(col,-.6));sg.addColorStop(.38,farbe(col,-.18));sg.addColorStop(1,farbe(col,-.62));
  x.fillStyle=sg;ellipse(x,0,1,18,7.4);x.fill();x.fillRect(-18,-5,36,6);
  const tg=x.createRadialGradient(-6,-8,1,0,-5,20);tg.addColorStop(0,farbe(col,.5));tg.addColorStop(1,col);x.fillStyle=tg;ellipse(x,0,-5,18,7.4);x.fill();
  x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.1;ellipse(x,0,-5,16.6,6.4);x.stroke();
  const hg=x.createLinearGradient(-6,0,6,0);hg.addColorStop(0,farbe(col,-.45));hg.addColorStop(.35,farbe(col,.28));hg.addColorStop(1,farbe(col,-.5));
  x.fillStyle=hg;x.beginPath();x.moveTo(-6.5,-6);x.lineTo(-3.6,-29);x.lineTo(3.6,-29);x.lineTo(6.5,-6);x.closePath();x.fill();
  x.fillStyle=farbe(col,-.12);ellipse(x,0,-29,6.4,2.6);x.fill();
  return steinCache[col]={c,b,h,fy};
 }
 /* kleine runde Sprites (Schatten, Funken je Farbe, Vignette je Farbe) */
 function rundSprite(n,stops){const c=neuCanvas(n,n);const x=c.getContext('2d');const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);stops.forEach(([o,f])=>g.addColorStop(o,f));x.fillStyle=g;x.fillRect(0,0,n,n);return c}
 const punktCache={},vigCache={};
 const punktSprite=col=>punktCache[col]||(punktCache[col]=rundSprite(24,[[0,'rgba(255,255,255,1)'],[.35,rgba(col,1)],[1,rgba(col,0)]]));
 function vignetteSprite(col){if(vigCache[col])return vigCache[col];const n=128;const c=neuCanvas(n,n);const x=c.getContext('2d');
  const g=x.createRadialGradient(n/2,n/2,n*.3,n/2,n/2,n*.72);g.addColorStop(0,rgba(col,0));g.addColorStop(1,rgba(col,.9));x.fillStyle=g;x.fillRect(0,0,n,n);return vigCache[col]=c}
 let schattenSprite=null,kegelSprite=null,markSprite=null,muenzSprite=null,sternSprite=null,glanzSprite=null,wirbelSprite=null,pfeilSprite=null;
 function baueEffektSprites(){
  schattenSprite=rundSprite(64,[[0,'rgba(0,0,0,.45)'],[.55,'rgba(0,0,0,.22)'],[1,'rgba(0,0,0,0)']]);
  /* Lichtkegel über der aktiven Figur (Strahl von oben + Lichtfleck am Boden) */
  {const b=100,h=190,px=1.5,fy=h-22;const c=neuCanvas(b*px,h*px);const x=c.getContext('2d');x.scale(px,px);
   const g=x.createLinearGradient(0,0,0,fy);g.addColorStop(0,'rgba(255,226,122,0)');g.addColorStop(1,'rgba(255,226,122,.3)');
   x.fillStyle=g;x.beginPath();x.moveTo(b/2-8,0);x.lineTo(b/2+8,0);x.lineTo(b/2+34,fy);x.lineTo(b/2-34,fy);x.closePath();x.fill();
   x.save();x.translate(b/2,fy);x.scale(1,.42);const r=x.createRadialGradient(0,0,4,0,0,48);r.addColorStop(0,'rgba(255,226,122,.8)');r.addColorStop(1,'rgba(255,226,122,0)');
   x.fillStyle=r;x.beginPath();x.arc(0,0,48,0,7);x.fill();x.restore();kegelSprite={c,b,h,fy}}
  /* Weg-Vorschau: weicher Goldschein unter dem Feld */
  {const r=FELD_R*1.6,b=r*2,h=r*2*TILT,px=1.5;const c=neuCanvas(b*px,h*px);const x=c.getContext('2d');x.scale(px,px);x.translate(b/2,h/2);x.scale(1,TILT);
   const g=x.createRadialGradient(0,0,FELD_R*.8,0,0,r);g.addColorStop(0,'rgba(255,214,90,1)');g.addColorStop(.45,'rgba(255,200,60,.75)');g.addColorStop(1,'rgba(255,190,40,0)');
   x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();markSprite={c,b,h}}
  /* Münze */
  {const r=8,px=3,b=r*2+2;const c=neuCanvas(b*px,b*px);const x=c.getContext('2d');x.scale(px,px);x.translate(b/2,b/2);
   x.fillStyle='#a8740c';x.beginPath();x.arc(0,.8,r,0,7);x.fill();
   const g=x.createRadialGradient(-3,-3,1,0,0,r);g.addColorStop(0,'#fff6c2');g.addColorStop(.5,'#ffd23f');g.addColorStop(1,'#e0a10f');x.fillStyle=g;x.beginPath();x.arc(0,0,r-.6,0,7);x.fill();
   x.strokeStyle='rgba(150,95,0,.55)';x.lineWidth=1.2;x.beginPath();x.arc(0,0,r*.62,0,7);x.stroke();
   x.fillStyle='rgba(150,95,0,.6)';x.fillRect(-1,-3.4,2,6.8);x.fillStyle='rgba(255,255,255,.8)';ellipse(x,-3,-3.4,2,1.2);x.fill();muenzSprite={c,b}}
  /* Funkelstern */
  {const b=24,px=2;const c=neuCanvas(b*px,b*px);const x=c.getContext('2d');x.scale(px,px);x.translate(b/2,b/2);
   const g=x.createRadialGradient(0,0,0,0,0,12);g.addColorStop(0,'rgba(255,255,230,1)');g.addColorStop(.3,'rgba(255,230,140,.7)');g.addColorStop(1,'rgba(255,210,80,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,12,0,7);x.fill();
   x.fillStyle='#fffbe6';x.beginPath();x.moveTo(0,-11);x.quadraticCurveTo(1.2,-1.2,11,0);x.quadraticCurveTo(1.2,1.2,0,11);x.quadraticCurveTo(-1.2,1.2,-11,0);x.quadraticCurveTo(-1.2,-1.2,0,-11);x.fill();sternSprite={c,b}}
  /* Strahlenkranz (Pokal, Pokal-Kauf) */
  {const r=80,px=1.5,b=r*2;const c=neuCanvas(b*px,b*px);const x=c.getContext('2d');x.scale(px,px);x.translate(r,r);
   const g=x.createRadialGradient(0,0,3,0,0,r*.85);g.addColorStop(0,'rgba(255,236,150,.85)');g.addColorStop(1,'rgba(255,200,60,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,r*.85,0,7);x.fill();
   for(let i=0;i<10;i++){x.rotate(Math.PI/5);const s=x.createLinearGradient(0,0,0,-r);s.addColorStop(0,'rgba(255,240,170,.6)');s.addColorStop(1,'rgba(255,240,170,0)');
    x.fillStyle=s;const w=i%2?4.5:8;x.beginPath();x.moveTo(0,0);x.lineTo(-w,-r);x.lineTo(w,-r);x.closePath();x.fill()}glanzSprite={c,b}}
  /* Teleport-Wirbel */
  {const r=56,px=2,b=r*2;const c=neuCanvas(b*px,b*px);const x=c.getContext('2d');x.scale(px,px);x.translate(r,r);
   const g=x.createRadialGradient(0,0,2,0,0,r);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.3,'rgba(170,140,255,.55)');g.addColorStop(1,'rgba(122,92,255,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();
   for(let a=0;a<3;a++)for(let j=0;j<18;j++){const t=j/17,w=a*2.094+t*4.6,rr=6+t*(r-10);x.fillStyle=`rgba(${a===1?'124,245,232':'235,225,255'},${.95-.6*t})`;x.beginPath();x.arc(Math.cos(w)*rr,Math.sin(w)*rr,1.2+2.4*(1-t),0,7);x.fill()}
   wirbelSprite={c,b}}
  /* Kreuzungs-Pfeil (zeigt nach +x) */
  const pfeil=(fn)=>{const b=80,h=64,px=2;const c=neuCanvas(b*px,h*px);const x=c.getContext('2d');x.scale(px,px);x.translate(b/2,h/2);
   x.beginPath();x.moveTo(32,0);x.lineTo(-2,-26);x.lineTo(-2,-11);x.lineTo(-30,-11);x.lineTo(-30,11);x.lineTo(-2,11);x.lineTo(-2,26);x.closePath();fn(x);return{c,b,h}};
  pfeilSprite=pfeil(x=>{const g=x.createLinearGradient(0,-26,0,26);g.addColorStop(0,'#FFE58A');g.addColorStop(.5,'#FFC53D');g.addColorStop(1,'#F29A12');x.fillStyle=g;x.fill();
   x.strokeStyle='#6E4600';x.lineWidth=3.5;x.lineJoin='round';x.stroke();
   x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=2;x.lineCap='round';x.beginPath();x.moveTo(-26,-6.5);x.lineTo(0,-6.5);x.lineTo(0,-18);x.stroke()});
 }

 /* ---------- Hintergrund-Cache (Meer/Stadt, Insel/Viertel, Wege, Deko) ---------- */
 let cache=null,K=.8;
 function baueCache(){
  K=klemm(dpr*.5,.6,1.1);           // Auflösung des Hintergrund-Caches (Pixel je Welteinheit)
  const CW=BW+2*RAND,CH=BH+2*RAND;cache=neuCanvas(CW*K,CH*K);const c=cache.getContext('2d');
  c.setTransform(K,0,0,K,RAND*K,RAND*K);
  if(STADT)stadtBoden(c,CW,CH);else inselBoden(c,CW,CH);
  /* Boden-Deko (Lagune, Schlucht, Vulkan, Steg, Brücke) */
  const deko=B.deko.slice().sort((a,b)=>a.y-b.y);
  for(const d of deko){const D=DEKO[d.art];if(D&&D.boden)dekoZeichnen(c,d,D)}
  /* Wege */
  if(STADT){wegeStadt(c);feldLeuchten(c)}else wegeZeichnen(c);
  /* Stehende Deko, von hinten nach vorne */
  for(const d of deko){const D=DEKO[d.art];if(D&&!D.boden)dekoZeichnen(c,d,D)}
 }
 /* Stil 'insel': Meer mit Wellen, Insel aus dem Umriss (Strand, Gras, Klippe). */
 function inselBoden(c,CW,CH){
  /* Meer */
  const mg=c.createLinearGradient(0,-RAND,0,BH+RAND);mg.addColorStop(0,TH.wasserTief||'#0a6fa8');mg.addColorStop(.5,TH.wasser||'#1fb5d6');mg.addColorStop(1,TH.wasserTief||'#0a6fa8');
  c.fillStyle=mg;c.fillRect(-RAND,-RAND,CW,CH);
  const r=zufallsFolge(7);c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=3;c.lineCap='round';
  for(let i=0;i<260;i++){const x=-RAND+r()*CW,y=-RAND+r()*CH;const w=14+r()*26;c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x-w/2,y-6,x,y);c.quadraticCurveTo(x+w/2,y+6,x+w,y);c.stroke()}
  /* Flachwasser, Schaum, Klippe, Strand, Gras */
  const U=B.umriss;
  inselPfad(c,U);c.strokeStyle='rgba(143,240,245,.55)';c.lineWidth=170;c.lineJoin='round';c.stroke();
  c.strokeStyle='rgba(190,250,252,.6)';c.lineWidth=80;c.stroke();
  inselPfad(c,U,26);c.fillStyle=farbe(TH.sandDunkel||'#e0b866',-.25);c.fill();
  inselPfad(c,U,14);c.fillStyle=TH.sandDunkel||'#e0b866';c.fill();
  inselPfad(c,U);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=9;c.stroke();
  c.fillStyle=TH.sand||'#f6d98f';c.fill();
  c.save();inselPfad(c,U);c.clip();
  c.fillStyle=TH.gras||'#5cc65a';c.fillRect(-RAND,-RAND,CW,CH);
  /* Vulkan-Gegend felsig, Dorf etwas heller */
  const zone=(x,y,rx,ry,f)=>{const g=c.createRadialGradient(x,y*TILT,10,x,y*TILT,rx);g.addColorStop(0,f);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.save();c.translate(x,y*TILT);c.scale(1,ry/rx);c.translate(-x,-y*TILT);c.beginPath();c.arc(x,y*TILT,rx,0,7);c.fill();c.restore()};
  for(const d of B.deko)if(d.art==='vulkan')zone(d.x,d.y+60,520*d.g/1.4,300,'rgba(120,95,80,.75)');
  const r2=zufallsFolge(11);
  for(let i=0;i<520;i++){const x=r2()*BW,y=r2()*BH;c.fillStyle=r2()<.5?rgba(TH.grasDunkel||'#2f9446',.22):'rgba(255,255,255,.08)';ellipse(c,x,y,6+r2()*16,3+r2()*6);c.fill()}
  inselPfad(c,U);c.strokeStyle=rgba(TH.sand||'#f6d98f',.55);c.lineWidth=210;c.stroke();
  c.strokeStyle=TH.sand||'#f6d98f';c.lineWidth=165;c.stroke();
  c.restore();
 }
 function dekoZeichnen(c,d,D){c.save();c.translate(d.x,d.y*TILT);c.scale(d.g||1,d.g||1);try{D.zeichne(c,d.g||1,d)}catch(e){}c.restore()}

 /* ---------- Stil 'stadt': Nacht-Asphalt, Häuserblöcke, Gewässer ---------- */
 /* Proben entlang aller Wege (projiziert) – dort bleiben die Blöcke frei. */
 let wegProben=null;
 function wegProbenBauen(){
  wegProben=[];
  for(const f of B.felder)for(const n of f.nach||[]){const g=FELD[n];if(!g)continue;const ax=f.x,ay=f.y*TILT,bx=g.x,by=g.y*TILT,l=Math.hypot(bx-ax,by-ay)||1;
   for(let s=0;s<=l;s+=14)wegProben.push({x:ax+(bx-ax)*s/l,y:ay+(by-ay)*s/l})}
 }
 const imWasser=(x,yp)=>(B.gewaesser||[]).some(w=>punktInVieleck(x,yp/TILT,w.punkte));
 /* Darf an dieser Stelle (Rechteck in projizierten Koordinaten) ein Haus stehen? */
 function blockFrei(x,y,w,h){
  const R=40;
  for(const p of wegProben)if(p.x>x-R&&p.x<x+w+R&&p.y>y-R&&p.y<y+h+R)return false;
  for(const d of B.deko){const D=DEKO[d.art];const pl=(D&&D.platz)||[60,100];const g=d.g||1;
   const x0=d.x-pl[0]*g-12,x1=d.x+pl[0]*g+12,y0=d.y*TILT-pl[1]*g-12,y1=d.y*TILT+16;
   if(x0<x+w&&x1>x&&y0<y+h&&y1>y)return false}
  if(imWasser(x,y+h)||imWasser(x+w,y+h)||imWasser(x+w/2,y+h/2)||imWasser(x,y)||imWasser(x+w,y))return false;
  return true;
 }
 /* Häuserblöcke im Raster (Straßen dazwischen). hell = im beleuchteten Viertel. Gleicher Zufall
    in beiden Durchgängen → gleiche Blöcke, nur unterschiedlich hell. */
 function bloecke(c,hell){
  const r=zufallsFolge(41),ZB=150,ZH=118,STR=36;
  const dunkel=hell?0:-.35;const fenster=TH.fenster||'#ffd98a';if(hell)fensterListe.length=0;
  /* Straßenraster: gestrichelte Mittellinien */
  c.strokeStyle=hell?'rgba(255,255,255,.07)':'rgba(255,255,255,.035)';c.lineWidth=2;c.setLineDash([10,14]);
  for(let gy=-RAND;gy<BH+RAND;gy+=ZH){c.beginPath();c.moveTo(-RAND,gy);c.lineTo(BW+RAND,gy);c.stroke()}
  for(let gx=-RAND;gx<BW+RAND;gx+=ZB){c.beginPath();c.moveTo(gx,-RAND);c.lineTo(gx,BH+RAND);c.stroke()}
  c.setLineDash([]);
  /* ein Haus: Fassade (Südseite) mit Fenstern, Dach mit Lüfter, selten eine Neonkante */
  const haus=(x,y,w,t,h,kante,kf,luefter)=>{
   c.fillStyle=farbe(TH.block||'#25223d',dunkel);c.fillRect(x,y+t-h,w,h);
   c.fillStyle=farbe(TH.dach||'#34305a',dunkel);c.fillRect(x,y-h,w,t);
   c.strokeStyle='rgba(255,255,255,.06)';c.lineWidth=2;c.strokeRect(x+1,y-h+1,w-2,t-2);
   if(luefter<.6&&w>34){c.fillStyle=farbe(TH.dach||'#34305a',dunkel-.2);c.fillRect(x+6+luefter*(w-30),y-h+Math.min(8,t/4),14,Math.min(10,t/3))}
   if(kante<.14){c.strokeStyle=rgba(kf,hell?.55:.22);c.lineWidth=2;c.strokeRect(x+2,y-h+2,w-4,t-4)}
   const sp=Math.floor((w-8)/12),zl=Math.max(0,Math.floor((h-6)/12));
   for(let i=0;i<zl;i++)for(let j=0;j<sp;j++){if(r()<.32){const fx=x+6+j*12,fy=y+t-h+5+i*12;c.fillStyle=hell?fenster:rgba(fenster,.35);c.fillRect(fx,fy,6,7);
    /* eigener Zufall (hash) – r() darf hier nicht mitlaufen, sonst ändern sich die Blöcke */
    if(hell&&fensterListe.length<600){const hz=hash(fx+','+fy);if(hz%3===0&&punktInVieleck(fx,fy/TILT,B.umriss))fensterListe.push({x:fx,y:fy,ph:(hz%1000)/159,tv:hz%11===0})}}}
  };
  for(let gy=-RAND;gy<BH+RAND;gy+=ZH)for(let gx=-RAND;gx<BW+RAND;gx+=ZB){
   const n=r()<.45?2:1,bw=(ZB-STR)/n;
   for(let k=0;k<n;k++){
    const x=gx+STR/2+k*bw+(n>1?2:0),w=bw-(n>1?4:0),y=gy+STR/2,t=ZH-STR;
    const h=14+Math.floor(r()*4)*9,kante=r(),kf=NEON_B[Math.floor(r()*NEON_B.length)],luefter=r();
    const klein=[r(),r(),r(),r()];
    if(blockFrei(x,y-h,w,t+h)){haus(x,y,w,t,h,kante,kf,luefter);continue}
    /* passt das große Haus nicht (Weg/Deko/Wasser zu nah), dann kleine Häuser in die Viertel */
    for(let q=0;q<4;q++){const qw=w/2-4,qt=t/2-4,qx=x+(q%2)*(w/2+4),qy=y+(q>>1)*(t/2+4),qh=10+Math.floor(klein[q]*3)*7;
     if(qw>18&&blockFrei(qx,qy-qh,qw,qt+qh))haus(qx,qy,qw,qt,qh,kante*(q+2),kf,klein[q])}
   }
  }
  /* Lichtpfützen der Straßenlaternen an Kreuzungen */
  if(hell){const r2=zufallsFolge(43);
   for(let gy=-RAND;gy<BH+RAND;gy+=ZH)for(let gx=-RAND;gx<BW+RAND;gx+=ZB)if(r2()<.3)lichtfleck(c,gx,gy,46,r2()<.8?'#ffd27a':NEON_B[Math.floor(r2()*NEON_B.length)],.13)}
 }
 /* Gewässer: erst alle Kaimauern, dann alle Wasserflächen (so verschmelzen Fluss und Becken),
    dann Spiegelungen der Uferlichter. */
 function gewaesserZeichnen(c){
  const W=B.gewaesser||[];const pfad=w=>w.weich?inselPfad(c,w.punkte):vieleckPfad(c,w.punkte);
  c.lineJoin='round';
  for(const w of W){pfad(w);c.strokeStyle=TH.kai||'#4d4a6a';c.lineWidth=16;c.stroke()}
  for(const w of W){const ys=w.punkte.map(p=>p.y*TILT);const gr=c.createLinearGradient(0,Math.min(...ys),0,Math.min(Math.max(...ys),BH+RAND));
   gr.addColorStop(0,TH.wasser||'#1f4a8a');gr.addColorStop(1,TH.wasserTief||'#0a1532');pfad(w);c.fillStyle=gr;c.fill()}
  for(const w of W){
   c.save();pfad(w);c.clip();const r=zufallsFolge(hash(w.name||'w'));
   const xs=w.punkte.map(p=>p.x),ys=w.punkte.map(p=>p.y);
   const x0=Math.max(-RAND,Math.min(...xs)),x1=Math.min(BW+RAND,Math.max(...xs)),y0=Math.min(...ys),y1=Math.min(Math.max(...ys),(BH+RAND)/TILT);
   /* Lichtsäulen: Spiegelung der Uferlichter, von der Oberkante nach unten */
   for(let x=x0+20;x<x1;x+=34+r()*40){
    let y=y0;while(y<y1&&!punktInVieleck(x,y,w.punkte))y+=6;if(y>=y1)continue;
    const col=r()<.55?'#ffd27a':NEON_B[Math.floor(r()*NEON_B.length)];const n=4+Math.floor(r()*5);
    for(let i=0;i<n;i++){const l=(14+r()*16)*(1-i/n*.5);c.strokeStyle=rgba(col,.34*(1-i/n));c.lineWidth=3.5;c.beginPath();c.moveTo(x-l/2+(r()-.5)*6,y*TILT+8+i*9);c.lineTo(x+l/2,y*TILT+8+i*9);c.stroke()}
   }
   /* leichte Wellen */
   c.strokeStyle='rgba(160,190,255,.08)';c.lineWidth=2;
   for(let i=0;i<90;i++){const x=x0+r()*(x1-x0),y=(y0+r()*(y1-y0))*TILT,l=10+r()*24;c.beginPath();c.moveTo(x-l,y);c.quadraticCurveTo(x,y-4,x+l,y);c.stroke()}
   c.restore();
  }
 }
 function stadtBoden(c,CW,CH){
  if(!wegProben)wegProbenBauen();
  const U=B.umriss;
  /* Außenstadt: gedimmte Häuserblöcke */
  c.fillStyle=TH.nacht||'#110e22';c.fillRect(-RAND,-RAND,CW,CH);
  bloecke(c,false);
  c.fillStyle='rgba(6,4,16,.5)';c.fillRect(-RAND,-RAND,CW,CH);
  /* das beleuchtete Viertel (umriss) */
  c.save();inselPfad(c,U);c.clip();
  c.fillStyle=TH.asphalt||'#1d1b30';c.fillRect(-RAND,-RAND,CW,CH);
  bloecke(c,true);
  c.restore();
  inselPfad(c,U);c.strokeStyle=rgba(NEON_B[1],.2);c.lineWidth=5;c.lineJoin='round';c.stroke();
  gewaesserZeichnen(c);
  /* Rand des Caches weich in die Nachtfarbe auslaufen lassen (TV/weit: keine harte Kante) */
  const N=TH.nacht||'#110e22',V=150;
  [[-RAND,0,-RAND+V,0,-RAND,-RAND,V,CH],[BW+RAND,0,BW+RAND-V,0,BW+RAND-V,-RAND,V,CH],[0,-RAND,0,-RAND+V,-RAND,-RAND,CW,V],[0,BH+RAND,0,BH+RAND-V,-RAND,BH+RAND-V,CW,V]]
   .forEach(([x0,y0,x1,y1,rx,ry,rw,rh])=>{const gr=c.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,N);gr.addColorStop(1,rgba(N,0));c.fillStyle=gr;c.fillRect(rx,ry,rw,rh)});
 }
 /* Wege als Straßen: Leuchtsaum, Gehweg, Fahrbahn, Brücken, Mittellinie (Farbe je Bereich), Pfeile. */
 function wegeStadt(c){
  const seg=[];for(const f of B.felder)for(const n of f.nach||[]){const g=FELD[n];if(g)seg.push([f,g])}
  const alle=(dy)=>{for(const [a,b] of seg){c.beginPath();c.moveTo(a.x,a.y*TILT+(dy||0));c.lineTo(b.x,b.y*TILT+(dy||0));c.stroke()}};
  c.lineCap='round';c.lineJoin='round';
  c.strokeStyle=rgba(TH.wegLicht||'#9a6bff',.16);c.lineWidth=94;alle();
  c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=68;alle(4);
  c.strokeStyle=TH.sand||'#5a5678';c.lineWidth=62;alle();
  c.strokeStyle=TH.fahrbahn||'#2a2840';c.lineWidth=42;alle();
  /* Brücken: beide Felder heißen „…brücke“ → Brückendeck mit Geländer über das Wasser */
  for(const [a,b] of seg){if(!(/brücke/i.test(a.name||'')&&/brücke/i.test(b.name||'')))continue;
   const dx=b.x-a.x,dy=(b.y-a.y)*TILT,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux,E=38;
   const ax=a.x-ux*E,ay=a.y*TILT-uy*E,bx=b.x+ux*E,by=b.y*TILT+uy*E;
   const linie=(o,w,col,dy0)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(ax+nx*o,ay+ny*o+(dy0||0));c.lineTo(bx+nx*o,by+ny*o+(dy0||0));c.stroke()};
   c.lineCap='butt';
   linie(0,72,'rgba(0,0,0,.35)',12);linie(0,68,TH.holz||'#6d6a86');linie(0,42,TH.fahrbahn||'#2a2840');
   [-33,33].forEach(o=>linie(o,3,'#c9c6e0'));
   c.fillStyle='#c9c6e0';for(let s=0;s<=l+2*E;s+=14)[-33,33].forEach(o=>{c.fillRect(ax+ux*s+nx*o-1.5,ay+uy*s+ny*o-7,3,7)});
   [[ax,ay],[bx,by]].forEach(([x,y])=>[-33,33].forEach(o=>lichtfleck(c,x+nx*o,y+ny*o-8,13,'#fff0be',.85)));
   c.lineCap='round';
  }
  /* gestrichelte Mittellinie */
  const wb=TH.wegBereich||{};
  c.lineCap='butt';c.lineWidth=4;c.setLineDash([12,11]);
  for(const [a,b] of seg){c.strokeStyle=wb[b.bereich]||wb[a.bereich]||TH.weg||'#ffd65a';c.beginPath();c.moveTo(a.x,a.y*TILT);c.lineTo(b.x,b.y*TILT);c.stroke()}
  c.setLineDash([]);c.lineCap='round';
  /* Pfeile in Laufrichtung */
  c.strokeStyle=rgba(TH.weg||'#ffd65a',.75);c.lineWidth=3.5;c.lineJoin='round';
  for(const [a,b] of seg){const dx=b.x-a.x,dy=(b.y-a.y)*TILT,l=Math.hypot(dx,dy);if(l<60)continue;const ux=dx/l,uy=dy/l;const mx=(a.x+b.x)/2,my=(a.y+b.y)*TILT/2;
   c.beginPath();c.moveTo(mx-ux*5-uy*7,my-uy*5+ux*7);c.lineTo(mx+ux*5,my+uy*5);c.lineTo(mx-ux*5+uy*7,my-uy*5-ux*7);c.stroke()}
 }
 /* Farbiger Lichtschein unter jedem Feld, damit die Felder auf dunklem Grund leuchten. */
 function feldLeuchten(c){
  for(const F of B.felder){const p=pj(F);const col=FT[F.typ]||'#ffffff';
   c.save();c.translate(p.x,p.y);c.scale(1,TILT);
   const gr=c.createRadialGradient(0,0,FELD_R*.7,0,0,FELD_R*2);gr.addColorStop(0,rgba(col,.5));gr.addColorStop(1,rgba(col,0));
   c.fillStyle=gr;c.beginPath();c.arc(0,0,FELD_R*2,0,7);c.fill();c.restore()}
 }
 function wegeZeichnen(c){
  const seg=[];for(const f of B.felder)for(const n of f.nach||[]){const g=FELD[n];if(g)seg.push([f,g])}
  c.lineCap='round';
  c.strokeStyle='rgba(90,60,20,.32)';c.lineWidth=34;for(const [a,b] of seg){c.beginPath();c.moveTo(a.x,a.y*TILT+3);c.lineTo(b.x,b.y*TILT+3);c.stroke()}
  for(const [a,b] of seg){
   const bruecke=a.bereich==='bruecke'&&b.bereich==='bruecke'&&/Hängebrücke/.test((a.name||'')+(b.name||''));
   c.strokeStyle=bruecke?(TH.holz||'#a0673a'):(TH.weg||'#fff3d6');c.lineWidth=bruecke?30:24;
   c.beginPath();c.moveTo(a.x,a.y*TILT);c.lineTo(b.x,b.y*TILT);c.stroke();
   if(bruecke){const dx=b.x-a.x,dy=(b.y-a.y)*TILT,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
    c.strokeStyle='rgba(60,35,15,.55)';c.lineWidth=2;for(let s=6;s<l;s+=11){const x=a.x+dx*s/l,y=a.y*TILT+dy*s/l;c.beginPath();c.moveTo(x-nx*14,y-ny*14);c.lineTo(x+nx*14,y+ny*14);c.stroke()}
    c.strokeStyle='#6b4423';c.lineWidth=2.5;[-17,17].forEach(o=>{c.beginPath();c.moveTo(a.x+nx*o,a.y*TILT+ny*o);c.lineTo(b.x+nx*o,b.y*TILT+ny*o);c.stroke()})}
  }
  /* dezente Pfeile in Laufrichtung */
  c.strokeStyle='rgba(140,95,40,.5)';c.lineWidth=3;c.lineJoin='round';
  for(const [a,b] of seg){const dx=b.x-a.x,dy=(b.y-a.y)*TILT,l=Math.hypot(dx,dy);if(l<70)continue;const ux=dx/l,uy=dy/l;const mx=(a.x+b.x)/2,my=(a.y+b.y)*TILT/2;
   c.beginPath();c.moveTo(mx-ux*5-uy*6,my-uy*5+ux*6);c.lineTo(mx+ux*4,my+uy*4);c.lineTo(mx-ux*5+uy*6,my-uy*5-ux*6);c.stroke()}
 }
 /* Funkeln auf dem Meer (nur in bewegten Bildern) */
 const funkeln=[];
 if(!STADT){const r=zufallsFolge(23);let v=0;while(funkeln.length<70&&v++<2000){const x=-RAND+r()*(BW+2*RAND),y=-RAND+r()*(B.groesse.h+2*RAND/TILT);if(!punktInVieleck(x,y,B.umriss))funkeln.push({x,y:y*TILT,p:r()*6.28,w:10+r()*16})}}
 else{/* Stadt: bunte Lichtreflexe nur auf den Gewässern */
  const r=zufallsFolge(23);const W=B.gewaesser||[];
  for(const w of W){const xs=w.punkte.map(p=>p.x),ys=w.punkte.map(p=>p.y);
   const x0=Math.max(-RAND,Math.min(...xs)),x1=Math.min(BW+RAND,Math.max(...xs)),y0=Math.min(...ys),y1=Math.min(Math.max(...ys),B.groesse.h+RAND/TILT);
   let n=0,v=0;const soll=Math.max(6,Math.min(50,Math.round((x1-x0)*(y1-y0)/9000)));
   while(n<soll&&v++<soll*40){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if(punktInVieleck(x,y,w.punkte)){n++;funkeln.push({x,y:y*TILT,p:r()*6.28,w:6+r()*14,col:NEON_B[Math.floor(r()*NEON_B.length)]})}}}
 }
 /* Brandung (Insel): Punkte entlang der Küste (auf dem weichen Inselpfad), projiziert, mit
    Tangente und Normale nach außen. Im ruhigen Takt pendeln dort Schaumbögen. */
 const brandung=[];
 if(!STADT){const U=B.umriss,n=U.length;const m=i=>({x:(U[i%n].x+U[(i+1)%n].x)/2,y:(U[i%n].y+U[(i+1)%n].y)/2});const r=zufallsFolge(31);
  for(let i=0;i<n;i++){const a=m(i),b=m(i+1),c=U[(i+1)%n],p0=U[i%n];
   [[a.x,a.y,c.x-p0.x,c.y-p0.y],[.25*a.x+.5*c.x+.25*b.x,.25*a.y+.5*c.y+.25*b.y,b.x-a.x,b.y-a.y]].forEach(([x,y,dx,dy])=>{
    const l=Math.hypot(dx,dy*TILT)||1;const tx=dx/l,ty=dy*TILT/l;let nx=-ty,ny=tx;
    if(punktInVieleck(x+nx*20,(y*TILT+ny*20)/TILT,U)){nx=-nx;ny=-ny}
    brandung.push({x,y:y*TILT,tx,ty,nx,ny,l:16+r()*14,p:r()*6.28})})}}
 /* Stadt: erleuchtete Fenster im Viertel (füllt bloecke beim Cache-Bau) – einige gehen im
    ruhigen Takt mal aus, ein paar flimmern wie Fernseher. */
 const fensterListe=[];
 /* Namen besonderer Felder (jeweils nur das erste Feld mit diesem Namen) */
 const feldNamen=[];{const gesehen={};for(const f of B.felder)if(f.name&&!gesehen[f.name]){gesehen[f.name]=1;feldNamen.push(f)}}
 /* Stadt: jedes Namensschild bekommt einen eigenen Neon-Rand */
 const schildFarbe=f=>NEON_B[hash(f.id)%NEON_B.length];

 /* ---------- Größe, Kamera ---------- */
 function zFit(){return Math.min(W/(BW+80),H/(BH+80))}
 /* TV (opt.tv): großer Bildschirm → deutlich mehr vom Brett zeigen statt nah an der Figur */
 function zFolge(){if(opt.tv)return klemm(zFit()*1.3,zFit(),1.1);return klemm(Math.min(W/600,H/430),zFit()*1.5,1.5)}
 function groesse(){
  const r=cv.getBoundingClientRect();const nd=Math.min(2.5,root.devicePixelRatio||1);
  const nw=Math.max(1,Math.round(r.width)),nh=Math.max(1,Math.round(r.height));
  if(nw===W&&nh===H&&nd===dpr&&cache)return;
  const ersteMal=!cache;W=nw;H=nh;
  if(nd!==dpr||!cache){dpr=nd;baueCache()}
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  if(ersteMal){cam.z=cam.zt=zFolge()}
  zielSetzen();if(ersteMal){cam.x=cam.tx;cam.y=cam.ty;cam.z=cam.zt}
  anstossen();
 }
 function figPos(uid){const f=figs[uid];return f?{x:f.x+(f.ox||0),y:f.y+(f.oy||0)}:null}   // inkl. Fächer-Versatz
 function zielSetzen(){
  if(modus==='ganz'){cam.zt=zFit();cam.tx=BW/2;cam.ty=BH/2;return}
  if(modus==='frei')return;
  cam.zt=zFolge();
  if(blick&&blick.bis>jetzt()){cam.tx=blick.x;cam.ty=blick.y;return}
  if(wahl&&wahl.art==='weg'&&wahl.von){const v=pj(wahl.von);let mx=v.x,my=v.y;for(const o of wahl.optionen){const f=FELD[o];if(f){mx+=f.x;my+=f.y*TILT}}const n=wahl.optionen.length+1;cam.tx=mx/n;cam.ty=my/n-20;return}
  const p=folgeUid&&figPos(folgeUid);if(p){cam.tx=p.x;cam.ty=p.y-30}
 }
 const jetzt=()=>(root.performance&&performance.now)?performance.now():Date.now();
 const zuBild=(x,y)=>({x:(x-cam.x)*cam.z+W/2+(wackel?wackel.x:0),y:(y-cam.y)*cam.z+H/2+(wackel?wackel.y:0)});
 const zuWelt=(sx,sy)=>({x:(sx-W/2)/cam.z+cam.x,y:(sy-H/2)/cam.z+cam.y});
 function kameraGrenzen(){const m=Math.max(W,H)/cam.z*.25;cam.x=klemm(cam.x,-m,BW+m);cam.y=klemm(cam.y,-m,BH+m)}

 /* ---------- Figuren ---------- */
 function setzeSpieler(liste){
  reihe=liste.map(p=>p.uid);
  liste.forEach((p,i)=>{
   let f=figs[p.uid];if(!f){f=figs[p.uid]={uid:p.uid,feld:B.start,x:pj(FELD[B.start]).x,y:pj(FELD[B.start]).y,anim:null,alpha:1,huepf:0}}
   f.name=p.name||'?';f.farbe=FARBEN[i%FARBEN.length];f.idx=i;
   const sig=JSON.stringify(p.avatar||null);
   if(f.sig!==sig){f.sig=sig;f.bild=null;figSprite(f);
    if(typeof root.avatarSVG==='function'&&typeof Image!=='undefined'){const img=new Image();img.onload=()=>{f.bild=img;figSprite(f);anstossen()};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(root.avatarSVG(p.avatar))}}
   else figSprite(f);
  });
  for(const u in figs)if(!reihe.includes(u))delete figs[u];
  anstossen();
 }
 function figurAuf(uid,feld,sofort){
  const f=figs[uid];const F=FELD[feld];if(!f||!F)return;const p=pj(F);f.feld=feld;
  if(sofort){f.anim=null;f.x=p.x;f.y=p.y;f.alpha=1}
 }
 /* Versatz, wenn mehrere Figuren auf einem Feld stehen: sauber gefächert (2 nebeneinander,
    3 im Dreieck, ab 4 im Kreis, ab 7 Innen- und Außenkreis). Die aktive Figur bekommt den
    vordersten Platz, dann die eigene. Die Figuren GLEITEN in ihre Plätze (siehe zeichne). */
 function faecherPlaetze(n){
  if(n<=1)return[{dx:0,dy:0}];
  if(n===2)return[{dx:-20,dy:2},{dx:20,dy:2}];
  if(n===3)return[{dx:0,dy:9},{dx:-25,dy:-4},{dx:25,dy:-4}];
  const p=[];const ring=(k,rx,ry,a0)=>{for(let i=0;i<k;i++){const a=a0+i/k*Math.PI*2;p.push({dx:Math.cos(a)*rx,dy:Math.sin(a)*ry})}};
  if(n<=6)ring(n,27,12,Math.PI/2);else{ring(n-3,32,14,Math.PI/2);ring(3,11,5,Math.PI/2+.5)}
  return p.sort((a,b)=>b.dy-a.dy);   // vorne zuerst
 }
 function gruppen(){
  const g={};for(const u of reihe){const f=figs[u];if(!f||f.anim)continue;(g[f.feld]=g[f.feld]||[]).push(u)}
  const vers={};const rang=u=>u===aktivUid?0:u===opt.ich?1:2;
  for(const k in g){const l=g[k].slice().sort((a,b)=>rang(a)-rang(b)||reihe.indexOf(a)-reihe.indexOf(b));const n=l.length;
   const s=n>6?.72:n>3?.82:n>1?.92:1;const pl=faecherPlaetze(n);
   l.forEach((u,i)=>{vers[u]={dx:pl[i].dx,dy:pl[i].dy,s,i,n}})}
  return vers;
 }

 /* ---------- Warteschlange ---------- */
 /* Rückstand: Schaut niemand zu (Tab/App im Hintergrund) oder hängt das Brett mehr als
    RUECKSTAND_MAX hinterher (Bildschleife stand still, z. B. Minuten in einer anderen App),
    wird sofort auf den Stand gesprungen. Sonst müsste man beim Zurückkommen alle
    verpassten Züge in Echtzeit nachsehen und könnte so lange selbst nichts tun
    (gefunden im Live-Test 11.12.2026). Eigene Trinkbefehle zeigt index.html trotzdem. */
 const RUECKSTAND_MAX=15000;
 const restDauer=()=>{let d=aktuell?Math.max(0,aktuell.ende-jetzt()):0;for(const e of queue)d+=dauerVon(e);return d};
 const versteckt=()=>typeof document!=='undefined'&&!!document.hidden;
 function abspielen(ev){
  for(const e of ev||[])queue.push(e);
  if((versteckt()&&(aktuell||queue.length))||restDauer()>RUECKSTAND_MAX){ueberspringen();return}
  if(!aktuell)weiter();
  anstossen();
 }
 function dauerVon(e){const d=e.art==='wurf'?(e.zweck==='reihenfolge'?DAUER.wurfReihenfolge:DAUER.wurf):(DAUER[e.art]||0);return reduziert?d*.6:d}
 function weiter(){
  while(queue.length){
   const e=queue.shift();
   const sofort=pausiert||(typeof document!=='undefined'&&document.hidden);
   starte(e,sofort);
   const d=sofort?0:dauerVon(e);
   if(d>0){aktuell={e,ende:jetzt()+d};return}
  }
  aktuell=null;
  const fs=leerFns;leerFns=[];
  if(S)setzeStandIntern(S,false);
  for(const f of fs)try{f()}catch(e){console.error(e)}
  if(opt.leer)try{opt.leer()}catch(e){console.error(e)}
 }
 function ueberspringen(){
  if(!aktuell&&!queue.length)return;
  if(aktuell){fertigMachen(aktuell.e);aktuell=null}
  while(queue.length){const e=queue.shift();starte(e,true)}
  wuerfelFx=null;radFx=null;floats.length=0;teile.length=0;vignette=null;
  for(const u in figs){const f=figs[u];if(f.anim){f.anim=null;const p=pj(FELD[f.feld]);f.x=p.x;f.y=p.y;f.alpha=1}}
  weiter();
 }
 function fertigMachen(e){/* laufende Animation sofort ans Ziel */const f=figs[e.uid];if(f&&f.anim){const p=pj(FELD[f.feld]);f.x=p.x;f.y=p.y;f.anim=null;f.alpha=1}}

 /* Ein Ereignis beginnt: Bild/Ton starten, Zustand fortschreiben. */
 function starte(e,sofort){
  try{if(opt.bei)opt.bei(e,!!sofort)}catch(x){console.error(x)}
  const H=HANDLER[e.art];if(H)try{H(e,!!sofort)}catch(x){console.error(x)}
 }
 const t0=()=>jetzt();
 /* Schwebetexte über einer Figur stapeln sich, wenn kurz nacheinander mehrere kommen. */
 function stapel(uid){const t=t0();let n=0;for(const f of floats)if(f.uid===uid&&t-f.t<650)n++;return n}
 function schwebe(uid,text,col,gross,art){const p=figPos(uid);if(!p)return;floats.push({uid,x:p.x,y:p.y-80,text,col:col||'#fff',t:t0(),dur:art==='blase'?1700:1500,gross:!!gross,art:art||null,st:stapel(uid)})}
 function schwebeFeld(feld,text,col){const F=FELD[feld];if(!F)return;const p=pj(F);floats.push({x:p.x,y:p.y-40,text,col:col||'#fff',t:t0(),dur:1500,st:0})}
 /* Landen: Ring + Lichtblitz in Feldfarbe, dazu Funken (nicht bei reduzierter Bewegung). */
 function ring(feld,col,funken){const F=FELD[feld];if(!F)return;const p=pj(F);ringe.push({x:p.x,y:p.y+FELD_DY,col,t:t0(),dur:700});
  if(funken!==false)for(let i=0;i<FX.funken;i++){const a=i/FX.funken*Math.PI*2+Math.random()*.5;const v=60+Math.random()*70;
   teil({art:'punkt',x:p.x+Math.cos(a)*FELD_R*.7,y:p.y+FELD_DY+Math.sin(a)*FELD_R*.7*TILT,vx:Math.cos(a)*v,vy:Math.sin(a)*v*TILT-120-Math.random()*90,g:420,dur:520+Math.random()*260,r:5+Math.random()*3,col})}}
 /* Teilchen (Weltkoordinaten, zeitbasiert): art punkt|muenze|stern; x,y Start, vx,vy (Einheiten/s), g Schwerkraft,
    verz = Startverzögerung (ms), ziel {x,y} = fliegt dorthin statt frei. */
 function teil(o){if(reduziert)return;teile.push(Object.assign({t:t0()+(o.verz||0),g:0,vx:0,vy:0,ph:Math.random()*6},o))}
 function muenzen(uid,delta){
  const f=figPos(uid);if(!f||reduziert)return;const n=Math.min(FX.muenzenMax,2+Math.ceil(Math.abs(delta)/2));
  for(let i=0;i<n;i++){
   if(delta>0)teil({art:'muenze',x:f.x+(Math.random()-.5)*90,y:f.y-170-Math.random()*40,ziel:{x:f.x,y:f.y-48},dur:480,verz:i*70});
   else{const a=-Math.PI/2+(Math.random()-.5)*2.2;const v=150+Math.random()*90;teil({art:'muenze',x:f.x,y:f.y-50,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,g:620,dur:750,verz:i*45})}}
 }
 function sterne(x,y,n,weite){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(weite||1)*(50+Math.random()*120);teil({art:'stern',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8-40,g:60,dur:700+Math.random()*500,r:8+Math.random()*8,verz:Math.random()*150})}}
 function wackeln(st){if(reduziert)return;wackel={t:t0(),dur:450,st:st||9,x:0,y:0}}
 function vignetteAn(col){vignette={t:t0(),dur:reduziert?FX.vignette*.6:FX.vignette,col:col||'#ff1f3d'}}
 function konfetti(n){if(reduziert)return;const r=Math.random;for(let i=0;i<(n||90);i++)konf.push({x:W*(.2+r()*.6),y:H*.35,vx:(r()-.5)*9,vy:-4-r()*8,rot:r()*6,vr:(r()-.5)*.4,fl:1+r()*3,f:FARBEN[i%FARBEN.length],f2:farbe(FARBEN[i%FARBEN.length],-.3),t:t0(),dur:2200+r()*900,b:6+r()*5,band:r()<.25})}
 /* Weg-Vorschau: alle Felder, die mit „rest“ Schritten ab feld erreichbar sind (Abstand 1…rest). */
 function vorschauSetzen(v){
  vorschau=v&&v.rest>0&&FELD[v.feld]?v:null;vorschauKarte=null;if(!vorschau)return;
  const k={};let rand=[vorschau.feld];
  for(let d=1;d<=Math.min(vorschau.rest,12);d++){const neu=[];for(const id of rand)for(const n of (FELD[id].nach||[]))if(FELD[n]&&k[n]===undefined){k[n]=d;neu.push(n)}rand=neu}
  vorschauKarte=k;
 }
 const nameVon=u=>(figs[u]&&figs[u].name)||'?';
 const HANDLER={
  wurf(e,sofort){
   /* Weg-Vorschau erst zeigen, wenn die Zahl aufgedeckt ist (sonst verrät sie den Wurf) */
   if(e.zweck!=='reihenfolge'&&figs[e.uid])vorschauSetzen({uid:e.uid,feld:figs[e.uid].feld,rest:e.zahl,ab:sofort?0:t0()+dauerVon(e)*.62});
   if(sofort)return;ton('wuerfel');
   if(e.zweck==='reihenfolge'){const p=figPos(e.uid);if(p)floats.push({uid:e.uid,x:p.x,y:p.y-86,text:'🎲 '+e.zahl,col:'#FFC53D',t:t0(),dur:1800,gross:true,st:0});return}
   wuerfelFx={zahlen:(e.wuerfel&&e.wuerfel.length?e.wuerfel:[e.zahl]),summe:e.zahl,t:t0(),dur:dauerVon(e)};vib(20);
  },
  reihenfolge(e){if(e.reihenfolge&&e.reihenfolge.length)folgeUid=e.reihenfolge[0]},
  dran(e,sofort){aktivUid=e.uid;folgeUid=e.uid;if(modus!=='ganz')modus='folge';blick=null;vorschauSetzen(null)},
  schritt(e,sofort){
   const f=figs[e.uid];const F=FELD[e.feld];if(!f||!F)return;
   vorschauSetzen({uid:e.uid,feld:e.feld,rest:e.rest||0});
   const p=pj(F);if(sofort){figurAuf(e.uid,e.feld,true);return}
   /* Hüpfer: Dauer bleibt bei DAUER.schritt·0,92 – Ducken/Strecken passiert INNERHALB dieser Zeit */
   f.anim={art:'hupf',ax:f.x,ay:f.y,bx:p.x,by:p.y,t:t0(),dur:dauerVon(e)*.92,col:FT[F.typ]||'#ffffff'};f.feld=e.feld;folgeUid=e.uid;ton('schritt');
  },
  maut(e,sofort){if(!sofort)schwebe(e.uid,(B.mautSymbol||'🌉')+' Maut','#FFC53D')},
  feld(e,sofort){
   if(sofort)return;ring(e.feld,FT[e.typ]||'#fff');
   const t=e.typ;
   if(t==='pech'){vignetteAn('#ff1f3d')}
   if(t==='rot'||t==='pech'){wackeln(t==='pech'?7:10);vib(60);ton('schlecht')}
   else if(t==='blau')ton('gut');else if(t==='glueck')ton('super');else if(t==='schluck'||t==='shot')ton('trink');
   else if(t==='teleport')ton('teleport');else if(t==='ereignis')ton('tusch');else if(t==='duell')ton('gong');else ton('tipp');
  },
  taler(e,sofort){if(sofort||!e.delta)return;schwebe(e.uid,(e.delta>0?'+':'−')+Math.abs(e.delta)+' 💰',e.delta>0?'#FFD84D':'#FF6B6B');muenzen(e.uid,e.delta);ton(e.delta>0?'taler':'minus')},
  /* Schluck-Befehl: Bierschaum-Blase (Wasser blau, Strafstrich lila) */
  trink(e,sofort){if(sofort)return;schwebe(e.an,(e.wasser?'💧 ':e.strafe?'📝 ':'🍺 ')+e.anzahl,e.wasser?'#7FD8FF':e.strafe?'#B38CFF':'#FFB21F',false,'blase')},
  pokal(e,sofort){if(sofort)return;const p=figPos(e.uid);if(p){glanz={x:p.x,y:p.y-60,t:t0(),dur:1600};sterne(p.x,p.y-60,14,1.2)}schwebe(e.uid,'🏆 +1','#FFD84D',true);konfetti(110);ton('pokal');vib([40,40,80])},
  pokalWandert(e,sofort){pokalFeld=e.feld;if(sofort)return;const F=FELD[e.feld];if(F&&modus==='folge'){const p=pj(F);blick={x:p.x,y:p.y-30,bis:jetzt()+dauerVon(e)*.9}}ton('wusch')},
  pokalZuTeuer(e,sofort){if(!sofort)schwebe(e.uid,'🏆 zu teuer','#ddd')},
  kauf(e,sofort){if(sofort)return;const g=(PCL&&PCL.KONST.GEGENSTAENDE[e.id])||{};schwebe(e.uid,(g.emoji||'🛒')+' gekauft','#7CF5E8');ton('taler')},
  ladenZu(e,sofort){if(!sofort)schwebe(e.uid,e.grund==='voll'?'🎒 Beutel voll':'🛒 zu wenig Taler','#ddd')},
  bankKassiert(e,sofort){if(sofort)return;if(e.taler>0){schwebe(e.uid,'🎰 +'+e.taler+' 💰','#FFD84D',true);const p=figPos(e.uid);if(p)sterne(p.x,p.y-50,10);konfetti(50);ton('fanfare')}else schwebe(e.uid,'🎰 Bank leer','#ddd')},
  schild(e,sofort){if(!sofort){schwebe(e.uid,'🛡️ geblockt!','#7FD8FF',true);ton('gut')}},
  spiegel(e,sofort){if(!sofort){schwebe(e.uid,'🪞 zurück!','#7FD8FF',true);ton('super')}},
  schutz(e,sofort){if(!sofort)schwebe(e.uid,(e.spiegel?'🪞':'🛡️')+' bereit','#7FD8FF')},
  rad(e,sofort){
   if(sofort)return;
   const q=e.quelle;const liste=PCL?(q==='glueck'?PCL.KONST.GLUECKSRAD:q==='pech'?PCL.KONST.PECHRAD:PCL.KONST.SHOTRAD):[e.ergebnis];
   const tab=PCI?(q==='glueck'?PCI.GLUECKSRAD:q==='pech'?PCI.PECHRAD:PCI.SHOTRAD):{};
   const seg=liste.map(id=>({id,emoji:(tab[id]||{}).emoji||'❔',titel:(tab[id]||{}).titel||id}));
   const i=Math.max(0,liste.indexOf(e.ergebnis));const n=seg.length;
   const ziel=-Math.PI/2-(i+.5)*(2*Math.PI/n);const start=Math.random()*Math.PI*2;
   /* Endwinkel ≡ ziel (mod 2π), dazu 5 volle Umdrehungen rückwärts → Segment i landet unter dem Zeiger oben */
   radFx={seg,i,quelle:q,start,ende:start+((ziel-start)%(2*Math.PI))-Math.PI*2*5,t:t0(),dur:dauerVon(e),letzt:-1};
   ton('rad');vib(30);
  },
  gegenstand(e,sofort){
   if(e.id==='falle'&&e.ziel)fallen[e.ziel]=e.uid;
   if(sofort)return;const g=(PCL&&PCL.KONST.GEGENSTAENDE[e.id])||{};schwebe(e.uid,(g.emoji||'✨')+' '+(g.name||''),'#fff',true);ton('super');
   if(e.id==='falle'&&e.ziel)ring(e.ziel,'#FF7A1F');
  },
  gegenstandErhalten(e,sofort){if(!sofort){const g=(PCL&&PCL.KONST.GEGENSTAENDE[e.id])||{};schwebe(e.uid,'🎁 '+(g.emoji||''),'#7CF5E8');ton('gut')}},
  gegenstandWeg(e,sofort){if(!sofort){const g=(PCL&&PCL.KONST.GEGENSTAENDE[e.id])||{};schwebe(e.uid,'🥷 '+(g.emoji||'')+' weg!','#FF6B6B')}},
  beutelVoll(e,sofort){if(!sofort)schwebe(e.uid,'🎒 voll → +5 💰','#FFD84D')},
  falle(e,sofort){delete fallen[e.feld];if(sofort)return;wackeln(12);vignetteAn('#ff5a1f');vib([80,40,80]);ton('knall');schwebeFeld(e.feld,'🪤 Falle!','#FF7A1F')},
  teleport(e,sofort){
   const f=figs[e.uid];const F=FELD[e.nach];if(!f||!F)return;vorschauSetzen(null);
   if(sofort){figurAuf(e.uid,e.nach,true);return}
   const p=pj(F);f.anim={art:'teleport',ax:f.x,ay:f.y,bx:p.x,by:p.y,t:t0(),dur:dauerVon(e)*.9};f.feld=e.nach;folgeUid=e.uid;ton('teleport');
   /* Funken werden in den Wirbel gesogen */
   for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const r=70;teil({art:'punkt',x:f.x+Math.cos(a)*r,y:f.y-30+Math.sin(a)*r*.6,vx:-Math.cos(a)*r/.38,vy:-Math.sin(a)*r*.6/.38,dur:380,r:5,col:i%2?'#7CF5E8':'#B38CFF',verz:i*12})}
  },
  tausch(e,sofort){
   vorschauSetzen(null);
   const a=figs[e.a],b=figs[e.b];if(!a||!b)return;const fa=a.feld,fb=b.feld;
   if(sofort){figurAuf(e.a,fb,true);figurAuf(e.b,fa,true);return}
   const pa=pj(FELD[fa]),pb=pj(FELD[fb]);
   a.anim={art:'flug',ax:a.x,ay:a.y,bx:pb.x,by:pb.y,t:t0(),dur:dauerVon(e)*.9};a.feld=fb;
   b.anim={art:'flug',ax:b.x,ay:b.y,bx:pa.x,by:pa.y,t:t0(),dur:dauerVon(e)*.9};b.feld=fa;ton('wusch');
  },
  sperre(e,sofort){sperren[e.feld]=e.bis;if(!sofort){schwebeFeld(e.feld,'🚧 gesperrt','#FF6B6B');ton('knall');wackeln(6)}},
  wasserfeld(e,sofort){if(!sofort)schwebe(e.uid,'💧 nur Wasser','#7FD8FF')},
  duell(e,sofort){if(!sofort)ton('gong')},
  bonuspokal(e,sofort){if(sofort)return;for(const u of e.uids||[])schwebe(u,'🏆 +1','#FFD84D',true);konfetti(70);ton('pokal')},
  ende(e,sofort){if(!sofort){konfetti(160);ton('fanfare')}},
  wasserpause(){},verteilt(){},aussetzen(){},phase(){},runde(e,sofort){if(!sofort)ton('fanfare')},endspurt(){},
  minispielStart(){},minispielWert(){},minispielErgebnis(){},zugEnde(e){if(aktivUid===e.uid)aktivUid=null;vorschauSetzen(null)},brettEreignis(){}
 };

 /* ---------- Stand setzen ---------- */
 function setzeStandIntern(s,figurenAuch){
  S=s;if(!s)return;
  pokalFeld=s.pokalFeld;fallen=Object.assign({},s.fallen||{});sperren={};
  for(const k in (s.sperren||{}))if(s.sperren[k]>s.runde)sperren[k]=s.sperren[k];
  for(const u in figs){const p=s.spieler&&s.spieler[u];if(p&&(figurenAuch||figs[u].feld!==p.feld)&&!figs[u].anim)figurAuf(u,p.feld,true)}
  aktivUid=s.phase==='zug'?(s.zug?s.zug.uid:(s.offen&&s.offen.uid)):null;
  if(aktivUid)folgeUid=aktivUid;
  /* Weg-Vorschau aus dem Stand (z. B. neu verbunden, während jemand an der Kreuzung steht) */
  const z=s.phase==='zug'&&s.zug;vorschauSetzen(z&&z.rest>0&&s.spieler&&s.spieler[z.uid]?{uid:z.uid,feld:s.spieler[z.uid].feld,rest:z.rest}:null);
  anstossen();
 }
 function setzeStand(s){S=s;if(aktuell||queue.length)return;setzeStandIntern(s,true)}

 /* Lage eines Kreuzungs-Pfeils: schwebt ÜBER dem Zielfeld (so verdeckt er weder die Figur an der
    Kreuzung noch das Symbol des Feldes) und zeigt in Laufrichtung. zeichne und tippen benutzen
    dieselbe Lage. PFEIL_HOEHE = Schwebehöhe, sk = Skalierung des Pfeil-Sprites (62 Einheiten lang). */
 const PFEIL_HOEHE=44;
 function pfeilLage(v,p){const dx=p.x-v.x,dy=p.y-v.y,d=Math.hypot(dx,dy)||1;return{x:p.x,y:p.y+FELD_DY-PFEIL_HOEHE,ux:dx/d,uy:dy/d,w:Math.atan2(dy,dx),sk:.82}}
 /* ---------- Zeichnen ---------- */
 function zeichne(t){
  const T=t/1000;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle=STADT?(TH.nacht||'#110e22'):(TH.wasserTief||'#0a6fa8');ctx.fillRect(0,0,W,H);
  /* Hintergrund aus dem Cache – nur der sichtbare Ausschnitt */
  const o=zuWelt(0,0),u=zuWelt(W,H);
  let sx=(o.x+RAND)*K,sy=(o.y+RAND)*K,sw=(u.x-o.x)*K,sh=(u.y-o.y)*K;let dx=0,dy=0,dw=W,dh=H;
  const fx=W/sw,fy=H/sh;
  if(sx<0){dx-=sx*fx;dw+=sx*fx;sw+=sx;sx=0}
  if(sy<0){dy-=sy*fy;dh+=sy*fy;sh+=sy;sy=0}
  if(sx+sw>cache.width){const z=sx+sw-cache.width;sw-=z;dw-=z*fx}
  if(sy+sh>cache.height){const z=sy+sh-cache.height;sh-=z;dh-=z*fy}
  if(sw>1&&sh>1&&dw>1&&dh>1){const wx=wackel?wackel.x:0,wy=wackel?wackel.y:0;ctx.drawImage(cache,sx,sy,sw,sh,dx+wx,dy+wy,dw,dh)}
  ctx.save();
  ctx.translate(W/2+(wackel?wackel.x:0),H/2+(wackel?wackel.y:0));ctx.scale(cam.z,cam.z);ctx.translate(-cam.x,-cam.y);
  const sicht=(x,y,r)=>x+r>o.x&&x-r<u.x&&y+r>o.y&&y-r<u.y;
  /* Umgebung (nicht bei reduzierter Bewegung): Meer funkelt bzw. Neon-Reflexe, Brandung,
     Glitzern, Fensterlichter, Deko bewegt sich. Gleichartige Striche werden zu wenigen
     Pfaden gebündelt (eine Helligkeitsstufe = ein stroke) – das hält den ruhigen Takt billig. */
  if(!reduziert){
   if(!STADT){
    ctx.strokeStyle='#ffffff';ctx.lineWidth=2.5;ctx.lineCap='round';
    for(let st=0;st<3;st++){let da=false;
     for(const f of funkeln){if(!sicht(f.x,f.y,40))continue;const a=(Math.sin(T*1.3+f.p)+1)/2;if(a<.35||Math.min(2,Math.floor((a-.35)/.65*3))!==st)continue;
      if(!da){ctx.beginPath();da=true}const x=f.x+Math.sin(T*.5+f.p)*6;ctx.moveTo(x-f.w,f.y);ctx.quadraticCurveTo(x,f.y-7,x+f.w,f.y)}
     if(da){ctx.globalAlpha=(st+.5)/3*.45;ctx.stroke()}}
    /* Brandung: Schaumbögen laufen am Strand an und ziehen sich zurück */
    ctx.lineWidth=3;
    for(let st=0;st<2;st++){let da=false;
     for(const b of brandung){if(!sicht(b.x,b.y,60))continue;const w=Math.sin(T*.9+b.p);if((w>0?1:0)!==st)continue;
      const o=22+13*w;const x=b.x+b.nx*o,y=b.y+b.ny*o;if(!da){ctx.beginPath();da=true}
      ctx.moveTo(x-b.tx*b.l,y-b.ty*b.l);ctx.quadraticCurveTo(x+b.nx*5,y+b.ny*5,x+b.tx*b.l,y+b.ty*b.l)}
     if(da){ctx.globalAlpha=st?.5:.26;ctx.stroke()}}
    /* Glitzern: ab und zu blitzt ein Stern auf einem Wellenkamm */
    for(let i=0;i<funkeln.length;i+=5){const f=funkeln[i];if(!sicht(f.x,f.y,30))continue;const a=Math.sin(T*2.1+f.p*3);if(a<.8)continue;
     const s=(a-.8)/.2*16;ctx.globalAlpha=(a-.8)/.2;ctx.drawImage(sternSprite.c,f.x-s/2+3,f.y-s/2-4,s,s)}
   }else{
    /* Stadt: Neon-Reflexe tanzen auf dem Wasser – je Farbe und Helligkeit ein Pfad */
    ctx.lineWidth=3;ctx.lineCap='round';
    for(const col of NEON_B)for(let st=0;st<2;st++){let da=false;
     for(const f of funkeln){if(f.col!==col||!sicht(f.x,f.y,40))continue;const a=(Math.sin(T*1.1+f.p)+1)/2;if(a<.3||(a>.65?1:0)!==st)continue;
      if(!da){ctx.beginPath();da=true}const x=f.x+Math.sin(T*.6+f.p)*5;ctx.moveTo(x-f.w,f.y);ctx.lineTo(x+f.w,f.y)}
     if(da){ctx.strokeStyle=col;ctx.globalAlpha=st?.46:.18;ctx.stroke()}}
    /* Fensterlichter: hin und wieder geht eins aus, manche flimmern bläulich (Fernseher) */
    ctx.globalAlpha=1;
    for(const f of fensterListe){if(!sicht(f.x,f.y,10))continue;
     if(Math.sin(T*.21+f.ph)>.94){ctx.fillStyle='#141126';ctx.fillRect(f.x,f.y,6,7)}
     else if(f.tv&&Math.sin(T*7.3+f.ph*5)>.2){ctx.fillStyle='rgba(143,233,255,.8)';ctx.fillRect(f.x,f.y,6,7)}}
   }
   ctx.globalAlpha=1;
   for(const d of B.deko){const D=DEKO[d.art];if(!D||!D.anim)continue;const g=d.g||1;if(!sicht(d.x,d.y*TILT-150*g,340*g))continue;
    ctx.save();ctx.translate(d.x,d.y*TILT);ctx.scale(g,g);try{D.anim(ctx,g,T,d)}catch(e){}ctx.restore()}
  }
  /* Felder: Sprite je Typ in der passenden MIP-Stufe; darunter die Weg-Vorschau (Goldschein,
     nach hinten schwächer), mögliche Zielfelder mit pulsierendem Ring. */
  const sel=wahl&&wahl.art==='feld'?new Set(wahl.optionen):null;
  const zpx=cam.z*dpr;let mip=0;for(let i=1;i<MIP.length;i++)if(MIP[i]>=zpx*.9)mip=i;
  const vk=vorschau&&t>=(vorschau.ab||0)?vorschauKarte:null,vr=vorschau?vorschau.rest:0;
  const puls5=reduziert?.7:.55+.4*Math.sin(T*5);
  for(const F of B.felder){const p=pj(F);if(!sicht(p.x,p.y,FELD_R+24))continue;const fy=p.y+FELD_DY;
   const d=vk?vk[F.id]:undefined;
   if(d!==undefined){const ms=markSprite;ctx.globalAlpha=klemm(1-(d-1)/Math.max(1,vr)*.5,.55,1)*(d===vr?1:.85);ctx.drawImage(ms.c,p.x-ms.b/2,fy+2-ms.h/2,ms.b,ms.h);ctx.globalAlpha=1}
   const sp=feldSprite[F.typ]||feldSprite.blau;ctx.drawImage(sp.stufen[mip],p.x-sp.b/2,fy-sp.h/2,sp.b,sp.h);
   if(sperren[F.id]){ctx.fillStyle='rgba(30,10,10,.55)';ellipse(ctx,p.x,fy,FELD_R,FELD_R*TILT);ctx.fill();ctx.drawImage(sperreSprite,p.x-22,fy-26,44,44)}
   if(fallen[F.id])ctx.drawImage(falleSprite,p.x+8,fy-28,30,30);
   if(sel&&sel.has(F.id)){ctx.strokeStyle=`rgba(255,197,61,${.6+.4*Math.sin(T*6)})`;ctx.lineWidth=5;ellipse(ctx,p.x,fy,FELD_R+7,(FELD_R+7)*TILT);ctx.stroke()}
   if(d!==undefined&&d===vr){ctx.strokeStyle=`rgba(255,214,90,${puls5})`;ctx.lineWidth=3;ellipse(ctx,p.x,fy,FELD_R+5,(FELD_R+5)*TILT);ctx.stroke()}
  }
  /* Aufleuchten beim Landen (Lichtblitz + Ring) und kleine Staubringe nach jedem Hüpfer */
  for(let i=ringe.length-1;i>=0;i--){const r=ringe[i];const k=(t-r.t)/r.dur;if(k>=1){ringe.splice(i,1);continue}if(k<0)continue;const e=ausKubisch(k);
   if(r.klein){const rr=12+e*24;ctx.globalAlpha=(1-k)*.6;ctx.strokeStyle=r.col;ctx.lineWidth=3;ellipse(ctx,r.x,r.y,rr,rr*TILT);ctx.stroke();continue}
   ctx.globalAlpha=(1-k)*.45;ctx.fillStyle=r.col;ellipse(ctx,r.x,r.y,FELD_R+e*8,(FELD_R+e*8)*TILT);ctx.fill();
   const rr=FELD_R+e*46;ctx.globalAlpha=1-k;ctx.strokeStyle=r.col;ctx.lineWidth=2+5*(1-k);ellipse(ctx,r.x,r.y,rr,rr*TILT);ctx.stroke();
   ctx.globalAlpha=(1-k)*.6;ctx.strokeStyle='#ffffff';ctx.lineWidth=1.5;ellipse(ctx,r.x,r.y,rr*.86,rr*.86*TILT);ctx.stroke()}
  ctx.globalAlpha=1;
  /* Pokal: Strahlenkranz (Sprite, dreht sich langsam), Schatten auf dem Feld, schwebt */
  if(pokalFeld&&FELD[pokalFeld]){const p=pj(FELD[pokalFeld]);
   if(sicht(p.x,p.y-40,120)){
    ctx.save();ctx.translate(p.x,p.y-42);if(!reduziert)ctx.rotate(T*.5);ctx.globalAlpha=.9;ctx.drawImage(glanzSprite.c,-62,-62,124,124);ctx.restore();
    const bob=reduziert?0:Math.sin(T*2.4)*4;const sb=34+bob*1.5;ctx.drawImage(schattenSprite,p.x-sb/2,p.y+FELD_DY-sb*.18,sb,sb*.36);
    ctx.drawImage(pokalSprite,p.x-26,p.y-74+bob,52,52);
   }}
  /* Figuren: sanft in ihre Fächer-Plätze gleiten lassen */
  const vers=gruppen();const gl=reduziert?1:1-Math.exp(-dtS*12);faecherUnruhig=false;
  for(const u of reihe){const f=figs[u];if(!f)continue;const v=vers[u];const zx=f.anim||!v?0:v.dx,zy=f.anim||!v?0:v.dy,zs=v?v.s:1;
   if(f.ox===undefined){f.ox=zx;f.oy=zy;f.os=zs}
   f.ox+=(zx-f.ox)*gl;f.oy+=(zy-f.oy)*gl;f.os+=(zs-f.os)*gl;
   if(Math.abs(zx-f.ox)>.3||Math.abs(zy-f.oy)>.3||Math.abs(zs-f.os)>.004)faecherUnruhig=true;else{f.ox=zx;f.oy=zy;f.os=zs}}
  /* Figuren (hinten nach vorne): Wirbel (Teleport), Lichtkegel + Ring (aktiv), Schatten, Spielstein, Avatar */
  const reihenf=reihe.filter(u=>figs[u]).sort((a,b)=>(figs[a].y+figs[a].oy)-(figs[b].y+figs[b].oy));
  const etiketten=[];
  for(const u of reihenf){const f=figs[u];const v=vers[u]||{i:0,n:1};
   let h=0,s=f.os,alpha=f.alpha,sx=1,sy=1,wirbel=null;
   if(f.anim){const k=klemm((t-f.anim.t)/f.anim.dur,0,1);const a=f.anim;let bx=f.x,by=f.y;
    if(a.art==='hupf'){
     /* Ducken (Absprung) – Strecken (Flug) – Ducken (Landung), alles innerhalb der Schrittdauer */
     const kk=klemm((k-.12)/.76,0,1);const e=kk*kk*(3-2*kk);bx=lerp(a.ax,a.bx,e);by=lerp(a.ay,a.by,e);h=Math.sin(Math.PI*kk)*FX.hupfHoehe;
     if(!reduziert){const q=k<.12?Math.sin(k/.12*Math.PI):k>.88?Math.sin((k-.88)/.12*Math.PI):0;const fl=Math.sin(Math.PI*kk);sy=1+.12*fl-.2*q;sx=1-.07*fl+.16*q}
     if(k>.88&&!a.staub){a.staub=1;staubAn(a.bx,a.by,a.col)}}
    else if(a.art==='flug'){const e=ausKubisch(k);bx=lerp(a.ax,a.bx,e);by=lerp(a.ay,a.by,e);h=Math.sin(Math.PI*k)*120}
    else if(a.art==='teleport'){wirbel=k<.45?{x:a.ax,y:a.ay,k:k/.45,rein:true}:{x:a.bx,y:a.by,k:(k-.45)/.55};
     if(k<.45){bx=a.ax;by=a.ay;alpha=1-k/.45;s*=1-k}else{bx=a.bx;by=a.by;alpha=(k-.45)/.55;s*=.55+.45*(k-.45)/.55}}
    f.x=bx;f.y=by;if(k>=1){f.anim=null;f.x=a.bx;f.y=a.by;alpha=1;s=f.os;sx=sy=1}}
   const x=f.x+f.ox,y=f.y+f.oy;
   const aktiv=u===aktivUid;
   /* Wippen der aktiven Figur beim Warten (mit kleinem Ducken unten) */
   if(aktiv&&!f.anim&&!reduziert){const b=(Math.sin(T*3.4)+1)/2;h+=b*5;if(b<.25){const q=1-b/.25;sy=1-.06*q;sx=1+.05*q}}
   if(!sicht(x,y-40,90))continue;
   if(wirbel){const wk=wirbel.k,r=(34+34*(wirbel.rein?wk:1-wk))*f.os;ctx.save();ctx.translate(wirbel.x,wirbel.y-18);ctx.scale(1,.62);if(!reduziert)ctx.rotate(T*9);
    ctx.globalAlpha=Math.sin(Math.PI*klemm(wirbel.rein?.3+wk*.7:wk*.7,0,1));ctx.drawImage(wirbelSprite.c,-r,-r,2*r,2*r);ctx.restore()}
   if(aktiv){const ks=kegelSprite;ctx.globalAlpha=(reduziert?.8:.72+.2*Math.sin(T*2.2))*alpha;ctx.drawImage(ks.c,x-ks.b/2*s,y-ks.fy*s,ks.b*s,ks.h*s);
    ctx.globalAlpha=alpha;const rr=(31+(reduziert?0:3*Math.sin(T*4)))*s;ctx.strokeStyle='rgba(255,214,90,.9)';ctx.lineWidth=3;ellipse(ctx,x,y,rr,rr*.44);ctx.stroke()}
   ctx.globalAlpha=alpha;
   const sw=(42-h*.3)*s;ctx.drawImage(schattenSprite,x-sw/2,y+2-sw*.19,sw,sw*.38);
   const st=steinSprite(f.farbe);const bw=st.b*s*sx,bh=st.h*s*sy;ctx.drawImage(st.c,x-bw/2,y-h-st.fy*s*sy,bw,bh);
   const g=f.spriteG*s,gw=g*(1+(sx-1)*.5),gh=g*(1+(sy-1)*.5);const hy=y-h-50*s*sy;ctx.drawImage(f.sprite,x-gw/2,hy-gh/2,gw,gh);
   ctx.globalAlpha=1;
   etiketten.push({u,x,y:hy-gh/2,aktiv,i:v.i,n:v.n,feld:f.anim?null:f.feld});
  }
  /* Teilchen: Funken, Münzen, Sterne (zeitbasiert, unabhängig von der Bildrate) */
  for(let i=teile.length-1;i>=0;i--){const p=teile[i];const k=(t-p.t)/p.dur;if(k>=1){teile.splice(i,1);continue}if(k<0)continue;
   const tau=(t-p.t)/1000;let x,y;
   if(p.ziel){x=lerp(p.x,p.ziel.x,ausKubisch(k));y=lerp(p.y,p.ziel.y,k*k)}else{x=p.x+p.vx*tau;y=p.y+p.vy*tau+.5*p.g*tau*tau}
   if(!sicht(x,y,30))continue;
   if(p.art==='muenze'){const d=17,cw=d*Math.max(.15,Math.abs(Math.cos(p.ph+tau*11)));ctx.globalAlpha=p.ziel?(k>.85?(1-k)/.15:1):(k>.7?(1-k)/.3:1);ctx.drawImage(muenzSprite.c,x-cw/2,y-d/2,cw,d)}
   else if(p.art==='stern'){const sz=p.r*(1-k*.5)*(.7+.3*Math.sin(tau*14+p.ph));ctx.globalAlpha=k<.15?k/.15:1-k;ctx.drawImage(sternSprite.c,x-sz,y-sz,2*sz,2*sz)}
   else{const sz=p.r*(1-k*.6);ctx.globalAlpha=1-k*k;ctx.drawImage(punktSprite(p.col),x-sz,y-sz,2*sz,2*sz)}}
  ctx.globalAlpha=1;
  /* Wahl an der Kreuzung (über den Figuren, damit nichts den Daumen-Pfeil verdeckt): große Pfeile, pulsieren und schieben in Laufrichtung;
     das Zielfeld bekommt einen Ring. Tippen: siehe tippen() (Pfeil ODER Feld). */
  if(wahl&&wahl.art==='weg'&&wahl.von){
   const v=pj(wahl.von);const ph=reduziert?0:Math.sin(T*5);const puls=1.06+.07*ph,schub=ph*5;
   for(const id of wahl.optionen){const F=FELD[id];if(!F)continue;const p=pj(F);const L=pfeilLage(v,p);const ax=L.x+L.ux*schub*.6,ay=L.y+L.uy*schub*.6-ph*4;
    ctx.strokeStyle=`rgba(255,214,90,${.65+.3*ph})`;ctx.lineWidth=4;const rr=FELD_R+9+ph*2.5;ellipse(ctx,p.x,p.y+FELD_DY,rr,rr*TILT);ctx.stroke();
    /* Schatten auf dem Feld (wird kleiner, wenn der Pfeil höher schwebt) */
    const sw=(54-ph*6)*L.sk;ctx.globalAlpha=.75;ctx.drawImage(schattenSprite,p.x-sw/2,p.y+FELD_DY-sw*.17,sw,sw*.34);ctx.globalAlpha=1;
    const sp=pfeilSprite;ctx.save();ctx.translate(ax,ay);ctx.rotate(L.w);ctx.scale(puls*L.sk,puls*L.sk);ctx.drawImage(sp.c,-sp.b/2,-sp.h/2,sp.b,sp.h);ctx.restore()}
  }
  /* Glanz beim Pokalkauf: Strahlenkranz wächst, dreht und verblasst */
  if(glanz){const k=(t-glanz.t)/glanz.dur;if(k>=1)glanz=null;else{const r=70+ausKubisch(k)*150;ctx.save();ctx.translate(glanz.x,glanz.y);ctx.rotate(k*2.4);ctx.globalAlpha=k<.1?k/.1:1-k;ctx.drawImage(glanzSprite.c,-r,-r,2*r,2*r);ctx.restore()}}
  ctx.restore();
  /* ----- Bildschirm-Ebene ----- */
  /* Rote Vignette (Pech, Falle) */
  if(vignette){const k=(t-vignette.t)/vignette.dur;if(k>=1)vignette=null;else{ctx.globalAlpha=(k<.15?k/.15:(1-k)/.85)*.7;ctx.drawImage(vignetteSprite(vignette.col),-8,-8,W+16,H+16);ctx.globalAlpha=1}}
  /* Namen besonderer Felder (nah dran) */
  if(cam.z>.5){ctx.font=`800 ${10.5*SF}px ${TEXT}`;ctx.textAlign='center';ctx.textBaseline='middle';
   for(const F of feldNamen){const p=pj(F);if(!sicht(p.x,p.y,80))continue;const b=zuBild(p.x,p.y+FELD_R*TILT+14);const w=ctx.measureText(F.name).width+10*SF;
    if(!STADT){ctx.fillStyle='rgba(20,12,40,.62)';rundRechteck(ctx,b.x-w/2,b.y-8*SF,w,16*SF,8*SF);ctx.fill()}
    else{ctx.fillStyle='rgba(10,6,26,.85)';rundRechteck(ctx,b.x-w/2,b.y-8*SF,w,16*SF,8*SF);ctx.fill();ctx.strokeStyle=schildFarbe(F);ctx.lineWidth=1.5;ctx.stroke()}
    ctx.fillStyle='#fff';ctx.fillText(F.name,b.x,b.y+.5)}}
  /* Namensschilder der Figuren */
  const nah=cam.z>=.3;
  ctx.font=`900 ${12*SF}px ${TEXT}`;ctx.textAlign='center';ctx.textBaseline='middle';
  /* Stehen mehr als 3 Figuren auf einem Feld (z. B. alle am Start), bekommen nur
     die aktive und die eigene ein Schild – sonst wird es ein unlesbarer Haufen.
     Schilder einer Feld-Gruppe stehen gemeinsam mittig über dem höchsten Kopf und werden
     gestapelt (je 17 px): unten die aktive Figur, darüber die eigene, dann der Rest. */
  /* Während der Wegwahl keine Schilder an der Kreuzung – sie lägen über Pfeil und Zielfeld */
  const anKreuzung=wahl&&wahl.art==='weg'&&wahl.von?wahl.von.id:null;
  const zeigen=e=>{const ich=e.u===opt.ich;return(nah||e.aktiv||ich)&&!(e.n>3&&!e.aktiv&&!ich)&&!(anKreuzung&&e.feld===anKreuzung)};
  const gruppe={};
  for(const e of etiketten)if(e.feld!=null&&e.n>1){const g=gruppe[e.feld]||(gruppe[e.feld]={x:0,y:1e9,n:0,l:[]});g.x+=e.x;g.n++;g.y=Math.min(g.y,e.y);g.l.push(e)}
  for(const id in gruppe){const g=gruppe[id];g.x/=g.n;let i=0;
   g.l.sort((a,b)=>(b.aktiv-a.aktiv)||((b.u===opt.ich)-(a.u===opt.ich))||(a.x-b.x));
   for(const e of g.l){e.x=g.x;e.y=g.y;e.k=i;if(zeigen(e))i++}}
  for(const e of etiketten){const ich=e.u===opt.ich;if(!zeigen(e))continue;
   const k=e.k||0;
   const b=zuBild(e.x,e.y);let txt=figs[e.u].name;if(txt.length>10)txt=txt.slice(0,9)+'…';const w=ctx.measureText(txt).width+12*SF;const yy=b.y-9*SF-k*17*SF;
   ctx.fillStyle=e.aktiv?'#FFC53D':'rgba(14,10,36,.78)';rundRechteck(ctx,b.x-w/2,yy-8*SF,w,17*SF,8.5*SF);ctx.fill();
   if(ich&&!e.aktiv){ctx.strokeStyle='#FFC53D';ctx.lineWidth=1.5;ctx.stroke()}
   ctx.fillStyle=e.aktiv?'#2A1700':ich?'#FFD84D':'#fff';ctx.fillText(txt,b.x,yy+.5)}
  /* Schwebetexte: ploppen auf, steigen gebremst, gestapelt je Figur; Schluck-Befehle als Schaumblase */
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];const k=(t-f.t)/f.dur;if(k>=1){floats.splice(i,1);continue}
   const b=zuBild(f.x,f.y);const yy=b.y-ausKubisch(k)*(f.art==='blase'?30:50)-(f.st||0)*30*SF;
   const pop=reduziert?1:k<.14?.5+.5*ausZurueck(k/.14):1;
   ctx.globalAlpha=k<.1?k/.1:k>.78?(1-k)/.22:1;
   if(f.art==='blase'){zeichneBlase(f,b.x,yy,pop);continue}
   ctx.font=`${Math.round((f.gross?24:18)*SF*pop)}px ${SCHRIFT}`;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(f.text,b.x,yy);ctx.fillStyle=f.col;ctx.fillText(f.text,b.x,yy)}
  ctx.globalAlpha=1;
  if(wuerfelFx)zeichneWuerfel(t);
  if(radFx)zeichneRad(t);
  /* Konfetti: flattert (Breite pendelt = dreht sich in der Luft), Rückseite dunkler, zeitbasiert.
     setTransform statt save/translate/rotate/restore → halb so viele Aufrufe je Schnipsel. */
  const kd=dtS*60;
  for(let i=konf.length-1;i>=0;i--){const k=konf[i];const a=(t-k.t)/k.dur;if(a>=1){konf.splice(i,1);continue}
   k.vy=Math.min(7,k.vy+.25*kd);k.x+=k.vx*kd;k.y+=k.vy*kd;k.vx*=Math.pow(.99,kd);k.rot+=k.vr*kd;
   const c=Math.cos(k.rot),s=Math.sin(k.rot),fl=Math.cos(a*k.fl*6.283);
   ctx.setTransform(dpr*c*fl,dpr*s*fl,-dpr*s,dpr*c,dpr*k.x,dpr*k.y);
   ctx.globalAlpha=1-Math.max(0,a-.7)/.3;ctx.fillStyle=fl<0?k.f2:k.f;
   if(k.band)ctx.fillRect(-k.b*.16,-k.b,k.b*.32,k.b*2);else ctx.fillRect(-k.b/2,-k.b/3,k.b,k.b*.66)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;
 }
 /* Bierschaum-Blase für Schluck-Befehle (Bildschirm-Ebene): Körper mit Verlauf, Spitze zur Figur,
    Schaumkrone und Bläschen (nur Bier; Wasser/Strafstrich mit schlichtem Glanz). */
 function zeichneBlase(f,x,y,sc){
  ctx.font=`${Math.round(19*SF*sc)}px ${SCHRIFT}`;ctx.textAlign='center';ctx.textBaseline='middle';
  const w=ctx.measureText(f.text).width+26*SF*sc,h=34*SF*sc,x0=x-w/2,y0=y-h/2,r=h*.42;const bier=f.col==='#FFB21F';
  ctx.fillStyle='rgba(0,0,0,.3)';rundRechteck(ctx,x0+2,y0+4,w,h,r);ctx.fill();
  const g=ctx.createLinearGradient(0,y0,0,y0+h);g.addColorStop(0,farbe(f.col,.3));g.addColorStop(1,farbe(f.col,-.25));ctx.fillStyle=g;
  rundRechteck(ctx,x0,y0,w,h,r);ctx.fill();
  ctx.beginPath();ctx.moveTo(x-7*SF*sc,y0+h-1);ctx.lineTo(x,y0+h+10*SF*sc);ctx.lineTo(x+7*SF*sc,y0+h-1);ctx.closePath();ctx.fill();
  if(bier){ctx.fillStyle='#fffaf0';const n=Math.max(3,Math.round(w/(13*SF*sc)));ctx.beginPath();
   for(let i=0;i<n;i++){const cx=x0+r*.6+(w-r*1.2)*i/(n-1);const rr=(6+(i%2)*2.2)*SF*sc;ctx.moveTo(cx+rr,y0+2);ctx.arc(cx,y0+2,rr,0,Math.PI*2)}ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();for(const [fx,fy,rr] of [[.22,.66,2.2],[.8,.72,1.6],[.88,.5,1.2]]){const cx=x0+w*fx,cy=y0+h*fy;ctx.moveTo(cx+rr*SF*sc,cy);ctx.arc(cx,cy,rr*SF*sc,0,Math.PI*2)}ctx.fill()}
  else{ctx.fillStyle='rgba(255,255,255,.35)';rundRechteck(ctx,x0+4,y0+3,w-8,h*.32,h*.16);ctx.fill()}
  ctx.fillStyle=bier?'#4a2600':'#1a1030';ctx.fillText(f.text,x,y0+h*.58);
 }
 /* Staubring + ein paar Krümel, wenn eine Figur nach einem Hüpfer aufsetzt. */
 function staubAn(x,y,col){if(reduziert)return;ringe.push({x,y:y+1,col:farbe(col||'#ffffff',.35),t:t0(),dur:360,klein:1});
  for(let i=0;i<4;i++){const a=(i<2?Math.PI:0)+(Math.random()-.5)*.8;teil({art:'punkt',x,y,vx:Math.cos(a)*90,vy:-50-Math.random()*40,g:300,dur:320,r:4,col:farbe(col||'#ffffff',.2)})}}
 /* Würfel: fliegt von unten mit Drall ins Bild, prallt auf (Ducken + kleiner Hüpfer), die Zahl
    ploppt mit Lichtring auf. Zeitplan relativ zur Ereignisdauer (DAUER.wurf) – endet rechtzeitig. */
 function zeichneWuerfel(t){
  const w=wuerfelFx;const k=(t-w.t)/w.dur;if(k>=1){wuerfelFx=null;return}
  const n=w.zahlen.length;const g=Math.min(78*(opt.tv?1.3:1),W/(n+1.4));const y0=H*.42;
  const LAND=.46,ZEIG=.62;const aus=k>.86?(1-k)/.14:1;
  ctx.fillStyle=`rgba(10,6,30,${.38*Math.min(1,k*5)*aus})`;ctx.fillRect(0,0,W,H);
  if(k>=LAND&&!w.gelandet){w.gelandet=true;vib(12)}
  const roll=k<ZEIG;
  w.zahlen.forEach((z,i)=>{
   const x1=W/2+(i-(n-1)/2)*(g+16);const dir=i%2?-1:1;
   let x=x1,y=y0,rot=0,sx=1,sy=1,hoch=0,sk=1;
   if(reduziert){if(k<.2)sk=.6+.4*k/.2}
   else if(k<LAND){const p=k/LAND;x=lerp(x1-dir*W*.18,x1,ausKubisch(p));y=lerp(y0+H*.5,y0,p);hoch=Math.sin(Math.PI*p)*H*.3;rot=dir*(1-p)*(1-p)*(9+i*2)}
   else if(roll){const q=(k-LAND)/(ZEIG-LAND);hoch=Math.sin(Math.PI*q)*g*.3;const d=q<.3?1-q/.3:0;sy=1-.2*d;sx=1+.16*d;rot=dir*Math.sin(q*Math.PI*2)*.12*(1-q)}
   if(!roll)sk=1+.25*Math.max(0,1-(k-ZEIG)/.12);
   const zahl=roll?1+Math.floor(((t/70)+i*3)%10):z;
   /* Schatten auf dem „Boden“ – kleiner, je höher der Würfel fliegt */
   const sh=klemm(1-hoch/(H*.3),.3,1);ctx.globalAlpha=.35*sh*aus;ctx.fillStyle='#000';ellipse(ctx,x,y0+g*.6,g*.5*sh,g*.13*sh);ctx.fill();ctx.globalAlpha=aus;
   ctx.save();ctx.translate(x,y-hoch);ctx.rotate(rot);ctx.scale(sx*sk,sy*sk);
   const hg=g/2,r=g*.22,d=g*.12;
   ctx.fillStyle='#d8a94a';rundRechteck(ctx,-hg+d*.6,-hg+d,g,g,r);ctx.fill();          // Tiefe (Körper)
   const gr=ctx.createLinearGradient(-hg,-hg,hg,hg);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#ffe2a0');ctx.fillStyle=gr;
   rundRechteck(ctx,-hg,-hg,g,g,r);ctx.fill();ctx.strokeStyle='#FFC53D';ctx.lineWidth=3;ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-hg+r,-hg+4);ctx.lineTo(hg-r,-hg+4);ctx.stroke();
   ctx.fillStyle=roll?'#7a6a90':'#E5484D';ctx.font=`${Math.round(g*.56)}px ${SCHRIFT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(zahl),0,2);
   ctx.restore();
   if(!roll&&!reduziert){const q=(k-ZEIG)/.3;if(q<1){ctx.globalAlpha=(1-q)*aus;ctx.strokeStyle='#FFD84D';ctx.lineWidth=1+4*(1-q);ctx.beginPath();ctx.arc(x,y,g*(.62+.7*ausKubisch(q)),0,Math.PI*2);ctx.stroke()}}
   ctx.globalAlpha=1;
  });
  if(!roll&&n>1){ctx.font=`34px ${SCHRIFT}`;ctx.textAlign='center';ctx.lineWidth=6;ctx.strokeStyle='rgba(0,0,0,.55)';const tx='= '+w.summe;ctx.globalAlpha=aus;ctx.strokeText(tx,W/2,y0+g*.95);ctx.fillStyle='#FFD84D';ctx.fillText(tx,W/2,y0+g*.95);ctx.globalAlpha=1}
 }
 function zeichneRad(t){
  const r=radFx;const k=(t-r.t)/r.dur;if(k>=1){radFx=null;return}
  const R=Math.min(W,H)*.36;const cx=W/2,cy=H*.47;const n=r.seg.length;const sp=.72;
  const e=ausKubisch(Math.min(1,k/sp));const w=lerp(r.start,r.ende,e);
  const ein=Math.min(1,k*6),aus=k>.93?(1-k)/.07:1;ctx.globalAlpha=Math.min(ein,aus);
  ctx.fillStyle='rgba(10,6,30,.55)';ctx.fillRect(0,0,W,H);
  const pal=r.quelle==='pech'?['#4a3b5c','#6b4f86','#3a2d4a','#7d5aa0']:r.quelle==='shot'?['#b03bff','#ff3ea5','#7a2bd7']:['#2fd27a','#ffc53d','#3d8bff','#ff7ad9','#00d1c1','#ff8a3d'];
  ctx.save();ctx.translate(cx,cy);
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.arc(4,8,R+10,0,7);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,R+9,0,7);ctx.fill();
  for(let i=0;i<n;i++){const a0=w+i*2*Math.PI/n,a1=a0+2*Math.PI/n;ctx.fillStyle=pal[i%pal.length];ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,a0,a1);ctx.closePath();ctx.fill();
   if(k>sp&&i===r.i){ctx.fillStyle=`rgba(255,255,255,${.25+.2*Math.sin(t/80)})`;ctx.fill()}
   const am=(a0+a1)/2;ctx.save();ctx.rotate(am);ctx.translate(R*.66,0);ctx.rotate(Math.PI/2);emoji(ctx,r.seg[i].emoji,0,0,Math.round(R*.25));ctx.restore()}
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=3;for(let i=0;i<n;i++){const a=w+i*2*Math.PI/n;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*R,Math.sin(a)*R);ctx.stroke()}
  ctx.fillStyle='#FFC53D';ctx.beginPath();ctx.arc(0,0,R*.17,0,7);ctx.fill();ctx.strokeStyle='#6E4600';ctx.lineWidth=3;ctx.stroke();
  emoji(ctx,r.quelle==='pech'?'💀':r.quelle==='shot'?'🥃':'🍀',0,1,Math.round(R*.2));
  ctx.restore();
  ctx.fillStyle='#FF3EA5';ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx-16,cy-R-22);ctx.lineTo(cx+16,cy-R-22);ctx.lineTo(cx,cy-R+8);ctx.closePath();ctx.fill();ctx.stroke();
  /* Ticken beim Vorbeidrehen */
  const unter=((Math.floor(((-Math.PI/2-w)%(2*Math.PI)+4*Math.PI)%(2*Math.PI)/(2*Math.PI/n)))%n+n)%n;
  if(unter!==r.letzt&&k<sp){r.letzt=unter;ton('tipp')}
  if(k>sp){if(!r.gezeigt){r.gezeigt=true;ton('super');vib(40)}
   const s=r.seg[r.i];const tx=s.emoji+' '+s.titel;ctx.font=`26px ${SCHRIFT}`;ctx.textAlign='center';ctx.textBaseline='middle';const tw=Math.min(W-24,ctx.measureText(tx).width+36);
   const y=cy+R+44;ctx.fillStyle='#FFC53D';rundRechteck(ctx,W/2-tw/2,y-24,tw,48,24);ctx.fill();ctx.fillStyle='#2A1700';ctx.fillText(tx,W/2,y+1)}
  ctx.globalAlpha=1;
 }

 /* ---------- Bildschleife ---------- */
 let raf=0,amb=0;
 function anstossen(){if(zerstoert||pausiert||raf)return;if(amb){clearTimeout(amb);amb=0}raf=(root.requestAnimationFrame||(f=>setTimeout(()=>f(jetzt()),16)))(bild)}
 function bewegt(t){
  if(aktuell||queue.length||floats.length||konf.length||ringe.length||teile.length||wuerfelFx||radFx||wackel||glanz||vignette||geste||faecherUnruhig)return true;
  for(const u in figs)if(figs[u].anim)return true;
  return Math.abs(cam.x-cam.tx)>.4||Math.abs(cam.y-cam.ty)>.4||Math.abs(cam.z-cam.zt)>.0008;
 }
 let letztT=0;
 function bild(t){
  raf=0;if(zerstoert)return;
  const dt=Math.min(.05,Math.max(0,(t-(letztT||t))/1000));letztT=t;dtS=dt||1/60;
  if(aktuell&&t>=aktuell.ende){aktuell=null;weiter()}
  if(blick&&blick.bis<=jetzt())blick=null;
  zielSetzen();
  if(!geste){const a=1-Math.exp(-dt*(modus==='folge'?5:7));cam.x+=(cam.tx-cam.x)*a;cam.y+=(cam.ty-cam.y)*a;cam.z+=(cam.zt-cam.z)*a}
  kameraGrenzen();
  if(wackel){const k=(t-wackel.t)/wackel.dur;if(k>=1)wackel=null;else{const st=wackel.st*(1-k);wackel.x=(Math.random()-.5)*2*st;wackel.y=(Math.random()-.5)*2*st}}
  zeichne(t);
  if(bewegt(t))anstossen();
  /* ruhiger Umgebungs-Takt ~12 fps; solange Kreuzungs-Pfeile auf den Daumen warten etwas flüssiger (FX.wahlTakt) */
  else if(!reduziert&&(typeof document==='undefined'||!document.hidden))amb=setTimeout(()=>{amb=0;anstossen()},wahl&&wahl.art==='weg'?FX.wahlTakt:80);
 }

 /* ---------- Finger & Maus ---------- */
 function pos(e){const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 function runter(e){
  if(e.button>0)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}
  zeiger.set(e.pointerId,pos(e));letzteBeruehrung=jetzt();
  if(zeiger.size===1){const p=pos(e);geste={art:'tipp',sx:p.x,sy:p.y,cx:cam.x,cy:cam.y,t:jetzt()}}
  else if(zeiger.size===2){const [a,b]=[...zeiger.values()];geste={art:'zoom',d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:cam.z,mitte:zuWelt((a.x+b.x)/2,(a.y+b.y)/2)}}
  anstossen();
 }
 function bewegen(e){
  if(!zeiger.has(e.pointerId)||!geste)return;zeiger.set(e.pointerId,pos(e));
  if(geste.art==='zoom'&&zeiger.size>=2){const [a,b]=[...zeiger.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1;
   const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;cam.z=cam.zt=klemm(geste.z*d/geste.d,zFit()*.9,1.8);
   cam.x=geste.mitte.x-(mx-W/2)/cam.z;cam.y=geste.mitte.y-(my-H/2)/cam.z;cam.tx=cam.x;cam.ty=cam.y;modus='frei'}
  else if(geste.art==='tipp'||geste.art==='ziehen'){const p=pos(e);const dx=p.x-geste.sx,dy=p.y-geste.sy;
   if(geste.art==='tipp'&&Math.hypot(dx,dy)>9)geste.art='ziehen';
   if(geste.art==='ziehen'){cam.x=geste.cx-dx/cam.z;cam.y=geste.cy-dy/cam.z;cam.tx=cam.x;cam.ty=cam.y;cam.zt=cam.z;modus='frei'}}
  anstossen();
 }
 function hoch(e){
  if(!zeiger.has(e.pointerId))return;const p=pos(e);zeiger.delete(e.pointerId);
  if(geste&&geste.art==='tipp'&&zeiger.size===0&&jetzt()-geste.t<500)tippen(p.x,p.y);
  if(zeiger.size===0)geste=null;else if(zeiger.size===1){const q=[...zeiger.values()][0];geste={art:'ziehen',sx:q.x,sy:q.y,cx:cam.x,cy:cam.y,t:jetzt()}}
  anstossen();
 }
 function rad(e){e.preventDefault();const p=pos(e);const m=zuWelt(p.x,p.y);cam.z=cam.zt=klemm(cam.z*Math.exp(-e.deltaY*.0015),zFit()*.9,1.8);cam.x=m.x-(p.x-W/2)/cam.z;cam.y=m.y-(p.y-H/2)/cam.z;cam.tx=cam.x;cam.ty=cam.y;modus='frei';anstossen()}
 function tippen(sx,sy){
  const w=zuWelt(sx,sy);
  if(wahl&&wahl.art==='weg'&&wahl.von){const v=pj(wahl.von);let best=null,bd=Math.max(56,36/cam.z);
   for(const id of wahl.optionen){const F=FELD[id];if(!F)continue;const p=pj(F);const L=pfeilLage(v,p),ax=L.x,ay=L.y;
    const d=Math.min(Math.hypot(w.x-ax,w.y-ay),Math.hypot(w.x-p.x,w.y-p.y));if(d<bd){bd=d;best=id}}
   if(best){const fn=wahl.fn;fn(best);return}}
  let best=null,bd=Math.max(FELD_R*1.25,24/cam.z);
  for(const F of B.felder){const p=pj(F);const d=Math.hypot(w.x-p.x,(w.y-p.y)/TILT);if(d<bd){bd=d;best=F}}
  if(wahl&&wahl.art==='feld'){if(best&&wahl.optionen.includes(best.id)){wahl.fn(best.id);return}}
  if(best&&opt.feldInfo)opt.feldInfo(best,{pokal:best.id===pokalFeld,falle:!!fallen[best.id],gesperrt:!!sperren[best.id]});
 }
 const an=(t,f,o)=>{cv.addEventListener(t,f,o)};
 an('pointerdown',runter);an('pointermove',bewegen);an('pointerup',hoch);an('pointercancel',hoch);an('wheel',rad,{passive:false});
 an('contextmenu',e=>e.preventDefault());
 cv.style.touchAction='none';
 /* Zurück im Tab: mehr als 3 s Rückstand → gleich auf den Stand springen */
 const sichtbar=()=>{if(!document.hidden){if(restDauer()>3000)ueberspringen();anstossen()}};document.addEventListener('visibilitychange',sichtbar);
 let ro=null;if(typeof ResizeObserver==='function'){ro=new ResizeObserver(()=>groesse());ro.observe(cv)}else root.addEventListener('resize',groesse);

 /* ---------- Start ---------- */
 FELDTYPEN_ALLE().forEach(baueFeldSprite);baueEffektSprites();
 pokalSprite=baueKleinSprite('🏆',64);falleSprite=baueKleinSprite('🪤',40);sperreSprite=baueKleinSprite('🚧',48);
 groesse();
 /* Schrift (Lilita One für CLUB/BAR im Hintergrund) kommt evtl. später – dann einmal neu bauen. */
 try{if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>{if(!zerstoert){FELDTYPEN_ALLE().forEach(baueFeldSprite);baueCache();anstossen()}})}catch(e){}

 const api={
  setzeSpieler,setzeStand,abspielen,ueberspringen,
  laeuft:()=>!!(aktuell||queue.length),
  restDauer,
  beiLeer(fn){if(!aktuell&&!queue.length)fn();else leerFns.push(fn)},
  wegWahl(optionen,fn){if(!optionen){if(wahl&&wahl.art==='weg')wahl=null}else{const u=folgeUid||aktivUid;const f=u&&figs[u];wahl={art:'weg',optionen:optionen.slice(),fn,von:f?FELD[f.feld]:null};if(modus==='frei')modus='folge'}anstossen()},
  feldWahl(optionen,fn){if(!optionen){if(wahl&&wahl.art==='feld')wahl=null}else wahl={art:'feld',optionen:optionen.slice(),fn};anstossen()},
  ganzesBrett(){modus=modus==='ganz'?'folge':'ganz';anstossen();return modus},
  folgen(uid){if(uid)folgeUid=uid;modus='folge';blick=null;anstossen()},
  modus:()=>modus,
  pausieren(a){pausiert=!!a;if(!pausiert)anstossen();else if(raf){(root.cancelAnimationFrame||clearTimeout)(raf);raf=0}},
  groesse,konfetti(n){konfetti(n);anstossen()},
  wackeln(){wackeln(9);anstossen()},
  zerstoeren(){zerstoert=true;if(raf)(root.cancelAnimationFrame||clearTimeout)(raf);if(amb)clearTimeout(amb);if(ro)ro.disconnect();document.removeEventListener('visibilitychange',sichtbar)}
 };
 return api;
}
function FELDTYPEN_ALLE(){return(root.PCBretter&&root.PCBretter.FELDTYPEN)||Object.keys(SYMBOL)}

const PCGrafik={neu,DEKO,SYMBOL,FARBEN,TILT,FELD_R,DEKO_GEZEICHNET:Object.keys(DEKO)};
if(typeof module!=='undefined'&&module.exports)module.exports=PCGrafik;else root.PCGrafik=PCGrafik;
})(this);
