"use strict";
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const de = (n, d = 0) => n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- Gespeicherter Stand (nur in diesem Browser) ----------
const KEY = "poe2-coach";
const state = { done: {}, focus: null, own: [], runs: [], cells: null, layout: DATA.layouts[0].id };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* leerer Stand */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast("Speichern blockiert. Erlaube lokale Daten im Browser."); }
}
let toastTimer;
function toast(text) {
  const t = $("#toast"); t.textContent = text; t.classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 3000);
}
async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch { prompt("Mit Strg+C kopieren:", text.replace(/\n/g, " / ")); }
}

// ---------- Aufgaben ----------
const allTasks = () => [...DATA.tasks, ...state.own.map(o => ({ ...o, when: "later", steps: [], own: true }))];
const isDone = t => t.steps.length ? t.steps.every((_, i) => state.done[`${t.id}:${i}`]) : !!state.done[t.id];
const count = t => t.steps.filter((_, i) => state.done[`${t.id}:${i}`]).length;
const focusTask = () => {
  const open = allTasks().filter(t => !isDone(t));
  return open.find(t => t.id === state.focus) || open.find(t => t.when === "now") || open[0];
};
const icon = t => DATA.areas[t.area].icon;
function stepsHtml(t) {
  if (!t.steps.length) return `<ul class="steps"><li><label><input type="checkbox" data-done="${esc(t.id)}" ${state.done[t.id] ? "checked" : ""}><span>Erledigt</span></label></li></ul>`;
  return `<ul class="steps">${t.steps.map((s, i) => `<li><label><input type="checkbox" data-done="${esc(t.id)}:${i}" ${state.done[`${t.id}:${i}`] ? "checked" : ""}><span>${esc(s)}</span></label></li>`).join("")}</ul>`;
}
const linkHtml = t => t.link ? `<a class="btn" href="#${t.link}">${esc(PAGES[t.link].name)} öffnen</a>` : "";
const openTasks = new Set();
function taskHtml(t) {
  return `<details class="task ${isDone(t) ? "done" : ""}" data-task="${esc(t.id)}" ${openTasks.has(t.id) ? "open" : ""}><summary><img src="${icon(t)}" alt=""><h3>${esc(t.title)}</h3><span class="dim">${isDone(t) ? "Fertig" : t.steps.length ? `${count(t)} von ${t.steps.length}` : "Offen"}</span></summary>
  <div class="body">${t.why ? `<p>${esc(t.why)}</p>` : ""}${stepsHtml(t)}<div class="row"><button class="btn" data-focus="${esc(t.id)}">Darauf fokussieren</button>${linkHtml(t)}${t.own ? `<button class="btn" data-remove="${esc(t.id)}">Löschen</button>` : ""}</div></div></details>`;
}

const PAGES = {
  today: { name: "Heute", icon: "img/items/divine.webp", render: today },
  tasks: { name: "Alle Aufgaben", icon: "img/medallions/quipolatl.webp", render: tasksPage },
  mercy: { name: "EsstMercy", icon: DATA.areas.mercy.icon, render: mercy },
  huntress: { name: "Huntress", icon: DATA.areas.huntress.icon, render: huntress },
  temple: { name: "Vaal Temple", icon: DATA.areas.temple.icon, render: temple },
  expedition: { name: "Expedition", icon: "img/boons/vorana.webp", render: expedition },
  abyss: { name: "Abyss", icon: "img/atlas/dark-depths.webp", render: abyss },
  mechanics: { name: "Weitere Mechaniken", icon: "img/rooms/vault.webp", render: mechanics },
};

function today() {
  const f = focusTask();
  const rest = allTasks().filter(t => t !== f && t.id !== f?.id && !isDone(t));
  return `<h1>Dein Fokus</h1>
  ${f ? `<section class="focus"><img src="${icon(f)}" alt=""><div><h2>${esc(f.title)}</h2><p>${esc(f.why || "")}</p>${stepsHtml(f)}<div class="row">${linkHtml(f)}</div></div></section>`
      : "<p>Alles erledigt. Trag unter Alle Aufgaben eine neue Idee ein oder frag im Chat nach dem nächsten Ziel.</p>"}
  <h2>Danach</h2>${rest.filter(t => t.when !== "later").map(taskHtml).join("") || "<p>Gerade nichts offen.</p>"}
  <h2>Läuft schon</h2>
  <p>Seit den Upgrades vom 28.12. bist du in 64 Endgame-Gebieten nur <strong class="gain">einmal gestorben</strong>, und zwar im Temple. Davor waren es 221 Tode in gut zwei Wochen, inklusive Kampagne.</p>
  <p class="dim">Inhalte vom ${DATA.updated}</p>`;
}

let filter = "all";
function tasksPage() {
  const list = allTasks().filter(t => filter === "all" || t.area === filter);
  const group = (title, items) => items.length ? `<h2>${title}</h2>${items.map(taskHtml).join("")}` : "";
  const open = list.filter(t => !isDone(t));
  return `<h1>Was willst du optimieren?</h1>
  <div class="row filters">${[["all", "Alles"], ...Object.entries(DATA.areas).map(([k, a]) => [k, a.name])].map(([k, n]) => `<button class="btn" data-filter="${k}" aria-pressed="${filter === k}">${n}</button>`).join("")}</div>
  ${group("Jetzt", open.filter(t => t.when === "now"))}${group("Bald", open.filter(t => t.when === "soon"))}${group("Wenn du mal Zeit hast", open.filter(t => t.when === "later"))}${group("Erledigt", list.filter(isDone))}
  <form class="row add" id="add"><input type="text" name="title" aria-label="Eigene Idee" placeholder="Eigene Idee" maxlength="100" required>
  <select name="area" aria-label="Bereich">${Object.entries(DATA.areas).map(([k, a]) => `<option value="${k}">${a.name}</option>`).join("")}</select><button class="btn main">Hinzufügen</button></form>`;
}

const areaTasks = a => `<h2>Offen</h2>${DATA.tasks.filter(t => t.area === a && !isDone(t)).map(taskHtml).join("") || "<p>Alles erledigt.</p>"}`;
const list = a => `<ul class="plain">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;

function mercy() {
  const m = DATA.mercy;
  return `<h1>EsstMercy</h1><p>Mercenary, Witchhunter, Level 91 (Stand 28.12.). Spielt Permafrost Bolts mit Fragmentation Rounds.</p>
  <h2>Was die Upgrades gebracht haben</h2><div class="scroll"><table><tr><th>Wert</th><th class="num">Vorher</th><th class="num">Jetzt</th><th class="num">Plus</th></tr>
  ${m.stats.map(([n, a, b, u = ""]) => `<tr><td>${n}</td><td class="num">${de(a)}${u && " " + u}</td><td class="num">${de(b)}${u && " " + u}</td><td class="num gain">+${de(b - a)}${u && " " + u}</td></tr>`).join("")}</table></div>
  ${areaTasks("mercy")}
  <div class="cols"><div><h2>Nicht verkaufen</h2>${list(m.keep)}</div><div><h2>Vor jedem Tausch prüfen</h2>${list(m.limits)}</div></div>
  <h2>Beim Spielen</h2>${list(m.rules)}
  <p class="row"><a class="btn" href="https://maxroll.gg/poe2/pob/w8hquv0j" target="_blank" rel="noopener">PoB ansehen</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/permafrost-bolt-witchhunter-build-guide" target="_blank" rel="noopener">Maxroll-Guide</a></p>`;
}

const LEVEL_SETS = [["Akt 1 und 2", 0, 12], ["Danach, mit Begleitern", 12, 17]];
const FIRE_GEAR = [
  ["Radiant Grief", "hast du", "Gibt dir Radiance. Räumt die Gruppen."],
  ["The Searing Touch", "hast du", "100 % increased Ignite Magnitude und über 50 % more Spell Fire Damage."],
  ["Candlemaker", "hast du", "Gloves, ab Level 12. Geben dir einen eigenen Flammenstrahl, dazu 30 bis 50 % increased Fire Damage. Dein Boss-Skill."],
];
function huntress() {
  const item = ([n, slot, lvl, price, why], i) => { const key = `huntress-spear-shopping:${i}`; return `<li class="${state.done[key] ? "got" : ""}"><img src="img/uniques/${slug(n.replace("'", ""))}.png" alt=""><div>
    <label><input type="checkbox" data-done="${key}" ${state.done[key] ? "checked" : ""}><strong>${esc(n)}</strong></label> <span class="dim">${slot}, ab Level ${lvl}</span><br>${esc(why)}</div><span class="num dim">${price}</span></li>`; };
  return `<h1>Huntress</h1><p>Dein Zweitcharakter, Ascendancy Spirit Walker. Ziel fürs Endgame: Bosse, die für dich kämpfen.</p>
  <h2>Jetzt: Lumerius, der Boss von Akt 5</h2><p>In Phase 1 trifft er vor allem mit Physical Damage, in Phase 2 mit Lightning und Fire. Fire Resistance hast du genug. Dir fehlen Lightning Resistance und Life.</p>
  <h3 class="stage">1. Runes, zusammen etwa 10 Exalted</h3><ol class="way">
  <li><strong>Enfolding Dawn (Body Armour):</strong> 2 Sockets mit Artificer's Orbs, dann 2 mal Greater Storm Rune. Zusammen 36 % Lightning Resistance.</li>
  <li><strong>Candlemaker (Gloves):</strong> 1 Socket, dann Greater Body Rune für 75 maximum Life.</li></ol>
  <h3 class="stage">2. Zwei Rare Items</h3><ol class="way">
  <li><strong>Ring</strong> statt des Cracklecreep ohne Intelligence. Filter: maximum Life ab 50, Lightning Resistance ab 25, Cold Resistance ab 20.</li>
  <li><strong>Boots</strong> statt Seven-League Step, denn die haben nur Movement Speed. Filter: Movement Speed ab 25, maximum Life ab 80, Lightning Resistance ab 15, Cold Resistance ab 25. In den Socket kommt noch eine Greater Body Rune.</li></ol>
  <p>Alles andere bleibt. Enfolding Dawn nicht mehr tauschen: Ohne die 100 Spirit gehen deine Begleiter aus. Midnight Braid passt gut zu Lucidity, weil er dir Mana zurückgibt.</p>
  <h3 class="stage">3. Passive Tree: 3 Punkte umsetzen</h3><p>Nimm die beiden Punkte mit 16 Evasion (oben am Start) und Presence Area and Companion Area zurück. Setz sie in 2 mal Damage from Mana und Lucidity. Den Weg dorthin hast du schon. 16 % vom Schaden gehen dann zuerst auf dein Mana.</p>
  <h3 class="stage">4. Gems und Flasks</h3>${list(["Alchemist's Boon (Spirit Gem, 38 Spirit, du hast 52 frei): füllt deine Flasks ständig auf, in Phase 2 besonders wichtig.", "Boar: Minion Mastery gegen Loyalty tauschen. 10 % vom Schaden jedes Treffers gehen auf ihn statt auf dich.", "Life Flask: eine Transcendent Life Flask (ab Level 50) kaufen.", "Thawing Charm gegen einen Dousing Charm (gegen Ignite) tauschen. Den Grounding Charm behalten."])}
  <h3 class="stage">5. Belohnungen aus Akt 5 nachholen</h3>${list(["The Cisterns: 5 % maximum Life. Du warst dort, also prüfen: Die Roach Nests am Wasserrad müssen weg sein, dann mit Elwynian im Hideaway reden und das Vial trinken.", "Den of Pleasure (über Fallen Estates oder The Undercroft): Armando gibt 2 Weapon Set Passive Points. Laut Log warst du noch nicht dort.", "Blighted Crypt (über The Hallowed Tombs): 40 Spirit. Laut Log warst du noch nicht dort. Für Lumerius nicht nötig, kann danach kommen."])}
  <h3 class="stage">6. Der Kampf</h3><ol class="way">
  <li><strong>Phase 1:</strong> vor oder neben ihm bleiben, seine Schläge nach hinten sind stärker. Incinerate nur nach einem großen Schlag halten.</li>
  <li><strong>Phase 2, Beams:</strong> in den Beam hineinrollen, nicht mit ihm mitlaufen.</li>
  <li><strong>Ring of Destruction:</strong> Er ist dabei immun. Nur ausweichen, nicht angreifen.</li>
  <li><strong>"I need time!":</strong> Dein Schutz fällt kurz weg. Aufhören und ausweichen.</li>
  <li>Flasks in Phase 1 sparen.</li></ol>
  <h2>Wann du wieder etwas ändern musst</h2><p><strong>Nächster Check: nach Akt 6, vor deiner ersten Map.</strong> Schick dann deinen PoB-Link. Bis dahin einfach spielen.</p>
  ${list(["Nebenbei: freie Passive-Punkte nach der Liste unten setzen und die Gems von Silverfist und Boar hochleveln, wenn es geht.", "Früher melden, wenn du mehrmals am selben Schaden stirbst oder Bosse plötzlich zäh werden.", "Der große Umbau auf den Minion-Build kommt erst in den Maps, spätestens vor Tier 15."])}
  <h2>Jetzt: Supports für deine Minions</h2>
  <h3 class="stage">Zuerst Attribute umstellen</h3><p>Jeder Support braucht 5 Punkte seines Attributs. Dir fehlen gerade 2 Intelligence, du hast aber 16 Dexterity übrig.</p>
  ${list(["2 Attribut-Punkte von Dexterity auf Intelligence, 1 von Dexterity auf Strength. Danach hast du 37 Strength, 75 Dexterity, 63 Intelligence.", "Lightning Spear mit seinen Supports herausnehmen. Du nutzt ihn nicht, und er kostet Strength.", "Fire Mastery aus Solar Orb herausnehmen, das spart 5 Intelligence."])}
  <h3 class="stage">Bär</h3><p>Minion Mastery und Hulking Minions bleiben drin. Dazu in dieser Reihenfolge:</p><ol class="way">
  <li><strong>Feeding Frenzy II:</strong> 35 % more Damage.</li><li><strong>Pure Brutality:</strong> 30 % more Physical Damage.</li><li><strong>Rapid Attacks II:</strong> 20 % Attack Speed.</li></ol>
  <h3 class="stage">Diretusk Boar</h3><p>Feeding Frenzy II und Rapid Attacks II bleiben drin. Dazu:</p><ol class="way">
  <li><strong>Pure Brutality.</strong> Hat dein Boar einen Modifier mit extra Fire, Cold, Lightning oder Chaos Damage, nimm stattdessen Heavy Swing.</li><li><strong>Heavy Swing</strong> (ab 45 Strength): 35 % more Physical Damage, etwas langsamer.</li><li><strong>Minion Mastery</strong> (ab 65 Intelligence).</li></ol>
  <p>Kein Hulking Minions beim Boar, dafür reicht dein Spirit nicht.</p>
  <h3 class="stage">Raging Spirits</h3><ol class="way">
  <li><strong>Feeding Frenzy II.</strong> Gegner greifen die Spirits nicht direkt an, der Nachteil stört also kaum.</li><li><strong>Rapid Attacks II.</strong></li><li><strong>Fire Attunement</strong> (ab 40 Strength): 25 % extra Fire Damage.</li><li><strong>Elemental Armament II</strong> (ab 50 Strength): 25 % more Elemental Damage.</li><li><strong>Minion Mastery</strong> (ab 70 Intelligence).</li></ol>
  <p>Kein Pure Brutality: Die Spirits machen vor allem Fire Damage. Sie erscheinen bei Incinerate und Solar Orb, nicht bei Radiance. Mit 63 Intelligence kannst du den Gem bis Level 9 nutzen.</p>
  <h3 class="stage">Spirit</h3>${list(["Silverfist etwa 37, Boar etwa 24, Raging Spirits 38. Von 105 bleiben etwa 6.", "Mit Enfolding Dawn hast du 205 Spirit. 52 sind frei, davon gehen 38 an Alchemist's Boon."])}
  <h2>Dein Weg: Feuer und Begleiter</h2><p>Stand: Level 58, vor Lumerius, mit Bär, Silverfist, Diretusk Boar, Radiant Grief und Candlemaker. Resistances und Life brauchst du jetzt.</p>
  <h3 class="stage">Diese drei Teile tragen den Build</h3><ol class="nodes gear">${FIRE_GEAR.map(([n, note, why]) => `<li><img src="img/uniques/${slug(n)}.png" alt=""><div><strong>${esc(n)}</strong><br>${esc(why)}</div><span class="num dim">${note}</span></li>`).join("")}</ol>
  <h2>So tötest du Bosse</h2><ol class="way">
  <li><strong>Solar Orb</strong> neben den Boss setzen. Der Skill steckt in deinem Staff und kostet kein Mana.</li>
  <li><strong>Frost Bomb</strong> dazu. Sie senkt seine Elemental Resistances um 30 bis 50 %.</li>
  <li><strong>Candlemaker's Incinerate</strong> halten. Nach 2 Sekunden macht es seinen vollen Schaden, also möglichst selten abbrechen.</li>
  <li><strong>Großer Angriff?</strong> Loslassen, ausweichen, wieder ran. Der Boss brennt so lange weiter.</li>
  <li><strong>Ab Level 22</strong> vor dem Incinerate noch Elemental Weakness auf den Boss legen (braucht 41 Intelligence).</li></ol>
  <p><strong>Nicht auf den Speer wechseln.</strong> The Searing Touch verdoppelt fast die Wirkung deiner Ignites. Mit Skysliver in der Hand ist dieser Bonus weg.</p>
  <h2>Skills und Supports</h2>${list(["Radiance (5 Plätze): Scouring Flame, Ignite III, Fire Mastery, Fire Attunement, Swift Affliction II.", "Candlemaker's Incinerate (5 Plätze): Searing Flame III, Fire Mastery, Burgeon II, Swift Affliction II, Ignite III. Fertig.", "Frost Bomb: Potent Exposure.", "Bär, Boar und Raging Spirits: siehe ganz oben."])}
  <p><strong>Nicht in Radiance:</strong> Embitter macht aus deinem extra Fire Damage Cold Damage, dein Ignite wird schwächer. Freeze bringt nichts, weil Radiance nur Ignite auslöst.</p>
  <h2>Ignite oder Flammability?</h2>${list(["Ignite Magnitude: wie stark der Gegner brennt. Das willst du.", "Flammability Magnitude: wie leicht ein Hit den Gegner anzündet. Radiance und Incinerate zünden von selbst an, dafür brauchst du sie nicht."])}
  <h2>Passive Tree</h2><p>Schon erledigt: Inspiring Ally, Easy Going, Trusted Kinship, Nature's Bite und beide Jewel Sockets.</p>
  <h3 class="stage">Reihenfolge für freie Punkte</h3><ol class="way">
  <li><strong>Zuerst</strong> Lucidity und die Companion-Gruppe, siehe ganz oben.</li>
  <li><strong>Fast Acting Toxins (9 Punkte).</strong> Deine Ignites wirken 22 % schneller und 10 % stärker. Der Name täuscht, das gilt für alle Damaging Ailments.</li>
  <li><strong>Stopping Power (10 Punkte).</strong> Noch schnellere Ignites, weiter links im Tree. Eher für die Maps.</li></ol>
  <p><strong>Auslassen:</strong> Flammability Magnitude und Fire Penetration. Penetration hilft nur Hits, nicht deinem Ignite.</p>
  <h2>Deine 2 Jewel Sockets</h2><p>Einer liegt direkt neben Harness the Elements (1 Punkt), der andere direkt hinter Easy Going (1 Punkt). In beide kommt am besten ein Emerald.</p>
  ${list(["Companions deal 12 bis 18 % increased Damage: zählt mit Inspiring Ally auch für dich.", "8 bis 12 % increased Magnitude of Ailments you inflict: stärkerer Ignite.", "Damaging Ailments deal damage 4 bis 6 % faster: schnellerer Ignite.", "Ersatz für einen der beiden ersten Werte: 8 bis 12 % increased Elemental Damage."])}
  <p><strong>Ohne Inspiring Ally</strong> nimm einen Sapphire mit Ignite Magnitude, Magnitude of Ailments und Damaging Ailments faster.</p>
  <p><strong>Luxus:</strong> Heart of the Well (Diamond, im Schnitt etwa 0,8 Div) mit Extra Fire Damage und Damage while your Companion is in your Presence. Die Werte sind zufällig, also genau hinschauen.</p>
  <h2>Günstige Items</h2>${list(["Runes, Ring und Boots: siehe ganz oben.", "Byrnabas lohnt sich nicht: Er hat nur Cold oder nur Lightning Resistance, nie beides."])}
  <h2>Deine Begleiter</h2><ol class="way">
  <li><strong>Jetzt:</strong> Bär, Mighty Silverfist und Diretusk Boar. Der Bär zählt nicht zum Companion-Limit.</li>
  <li><strong>Nur ein gezähmter Boss</strong> kann aktiv sein. Neben Silverfist muss es also ein Rare Beast sein.</li>
  <li><strong>Ab Level 52:</strong> Yriel's Fostering (Body Armour, fast nichts) erlaubt zwei Companions ohne Trusted Kinship.</li></ol>
  <h2>Resistances</h2><p>Vor Akt 4 waren es -28 % Cold und -9 % Lightning, jetzt vermutlich je 10 % weniger. Ziel vor den Maps: überall mindestens 60 %, dann weiter Richtung 75 %.</p>
  <h2>Später</h2>${list(["Alle paar Level prüfen, ob dein Radiant Grief mitwächst. Radiance hat bei dir jetzt Level 12 und steigt mit deinem Charakter, bis höchstens Level 17.", "Dritte Trial: Spirit (+10) und Idolatry. Idolatry lohnt sich nur mit Idols in deinen Sockets. The Mórrigan's Balance bringt mit deinem Staff nichts, weil er keinen Weapon Damage hat.", "Spätestens in Tier-15-Maps: Umbau auf einen richtigen Minion-Build. Radiant Grief bringt dich nur schnell dorthin."])}
  ${areaTasks("huntress")}
  <p class="row"><a class="btn" href="https://gamerblurb.com/articles/poe-2-radiant-grief-build-guide-10" target="_blank" rel="noopener">Radiant-Grief-Guide</a><a class="btn" href="https://maxroll.gg/poe2/pob/eyk8xt0j" target="_blank" rel="noopener">Dein PoB</a></p>
  <h1>Alternative: Speer</h1><p>Falls du doch wieder werfen willst: der bisherige Plan mit Speer und Buckler. Deine Begleiter kommen nach und nach dazu.</p><h2>Die Leitlinie</h2><ol class="way">
  <li><strong>Level 1 bis 5.</strong> Explosive Spear in den Gegner werfen und explodieren lassen. Übe an einzelnen Gegnern Parry und danach Disengage.</li>
  <li><strong>Ab Level 6.</strong> Lightning Spear wird dein Skill für Gruppen. Cull The Weak dazu nehmen, das gibt Frenzy Charges für stärkere Würfe.</li>
  <li><strong>Ab Level 10.</strong> Der King in the Mists gibt 30 Spirit. Damit läuft Herald of Thunder.</li>
  <li><strong>Akt 2.</strong> Trial of the Sekhemas machen, Spirit Walker wählen und Wild Protector nehmen. Ab jetzt kämpft ein Bär neben dir.</li>
  <li><strong>Ab Level 22.</strong> Tame Beast ist nutzbar. Rare Beasts kannst du sofort zähmen, Bosse noch nicht.</li>
  <li><strong>Akt 3.</strong> Trial of Chaos machen und The Natural Order nehmen. Dann in den Jungle Ruins Mighty Silverfist zähmen, den großen Gorilla.</li>
  <li><strong>Dritte Trial.</strong> The Mórrigan's Balance gibt Companions 60 % vom Schaden deiner Main-Hand-Waffe. Ein besserer Speer macht ab hier dich und deine Begleiter stärker.</li>
  <li><strong>Vierte Trial.</strong> Vivid Stampede: Beim Laufen sammelst du Wisps, dein nächster Angriff schickt Blitz-Hirsche los.</li>
  <li><strong>Maps.</strong> Auf Zekoa, the Headcrusher umsteigen. Laut Guide steht er in Rupture und Riverside. Dann entscheiden wir, ob du ganz auf Begleiter umstellst.</li></ol>
  <h2>So kämpfst du</h2>${list(["Gruppen: Lightning Spear werfen, angeschlagene Gegner mit Cull The Weak erledigen, weiter werfen.", "Bosse: Parry halten, während der Boss zuschlägt, dann Disengage, dann eine aufgeladene Explosive Spear.", "In großen Gruppen nicht parieren, sondern Abstand halten."])}
  <h2>Uniques zum Leveln</h2><p>Hak ab, was du hast. Alles zusammen kostet etwa 1,5 Div (Preise vom 29.12.).</p>
  <p><strong>Achtung beim Kaufen:</strong> Runeforged und Runemastered Versionen brauchen mindestens Level 38. Du willst die normalen mit niedrigem Required Level.</p>
  ${LEVEL_SETS.map(([h, from, to]) => `<h3 class="stage">${h}</h3><ol class="nodes gear">${DATA.leveling.slice(from, to).map((x, i) => item(x, from + i)).join("")}</ol>`).join("")}
  <p><strong>Finger weg von Tyranny's Grip</strong> zum Leveln: Mit diesem Speer kannst du keine Projectile Attacks nutzen, also weder Lightning Spear noch Explosive Spear.</p>
  <p><strong>Luxus:</strong> The Wanderer (Body Armour, ab Level 1, etwa 6 Div) gibt 20 % mehr Experience. Der Bonus schrumpft alle 5 Level um 1 %. Du brauchst ihn nicht, aber du kannst ihn danach für weitere Charaktere behalten.</p>
  <h2>Worauf du bei Rares achtest</h2>${list(["Speer: flat Physical oder Lightning Damage, Attack Speed und +Level of all Projectile Skills. Findest du einen besseren, sofort wechseln.", "Rüstung: Evasion, Life und Resistances. Auf Boots zählt Movement Speed.", "Aufheben für später: Helmet oder Amulet mit +Level of all Minion Skills.", "Attribute im Blick behalten: Speere brauchen Dexterity und etwas Strength. Tame Beast verlangt schon auf Level 22 41 Dexterity."])}
  <h2>Was Spaß machen könnte</h2>${list(["Beasts sammeln: Tame Beast behält bis zu vier Modifier des Rare Beasts. Such dir eins mit Haste Aura.", "Bosse durchprobieren: Neben Silverfist gehen laut Guide auch die drei Bosse am Ende der Trial of Chaos.", "Blitz-Kombi: Skysliver, Levinstone, Lightning Spear und Herald of Thunder. Damit springen die Blitze durch die ganze Gruppe."])}
  <h2>So zähmst du</h2><p>Tame Beast hüllt das Beast für kurze Zeit in Wisps. Stirbt es in dieser Zeit, sitzt es im Gem und du kannst es rufen. Spar dir den Skill beim Boss also für den Schluss auf. Zum Wechseln lässt du den Gem beim Händler entzaubern.</p>
  <p>Ein gezähmter Boss kann gleichzeitig aktiv sein. Mit <strong>Trusted Kinship</strong> im Passive Tree sind zwei verschiedene Companions möglich.</p>
  <p class="row"><a class="btn" href="https://poe2source.com/build-guides/twister-huntress" target="_blank" rel="noopener">Speer-Guide</a><a class="btn" href="https://rankedboost.com/path-of-exile-2/builds/tame-beast-spirit-walker/" target="_blank" rel="noopener">Begleiter im Endgame</a></p>`;
}

const linkTasks = l => `<h2>Aufgaben</h2>${DATA.tasks.filter(t => t.link === l).map(taskHtml).join("")}`;
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
function treeHtml(k) {
  let sum = 0;
  return DATA.trees[k].map(([head, note, nodes]) => `<h3 class="stage">${esc(head)}</h3><p class="dim">${esc(note)}</p><ol class="nodes">${nodes.map(([n, p, pick, why]) =>
    `<li><img src="img/atlas/${slug(n)}.webp" alt=""><div><strong>${esc(n)}</strong>${pick ? ` <span class="pickopt">${esc(pick)}</span>` : ""}<br>${esc(why)}</div><span class="num dim">${sum += p} Pkt.</span></li>`).join("")}</ol>`).join("");
}
const cap = s => s[0].toUpperCase() + s.slice(1);
function expedition() {
  return `<h1>Expedition</h1><p>Nebenbei mitnehmen, mit einem festen Ziel: die drei Boons, die dir im Passive Tree fehlen.</p>
  <h2>Deine Boons</h2><p>Permanent und ohne Passive Points. Hak ab, was du benutzt hast.</p>
  <div class="boons">${DATA.boons.map(b => { const key = `expedition-boons:${b.step}`; return `<section class="boon ${state.done[key] ? "got" : ""}"><img class="big" src="img/boons/${b.id}.webp" alt=""><div>
    <label><input type="checkbox" data-done="${key}" ${state.done[key] ? "checked" : ""}><h3>${esc(b.name)}</h3></label><p class="gain">${esc(b.gives)}</p><p>${esc(b.why)}</p>
    <ol class="runes" aria-label="Runen in Reihenfolge">${b.runes.split(" ").map(r => `<li><img src="img/runes/${r}.webp" alt="">${cap(r)}</li>`).join("")}</ol></div></section>`; }).join("")}</div>
  <h2>So bekommst du einen Boon</h2><ol class="way">
  <li>Lauf Expeditions ab Area Level 78, also mit einem Waystone ab Tier 14. Grand Expeditions auf den Inseln haben besonders viele Remnants.</li>
  <li>Such einen Verisium Remnant mit <strong>zehn Slots</strong>, bei dem die Power Rune im dritten Slot leuchtet. Die sind selten.</li>
  <li>Wähle am Remnant den Boon aus. Die Runen musst du nicht sammeln. Pro Remnant gibt es nur eine Belohnung.</li>
  <li>Besiege alle neun Wellen. Jede bringt eine Rune mehr, die letzten sind am härtesten.</li>
  <li>Klick auf Shatter Remnant, heb den Boon auf und benutze ihn per Rechtsklick im Inventar.</li></ol>
  <p>Die Bosse Medved, Vorana und Uhtred droppen die Boons nicht. Sie geben dir stattdessen Atlas-Punkte.</p>
  <h2>Atlas-Punkte holen</h2><p>Die Punkte kommen nur von Bossen, laut Guide 6 pro Boss. Die Quest heißt The Grand Expedition und läuft über die Ruins of Kingsmarch.</p><ol class="way">
  <li>Medved, mit Makoru's Logbook.</li><li>Vorana, mit Vorana's Logbook.</li><li>Uhtred, mit Uhtred's Logbook.</li><li>Olroth, mit Olroth's Logbook. Damit ist der Tree voll.</li>
  <li>The Aberration: Shattered Triskelion am Verisium Anvil reparieren und zu Makoru gehen.</li></ol>
  <h2>Atlas-Tree: so skillst du</h2><p>Von oben nach unten. Gold ist die Auswahl im Node, die kannst du jederzeit ändern. Ausgegebene Punkte bekommst du nicht zurück.</p>${treeHtml("expedition")}
  ${linkTasks("expedition")}
  <p class="row"><a class="btn" href="https://allthings.how/path-of-exile-2-medveds-boon/" target="_blank" rel="noopener">Boon-Guide</a><a class="btn" href="https://rankedboost.com/path-of-exile-2/farming/expedition/" target="_blank" rel="noopener">Tree-Guide</a></p>`;
}
function abyss() {
  return `<h1>Abyss</h1><p>Nimm Abysses mit, die auf deinem Weg liegen. Tablets brauchst du dafür nicht.</p>
  <h2>In der Map</h2><ol class="way">
  <li>Töte die Monster an den grünen Rissen, dann schließt sich der Riss und der Pit geht auf.</li>
  <li>Zieh Rares erst an die Risse. Der Pit übernimmt ihre Modifier: mehr Loot, aber härtere Gegner.</li>
  <li>Heb Bones und Omens immer auf.</li>
  <li>Geh nur mit vollem Sorcery Ward in die Abyssal Depths. Dort hat jeder Rare einen Abyssal Modifier, und nach einem Tod kommst du nicht zurück.</li></ol>
  <h2>Atlas-Punkte holen</h2><p>Lauf die Maps an den Fissures rund um den Well of Souls. Der Boss Vessel of Kulemak gibt 3 weitere Punkte pro Sieg.</p>
  <h2>Atlas-Tree: so skillst du</h2><p>Von oben nach unten. Gold ist die Auswahl im Node, die kannst du jederzeit ändern. Ausgegebene Punkte bekommst du nicht zurück.</p>${treeHtml("abyss")}
  <h2>Boss: Vessel of Kulemak</h2><p>Juicy wird er im Kampf selbst: Du belebst ihn wieder und er kommt stärker zurück.</p><ol class="way">
  <li>Kulemak's Invitation besorgen: von Tasgul oder Vandroth in Abyssal Depths ab Area Level 79, oder kaufen. Preis am 29.12.: etwa 3,3 Div.</li>
  <li>Mit der Invitation im Inventar am Well of Souls auf Jump In klicken.</li>
  <li>Nach jedem Sieg entscheiden: Take the Finger beendet den Kampf, Steal a Lich's Power macht Boss und Ring stärker.</li>
  <li>Dreimal Steal a Lich's Power, dann Return the Finger. Erst jetzt können The Master's Reach (etwa 2 %, 40 Div) und Undying Hate (etwa 4 %, 1,6 Div) droppen.</li></ol>
  <p>In der letzten Phase nie auf dem Desecrated Ground stehen: Schaden über Zeit geht am Sorcery Ward vorbei, und dein Life erholt sich dort nicht. Lock die grünen Kugeln in eine Ecke, die du nicht brauchst.</p>
  <p>Beim ersten Mal reicht Take the Finger nach dem ersten Sieg. Ein Ancient Bone und 3 Atlas-Punkte sind dir dann sicher.</p>
  ${linkTasks("abyss")}
  <p class="row"><a class="btn" href="https://rankedboost.com/path-of-exile-2/farming/abyss/" target="_blank" rel="noopener">Tree-Guide</a></p>`;
}

function mechanics() {
  return `<h1>Weitere Mechaniken</h1><p>Vaal Temple, Expedition und Abyss haben schon eigene Seiten. Schreib mir im Chat, welche als Nächstes dran ist, dann bekommt sie auch eine.</p>
  <div class="scroll"><table>${DATA.mechanics.map(([n, t]) => `<tr><td><h3>${n}</h3></td><td>${esc(t)}</td></tr>`).join("")}</table></div>`;
}

// ---------- Temple ----------
const N = 9, ENTRY = 76, TOP = 4; // Eingang unter E9, Atziri über E1
const CODE = Object.fromEntries(Object.entries(DATA.rooms).map(([k, r]) => [r.code, k]));
const NOTIER = ["path", "architect", "access", "vault"];
const label = i => "ABCDEFGHI"[i % N] + (Math.floor(i / N) + 1);
const price = r => PRICES.items[DATA.rooms[r].item];
function parse(text) {
  const tok = text.trim().toUpperCase().split(/[\s/]+/);
  if (tok.length !== N * N) return null;
  const cells = tok.map(t => {
    if (t === "..") return null;
    const m = /^([A-Z]{2})([1-4])?$/.exec(t);
    return m && CODE[m[1]] ? { r: CODE[m[1]], t: +(m[2] || 1) } : undefined;
  });
  return cells.includes(undefined) ? null : cells;
}
const rowsOf = cells => Array.from({ length: N }, (_, y) => cells.slice(y * N, y * N + N).map(c => c ? DATA.rooms[c.r].code + (NOTIER.includes(c.r) ? "" : c.t) : "..").join(" "));
const preset = id => parse((DATA.layouts.find(l => l.id === id) || DATA.layouts[0]).rows.join(" "));
let cells = (state.cells && parse(state.cells)) || preset(state.layout);
let tool = "tier", hint = -1;
const near = i => [i >= N && i - N, i < N * (N - 1) && i + N, i % N > 0 && i - 1, i % N < N - 1 && i + 1].filter(x => x !== false);

function analyse() {
  const prev = new Map(), out = [];
  if (cells[ENTRY]) { prev.set(ENTRY, null); for (const i of prev.keys()) for (const j of near(i)) if (cells[j] && !prev.has(j)) prev.set(j, i); }
  const route = new Set();
  if (prev.has(TOP)) for (let i = TOP; i !== null; i = prev.get(i)) route.add(i);
  const cut = cells.map((c, i) => !!c && !prev.has(i));
  const add = (kind, text, at) => out.push({ kind, text, at });
  if (!cells[ENTRY]) add("fix", `Am Eingang (${label(ENTRY)}) fehlt ein Feld.`, ENTRY);
  else if (!route.size) add("fix", `Der Weg vom Eingang bis zu Atziri (${label(TOP)}) ist unterbrochen.`, TOP);
  if (!cells.some(c => c?.r === "access")) add("idea", "Die Royal Access Chamber fehlt noch. Du bekommst sie nach dem Architect.", TOP);
  else if (cells[TOP]?.r !== "access") add("fix", `Setz die Royal Access Chamber direkt vor Atziri auf ${label(TOP)}.`, TOP);
  const lost = cut.filter(Boolean).length;
  if (lost && cells[ENTRY]) add("fix", `${lost} ${lost === 1 ? "Raum ist" : "Räume sind"} nicht mit dem Eingang verbunden.`, cut.indexOf(true));
  let value = 0;
  cells.forEach((c, i) => {
    if (!c || !DATA.rooms[c.r].item) return;
    const room = DATA.rooms[c.r], n = near(i);
    if (c.t >= 3 && !cut[i]) value += price(c.r)?.div || 0;
    if (route.has(i)) add("fix", `${room.name} auf ${label(i)} liegt auf dem Weg zu Atziri. Zieh sie auf eine Seite.`, i);
    const missing = room.by.filter(b => !n.some(j => cells[j]?.r === b));
    if (missing.length && c.t < 4) {
      const free = n.find(j => !cells[j] && !near(j).some(k => route.has(k)));
      const names = missing.map(b => DATA.rooms[b].name).join(" oder ");
      add("idea", `${room.name} auf ${label(i)}: ${names} daneben kann den Tier erhöhen${free === undefined ? ", aber dort ist kein gutes Feld frei" : `, zum Beispiel auf ${label(free)}`}.`, free ?? i);
    }
    if (n.filter(j => cells[j]).length === 1) add("idea", `${room.name} auf ${label(i)} liegt am Ende der Kette. Häng einen billigen Raum als Puffer dahinter.`, i);
  });
  if (!cells.some(c => c && DATA.rooms[c.r].item)) add("idea", "Noch kein Raum mit Verkaufswert. Eine Smithy neben dem Hauptweg ist der beste Start.", -1);
  return { out, cut, route, value };
}
const roomImg = r => r === "path" ? "" : `<img src="img/rooms/${r}.webp" alt="">`;

function temple() {
  const a = analyse(), cur = DATA.layouts.find(l => l.id === state.layout);
  const sells = Object.entries(DATA.rooms).filter(([k, r]) => r.item && price(k)).sort((x, y) => price(y[0]).div - price(x[0]).div);
  const bad = new Set(a.out.filter(o => o.kind === "fix").map(o => o.at));
  return `<h1>Vaal Temple</h1><p>Der Boss-Rush bleibt die Basis: Run 1 zum Architect, Run 2 zu Atziri. Daneben baust du Räume, deren Items du verkaufen kannst.</p>
  <div class="row"><label for="layout">Layout</label><select id="layout">${DATA.layouts.map(l => `<option value="${l.id}" ${l.id === state.layout ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>
  <button class="btn" data-act="reset">Zurücksetzen</button><button class="btn" data-act="clear">Leeren</button><button class="btn" data-act="copy">Layout kopieren</button><button class="btn" data-act="paste">Layout einfügen</button></div>
  <p class="dim">${esc(cur?.note || "")}</p>
  <div class="planner"><div><div class="temple"><div class="gate"><img src="img/rooms/atziri.webp" alt="">Atziri</div>
  <div class="grid">${cells.map((c, i) => {
    const r = c && DATA.rooms[c.r];
    const cls = !c ? "" : c.r === "path" ? "path" : r.item ? "sell" : "room";
    const name = c ? r.name + (NOTIER.includes(c.r) ? "" : ` Tier ${c.t}`) : "leer";
    return `<button class="cell ${cls} ${bad.has(i) ? "bad" : ""} ${hint === i ? "hint" : ""} ${a.cut[i] ? "cut" : ""}" data-cell="${i}" title="${label(i)}: ${esc(name)}" aria-label="${label(i)}: ${esc(name)}">${c ? roomImg(c.r) + (NOTIER.includes(c.r) ? "" : `<span class="tier">${c.t}</span>`) : ""}</button>`;
  }).join("")}</div><div class="gate">Eingang</div></div>
  <p class="dim">Gold: Raum mit Verkaufswert. Sand: Weg. Rot: Problem. Felder heißen wie beim Schach, A1 ist oben links.</p></div>
  <div><h3>Bauen</h3><div class="palette"><button class="tool" data-tool="tier" aria-pressed="${tool === "tier"}" title="Klick auf einen Raum wechselt den Tier">Tier</button><button class="tool" data-tool="erase" aria-pressed="${tool === "erase"}" title="Feld leeren">Weg&shy;nehmen</button>
  ${Object.entries(DATA.rooms).map(([k, r]) => `<button class="tool" data-tool="${k}" aria-pressed="${tool === k}" title="${esc(r.name)}" aria-label="${esc(r.name)}">${k === "path" ? "Path" : roomImg(k)}</button>`).join("")}</div>
  <p>${toolText()}</p>
  <h3 style="margin-top:26px">Das würde ich ändern</h3>
  <ul class="advice">${a.out.map(o => `<li class="${o.kind}">${o.at >= 0 ? `<button data-hint="${o.at}">${esc(o.text)}</button>` : esc(o.text)}</li>`).join("") || "<li>Passt so. Wichtig ist jetzt nur, die Räume auf Tier 3 zu bringen.</li>"}</ul>
  <p>Items in Räumen ab Tier 3: <strong class="gain">etwa ${de(a.value, 1)} Div</strong>. Bei der Smithy ist der beste Infuser gerechnet.</p></div></div>
  <p class="dim">Die Prüfung nimmt an, dass direkt benachbarte Felder verbunden sind. Verbindlich ist, was die Konsole im Spiel anzeigt. Die Position des Architect ist nur ein Beispiel.</p>

  <h2>Räume mit Verkaufswert</h2><div class="scroll"><table><tr><th>Raum ab Tier 3</th><th>Item</th><th class="num">Preis</th><th>Kann hochstufen</th></tr>
  ${sells.map(([k, r]) => `<tr><td>${roomImg(k)}${r.name}</td><td><img src="img/items/${r.item}.webp" alt="">${esc(price(k).name)}${["corruption", "sacrificial", "thaumaturge"].includes(k) ? " (im Spiel prüfen)" : ""}</td><td class="num gain">${de(price(k).div, 2)} Div</td><td>${r.by.map(b => DATA.rooms[b].name).join(", ") || "Raum opfern oder Medallion"}</td></tr>`).join("")}</table></div>
  <p class="dim">poe.ninja, ${PRICES.date}. Bei „im Spiel prüfen“ ist das Item aus den Effekttexten abgeleitet.</p>

  <h2>Dein Vergleich</h2><p>Trag jeden Zyklus ein: beide Runs plus die Maps für die Beacons. Atziri's Communion nicht mitzählen, sonst verzerrt ein Glückstreffer alles.</p>
  ${runsHtml()}
  <form class="row add" id="run"><select name="kind" aria-label="Variante"><option value="rush">Nur Rush</option><option value="chain">Mit Kette</option></select>
  <input type="number" name="min" min="1" step="1" required placeholder="Minuten" aria-label="Minuten"><input type="number" name="div" min="0" step="0.1" required placeholder="Div" aria-label="Erlös in Div"><button class="btn main">Zyklus eintragen</button>
  ${state.runs.length ? '<button type="button" class="btn" data-act="undo">Letzten löschen</button>' : ""}</form>

  <h2>Medallions</h2><div class="cols">${DATA.medallions.map(([k, n, t]) => `<div class="med"><img src="img/medallions/${k}.webp" alt=""><div><strong>${esc(n)}</strong><br>${esc(t)}</div></div>`).join("")}</div>
  <h2>Nicht vergessen</h2>${list(["Architect und Atziri nie im selben Run töten. Beide zerstören zusätzlich Räume.", "Atziri's Medallion nach dem Kampf aufheben, sonst bleibt der Vault zu.", "Ein benutztes Gerät ab Tier 3 kostet dich den Raum. Nimm das Item mit, sobald es geht.", "Alle Karten ausspielen. Was auf der Hand bleibt, verfällt beim Start."])}
  ${areaTasks("temple")}`;
}
function toolText() {
  if (tool === "tier") return "Klick auf einen Raum, um den Tier zu wechseln.";
  if (tool === "erase") return "Klick auf ein Feld, um es zu leeren.";
  const r = DATA.rooms[tool];
  return `<strong>${esc(r.name)}</strong>: auf ein Feld klicken zum Setzen.${r.by?.length ? ` Hochgestuft durch ${r.by.map(b => DATA.rooms[b].name).join(", ")}.` : ""}${r.note ? ` ${esc(r.note)}.` : ""}`;
}
function runsHtml() {
  const row = (k, n) => {
    const r = state.runs.filter(x => x.kind === k), m = r.reduce((s, x) => s + x.min, 0), d = r.reduce((s, x) => s + x.div, 0);
    return `<tr><td>${n}</td><td class="num">${r.length} von 5</td><td class="num">${r.length ? de(d / r.length, 1) + " Div" : "–"}</td><td class="num gain">${m ? de(d / m * 60, 1) + " Div" : "–"}</td></tr>`;
  };
  return `<div class="scroll"><table><tr><th>Variante</th><th class="num">Zyklen</th><th class="num">Pro Zyklus</th><th class="num">Pro Stunde</th></tr>${row("rush", "Nur Rush")}${row("chain", "Mit Kette")}</table></div>`;
}
const storeCells = () => { state.cells = rowsOf(cells).join(" "); save(); };

// ---------- Anzeige und Eingaben ----------
const page = () => PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "today";
function render() {
  const p = page();
  $("#nav").innerHTML = Object.entries(PAGES).map(([k, v]) => `<a href="#${k}" ${k === p ? 'aria-current="page"' : ""}><img src="${v.icon}" alt="">${v.name}</a>`).join("");
  const a = document.activeElement?.dataset || {};
  const key = Object.keys(a)[0], val = a[key];
  $("#main").innerHTML = PAGES[p].render();
  document.title = `${PAGES[p].name} | PoE2 Coach`;
  if (key) [...$("#main").querySelectorAll(`[data-${key}]`)].find(e => e.dataset[key] === val)?.focus({ preventScroll: true });
}
addEventListener("hashchange", () => { hint = -1; render(); scrollTo(0, 0); $("#main").focus({ preventScroll: true }); });
document.addEventListener("toggle", e => {
  const id = e.target.dataset?.task; if (id) openTasks[e.target.open ? "add" : "delete"](id);
}, true);
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.done) { state.done[t.dataset.done] = t.checked; save(); render(); }
  if (t.id === "layout") { state.layout = t.value; cells = preset(t.value); hint = -1; storeCells(); render(); }
});
document.addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.target);
  if (e.target.id === "add") {
    const title = f.get("title").trim(); if (!title) return;
    state.own.push({ id: "own-" + Date.now(), title, area: f.get("area") }); toast("Hinzugefügt");
  }
  if (e.target.id === "run") { state.runs.push({ kind: f.get("kind"), min: +f.get("min"), div: +f.get("div") }); toast("Zyklus eingetragen"); }
  save(); render();
});
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (b.id === "copy-state") return copy(report(), "Kopiert. Jetzt im Chat einfügen.");
  if (d.focus) { state.focus = d.focus; save(); toast("Neuer Fokus gesetzt"); if (page() === "today") { render(); scrollTo(0, 0); } else location.hash = "today"; }
  else if (d.remove) { state.own = state.own.filter(o => o.id !== d.remove); save(); render(); }
  else if (d.filter) { filter = d.filter; render(); }
  else if (d.tool) { tool = d.tool; render(); }
  else if (d.hint) { hint = +d.hint; render(); }
  else if (d.cell) {
    const i = +d.cell, c = cells[i]; hint = -1;
    if (tool === "erase") cells[i] = null;
    else if (tool === "tier") { if (c && !NOTIER.includes(c.r)) c.t = c.t % 4 + 1; }
    else cells[i] = { r: tool, t: 1 };
    storeCells(); render();
  }
  else if (d.act === "reset") { cells = preset(state.layout); storeCells(); render(); }
  else if (d.act === "clear") { cells = Array(N * N).fill(null); storeCells(); render(); }
  else if (d.act === "copy") copy(rowsOf(cells).join(" / "), "Layout kopiert");
  else if (d.act === "paste") {
    const text = prompt("Layout hier einfügen:"); if (!text) return;
    const c = parse(text); if (!c) return toast("Das ist kein vollständiges Layout. Kopiere alle 9 Zeilen.");
    cells = c; storeCells(); render();
  }
  else if (d.act === "undo") { state.runs.pop(); save(); render(); }
});
function report() {
  const f = focusTask();
  return ["Mein Stand von der Coach-Seite", `Fokus: ${f ? f.title : "nichts offen"}`, "",
    ...allTasks().map(t => `[${isDone(t) ? "x" : " "}] ${t.title}${t.steps.length ? ` (${count(t)}/${t.steps.length})` : ""}${t.own ? " (eigene Idee)" : ""}`), "",
    "Temple-Layout (oben Atziri, unten Eingang):", ...rowsOf(cells), "",
    "Zyklen: " + (state.runs.map(r => `${r.kind === "rush" ? "Rush" : "Kette"} ${r.min} min ${r.div} Div`).join("; ") || "keine")].join("\n");
}
render();
