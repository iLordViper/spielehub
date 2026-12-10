/* ==========================================================================
   NACHTCLASH · INHALTS-TESTS (inhalte.test.js)
   Start: node nachtclash/inhalte.test.js   → am Ende „N ok, 0 Fehler“
   Prüft: jede Rolle aus logik.js hat Texte und Kartenlook (und umgekehrt),
   alle Nachtaufgaben haben Texte, jede Ansage hat mind. 3 Varianten ohne
   doppelte Einträge, Platzhalter passen, Zeitleisten-Texte decken alle
   Ereignisse ab, keine Verlagsnamen.
   ========================================================================== */
const I=require('./inhalte.js');
const L=require('./logik.js');
let ok=0,bad=0;
const t=(name,b,info)=>{if(b)ok++;else{bad++;console.log('FEHLER '+name+(info?': '+info:''))}};

/* Rollen vollständig */
const idsL=Object.keys(L.REGELN).sort(),idsI=Object.keys(I.ROLLEN).sort();
t('gleiche Rollen in logik.js und inhalte.js',JSON.stringify(idsL)===JSON.stringify(idsI),idsL+' / '+idsI);
t('REIHENFOLGE enthält alle Rollen',JSON.stringify(L.REIHENFOLGE.slice().sort())===JSON.stringify(idsL));
t('mindestens 10 Rollen (7 klassisch + 3 eigene)',idsI.length>=10);
for(const [id,r] of Object.entries(I.ROLLEN)){
 for(const f of['name','emoji','kurz','text','ziel','muster'])t(`Rolle ${id}.${f}`,typeof r[f]==='string'&&r[f].length>0);
 t(`Rolle ${id}.karte 3 Farben`,Array.isArray(r.karte)&&r.karte.length===3&&r.karte.every(c=>/^#[0-9A-F]{6}$/i.test(c)));
 t(`Rolle ${id} Text lang genug`,r.text.length>=60);
 t(`Rolle ${id} Artikel`,!!I.ARTIKEL[id]);
}
const namen=Object.values(I.ROLLEN).map(r=>r.name);t('Rollennamen eindeutig',new Set(namen).size===namen.length);
const muster=Object.values(I.ROLLEN).map(r=>r.muster);t('jede Rolle eigener Kartenlook',new Set(muster).size===muster.length);

/* Nachtaufgaben: jede mögliche aufgabe() hat Texte */
const aufgaben=new Set(['jaeger','traum','hexe']);
for(const r of idsL){const z=L.neuerZustand(['x','y'],{x:r,y:'dorf'});aufgaben.add(L.aufgabe(z,'x','nacht'));aufgaben.add(L.aufgabe(z,'x','hexe'))}
for(const a of aufgaben){const x=I.AUFGABEN[a];t(`Aufgabe ${a} hat Texte`,x&&x.titel&&x.frage&&x.knopf)}
t('Verdachtsfragen ≥ 4',I.VERDACHT_FRAGEN.length>=4);
t('Träume ≥ 4 mit id/emoji/name',I.TRAEUME.length>=4&&I.TRAEUME.every(x=>x.id&&x.emoji&&x.name));
t('Traum-ids eindeutig',new Set(I.TRAEUME.map(x=>x.id)).size===I.TRAEUME.length);
t('Nachtwächter-Ergebnisse',['licht','dunkel','leer'].every(k=>I.WAECHTER_ERGEBNIS[k]));

/* Ansagen */
const PFLICHT=['verteilen','nacht','hexe','morgen','morgenTot','morgenTote','morgenKeiner','diskussion','abstimmung','stichwahl','urteil','urteilRolle','urteilNiemand','trottel','jaeger','jaegerSchuss','jaegerDaneben','siegDorf','siegWoelfe','siegLiebe','siegRemis','e_einschlafen','e_schlaf'];
const schritte=L.nachtSchritte(new Set(idsL),1);for(const s of schritte)if(s!=='aufwachen')PFLICHT.push('e_'+s);
for(const k of PFLICHT){const l=I.ANSAGEN[k];t(`Ansage ${k} vorhanden`,Array.isArray(l));if(!l)continue;
 t(`Ansage ${k} ≥ 3 Varianten`,l.length>=3,l.length);t(`Ansage ${k} ohne Doppelte`,new Set(l).size===l.length);
 t(`Ansage ${k} nicht leer/zu lang`,l.every(s=>s.trim().length>5&&s.length<=170))}
const ERLAUBT=new Set(['name','namen','rolle','anzahl','a','b']);
for(const [k,l] of Object.entries(I.ANSAGEN))for(const s of l){const p=(s.match(/\{(\w+)\}/g)||[]).map(x=>x.slice(1,-1));t(`Ansage ${k} Platzhalter`,p.every(x=>ERLAUBT.has(x)),s)}
for(const k of['morgenTot','urteil','trottel','jaeger','jaegerSchuss'])t(`Ansage ${k} nennt {name}`,I.ANSAGEN[k].every(s=>s.includes('{name}')));
for(const k of['morgenTote','stichwahl'])t(`Ansage ${k} nennt {namen}`,I.ANSAGEN[k].every(s=>s.includes('{namen}')));
t('e_schlaf nennt {rolle}',I.ANSAGEN.e_schlaf.every(s=>s.includes('{rolle}')));
t('text() setzt ein',I.text('Hallo {name}, {x}',{name:'Anna'})==='Hallo Anna, {x}');
t('ansage() wählt Variante',I.ANSAGEN.urteil.map(v=>I.text(v,{name:'Ben'})).includes(I.ansage('urteil',{name:'Ben'})));
t('ansage() unbekannt → leer',I.ansage('gibtsnicht')==='');
t('liste()',I.liste(['A','B','C'])==='A, B und C'&&I.liste(['A'])==='A'&&I.liste([])==='');

/* Zeitleiste deckt alle Ereignisse ab */
const ARTEN=['amor','seher','schutz','schlafwandel','waechter','wolf','keinOpfer','unterwegs','geschuetzt','geheilt','gift','liebe','jaeger','jaegerDaneben','urteil','trottel','niemand','weg','tot'];
const n=u=>'N('+u+')',r=x=>'R('+x+')';
for(const a of ARTEN){const f=I.VERLAUF[a];t(`Verlauf ${a}`,typeof f==='function');if(f){const [ic,tx]=f({a:'a',b:'b',ziel:'z',von:'v',rolle:'werwolf',ergebnis:'licht'},n,r);t(`Verlauf ${a} Text`,ic&&tx&&!tx.includes('undefined'),tx)}}
/* Ereignisse, die nachtAufloesen erzeugen kann, sind alle bekannt */
const zz=L.neuerZustand(['w','se','be','sw','nw','hx','am','a','b'],{w:'werwolf',se:'seherin',be:'beschuetzer',sw:'schlafwandler',nw:'nachtwaechter',hx:'hexe',am:'amor',a:'dorf',b:'dorf'});
const evs=[...L.nachtAufloesen(zz,{amor:['a','b'],seher:'w',schutz:'se',schlafwandel:'a',waechter:'w',wolfZiel:'a',gift:'be'}).ereignisse,...L.nachtAufloesen(zz,{}).ereignisse,
 ...L.nachtAufloesen(zz,{wolfZiel:'sw',schlafwandel:'b'}).ereignisse,...L.nachtAufloesen(zz,{wolfZiel:'b',schutz:'b'}).ereignisse,...L.nachtAufloesen(zz,{wolfZiel:'b',heil:true}).ereignisse];
for(const e of evs)t(`Ereignis ${e.art} hat Text`,!!I.VERLAUF[e.art]);
for(const g of['wolf','gift','liebe','jaeger','dorf','schlafwandel','weg'])t(`Grund ${g}`,!!I.GRUND[g]);

/* Eigene Texte: keine Namen aus Verlagsausgaben */
const alles=JSON.stringify([I.ROLLEN,I.ANSAGEN,I.AUFGABEN,I.VERDACHT_FRAGEN]);
for(const w of['Düsterwald','Duesterwald','Hauptmann','Ultimate','Wolfsjunges'])t(`kein Verlagsname „${w}“`,!alles.includes(w));

console.log(`${ok} ok, ${bad} Fehler`);
if(bad)process.exitCode=1;
