"use strict";
// Seite "Minion-Umbau" mit zoombarem Passive Tree. Daten: tree-minions.js, Haken: Aufgabe "huntress-mb-tree2".
const M_TASK = "huntress-mb-tree2";
const M_STATE = { keep: ["Behalten", "#e2b04a"], out: ["Zurücknehmen", "#ff6b5c"], new: ["Neu nehmen", "#6fe08a"], attr: ["Attribut umstellen", "#7cc4ff"], later: ["Später", "#c79bff"], start: ["Start", "#f0e6cb"] };
const M_WHY = [
  "Du hast zwei Wege vom Start in die Mitte. Der kurze Weg über die Attribut-Punkte reicht. Diese 10 Punkte kannst du sofort zurücknehmen, nichts anderes hängt daran.",
  "Hilft nur deinem Feuer. Von den Enden her anfangen. Erst zurücknehmen, wenn die neuen Items da sind.",
  "Hilft nur deinem eigenen Damage. Ab jetzt kämpfen die Begleiter.",
  "Der stärkste Schritt: Companions gain 12% Damage as Extra Chaos Damage, dazu kleine Punkte mit demselben Effekt. Bringt etwa 18 % mehr Damage.",
  "Ein einzelner Punkt daneben: Companions have a 10% chance to Poison on Hit. Bringt etwa 7 % mehr Damage.",
  "Companions greifen schneller an und bekommen Onslaught on Kill.",
  "Companions bekommen deine Strength, fangen 5 % deiner Hits ab und trinken bei Low Life aus deiner Life Flask. Behalte die Charges im Blick.",
  "Companions deal 60% increased damage against Immobilised enemies.",
  "Companions have 30% increased Area of Effect. Das hilft beim Räumen.",
  "Größere Presence: Deine Begleiter bekommen die Boni von Sceptre und Ring auch weiter weg.",
  "Evasion und Deflection. Wirkt erst richtig mit einer Body Armour mit Evasion.",
  "Mehr Schutz durch Deflection.",
  "Dein zweiter Jewel Socket. Direkt neben Enduring Deflection.",
  "8 mal Strength auf Dexterity, 1 mal Strength auf Intelligence.",
];
let mBox = null, mStep = -1, mNode = null, mDrag = null;
const mNodes = new Map(MINION_TREE.nodes.map(n => [n[0], n]));
const mBounds = (p, m) => { const xs = p.map(n => n[1]), ys = p.map(n => n[2]), x = Math.min(...xs) - m, y = Math.min(...ys) - m; return [x, y, Math.max(...xs) + m - x, Math.max(...ys) + m - y]; };
const mHome = () => mBounds(MINION_TREE.nodes.filter(n => ["keep", "new", "start"].includes(n[4])), 500);
const mKey = i => `${M_TASK}:${i}`;

function mTree() {
  const R = [42, 78, 105, 62];
  const lit = s => s && s !== "out";
  const edges = MINION_TREE.edges.map(([a, b]) => {
    const A = mNodes.get(a), B = mNodes.get(b), s = A[4] && B[4] ? (A[4] === "out" || B[4] === "out" ? "out" : A[4] === "later" || B[4] === "later" ? "later" : A[4] === "new" || B[4] === "new" ? "new" : "keep") : "";
    return `<line x1="${A[1]}" y1="${A[2]}" x2="${B[1]}" y2="${B[2]}" class="e ${s}"/>`;
  });
  const nodes = MINION_TREE.nodes.map(n => {
    const [id, x, y, t, s, step] = n;
    const c = `n ${s} ${mNode === id ? "sel" : ""} ${mStep >= 0 && step !== mStep ? "off" : ""} ${step >= 0 && state.done[mKey(step)] ? "got" : ""}`;
    return `<circle cx="${x}" cy="${y}" r="${R[t] * (s ? 1.35 : 1)}" class="${c}" data-n="${id}"/>`;
  });
  const labels = MINION_TREE.nodes.filter(n => n[4] && (n[3] === 1 || n[3] === 2) || n[4] === "start").map(n =>
    `<text x="${n[1]}" y="${n[2] - 150}" class="${n[4]} ${mStep >= 0 && n[5] !== mStep ? "off" : ""}">${esc(n[4] === "start" ? "Start" : n[6])}</text>`);
  const v = mBox || (mBox = mHome());
  return `<svg id="mtree" class="${mStep < 0 && v[2] > 7000 ? "wide" : ""}" viewBox="${v.join(" ")}" role="img" aria-label="Passive Tree mit den Änderungen">${edges.join("")}${nodes.join("")}${labels.join("")}</svg>`;
}
function mInfo() {
  const n = mNodes.get(mNode);
  if (!n) return `<p class="dim">Ziehen zum Verschieben, Mausrad zum Zoomen. Klick auf einen Punkt zeigt, was er macht.</p>`;
  return `<p><strong>${esc(n[6] || "Kleiner Punkt")}</strong>${n[4] && M_STATE[n[4]] ? ` <span style="color:${M_STATE[n[4]][1]}">${M_STATE[n[4]][0]}</span>` : ` <span class="dim">nicht im Plan</span>`}<br>${(n[7] || []).map(esc).join("<br>")}</p>`;
}
function mStepRow([kind, name, count], i) {
  const later = kind === "later", key = mKey(i);
  return `<li class="mstep ${mStep === i ? "on" : ""} ${state.done[key] ? "got" : ""}" style="--c:${M_STATE[kind][1]}">
    ${later ? "" : `<input type="checkbox" data-done="${key}" ${state.done[key] ? "checked" : ""} aria-label="${esc(name)} erledigt">`}
    <div><strong>${esc(name)}</strong> <span class="dim">${count} ${count === 1 ? "Punkt" : "Punkte"}</span><br>${esc(later ? "Beim Leveln nehmen. Was darüber hinaus frei bleibt, geht in Evasion oder Life." : M_WHY[i])}
    <div class="row"><button class="btn" data-mstep="${i}">${mStep === i ? "Alles zeigen" : "Im Tree zeigen"}</button>${kind === "new" ? `<button class="btn" data-mcopy="${esc(name.split(",")[0])}">Suchwort kopieren</button>` : ""}</div></div></li>`;
}
function minions() {
  const gear = (n, img, price, why, key, want, skip) => `<li><img src="img/uniques/${img}.png" alt=""><div><strong>${n}</strong><br>${why}<br><strong>Darauf achten:</strong> ${want}${skip ? `<br><span class="dim">Egal: ${skip}</span>` : ""}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Mit diesen Werten suchen</a></div><span class="num dim">${price}</span></li>`;
  const gem = (n, s) => `<tr><td><strong>${n}</strong></td><td>${s}</td></tr>`;
  const shop = (n, key, why) => `<li><strong>${n}</strong><br>${why}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Auf der Trade-Website suchen</a></li>`;
  const beast = (n, where, dps, when) => `<tr><td><strong>${n}</strong></td><td>${where}</td><td class="num">${dps}</td><td>${when}</td></tr>`;
  return `<h1>Minion-Umbau</h1><p>Dein Weg: <strong>direkt in den Zoo.</strong> Sylvan's Effigy geht ab Level 62, du kannst sie also schon tragen. Deine Begleiter kämpfen, du läufst, weichst aus und drückst zwei Knöpfe.</p>
  <p class="row"><a class="btn" href="#minions" data-mgo="shop">Einkaufsliste</a><a class="btn" href="#minions" data-mgo="zoo">Deine Begleiter</a></p>
  <h2>Was der Umbau bringt</h2><div class="scroll"><table><tr><th>Stufe</th><th class="num">Damage der Begleiter pro Sekunde</th></tr>
  <tr><td>Jetzt (dazu etwa 9.000 von Radiance)</td><td class="num">6.500</td></tr>
  <tr><td>Neue Items mit Sylvan's Effigy und neue Gems, Tree wie jetzt</td><td class="num gain">129.000</td></tr>
  <tr><td>Dazu 10 Punkte im Tree getauscht (Schritt 1 unten)</td><td class="num gain">174.000</td></tr>
  <tr><td>Dazu Crag Leaper und Feral Primate</td><td class="num gain">247.000</td></tr>
  <tr><td>Dazu der fertige Tree</td><td class="num gain">265.000</td></tr>
  <tr><td>Dazu Evergrasping Ring und 2 Rare Jewels</td><td class="num gain">340.000</td></tr>
  <tr><td>Dazu Amulet mit +3 Minion Skills und Megalomaniac</td><td class="num gain">489.000</td></tr>
  <tr><td>Dazu The Fallen Formation</td><td class="num gain">560.000</td></tr>
  <tr><td>Level 78 mit höheren Gem-Leveln</td><td class="num gain">703.000</td></tr></table></div>
  <p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Summe aller Begleiter, wenn alle treffen. Die Rares sind Beispiele. Sniper's Mark und Pain Offering sind eingerechnet.</p>
  <h2>So baust du um</h2><ol class="way">
  <li><strong>Sofort:</strong> den doppelten Weg im Tree zurücknehmen und die 10 Punkte in Bond of the Mamba (5), Bond of the Viper (1), Bond of the Wolf (3) und Sic 'Em (1) stecken. Das bringt fast alles, der Rest vom Tree eilt nicht.</li>
  <li><strong>Items kaufen</strong> (Liste unten) und in die Stash legen.</li>
  <li><strong>Rest vom Tree umbauen,</strong> dann Gems tauschen, dann Items anziehen.</li>
  <li><strong>Crag Leaper und Feral Primate zähmen.</strong> Bis dahin läuft es mit Bär, Silverfist, Boar und dem Wolf.</li>
  <li><strong>Ein paar leichte Maps testen</strong> und den neuen PoB-Link schicken.</li></ol>
  <h2>Der Tree</h2><p>Stand: dein Tree mit 89 Punkten. 32 raus, 32 neu, 57 bleiben. Prüf im Spiel vor dem Bestätigen, wie viel Gold das kostet.</p>
  <div class="mwrap"><div class="mview"><div class="row mlegend">${["keep", "out", "new", "attr", "later"].map(k => `<span><i style="background:${M_STATE[k][1]}"></i>${M_STATE[k][0]}</span>`).join("")}</div>
  <div id="mcanvas">${mTree()}</div><div class="row"><button class="btn" data-mzoom="0.7" aria-label="Näher">+</button><button class="btn" data-mzoom="1.4" aria-label="Weiter weg">−</button><button class="btn" data-mzoom="home">Ganzer Plan</button></div><div id="minfo">${mInfo()}</div></div>
  <ol class="msteps">${MINION_TREE.steps.map(mStepRow).join("")}</ol></div>
  <p>So findest du es im Spiel: Suchwort kopieren, im Passive Tree in das Suchfeld einfügen. Die passenden Punkte leuchten dann auf.</p>
  <h2 id="shop">Einkaufsliste</h2><p>Die Links suchen schon mit den Mindestwerten. Keine Treffer oder zu teuer? Dann den Wert im Filter etwas senken.</p><ol class="nodes gear">
  ${gear("Marohi Erqi", "marohi-erqi", "0,15 Div", "Weapon, ab Level 60. Du schlägst damit nicht, die Begleiter bekommen 60 % vom Damage. 2 Greater Iron Runes hinein.", "marohi", "increased Physical Damage 670 % oder mehr (möglich: 600 bis 700). Zwischen schlechtestem und bestem Wert liegen etwa 8 % Damage.", "Accuracy, Attack Speed, Stun Buildup, Strength Requirement.")}
  ${gear("Treefingers", "treefingers", "0,12 Div", "Gloves. Damit trägst du die Waffe in einer Hand, ohne die nötige Strength.", "treefingers", "nichts, nimm die billigsten. Giant's Blood und Ignore Strength Requirements sind immer drauf.", "Armour, Attack Damage, Stun Buildup.")}
  ${gear("Sylvan's Effigy", "sylvans-effigy", "0,07 Div", "Sceptre für die Off Hand, ab Level 62. Erlaubt beliebig viele verschiedene Begleiter und bringt immer einen Azmerian Wolf mit.", "effigy", "Companions deal increased damage to your Marked targets 85 % oder mehr (möglich: 50 bis 100). Danach increased Spirit 60 % oder mehr (möglich: 50 bis 75), das hält Platz für die Begleiter.", "Life Regeneration. Attributes sind nett, kein Muss.")}
  ${gear("Evergrasping Ring", "evergrasping-ring", "unter 0,01 Div", "Extra Chaos Damage für die Begleiter. Gegner in deiner Nähe bekommen auch etwas. Wenn du zu oft stirbst, zuerst diesen Ring tauschen.", "evergrasping", "Allies Gain Extra Chaos Damage 21 % oder mehr (möglich: 15 bis 25). Enemies Gain Extra Chaos Damage 9 % oder weniger (möglich: 6 bis 12), hier ist weniger besser.", "Cast Speed, Mana.")}
  ${gear("Megalomaniac", "megalomaniac", "ab 1 Div", "Jewel. Vergibt feste Notables, ohne dass du Punkte ausgibst.", "mega", "zwei von diesen: Warlord Leader (am stärksten), Armed Force, Bringer of Order, Entropic Incarnation, Relentless Fallen. Im Filter „Allocates“ hinzufügen und den Namen wählen, der Link sucht nur das Jewel. Hast du Warlord Leader schon als Anoint, nimm zwei andere.", "Emboldening Lead. Wirkt nur, wenn du selbst triffst.")}
  ${gear("The Fallen Formation", "the-fallen-formation", "33 bis 43 Div", "Body Armour, der große Kauf zum Schluss.", "fallen", "Allies in your Presence gain added Attack Damage equal to 13 % oder mehr of your main hand Weapon's damage (möglich: 10 bis 15). Ohne diese Zeile nicht kaufen, es gibt drei andere Versionen. Danach viel Strength and Dexterity.", "Cooldown Recovery Rate, Life Regeneration.")}</ol>
  <p>The Hammer of Faith geht auch (335 % oder mehr increased Physical Damage): etwa 5 % weniger Damage, dafür +10 % to all Elemental Resistances. Eine Rare Mace lohnt erst ab etwa 800 Damage pro Schlag im Schnitt.</p>
  <h3 class="stage">Jewels statt der Emeralds</h3><ul class="plain">
  ${shop("Rare Sapphire", "sapphire", "Minions deal increased Damage, Minions have increased Attack and Cast Speed, gern Minion Critical Damage Bonus. Das beste normale Jewel für dich.")}
  ${shop("Rare Emerald", "jewel", "Companions deal 15 bis 18 % increased Damage, dazu Companion Life. Etwas schwächer, aber haltbarer. Bis du etwas Besseres hast, steck einen deiner alten Emeralds wieder ein.")}</ul>
  <h3 class="stage">Rares</h3><ul class="plain">
  ${shop("Helmet", "helmet", "+2 to Level of all Minion Skills, Life, Fire Resistance.")}
  ${shop("Body Armour", "body", "Evasion, 90 oder mehr Life, Fire und Cold Resistance. Bis du eine hast, bleibt Enfolding Dawn an.")}
  ${shop("Amulet statt Beacon of Azis", "amulet", "+3 to Level of all Minion Skills, Life, Resistances. Als Anoint: Warlord Leader. Der größte einzelne Kauf nach der Waffe.")}
  ${shop("Ring und Belt", "ring", "Beide mit Life, Fire und Cold Resistance. Evergrasping Ring und The Fallen Formation bringen keine Resistances, das müssen diese beiden ausgleichen.")}</ul>
  <p>Zu teuer oder keine Treffer? Dann einen Wert im Filter senken, zuerst Life. Der Wert für Minion Skills bleibt.</p>
  <p><strong>Achtung:</strong> Ohne Radiant Grief und Cracklecreep fehlt dir Fire Resistance. Alle drei Elemental Resistances sollen vor schwereren Maps bei 75 % sein. Du hältst nach dem Umbau etwas weniger aus als jetzt, bis die Body Armour da ist.</p>
  <h2>Gems</h2><div class="scroll"><table><tr><th>Skill</th><th>Supports</th></tr>
  ${gem("Bär (Wild Protector)", "Feeding Frenzy II, Rapid Attacks II, Brutality II, Hulking Minions")}
  ${gem("Mighty Silverfist", "Feeding Frenzy II, Hulking Minions, Brutality II, Rapid Attacks II, Minion Mastery")}
  ${gem("Diretusk Boar", "Feeding Frenzy II, Brutality II, Rapid Attacks II, Heavy Swing, Minion Mastery")}
  ${gem("Crag Leaper und Feral Primate", "Feeding Frenzy II, Brutality II, Rapid Attacks II, Heavy Swing, Minion Mastery")}
  ${gem("Pain Offering", "Prolonged Duration II. Stärkt deine Begleiter, braucht ein Skelett in der Nähe. Bringt etwa ein Drittel mehr Damage.")}
  ${gem("Skeletal Cleric", "Level 11, 74 Intelligence. Nur als Skelett für Pain Offering, keine Supports nötig.")}
  ${gem("Sniper's Mark", "Auf Bosse und starke Rares. Sylvan's Effigy gibt den Bonus nur gegen markierte Ziele.")}</table></div>
  <ul class="plain"><li><strong>Pure Brutality raus, Brutality II rein.</strong> Mit dem neuen Tree machen die Begleiter auch Cold und Chaos Damage. Pure Brutality würde das wegwerfen.</li>
  <li>Silverfist und Boar stehen auf Level 11. Mit Level 70 und 113 Dexterity geht Level 15.</li>
  <li>Raus: Raging Spirits, Solar Orb, Frost Bomb, Elemental Weakness.</li></ul>
  <h2>So spielst du es</h2><ol class="way"><li>Vorlaufen, die Begleiter springen die Gegner an. Beweg dich um sie herum statt davor.</li><li>Bei Rares und Bossen Sniper's Mark, dann Pain Offering.</li><li>Alles andere ist Ausweichen. Dein eigener Schlag wäre nur etwa 2 % vom Gesamtschaden.</li></ol>
  <h2 id="zoo">Der Zoo</h2><p>Mit Bär, Silverfist, Boar und dem Wolf ist Sylvan's Effigy etwa so stark wie ein gutes Rare Sceptre. Jedes weitere Beast ist reiner Gewinn.</p>
  <h3 class="stage">Deine Begleiter auf Level 78</h3><div class="scroll"><table><tr><th>Begleiter</th><th>Wo zähmen</th><th class="num">Damage</th><th>Wann</th></tr>
  ${beast("Bär", "Ascendancy", "152.000", "hast du")}
  ${beast("Mighty Silverfist", "Jungle Ruins", "118.000", "hast du")}
  ${beast("Diretusk Boar", "Infested Barrens, Maps: Steppe, Sump", "147.000", "hast du")}
  ${beast("Crag Leaper", "Vastiri Outskirts (Akt 2), Maps", "118.000", "als Nächstes zähmen")}
  ${beast("Feral Primate", "Jungle Ruins (Akt 3), Maps", "108.000", "als Nächstes zähmen")}
  ${beast("Azmerian Wolf", "steckt in Sylvan's Effigy", "61.000", "mit dem Sceptre")}</table></div>
  <ul class="plain"><li>Nur Rare Beasts lassen sich zähmen. Gut sind Hasted, extra Crits und Extra Damage. Ein Beast behält bis zu vier Modifier.</li>
  <li>Jedes Beast kostet einen Prozentsatz deines Spirits. Mehr Spirit hilft also kaum, Reservation Efficiency schon. Auf Level 70 bleiben etwa 14 bis 22 Spirit frei</li>
  <li><strong>Zekoa brauchst du nicht.</strong> Er macht in Path of Building genauso viel Damage wie Silverfist.</li></ul>
  <h3 class="stage">Was auf Level 78 dazukommt</h3><ol class="way">
  <li><strong>3 lila Punkte im Tree,</strong> du bekommst sie beim Leveln bis 78.</li>
  <li><strong>Companion-Gems auf Level 18</strong> (137 Dexterity).</li>
  <li><strong>Skeletal Cleric</strong> auf Level 13 (92 Intelligence).</li></ol>
  <p class="row"><button class="btn" data-mpob="zoo">PoB-Code Level 78 kopieren</button></p>
  <p><strong>Vierte Trial:</strong> Spirit und danach Idolatry. Idolatry erst, wenn Idols statt Runes in deinen Sockets stecken, sonst verlierst du Resistances.</p>
  <h2>Ganzen Build ansehen</h2><p>Der Guide-Planer zeigt einen sehr ähnlichen Build für Level 62, 75, 88 und 96, aber ohne den Zoo. Oben im Planer wechselst du die Stufe. Den eigenen Plan kannst du in Path of Building importieren (Import/Export Build). Die Rares darin sind Platzhalter.</p>
  <p class="row"><button class="btn main" data-mpob="boss">PoB-Code Zoo Level 70 kopieren</button><button class="btn" data-mpob="max">PoB-Code Vollausbau kopieren</button><a class="btn" href="https://maxroll.gg/poe2/planner/b6eggj08" target="_blank" rel="noopener">Planer Level 62 bis 96</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide" target="_blank" rel="noopener">Maxroll-Guide (1.0)</a></p>
  <h2>Aufgaben</h2>${DATA.tasks.filter(t => t.link === "minions" && t.id !== M_TASK && t.id !== "huntress-mb-tree").map(taskHtml).join("")}`;
}
const mApply = () => { const s = $("#mtree"); if (s) { s.setAttribute("viewBox", mBox.join(" ")); s.classList.toggle("wide", mStep < 0 && mBox[2] > 7000); } };
function mZoom(f, cx = 0.5, cy = 0.5) {
  const w = Math.min(30000, Math.max(1200, mBox[2] * f)), k = w / mBox[2];
  mBox = [mBox[0] + mBox[2] * (1 - k) * cx, mBox[1] + mBox[3] * (1 - k) * cy, w, mBox[3] * k]; mApply();
}
function mFit(step) {
  mBox = mBounds(MINION_TREE.nodes.filter(n => n[5] === step), 1300);
}
document.addEventListener("click", e => {
  const d = e.target.closest("button")?.dataset;
  if (!d) return;
  if (d.mstep) { const i = +d.mstep; if (mStep === i) { mStep = -1; mBox = mHome(); } else { mStep = i; mFit(i); } render(); if (mStep >= 0) $("#mcanvas").scrollIntoView({ block: "center" }); }
  else if (d.mcopy) copy(d.mcopy, `"${d.mcopy}" kopiert`);
  else if (d.mzoom) { if (d.mzoom === "home") { mStep = -1; mBox = mHome(); render(); } else mZoom(+d.mzoom); }
  else if ("mpob" in d) copy(d.mpob === "zoo" ? MINION_POB_ZOO : d.mpob === "max" ? MINION_POB_MAX : MINION_POB, "PoB-Code kopiert");
});
document.addEventListener("click", e => {
  const a = e.target.closest("[data-mgo]"); if (!a) return;
  e.preventDefault(); document.getElementById(a.dataset.mgo).scrollIntoView();
});
document.addEventListener("wheel", e => {
  const s = e.target.closest?.("#mtree"); if (!s) return;
  e.preventDefault(); const r = s.getBoundingClientRect();
  mZoom(e.deltaY > 0 ? 1.2 : 0.83, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
}, { passive: false });
document.addEventListener("pointerdown", e => { if (e.target.closest?.("#mtree")) mDrag = { x: e.clientX, y: e.clientY, box: [...mBox], n: e.target.dataset.n, moved: false }; });
document.addEventListener("pointermove", e => {
  if (!mDrag) return; const s = $("#mtree"); if (!s) return void (mDrag = null);
  const dx = e.clientX - mDrag.x, dy = e.clientY - mDrag.y; if (Math.hypot(dx, dy) > 5) mDrag.moved = true;
  const r = s.getBoundingClientRect(), k = Math.max(mDrag.box[2] / r.width, mDrag.box[3] / r.height);
  mBox = [mDrag.box[0] - dx * k, mDrag.box[1] - dy * k, mDrag.box[2], mDrag.box[3]]; mApply();
});
document.addEventListener("pointerup", () => {
  if (mDrag && !mDrag.moved && mDrag.n) { mNode = +mDrag.n; $("#mcanvas").innerHTML = mTree(); $("#minfo").innerHTML = mInfo(); }
  mDrag = null;
});
document.addEventListener("pointercancel", () => { mDrag = null; });
