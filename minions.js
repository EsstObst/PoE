"use strict";
// Seite "Minion-Umbau" mit zoombarem Passive Tree. Daten: tree-minions.js, Haken: Aufgabe "huntress-mb-tree".
const M_TASK = "huntress-mb-tree";
const M_STATE = { keep: ["Behalten", "#e2b04a"], out: ["Zurücknehmen", "#ff6b5c"], new: ["Neu nehmen", "#6fe08a"], attr: ["Attribut umstellen", "#7cc4ff"], later: ["Bis Level 78", "#c79bff"], start: ["Start", "#f0e6cb"] };
const M_WHY = [
  "Alles in Rot. Von den Enden her anfangen, sonst lässt das Spiel dich nicht. Lucidity, Nature's Bite, Harness the Elements, Staunching, Intense Dose und Nurturing Guardian fallen weg. Dazu gehören auch die 3 lila Attribut-Punkte auf dem Weg nach oben: Mit freien Punkten lässt du sie gleich stehen, sonst nimmst du sie bis Level 78 wieder.",
  "Hilft nur deinem eigenen Damage. Ab jetzt kämpfen die Begleiter.",
  "Companions gain 12% Damage as Extra Chaos Damage, dazu kleine Punkte mit demselben Effekt.",
  "Companions gain 12% Damage as Extra Cold Damage und +10 to Intelligence.",
  "Companions deal 60% increased damage against Immobilised enemies.",
  "Companions have 30% increased Area of Effect. Das hilft beim Räumen.",
  "Companions greifen schneller an und bekommen Onslaught on Kill.",
  "Companions bekommen deine Strength, fangen 5 % deiner Hits ab und trinken bei Low Life aus deiner Life Flask. Behalte die Charges im Blick.",
  "Companions have 20% increased Movement Speed.",
  "Größere Presence: Deine Begleiter bekommen die Boni vom Sceptre auch weiter weg.",
  "Zwei kleine Punkte Companion Damage.",
  "Evasion und Deflection. Wirkt erst richtig mit einer Body Armour mit Evasion.",
  "Mehr Schutz durch Deflection.",
  "8 mal Strength auf Dexterity, 1 mal Strength auf Intelligence. Danach hast du etwa 124 Dexterity und 62 Intelligence.",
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
    <div><strong>${esc(name)}</strong> <span class="dim">${count} ${count === 1 ? "Punkt" : "Punkte"}</span><br>${esc(later ? "Beim Leveln nehmen: zuerst der Jewel Socket, dann Beastial Skin, dann Companion Life und die 3 Attribut-Punkte." : M_WHY[i])}
    <div class="row"><button class="btn" data-mstep="${i}">${mStep === i ? "Alles zeigen" : "Im Tree zeigen"}</button>${kind === "new" ? `<button class="btn" data-mcopy="${esc(name.startsWith("2 mal") ? "Damage and Companion Damage" : name.split(",")[0])}">Suchwort kopieren</button>` : ""}</div></div></li>`;
}
function minions() {
  const gear = (n, img, price, why) => `<li><img src="img/uniques/${img}.png" alt=""><div><strong>${n}</strong><br>${why}</div><span class="num dim">${price}</span></li>`;
  const gem = (n, s) => `<tr><td><strong>${n}</strong></td><td>${s}</td></tr>`;
  const shop = (n, key, why) => `<li><strong>${n}</strong><br>${why}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Auf der Trade-Website suchen</a></li>`;
  const beast = (n, where, dps, when) => `<tr><td><strong>${n}</strong></td><td>${where}</td><td class="num">${dps}</td><td>${when}</td></tr>`;
  return `<h1>Minion-Umbau</h1><p>Dein Weg: <strong>jetzt das Boss-Rudel, ab Level 78 der Zoo.</strong> Deine Begleiter kämpfen, du läufst, weichst aus und drückst zwei Knöpfe.</p>
  <p class="row"><a class="btn" href="#minions" data-mgo="phase1">Phase 1: jetzt</a><a class="btn" href="#minions" data-mgo="phase2">Phase 2: Zoo ab Level 78</a></p>
  <h2>Was der Umbau bringt</h2><div class="scroll"><table><tr><th>Stufe</th><th class="num">Damage der Begleiter pro Sekunde</th></tr>
  <tr><td>Jetzt (dazu etwa 10.000 von Radiance)</td><td class="num">5.300</td></tr>
  <tr><td>Items und neue Supports</td><td class="num gain">95.000</td></tr>
  <tr><td>Dazu der neue Tree, Minion-Helmet und Gems auf Level 15</td><td class="num gain">176.000</td></tr>
  <tr><td>Level 78, weiter mit Boss-Rudel</td><td class="num gain">220.000</td></tr>
  <tr><td>Level 78, Zoo mit sechs Begleitern</td><td class="num gain">296.000</td></tr></table></div>
  <p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Summe aller Begleiter, wenn alle treffen. In Phase 1 ist ein Sceptre mit +3 Minion Skills und 60 % Damage angenommen. Mit +2 und 40 % sind es etwa 13 % weniger.</p>
  <h2 id="phase1">Phase 1: jetzt umbauen</h2><ol class="way">
  <li><strong>Kurz prüfen:</strong> Deine 2 neuen Ascendancy-Punkte müssen in Shared Companion Damage und The Mórrigan's Balance stecken.</li>
  <li><strong>Items kaufen</strong> (Liste unten) und in die Stash legen.</li>
  <li><strong>Tree umbauen,</strong> dann Gems tauschen, dann Items anziehen.</li>
  <li><strong>Ein paar leichte Maps testen</strong> und den neuen PoB-Link schicken.</li></ol>
  <h2>Der Tree</h2><p>39 Punkte raus, 39 neu, 47 bleiben. Prüf im Spiel vor dem Bestätigen, wie viel Gold das kostet.</p>
  <div class="mwrap"><div class="mview"><div class="row mlegend">${["keep", "out", "new", "attr", "later"].map(k => `<span><i style="background:${M_STATE[k][1]}"></i>${M_STATE[k][0]}</span>`).join("")}</div>
  <div id="mcanvas">${mTree()}</div><div class="row"><button class="btn" data-mzoom="0.7" aria-label="Näher">+</button><button class="btn" data-mzoom="1.4" aria-label="Weiter weg">−</button><button class="btn" data-mzoom="home">Ganzer Plan</button></div><div id="minfo">${mInfo()}</div></div>
  <ol class="msteps">${MINION_TREE.steps.map(mStepRow).join("")}</ol></div>
  <p>So findest du es im Spiel: Suchwort kopieren, im Passive Tree in das Suchfeld einfügen. Die passenden Punkte leuchten dann auf.</p>
  <h2>Einkaufsliste</h2><ol class="nodes gear">
  ${gear("The Hammer of Faith", "the-hammer-of-faith", "0,45 Div", "Weapon, ab Level 65. Du schlägst damit nicht, die Begleiter bekommen den Damage. 2 Greater Iron Runes hinein.")}
  ${gear("Treefingers", "treefingers", "0,12 Div", "Gloves. Damit trägst du den Hammer in einer Hand, ohne die nötige Strength.")}</ol>
  <p class="row"><a class="btn" href="${esc(TRADE.hammer)}" target="_blank" rel="noopener">Hammer suchen</a><a class="btn" href="${esc(TRADE.treefingers)}" target="_blank" rel="noopener">Treefingers suchen</a></p>
  <h3 class="stage">Rares</h3><ul class="plain">
  ${shop("Sceptre (Off Hand)", "sceptre", `"Grants Skill: Skeletal Warrior", +3 to Level of all Minion Skills, Allies in your Presence deal 50 % oder mehr increased Damage.`)}
  ${shop("Helmet", "helmet", "+2 to Level of all Minion Skills, Life, Fire Resistance.")}
  ${shop("Body Armour", "body", "Evasion, 90 oder mehr Life, Fire und Cold Resistance. Bis du eine hast, bleibt Enfolding Dawn an.")}
  ${shop("Ring statt Cracklecreep", "ring", "Life, Fire und Cold Resistance. Für den Zoo später gern mit 15 oder mehr Intelligence.")}</ul>
  <p>Zu teuer oder keine Treffer? Dann einen Wert im Filter senken, zuerst Life. Der Wert für Minion Skills bleibt.</p>
  <p><strong>Achtung:</strong> Ohne Radiant Grief und Cracklecreep fehlt dir Fire Resistance. Alle drei Elemental Resistances sollen vor schwereren Maps bei 75 % sein. Du hältst nach dem Umbau etwas weniger aus als jetzt, bis die Body Armour da ist.</p>
  <h2>Gems</h2><div class="scroll"><table><tr><th>Skill</th><th>Supports</th></tr>
  ${gem("Bär (Wild Protector)", "Feeding Frenzy II, Rapid Attacks II, Brutality II, Hulking Minions")}
  ${gem("Mighty Silverfist", "Feeding Frenzy II, Hulking Minions, Brutality II, Rapid Attacks II, Minion Mastery")}
  ${gem("Diretusk Boar", "Feeding Frenzy II, Brutality II, Rapid Attacks II, Heavy Swing, Minion Mastery")}
  ${gem("Pain Offering", "Prolonged Duration II. Stärkt deine Begleiter, braucht ein Skelett aus dem Sceptre in der Nähe.")}
  ${gem("Sniper's Mark", "Auf Bosse und starke Rares.")}</table></div>
  <ul class="plain"><li><strong>Pure Brutality raus, Brutality II rein.</strong> Mit dem neuen Tree machen die Begleiter auch Cold und Chaos Damage. Pure Brutality würde das wegwerfen.</li>
  <li>Silverfist und Boar stehen auf Level 11. Mit Level 70 und 113 Dexterity geht Level 15.</li>
  <li>Raus: Raging Spirits, Solar Orb, Frost Bomb, Elemental Weakness.</li></ul>
  <h2>So spielst du es</h2><ol class="way"><li>Vorlaufen, die Begleiter springen die Gegner an. Beweg dich um sie herum statt davor.</li><li>Bei Rares und Bossen Sniper's Mark, dann Pain Offering.</li><li>Alles andere ist Ausweichen. Dein eigener Schlag wäre nur etwa 2 % vom Gesamtschaden.</li></ol>
  <h2 id="phase2">Phase 2: der Zoo ab Level 78</h2><p>Sylvan's Effigy erlaubt beliebig viele verschiedene Begleiter und bringt einen eigenen Wolf mit. Dafür verlierst du die +3 Minion Skills vom alten Sceptre. Der Zoo lohnt sich deshalb erst mit allen Begleitern zusammen.</p>
  <h3 class="stage">Deine Begleiter</h3><div class="scroll"><table><tr><th>Begleiter</th><th>Wo zähmen</th><th class="num">Damage</th><th>Wann</th></tr>
  ${beast("Bär", "Ascendancy", "70.000", "hast du")}
  ${beast("Mighty Silverfist", "Jungle Ruins", "47.000", "hast du")}
  ${beast("Diretusk Boar", "Infested Barrens, Maps: Steppe, Sump", "62.000", "hast du")}
  ${beast("Crag Leaper", "Vastiri Outskirts (Akt 2), Maps", "47.000", "schon jetzt möglich")}
  ${beast("Feral Primate", "Jungle Ruins (Akt 3), Maps", "43.000", "schon jetzt möglich")}
  ${beast("Azmerian Wolf", "steckt in Sylvan's Effigy", "27.000", "Level 78")}</table></div>
  <ul class="plain"><li>Nur Rare Beasts lassen sich zähmen. Gut sind Hasted, extra Crits und Extra Damage. Ein Beast behält bis zu vier Modifier.</li>
  <li>Jedes Beast kostet einen Prozentsatz deines Spirits. Mehr Spirit hilft also kaum, Reservation Efficiency schon. Mit diesem Plan bleiben 18 Spirit frei.</li>
  <li><strong>Zekoa brauchst du nicht.</strong> Er macht in Path of Building genauso viel Damage wie Silverfist.</li></ul>
  <h3 class="stage">Umstellen auf Level 78</h3><ol class="way">
  <li><strong>Sylvan's Effigy</strong> statt des alten Sceptres (ca. 0,07 Div).</li>
  <li><strong>8 lila Punkte im Tree,</strong> du bekommst sie beim Leveln bis 78. Attribute: 2 mal Intelligence, 1 mal Dexterity. In den Socket kommt ein Jewel mit Companion Damage.</li>
  <li><strong>Companion-Gems auf Level 18</strong> (137 Dexterity).</li>
  <li><strong>Crag Leaper und Feral Primate:</strong> Feeding Frenzy II, Brutality II, Rapid Attacks II, Heavy Swing, Minion Mastery.</li>
  <li><strong>Skeletal Cleric</strong> auf Level 13 dazu (92 Intelligence). Pain Offering braucht ein Skelett, und das neue Sceptre bringt keins mehr mit.</li>
  <li><strong>Sniper's Mark immer nutzen.</strong> Deine Begleiter machen 50 bis 100 % increased Damage gegen das markierte Ziel.</li></ol>
  <p class="row"><a class="btn" href="${esc(TRADE.effigy)}" target="_blank" rel="noopener">Sylvan's Effigy suchen</a><a class="btn" href="${esc(TRADE.jewel)}" target="_blank" rel="noopener">Companion-Jewel suchen</a><button class="btn main" data-mpob="zoo">PoB-Code vom Zoo kopieren</button></p>
  <p><strong>Vierte Trial:</strong> Spirit und danach Idolatry. Idolatry erst, wenn Idols statt Runes in deinen Sockets stecken, sonst verlierst du Resistances.</p>
  <h2>Ganzen Build ansehen</h2><p>Der Guide-Planer zeigt einen sehr ähnlichen Build für Level 62, 75, 88 und 96, aber ohne den Zoo. Oben im Planer wechselst du die Stufe. Den eigenen Plan kannst du in Path of Building importieren (Import/Export Build). Die Rares darin sind Platzhalter.</p>
  <p class="row"><button class="btn main" data-mpob="boss">PoB-Code vom Boss-Rudel kopieren</button><a class="btn" href="https://maxroll.gg/poe2/planner/b6eggj08" target="_blank" rel="noopener">Planer Level 62 bis 96</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide" target="_blank" rel="noopener">Maxroll-Guide (1.0)</a></p>
  <h2>Aufgaben</h2>${DATA.tasks.filter(t => t.link === "minions" && t.id !== M_TASK).map(taskHtml).join("")}`;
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
  else if ("mpob" in d) copy(d.mpob === "zoo" ? MINION_POB_ZOO : MINION_POB, "PoB-Code kopiert");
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
