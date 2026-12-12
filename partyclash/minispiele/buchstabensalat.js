/* ==========================================================================
   PARTYCLASH · MINISPIEL „BUCHSTABENSALAT“ 🔤 (minispiele/buchstabensalat.js)
   --------------------------------------------------------------------------
   Was:       Ein deutsches Party-/Alltagswort ist in Holz-Buchstaben
              verwürfelt. Buchstaben der Reihe nach antippen, bis das Wort
              richtig dasteht. Dann kommt das nächste – und jedes ist etwas
              länger (4 → 5 → 5 → 6 … → 8 Buchstaben). Welche Wörter und wie
              sie verwürfelt sind, kommt aus dem Seed – alle lösen dieselben.
   Wörter:    eigener Katalog WOERTER (≥ 120 Wörter, 4–8 Buchstaben, nur A–Z,
              also keine Umlaute/ß). Nur Wörter, aus deren Buchstaben man
              kein zweites gängiges Wort bilden kann (z. B. NICHT „REGEN“ –
              „GERNE“, „SALAT“ – „ATLAS“, „STERN“ – „ERNST“). Der Test unten
              in _pruefeKatalog() prüft Länge, Zeichen, Doppelte und
              Anagramme innerhalb des Katalogs.
   Steuerung: Kachel antippen = an das Wort anhängen. Eine gesetzte Kachel
              oben antippen = sie zurücklegen. „⌫“ nimmt die letzte zurück,
              „Passen“ überspringt das Wort (0 Punkte, die Lösung wird kurz
              gezeigt). Kein Hinweis-Knopf. Laptop: Buchstaben tippen,
              Rücktaste = zurück.
   Wertung:   Ein Wort richtig = 100 + Tempobonus. Der Bonus startet bei 100
              und ist nach BONUS_S_JE_BUCHSTABE · Länge Sekunden auf 0 (4
              Buchstaben: 10 s, 8 Buchstaben: 20 s). Falsch zusammengesetzt =
              kurz rot, Kacheln fliegen zurück (keine Strafe außer Zeit).
              Wert = Punkte – HOCH ist besser.
   Dauer:     40 s.
   Töne:      countdown, los, tipp (Kachel), gut (Wort richtig), super (Wort
              mit ≥ 50 Bonus), schlecht (falsch / passen), wusch (Kacheln
              zurück), tick (letzte 3 s), ende.
   Bot:       pro Wort Denkzeit (stark ≈ 2 s, schwach ≈ 6,5 s, länger bei
              langen Wörtern) + Tippzeit je Buchstabe; manchmal hängt er fest
              und passt nach 8 s (schwach öfter, lange Wörter öfter).

   SO ÄNDERST DU …
     … die Wörter:        WOERTER (Großbuchstaben A–Z, 4–8 Zeichen; danach
                          node partyclash/minispiele/minispiele.test.js und
                          DEF._pruefeKatalog() in Node aufrufen)
     … Länge/Reihenfolge: FOLGE (Wortlängen nacheinander)
     … die Punkte:        GRUND (je Wort), BONUS_MAX, BONUS_S_JE_BUCHSTABE
     … die Zeit:          DAUER
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='buchstabensalat';
const DAUER=40;
const FOLGE=[4,5,5,6,6,7,7,8,8,8,8,8,8,8];   // Wortlängen nacheinander (mehr schafft niemand)
const GRUND=100;                // Punkte je Wort
const BONUS_MAX=100;            // Tempobonus sofort gelöst
const BONUS_S_JE_BUCHSTABE=2.5; // nach so vielen s je Buchstabe ist der Bonus 0
const PASSEN_ZEIGEN=900;        // ms Lösung zeigen nach „Passen“
const FALSCH_MS=480;            // ms rot, dann fliegen die Kacheln zurück
const RICHTIG_MS=700;           // ms grün, dann nächstes Wort

/* Katalog: eindeutige Wörter (kein zweites gängiges Wort aus denselben Buchstaben). */
const WOERTER=[
  /* 4 */ 'KORN','SEKT','TANZ','SOFA','KUSS','DART','HUND','ZELT','BALL','KINO','BUCH','SALZ','BROT','KEKS',
          'LIMO','COLA','FEST','WITZ','GLAS','KRUG','FOTO','TAXI','AUTO','HEMD','HOSE','RING','GELD','BETT',
          'HERZ','MOND','AFFE','HEXE','KAMM','KOPF','QUIZ','SENF','OFEN','HERD','BASS','DOSE',
  /* 5 */ 'PIZZA','MUSIK','KATZE','MILCH','WURST','CHIPS','PARTY','DISKO','JUBEL','KERZE','MASKE','BOXEN',
          'WODKA','THEKE','DECKE','HANDY','SONNE','WOLKE','JACKE','SCHAL','SOCKE','SCHUH','KLEID','KETTE',
          'KISTE','NUDEL','SUPPE','GURKE','APFEL','BIRNE','KOKOS','GABEL','GRILL','KOHLE','JOKER','POKER',
          'BINGO','KRONE','FEUER','KASSE','NACHT','FLIRT','BLUME','WELLE','DONUT','PIRAT','PRINZ','KOMET',
          'TIGER','ZEBRA','SAUNA','SEIFE','BAUCH','MAGEN','DURST','SALSA','RADIO',
  /* 6 */ 'KUCHEN','KAFFEE','NACHOS','LACHEN','BALLON','WHISKY','KORKEN','BECHER','HOCKER','SESSEL','KISSEN',
          'SELFIE','KAMERA','ROLLER','STRAND','SCHIRM','BRILLE','WECKER','TASCHE','KOFFER','BURGER','POMMES',
          'TOMATE','BANANE','ANANAS','MELONE','TRAUBE','BREZEL','WAFFEL','PFANNE','MESSER','TELLER','DOMINO',
          'PUZZLE','RAKETE','TICKET','MORGEN','SCHLAF','FREUND','URLAUB','SURFEN','BONBON','SCHOKO','MUFFIN',
          'ZAUBER','DRACHE','RITTER','PLANET','DELFIN','QUALLE','KRABBE','HUMMER','KAKTUS','TENNIS','KEGELN',
          'SCHACH','TRIKOT','DUSCHE','SCHAUM','FINGER','HUNGER','WALZER',
  /* 7 */ 'GITARRE','KARAOKE','TEQUILA','LIMETTE','ZITRONE','FLASCHE','TABLETT','KELLNER','SPIEGEL','FAHRRAD',
          'KIRSCHE','POPCORN','KETCHUP','KONZERT','NACHBAR','KOMPASS','MUSCHEL','TAUCHEN','LAKRITZ','MONSTER',
          'ROBOTER','PINGUIN','HAMSTER','PAPAGEI','GIRAFFE','ELEFANT','BOWLING','TRAINER','APPLAUS','SCHNAPS',
          'TELEFON','SPARGEL','ZWIEBEL','PAPRIKA','DIAMANT','ZEITUNG','JOGHURT','KAROTTE','FRISBEE',
  /* 8 */ 'TROMPETE','KONFETTI','GIRLANDE','GESCHENK','MIKROFON','COCKTAIL','ERDBEERE','KRAWATTE','RECHNUNG',
          'HOCHZEIT','BADEHOSE','HANDTUCH','KAUGUMMI','KROKODIL','FUSSBALL','PFLASTER','MEDAILLE','SCHLAGER',
          'LIMONADE','MARATHON','FLAMINGO','SANDWICH','MATRATZE','COMPUTER','SCHNECKE','BACKOFEN','KOCHTOPF',
          'KALENDER','SCHAUKEL','KUSCHELN'
];
const NACH_LAENGE={};for(const w of WOERTER)(NACH_LAENGE[w.length]=NACH_LAENGE[w.length]||[]).push(w);

/* Prüft den Katalog (für Node/Tests): gibt eine Liste von Problemen zurück. */
function pruefeKatalog(){
  const fehler=[],gesehen=new Set(),sortiert=new Map();
  for(const w of WOERTER){
    if(!/^[A-Z]{4,8}$/.test(w))fehler.push('Zeichen/Länge: '+w);
    if(gesehen.has(w))fehler.push('doppelt: '+w);gesehen.add(w);
    const k=w.split('').sort().join('');
    if(sortiert.has(k))fehler.push('Anagramm: '+w+' / '+sortiert.get(k));sortiert.set(k,w);
  }
  const brauch={};for(const l of FOLGE)brauch[l]=(brauch[l]||0)+1;
  for(const l in brauch)if(!NACH_LAENGE[l]||NACH_LAENGE[l].length<brauch[l]*3)fehler.push('zu wenige Wörter mit '+l+' Buchstaben');
  if(WOERTER.length<120)fehler.push('weniger als 120 Wörter');
  return fehler;
}

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const vorrat={};for(const l in NACH_LAENGE)vorrat[l]=H.mischen(r,NACH_LAENGE[l]);
  const woerter=FOLGE.map(l=>{
    const wort=vorrat[l].shift();
    let kacheln=wort.split('');
    for(let v=0;v<20;v++){kacheln=H.mischen(r,kacheln);if(kacheln.join('')!==wort)break}
    return {wort,kacheln};
  });
  return {woerter};
}
const bonusAus=(sek,laenge)=>Math.max(0,Math.round(BONUS_MAX*(1-sek/(BONUS_S_JE_BUCHSTABE*laenge))));
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};

const DEF={
  id:ID,name:'Buchstabensalat',emoji:'🔤',
  arten:['alle','team','einer'],
  dauer:DAUER,besser:'hoch',
  regel:'Tipp die Buchstaben in der richtigen Reihenfolge an!',
  anleitung:'Ein Wort ist verwürfelt. Tipp die Buchstaben der Reihe nach an – oben antippen legt einen zurück. Jedes Wort gibt 100 Punkte plus Tempobonus, das nächste ist länger.',
  schlechtester:0,
  bereich:[0,FOLGE.length*(GRUND+BONUS_MAX)],
  format:fmt,
  aufgabe,
  _pruefeKatalog:pruefeKatalog,
  _bonusAus:bonusAus,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-buchstabensalat{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(61,220,151,.26),rgba(61,220,151,0) 70%),radial-gradient(70% 40% at 100% 100%,rgba(255,79,160,.25),rgba(255,79,160,0) 70%),linear-gradient(180deg,#1F3A3A 0%,#172437 60%,#0E1A2B 100%)}
.bs-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.bs-oben{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.bs-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:38px;line-height:1;color:#FFC53D;text-shadow:0 4px 0 #6E4600;font-variant-numeric:tabular-nums}
.bs-wortnr{font-size:14px;font-weight:900;color:rgba(255,255,255,.8);text-align:right;line-height:1.2}
.bs-mitte{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
.bs-antwort{width:100%;max-width:430px;display:flex;justify-content:center;gap:5px}
.bs-slot{flex:0 1 54px;min-width:0;height:62px;border-radius:12px;display:grid;place-items:center;
 border:3px dashed rgba(255,255,255,.28);background:rgba(0,0,0,.22)}
.bs-slot.voll{border:none;background:linear-gradient(180deg,#FFF0C8,#F2C979);box-shadow:0 4px 0 #9C6B2A,inset 0 2px 0 rgba(255,255,255,.7);animation:pcmPop .18s cubic-bezier(.2,1.6,.4,1)}
.bs-slot b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:clamp(24px,8vw,36px);line-height:1;color:#5A3210}
.bs-antwort.richtig .bs-slot{background:linear-gradient(180deg,#C8FFE3,#3DDC97);box-shadow:0 4px 0 #178A5A,0 0 18px rgba(61,220,151,.6)}
.bs-antwort.richtig .bs-slot b{color:#0D4A2E}
.bs-antwort.falsch{animation:pcmWackel .4s}
.bs-antwort.falsch .bs-slot{background:linear-gradient(180deg,#FFD6CF,#FF6B57);box-shadow:0 4px 0 #8A2A1C}
.bs-antwort.loesung .bs-slot{border:none;background:rgba(255,255,255,.14);box-shadow:none}
.bs-antwort.loesung .bs-slot b{color:#FFB3A6}
.bs-meldung{min-height:22px;font-size:15px;font-weight:900;color:rgba(255,255,255,.85);text-align:center;text-shadow:0 2px 0 rgba(0,0,0,.4)}
.bs-geloest{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:100%}
.bs-geloest span{font-size:12px;font-weight:900;padding:3px 8px;border-radius:99px;background:rgba(61,220,151,.18);border:1px solid rgba(61,220,151,.5);color:#BFF5DA;letter-spacing:.5px}
.bs-pool{flex:none;align-self:center;max-width:100%;display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.bs-kachel{width:min(19vw,66px);height:min(19vw,66px);min-width:52px;min-height:52px;border-radius:14px;display:grid;place-items:center;
 background:linear-gradient(180deg,#FFF0C8,#F2C979);box-shadow:0 6px 0 #9C6B2A,0 8px 10px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.7);transition:transform .06s,opacity .12s}
.bs-kachel b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:clamp(28px,9vw,40px);line-height:1;color:#5A3210}
.bs-kachel.druck{transform:translateY(4px);box-shadow:0 2px 0 #9C6B2A,inset 0 2px 0 rgba(255,255,255,.7)}
.bs-kachel.weg{opacity:.16;transform:scale(.88);box-shadow:none}
.bs-pool.zu .bs-kachel b{visibility:hidden}
.bs-leiste{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bs-leiste .pcm-knopf{height:54px;font-size:21px}
.bs-zurueck{background:linear-gradient(180deg,#5BC0FF,#2A6FD1)}
.bs-passen{background:linear-gradient(180deg,#8A86A8,#4F4B6E)}`);

    const wrap=H.el('div','bs-wrap',s.feld);
    const oben=H.el('div','bs-oben',wrap);
    const punkteEl=H.el('div','bs-punkte',oben,'0');
    const nrEl=H.el('div','bs-wortnr',oben,'');
    const mitte=H.el('div','bs-mitte',wrap);
    const antwortEl=H.el('div','bs-antwort',mitte);
    const meldung=H.el('div','bs-meldung',mitte,'Gleich geht’s los …');
    const geloestEl=H.el('div','bs-geloest',mitte);
    const pool=H.el('div','bs-pool zu',wrap);
    const leiste=H.el('div','bs-leiste',wrap);
    const knZurueck=H.el('div','pcm-knopf bs-zurueck',leiste,'⌫ Zurück');
    const knPassen=H.el('div','pcm-knopf bs-passen',leiste,'Passen ⏭');

    let phase='start',idx=-1,punkte=0,gesperrt=false,tWort=0,anzahl=0;
    let wort=null,antwort=[],kacheln=[],slots=[];
    s.notwert=()=>punkte;

    function neuesWort(){
      idx++;
      if(idx>=A.woerter.length){fertigMachen();return}
      wort=A.woerter[idx];antwort=[];gesperrt=false;
      antwortEl.className='bs-antwort';antwortEl.textContent='';pool.textContent='';
      slots=wort.wort.split('').map((_,j)=>{
        const d=H.el('div','bs-slot',antwortEl);const b=H.el('b','',d,'');
        s.zeiger(d,{runter(){tippeSlot(j)}});
        return {d,b};
      });
      const n=wort.kacheln.length;
      /* höchstens 4 Kacheln je Reihe (passt auch bei 360 px), Reihen mittig */
      const spalten=n<=4?n:Math.ceil(n/2);
      pool.style.width='calc('+spalten+' * max(52px, min(19vw, 66px)) + '+(spalten-1)*10+'px)';
      kacheln=wort.kacheln.map((ch,i)=>{
        const d=H.el('div','bs-kachel',pool);H.el('b','',d,ch);
        s.zeiger(d,{runter(){d.classList.add('druck');tippeKachel(i)},hoch(){d.classList.remove('druck')}});
        return {d,ch,weg:false};
      });
      nrEl.textContent='Wort '+(idx+1)+' · '+n+' Buchstaben';
      meldung.textContent='Welches Wort ist das?';
      s.info(anzahl+(anzahl===1?' Wort':' Wörter'));
      tWort=s.jetzt();
    }
    function zeigeAntwort(){
      slots.forEach((sl,j)=>{
        const k=antwort[j];
        sl.b.textContent=k===undefined?'':kacheln[k].ch;
        sl.d.className='bs-slot'+(k===undefined?'':' voll');
      });
      kacheln.forEach((k,i)=>{k.weg=antwort.indexOf(i)>=0;k.d.classList.toggle('weg',k.weg)});
    }
    function tippeKachel(i){
      if(phase!=='spiel'||gesperrt||kacheln[i].weg||antwort.length>=slots.length)return;
      antwort.push(i);s.ton('tipp');zeigeAntwort();
      if(antwort.length===slots.length)pruefe();
    }
    function tippeSlot(j){
      if(phase!=='spiel'||gesperrt||j>=antwort.length)return;
      antwort.splice(j,1);s.ton('tipp');zeigeAntwort();
    }
    function zurueck(){
      if(phase!=='spiel'||gesperrt||!antwort.length)return;
      antwort.pop();s.ton('tipp');zeigeAntwort();
    }
    function passen(){
      if(phase!=='spiel'||gesperrt)return;
      gesperrt=true;s.ton('schlecht');
      antwortEl.className='bs-antwort loesung';
      slots.forEach((sl,j)=>{sl.b.textContent=wort.wort[j];sl.d.className='bs-slot'});
      kacheln.forEach(k=>k.d.classList.add('weg'));
      meldung.textContent='Gepasst – das war '+wort.wort;
      s.nach(PASSEN_ZEIGEN,neuesWort);
    }
    function pruefe(){
      const versuch=antwort.map(i=>kacheln[i].ch).join('');
      gesperrt=true;
      if(versuch===wort.wort){
        const sek=(s.jetzt()-tWort)/1000,bonus=bonusAus(sek,wort.wort.length),plus=GRUND+bonus;
        punkte+=plus;anzahl++;
        antwortEl.className='bs-antwort richtig';
        punkteEl.textContent=String(punkte);
        meldung.textContent='Richtig! +'+GRUND+(bonus?' + '+bonus+' Tempo':'');
        H.el('span','',geloestEl,'✓ '+wort.wort);
        const f=s.feld.getBoundingClientRect(),r=antwortEl.getBoundingClientRect();
        s.schwebe('+'+plus,r.left-f.left+r.width/2,r.top-f.top,bonus>=50?'#FFC53D':'#3DDC97');
        s.ton(bonus>=50?'super':'gut');s.vibrieren(40);
        s.info(anzahl+(anzahl===1?' Wort':' Wörter'));
        s.nach(RICHTIG_MS,neuesWort);
      }else{
        antwortEl.classList.remove('falsch');void antwortEl.offsetWidth;antwortEl.classList.add('falsch');
        meldung.textContent='Nicht ganz – nochmal!';
        s.ton('schlecht');s.vibrieren(70);
        s.nach(FALSCH_MS,()=>{
          if(phase!=='spiel')return;
          antwort=[];gesperrt=false;antwortEl.className='bs-antwort';zeigeAntwort();s.ton('wusch');
          meldung.textContent='Welches Wort ist das?';
        });
      }
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();gesperrt=true;
      s.ende(punkte,{titel:anzahl>=6?'Wortakrobat! 🏆':anzahl>=4?'Starker Wortschatz!':anzahl>0?'Salat entwirrt!':'Buchstabensuppe …',
        text:fmt(punkte),unter:anzahl+(anzahl===1?' Wort':' Wörter')+' gelöst',gut:punkte>0});
    }
    let uhr={stopp(){}};

    s.zeiger(knZurueck,{runter(){knZurueck.classList.add('druck');zurueck()},hoch(){knZurueck.classList.remove('druck')}});
    s.zeiger(knPassen,{runter(){knPassen.classList.add('druck');passen()},hoch(){knPassen.classList.remove('druck')}});

    /* Laptop: Buchstaben tippen, Rücktaste = zurück */
    if(typeof window!=='undefined'){
      const taste=e=>{
        if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
        if(e.key==='Backspace'){e.preventDefault();zurueck();return}
        const ch=String(e.key||'').toUpperCase();
        if(!/^[A-Z]$/.test(ch)||phase!=='spiel')return;
        e.preventDefault();
        const i=kacheln.findIndex(k=>!k.weg&&k.ch===ch);if(i>=0)tippeKachel(i);
      };
      window.addEventListener('keydown',taste);s.beimStopp(()=>window.removeEventListener('keydown',taste));
    }

    /* Vor LOS: erstes Wort aufbauen, aber Buchstaben verdeckt */
    neuesWort();
    meldung.textContent='Gleich geht’s los …';
    s.countdown(()=>{
      phase='spiel';pool.classList.remove('zu');tWort=s.jetzt();
      meldung.textContent='Welches Wort ist das?';
      uhr=s.uhr(DEF.dauer,fertigMachen,{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: pro Wort Denkzeit + Tippzeit. Denken stark ≈ 2 s, schwach ≈ 6,5 s
     (× 1 + 0,45 je Buchstabe über 4, ± 40 %), Tippen 0,3–0,65 s je Buchstabe.
     Festhängen (Chance steigt mit Länge und Schwäche) → nach 8 s passen. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let t=0,p=0;
    for(const w of A.woerter){
      const L=w.wort.length;
      if(r()<0.02+(1-k)*0.18+(L-4)*0.05*(1.3-k)){t+=8+PASSEN_ZEIGEN/1000;if(t>DAUER)break;continue}
      const denk=(2.0+(1-k)*4.5)*(1+(L-4)*0.45)*(0.6+r()*0.8);
      const tipp=L*(0.3+(1-k)*0.35);
      const fehl=r()<0.08+(1-k)*0.2?1.6:0;   // einmal falsch zusammengesetzt
      const dauer=denk+tipp+fehl;
      if(t+dauer>DAUER)break;
      t+=dauer;
      p+=GRUND+bonusAus(dauer,L);
      t+=RICHTIG_MS/1000;
    }
    return H.klemm(p,0,FOLGE.length*(GRUND+BONUS_MAX));
  }
};
PCM.registrieren(DEF);
})(this);
