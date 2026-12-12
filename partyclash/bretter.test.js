/* Prüft alle Bretter von Partyclash.  Start:  node partyclash/bretter.test.js
   Geprüft je Brett (alle aus PCBretter.liste):
     - Pflichtangaben (id, name, groesse, thema, start, felder, umriss, deko, ereignisse)
     - ids eindeutig, Feldtypen bekannt, Koordinaten im Brett, nach-Verweise gültig
     - jedes Feld vom Start erreichbar UND von jedem Feld zurück zum Start (keine Sackgassen,
       keine Schleifen, aus denen man nicht mehr herauskommt)
     - Abstand Nachbarfelder 65–95, alle Felder mindestens 60 auseinander, Deko nicht auf Feldern
     - Kreuzungen und Abkürzungen vorhanden, Maut-/Sortiment-Angaben gültig
     - Typverteilung (≈ 45 % blau, ≈ 15 % rot, Rest Spezialfelder), Pflichtfelder vorhanden
     - pokalKandidaten: nur blaue Felder, gut verteilt
     - Brett-Ereignisse: Texte in PCInhalte, Wirkungen nur aus PCLogik.WIRKUNGEN
     - Stil bekannt (PCBretter.STILE), Gewässer/mautSymbol/wegBereich gültig
   Zusätzlich speziell für die Partyinsel: 80–120 Felder, Hängebrücke mit Maut 1 Schluck,
   Teleporter-Fass in der Piratenbucht, Vulkan, Strandbar, Club am Leuchtturm, 2 Läden, 1 Bank.
   Und für die Neon-Stadt: Reihenfolge in der Liste, 112 Felder, Feldtyp-Anteile wie die
   Partyinsel, Taxi-Abkürzung mit Maut 3 Taler, Umwege, Türsteher-/Polizei-Sperren, U-Bahn,
   Kiosk + Späti, Spielhalle, Pokal auf allen Abzweigen, ns_-Ereignisse, Deko.
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const PCB=require('./bretter.js');
const I=require('./inhalte.js');
const L=require('./logik.js');
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info):''))}};
const abst=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

/* Erreichbarkeit: Breitensuche vorwärts (nach) bzw. rückwärts (vorgaenger). */
function erreichbar(b,start,rueckwaerts){
 const gesehen=new Set([start]),q=[start];
 while(q.length){const a=q.shift();const nb=rueckwaerts?PCB.vorgaenger(b,a):(PCB.feld(b,a).nach||[]);for(const n of nb)if(!gesehen.has(n)){gesehen.add(n);q.push(n)}}
 return gesehen;
}

pruefe('mindestens 1 Brett',PCB.liste.length>=1,PCB.liste);
pruefe('liste ist Eigenschaft mit id/name/emoji/beschreibung',PCB.liste.every(x=>x.id&&x.name&&x.emoji&&x.beschreibung));
pruefe('hole(unbekannt) → null',PCB.hole('gibtsnicht')===null);

for(const {id} of PCB.liste){
 const b=PCB.hole(id);const T=`[${id}] `;
 /* ---------- Pflichtangaben ---------- */
 for(const k of ['id','name','emoji','beschreibung','groesse','thema','start','felder','pokalKandidaten','deko','ereignisse','wirkungen','umriss','bereiche'])
  pruefe(T+'Pflichtangabe '+k,b[k]!==undefined&&b[k]!==null);
 pruefe(T+'groesse b/h',b.groesse.b>0&&b.groesse.h>0);
 pruefe(T+'thema mit Farben',['wasser','sand','gras'].every(k=>/^#[0-9a-f]{6}$/i.test(b.thema[k])));
 pruefe(T+'thema.felder für jeden Feldtyp',PCB.FELDTYPEN.every(t=>/^#[0-9a-f]{6}$/i.test(b.thema.felder[t])));
 pruefe(T+'umriss ≥ 12 Punkte im Brett',b.umriss.length>=12&&b.umriss.every(p=>p.x>=0&&p.y>=0&&p.x<=b.groesse.b&&p.y<=b.groesse.h));
 /* Stil (grafik.js): ohne Angabe 'insel', sonst ein bekannter Stil */
 pruefe(T+'stil bekannt',b.stil===undefined||PCB.STILE.includes(b.stil),b.stil);
 if(b.stil==='stadt')pruefe(T+'stadt: thema.nacht/asphalt/neon',/^#[0-9a-f]{6}$/i.test(b.thema.nacht)&&/^#[0-9a-f]{6}$/i.test(b.thema.asphalt)&&Array.isArray(b.thema.neon)&&b.thema.neon.length>=3);
 pruefe(T+'gewaesser: Vielecke mit ≥ 3 Punkten',b.gewaesser===undefined||(Array.isArray(b.gewaesser)&&b.gewaesser.every(w=>Array.isArray(w.punkte)&&w.punkte.length>=3&&w.punkte.every(p=>isFinite(p.x)&&isFinite(p.y)))));
 pruefe(T+'mautSymbol ist ein Emoji (falls gesetzt)',b.mautSymbol===undefined||/\p{Extended_Pictographic}/u.test(b.mautSymbol));
 pruefe(T+'thema.wegBereich nur bekannte Bereiche',!b.thema.wegBereich||Object.keys(b.thema.wegBereich).every(k=>b.bereiche[k]&&/^#[0-9a-f]{6}$/i.test(b.thema.wegBereich[k])));

 /* ---------- Felder ---------- */
 const F=b.felder;const ids=F.map(f=>f.id);
 pruefe(T+'ids eindeutig',new Set(ids).size===ids.length);
 pruefe(T+'ids im Format f<Zahl>',ids.every(x=>/^f\d+$/.test(x)));
 pruefe(T+'Startfeld existiert und ist typ start',PCB.feld(b,b.start)&&PCB.feld(b,b.start).typ==='start');
 pruefe(T+'genau ein Startfeld',F.filter(f=>f.typ==='start').length===1);
 pruefe(T+'alle Feldtypen bekannt',F.every(f=>PCB.FELDTYPEN.includes(f.typ)),F.filter(f=>!PCB.FELDTYPEN.includes(f.typ)).map(f=>f.id));
 pruefe(T+'Feldtypen = Logik-Feldtypen',JSON.stringify(PCB.FELDTYPEN)===JSON.stringify(L.KONST.FELDTYPEN));
 pruefe(T+'Koordinaten im Brett (mit Rand 40)',F.every(f=>f.x>=40&&f.y>=40&&f.x<=b.groesse.b-40&&f.y<=b.groesse.h-40),F.filter(f=>!(f.x>=40&&f.y>=40&&f.x<=b.groesse.b-40&&f.y<=b.groesse.h-40)).map(f=>f.id));
 pruefe(T+'jedes Feld hat nach',F.every(f=>Array.isArray(f.nach)&&f.nach.length>=1));
 pruefe(T+'nach-Verweise gültig',F.every(f=>f.nach.every(n=>ids.includes(n))),F.filter(f=>!f.nach.every(n=>ids.includes(n))).map(f=>f.id));
 pruefe(T+'kein Feld zeigt auf sich selbst',F.every(f=>!f.nach.includes(f.id)));
 pruefe(T+'keine doppelten nach-Einträge',F.every(f=>new Set(f.nach).size===f.nach.length));
 pruefe(T+'bereich bei jedem Feld bekannt',F.every(f=>b.bereiche[f.bereich]),F.filter(f=>!b.bereiche[f.bereich]).map(f=>f.id));
 pruefe(T+'feld(b,id) findet jedes Feld',F.every(f=>PCB.feld(b,f.id)===f));

 /* ---------- Erreichbarkeit ---------- */
 const vor=erreichbar(b,b.start,false),zurueck=erreichbar(b,b.start,true);
 pruefe(T+'alle Felder vom Start erreichbar',vor.size===F.length,ids.filter(x=>!vor.has(x)));
 pruefe(T+'von jedem Feld zurück zum Start',zurueck.size===F.length,ids.filter(x=>!zurueck.has(x)));
 pruefe(T+'jedes Feld hat einen Vorgänger',F.every(f=>PCB.vorgaenger(b,f.id).length>=1));
 /* Jede Abzweigung einzeln: auch über diesen Ausgang kommt man zum Start zurück */
 const kreuz=F.filter(f=>f.nach.length>1);
 pruefe(T+'mindestens 3 Kreuzungen',kreuz.length>=3,kreuz.length);
 for(const k of kreuz)for(const n of k.nach)pruefe(T+`Kreuzung ${k.id} → ${n} führt zurück zum Start`,zurueck.has(n));
 /* Abkürzung = Abzweig, der schneller wieder auf den Hauptweg kommt */
 const L1=(von,nach)=>L.entfernung(b,von,nach);
 pruefe(T+'entfernung Start→Start = 0',L1(b.start,b.start)===0);

 /* ---------- Abstände ---------- */
 let nmin=1e9,nmax=0;
 for(const f of F)for(const n of f.nach){const d=abst(f,PCB.feld(b,n));nmin=Math.min(nmin,d);nmax=Math.max(nmax,d)}
 pruefe(T+'Nachbarfelder 65–95 auseinander',nmin>=65&&nmax<=95,[Math.round(nmin),Math.round(nmax)]);
 let amin=1e9,paar=null;
 for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const d=abst(F[i],F[j]);if(d<amin){amin=d;paar=[F[i].id,F[j].id]}}
 pruefe(T+'keine Überlappung (alle ≥ 60 auseinander)',amin>=60,[Math.round(amin),paar]);
 const dekoNah=b.deko.filter(d=>F.some(f=>abst(f,d)<45*(d.g||1)));
 pruefe(T+'Deko liegt nicht auf Feldern',dekoNah.length===0,dekoNah);
 pruefe(T+'Deko-Arten bekannt',b.deko.every(d=>PCB.DEKO_ARTEN.includes(d.art)),b.deko.filter(d=>!PCB.DEKO_ARTEN.includes(d.art)));
 pruefe(T+'Deko im Brett',b.deko.every(d=>d.x>=0&&d.y>=0&&d.x<=b.groesse.b&&d.y<=b.groesse.h));

 /* ---------- Typverteilung ---------- */
 const n=F.length,anz=t=>F.filter(f=>f.typ===t).length;
 pruefe(T+'80–120 Felder',n>=80&&n<=120,n);
 pruefe(T+'blau 40–50 %',anz('blau')/n>=0.40&&anz('blau')/n<=0.50,anz('blau')/n);
 pruefe(T+'rot 12–18 %',anz('rot')/n>=0.12&&anz('rot')/n<=0.18,anz('rot')/n);
 pruefe(T+'1–2 Läden',anz('laden')>=1&&anz('laden')<=2,anz('laden'));
 pruefe(T+'genau 1 Bank',anz('bank')===1);
 for(const t of ['schluck','ereignis','glueck','pech','duell'])pruefe(T+`mind. 3 Felder ${t}`,anz(t)>=3,anz(t));
 pruefe(T+'Shotfelder vorhanden',anz('shot')>=2);
 pruefe(T+'Start nicht direkt neben Laden/Bank',!F.find(f=>f.id===b.start).nach.some(x=>['laden','bank'].includes(PCB.feld(b,x).typ)));
 pruefe(T+'Laden/Bank sind keine Kreuzung',F.filter(f=>f.typ==='laden'||f.typ==='bank').every(f=>f.nach.length===1));
 pruefe(T+'Sortiment nur bekannte Gegenstände',F.filter(f=>f.sortiment).every(f=>f.typ==='laden'&&f.sortiment.every(g=>L.KONST.GEGENSTAENDE[g])));
 pruefe(T+'Maut-Angaben gültig',F.filter(f=>f.maut).every(f=>(f.maut.schlucke||0)>=0&&(f.maut.taler||0)>=0&&((f.maut.schlucke||0)+(f.maut.taler||0))>0));
 pruefe(T+'Maut nur auf Feldern direkt hinter einer Kreuzung',F.filter(f=>f.maut).every(f=>PCB.vorgaenger(b,f.id).every(v=>PCB.feld(b,v).nach.length>1)));

 /* ---------- Pokal ---------- */
 const pk=b.pokalKandidaten;
 pruefe(T+'≥ 8 Pokal-Kandidaten',pk.length>=8,pk.length);
 pruefe(T+'Pokal-Kandidaten eindeutig',new Set(pk).size===pk.length);
 pruefe(T+'Pokal-Kandidaten sind blaue Felder',pk.every(x=>PCB.feld(b,x)&&PCB.feld(b,x).typ==='blau'),pk.filter(x=>!PCB.feld(b,x)||PCB.feld(b,x).typ!=='blau'));
 pruefe(T+'Pokal-Kandidaten nicht direkt am Start',pk.every(x=>L1(b.start,x)>=3));
 let pmin=1e9;for(let i=0;i<pk.length;i++)for(let j=i+1;j<pk.length;j++)pmin=Math.min(pmin,abst(PCB.feld(b,pk[i]),PCB.feld(b,pk[j])));
 pruefe(T+'Pokal-Kandidaten gut verteilt (≥ 250 auseinander)',pmin>=250,Math.round(pmin));
 const pkBereiche=new Set(pk.map(x=>PCB.feld(b,x).bereich));
 pruefe(T+'Pokal-Kandidaten in ≥ 6 Gegenden',pkBereiche.size>=6,[...pkBereiche]);
 pruefe(T+'jeder Kandidat hat einen Vorgänger (Pokalschlüssel)',pk.every(x=>PCB.vorgaenger(b,x).length>=1));

 /* ---------- Ereignisse ---------- */
 pruefe(T+'≥ 8 Brett-Ereignisse',b.ereignisse.length>=8,b.ereignisse.length);
 pruefe(T+'Ereignis-ids eindeutig',new Set(b.ereignisse).size===b.ereignisse.length);
 for(const e of b.ereignisse){
  pruefe(T+`Ereignis ${e}: Text in PCInhalte`,!!I.BRETT_EREIGNISSE[e]&&I.BRETT_EREIGNISSE[e].brett===id);
  const w=b.wirkungen[e];
  pruefe(T+`Ereignis ${e}: Wirkung vorhanden`,Array.isArray(w)&&w.length>=1);
  for(const x of (w||[])){
   pruefe(T+`Ereignis ${e}: Baustein ${x.art} bekannt`,L.WIRKUNGEN.includes(x.art));
   if(x.wer==='bereich'||x.bereich)pruefe(T+`Ereignis ${e}: Bereich ${x.bereich} existiert`,!!b.bereiche[x.bereich]&&F.some(f=>f.bereich===x.bereich));
   if(x.art==='sperre'){
    pruefe(T+`Ereignis ${e}: Sperre nur auf Abzweig-Feldern`,(x.felder||[]).every(f=>PCB.feld(b,f)&&PCB.vorgaenger(b,f).every(v=>PCB.feld(b,v).nach.length>1)),x.felder);
    pruefe(T+`Ereignis ${e}: Sperre 1–3 Runden`,x.runden>=1&&x.runden<=3);
   }
  }
 }
 pruefe(T+'keine Wirkungen ohne Ereignis',Object.keys(b.wirkungen).every(k=>b.ereignisse.includes(k)));
}

/* ---------- Partyinsel im Detail ---------- */
{
 const b=PCB.hole('partyinsel');const F=b.felder;const f=id=>PCB.feld(b,id);
 pruefe('Partyinsel: Größe 2400×1800',b.groesse.b===2400&&b.groesse.h===1800);
 pruefe('Partyinsel: 116 Felder (Liste in der Doku)',F.length===116,F.length);
 const maut=F.filter(x=>x.maut);
 pruefe('Partyinsel: genau 1 Maut-Feld (Hängebrücke)',maut.length===1&&maut[0].bereich==='bruecke'&&maut[0].maut.schlucke===1,maut.map(x=>x.id));
 pruefe('Partyinsel: Teleporter-Fass in der Piratenbucht',F.some(x=>x.typ==='teleport'&&x.bereich==='bucht'&&/Fass/.test(x.name||'')));
 pruefe('Partyinsel: genau 1 Teleporter',F.filter(x=>x.typ==='teleport').length===1);
 pruefe('Partyinsel: Vulkan-Bereich ≥ 10 Felder',F.filter(x=>x.bereich==='vulkan').length>=10);
 pruefe('Partyinsel: Vulkan gefährlich (≥ 3 rot)',F.filter(x=>x.bereich==='vulkan'&&x.typ==='rot').length>=3);
 pruefe('Partyinsel: Strandbar ist Schluckfeld',F.some(x=>x.name==='Strandbar'&&x.typ==='schluck'));
 pruefe('Partyinsel: Club am Leuchtturm',F.some(x=>/Club/.test(x.name||'')&&x.bereich==='leuchtturm'));
 pruefe('Partyinsel: Leuchtturm-Feld',F.some(x=>x.name==='Leuchtturm'));
 pruefe('Partyinsel: 2 Läden mit verschiedenem Sortiment',F.filter(x=>x.typ==='laden').length===2);
 const alleImLaden=new Set(F.filter(x=>x.typ==='laden').flatMap(x=>x.sortiment||Object.keys(L.KONST.GEGENSTAENDE)));
 pruefe('Partyinsel: jeder Gegenstand irgendwo zu kaufen',Object.keys(L.KONST.GEGENSTAENDE).every(g=>alleImLaden.has(g)));
 pruefe('Partyinsel: 1 Bank (Hafenwirt)',F.filter(x=>x.typ==='bank').length===1&&F.find(x=>x.typ==='bank').name==='Hafenwirt');
 pruefe('Partyinsel: Deko mit Vulkan, Leuchtturm, Schiff, Palmen, Hütten, Felsen',['vulkan','leuchtturm','schiff','palme','huette','felsen','strandbar','club'].every(a=>b.deko.some(d=>d.art===a)));
 pruefe('Partyinsel: ≥ 15 Palmen',b.deko.filter(d=>d.art==='palme').length>=15);
 /* Wege und Abkürzungen */
 const kreuz=F.filter(x=>x.nach.length>1).map(x=>x.id);
 pruefe('Partyinsel: Kreuzungen f8, f14, f20, f37',JSON.stringify(kreuz)===JSON.stringify(['f8','f14','f20','f37']),kreuz);
 const runde=L.entfernung(b,'f1','f0')+1;
 pruefe('Partyinsel: Runde über die Hängebrücke kürzer',runde<59,runde);
 pruefe('Partyinsel: Hängebrücke spart ≥ 10 Felder',L.entfernung(b,'f14','f46')<=31-10,L.entfernung(b,'f14','f46'));
 pruefe('Partyinsel: Hängebrücke beginnt an Kreuzung f14',f('f14').nach.includes('f72')&&f('f72').maut);
 pruefe('Partyinsel: Hängebrücke endet bei f46',f('f89').nach[0]==='f46');
 pruefe('Partyinsel: Piratenbucht f8 → … → f17',f('f8').nach.includes('f59')&&f('f71').nach[0]==='f17');
 pruefe('Partyinsel: Vulkanpfad f20 → … → f34',f('f20').nach.includes('f90')&&f('f103').nach[0]==='f34');
 pruefe('Partyinsel: Leuchtturm f37 → … → f43',f('f37').nach.includes('f104')&&f('f115').nach[0]==='f43');
 pruefe('Partyinsel: Vulkan-Ereignis sperrt den Vulkanpfad',b.wirkungen.vulkan.some(w=>w.art==='sperre'&&w.felder.includes('f90')));
 pruefe('Partyinsel: Hauptrunde hat 59 Felder',(()=>{let n=0,a='f0';do{a=f(a).nach[0];n++}while(a!=='f0'&&n<500);return n===59})());
 pruefe('Partyinsel: Pokal-Kandidat auf jeder Abkürzung/jedem Umweg',['bucht','bruecke','vulkan','leuchtturm'].every(x=>b.pokalKandidaten.some(p=>f(p).bereich===x)));
 /* Ereignisse wirken auf Bereiche, die es gibt */
 pruefe('Partyinsel: Flut spült in die Bucht',b.wirkungen.flut.some(w=>w.art==='teleport'&&w.bereich==='bucht'));
}

/* ---------- Neon-Stadt im Detail ---------- */
{
 const b=PCB.hole('neonstadt');const F=b?b.felder:[];const f=id=>PCB.feld(b,id);
 pruefe('Neon-Stadt: registriert, nach der Partyinsel in der Liste',!!b&&PCB.liste.findIndex(x=>x.id==='partyinsel')===0&&PCB.liste.findIndex(x=>x.id==='neonstadt')===1);
 pruefe('Neon-Stadt: stil stadt, emoji 🌃',b.stil==='stadt'&&b.emoji==='🌃');
 pruefe('Neon-Stadt: 112 Felder (Liste in der Doku)',F.length===112,F.length);
 /* ähnliche Anteile wie die Partyinsel (je Feldtyp höchstens 3 Prozentpunkte daneben) */
 const P=PCB.hole('partyinsel').felder;const ant=(L,t)=>L.filter(x=>x.typ===t).length/L.length;
 const schief=PCB.FELDTYPEN.filter(t=>Math.abs(ant(F,t)-ant(P,t))>0.03);
 pruefe('Neon-Stadt: Feldtyp-Anteile wie Partyinsel (± 3 %)',schief.length===0,schief.map(t=>[t,ant(F,t).toFixed(3),ant(P,t).toFixed(3)]));
 const kreuz=F.filter(x=>x.nach.length>1).map(x=>x.id);
 pruefe('Neon-Stadt: Kreuzungen f5, f13, f16, f35',JSON.stringify(kreuz)===JSON.stringify(['f5','f13','f16','f35']),kreuz);
 pruefe('Neon-Stadt: Hauptrunde hat 58 Felder',(()=>{let n=0,a='f0';do{a=f(a).nach[0];n++}while(a!=='f0'&&n<500);return n===58})());
 const maut=F.filter(x=>x.maut);
 pruefe('Neon-Stadt: genau 1 Maut-Feld (Taxistand, 3 Taler)',maut.length===1&&maut[0].id==='f69'&&maut[0].maut.taler===3&&!maut[0].maut.schlucke,maut.map(x=>x.id));
 pruefe('Neon-Stadt: Taxi-Abkürzung f13 → f69 … f86 → f45',f('f13').nach.includes('f69')&&f('f86').nach[0]==='f45');
 pruefe('Neon-Stadt: Taxi spart ≥ 10 Felder',L.entfernung(b,'f13','f45')<=32-10,L.entfernung(b,'f13','f45'));
 pruefe('Neon-Stadt: Uferpromenade f5 → … → f11',f('f5').nach.includes('f58')&&f('f68').nach[0]==='f11');
 pruefe('Neon-Stadt: Hinterhöfe f16 → … → f23',f('f16').nach.includes('f87')&&f('f98').nach[0]==='f23');
 pruefe('Neon-Stadt: Club-Meile f35 → … → f41',f('f35').nach.includes('f99')&&f('f111').nach[0]==='f41');
 pruefe('Neon-Stadt: Club-Meile ist Schluck-/Shot-Umweg (≥ 6)',F.filter(x=>x.bereich==='club'&&(x.typ==='schluck'||x.typ==='shot')).length>=6);
 pruefe('Neon-Stadt: Club Nachtfalter auf der Club-Meile',F.some(x=>/Club/.test(x.name||'')&&x.bereich==='club'));
 pruefe('Neon-Stadt: Türsteher sperrt die Club-Meile',b.wirkungen.ns_tuersteher.some(w=>w.art==='sperre'&&w.felder.includes('f99')));
 pruefe('Neon-Stadt: Polizeikontrolle sperrt den Taxistand',b.wirkungen.ns_polizei.some(w=>w.art==='sperre'&&w.felder.includes('f69')));
 pruefe('Neon-Stadt: genau 1 Teleporter (U-Bahn in den Hinterhöfen)',F.filter(x=>x.typ==='teleport').length===1&&f('f93').typ==='teleport'&&f('f93').bereich==='hinterhof');
 pruefe('Neon-Stadt: 2 Läden (Kiosk, Späti)',JSON.stringify(F.filter(x=>x.typ==='laden').map(x=>x.name))==='["Kiosk","Späti"]');
 const alleImLaden=new Set(F.filter(x=>x.typ==='laden').flatMap(x=>x.sortiment||Object.keys(L.KONST.GEGENSTAENDE)));
 pruefe('Neon-Stadt: jeder Gegenstand irgendwo zu kaufen',Object.keys(L.KONST.GEGENSTAENDE).every(g=>alleImLaden.has(g)));
 pruefe('Neon-Stadt: 1 Bank (Spielhalle)',F.filter(x=>x.typ==='bank').length===1&&F.find(x=>x.typ==='bank').name==='Spielhalle');
 pruefe('Neon-Stadt: ≥ 10 Pokal-Kandidaten',b.pokalKandidaten.length>=10);
 pruefe('Neon-Stadt: Pokal-Kandidat auf jeder Abkürzung/jedem Umweg',['ufer','taxi','hinterhof','club'].every(x=>b.pokalKandidaten.some(p=>f(p).bereich===x)));
 pruefe('Neon-Stadt: ≥ 12 Brett-Ereignisse mit Präfix ns_',b.ereignisse.length>=12&&b.ereignisse.every(e=>/^ns_/.test(e)));
 const insel=PCB.hole('partyinsel').ereignisse;
 pruefe('Neon-Stadt: Ereignis-ids kollidieren nicht mit der Partyinsel',b.ereignisse.every(e=>!insel.includes(e)));
 pruefe('Neon-Stadt: Deko mit Hochhaus, Neonschild, Laterne, Taxi, Kiosk, Nachtclub, Bar, Brunnen, U-Bahn, Spielhalle',
  ['hochhaus','neonschild','laterne','taxi','kiosk','nachtclub','bar','brunnen','ubahn','spielhalle','bruecke','partyboot','baum'].every(a=>b.deko.some(d=>d.art===a)));
 pruefe('Neon-Stadt: Hafenbrücke über dem Hafenbecken',F.filter(x=>x.name==='Hafenbrücke').length===2&&b.gewaesser.some(w=>w.name==='Hafenbecken'));
 pruefe('Neon-Stadt: Deko-Texte kurz (≤ 12 Zeichen)',b.deko.every(d=>d.text===undefined||(typeof d.text==='string'&&d.text.length<=12)));
}

/* ---------- registrieren ---------- */
{
 const t={id:'_bt',test:true,name:'T',emoji:'🧪',felder:[{id:'f0',x:0,y:0,typ:'start',nach:['f1']},{id:'f1',x:80,y:0,typ:'blau',nach:['f0']}],start:'f0'};
 PCB.registrieren(t);
 pruefe('registrieren: hole findet Test-Brett',PCB.hole('_bt')===t);
 pruefe('registrieren: Test-Brett nicht in liste',!PCB.liste.some(x=>x.id==='_bt'));
 pruefe('registrieren: vorgaenger',JSON.stringify(PCB.vorgaenger(t,'f0'))==='["f1"]');
 let fehler=false;try{PCB.registrieren({id:'x'})}catch(e){fehler=true}
 pruefe('registrieren: ohne felder → Fehler',fehler);
}

console.log(`${ok} Prüfungen bestanden, ${bad} fehlgeschlagen`);
process.exit(bad?1:0);
