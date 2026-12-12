/* ==========================================================================
   PARTYCLASH · MINISPIEL „MEMORYBLITZ“ 🧠 (minispiele/memoryblitz.js)
   --------------------------------------------------------------------------
   Was:       3 × 3 bunte Kacheln. Eine Folge leuchtet nacheinander auf, danach
              wird sie in derselben Reihenfolge nachgetippt. Stufe 1 hat
              3 Kacheln, jede weitere Stufe eine mehr (die Folge wird nur
              VERLÄNGERT, der Anfang bleibt gleich). Das Vorzeigen wird mit
              jeder Stufe etwas schneller. Die Folge kommt aus dem Seed (für
              alle gleich), nie zweimal dieselbe Kachel direkt hintereinander.
   Leben:     2 Herzen. Ein Fehler kostet ein Herz, dieselbe Stufe wird noch
              einmal gezeigt. Zweiter Fehler = Ende. (Fair: ein Ausrutscher
              wirft niemanden sofort raus, aber es bleibt kurz.)
   Steuerung: Kacheln antippen (große Kacheln unten, Daumenzone).
              Laptop: Tasten 1–9 (Reihenfolge wie die Kacheln, Zeile für Zeile).
   Wertung:   Punkte = alle Kacheln der geschafften Stufen + die meisten richtig
              getippten Kacheln der Stufe, an der man hängt (ein zweiter Anlauf
              zählt nicht doppelt). Beispiel: Stufe 1–3 geschafft (3+4+5) und in
              Stufe 4 zwei Kacheln richtig → 14. HOCH ist besser.
   Dauer:     45 s (oder bis beide Herzen weg sind).
   Töne:      countdown, los, tick (Kachel leuchtet beim Vorzeigen), tipp (eigener
              Tipp richtig), gut (Stufe geschafft), super (jede 3. Stufe),
              schlecht (Fehler), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='memoryblitz';
const START=3;            // Länge der Folge in Stufe 1
const FOLGE=24;           // längste mögliche Folge (Stufe 22) – in 45 s unerreichbar
const HERZEN=2;
const FARBEN=[340,45,150,205,18,275,90,180,310];   // Farbton (hsl) je Kachel – eigene Palette
/* Vorzeige-Tempo je Stufe (0-basiert): Leuchtdauer und Pause in ms. */
const leucht=st=>Math.max(260,480-st*28);
const luecke=st=>Math.max(90,160-st*10);
const VORLAUF=650;        // ms „Pass auf!“ vor dem Vorzeigen

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const folge=[];let vor=-1;
  for(let i=0;i<FOLGE;i++){let k=H.ganz(r,0,7);if(k>=vor&&vor>=0)k++;folge.push(k);vor=k}  // 0…8 ohne direkte Wiederholung
  return {folge};
}
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};
/* Maximal mögliche Punkte (alle Stufen geschafft) – nur für bereich. */
const MAX_PUNKTE=(()=>{let s=0;for(let l=START;l<=FOLGE;l++)s+=l;return s})();

const DEF={
  id:ID,name:'Memoryblitz',emoji:'🧠',
  arten:['alle','team','einer'],
  dauer:45,besser:'hoch',
  regel:'Merk dir die Leuchtfolge und tipp sie nach!',
  anleitung:'Die Kacheln leuchten nacheinander auf – tipp sie danach in derselben Reihenfolge. Jede Stufe kommt eine Kachel dazu. Du hast zwei Herzen, beim zweiten Fehler ist Schluss.',
  schlechtester:0,
  bereich:[0,MAX_PUNKTE],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-memoryblitz{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(175,110,255,.38),rgba(175,110,255,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(0,214,201,.25),rgba(0,214,201,0) 70%),linear-gradient(180deg,#2D1A64 0%,#1A1040 60%,#0E1A2B 100%)}
.mb-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.mb-oben{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.mb-stufe{font-family:var(--font-display,${H.SCHRIFT});font-size:26px;line-height:1;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.4)}
.mb-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:26px;line-height:1;color:#FFC53D;text-shadow:0 3px 0 #6E4600;font-variant-numeric:tabular-nums}
.mb-herzen{font-size:22px;letter-spacing:2px}
.mb-herzen .weg{filter:grayscale(1);opacity:.3}
.mb-mitte{flex:1;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
.mb-status{font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(26px,8.5vw,36px);text-shadow:0 3px 0 rgba(0,0,0,.45);text-align:center}
.mb-status.dran{color:#3DDC97}
.mb-status.zeigen{color:#FFC53D}
.mb-punkte-reihe{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:100%}
.mb-punkte-reihe i{width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.25)}
.mb-punkte-reihe i.voll{background:#3DDC97;border-color:#3DDC97}
.mb-gitter{flex:none;align-self:center;width:min(100%,400px);aspect-ratio:1;max-height:62%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:10px}
.mb-kachel{border-radius:20px;min-width:48px;min-height:48px;background:hsl(var(--h) 45% 26%);border:3px solid hsl(var(--h) 55% 38%);
 box-shadow:0 6px 0 rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.12);transition:background .08s,box-shadow .08s,transform .08s}
.mb-kachel.an{background:hsl(var(--h) 95% 62%);border-color:hsl(var(--h) 100% 82%);transform:scale(1.04);
 box-shadow:0 0 30px 6px hsl(var(--h) 95% 60% / .7),0 6px 0 rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.5)}
.mb-kachel.druck{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.35)}
.mb-kachel.falsch{background:#FF4D6D;border-color:#FFB3C0;animation:pcmWackel .35s}
.mb-gitter.zu .mb-kachel{cursor:default}`);

    const wrap=H.el('div','mb-wrap',s.feld);
    const oben=H.el('div','mb-oben',wrap);
    const stufeEl=H.el('div','mb-stufe',oben,'Stufe 1');
    const herzEl=H.el('div','mb-herzen',oben,'');
    const punkteEl=H.el('div','mb-punkte',oben,'0');
    const mitte=H.el('div','mb-mitte',wrap);
    const status=H.el('div','mb-status',mitte,'');
    const reihe=H.el('div','mb-punkte-reihe',mitte);
    const gitter=H.el('div','mb-gitter zu',wrap);
    const kacheln=FARBEN.map((h,i)=>{
      const k=H.el('div','mb-kachel',gitter);k.style.setProperty('--h',String(h));
      s.zeiger(k,{runter(){tippe(i)},hoch(){k.classList.remove('druck')}});
      return k;
    });

    let phase='start';     // start | zeigen | dran | pause | aus
    let stufe=0,herzen=HERZEN,pos=0,abgeschlossen=0,bestStufe=0;
    const laenge=()=>START+stufe;
    const punkte=()=>abgeschlossen+bestStufe;
    s.notwert=punkte;

    function zeigeKopf(){
      stufeEl.textContent='Stufe '+(stufe+1);
      herzEl.textContent='';for(let i=0;i<HERZEN;i++)H.el('span',i<herzen?'':'weg',herzEl,'❤️');
      punkteEl.textContent=String(punkte());
      s.info(laenge()+' Kacheln');
    }
    function zeigeReihe(){
      const n=laenge();
      while(reihe.children.length<n)H.el('i','',reihe);
      while(reihe.children.length>n)reihe.removeChild(reihe.lastChild);
      for(let i=0;i<n;i++)reihe.children[i].className=i<pos?'voll':'';
    }
    const setStatus=(t,k)=>{status.textContent=t;status.className='mb-status'+(k?' '+k:'')};
    const aus=()=>kacheln.forEach(k=>k.classList.remove('an','falsch','druck'));

    /* Folge vorzeigen: alle Zeiten vorher festgelegt, alles über s.nach. */
    function vorzeigen(){
      if(phase==='aus')return;
      if(laenge()>FOLGE){fertigMachen();return}
      phase='zeigen';pos=0;aus();gitter.classList.add('zu');
      zeigeKopf();zeigeReihe();setStatus('Pass auf …','zeigen');
      const an=leucht(stufe),pause=luecke(stufe),n=laenge();
      for(let i=0;i<n;i++){
        const t=VORLAUF+i*(an+pause),k=A.folge[i];
        s.nach(t,()=>{if(phase!=='zeigen')return;kacheln[k].classList.add('an');s.ton('tick')});
        s.nach(t+an,()=>{if(phase!=='zeigen')return;kacheln[k].classList.remove('an')});
      }
      s.nach(VORLAUF+n*(an+pause),()=>{
        if(phase!=='zeigen')return;
        phase='dran';gitter.classList.remove('zu');setStatus('Du bist dran!','dran');
      });
    }
    function tippe(i){
      if(phase!=='dran')return;
      const k=kacheln[i];
      k.classList.add('druck');
      if(i===A.folge[pos]){
        pos++;if(pos>bestStufe)bestStufe=pos;
        k.classList.add('an');s.nach(170,()=>k.classList.remove('an'));
        zeigeReihe();zeigeKopf();
        if(pos>=laenge()){
          phase='pause';abgeschlossen+=laenge();bestStufe=0;setStatus('Geschafft!','dran');
          const gross=(stufe+1)%3===0;
          s.ton(gross?'super':'gut');
          s.ansage(gross?'Stark! 🔥':'Richtig!',{klein:true,farbe:'#3DDC97',ms:800});
          const r=gitter.getBoundingClientRect(),f=s.feld.getBoundingClientRect();
          s.schwebe('+'+laenge(),r.left-f.left+r.width/2,r.top-f.top,'#3DDC97');
          stufe++;zeigeKopf();
          s.nach(900,vorzeigen);
        }else s.ton('tipp');
      }else{
        phase='pause';herzen--;
        k.classList.add('falsch');kacheln[A.folge[pos]].classList.add('an');   // richtige Kachel zeigen
        s.ton('schlecht');s.vibrieren(150);s.wackeln();zeigeKopf();
        if(herzen<=0){setStatus('Daneben!','');s.nach(900,fertigMachen);return}
        s.ansage('Noch mal!',{klein:true,farbe:'#FF6B57',ms:900});setStatus('1 Herz weg','');
        s.nach(1100,vorzeigen);
      }
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();aus();gitter.classList.add('zu');
      const w=punkte();
      s.ende(w,{titel:stufe>=7?'Elefantengedächtnis! 🐘':stufe>=4?'Gut gemerkt!':w>0?'Schon vergessen? 😅':'Blackout!',text:fmt(w),
        unter:stufe+(stufe===1?' Stufe':' Stufen')+' geschafft',gut:w>0});
    }
    let uhr={stopp(){}};

    /* Laptop: Tasten 1–9 */
    if(typeof window!=='undefined'){
      const taste=e=>{const n='123456789'.indexOf(e.key);if(n<0||e.repeat)return;e.preventDefault();tippe(n);s.nach(120,()=>kacheln[n].classList.remove('druck'))};
      window.addEventListener('keydown',taste);s.beimStopp(()=>window.removeEventListener('keydown',taste));
    }

    zeigeKopf();zeigeReihe();setStatus('Gleich geht’s los','');
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,fertigMachen,{ticken:true});
      vorzeigen();
    });
    return {stopp:s.stopp};
  },

  /* Bot: „Merkfähigkeit“ cap (stark ≈ 9 Kacheln, schwach ≈ 5). Chance, eine
     Folge der Länge L zu schaffen: 1/(1+e^((L−cap)·1,1)). Rechnet die echten
     Vorzeige-Zeiten und ein Tipp-Tempo gegen die 45 s. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const cap=5+4.5*k+H.normal(r)*0.8;
    const tippZeit=0.32+(1-k)*0.35;
    let t=0,stufe=0,herzen=HERZEN,abgeschlossen=0,best=0;
    while(stufe+START<=FOLGE){
      const L=START+stufe;
      const zeigen=(VORLAUF+L*(leucht(stufe)+luecke(stufe)))/1000;
      const tippen=L*tippZeit*(0.85+r()*0.3);
      const ok=r()<1/(1+Math.exp((L-cap)*1.1));
      if(t+zeigen>=DEF.dauer)break;
      if(ok){
        if(t+zeigen+tippen>DEF.dauer){best=Math.max(best,Math.floor((DEF.dauer-t-zeigen)/tippZeit));break}   // Zeit um mitten im Tippen
        abgeschlossen+=L;best=0;stufe++;t+=zeigen+tippen+0.9;
      }else{
        const teil=Math.floor(r()*L);best=Math.max(best,teil);
        herzen--;t+=zeigen+teil*tippZeit+1.1;
        if(herzen<=0)break;
      }
    }
    return abgeschlossen+Math.min(best,START+stufe-1);
  }
};
PCM.registrieren(DEF);
})(this);
