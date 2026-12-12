/* ==========================================================================
   PARTYCLASH · MINISPIEL „SCHATTENRÄTSEL“ 👤 (minispiele/schattenraetsel.js)
   --------------------------------------------------------------------------
   Was:       Oben leuchtet ein buntes Bild (großes Emoji im Scheinwerfer),
              unten hängen vier schwarze Schatten an der Wand. Welcher Schatten
              gehört zum Bild? Die falschen Schatten sind ähnlich geformte
              Dinge aus derselben Gruppe (Obst, Tiere, Getränke …). Alle
              Schatten – auch der richtige – sind leicht gedreht und manchmal
              gespiegelt, damit man wirklich auf die Form schauen muss.
              Reihenfolge, falsche Schatten, Drehung und Platz des richtigen
              kommen aus dem Seed – alle raten dieselben Bilder.
   Schatten:  dasselbe Emoji mit CSS-Filter brightness(0). Weil das Handy das
              Bild UND die Schatten mit derselben Emoji-Schrift malt, passen
              sie auf iOS, Android und Windows immer zusammen. Im Katalog
              stehen nur Emoji bis Unicode 11 (2018) ohne Zusatzzeichen (kein
              „️“-Selektor, keine ZWJ-Folgen) und nur solche mit klar
              erkennbarem Umriss (keine Bälle, keine Gesichter, keine fast
              gleichen Paare wie 🚗/🚙 oder 👓/🕶).
   Steuerung: einen der vier Schatten antippen (2 × 2, Daumenzone unten).
              Laptop: Tasten 1–4.
   Wertung:   richtig +1, ab SERIE_AB richtigen in Folge zählt jeder Treffer
              doppelt (+2). Falsch −1 (nie unter 0), Serie weg und SPERRE ms
              gesperrt (der richtige Schatten leuchtet grün). Danach kommt das
              nächste Bild. Wert = Punkte – HOCH ist besser.
   Dauer:     30 s.
   Töne:      countdown, los, gut (richtig), super (Serie erreicht / jede
              5er-Serie), schlecht (falsch), tick (letzte 3 s), ende.
   Bot:       geht die echte Bilderfolge durch: stark ≈ 1,4 s pro Bild mit
              97 % Treffern, schwach ≈ 3,2 s mit 78 %.

   SO ÄNDERST DU …
     … die Bilder:          GRUPPEN (jede Gruppe ≥ 5 Emoji mit ähnlicher
                            Grundform; neue Emoji vorher auf iPhone UND
                            Android als Schatten anschauen!)
     … wie schief:          DREH (größte Drehung in Grad), SPIEGEL_CHANCE
     … Strafe/Bonus:        SPERRE (ms), SERIE_AB
     … die Spielzeit:       DAUER
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='schattenraetsel';
const DAUER=30;
const RUNDEN=60;              // mehr schafft in 30 s niemand
const SPERRE=650;             // ms nach falscher Antwort
const WEITER=200;             // ms Pause nach richtiger Antwort (grünes Aufblitzen)
const SERIE_AB=4;             // ab dem 4. Treffer in Folge zählt jeder doppelt
const DREH=28;                // ° größte Drehung eines Schattens
const SPIEGEL_CHANCE=0.4;
/* Gruppen ähnlicher Formen. Falsche Schatten kommen immer aus derselben
   Gruppe wie das Bild. Nur Emoji ≤ Unicode 11, ohne Variations-Selektor. */
const GRUPPEN={
  obst:     ['🍎','🍐','🍌','🍇','🍓','🍒','🍍','🥕','🍆','🥑','🍋','🍑','🌽','🥦'],
  tiere:    ['🐘','🦒','🐪','🐎','🐄','🐖','🐕','🐈','🐇','🐁','🦔','🐊','🐢','🦕','🦖','🐓','🦆','🦢','🦘','🦏'],
  meer:     ['🐙','🦀','🐠','🐬','🐳','🦈','🐚','🦑','🦞','🐡','🦐'],
  krabbler: ['🦋','🐝','🐞','🐜','🦂','🐌','🦗','🐛'],
  getraenke:['🍺','🍷','🍸','🍹','🥂','🍾','🥤','☕','🍶','🥛','🥃','🍼','🍵'],
  essen:    ['🍕','🍔','🌭','🥨','🥐','🍩','🍦','🧁','🍗','🍤','🌮','🍰','🥖','🍟','🍭'],
  fahrzeuge:['🚗','🚌','🚚','🚜','🚲','🛵','🚁','🚀','🚂','⛵','🛴','🚤','🛸'],
  musik:    ['🎸','🎺','🎻','🎷','🥁','🎤','🎧','🔔','📯','🎹'],
  kleidung: ['👕','👖','👗','👟','👠','👢','🎩','🧢','🧦','🧤','👙','👒','🧣','👜'],
  dinge:    ['🔨','🔧','🔑','🔦','🧲','📎','🔪','🥄','🔍','💡','🔋','📌','🧹','⌛'],
  natur:    ['🌵','🌲','🌴','🍄','🌷','🍁','🍀','🌻','🌙','⭐','💧','🔥','⚡'],
  sport:    ['🏆','🎳','🎯','⛳','🏓','🏸','🛹','🎣','🥊','🎿'],
  orte:     ['🏠','🏰','🗼','⛺','🎡','🗽','🏯','🏭','🎢','⛲']
};
const ALLE=[];for(const g in GRUPPEN)for(const e of GRUPPEN[g])ALLE.push([e,g]);

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const folge=H.mischen(r,ALLE);
  const runden=[];
  for(let i=0;i<RUNDEN;i++){
    const [bild,gruppe]=folge[i%folge.length];
    const falsche=H.mischen(r,GRUPPEN[gruppe].filter(e=>e!==bild)).slice(0,3);
    const richtig=H.ganz(r,0,3);
    const wahl=falsche.slice();wahl.splice(richtig,0,bild);
    const dreh=[],spiegel=[];
    for(let k=0;k<4;k++){dreh.push(H.ganz(r,-DREH,DREH));spiegel.push(r()<SPIEGEL_CHANCE?1:0)}
    runden.push({bild,wahl,richtig,dreh,spiegel});
  }
  return {runden};
}
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};

const DEF={
  id:ID,name:'Schattenrätsel',emoji:'👤',
  arten:['alle','team','einer'],
  dauer:DAUER,besser:'hoch',
  regel:'Welcher Schatten gehört zum Bild? Schnell antippen!',
  anleitung:'Oben siehst du ein buntes Bild, unten vier Schatten – gedreht und manchmal gespiegelt. Tipp den passenden an: richtig +1, ab 4 in Folge +2, falsch −1.',
  schlechtester:0,
  bereich:[0,RUNDEN*2],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const EMO='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
    H.stil('pcm-stil-'+ID,`
.pcm-schattenraetsel{--pcm-hg:radial-gradient(70% 40% at 50% 22%,rgba(255,226,140,.32),rgba(255,226,140,0) 70%),radial-gradient(70% 40% at 0% 100%,rgba(138,79,216,.35),rgba(138,79,216,0) 70%),linear-gradient(180deg,#2A1F4A 0%,#1A1433 60%,#0E1A2B 100%)}
.sr-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:8px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.sr-oben{flex:none;display:flex;justify-content:center;align-items:baseline;gap:10px}
.sr-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:40px;line-height:1;color:#FFC53D;text-shadow:0 4px 0 #6E4600;font-variant-numeric:tabular-nums}
.sr-serie{font-size:14px;font-weight:900;color:rgba(255,255,255,.78)}
.sr-serie.heiss{color:#FF9A3D}
.sr-mitte{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;position:relative}
.sr-lampe{position:absolute;top:-8px;left:50%;width:46px;height:20px;margin-left:-23px;border-radius:0 0 24px 24px;background:linear-gradient(180deg,#5A5A6E,#2C2C3C);box-shadow:0 6px 18px rgba(255,226,140,.6)}
.sr-bild{position:relative;width:min(48vw,40vh,200px);aspect-ratio:1;border-radius:50%;display:grid;place-items:center;
 background:radial-gradient(circle at 50% 42%,rgba(255,246,214,.95),rgba(255,214,120,.55) 45%,rgba(255,214,120,0) 72%);}
.sr-bild span{font-family:${EMO};font-size:min(30vw,24vh,120px);line-height:1;filter:drop-shadow(0 6px 6px rgba(0,0,0,.35))}
.sr-bild.neu span{animation:pcmPop .25s cubic-bezier(.2,1.6,.4,1)}
.sr-frage{font-size:15px;font-weight:900;color:rgba(255,255,255,.85);text-shadow:0 2px 0 rgba(0,0,0,.4)}
.sr-wahl{flex:none;height:min(46%,310px);min-height:200px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:10px}
.sr-karte{position:relative;min-height:64px;border-radius:20px;display:grid;place-items:center;overflow:hidden;
 background:radial-gradient(circle at 50% 30%,#FFF6DE,#EBD3A0 62%,#C99E5E);border:4px solid #6B4426;
 box-shadow:0 6px 0 rgba(0,0,0,.35),inset 0 0 22px rgba(120,70,20,.35);transition:transform .06s,box-shadow .06s}
.sr-karte span{font-family:${EMO};font-size:min(17vw,11vh,76px);line-height:1;filter:brightness(0);opacity:.9;display:inline-block}
.sr-karte i{position:absolute;left:8px;top:5px;font-style:normal;font-size:12px;font-weight:900;color:rgba(80,45,15,.55)}
.sr-karte.druck{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.35),inset 0 0 22px rgba(120,70,20,.35)}
.sr-karte.ok{border-color:#3DDC97;box-shadow:0 0 0 3px #3DDC97,0 0 22px rgba(61,220,151,.75)}
.sr-karte.nein{border-color:#FF4D6D;box-shadow:0 0 0 3px #FF4D6D,0 0 18px rgba(255,77,109,.7);animation:pcmWackel .35s}
.sr-karte.leer span{visibility:hidden}`);

    const wrap=H.el('div','sr-wrap',s.feld);
    const oben=H.el('div','sr-oben',wrap);
    const punkteEl=H.el('div','sr-punkte',oben,'0');
    const serieEl=H.el('div','sr-serie',oben,'Punkte');
    const mitte=H.el('div','sr-mitte',wrap);
    H.el('div','sr-lampe',mitte);
    const bild=H.el('div','sr-bild',mitte);
    const bildEmo=H.el('span','',bild,'❔');
    H.el('div','sr-frage',mitte,'Welcher Schatten passt?');
    const box=H.el('div','sr-wahl',wrap);
    const karten=[0,1,2,3].map(i=>{
      const k=H.el('div','sr-karte leer',box);
      H.el('i','',k,String(i+1));
      const sp=H.el('span','',k,'❔');
      s.zeiger(k,{runter(){k.classList.add('druck');antwort(i)},hoch(){k.classList.remove('druck')}});
      return {k,sp};
    });

    let phase='start',idx=0,punkte=0,serie=0,gesperrt=false,treffer=0;
    s.notwert=()=>punkte;

    function zeigeRunde(){
      const R=A.runden[idx%RUNDEN];
      bildEmo.textContent=R.bild;
      bild.classList.remove('neu');void bild.offsetWidth;bild.classList.add('neu');
      karten.forEach((c,i)=>{
        c.sp.textContent=R.wahl[i];
        c.sp.style.transform='rotate('+R.dreh[i]+'deg) scaleX('+(R.spiegel[i]?-1:1)+')';
        c.k.className='sr-karte';
      });
    }
    function zeigePunkte(){
      punkteEl.textContent=String(punkte);
      serieEl.textContent=serie>=SERIE_AB?'🔥 Serie '+serie+' · ×2':serie>=2?'Serie '+serie:(punkte===1?'Punkt':'Punkte');
      serieEl.className='sr-serie'+(serie>=SERIE_AB?' heiss':'');
    }
    function antwort(i){
      if(phase!=='spiel'||gesperrt)return;
      const R=A.runden[idx%RUNDEN],c=karten[i];
      const r=c.k.getBoundingClientRect(),f=s.feld.getBoundingClientRect();
      const x=r.left-f.left+r.width/2,y=r.top-f.top+10;
      gesperrt=true;
      if(i===R.richtig){
        serie++;treffer++;
        const plus=serie>=SERIE_AB?2:1;punkte+=plus;
        c.k.classList.add('ok');
        if(serie===SERIE_AB||(serie>SERIE_AB&&serie%5===0)){s.ton('super');s.vibrieren(30)}else s.ton('gut');
        s.schwebe('+'+plus,x,y,plus>1?'#FFC53D':'#3DDC97');
        zeigePunkte();
        s.nach(WEITER,weiter);
      }else{
        const vorher=punkte;punkte=Math.max(0,punkte-1);serie=0;
        c.k.classList.add('nein');karten[R.richtig].k.classList.add('ok');
        s.ton('schlecht');s.vibrieren(70);s.schwebe(vorher>0?'−1':'✗',x,y,'#FF6B57');
        zeigePunkte();
        s.nach(SPERRE,weiter);
      }
    }
    function weiter(){if(phase!=='spiel')return;idx++;gesperrt=false;zeigeRunde()}
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();
      s.ende(punkte,{titel:punkte>=25?'Schattenmeister! 🕵️':punkte>=14?'Scharfe Augen!':punkte>0?'Alles nur Schatten …':'Im Dunkeln getappt!',
        text:fmt(punkte),unter:treffer+(treffer===1?' Schatten':' Schatten')+' erkannt',gut:punkte>0});
    }
    let uhr={stopp(){}};

    /* Laptop: Tasten 1–4 */
    if(typeof window!=='undefined'){
      const taste=e=>{const n='1234'.indexOf(e.key);if(n<0||e.repeat)return;e.preventDefault();antwort(n)};
      window.addEventListener('keydown',taste);s.beimStopp(()=>window.removeEventListener('keydown',taste));
    }

    zeigePunkte();
    s.countdown(()=>{
      phase='spiel';zeigeRunde();
      uhr=s.uhr(DEF.dauer,fertigMachen,{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: geht die echte Bilderfolge durch. Zeit pro Bild stark ≈ 1,4 s
     (inkl. Aufblitzen), schwach ≈ 3,2 s (± 25 %), Treffer stark 97 %, schwach 78 %.
     Serie und Sperre wie im Spiel. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let t=0,p=0,serie=0;
    for(let i=0;i<RUNDEN;i++){
      t+=(1.2+(1-k)*1.8)*(0.75+r()*0.5);
      if(t>DAUER)break;
      if(r()<0.97-(1-k)*0.19){serie++;p+=serie>=SERIE_AB?2:1;t+=WEITER/1000}
      else{p=Math.max(0,p-1);serie=0;t+=SPERRE/1000}
    }
    return H.klemm(p,0,RUNDEN*2);
  }
};
PCM.registrieren(DEF);
})(this);
