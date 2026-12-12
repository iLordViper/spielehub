/* ==========================================================================
   SPIELE-HUB · SPIELELISTE (games.js)
   --------------------------------------------------------------------------
   Jedes Spiel im Hub ist hier EIN Eintrag. Der Hub baut daraus automatisch:
   die Spielkachel auf der Startseite, den Reiter in der Rangliste und die
   Werte auf der Profilseite.

   Felder eines Eintrags:
     id        Kurzname, nur Kleinbuchstaben/Ziffern/Bindestrich. Gleich dem Ordnernamen.
     name      Anzeigename.
     emoji     Symbol auf der Kachel.
     pfad      Ordner relativ zum Hub, mit Schrägstrich am Ende, z. B. 'brainclash/'.
     status    'live'  = spielbar
               'bald'  = Kachel wird als „kommt bald“ gezeigt, nicht anklickbar.
     kurz      Ein Satz, was man dort macht.
     tags      2–4 kurze Stichworte für die Kachel.
     farbe     [Verlauf-Start, Verlauf-Ende, Schattenfarbe] der Kachel.
     dunkleSchrift  true, wenn die Kachel hell ist (wie Gold) und dunkle Schrift braucht.
     spielstand  true = das Spiel speichert seine Werte in einem eigenen Dokument
               spielstand/{id}/spieler/{uid} (so sollen ALLE neuen Spiele es machen).
               Der Hub liest diese Dokumente dann automatisch mit.
               Brainclash ist die Ausnahme: Es schreibt seine Werte direkt ins Profil.
     punkte(p, s) Funktion: Wie viele Punkte hat der Spieler in diesem Spiel?
               p = gemeinsames Profil, s = eigener Spielstand dieses Spiels ({} wenn keiner).
               Zählt für die Gesamtpunkte, das Hub-Level und die Rangliste.
     werte(p, s)  Funktion: Liste [Wert, Beschriftung] für die Profilseite (3 oder 6 Stück).
     muenzen(p, s) Funktion: Münzen, die der Spieler in diesem Spiel verdient hat (optional).
     siege(p, s)   Funktion: Siege in diesem Spiel (optional, für Hub-Erfolge).
     live      true = hat Live-Partien unter partien/{id}/liste (Herausforderungen im Hub).

   Warum eigene Spielstand-Dokumente? Brainclash speichert beim Sichern immer
   sein ganzes Profil-Dokument neu. Würde ein anderes Spiel seine Werte auch
   ins Profil schreiben, könnte Brainclash sie mit einem alten Stand überschreiben.

   So fügst du ein Spiel hinzu: siehe docs/spiel-hinzufuegen.md
   ========================================================================== */
const GAMES=[
 {
  id:'brainclash',
  name:'Brainclash',
  emoji:'🧠',
  pfad:'brainclash/',
  status:'live',
  kurz:'Quiz-Duelle gegen Freunde, Live-Duell, Party mit bis zu 8 Leuten und Schätzfragen.',
  tags:['⚔️ Duelle','⚡ Live','🎉 Party','🔢 1×1'],
  farbe:['#FF6B57','#E2365A','#8F1C33'],
  /* Brainclash speichert seine Werte direkt im Profil (points, wins, …). */
  punkte:p=>p.points||0,
  muenzen:p=>p.muenzen||0,
  siege:p=>p.wins||0,
  werte:p=>[
   [fmt(p.points),'Punkte'],
   [p.wins||0,'Siege'],
   [(p.answered?Math.round(100*(p.correct||0)/p.answered):0)+' %','Treffer'],
   [p.bestTower||0,'Beste Etage'],
   [fmt(p.bestMath),'Rechnen'],
   [p.losses||0,'Niederlagen']
  ]
 },
 {
  id:'wuerfelclash',
  name:'Würfelclash',
  emoji:'🎲',
  pfad:'wuerfelclash/',
  status:'live',
  kurz:'Würfeln nach den Original-Kniffel-Regeln mit 3D-Würfeln. Live gegen Freunde, gegen den Bot oder am Tisch.',
  tags:['⚡ Live-Duell','🤖 Bot','🛋️ Am Tisch','💡 Tipps'],
  farbe:['#22C98A','#11865E','#0A4F37'],
  spielstand:true,
  /* live: true = das Spiel hat Live-Partien unter partien/{id}/liste.
     Der Hub zeigt dann Herausforderungen an dich auf der Startseite. */
  live:true,
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[fmt(s.rekord),'Rekord'],[s.spiele||0,'Spiele'],[s.fuenfer||0,'Fünferpasch'],[s.niederlagen||0,'Niederlagen']]
 },
 {
  id:'kritzelclash',
  name:'Kritzelclash',
  emoji:'🎨',
  pfad:'kritzelclash/',
  status:'live',
  kurz:'Einer malt, alle raten. 2–8 Freunde, live im Chat, mit Hinweisen und „knapp daneben“.',
  tags:['🎨 Malen','💬 Raten','👥 2–8','⚡ Live'],
  farbe:['#FF7AC0','#9B3BD1','#5A1A7A'],
  spielstand:true,
  live:true,
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[s.spiele||0,'Partien'],[s.erraten||0,'Erraten'],[s.gemalt||0,'Gemalt'],[fmt(s.bestePunkte),'Bestes Spiel']]
 },
 {
  id:'puttclash',
  name:'Puttclash',
  emoji:'⛳',
  pfad:'puttclash/',
  status:'live',
  kurz:'Minigolf auf 6 Plätzen mit 36 Bahnen. Solo oder reihum mit bis zu 8 Freunden – mit Mühlen, Teleportern, Eis und Lava.',
  tags:['⛳ 36 Bahnen','👥 2–8','⚡ Live','🏆 Rekorde'],
  farbe:['#3DDC97','#178A5A','#0A4F37'],
  spielstand:true,
  live:true,
  /* beste = {platzId: wenigste Schläge}; plaetzeFertig = {platzId:true} */
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[s.runden||0,'Runden'],[s.holeInOne||0,'Hole-in-One'],[s.bahnen||0,'Bahnen'],[Object.keys(s.plaetzeFertig||{}).length,'Plätze']]
 },
 /* ---- Partyspiele (1.4.0) – gemeinsamer Bauplan: docs/partyspiele-bauplan.md ---- */
 {
  id:'agentenclash',
  name:'Agentenclash',
  emoji:'🕵️',
  pfad:'agentenclash/',
  status:'live',
  kurz:'Alle kennen den geheimen Ort – nur der Agent nicht. Fragt euch am Tisch aus und enttarnt ihn, bevor er den Ort errät.',
  tags:['🎉 Party','👥 3–16','📱 Ein Handy','⚡ Live'],
  farbe:['#4A5568','#1F2A44','#0B1222'],
  spielstand:true,
  live:true,
  /* alsAgent = Runden als Agent, agentSiege = davon gewonnen, enttarnt = Agenten mit enttarnt */
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[s.spiele||0,'Partien'],[s.alsAgent||0,'Als Agent'],[s.agentSiege||0,'Agent gewonnen'],[s.enttarnt||0,'Enttarnt']]
 },
 {
  id:'nachtclash',
  name:'Nachtclash',
  emoji:'🐺',
  pfad:'nachtclash/',
  status:'live',
  kurz:'Werwölfe im Dorf! Das Handy ist der Spielleiter, mit Sprachansage, Hexe, Seherin, Jäger und Amor. Für 5–16 Leute.',
  tags:['🌙 Werwolf','👥 5–16','🎙️ Erzähler','⚡ Live'],
  farbe:['#5A4FCF','#2B2170','#140F3A'],
  spielstand:true,
  live:true,
  /* alsWolf = Partien als Werwolf, wolfSiege/dorfSiege = Siege je Seite, ueberlebt = bis zum Ende überlebt */
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[s.spiele||0,'Partien'],[s.alsWolf||0,'Als Werwolf'],[s.wolfSiege||0,'Wolfssiege'],[s.ueberlebt||0,'Überlebt']]
 },
 {
  id:'schaetzclash',
  name:'Schätzclash',
  emoji:'📏',
  pfad:'schaetzclash/',
  status:'live',
  kurz:'Wie viele Knochen hat ein Mensch? Alle schätzen verdeckt, dann wird auf die beste Schätzung gewettet.',
  tags:['🔢 Schätzen','🎲 Wetten','👥 2–16','⚡ Live'],
  farbe:['#FFB020','#F06A00','#8A3A00'],
  spielstand:true,
  live:true,
  /* volltreffer = höchstens 2 % daneben, fragen = beantwortet, rekord = bestes Solo-Training */
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[s.spiele||0,'Partien'],[s.volltreffer||0,'Volltreffer'],[fmt(s.fragen),'Fragen'],[fmt(s.rekord),'Solo-Rekord']]
 },
 /* ---- Partyclash (1.5.0) – Party-Brettspiel ab 18, Doku: docs/partyclash.md ---- */
 {
  id:'partyclash',
  name:'Partyclash',
  emoji:'🏝️',
  pfad:'partyclash/',
  status:'live',
  kurz:'Das Party-Brettspiel ab 18: würfeln, Pokale jagen, nach jeder Runde ein Minispiel – und die Gewinner verteilen Schlucke.',
  tags:['🍻 Ab 18','👥 2–10','🎮 Minispiele','⚡ Live'],
  farbe:['#FF3EA5','#7A3BFF','#3B1180'],
  spielstand:true,
  live:true,
  /* pokale = gesammelte Pokale, schluckeVerteilt = an andere verteilt, minispielSiege = gewonnene Minispiele */
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[s.spiele||0,'Partien'],[s.pokale||0,'Pokale'],[s.minispielSiege||0,'Minispiel-Siege'],[fmt(s.schluckeVerteilt),'Verteilt']]
 }
 /* ---- Casinoclash (1.6.0) – Casino-Trinkspiel ab 18, Doku: docs/casinoclash.md ---- */
 ,{
  id:'casinoclash',
  name:'Casinoclash',
  emoji:'🎰',
  pfad:'casinoclash/',
  status:'live',
  kurz:'Das Casino-Trinkspiel ab 18: als Figur durchs Casino laufen, Automaten, Blackjack, Roulette und Kugelfall – nach jeder Runde Schlucke im Laden kaufen und verteilen.',
  tags:['🍻 Ab 18','👥 2–10','🎰 Casino','⚡ Live'],
  farbe:['#FFC53D','#B8186E','#3A0A4F'],
  spielstand:true,
  live:true,
  /* jackpots = geknackte Jackpots, rekordChips = bester Endstand, schluckeVerteilt = an andere verteilt */
  punkte:(p,s)=>s.punkte||0,
  muenzen:(p,s)=>s.muenzen||0,
  siege:(p,s)=>s.siege||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.siege||0,'Siege'],[s.spiele||0,'Abende'],[s.jackpots||0,'Jackpots'],[fmt(s.rekordChips),'Rekord-Chips'],[fmt(s.schluckeVerteilt),'Verteilt']]
 }
 /* Nächstes Spiel hier anhängen, z. B.:
 ,{
  id:'wortjagd', name:'Wortjagd', emoji:'🔤', pfad:'wortjagd/', status:'bald',
  kurz:'Finde in 60 Sekunden so viele Wörter wie möglich.',
  tags:['⏱️ 60 Sek.','👥 Rangliste'],
  farbe:['#3D8BFF','#2753C9','#162F7A'],
  spielstand:true,
  punkte:(p,s)=>s.punkte||0,
  werte:(p,s)=>[[fmt(s.punkte),'Punkte'],[s.runden||0,'Runden'],[s.rekord||0,'Rekord']]
 }
 */
];
const GAME=Object.fromEntries(GAMES.map(g=>[g.id,g]));
/* STAND[spielId][uid] = eigener Spielstand (füllt der Hub beim Start). */
const STAND={};
const standOf=(g,uid)=>(STAND[g.id]&&STAND[g.id][uid])||{};
const gamePoints=(g,p,uid)=>Number(g.punkte(p||{},standOf(g,uid)))||0;
/* Gesamtpunkte eines Spielers über alle Spiele. */
const totalPoints=(p,uid)=>GAMES.reduce((s,g)=>s+gamePoints(g,p,uid),0);
/* Münzen (Hub-Währung) über alle Spiele. Jedes Spiel sagt mit muenzen(p,s), wie viele es vergeben hat.
   Regel überall gleich: nur für Duelle gegen Freunde, Sieg 5, sonst 1. */
const totalMuenzen=(p,uid)=>GAMES.reduce((s,g)=>s+(g.muenzen?Number(g.muenzen(p||{},standOf(g,uid)))||0:0),0);
/* Siege über alle Spiele (für Erfolge). */
const totalSiege=(p,uid)=>GAMES.reduce((s,g)=>s+(g.siege?Number(g.siege(p||{},standOf(g,uid)))||0:0),0);
