/* Prüft die Inhalte von Agentenclash.  Start:  node agentenclash/inhalte.test.js
   Geprüft: mindestens 80 Orte, jedes Paket ≥ 8 Orte, jeder Ort mit Emoji und
   7–10 Rollen, keine doppelten Orte/Ids/Rollen, mindestens 40 Beispielfragen.
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const I=require('./inhalte.js');
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+info:''))}};
const istEmoji=s=>/\p{Extended_Pictographic}/u.test(s||'');
const norm=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim();

/* ---------- Pakete ---------- */
pruefe('mindestens 6 Pakete',I.PAKETE.length>=6,I.PAKETE.length);
const paketIds=I.PAKETE.map(p=>p.id);
pruefe('Paket-Ids eindeutig',new Set(paketIds).size===paketIds.length,paketIds.join(','));
for(const p of I.PAKETE){
 pruefe(`Paket ${p.id}: Id nur a-z`,/^[a-z][a-z0-9-]*$/.test(p.id));
 pruefe(`Paket ${p.id}: Name`,!!p.name);
 pruefe(`Paket ${p.id}: Emoji`,istEmoji(p.emoji),p.emoji);
 pruefe(`Paket ${p.id}: Farbe [2]`,Array.isArray(p.farbe)&&p.farbe.length===2);
 pruefe(`Paket ${p.id}: mindestens 8 Orte`,p.orte.length>=8,p.orte.length);
}

/* ---------- Orte ---------- */
pruefe('mindestens 80 Orte',I.ORTE.length>=80,I.ORTE.length);
const ids=I.ORTE.map(o=>o.id),namen=I.ORTE.map(o=>norm(o.name));
const doppelt=a=>a.filter((x,i)=>a.indexOf(x)!==i);
pruefe('keine doppelten Ort-Ids',doppelt(ids).length===0,doppelt(ids).join(','));
pruefe('keine doppelten Ortsnamen',doppelt(namen).length===0,doppelt(namen).join(','));
for(const o of I.ORTE){
 pruefe(`${o.name}: Emoji`,istEmoji(o.emoji),o.emoji);
 pruefe(`${o.name}: 7–10 Rollen`,Array.isArray(o.rollen)&&o.rollen.length>=7&&o.rollen.length<=10,o.rollen&&o.rollen.length);
 const r=o.rollen.map(norm);
 pruefe(`${o.name}: keine doppelte Rolle`,doppelt(r).length===0,doppelt(r).join(','));
 pruefe(`${o.name}: Rollen nicht leer und kurz`,o.rollen.every(x=>typeof x==='string'&&x.trim().length>1&&x.length<=40),o.rollen.filter(x=>!x||x.length>40).join(' | '));
 pruefe(`${o.name}: Rolle ist nicht der Ortsname`,!r.includes(norm(o.name)));
 pruefe(`${o.name}: Id passt zum Namen`,o.id===I.slug(o.name)&&/^[a-z0-9-]+$/.test(o.id),o.id);
 pruefe(`${o.name}: Paket gesetzt`,paketIds.includes(o.paket));
 pruefe(`${o.name}: über ort(id) auffindbar`,I.ort(o.id)===o);
}

/* ---------- Helfer ---------- */
pruefe('orteVon(alltag) nur Alltag',I.orteVon(['alltag']).every(o=>o.paket==='alltag')&&I.orteVon(['alltag']).length===I.paket('alltag').orte.length);
pruefe('orteVon(leer) = leer',I.orteVon([]).length===0);
pruefe('orteVon(alle) = alle',I.orteVon(paketIds).length===I.ORTE.length);
pruefe('standardPakete nicht leer',I.standardPakete().length>0);
pruefe('slug Umlaute',I.slug('Schützenfest am Fluß')==='schuetzenfest-am-fluss',I.slug('Schützenfest am Fluß'));
pruefe('ort(unbekannt) = null',I.ort('gibtsnicht')===null);

/* ---------- Fragen & Codewörter ---------- */
pruefe('mindestens 40 Beispielfragen',I.FRAGEN.length>=40,I.FRAGEN.length);
pruefe('Fragen eindeutig',doppelt(I.FRAGEN.map(norm)).length===0,doppelt(I.FRAGEN.map(norm)).join(' | '));
pruefe('Fragen enden mit ?',I.FRAGEN.every(f=>f.trim().endsWith('?')),I.FRAGEN.filter(f=>!f.trim().endsWith('?')).join(' | '));
pruefe('mindestens 20 Codewörter',I.CODEWOERTER.length>=20,I.CODEWOERTER.length);
pruefe('Codewörter eindeutig',doppelt(I.CODEWOERTER).length===0);

const rollen=I.ORTE.reduce((s,o)=>s+o.rollen.length,0);
console.log(`${ok} Prüfungen bestanden, ${bad} fehlgeschlagen · ${I.PAKETE.length} Pakete, ${I.ORTE.length} Orte, ${rollen} Rollen, ${I.FRAGEN.length} Fragen, ${I.CODEWOERTER.length} Codewörter`);
process.exit(bad?1:0);
