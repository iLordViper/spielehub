/* ==========================================================================
   CASINOCLASH · SPIELE-REGISTER (casinoclash/spiele/register.js)
   --------------------------------------------------------------------------
   Register aller Casino-Spiele (global CCSpiele, in Node per require) plus
   Helfer, die jedes Spiel benutzen darf: Zufall, Zahlen, und – nur im
   Browser – die gemeinsame „Platte“ (Kopf mit Chips, Bühne, Einsatz-Leiste,
   Lauflichter, Münzregen, Gewinn-Zähler).
   Vertrag: docs/casinoclash-schnittstellen.md, Abschnitt 3 und 6.
   Prüfung: node casinoclash/spiele/spiele.test.js
   Ausprobieren: casinoclash/spiele/test.html?spiel=<id>&chips=1000&b=360

   Ladereihenfolge im Browser: register.js VOR den Spiel-Dateien
     <script src="spiele/register.js"></script>
     <script src="spiele/automat.js"></script> … usw.

   ÖFFENTLICHE API
     CCSpiele.registrieren(def) → def   wirft Fehler bei fehlenden Feldern / doppelter id
     CCSpiele.liste()           → [def, …] in Ladereihenfolge
     CCSpiele.hole(id)          → def | null
     CCSpiele.TOENE             → {name: 'Beschreibung'} – erlaubte Tonnamen (= CCToene)
     CCSpiele.EINSAETZE         → [10, 50, 100, 500, 'alles']
     CCSpiele.helfer            → siehe unten
     CCSpiele._pruefeDef(def)   → '' oder Fehlertext (für Tests)

   AUFBAU EINES SPIELS (def) – Pflicht:
     id, name, emoji, regel (1 Satz), anleitung (2–3 Sätze)
     minEinsatz, maxEinsatz (null = alles), maxQuote (höchste Auszahlung ÷ Einsatz)
     gemeinsam (bool)
     vollbild (bool, optional): true = index.html macht die Platte so hoch wie die Halle
     oeffnen(el, opt) → {schliessen(), rundenende()}
     rundenende()                       offene Züge sofort fair abschließen
     simulieren(rng, einsatz, wahl) → {gewinn, einsatz?, extra}
                                        (einsatz nur, wenn mehr gesetzt wurde,
                                         z. B. Blackjack nach Verdoppeln)
     bot(rng, chips, ctx) → [{einsatz, gewinn, extra}]
   gemeinsame Spiele (gemeinsam:true) zusätzlich: drehungen(runde) (Roulette).

   HELFER OHNE DOM (auch in Node)
     zufall(seed, ...salz) → rng()      mulberry32; gleicher seed + salz = gleiche Folge
     ganz(rng,a,b), wahl(rng,arr), mischen(rng,arr), gewichtet(rng,[gewichte]) → index
     klemm, lerp, glatt, ausBack, ausElastisch, ausKubisch
     zahl(x, nk)        → "1.234,5"
     chipsText(n)       → "1.250"      kurz(n) → "1,2k" (für Chips auf dem Tisch)
     faktorText(f)      → "2,5×"
     botEinsatz(rng, chips, min, max) → typischer Bot-Einsatz (10/50/100/500-Raster)

   HELFER MIT DOM (nur im Browser)
     P = helfer.platte(el, opt, def, {farbe, lichter, titel, zuText})   die gemeinsame Platte:
       (zuText z. B. '✕ Aufstehen' = breiter Schließen-Knopf, für Vollbild-Spiele)
       P.wurzel, P.buehne, P.fuss               Gerüst (Kopf ist fertig)
       P.leinwand(eltern)  → L {c, ctx, b, h, dpr, beiGroesse}  Canvas (dpr ≤ 2)
       P.schleife(fn(dt, t))                    eine rAF-Schleife für alles
       P.nach(ms, fn), P.beimStopp(fn)          wird beim Schließen abgeräumt
       P.einsatzLeiste(eltern, {beiWahl})       Chips 10·50·100·500·Alles → {wert(), setze(v), aktualisieren()}
       P.knopf(eltern, text, klasse, fn)        großer Knopf (≥ 44 px)
       P.setzen(einsatz, info) → zug | null     wie opt.setzen, aber zug.fertig nur EINMAL;
                                                offene Züge stehen in P.offen
       P.darf()            → true, solange die Runde läuft
       P.gewinn(betrag, einsatz, {jackpot, titel, x, y, oben})  Gewinn-Show: Zähler, Lichter, Münzen, Ton
                                                (x/y = Ort der Münzen, oben = CSS-top der Zahl)
       P.licht(art, ms)    'ruhe'|'gewinn'|'gross'|'jackpot'|'spannung'|'aus'
       P.muenzen(n, x, y), P.konfetti(n), P.funken(n, x, y, farbe)
       P.schwebe(text, x, y, farbe)             kleiner Text, der nach oben schwebt
       P.hinweis(text, ms)                      kurzer Hinweis unten in der Bühne
       P.ton(name, wert), P.vibrieren(ms)       sicher, auch wenn opt.ton fehlt
       P.chips()           Chip-Anzeige neu lesen (zählt weich hoch/runter)
       P.ruhig             true bei prefers-reduced-motion
       P.beiRundenende     Funktion, die das Spiel setzt (wird bei „Runde vorbei“ gerufen)
       P.zu()              alles abräumen (vom Spiel in schliessen() aufrufen)
     sprite(key, b, h, zeichne(ctx,b,h))  → Canvas, einmal gezeichnet und gemerkt
     rundRechteck(ctx, x, y, b, h, r)     Pfad
     SCHRIFT                              Display-Schrift für Canvas

   ======================================================================
   SO BAUST DU EIN NEUES CASINO-SPIEL
   ======================================================================
   1. casinoclash/spiele/<id>.js anlegen (kugelfall.js ist das übersichtlichste
      Beispiel: eigene Züge, mehrere gleichzeitig, Canvas).
   2. Grundgerüst:
        (function(root){
        'use strict';
        const CC=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.CCSpiele;
        const H=CC.helfer;
        // QUOTEN-TABELLE oben, gut kommentiert
        function simulieren(rng, einsatz, wahl){ … return {gewinn, extra}; }   // nur rng!
        const DEF={ id:'<id>', name, emoji, regel, anleitung, minEinsatz:10, maxEinsatz:null,
          maxQuote, gemeinsam:false, simulieren,
          bot(rng, chips, ctx){ … }, rundenende(){ … }, oeffnen(el, opt){ … } };
        CC.registrieren(DEF);
        })(this);
   3. Zufall: in simulieren/bot NUR das übergebene rng, in der Platte opt.zufall()
      (der Test sucht in den Dateien nach dem eingebauten Zufall von JavaScript).
   4. In oeffnen() mit P = H.platte(el, opt, DEF, {…}) arbeiten; Einsatz über
      P.setzen(…) – zug.fertig(gewinn inkl. Einsatz, extra) GENAU einmal.
      Beim Schließen offene Züge sofort fertig rechnen.
   5. Neue Tonnamen: in TOENE unten UND in casinoclash/toene.js (KLAENGE) eintragen,
      sonst schlägt der Test fehl. Vertrag Abschnitt 6 mitpflegen.
   6. Datei in spiele/test.html und casinoclash/index.html eintragen, dann
        node casinoclash/spiele/spiele.test.js
      und test.html?spiel=<id>&b=360 (auch &h=320) im Browser prüfen.
   ========================================================================== */
(function(root){
'use strict';

/* Erlaubte Tonnamen (Vertrag Abschnitt 6). Klang: casinoclash/toene.js. */
const TOENE={
  klick:'leiser Knopf-Klick',
  chip:'Chip wird gesetzt (Keramik-Klacken)',
  walze:'Walzen rattern (≈ 2 s)',
  walzeStopp:'eine Walze rastet ein',
  gewinnKlein:'kleiner Gewinn (Glöckchen)',
  gewinnGross:'großer Gewinn (Glocken + Münzen)',
  jackpot:'Jackpot-Fanfare mit Glocken',
  verloren:'verloren (leise, nicht schrill)',
  karte:'Karte wird ausgeteilt / umgedreht',
  mischen:'Karten mischen',
  kugelRoll:'Roulette-Kugel rollt (≈ 6 s, wird langsamer)',
  kugelFaellt:'Kugel klackert in die Tasche',
  stift:'Kugelfall: Kugel trifft einen Stift (wert 0…1 = Reihe, Tonhöhe)',
  fach:'Kugelfall: Kugel landet im Fach (wert 0…1 = wie gut)',
  muenzen:'Münzregen (viele kleine Klicks)',
  trink:'Trinkbefehl',
  pleite:'Pleite',
  rundeStart:'Runde beginnt',
  rundeEnde:'Runde vorbei',
  tick:'Ticken (letzte Sekunden)',
  freispiele:'Automat: Freispiele ausgelöst (Fanfare mit Glitzer)',
  streu:'Automat: Streu-/Wild-Symbol rastet ein (wert 0…1 = wie viele schon, Tonhöhe steigt)',
  ausbreiten:'Automat: Sondersymbol breitet sich über die Walze aus (Schimmer nach oben)',
  linie:'Automat: eine Gewinnlinie wird gezeigt (wert 0…1 = welche, Tonhöhe)'
};
const EINSAETZE=[10,50,100,500,'alles'];

const spiele=[];
const nachId=Object.create(null);

/* ---------- Register ---------- */
function pruefeDef(d){
  if(!d||typeof d!=='object')return 'kein Objekt';
  if(typeof d.id!=='string'||!/^[a-z0-9-]+$/.test(d.id))return 'id fehlt oder enthält andere Zeichen als a–z, 0–9, -';
  for(const k of ['name','emoji','regel','anleitung'])if(typeof d[k]!=='string'||!d[k].trim())return k+' fehlt';
  if(!(typeof d.minEinsatz==='number'&&d.minEinsatz>0))return 'minEinsatz muss eine Zahl > 0 sein';
  if(!(d.maxEinsatz===null||(typeof d.maxEinsatz==='number'&&d.maxEinsatz>=d.minEinsatz)))return 'maxEinsatz muss null oder ≥ minEinsatz sein';
  if(!(typeof d.maxQuote==='number'&&isFinite(d.maxQuote)&&d.maxQuote>=1))return 'maxQuote muss eine Zahl ≥ 1 sein';
  if(typeof d.gemeinsam!=='boolean')return 'gemeinsam muss true/false sein';
  for(const k of ['oeffnen','rundenende','simulieren','bot'])if(typeof d[k]!=='function')return k+' fehlt';
  if(d.gemeinsam&&typeof d.drehungen!=='function')return 'gemeinsame Spiele brauchen drehungen(runde)';
  if(d.vollbild!==undefined&&typeof d.vollbild!=='boolean')return 'vollbild muss true/false sein (oder fehlen)';
  return '';
}
function registrieren(def){
  const f=pruefeDef(def);
  if(f)throw new Error('CCSpiele.registrieren('+(def&&def.id)+'): '+f);
  if(nachId[def.id])throw new Error('CCSpiele.registrieren: id "'+def.id+'" gibt es schon');
  spiele.push(def);nachId[def.id]=def;
  return def;
}
const liste=()=>spiele.slice();
const hole=id=>nachId[id]||null;

/* ---------- Helfer ohne DOM ---------- */
function hash(t){t=String(t);let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry32(a){a=a>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
/* zufall(seed, ...salz): eigener Zufallsstrom. seed Zahl oder Text, beliebig viele Salze
   (z. B. zufall(runde.seed,'roulette',k)). */
function zufall(seed){
  const salz=Array.prototype.slice.call(arguments,1).join(':');
  const s=typeof seed==='number'&&isFinite(seed)?((Math.floor(Math.abs(seed))>>>0)^Math.floor(Math.abs(seed)/4294967296))>>>0:hash(seed);
  const r=mulberry32((s^hash(salz))>>>0);r();   // ersten Wert verwerfen (bessere Streuung bei ähnlichen Seeds)
  return r;
}
const ganz=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const wahl=(r,arr)=>arr[Math.floor(r()*arr.length)];
function mischen(r,arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a}
/* gewichtet(rng,[3,1,1]) → 0, 1 oder 2 mit Wahrscheinlichkeit 3/5, 1/5, 1/5 */
function gewichtet(r,g){let s=0;for(let i=0;i<g.length;i++)s+=g[i];let x=r()*s;for(let i=0;i<g.length;i++){x-=g[i];if(x<0)return i}return g.length-1}
const klemm=(x,a,b)=>x<a?a:x>b?b:x;
const lerp=(a,b,t)=>a+(b-a)*t;
const glatt=t=>{t=klemm(t,0,1);return t*t*(3-2*t)};
const ausKubisch=t=>{t=klemm(t,0,1);return 1-Math.pow(1-t,3)};
const ausBack=(t,c)=>{c=c==null?1.70158:c;t=klemm(t,0,1)-1;return 1+(c+1)*t*t*t+c*t*t};
const ausElastisch=t=>{t=klemm(t,0,1);if(t===0||t===1)return t;return Math.pow(2,-10*t)*Math.sin((t*10-.75)*(2*Math.PI/3))+1};
const zahl=(x,nk)=>{const t=(+x).toFixed(nk||0);const teile=t.split('.');return teile[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(teile[1]?','+teile[1]:'')};
const chipsText=n=>zahl(Math.round(n||0));
const kurz=n=>{n=Math.round(n||0);if(n<1000)return String(n);if(n<10000)return zahl(Math.floor(n/100)/10,1).replace(',0','')+'k';if(n<1e6)return Math.floor(n/1000)+'k';return zahl(Math.floor(n/1e5)/10,1).replace(',0','')+'M'};
const faktorText=f=>(Math.round(f*100)/100).toString().replace('.',',')+'×';
/* Typischer Bot-Einsatz: meist 5–15 % der Chips, gerundet auf das Chip-Raster. */
function botEinsatz(r,chips,min,max){
  if(chips<min)return 0;
  let e=chips*(0.04+r()*0.14);
  if(r()<0.06)e=chips*0.5;                  // ab und zu mutig
  if(r()<0.02)e=chips;                      // ganz selten: alles
  const raster=e>=500?500:e>=100?100:e>=50?50:10;
  e=Math.max(min,Math.round(e/raster)*raster);
  if(max!=null)e=Math.min(e,max);
  return Math.min(e,Math.floor(chips));
}

/* ---------- Helfer mit DOM ---------- */
const imBrowser=()=>typeof document!=='undefined'&&typeof window!=='undefined';
const SCHRIFT='"Lilita One","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
function stil(id,css){
  if(!imBrowser()||document.getElementById(id))return;
  const st=document.createElement('style');st.id=id;st.textContent=css;(document.head||document.documentElement).appendChild(st);
}
function el(tag,klasse,eltern,text){
  const e=document.createElement(tag);if(klasse)e.className=klasse;if(text!==undefined)e.textContent=text;if(eltern)eltern.appendChild(e);return e;
}
function rundRechteck(ctx,x,y,b,h,r){r=Math.max(0,Math.min(r,b/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+b,y,x+b,y+h,r);ctx.arcTo(x+b,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+b,y,r);ctx.closePath()}
/* Sprite-Zwischenspeicher: einmal zeichnen, danach nur noch drawImage. */
const SPRITES=new Map();
function sprite(key,b,h,zeichne){
  let s=SPRITES.get(key);if(s)return s;
  s=document.createElement('canvas');s.width=Math.max(1,Math.ceil(b));s.height=Math.max(1,Math.ceil(h));
  zeichne(s.getContext('2d'),s.width,s.height);SPRITES.set(key,s);
  if(SPRITES.size>600){const k=SPRITES.keys().next().value;SPRITES.delete(k)}
  return s;
}
const dprWert=()=>Math.min(2,(typeof devicePixelRatio==='number'&&devicePixelRatio)||1);
const ruhigWunsch=()=>{try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){return false}};

/* Gemeinsames Aussehen aller Platten (Präfix .ccs, damit nichts mit index.html kollidiert). */
const CSS=`
.ccs{--ccs-a:#FF4FA0;--ccs-b:#FFB13D;position:relative;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;color:#FFF6E8;
 background:radial-gradient(120% 70% at 50% 0%,rgba(120,40,190,.55),rgba(120,40,190,0) 60%),radial-gradient(90% 60% at 50% 110%,rgba(255,60,160,.25),rgba(255,60,160,0) 70%),linear-gradient(180deg,#1B0B3A 0%,#120726 60%,#0B0418 100%);
 font-family:var(--font-body,"Nunito",system-ui,sans-serif);font-weight:800;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;isolation:isolate;contain:layout paint}
.ccs *{box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
:where(.ccs) button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation}
.ccs-kopf{flex:none;height:42px;display:flex;align-items:center;gap:8px;padding:0 4px 0 12px;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,.15));border-bottom:1px solid rgba(255,214,120,.18);position:relative;z-index:5}
.ccs-kopf::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:linear-gradient(90deg,transparent,var(--ccs-a),var(--ccs-b),transparent);opacity:.8}
.ccs-titel{flex:1;min-width:0;font-family:var(--font-display,${SCHRIFT});font-size:18px;letter-spacing:.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff;text-shadow:0 0 12px var(--ccs-a),0 2px 0 rgba(0,0,0,.5)}
.ccs-geld{flex:none;display:flex;align-items:center;gap:6px;height:30px;padding:0 11px 0 5px;border-radius:99px;background:linear-gradient(180deg,#2A1650,#170A30);border:1px solid rgba(255,214,120,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 0 14px rgba(255,190,60,.15);font-variant-numeric:tabular-nums;font-size:15px;font-weight:900;color:#FFE7A8;transition:box-shadow .3s}
.ccs-geld i{width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFF6C8 0 12%,#FFD54A 30%,#D99A10 70%,#8A5A00 100%);box-shadow:inset 0 0 0 2px rgba(255,240,180,.55),0 1px 2px rgba(0,0,0,.5)}
.ccs-geld.plus{box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 0 22px rgba(255,200,60,.85);color:#fff}
.ccs-geld.minus{color:#FFB3C4}
.ccs-zu{flex:none;width:44px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:20px;color:rgba(255,255,255,.8)}
.ccs-zu:active{background:rgba(255,255,255,.1)}
.ccs-zu.breit{width:auto;height:36px;padding:0 13px;margin-right:4px;border-radius:99px;font-size:14.5px;font-weight:900;white-space:nowrap;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3)}
.ccs-buehne{flex:1;min-height:0;position:relative;overflow:hidden}
.ccs-buehne>canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.ccs-fx{pointer-events:none;z-index:6}
.ccs-fuss{flex:none;display:flex;align-items:center;gap:6px;padding:7px 8px calc(7px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.55));border-top:1px solid rgba(255,255,255,.08);position:relative;z-index:5;min-height:62px}
.ccs-einsatz{display:flex;gap:4px;flex:none}
.ccs-chip{--c:#2F7BFF;--r:#fff;position:relative;width:44px;height:48px;display:grid;place-items:center;flex:none}
.ccs-chip>span{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-size:12.5px;font-weight:900;color:#fff;letter-spacing:-.3px;
 background:radial-gradient(circle,var(--c) 0 47%,rgba(255,255,255,.95) 48% 51%,var(--c) 52% 63%,transparent 64%),repeating-conic-gradient(var(--r) 0 14deg,var(--c) 14deg 45deg);
 box-shadow:0 3px 0 rgba(0,0,0,.45),0 4px 8px rgba(0,0,0,.4),inset 0 0 0 1px rgba(0,0,0,.3);text-shadow:0 1px 1px rgba(0,0,0,.6);transition:transform .16s cubic-bezier(.2,1.6,.4,1),box-shadow .16s,filter .2s}
.ccs-chip.an>span{transform:translateY(-4px) scale(1.06);box-shadow:0 7px 0 rgba(0,0,0,.35),0 0 0 2px #FFE27A,0 0 16px 3px rgba(255,210,80,.7)}
.ccs-chip:disabled>span{filter:grayscale(.8) brightness(.55)}
.ccs-chip.c10{--c:#2C6FE8}.ccs-chip.c50{--c:#E0304E}.ccs-chip.c100{--c:#139A5B}.ccs-chip.c500{--c:#7B35D6}.ccs-chip.calles{--c:#161018;--r:#E8B640;color:#FFD86A}
.ccs-chip.calles>span{color:#FFD86A;font-size:11px}
.ccs-los{flex:1;min-width:0;height:52px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;position:relative;overflow:hidden;
 background:linear-gradient(180deg,var(--ccs-b),var(--ccs-a));box-shadow:0 5px 0 rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.45),0 0 22px rgba(255,80,160,.35);
 font-family:var(--font-display,${SCHRIFT});font-size:19px;letter-spacing:.3px;white-space:nowrap;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35);transition:transform .07s,box-shadow .07s,filter .2s}
.ccs-los small{font-family:var(--font-body,"Nunito",sans-serif);font-size:11.5px;font-weight:900;letter-spacing:.2px;opacity:.92;margin-top:3px}
.ccs-los::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.45) 45%,transparent 60%);transform:translateX(-120%);animation:ccsGlanz 3.2s ease-in-out infinite}
.ccs-los:active:not(:disabled){transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.45)}
.ccs-los:disabled{filter:grayscale(.85) brightness(.6)}
.ccs-los:disabled::after{display:none}
.ccs-los.zweit{background:linear-gradient(180deg,#3B2A6E,#24164A);box-shadow:0 5px 0 rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.18);font-size:18px}
.ccs-los.gruen{background:linear-gradient(180deg,#3FE39C,#0F9A63)}
.ccs-los.gold{background:linear-gradient(180deg,#FFE07A,#E39A12);color:#3A1E00;text-shadow:0 1px 0 rgba(255,255,255,.4)}
.ccs-los.rot{background:linear-gradient(180deg,#FF7A8E,#D41E4A)}
.ccs-gewinn{position:absolute;left:0;right:0;top:50%;z-index:7;display:flex;flex-direction:column;align-items:center;pointer-events:none;transform:translateY(-50%);opacity:0}
.ccs-gewinn.an{animation:ccsGewinn 2.4s cubic-bezier(.2,1.2,.3,1) forwards}
.ccs-gewinn.lang.an{animation-duration:4.2s}
.ccs-gewinn b{font-family:var(--font-display,${SCHRIFT});font-weight:400;font-size:clamp(40px,14vw,64px);line-height:1;color:#FFE27A;font-variant-numeric:tabular-nums;
 text-shadow:0 4px 0 #7A3E00,0 0 24px rgba(255,200,60,.9),0 0 60px rgba(255,120,40,.6);-webkit-text-stroke:1.5px rgba(80,30,0,.5)}
.ccs-gewinn span{font-family:var(--font-display,${SCHRIFT});font-size:17px;letter-spacing:2px;color:#fff;text-shadow:0 0 12px var(--ccs-a),0 2px 0 rgba(0,0,0,.6);margin-bottom:2px}
.ccs-schwebe{position:absolute;z-index:7;pointer-events:none;transform:translate(-50%,-50%);font-family:var(--font-display,${SCHRIFT});font-size:20px;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.6),0 0 10px currentColor;animation:ccsSchweb 1.1s ease-out forwards}
.ccs-hinweis{position:absolute;left:50%;bottom:10px;z-index:8;transform:translateX(-50%);max-width:92%;padding:7px 14px;border-radius:99px;background:rgba(12,6,26,.88);border:1px solid rgba(255,255,255,.18);font-size:13.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;animation:ccsHin .25s ease-out}
.ccs-vorbei{position:absolute;left:-10%;right:-10%;top:50%;z-index:9;transform:translateY(-50%) rotate(-6deg);padding:8px 0;text-align:center;pointer-events:none;
 background:linear-gradient(90deg,rgba(212,30,74,.0),rgba(212,30,74,.92) 15%,rgba(212,30,74,.92) 85%,rgba(212,30,74,0));font-family:var(--font-display,${SCHRIFT});font-size:26px;letter-spacing:2px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.4);display:none}
.ccs.vorbei .ccs-vorbei{display:block;animation:ccsHin .35s cubic-bezier(.2,1.6,.4,1)}
.ccs.vorbei .ccs-einsatz{opacity:.4;pointer-events:none}
@keyframes ccsGlanz{0%,60%{transform:translateX(-120%)}85%,100%{transform:translateX(120%)}}
@keyframes ccsGewinn{0%{opacity:0;transform:translateY(-50%) scale(.4)}12%{opacity:1;transform:translateY(-50%) scale(1.12)}22%{transform:translateY(-50%) scale(1)}80%{opacity:1;transform:translateY(-50%) scale(1)}100%{opacity:0;transform:translateY(-70%) scale(.9)}}
@keyframes ccsSchweb{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}20%{opacity:1;transform:translate(-50%,-70%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-220%) scale(1)}}
@keyframes ccsHin{from{opacity:0;transform:translateX(-50%) translateY(8px)}}
@media (prefers-reduced-motion: reduce){.ccs-los::after{display:none}.ccs-gewinn.an{animation-duration:1.6s}}
`;

/* ---------- Die Platte ----------
   Baut das gemeinsame Gerüst in el und kümmert sich um alles, was jedes
   Spiel braucht. o = {farbe:[a,b], lichter:true|false, titel}. */
function platte(ziel,opt,def,o){
  o=o||{};opt=opt||{};
  stil('ccs-basis-stil',CSS);
  const P={opt,def,ruhig:ruhigWunsch(),aktiv:true,offen:new Set(),beiRundenende:null};
  const aufraeumen=[],timer=new Set(),schleifen=[];
  let rafId=0,letzt=0;

  /* Gerüst */
  P.wurzel=el('div','ccs ccs-'+def.id);
  if(o.farbe){P.wurzel.style.setProperty('--ccs-a',o.farbe[0]);P.wurzel.style.setProperty('--ccs-b',o.farbe[1])}
  const kopf=el('div','ccs-kopf',P.wurzel);
  P.titel=el('div','ccs-titel',kopf,o.titel||(def.emoji+' '+def.name));
  const geld=el('div','ccs-geld',kopf);el('i','',geld);const geldZahl=el('span','',geld,'0');
  const zu=el('button','ccs-zu'+(o.zuText?' breit':''),kopf,o.zuText||'✕');zu.title='Aufstehen';zu.setAttribute('aria-label','Aufstehen');
  zu.onclick=()=>{P.ton('klick');if(opt.schliessen)opt.schliessen()};
  P.buehne=el('div','ccs-buehne',P.wurzel);
  P.fuss=el('div','ccs-fuss',P.wurzel);
  const vorbei=el('div','ccs-vorbei',P.buehne,'RUNDE VORBEI');
  const gew=el('div','ccs-gewinn',P.buehne);const gewLabel=el('span','',gew,'GEWINN');const gewZahl=el('b','',gew,'0');
  ziel.appendChild(P.wurzel);

  /* Sicher aufrufen */
  P.ton=(n,w)=>{if(!P.aktiv||!opt.ton)return;try{opt.ton(n,w)}catch(e){}};
  P.vibrieren=ms=>{if(!P.aktiv||!opt.vibrieren)return;try{opt.vibrieren(ms)}catch(e){}};
  P.jetzt=()=>{try{return opt.jetzt?opt.jetzt():Date.now()}catch(e){return Date.now()}};
  P.zufall=()=>{const z=opt.zufall?opt.zufall():0.5;return z>=0&&z<1?z:0.5};
  P.darf=()=>!(opt.runde&&isFinite(opt.runde.ende)&&P.jetzt()>opt.runde.ende);
  P.beimStopp=fn=>{aufraeumen.push(fn)};
  P.nach=(ms,fn)=>{const id=setTimeout(()=>{timer.delete(id);if(P.aktiv)fn()},Math.max(0,ms));timer.add(id);return id};

  /* Chips oben – zählt weich zum neuen Stand */
  let geldIst=0,geldSoll=0,geldT=0;
  const geldZeigen=v=>{geldZahl.textContent=chipsText(v)};
  P.chips=sofort=>{
    let v=0;try{v=opt.chips?+opt.chips():0}catch(e){}
    if(!isFinite(v))v=0;
    if(v!==geldSoll){
      geld.classList.remove('plus','minus');void geld.offsetWidth;
      geld.classList.add(v>geldSoll?'plus':'minus');
      clearTimeout(geldT);geldT=setTimeout(()=>geld.classList.remove('plus','minus'),900);
    }
    geldSoll=v;if(sofort){geldIst=v;geldZeigen(v)}
    if(P._einsatz)P._einsatz.aktualisieren();
  };

  /* Canvas mit devicePixelRatio (höchstens 2) */
  P.leinwand=(eltern,klasse)=>{
    eltern=eltern||P.buehne;
    const c=el('canvas',klasse||'',null);eltern.insertBefore(c,eltern.firstChild);
    const L={c,ctx:c.getContext('2d'),b:1,h:1,dpr:1,beiGroesse:null};
    const groesse=()=>{const r=eltern.getBoundingClientRect();const dpr=dprWert();
      const b=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));
      if(b===L.b&&h===L.h&&dpr===L.dpr)return;L.b=b;L.h=h;L.dpr=dpr;c.width=Math.round(b*dpr);c.height=Math.round(h*dpr);
      L.ctx.setTransform(dpr,0,0,dpr,0,0);if(L.beiGroesse)L.beiGroesse()};
    L.groesse=groesse;groesse();
    if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(groesse);ro.observe(eltern);P.beimStopp(()=>ro.disconnect())}
    else{window.addEventListener('resize',groesse);P.beimStopp(()=>window.removeEventListener('resize',groesse))}
    return L;
  };

  /* Eine rAF-Schleife für alles: fn(dt in s, höchstens 0,05; t in ms) */
  P.schleife=fn=>{schleifen.push(fn);return ()=>{const i=schleifen.indexOf(fn);if(i>=0)schleifen.splice(i,1)}};
  const takt=n=>{
    rafId=0;if(!P.aktiv)return;
    const dt=Math.min(.05,Math.max(0,(n-(letzt||n))/1000));letzt=n;
    /* Chips-Zähler */
    if(geldIst!==geldSoll){const d=geldSoll-geldIst;geldIst=Math.abs(d)<1?geldSoll:geldIst+d*Math.min(1,dt*7)+(d>0?.5:-.5);if((d>0&&geldIst>geldSoll)||(d<0&&geldIst<geldSoll))geldIst=geldSoll;geldZeigen(geldIst)}
    for(const f of schleifen.slice()){try{f(dt,n)}catch(e){if(typeof console!=='undefined')console.error(e)}}
    zeichneFx(dt,n);
    rafId=requestAnimationFrame(takt);
  };

  /* ---------- Effekt-Ebene: Lauflichter, Münzen, Konfetti, Funken ---------- */
  const fx=P.leinwand(P.buehne,'ccs-fx');
  P.buehne.appendChild(fx.c);           // nach vorn (über das Spiel)
  const teile=[];                       // Partikel
  let lichtArt=o.lichter===false?'aus':'ruhe',lichtBis=0,lichtPhase=0,blitz=0,blitzFarbe='255,220,120';
  P.licht=(art,ms)=>{lichtArt=art;lichtBis=ms?performance.now()+ms:0};
  P.blitz=(farbe,staerke)=>{blitz=P.ruhig?Math.min(.25,staerke||.5):(staerke||.6);blitzFarbe=farbe||'255,220,120'};
  const birne=(an,farbe)=>sprite('ccs-birne-'+an+'-'+farbe,24,24,(c,b,h)=>{
    const g=c.createRadialGradient(b/2,h/2,0,b/2,h/2,b/2);
    if(an){g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba('+farbe+',1)');g.addColorStop(.45,'rgba('+farbe+',.45)');g.addColorStop(1,'rgba('+farbe+',0)')}
    else{g.addColorStop(0,'rgba('+farbe+',.55)');g.addColorStop(.16,'rgba('+farbe+',.35)');g.addColorStop(.3,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0)')}
    c.fillStyle=g;c.fillRect(0,0,b,h)});
  const FARBEN=['255,210,90','255,90,170','80,230,255','140,255,140','200,120,255'];
  function birnenPunkte(b,h){
    /* Punkte entlang des Bühnenrands, Abstand ≈ 22 px */
    const pts=[],m=5,ab=22;const U=2*(b-2*m)+2*(h-2*m);const n=Math.max(8,Math.round(U/ab));
    for(let i=0;i<n;i++){let s=i/n*U,x,y;
      if(s<b-2*m){x=m+s;y=m}else if((s-=b-2*m)<h-2*m){x=b-m;y=m+s}else if((s-=h-2*m)<b-2*m){x=b-m-s;y=h-m}else{s-=b-2*m;x=m;y=h-m-s}
      pts.push([x,y])}
    return pts;
  }
  let pts=null,ptsB=0,ptsH=0;
  const muenzSprite=w=>sprite('ccs-muenze',32,32,(c,b,h)=>{
    const g=c.createRadialGradient(b*.38,h*.32,1,b/2,h/2,b/2);g.addColorStop(0,'#FFF7C8');g.addColorStop(.35,'#FFD447');g.addColorStop(.8,'#D08A0A');g.addColorStop(1,'#7A4A00');
    c.fillStyle=g;c.beginPath();c.arc(b/2,h/2,b/2-1,0,7);c.fill();
    c.strokeStyle='rgba(255,245,190,.8)';c.lineWidth=1.5;c.beginPath();c.arc(b/2,h/2,b/2-5,0,7);c.stroke();
    c.fillStyle='rgba(140,80,0,.55)';c.font='bold 15px '+SCHRIFT;c.textAlign='center';c.textBaseline='middle';c.fillText('C',b/2,h/2+1)});
  function zeichneFx(dt,n){
    const c=fx.ctx,b=fx.b,h=fx.h;
    c.clearRect(0,0,b,h);
    if(lichtBis&&n>lichtBis){lichtArt=o.lichter===false?'aus':'ruhe';lichtBis=0}
    /* Blitz */
    if(blitz>0){c.fillStyle='rgba('+blitzFarbe+','+(blitz*.55).toFixed(3)+')';c.fillRect(0,0,b,h);blitz=Math.max(0,blitz-dt*2.2)}
    /* Lauflichter */
    if(lichtArt!=='aus'){
      if(!pts||ptsB!==b||ptsH!==h){pts=birnenPunkte(b,h);ptsB=b;ptsH=h}
      const tempo={ruhe:3,gewinn:16,gross:26,jackpot:30,spannung:10}[lichtArt]||3;
      lichtPhase+=dt*(P.ruhig?Math.min(tempo,4):tempo);
      const N=pts.length;
      for(let i=0;i<N;i++){
        let an,farbe='255,210,90';
        if(lichtArt==='ruhe'){an=((i+Math.floor(lichtPhase))%4)===0;farbe='255,200,110'}
        else if(lichtArt==='gewinn'){an=((i+Math.floor(lichtPhase))%3)!==0}
        else if(lichtArt==='gross'){an=((i+Math.floor(lichtPhase))%2)===0;farbe=FARBEN[(Math.floor(i/3)+Math.floor(lichtPhase/4))%3]}
        else if(lichtArt==='jackpot'){an=P.ruhig?true:((i+Math.floor(lichtPhase))%2)===0;farbe=FARBEN[(i+Math.floor(lichtPhase/2))%FARBEN.length]}
        else{an=Math.floor(lichtPhase)%2===0;farbe='255,90,170'}
        const s=an?(lichtArt==='ruhe'?16:20):14;
        c.drawImage(birne(an,farbe),pts[i][0]-s/2,pts[i][1]-s/2,s,s);
      }
    }
    /* Partikel */
    if(teile.length){
      const mz=muenzSprite();
      for(let i=teile.length-1;i>=0;i--){
        const p=teile[i];p.t+=dt;
        p.vy+=p.g*dt;p.vx*=(1-p.reib*dt);p.vy*=(1-p.reib*.5*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
        if(p.t>p.leben||p.y>h+30){teile.splice(i,1);continue}
        const a=Math.min(1,(p.leben-p.t)/.35);
        c.globalAlpha=a;
        if(p.art==='m'){const sx=Math.cos(p.rot)*p.s;c.drawImage(mz,p.x-Math.abs(sx)/2,p.y-p.s/2,Math.max(1,Math.abs(sx)),p.s)}
        else if(p.art==='k'){c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.scale(1,Math.cos(p.rot*1.7));c.fillStyle=p.farbe;c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()}
        else{c.globalCompositeOperation='lighter';c.fillStyle=p.farbe;c.beginPath();c.arc(p.x,p.y,p.s*(1-p.t/p.leben*.6),0,7);c.fill();c.globalCompositeOperation='source-over'}
      }
      c.globalAlpha=1;
    }
  }
  const grenze=()=>P.ruhig?40:220;
  P.muenzen=(n,x,y)=>{if(P.ruhig)n=Math.min(n,8);x=x==null?fx.b/2:x;y=y==null?fx.h/2:y;
    for(let i=0;i<n&&teile.length<grenze();i++){const w=-Math.PI/2+(P.zufall()-.5)*2.2,v=180+P.zufall()*320;
      teile.push({art:'m',x:x+(P.zufall()-.5)*20,y,vx:Math.cos(w)*v,vy:Math.sin(w)*v,g:900,reib:.6,rot:P.zufall()*6,vr:6+P.zufall()*10,s:12+P.zufall()*8,t:0,leben:1.6+P.zufall()*.8})}};
  P.muenzregen=n=>{if(P.ruhig)n=Math.min(n,10);for(let i=0;i<n&&teile.length<grenze();i++)teile.push({art:'m',x:P.zufall()*fx.b,y:-20-P.zufall()*fx.h*.8,vx:(P.zufall()-.5)*40,vy:60+P.zufall()*120,g:520,reib:.3,rot:P.zufall()*6,vr:5+P.zufall()*9,s:13+P.zufall()*9,t:0,leben:3})};
  const KF=['#FF4FA0','#FFD447','#45E6FF','#7CFF8A','#B67BFF','#FF7A45'];
  P.konfetti=n=>{if(P.ruhig)n=Math.min(n,12);for(let i=0;i<n&&teile.length<grenze();i++)teile.push({art:'k',x:P.zufall()*fx.b,y:-10-P.zufall()*fx.h*.5,vx:(P.zufall()-.5)*90,vy:40+P.zufall()*80,g:160,reib:1.2,rot:P.zufall()*6,vr:(P.zufall()-.5)*14,s:6+P.zufall()*6,farbe:KF[i%KF.length],t:0,leben:3.4})};
  P.funken=(n,x,y,farbe)=>{if(P.ruhig)n=Math.min(n,6);for(let i=0;i<n&&teile.length<grenze();i++){const w=P.zufall()*Math.PI*2,v=40+P.zufall()*160;
    teile.push({art:'f',x,y,vx:Math.cos(w)*v,vy:Math.sin(w)*v,g:120,reib:2.5,rot:0,vr:0,s:1.5+P.zufall()*2.2,farbe:farbe||'rgba(255,220,120,.9)',t:0,leben:.4+P.zufall()*.5})}};

  /* Schwebender Text, Hinweis */
  P.schwebe=(text,x,y,farbe)=>{const s=el('div','ccs-schwebe',P.buehne,text);s.style.left=x+'px';s.style.top=y+'px';s.style.color=farbe||'#FFE27A';P.nach(1200,()=>s.remove())};
  let hinw=null,hinwT=0;
  P.hinweis=(text,ms)=>{if(hinw)hinw.remove();hinw=el('div','ccs-hinweis',P.buehne,text);clearTimeout(hinwT);const h=hinw;hinwT=setTimeout(()=>{h.remove();if(hinw===h)hinw=null},ms||1800)};

  /* Gewinn-Show: Zahl zählt hoch, Lichter, Münzen, Ton. Gibt die Stufe zurück. */
  let zaehlId=0;
  P.gewinn=(betrag,einsatz,x)=>{
    x=x||{};const f=einsatz>0?betrag/einsatz:0;
    const stufe=x.jackpot?'jackpot':f>=10?'gross':f>=3?'mittel':'klein';
    gew.classList.remove('an','lang');void gew.offsetWidth;
    gewLabel.textContent=x.titel||(stufe==='jackpot'?'★ JACKPOT ★':stufe==='gross'?'MEGA-GEWINN':stufe==='mittel'?'GROSSER GEWINN':'GEWINN');
    if(stufe==='jackpot'||stufe==='gross')gew.classList.add('lang');
    gew.style.top=x.oben||'';gew.classList.add('an');
    const dauer=stufe==='jackpot'?2600:stufe==='gross'?1800:stufe==='mittel'?900:450;
    const t0=performance.now(),id=++zaehlId;
    const lauf=()=>{if(id!==zaehlId||!P.aktiv)return;const t=Math.min(1,(performance.now()-t0)/dauer);gewZahl.textContent='+'+chipsText(betrag*ausKubisch(t));if(t<1)requestAnimationFrame(lauf)};
    lauf();
    const mx=x.x==null?fx.b/2:x.x,my=x.y==null?fx.h/2:x.y;
    if(stufe==='jackpot'){P.licht('jackpot',5200);P.ton('jackpot');P.muenzregen(90);P.konfetti(70);P.blitz('255,230,140',.9);P.vibrieren([60,60,60,60,200,80,300]);P.nach(500,()=>P.ton('muenzen'))}
    else if(stufe==='gross'){P.licht('gross',3600);P.ton('gewinnGross');P.muenzen(45,mx,my);P.muenzregen(40);P.konfetti(30);P.blitz('255,220,120',.6);P.vibrieren([40,60,40,60,120]);P.nach(250,()=>P.ton('muenzen'))}
    else if(stufe==='mittel'){P.licht('gewinn',2200);P.ton('gewinnGross');P.muenzen(26,mx,my);P.vibrieren([30,50,60]);P.nach(200,()=>P.ton('muenzen'))}
    else{P.licht('gewinn',1300);P.ton('gewinnKlein');if(f>1)P.muenzen(10,mx,my);P.vibrieren(30)}
    return stufe;
  };

  /* Knöpfe */
  P.knopf=(eltern,text,klasse,fn)=>{const k=el('button','ccs-los '+(klasse||''),eltern);k.innerHTML='';const t=el('span','',k,text);const s=el('small','',k);s.hidden=true;
    k._text=t;k._klein=s;k.setze=(a,b)=>{t.textContent=a;if(b){s.textContent=b;s.hidden=false}else s.hidden=true};
    k.onclick=e=>{if(k.disabled)return;fn&&fn(e)};return k};

  /* Einsatz-Leiste 10 · 50 · 100 · 500 · Alles (Wahl wird je Spiel gemerkt) */
  P.einsatzLeiste=(eltern,eo)=>{
    eo=eo||{};const box=el('div','ccs-einsatz',eltern);
    const merk='cc_einsatz_'+def.id;let gewaehlt=100;
    try{const m=localStorage.getItem(merk);if(m)gewaehlt=m==='alles'?'alles':+m}catch(e){}
    if(EINSAETZE.indexOf(gewaehlt)<0)gewaehlt=100;
    const knoepfe=EINSAETZE.map(w=>{const k=el('button','ccs-chip c'+w,box);el('span','',k,w==='alles'?'ALLES':String(w));
      k.onclick=()=>{if(k.disabled)return;gewaehlt=w;try{localStorage.setItem(merk,String(w))}catch(e){}P.ton('chip');A.aktualisieren();if(eo.beiWahl)eo.beiWahl(A.wert())};
      k._w=w;return k});
    const A={
      el:box,
      roh:()=>gewaehlt,
      wert(){let c=0;try{c=Math.floor(+opt.chips())}catch(e){}const max=def.maxEinsatz==null?Infinity:def.maxEinsatz;
        if(gewaehlt==='alles')return Math.max(0,Math.min(c,max));return Math.min(gewaehlt,max)},
      setze(w){if(EINSAETZE.indexOf(w)>=0){gewaehlt=w;A.aktualisieren()}},
      aktualisieren(){let c=0;try{c=+opt.chips()}catch(e){}
        for(const k of knoepfe){k.classList.toggle('an',k._w===gewaehlt);k.disabled=k._w==='alles'?c<def.minEinsatz:c<k._w}},
      sperren(b){box.style.opacity=b?'.45':'';box.style.pointerEvents=b?'none':''}
    };
    P._einsatz=A;A.aktualisieren();return A;
  };

  /* Züge: zug.fertig garantiert genau einmal */
  P.setzen=(einsatz,info)=>{
    if(!P.darf())return null;
    let z=null;try{z=opt.setzen?opt.setzen(einsatz,info||{}):null}catch(e){z=null}
    if(!z)return null;
    const w={einsatz,info,fertig:false,
      ende(gewinn,extra){if(w.fertig)return;w.fertig=true;P.offen.delete(w);
        try{z.fertig(Math.max(0,Math.round(gewinn||0)),extra||{})}catch(e){if(typeof console!=='undefined')console.error(e)}
        P.chips()}};
    P.offen.add(w);P.chips();return w;
  };

  /* Rundenende beobachten: Knöpfe sperren, „Runde vorbei“ */
  let warVorbei=false;
  const pruefeRunde=()=>{
    const v=!P.darf();
    if(v!==warVorbei){warVorbei=v;P.wurzel.classList.toggle('vorbei',v);if(v&&P.beiRundenende)P.beiRundenende()}
    P.chips();
  };
  const rundenTimer=setInterval(pruefeRunde,300);
  P.beimStopp(()=>clearInterval(rundenTimer));
  P.vorbei=()=>warVorbei;

  /* Abräumen */
  P.zu=()=>{
    if(!P.aktiv)return;P.aktiv=false;
    if(rafId)cancelAnimationFrame(rafId);
    for(const id of timer)clearTimeout(id);timer.clear();
    for(const f of aufraeumen){try{f()}catch(e){}}
    clearTimeout(hinwT);clearTimeout(geldT);
    P.wurzel.remove();
  };

  P.chips(true);
  rafId=requestAnimationFrame(takt);
  P.nach(0,pruefeRunde);
  return P;
}

const helfer={zufall,hash,ganz,wahl,mischen,gewichtet,klemm,lerp,glatt,ausKubisch,ausBack,ausElastisch,zahl,chipsText,kurz,faktorText,botEinsatz,
  platte,sprite,rundRechteck,stil,el,SCHRIFT,imBrowser};

const CCSpiele={registrieren,liste,hole,TOENE,EINSAETZE,helfer,_pruefeDef:pruefeDef};
if(typeof module!=='undefined'&&module.exports)module.exports=CCSpiele;else root.CCSpiele=CCSpiele;
})(this);
