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
const allTasks = () => [...DATA.tasks.filter(t => !t.old), ...state.own.map(o => ({ ...o, when: "later", steps: [], own: true }))];
const isDone = t => t.done || (t.steps.length ? t.steps.every((_, i) => state.done[`${t.id}:${i}`]) : !!state.done[t.id]);
const count = t => t.steps.filter((_, i) => state.done[`${t.id}:${i}`]).length;
const focusTask = () => {
  const open = allTasks().filter(t => !isDone(t));
  return open.find(t => t.id === state.focus) || open.find(t => t.when === "now") || open[0];
};
const icon = t => DATA.areas[t.area].icon;
function stepsHtml(t) {
  if (!t.steps.length) return `<ul class="steps"><li><label><input type="checkbox" data-done="${esc(t.id)}" ${state.done[t.id] ? "checked" : ""}><span>Erledigt</span></label></li></ul>`;
  return `<ul class="steps">${t.steps.map((s, i) => `<li><label><input type="checkbox" data-done="${esc(t.id)}:${i}" ${t.done || state.done[`${t.id}:${i}`] ? "checked" : ""}><span>${esc(s)}</span></label></li>`).join("")}</ul>`;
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
  minions: { name: "Minion-Zoo", icon: "img/uniques/treefingers.png", render: minions },
  temple: { name: "Vaal Temple", icon: DATA.areas.temple.icon, render: temple },
  expedition: { name: "Expedition", icon: "img/boons/vorana.webp", render: expedition },
  abyss: { name: "Abyss", icon: "img/atlas/dark-depths.webp", render: abyss },
  delirium: { name: "Delirium", icon: "img/atlas/the-mirrors-the-mirrors.webp", render: delirium },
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

const areaTasks = a => `<h2>Offen</h2>${DATA.tasks.filter(t => !t.old && t.area === a && !isDone(t)).map(taskHtml).join("") || "<p>Alles erledigt.</p>"}`;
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
  <p><strong>Du bist Level 91 und spielst Tier-16-Maps.</strong> Dein Zoo läuft jetzt ohne Pain Offering, dafür mit Wolf Pack, Haste Aura, Extra Physical Damage Aura und All Damage Shocks. Das Team bleibt so. Gems und Tree sind fertig. Der Ring mit Minions Break Armour und Carved Majesty sind drin. Als Nächstes: drei starke Jewels, dann der Helmet.</p><p class="row"><a class="btn main" href="#minions">Minion-Zoo öffnen</a></p>${areaTasks("huntress")}<h2>Archiv</h2><details><summary>Kampagne und Feuer-Build (nicht mehr aktuell)</summary><h2>Lumerius, der Boss von Akt 5</h2><p>Du bist bereit: 1201 Life, 75 % Fire und Lightning Resistance. Setz vorher noch deine 10 Punkte.</p>
  <h3 class="stage">Deine 10 Passive-Punkte</h3><ol class="way">
  <li><strong>Staunching (2 Punkte).</strong> Erst Life Flask Recovery, dann Staunching. Deine Life Flask füllt sich ständig von selbst auf, dazu 10 Strength.</li>
  <li><strong>Companion-Gruppe (7 Punkte).</strong> 3 Attribut-Punkte, alle auf Strength. Dann 4 mal Companion Damage. Mit Inspiring Ally zählt das auch für dich.</li>
  <li><strong>Nourishing Ally (1 Punkt).</strong> Direkt daneben: 20 % mehr Life für die Begleiter und 20 % increased Life Recovery Rate für dich.</li></ol>
  <h3 class="stage">Danach passen neue Supports</h3><p>Mit den Punkten hast du 62 Strength.</p>${list(["Bär: Pure Brutality und Rapid Attacks II.", "Raging Spirits: Feeding Frenzy II, Fire Attunement, Elemental Armament II, Minion Mastery, in dieser Reihenfolge."])}
  <h3 class="stage">Der Kampf</h3><ol class="way">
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
  <h2>Dein Weg: Feuer und Begleiter</h2><p>Stand: Level 59, vor Lumerius, mit Bär, Silverfist, Diretusk Boar, Radiant Grief und Candlemaker. Resistances und Life brauchst du jetzt.</p>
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
  <li><strong>Zuerst</strong> die 10 Punkte ganz oben.</li>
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
  <p class="row"><a class="btn" href="https://gamerblurb.com/articles/poe-2-radiant-grief-build-guide-10" target="_blank" rel="noopener">Radiant-Grief-Guide</a><a class="btn" href="https://maxroll.gg/poe2/pob/85kb4v0j" target="_blank" rel="noopener">Dein PoB</a></p>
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
  <p class="row"><a class="btn" href="https://poe2source.com/build-guides/twister-huntress" target="_blank" rel="noopener">Speer-Guide</a><a class="btn" href="https://rankedboost.com/path-of-exile-2/builds/tame-beast-spirit-walker/" target="_blank" rel="noopener">Begleiter im Endgame</a></p></details>`;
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

function delirium() {
  const node = ([n, why], pick) => `<li><img src="img/atlas/${slug(n)}.webp" alt=""><div><strong>${esc(n)}</strong>${pick ? ` <span class="pickopt">${esc(pick)}</span>` : ""}<br>${esc(why)}</div><span></span></li>`;
  return `<h1>Delirium</h1><p>Du läufst durch einen Spiegel, und ein Nebelring rollt durch die Map. <strong>Solange du im Fog bleibst, kommen mehr und stärkere Monster, und es droppt mehr.</strong> Verlässt du ihn, ist es vorbei.</p>
  <h2>Was du skillen sollst</h2><p>Es gibt nur <strong>eine feste Auswahl</strong> im ganzen Tree, und die kannst du jederzeit ändern:</p>
  <ul class="nodes">${node(["Recurring Nightmares", "Mehr Maps mit Fog auf dem Atlas heißt mehr Maps zum Farmen. Die andere Option gibt 30 % mehr Deliriousness: erst nehmen, wenn sich der Fog für dich zu leicht anfühlt."], "Delirium Fog spreads to +4 additional Maps")}</ul>
  <p>Dazu wählst du <strong>in jedem Simulacrum</strong> zwischen den Waves einen Shard. Er gilt für alle restlichen Waves:</p>
  <div class="scroll"><table><tr><th>Shard</th><th>Was er macht</th><th>Für dich</th></tr>
  <tr><td><strong>Pure Emotions</strong></td><td>mehr Monster-Packs</td><td><strong class="gain">Standard.</strong> Mehr Loot, und Packs liegen deinem Zoo</td></tr>
  <tr><td>Apex Predators</td><td>ein zusätzlicher Boss in jeder Wave</td><td>erst, wenn Bosse im Fog schnell sterben</td></tr>
  <tr><td>Escalating Threats</td><td>ein weiterer Modifier, mehr Gefahr und mehr Belohnung</td><td>nur in späten Waves, wenn alles sicher läuft</td></tr></table></div>
  <details><summary>Alle anderen Nodes: einfach nehmen, keine Auswahl</summary><ul class="nodes">${DATA.deliriumNodes.map(n => node(n)).join("")}</ul></details>
  <p>Wird es dir zu schwer, lass <strong>These demons are all your own...</strong> und <strong>Get out of my head!</strong> bis zum Schluss liegen. Ausgegebene Punkte bekommst du nicht zurück.</p>

  <p><strong>Punkte nicht vergessen:</strong> Neben den Maps und dem Boss geben dir vier Deranging Books of Knowledge je 2 Delirium-Punkte. Das erste kommt aus der Quest The Shadow Trickster, die anderen drei aus der optionalen Quest Delirium Atlas Skill Books.</p>

  <h2>Warum es sich lohnt</h2><ul class="plain">
  <li><strong>Simulacrum Splinters:</strong> 300 Stück ergeben ein Simulacrum, das sind etwa 11 Div. Sie verkaufen sich auch einzeln gut.</li>
  <li><strong>Liquid Emotions:</strong> Für Amulet-Anoints und Jewels gesucht.</li>
  <li><strong>Einfach mehr Monster:</strong> Deliriousness verbessert alle Drops der Map.</li>
  <li><strong>Passt zu deinem Zoo:</strong> Deine Begleiter töten Packs, während du mit dem Fog weiterläufst.</li></ul>
  <div class="scroll"><table><tr><th>Drop</th><th class="num">Preis am 1.1.</th></tr>
  <tr><td>Simulacrum</td><td class="num">11,8 Div</td></tr><tr><td>Potent Liquid Ferocity</td><td class="num">4,0 Div</td></tr><tr><td>Raven's Reflection (Zugang zum Boss)</td><td class="num">3,3 Div</td></tr><tr><td>Concentrated Liquid Isolation</td><td class="num">3,2 Div</td></tr><tr><td>Concentrated Liquid Suffering</td><td class="num">1,0 Div</td></tr><tr><td>Concentrated Liquid Fear</td><td class="num">0,3 Div</td></tr><tr><td>300 Simulacrum Splinters</td><td class="num">11,1 Div</td></tr></table></div>
  <p>Ire, Guilt, Greed und Envy sind fast wertlos. Drei gleiche Emotions kannst du zur nächsten Stufe kombinieren, vorher Preise vergleichen.</p>

  <h2>So läufst du eine Map</h2><ol class="way">
  <li><strong>Spiegel dazuholen:</strong> Ein Delirium Tablet bringt ihn sicher in die Map. In Maps, die auf dem Atlas im Fog liegen, brauchst du keinen.</li>
  <li><strong>Erst durchlaufen, wenn du bereit bist.</strong> Der Fog rollt sofort los.</li>
  <li><strong>Mit dem Fog Richtung Map Boss laufen.</strong> Nicht umdrehen, auch nicht für übrig gebliebene Monster.</li>
  <li><strong>Nah an Fracturing Mirrors vorbei.</strong> Sie zerbrechen und bringen zusätzliche Monster.</li>
  <li><strong>Shards nach Farbe auslösen</strong> (Tabelle unten). Was du nicht berührst, bringt nichts.</li>
  <li><strong>Voltaic Mark auf Rares und Bosse,</strong> bei Packs brauchst du es nicht.</li>
  <li><strong>Map Boss im Fog töten.</strong> Das zählt für deine Delirium-Punkte und kann einen Grand Mirror auf einer Map in der Nähe bringen.</li></ol>
  <div class="scroll"><table><tr><th>Shard</th><th>Was passiert</th><th>Auslösen?</th></tr>
  <tr><td><strong>Purple</strong></td><td>stärkere Delirium-Monster, mehr Loot</td><td>ja, außer der Fog tut dir schon weh</td></tr>
  <tr><td><strong>Orange</strong></td><td>ein Delirium-Boss kommt</td><td>ja, mit vollem Life. Bosse droppen die meisten Splinters</td></tr>
  <tr><td><strong>Red</strong></td><td>Portal in The Loathsome Mire</td><td>ja. Folge dem Blut zum Amulet, nicht alles töten</td></tr></table></div>
  <p><strong>Achtung:</strong> Je weiter du vom Spiegel weg bist, desto zäher werden die Monster. Mehr Deliriousness heißt auch mehr Damage gegen dich. Steigere dich langsam.</p>

  <h2>Tablets</h2><p>Gute Zeilen auf Delirium Tablets, das Beste zuerst:</p><ol class="way">
  <li>increased Stack size of Simulacrum Splinters found in Map (bis 30 %), sobald du den Splinter-Node hast</li>
  <li>Delirium Fog in Map spawns increased Fracturing Mirrors (bis 30 %)</li>
  <li>Delirium Fog in Map dissipates slower (bis 30 %)</li>
  <li>Slaying Rare Monsters in Map pauses the Delirium Mirror Timer (3 bis 5 Sekunden)</li></ol>
  <p><strong>Erst mal weglassen:</strong> increased Deliriousness to Players. Das macht nur die Monster härter, solange du noch lernst. Splinters brauchen Area Level 75, deine Tier-16-Maps reichen also locker.</p>

  <h2>Vom Grand Mirror zum Boss</h2><ol class="way">
  <li><strong>Grand Mirror:</strong> verdoppelt den Map Boss. Töte beide, dann breitet sich Fog auf Maps in der Nähe aus.</li>
  <li><strong>Fog-Maps laufen:</strong> Dort läuft der Fog nicht ab. Map Bosse, Rares und Uniques erhöhen die Deliriousness aller dieser Maps.</li>
  <li><strong>Bei 100 %</strong> wird eine der Maps zum Simulacrum. Du brauchst dafür keine Splinters.</li>
  <li><strong>Simulacrum:</strong> 7 Waves, jede mit neuen Nachteilen. Bei dir zuerst Life, Resistances und freie Revives im Blick behalten.</li>
  <li><strong>Raven's Reflection</strong> bekommst du sicher, wenn du das Simulacrum schaffst. Damit geht es am Mirror in The Withered Willow zu The Raven Trickster. Jeder Sieg gibt 3 Delirium-Punkte.</li></ol>
  <p><strong>Mein Tipp:</strong> Das erste Simulacrum selbst machen, es schaltet Nodes frei. Gekaufte oder aus Splinters gebaute danach lieber verkaufen, bis du die Waves sicher schaffst. Benutzt du bei Doryani den Node Head of the Snake, nimm ihn vor dem Boss raus: Er verhindert Revives.</p>

  <h2>Extra für dich: Zekoa</h2><p>Suchst du weiter nach einem besseren Zekoa, nimm Delirium gleich mit. Mit dem Node You can't scare me anymore! kann er als Beast Potent Liquid Ferocity droppen: 5 % Chance, rund 4 Div. Ob sich Zekoa im Fog normal zähmen lässt, habe ich nicht bestätigt gefunden. Hat er Extra Crits, warte lieber, bis der Fog weg ist.</p>
  ${linkTasks("delirium")}
  <p class="dim">Node-Texte von poe2db, Empfehlungen von RankedBoost (1.1.2027) und Maxroll (Dezember 2026), Preise von poe.ninja. Der Rat für deinen Zoo ist meine Einschätzung, nicht im Spiel getestet. Zur Zahl der Waves gibt es auch ältere Angaben mit 15.</p>
  <p class="row"><a class="btn" href="https://rankedboost.com/path-of-exile-2/farming/delirium/" target="_blank" rel="noopener">Tree-Guide</a><a class="btn" href="https://maxroll.gg/poe2/resources/delirium" target="_blank" rel="noopener">Maxroll: Delirium</a></p>`;
}

function mechanics() {
  return `<h1>Weitere Mechaniken</h1><p>Vaal Temple, Expedition, Abyss und Delirium haben schon eigene Seiten. Schreib mir im Chat, welche als Nächstes dran ist, dann bekommt sie auch eine.</p>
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

const linked = i => near(i).filter(j => door(cells[i], cells[j]));
// Felder, die in einem Kreis liegen: lose Enden so lange abziehen, bis keins mehr da ist.
function loops() {
  const on = new Set(cells.flatMap((c, i) => c ? [i] : []));
  for (let gone = true; gone;) { gone = false; for (const i of on) if (linked(i).filter(j => on.has(j)).length < 2) { on.delete(i); gone = true; } }
  return [...on];
}

function analyse() {
  const prev = new Map(), out = [];
  if (cells[ENTRY]) { prev.set(ENTRY, null); for (const i of prev.keys()) for (const j of linked(i)) if (!prev.has(j)) prev.set(j, i); }
  const route = new Set();
  if (prev.has(TOP)) for (let i = TOP; i !== null; i = prev.get(i)) route.add(i);
  const cut = cells.map((c, i) => !!c && c.r !== "architect" && !prev.has(i));
  const add = (kind, text, at) => out.push({ kind, text, at });
  if (!cells[ENTRY]) add("fix", `Am Eingang (${label(ENTRY)}) fehlt ein Feld.`, ENTRY);
  else if (!route.size) add("fix", `Der Weg vom Eingang bis zu Atziri (${label(TOP)}) ist unterbrochen.`, TOP);
  if (!cells.some(c => c?.r === "access")) add("idea", "Die Royal Access Chamber fehlt noch. Du bekommst sie nach dem Architect.", TOP);
  else if (cells[TOP]?.r !== "access") add("fix", `Setz die Royal Access Chamber direkt vor Atziri auf ${label(TOP)}.`, TOP);
  const lost = cut.filter(Boolean).length;
  if (lost && cells[ENTRY]) add("fix", `${lost} ${lost === 1 ? "Raum ist" : "Räume sind"} nicht mit dem Eingang verbunden.`, cut.indexOf(true));
  const ring = loops();
  if (ring.length) add("fix", "Hier ist ein Kreis. Nimm einen Raum heraus, damit nur eine Linie bleibt.", ring.find(i => cells[i].r !== "path") ?? ring[0]), out.at(-1).all = ring;
  let value = 0;
  cells.forEach((c, i) => {
    if (!c || !DATA.rooms[c.r].item) return;
    const room = DATA.rooms[c.r], n = linked(i), all = near(i);
    if (c.t >= 3 && !cut[i]) value += price(c.r)?.div || 0;
    if (route.has(i)) add("fix", `${room.name} auf ${label(i)} liegt auf dem Weg zu Atziri. Zieh sie auf eine Seite.`, i);
    const missing = room.by.filter(b => !n.some(j => cells[j]?.r === b));
    if (missing.length && c.t < 3 && n.length === 1) {
      const free = all.find(j => !cells[j] && near(j).every(k => k === i || !cells[k]));
      const names = missing.map(b => DATA.rooms[b].name).join(" oder ");
      add("idea", `${room.name} auf ${label(i)}: ${names} daneben kann den Tier erhöhen${free === undefined ? ", aber dort ist kein gutes Feld frei" : `, zum Beispiel auf ${label(free)}`}.`, free ?? i);
    }
    if (c.t >= 3 && !cut[i] && linked(i).length === 1) add("idea", `${room.name} auf ${label(i)} liegt am Ende der Kette. Häng einen billigen Raum als Puffer dahinter.`, i);
  });
  if (!cells.some(c => c && DATA.rooms[c.r].item)) add("idea", "Noch kein Raum mit Verkaufswert. Eine Bronzeworks neben dem Hauptweg ist der beste Start.", -1);
  return { out, cut, route, value };
}
function toolText() {
  if (tool === "tier") return "Klick auf einen Raum auf dem Brett, um den Tier zu wechseln.";
  if (tool === "erase") return "Klick auf ein Feld, um es zu leeren.";
  const r = DATA.rooms[tool];
  return `<strong>${esc(r.name)}</strong>: Klick auf ein Feld, um den Raum zu setzen.${r.by?.length ? ` Wird besser durch ${r.by.map(b => DATA.rooms[b].name).join(", ")}.` : ""}${r.note ? ` ${esc(r.note)}.` : ""}`;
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
document.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("g[data-cell]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
});
document.addEventListener("click", e => {
  const b = e.target.closest("button,[data-cell]"); if (!b) return;
  const d = b.dataset;
  if (b.id === "copy-state") return copy(report(), "Kopiert. Jetzt im Chat einfügen.");
  if (d.focus) { state.focus = d.focus; save(); toast("Neuer Fokus gesetzt"); if (page() === "today") { render(); scrollTo(0, 0); } else location.hash = "today"; }
  else if (d.remove) { state.own = state.own.filter(o => o.id !== d.remove); save(); render(); }
  else if (d.filter) { filter = d.filter; render(); }
  else if (d.goal) { state.goal = d.goal; save(); render(); }
  else if (d.load) { state.layout = d.load; cells = preset(d.load); hint = -1; storeCells(); render(); $("#planner").scrollIntoView(); toast("In den Planer geladen"); }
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
