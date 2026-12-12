/* ==========================================================================
   PARTYCLASH · MINISPIEL-REGISTER (minispiele/register.js)
   --------------------------------------------------------------------------
   Das Register aller Partyclash-Minispiele (global PCMinispiele, in Node per
   require) plus kleine Helfer, die jedes Minispiel benutzen darf.
   Vertrag: docs/partyclash-schnittstellen.md, Abschnitt 5 „PCMinispiele“.
   Prüfung: node partyclash/minispiele/minispiele.test.js
   Ausprobieren: partyclash/minispiele/test.html?spiel=<id>&seed=<zahl>

   Diese Datei muss VOR den Minispiel-Dateien geladen werden:
     <script src="minispiele/register.js"></script>
     <script src="minispiele/zapfmeister.js"></script>   … usw.

   ÖFFENTLICHE API
     PCMinispiele.registrieren(def)   → def (mit Standardwerten ergänzt); wirft
                                         einen Fehler bei fehlenden Feldern oder
                                         doppelter id
     PCMinispiele.liste()             → [def, …] in Ladereihenfolge
     PCMinispiele.hole(id)            → def | null
     PCMinispiele.ARTEN               → ['alle','team','einer','duell']
     PCMinispiele.TOENE               → {name: 'Beschreibung'} – alle Tonnamen,
                                         die Minispiele an opt.ton schicken dürfen
     PCMinispiele.helfer              → Helfer (siehe unten)

   AUFBAU EINES MINISPIELS (def)
     id, name, emoji, arten, dauer (15–60 s), besser ('hoch'|'niedrig'),
     regel (1 Satz), anleitung (2–3 Sätze), starten(el, opt) → {stopp},
     bot(seed, staerke 0…1) → wert
     optional (alle sechs ersten Spiele haben sie):
       format(wert)  → Text für Ranglisten, z. B. "412 ms"   (Standard: String(wert))
       schlechtester → Wert für Abbruch/nicht abgegeben        (Standard: 0 bzw. 999999)
       bereich       → [min, max] möglicher Werte (Tests prüfen Bot-Werte darin)
       aufgabe(seed) → reine Daten der Aufgabe (gleicher seed = gleiche Aufgabe);
                       die Tests vergleichen das, der Bot rechnet damit

   opt beim Starten:
     seed          Zahl – ALLER Zufall der Aufgabe kommt daraus
     ton(name)     optional – Namen siehe TOENE
     vibrieren(ms) optional
     fertig(wert)  wird GENAU EINMAL aufgerufen (nach der Ergebnisanzeige),
                   nach stopp() nie mehr
     ohneCountdown optional true – das Minispiel zeigt dann kein eigenes 3-2-1
                   (wenn index.html schon einen Countdown gezeigt hat)

   ZEITEN: dauer = reine Spielzeit. Dazu kommen der eigene Countdown (≈ 2 s,
   entfällt mit ohneCountdown) und die Ergebnisanzeige (1,7 s). Eine Notbremse
   ruft fertig spätestens nach dauer + 12 s auf (mit s.notwert()).

   ======================================================================
   SO BAUST DU EIN NEUES MINISPIEL (Schritt für Schritt)
   ======================================================================
   1. Neue Datei partyclash/minispiele/<id>.js anlegen. Am einfachsten eine
      bestehende kopieren (ampelstart.js ist das kürzeste Beispiel mit DOM,
      zapfmeister.js eines mit Canvas).
   2. Grundgerüst:
        (function(root){
        'use strict';
        const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
        const H=PCM.helfer;
        function aufgabe(seed){ const r=H.zufall(seed,'<id>'); … return {…}; }  // nur Daten!
        const DEF={ id:'<id>', name:'…', emoji:'…', arten:['alle'], dauer:30,
          besser:'hoch', regel:'…', anleitung:'…', schlechtester:0, bereich:[0,100],
          format:w=>…, aufgabe,
          starten(el,opt){ const s=H.sitzung(el,opt,DEF); … return {stopp:s.stopp}; },
          bot(seed,staerke){ … } };
        PCM.registrieren(DEF);
        })(this);
      (DEF statt this benutzen – dann darf index.html starten auch „lose“ aufrufen.)
   3. Zufall: NUR über H.zufall(seed, salz) – nie Math.random für die Aufgabe.
      Alles, was die Aufgabe ausmacht (Wartezeiten, Reihenfolgen …), VORHER in
      aufgabe(seed) erzeugen. Dann hängt die Aufgabe nicht davon ab, was der
      Spieler tut, und alle Handys bekommen dieselbe.
   4. In starten() immer über die Sitzung s arbeiten (s = H.sitzung(el,opt,DEF)):
        s.feld                 Spielfläche (position:relative, füllt den Rest)
        s.leinwand()           Canvas mit devicePixelRatio → {c, ctx, b, h}
        s.zeiger(elem,{runter,hoch,bewegen},{leertaste:true})   Finger/Maus
        s.schleife((dt,jetzt)=>…)  requestAnimationFrame-Schleife
        s.nach(ms,fn)          setTimeout, wird bei stopp() abgeräumt
        s.countdown(fn)        3-2-1-LOS, danach fn (oder sofort bei ohneCountdown)
        s.uhr(sek,beiAblauf,{ticken})  Zeitleiste oben + Ablauf-Rückruf
        s.info(text)           kleiner Text oben rechts (z. B. „Glas 2/3“)
        s.ansage(text,{farbe,ms,klein})  großer Text in der Mitte
        s.schwebe(text,x,y,farbe)  kleiner Text, der nach oben wegschwebt
        s.wackeln() / s.blitz(farbe)   Effekte
        s.ton(name) / s.vibrieren(ms)  sicher, auch wenn opt.ton fehlt
        s.ende(wert,{titel,text,unter,gut})  Ergebnis groß zeigen, danach fertig
        s.notwert = ()=>…      was die Notbremse abgibt (Standard: schlechtester)
        s.beimStopp(fn)        eigenes Aufräumen
      Dann räumt stopp() alles ab und fertig kommt garantiert nur einmal.
   5. Neue Tonnamen in TOENE unten eintragen UND in test.html (Funktion synth)
      einen Klang dafür bauen. Später auch in partyclash/index.html.
   6. bot(seed, staerke): ohne DOM, deterministisch (H.zufall(seed,'<id>:bot:'+…)),
      staerke 1 = sehr gut, 0 = schwach. Werte im bereich.
   7. Datei in test.html (Liste der <script>-Tags) und später in
      partyclash/index.html eintragen. Dann:
        node partyclash/minispiele/minispiele.test.js
      und test.html?spiel=<id> auf dem Handy (360–430 px breit) ausprobieren.
   ========================================================================== */
(function(root){
'use strict';

const ARTEN=['alle','team','einer','duell'];

/* Alle erlaubten Tonnamen. Ein Minispiel ruft s.ton('<name>') auf, die
   Seite (index.html / test.html) entscheidet, wie es klingt. */
const TOENE={
  countdown:'3-2-1-Piep vor dem Start',
  los:'Startsignal (LOS!)',
  tipp:'kurzer Klick bei einer Eingabe',
  tick:'Ticken (Uhr, Bombe, letzte Sekunden)',
  gut:'richtig / Treffer',
  super:'perfekt (genau getroffen, Serie)',
  schlecht:'falsch / Fehler / Fehlstart',
  knall:'Explosion',
  platsch:'Überlaufen / Danebenfallen',
  gluck:'Gluckern beim Zapfen (kommt mehrmals pro Sekunde)',
  wusch:'schnelle Bewegung (Becher mischen, Deckel fällt)',
  zisch:'Zündschnur / Funken',
  ende:'Spielende, Ergebnis erscheint'
};

const spiele=[];
const nachId=Object.create(null);

/* ---------- Register ---------- */
function pruefeDef(d){
  if(!d||typeof d!=='object')return 'kein Objekt';
  if(typeof d.id!=='string'||!/^[a-z0-9-]+$/.test(d.id))return 'id fehlt oder enthält andere Zeichen als a–z, 0–9, -';
  for(const k of ['name','emoji','regel','anleitung'])if(typeof d[k]!=='string'||!d[k].trim())return k+' fehlt';
  if(!Array.isArray(d.arten)||!d.arten.length)return 'arten fehlt';
  for(const a of d.arten)if(ARTEN.indexOf(a)<0)return 'unbekannte Art '+a;
  if(typeof d.dauer!=='number'||!(d.dauer>=15&&d.dauer<=60))return 'dauer muss 15–60 Sekunden sein';
  if(d.besser!=='hoch'&&d.besser!=='niedrig')return "besser muss 'hoch' oder 'niedrig' sein";
  if(typeof d.starten!=='function')return 'starten fehlt';
  if(typeof d.bot!=='function')return 'bot fehlt';
  if(d.format!==undefined&&typeof d.format!=='function')return 'format muss eine Funktion sein';
  if(d.aufgabe!==undefined&&typeof d.aufgabe!=='function')return 'aufgabe muss eine Funktion sein';
  if(d.schlechtester!==undefined&&!isFinite(d.schlechtester))return 'schlechtester muss eine Zahl sein';
  if(d.bereich!==undefined&&!(Array.isArray(d.bereich)&&d.bereich.length===2&&d.bereich[0]<d.bereich[1]))return 'bereich muss [min,max] sein';
  return '';
}
function registrieren(def){
  const f=pruefeDef(def);
  if(f)throw new Error('PCMinispiele.registrieren('+(def&&def.id)+'): '+f);
  if(nachId[def.id])throw new Error('PCMinispiele.registrieren: id "'+def.id+'" gibt es schon');
  if(def.format===undefined)def.format=w=>String(w);
  if(def.schlechtester===undefined)def.schlechtester=def.besser==='hoch'?0:999999;
  spiele.push(def);nachId[def.id]=def;
  return def;
}
const liste=()=>spiele.slice();
const hole=id=>nachId[id]||null;

/* ---------- Helfer ohne DOM (auch in Node) ---------- */
/* FNV-1a – macht aus einem Text eine 32-bit-Zahl (für Salz/Seed). */
function hash(t){t=String(t);let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
/* mulberry32 – kleiner, schneller Zufallsgenerator. Gibt eine Funktion → 0…1. */
function mulberry32(a){a=a>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
/* zufall(seed, salz): eigener Zufallsstrom je Zweck. Gleicher seed + salz =
   gleiche Folge. seed darf Zahl oder Text sein. */
function zufall(seed,salz){
  const s=typeof seed==='number'&&isFinite(seed)?(Math.floor(Math.abs(seed))>>>0)^Math.floor(Math.abs(seed)/4294967296):hash(seed);
  return mulberry32((s^hash(salz||''))>>>0);
}
const ganz=(r,a,b)=>a+Math.floor(r()*(b-a+1));                 // ganze Zahl a…b
const wahl=(r,arr)=>arr[Math.floor(r()*arr.length)];
function mischen(r,arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a}
/* Normalverteilt (Mittel 0, Streuung 1) – für Bots. */
function normal(r){const u=Math.max(1e-9,r()),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
const klemm=(x,a,b)=>x<a?a:x>b?b:x;
const lerp=(a,b,t)=>a+(b-a)*t;
const glatt=t=>{t=klemm(t,0,1);return t*t*(3-2*t)};
const ausBack=t=>{const c=1.70158;t-=1;return 1+(c+1)*t*t*t+c*t*t};
/* Zahl deutsch formatieren: zahl(3.14159,2) → "3,14" */
const zahl=(x,nk)=>{const t=(+x).toFixed(nk||0);const [g,k]=t.split('.');return g.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(k?','+k:'')};
const jetzt=()=>(typeof performance!=='undefined'&&performance.now)?performance.now():Date.now();
/* Staerke für Bots säubern: 0…1, Standard 0.5. */
const staerke=s=>isFinite(s)?klemm(+s,0,1):0.5;

/* ---------- Helfer mit DOM (nur im Browser aufrufen) ---------- */
function stil(id,css){
  if(typeof document==='undefined'||document.getElementById(id))return;
  const st=document.createElement('style');st.id=id;st.textContent=css;(document.head||document.documentElement).appendChild(st);
}
function el(tag,klasse,eltern,text){
  const e=document.createElement(tag);if(klasse)e.className=klasse;if(text!==undefined)e.textContent=text;if(eltern)eltern.appendChild(e);return e;
}
/* Abgerundetes Rechteck als Pfad (Canvas). */
function rundRechteck(ctx,x,y,b,h,r){r=Math.min(r,b/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+b,y,x+b,y+h,r);ctx.arcTo(x+b,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+b,y,r);ctx.closePath()}
const SCHRIFT='"Lilita One","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';

/* Gemeinsames Aussehen aller Minispiele. Alles mit Präfix .pcm, damit nichts
   mit index.html kollidiert. Ein Spiel färbt über die Klasse .pcm-<id> um
   (Variable --pcm-hg = Hintergrund). */
const BASIS_CSS=`
.pcm{--pcm-hg:radial-gradient(120% 55% at 50% -8%,#FF4FA0 0%,rgba(255,79,160,0) 58%),radial-gradient(90% 50% at 100% 100%,rgba(0,214,201,.35),rgba(0,214,201,0) 70%),linear-gradient(180deg,#43207F 0%,#1D1356 55%,#0E1A2B 100%);
 position:relative;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;background:var(--pcm-hg);color:var(--ink,#F5F0E6);
 font-family:var(--font-body,"Nunito",system-ui,sans-serif);font-weight:800;touch-action:none;-webkit-user-select:none;user-select:none;
 -webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none;isolation:isolate}
.pcm *{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;box-sizing:border-box}
.pcm-kopf{flex:none;padding:8px 12px 7px;display:flex;flex-direction:column;gap:6px;background:rgba(8,6,28,.35);border-bottom:2px solid rgba(255,255,255,.08)}
.pcm-zeile{display:flex;align-items:center;gap:8px;min-width:0}
.pcm-titel{flex:1;min-width:0;font-family:var(--font-display,${SCHRIFT});font-size:19px;letter-spacing:.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 0 rgba(0,0,0,.35)}
.pcm-info{flex:none;font-size:13px;font-weight:900;padding:4px 10px;border-radius:99px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);font-variant-numeric:tabular-nums;white-space:nowrap}
.pcm-info:empty{display:none}
.pcm-sek{flex:none;min-width:2.4em;text-align:right;font-family:var(--font-display,${SCHRIFT});font-size:21px;color:var(--gold,#FFC53D);font-variant-numeric:tabular-nums;text-shadow:0 2px 0 rgba(0,0,0,.4)}
.pcm-leiste{height:10px;border-radius:6px;background:rgba(0,0,0,.4);overflow:hidden;box-shadow:inset 0 2px 4px rgba(0,0,0,.5)}
.pcm-leiste i{display:block;height:100%;width:100%;transform-origin:0 50%;border-radius:6px;background:linear-gradient(90deg,#3DDC97,#FFC53D 55%,#FF6B57)}
.pcm.knapp .pcm-leiste i{background:#FF4D6D;animation:pcmBlink .5s steps(1) infinite}
.pcm.knapp .pcm-sek{color:#FF4D6D;animation:pcmPuls .5s infinite}
.pcm-feld{flex:1;min-height:0;position:relative;overflow:hidden}
.pcm-feld canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pcm-ansage{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;z-index:8;text-align:center;padding:0 12px}
.pcm-ansage b{font-family:var(--font-display,${SCHRIFT});font-weight:400;font-size:clamp(60px,24vw,116px);line-height:1;color:var(--pcm-a,#FFC53D);
 text-shadow:0 6px 0 rgba(0,0,0,.45),0 0 34px currentColor;animation:pcmPop .55s cubic-bezier(.2,1.6,.4,1) both;-webkit-text-stroke:2px rgba(0,0,0,.25)}
.pcm-ansage.klein b{font-size:clamp(34px,12vw,58px)}
.pcm-ansage.weg b{animation:pcmWeg .25s ease-in both}
.pcm-schwebe{position:absolute;z-index:7;pointer-events:none;transform:translate(-50%,-50%);font-family:var(--font-display,${SCHRIFT});font-size:28px;text-shadow:0 3px 0 rgba(0,0,0,.45);animation:pcmSchweb .9s ease-out forwards;white-space:nowrap}
.pcm-hinweis{position:absolute;left:10px;right:10px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:4;text-align:center;font-size:16px;font-weight:900;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.5);pointer-events:none;animation:pcmPuls 1.2s ease-in-out infinite}
.pcm-ergebnis{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;padding:20px;
 background:radial-gradient(80% 50% at 50% 45%,rgba(255,197,61,.22),rgba(255,197,61,0) 70%),rgba(10,6,30,.72);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:pcmFade .25s}
.pcm-ergebnis .e1{font-family:var(--font-display,${SCHRIFT});font-size:clamp(28px,9vw,40px);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.4);animation:pcmPop .5s cubic-bezier(.2,1.6,.4,1) both}
.pcm-ergebnis .e2{font-family:var(--font-display,${SCHRIFT});font-size:clamp(46px,16vw,76px);line-height:1.05;color:#FFC53D;text-shadow:0 5px 0 #6E4600,0 0 30px rgba(255,197,61,.5);animation:pcmPop .6s .12s cubic-bezier(.2,1.6,.4,1) both;font-variant-numeric:tabular-nums}
.pcm-ergebnis.schlecht .e2{color:#FF6B57;text-shadow:0 5px 0 #7A1E12,0 0 30px rgba(255,107,87,.5)}
.pcm-ergebnis .e3{font-size:15px;font-weight:900;color:rgba(255,255,255,.8);animation:pcmFade .4s .3s both}
.pcm-blitz{position:absolute;inset:0;z-index:15;pointer-events:none;animation:pcmBlitz .45s ease-out forwards}
.pcm-wackel{animation:pcmWackel .42s}
.pcm-knopf{display:flex;align-items:center;justify-content:center;border-radius:20px;font-family:var(--font-display,${SCHRIFT});font-size:24px;letter-spacing:.5px;color:#fff;
 box-shadow:0 6px 0 rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.35);transition:transform .06s,box-shadow .06s}
.pcm-knopf.druck{transform:translateY(5px);box-shadow:0 1px 0 rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.35)}
@keyframes pcmPop{0%{transform:scale(.3) rotate(-8deg);opacity:0}60%{opacity:1}100%{transform:none;opacity:1}}
@keyframes pcmWeg{to{transform:scale(1.4);opacity:0}}
@keyframes pcmFade{from{opacity:0}}
@keyframes pcmPuls{50%{opacity:.55;transform:scale(.97)}}
@keyframes pcmBlink{50%{opacity:.35}}
@keyframes pcmSchweb{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}20%{opacity:1;transform:translate(-50%,-60%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-210%) scale(1)}}
@keyframes pcmBlitz{from{opacity:.85}to{opacity:0}}
@keyframes pcmWackel{0%,100%{transform:none}20%{transform:translate(-9px,3px) rotate(-1deg)}40%{transform:translate(8px,-4px) rotate(1deg)}60%{transform:translate(-6px,2px)}80%{transform:translate(4px,-1px)}}
`;

/* ---------- Sitzung: alles, was ein laufendes Minispiel braucht ----------
   s = H.sitzung(el, opt, def). Baut Kopf (Titel, Info, Zeitleiste) und die
   Spielfläche s.feld in el, merkt sich alle Timer/Listener/Frames und räumt
   sie bei s.stopp() ab. fertig kommt genau einmal (s.fertig ist geschützt). */
function sitzung(ziel,opt,def){
  opt=opt||{};
  stil('pcm-basis-stil',BASIS_CSS);
  const raf=typeof requestAnimationFrame==='function'?requestAnimationFrame:(f=>setTimeout(()=>f(jetzt()),16));
  const caf=typeof cancelAnimationFrame==='function'?cancelAnimationFrame:clearTimeout;
  const timer=new Set(),frames=new Set(),aufraeumen=[];
  let fertigGerufen=false;
  const s={aktiv:true,gesperrt:false,beendet:false,def,opt,seed:opt.seed};

  /* Gerüst */
  s.wurzel=el('div','pcm pcm-'+def.id);
  const kopf=el('div','pcm-kopf',s.wurzel);
  const z1=el('div','pcm-zeile',kopf);
  el('div','pcm-titel',z1,def.emoji+' '+def.name);
  const info=el('div','pcm-info',z1);
  const sek=el('div','pcm-sek',z1,String(def.dauer));
  const leiste=el('div','pcm-leiste',kopf);const balken=el('i','',leiste);
  s.kopf=kopf;
  s.feld=el('div','pcm-feld',s.wurzel);
  ziel.appendChild(s.wurzel);

  /* Sicher aufrufen */
  s.ton=n=>{if(!s.aktiv||!opt.ton)return;try{opt.ton(n)}catch(e){}};
  s.vibrieren=ms=>{if(!s.aktiv||!opt.vibrieren)return;try{opt.vibrieren(ms)}catch(e){}};
  s.info=t=>{info.textContent=t==null?'':String(t)};
  s.beimStopp=fn=>{aufraeumen.push(fn)};

  /* Zeit */
  s.nach=(ms,fn)=>{const id=setTimeout(()=>{timer.delete(id);if(s.aktiv)fn()},Math.max(0,ms));timer.add(id);return id};
  s.abbrechen=id=>{clearTimeout(id);timer.delete(id)};
  s.jetzt=jetzt;
  /* Schleife: fn(dt in s – höchstens 0,05, jetzt in ms). Gibt eine Stopp-Funktion. */
  s.schleife=fn=>{
    let letzt=jetzt(),lauf=true,id=0;
    const takt=()=>{frames.delete(id);if(!lauf||!s.aktiv)return;const n=jetzt();const dt=Math.min(.05,Math.max(0,(n-letzt)/1000));letzt=n;
      try{fn(dt,n)}catch(e){if(typeof console!=='undefined')console.error(e)}
      if(lauf&&s.aktiv){id=raf(takt);frames.add(id)}};
    id=raf(takt);frames.add(id);
    return ()=>{lauf=false;caf(id);frames.delete(id)};
  };
  /* Zeitleiste oben: sek Sekunden, dann beiAblauf(). {ticken:true} → 'tick'
     in den letzten 3 Sekunden. Gibt {rest() in s, stopp()}. */
  s.zeit=(rest,gesamt)=>{
    const a=klemm(rest/gesamt,0,1);balken.style.transform='scaleX('+a.toFixed(4)+')';
    const t=String(Math.max(0,Math.ceil(rest)));if(sek.textContent!==t)sek.textContent=t;
    s.wurzel.classList.toggle('knapp',rest<=5&&rest>0);
  };
  s.uhr=(dauer,beiAblauf,o)=>{
    o=o||{};const start=jetzt(),ende=start+dauer*1000;let fertig=false,letzterTick=99;
    const rest=()=>Math.max(0,(ende-jetzt())/1000);
    const ablauf=()=>{if(fertig)return;fertig=true;stoppS();s.abbrechen(tid);s.zeit(0,dauer);s.wurzel.classList.remove('knapp');if(beiAblauf)beiAblauf()};
    const stoppS=s.schleife(()=>{const r=rest();s.zeit(r,dauer);
      if(o.ticken&&r<=3&&r>0){const k=Math.ceil(r);if(k<letzterTick){letzterTick=k;s.ton('tick')}}
      if(r<=0)ablauf()});
    const tid=s.nach(dauer*1000+30,ablauf);   // falls rAF im Hintergrund pausiert
    s.zeit(dauer,dauer);
    return {rest,stopp(){if(fertig)return;fertig=true;stoppS();s.abbrechen(tid);s.wurzel.classList.remove('knapp')}};
  };
  /* 3-2-1-LOS!, danach fn. Mit opt.ohneCountdown sofort. */
  s.countdown=fn=>{
    if(opt.ohneCountdown){s.nach(0,fn);return}
    ['3','2','1'].forEach((t,i)=>s.nach(i*650,()=>{s.ansage(t,{ms:600});s.ton('countdown')}));
    s.nach(1950,()=>{s.ansage('LOS!',{ms:650,farbe:'#3DDC97'});s.ton('los');s.vibrieren(40);fn()});
  };

  /* Effekte */
  s.ansage=(text,o)=>{
    o=o||{};const a=el('div','pcm-ansage'+(o.klein?' klein':''),s.feld);const b=el('b','',a,text);
    if(o.farbe)b.style.color=o.farbe;
    const ms=o.ms||800;
    s.nach(ms-250,()=>a.classList.add('weg'));s.nach(ms,()=>a.remove());
    return a;
  };
  s.schwebe=(text,x,y,farbe)=>{const d=el('div','pcm-schwebe',s.feld,text);d.style.left=x+'px';d.style.top=y+'px';if(farbe)d.style.color=farbe;s.nach(950,()=>d.remove())};
  s.wackeln=()=>{s.feld.classList.remove('pcm-wackel');void s.feld.offsetWidth;s.feld.classList.add('pcm-wackel');s.nach(450,()=>s.feld.classList.remove('pcm-wackel'))};
  s.blitz=farbe=>{const d=el('div','pcm-blitz',s.feld);d.style.background=farbe||'#fff';s.nach(500,()=>d.remove())};
  s.hinweis=text=>{let h=s.feld.querySelector('.pcm-hinweis');if(!text){if(h)h.remove();return}if(!h)h=el('div','pcm-hinweis',s.feld);h.textContent=text};

  /* Canvas, das die Spielfläche (oder eltern) füllt – scharf dank devicePixelRatio.
     L.b / L.h = Größe in CSS-Pixeln; L.ctx ist schon skaliert. */
  s.leinwand=eltern=>{
    eltern=eltern||s.feld;
    const c=el('canvas','',null);eltern.insertBefore(c,eltern.firstChild);
    const L={c,ctx:c.getContext('2d'),b:1,h:1,dpr:1};
    const groesse=()=>{const r=eltern.getBoundingClientRect();const dpr=Math.min(3,(typeof devicePixelRatio==='number'&&devicePixelRatio)||1);
      const b=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));
      if(b===L.b&&h===L.h&&dpr===L.dpr)return;L.b=b;L.h=h;L.dpr=dpr;c.width=Math.round(b*dpr);c.height=Math.round(h*dpr);L.ctx.setTransform(dpr,0,0,dpr,0,0);if(L.beiGroesse)L.beiGroesse()};
    L.groesse=groesse;groesse();
    if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(groesse);ro.observe(eltern);s.beimStopp(()=>ro.disconnect())}
    else if(typeof window!=='undefined'){window.addEventListener('resize',groesse);s.beimStopp(()=>window.removeEventListener('resize',groesse))}
    return L;
  };

  /* Finger/Maus ohne Scrollen, Zoom, Textmarkieren, Kontextmenü.
     h.runter(p, anzahl, e) / h.hoch(p, anzahl, e) / h.bewegen(p, e);
     p = {x, y, b, h} relativ zum Element, anzahl = Finger, die noch drücken.
     {leertaste:true}: Leertaste/Enter wirkt wie ein Finger in der Mitte (Laptop). */
  s.zeiger=(elem,h,o)=>{
    o=o||{};const drin=new Set();
    const pos=e=>{const r=elem.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,b:r.width,h:r.height}};
    const mitte=()=>{const r=elem.getBoundingClientRect();return {x:r.width/2,y:r.height/2,b:r.width,h:r.height}};
    const runter=e=>{if(e.cancelable)e.preventDefault();if(!s.aktiv||s.gesperrt)return;if(e.button>0)return;
      try{elem.setPointerCapture(e.pointerId)}catch(x){}drin.add(e.pointerId);if(h.runter)h.runter(pos(e),drin.size,e)};
    const hoch=e=>{if(!drin.has(e.pointerId))return;drin.delete(e.pointerId);if(s.aktiv&&h.hoch)h.hoch(pos(e),drin.size,e)};
    const bewegen=e=>{if(drin.has(e.pointerId)&&s.aktiv&&h.bewegen)h.bewegen(pos(e),e)};
    const weg=e=>{if(e.cancelable)e.preventDefault()};
    const an=(z,t,f,p)=>{z.addEventListener(t,f,p);s.beimStopp(()=>z.removeEventListener(t,f,p))};
    an(elem,'pointerdown',runter);an(elem,'pointerup',hoch);an(elem,'pointercancel',hoch);an(elem,'lostpointercapture',hoch);
    an(elem,'pointermove',bewegen);an(elem,'contextmenu',weg);
    an(elem,'touchstart',weg,{passive:false});an(elem,'touchmove',weg,{passive:false});an(elem,'dblclick',weg);
    if(o.leertaste&&typeof window!=='undefined'){
      let unten=false;const ist=e=>e.code==='Space'||e.key===' '||e.key==='Enter';
      an(window,'keydown',e=>{if(!ist(e))return;e.preventDefault();if(e.repeat||unten||!s.aktiv||s.gesperrt)return;unten=true;drin.add('taste');if(h.runter)h.runter(mitte(),drin.size,e)});
      an(window,'keyup',e=>{if(!ist(e)||!unten)return;unten=false;drin.delete('taste');if(s.aktiv&&h.hoch)h.hoch(mitte(),drin.size,e)});
    }
    return {anzahl:()=>drin.size};
  };

  /* Ende: Ergebnis groß zeigen, nach 1,7 s fertig(wert). Nur einmal. */
  s.ende=(wert,o)=>{
    if(s.beendet)return;s.beendet=true;s.gesperrt=true;o=o||{};
    const gut=o.gut!==false;
    const e=el('div','pcm-ergebnis'+(gut?'':' schlecht'),s.wurzel);
    el('div','e1',e,o.titel||(gut?'Geschafft!':'Vorbei!'));
    el('div','e2',e,o.text!==undefined?o.text:def.format(wert));
    if(o.unter)el('div','e3',e,o.unter);
    s.ton(gut?'ende':'schlecht');
    s.nach(o.ms||1700,()=>s.fertig(wert));
  };
  /* fertig – geschützt: genau einmal, nie nach stopp(), nie NaN. */
  s.fertig=wert=>{
    if(fertigGerufen||!s.aktiv)return;fertigGerufen=true;
    if(typeof wert!=='number'||!isFinite(wert))wert=def.schlechtester;
    if(opt.fertig)try{opt.fertig(wert)}catch(e){if(typeof console!=='undefined')console.error(e)}
  };
  s.notwert=()=>def.schlechtester;
  /* Notbremse: spätestens dauer + 12 s nach dem Start kommt ein Wert. */
  s.nach((def.dauer+12)*1000,()=>{if(!fertigGerufen){s.gesperrt=true;s.fertig(s.notwert())}});

  s.stopp=()=>{
    if(!s.aktiv)return;s.aktiv=false;
    timer.forEach(id=>clearTimeout(id));timer.clear();
    frames.forEach(id=>caf(id));frames.clear();
    while(aufraeumen.length){const f=aufraeumen.pop();try{f()}catch(e){}}
    if(s.wurzel.parentNode)s.wurzel.parentNode.removeChild(s.wurzel);
  };
  return s;
}

const helfer={hash,mulberry32,zufall,ganz,wahl,mischen,normal,klemm,lerp,glatt,ausBack,zahl,jetzt,staerke,
  stil,el,rundRechteck,sitzung,SCHRIFT};

const API={registrieren,liste,hole,ARTEN,TOENE,helfer,_pruefeDef:pruefeDef};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PCMinispiele=API;
})(this);
