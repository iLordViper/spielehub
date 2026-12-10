/* Prüft die Fragensammlung von Schätzclash.  Start:  node schaetzclash/inhalte.test.js
   Meldet zu wenige Fragen, Dopplungen, fehlende Felder und unsinnige Antworten.
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const I=require('./inhalte.js');
const L=require('./logik.js');
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info):''))}};
const JAHR_JETZT=new Date().getFullYear();

/* ---------- Umfang ---------- */
pruefe('Mindestens 400 Fragen',I.FRAGEN.length>=400,I.FRAGEN.length);
pruefe('Mindestens 8 Kategorien',I.KATEGORIEN.length>=8,I.KATEGORIEN.length);

/* ---------- Kategorien ---------- */
const katIds=new Set();
I.KATEGORIEN.forEach(k=>{
 pruefe('Kategorie-id klein '+k.id,/^[a-z]+$/.test(k.id),k.id);
 pruefe('Kategorie einmalig '+k.id,!katIds.has(k.id),k.id);katIds.add(k.id);
 pruefe('Kategorie hat Name/Emoji/Farbe '+k.id,!!k.name&&!!k.emoji&&/^#[0-9A-Fa-f]{6}$/.test(k.farbe),k);
 const n=I.fragenVon(k.id).length;
 pruefe('Kategorie gut gefüllt '+k.id,n>=10,n);
});
Object.keys(I.ROH).forEach(k=>pruefe('ROH-Liste hat Kategorie '+k,katIds.has(k),k));

/* ---------- jede Frage ---------- */
const ids=new Set(),texte=new Set();
I.FRAGEN.forEach(f=>{
 const n=f.frage.slice(0,50);
 pruefe('id einmalig',!ids.has(f.id),f.id);ids.add(f.id);
 const t=f.frage.toLowerCase().replace(/[^a-zäöüß0-9]/g,'');
 pruefe('Fragetext einmalig',!texte.has(t),f.frage);texte.add(t);
 pruefe('Kategorie gültig',katIds.has(f.kat),n);
 pruefe('Frage endet mit ?',typeof f.frage==='string'&&f.frage.trim().endsWith('?')&&f.frage.length>=15,n);
 pruefe('Antwort ist Zahl > 0',typeof f.antwort==='number'&&isFinite(f.antwort)&&f.antwort>0,{n,a:f.antwort});
 pruefe('Antwort im Eingabebereich',f.antwort<L.K.MAX_ZAHL,{n,a:f.antwort});
 pruefe('Einheit vorhanden',typeof f.einheit==='string'&&f.einheit.trim().length>0,n);
 pruefe('Wow-Fakt vorhanden',typeof f.fakt==='string'&&f.fakt.length>=10&&f.fakt.length<=140,{n,l:(f.fakt||'').length});
 pruefe('Stand leer oder Jahr',f.stand===null||(Number.isInteger(f.stand)&&f.stand>=1900&&f.stand<=JAHR_JETZT),{n,s:f.stand});
 pruefe('ca ist ja/nein',typeof f.ca==='boolean',n);
 pruefe('Jahr-Feld passt zur Einheit',f.jahr===(f.einheit==='Jahr'),n);
 if(f.jahr)pruefe('Jahreszahl ganz und nicht in der Zukunft',Number.isInteger(f.antwort)&&f.antwort<=JAHR_JETZT,{n,a:f.antwort});
 pruefe('Zahl darstellbar',L.formatZahl(f.antwort,{jahr:f.jahr})!=='–',n);
 /* Mit dem Ziffernblock genau eintippbar (höchstens 4 Nachkommastellen) */
 pruefe('Antwort eintippbar',L.parseZahl(L.formatZahl(f.antwort,{jahr:f.jahr}))===f.antwort,{n,a:f.antwort});
 pruefe('Nachschlagen per id',I.frage(f.id)===f,f.id);
});

/* ---------- Mischung ---------- */
const jahre=I.FRAGEN.filter(f=>f.jahr).length;
pruefe('Nicht zu viele Jahreszahl-Fragen (höchstens 25 %)',jahre<=I.FRAGEN.length*.25,jahre);
const groß=I.FRAGEN.filter(f=>f.antwort>=1e6).length;
pruefe('Auch große Zahlen dabei (mindestens 20)',groß>=20,groß);
pruefe('Kennung stabil',I.kennung('tiere','Test?')===I.kennung('tiere','Test?')&&I.kennung('tiere','Test?')!==I.kennung('erde','Test?'));
pruefe('Unbekannte id → null',I.frage('gibtsnicht')===null&&I.kategorie('gibtsnicht')===null);

/* ---------- Übersicht ---------- */
console.log('Fragen je Kategorie:');
I.KATEGORIEN.forEach(k=>console.log('  '+k.emoji+' '+k.name.padEnd(18)+I.fragenVon(k.id).length));
console.log('  Jahreszahl-Fragen: '+jahre+' · mit Stand-Jahr: '+I.FRAGEN.filter(f=>f.stand).length+' · gerundet (ca.): '+I.FRAGEN.filter(f=>f.ca).length);
console.log(`\ninhalte.test.js: ${ok} Prüfungen ok, ${bad} Fehler · ${I.FRAGEN.length} Fragen`);
process.exit(bad?1:0);
