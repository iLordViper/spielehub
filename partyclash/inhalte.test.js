/* Prüft die Texte von Partyclash.  Start:  node partyclash/inhalte.test.js
   Geprüft: zu jeder id aus logik.js (Rundenereignisse, Räder, Gründe, Feldtypen) und
   aus bretter.js (Brett-Ereignisse) gibt es einen Text; Emojis gesetzt; Texte kurz genug
   fürs Handy; mind. 8 Brett-Ereignisse je Brett; mind. 30 Aufgaben-Karten ohne Doppelte;
   keine Markennamen; Helfer fuellen/schluckWort/text/aufgabe.
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const I=require('./inhalte.js');
const L=require('./logik.js');
const PCB=require('./bretter.js');
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info):''))}};
const istEmoji=s=>/\p{Extended_Pictographic}/u.test(s||'');
const doppelt=a=>a.filter((x,i)=>a.indexOf(x)!==i);
/* Wörter, die nicht vorkommen dürfen (Marken, fremde Spiele). */
const VERBOTEN=/nintendo|mario|luigi|bowser|toad|yoshi|wario|peach|jägermeister|jaegermeister|coca|cola|pepsi|red ?bull|corona|heineken|becks|bacardi|absolut|smirnoff|captain morgan|havana|aperol|whatsapp|instagram|tiktok|youtube|spotify/i;

/* Prüft einen Eintrag {titel, emoji, text, textOhne?}. */
function eintrag(T,e,max){
 pruefe(T+': vorhanden',!!e);if(!e)return;
 pruefe(T+': Titel',typeof e.titel==='string'&&e.titel.length>=2&&e.titel.length<=30,e.titel);
 pruefe(T+': Emoji',istEmoji(e.emoji),e.emoji);
 pruefe(T+': Text',typeof e.text==='string'&&e.text.length>=10&&e.text.length<=(max||130),e.text);
 for(const k of ['textOhne','textNormal','textEskalation'])if(e[k]!==undefined)pruefe(T+': '+k,typeof e[k]==='string'&&e[k].length>=10&&e[k].length<=(max||130),e[k]);
 const alle=[e.titel,e.text,e.textOhne,e.textNormal,e.textEskalation].filter(Boolean).join(' ');
 pruefe(T+': keine Markennamen',!VERBOTEN.test(alle),alle);
 /* Wer „Schluck“/„trink“ sagt, braucht einen Text für ohne Alkohol */
 if(/schluck|trink|shot|\bex\b/i.test(e.text))pruefe(T+': textOhne nötig (Text spricht vom Trinken)',!!e.textOhne&&!/schluck|trink/i.test(e.textOhne),e.textOhne);
}

/* ---------- Rundenereignisse ---------- */
for(const id of L.KONST.RUNDEN_EREIGNISSE)eintrag('Rundenereignis '+id,I.RUNDEN_EREIGNISSE[id]);
pruefe('keine Rundenereignis-Texte ohne Logik',Object.keys(I.RUNDEN_EREIGNISSE).every(k=>L.KONST.RUNDEN_EREIGNISSE.includes(k)));

/* ---------- Brett-Ereignisse ---------- */
for(const {id} of PCB.liste){
 const b=PCB.hole(id);
 pruefe(`Brett ${id}: ≥ 8 Ereignisse`,b.ereignisse.length>=8,b.ereignisse.length);
 for(const e of b.ereignisse){eintrag(`Brett-Ereignis ${id}/${e}`,I.BRETT_EREIGNISSE[e]);pruefe(`Brett-Ereignis ${e}: brett gesetzt`,I.BRETT_EREIGNISSE[e]&&I.BRETT_EREIGNISSE[e].brett===id)}
}
pruefe('jedes Brett-Ereignis gehört zu einem Brett',Object.entries(I.BRETT_EREIGNISSE).every(([k,e])=>PCB.hole(e.brett)&&PCB.hole(e.brett).ereignisse.includes(k)));
pruefe('Partyinsel: ≥ 8 Brett-Ereignisse mit Text',Object.values(I.BRETT_EREIGNISSE).filter(e=>e.brett==='partyinsel').length>=8);

/* ---------- Räder ---------- */
for(const id of L.KONST.GLUECKSRAD)eintrag('Glücksrad '+id,I.GLUECKSRAD[id],90);
for(const id of L.KONST.PECHRAD)eintrag('Pechrad '+id,I.PECHRAD[id],90);
for(const id of L.KONST.SHOTRAD){eintrag('Shotrad '+id,I.SHOTRAD[id],90);pruefe('Shotrad '+id+': textNormal (ohne echten Shot)',!!(I.SHOTRAD[id]&&I.SHOTRAD[id].textNormal))}
pruefe('Glücksrad: Anzahl passt',Object.keys(I.GLUECKSRAD).length===L.KONST.GLUECKSRAD.length);
pruefe('Pechrad: Anzahl passt',Object.keys(I.PECHRAD).length===L.KONST.PECHRAD.length);
pruefe('Shotrad: Anzahl passt',Object.keys(I.SHOTRAD).length===L.KONST.SHOTRAD.length);

/* ---------- Gründe, Feldtypen, Bonus, Ehrungen ---------- */
for(const g of L.KONST.GRUENDE){const e=I.GRUENDE[g];pruefe('Grund '+g,!!e&&istEmoji(e.emoji)&&e.mit&&e.ohne&&!/schluck|trink/i.test(e.ohne),e)}
for(const t of L.KONST.FELDTYPEN){const e=I.FELDTYPEN[t];pruefe('Feldtyp '+t,!!e&&e.name&&istEmoji(e.emoji)&&e.text&&e.text.length<=90,e)}
for(const b of ['minispiel','laeufer','wirt'])pruefe('Bonuspokal '+b,!!I.BONUSPOKALE[b]&&istEmoji(I.BONUSPOKALE[b].emoji));
for(const e of ['durstig','wirt','rache','pokaljaeger','duellant'])pruefe('Ehrung '+e,!!I.EHRUNGEN[e]&&istEmoji(I.EHRUNGEN[e].emoji)&&I.EHRUNGEN[e].text);
pruefe('Gegenstände: Name, Emoji, Preis, Text',Object.values(L.KONST.GEGENSTAENDE).every(g=>g.name&&istEmoji(g.emoji)&&g.preis>0&&g.text&&g.text.length<=90));

/* ---------- Aufgaben-Karten ---------- */
const A=I.AUFGABEN;
pruefe('mindestens 30 Aufgaben-Karten',A.length>=30,A.length);
pruefe('Aufgaben ohne Doppelte',doppelt(A.map(s=>s.toLowerCase())).length===0,doppelt(A));
pruefe('Aufgaben kurz (≤ 90 Zeichen)',A.every(s=>typeof s==='string'&&s.length>=10&&s.length<=90),A.filter(s=>s.length>90));
const alk=s=>/bier|schnaps|shot|wein|alkohol|schluck/i.test(s.replace(/bierdeckel/gi,''));
pruefe('Aufgaben ohne Alkohol',A.filter(alk).length===0,A.filter(alk));
pruefe('Aufgaben ohne Markennamen',A.every(s=>!VERBOTEN.test(s)));
pruefe('aufgabe(k) liefert Karte',I.aufgabe(0)===A[0]&&I.aufgabe(A.length)===A[0]&&I.aufgabe(999)===A[999%A.length]);
pruefe('aufgabe(Unsinn) liefert trotzdem Karte',typeof I.aufgabe(undefined)==='string'&&typeof I.aufgabe(-5)==='string');

/* ---------- Ansagen & Helfer ---------- */
for(const k of ['ab18','reihenfolge','runde','endspurt','dran','kreuzung','pokalKaufen','pokalGekauft','trink','strafe','verteilen','schild','spiegel','falle','duell','wasserpause','aussetzer','sieger','remis'])
 pruefe('Ansage '+k,typeof I.ANSAGEN[k]==='string'&&I.ANSAGEN[k].length>=3);
pruefe('Ansagen ohne Markennamen',Object.values(I.ANSAGEN).every(s=>!VERBOTEN.test(s)));
pruefe('fuellen ersetzt Platzhalter',I.fuellen('{name} ist dran',{name:'Kai'})==='Kai ist dran');
pruefe('fuellen lässt unbekannte stehen',I.fuellen('{x} da',{})==='{x} da');
pruefe('fuellen {schlucke} mit Alkohol',I.fuellen('Verteile {schlucke}!',{n:3})==='Verteile 3 Schlucke!');
pruefe('fuellen {schlucke} ohne Alkohol',I.fuellen('Verteile {schlucke}!',{n:1,ohneAlkohol:true})==='Verteile 1 Strafpunkt!');
pruefe('schluckWort Einzahl/Mehrzahl',I.schluckWort(1)==='1 Schluck'&&I.schluckWort(2)==='2 Schlucke'&&I.schluckWort(3,true)==='3 Strafpunkte');
pruefe('text: ohne Alkohol nimmt textOhne',I.text(I.PECHRAD.trinken2,{ohneAlkohol:true})===I.PECHRAD.trinken2.textOhne);
pruefe('text: Eskalation nimmt Shot-Text',I.text(I.SHOTRAD.du,{haerte:'eskalation'})===I.SHOTRAD.du.text);
pruefe('text: normal nimmt textNormal',I.text(I.SHOTRAD.du,{haerte:'normal'})===I.SHOTRAD.du.textNormal);
pruefe('text: Eskalation-Ex beim Rumfass',/EX/.test(I.text(I.BRETT_EREIGNISSE.rumfass,{haerte:'eskalation'})));
pruefe('text(null) leer',I.text(null)==='');

console.log(`${ok} Prüfungen bestanden, ${bad} fehlgeschlagen`);
process.exit(bad?1:0);
