"use strict";
// Seite "Minion-Umbau" mit zoombarem Passive Tree. Daten: tree-minions.js, Haken: Aufgabe "huntress-mb-tree3".
const M_TASK = "huntress-mb-tree3";
const M_STATE = { keep: ["Behalten", "#e2b04a"], out: ["Zurücknehmen", "#ff6b5c"], new: ["Neu nehmen", "#6fe08a"], attr: ["Attribut umstellen", "#7cc4ff"], later: ["Später", "#c79bff"], start: ["Start", "#f0e6cb"] };
const M_WHY = [
  "Hilft nur deinem Feuer. Deine Begleiter haben nichts davon.",
  "+25 Dexterity. Du hast danach noch 130 und brauchst nur 113.",
  "Companions deal 12% increased Damage. Ein kleiner Punkt neben Lifelong Friend, bitte im Tree zeigen lassen.",
  "Erst der kleine Punkt davor (4% Damage as Extra Chaos Damage), dann Bond of the Viper. Bringt allein etwa 9 % mehr Damage.",
  "2 mal Strength auf Intelligence. Skeletal Cleric auf Level 11 braucht 74 Intelligence, du hättest sonst 68.",
  "Je Punkt: 10% increased Armour, Evasion and Energy Shield und mehr Life für die Begleiter. Zusammen etwa 7 % mehr Effective Hit Pool.",
  "Mehr Damage und Schutz: Sturdy Ally, Captivating Companionship und die Punkte dorthin.",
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
    `<text x="${n[1]}" y="${n[2] + (n[0] === 34478 ? 330 : -150)}" class="${n[4]} ${mStep >= 0 && n[5] !== mStep ? "off" : ""}">${esc(n[4] === "start" ? "Start" : n[6])}</text>`);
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
    <div><strong>${esc(name)}</strong> <span class="dim">${count} ${count === 1 ? "Punkt" : "Punkte"}</span><br>${esc(M_WHY[i])}
    <div class="row"><button class="btn" data-mstep="${i}">${mStep === i ? "Alles zeigen" : "Im Tree zeigen"}</button>${kind === "new" && name !== "Companion Damage" ? `<button class="btn" data-mcopy="${esc(name.split(",")[0])}">Suchwort kopieren</button>` : ""}</div></div></li>`;
}
function minions() {
  const gear = (n, img, price, why, key, want, skip) => `<li><img src="img/uniques/${img}.png" alt=""><div><strong>${n}</strong><br>${why}<br><strong>Darauf achten:</strong> ${want}${skip ? `<br><span class="dim">Egal: ${skip}</span>` : ""}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Mit diesen Werten suchen</a></div><span class="num dim">${price}</span></li>`;
  const gem = (n, s) => `<tr><td><strong>${n}</strong></td><td>${s}</td></tr>`;
  const beast = (n, where, dps, when) => `<tr><td><strong>${n}</strong></td><td>${where}</td><td class="num">${dps}</td><td>${when}</td></tr>`;
  const rare = (n, key, must, also, skip) => `<li><strong>${n}</strong><br><strong>Muss:</strong> ${must}<br><strong>Auch gut:</strong> ${also}${skip ? `<br><span class="dim">Egal: ${skip}</span>` : ""}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Auf der Trade-Website suchen</a></li>`;
  return `<h1>Minion-Umbau</h1><p>Waffe, Gloves, Sylvan's Effigy, Evergrasping Ring und The Fallen Formation hast du. <strong>Leer sind noch: Helmet, Amulet, Belt, Boots, der zweite Ring und alle drei Jewel Sockets.</strong> Deshalb stirbst du gerade schnell: 1.038 Life und −35 % auf Fire, Cold und Lightning.</p>
  <p class="row"><a class="btn" href="#minions" data-mgo="tanky">Tanky werden</a><a class="btn" href="#minions" data-mgo="tree">Tree</a><a class="btn" href="#minions" data-mgo="shop">Einkaufsliste</a><a class="btn" href="#minions" data-mgo="diamond">Diamond</a><a class="btn" href="#minions" data-mgo="zoo">Deine Begleiter</a></p>
  <h2>Was jeder Schritt bringt</h2><div class="scroll"><table><tr><th>Stufe</th><th class="num">Damage der Begleiter pro Sekunde</th><th class="num">Effective Hit Pool</th></tr>
  <tr><td>Jetzt</td><td class="num">57.000</td><td class="num">1.700</td></tr>
  <tr><td>Gems umgestellt, 3 Punkte im Tree getauscht (kostet fast nichts)</td><td class="num gain">159.000</td><td class="num">1.200</td></tr>
  <tr><td>Dazu Crag Leaper und Feral Primate, Companion-Gems auf Level 15</td><td class="num gain">256.000</td><td class="num">1.200</td></tr>
  <tr><td>Dazu Helmet, Amulet, Belt, Boots, Ring und Runes in der Body Armour</td><td class="num gain">419.000</td><td class="num gain">8.400</td></tr>
  <tr><td>Belt und Ring als Minion-Version</td><td class="num gain">555.000</td><td class="num">8.000</td></tr>
  <tr><td>Dazu 2 Sapphires und Megalomaniac</td><td class="num gain">692.000</td><td class="num">8.000</td></tr>
  <tr><td>Pale Sovereign's Demand statt eines Sapphires, dazu ein weiteres Beast</td><td class="num gain">758.000</td><td class="num gain">8.700</td></tr></table></div>
  <p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Summe aller Begleiter, wenn alle treffen. Effective Hit Pool heißt: so viel Damage hältst du im Schnitt aus. Die Rares sind Beispiele, Sniper's Mark und Pain Offering sind eingerechnet. Annahme: The Fallen Formation und The Mórrigan's Balance zählen im Spiel beide.</p>
  <h2>Reihenfolge</h2><ol class="way">
  <li><strong>Gems umstellen und Tree anpassen.</strong> Das geht sofort.</li>
  <li><strong>Die fünf leeren Plätze füllen,</strong> bevor du wieder schwere Maps machst. Am meisten bringt das Amulet: etwa 40 % mehr Damage.</li>
  <li><strong>The Fallen Formation: 2 Sockets</strong> mit Artificer's Orbs, dann Greater Runes für die Resistance, die noch fehlt.</li>
  <li><strong>Crag Leaper und Feral Primate zähmen.</strong></li>
  <li><strong>Jewels kaufen,</strong> ganz zum Schluss den Diamond.</li></ol>
  <h2 id="tanky">Tanky werden</h2><p><strong>Nimm Evasion.</strong> Dein Tree verstärkt Evasion und Deflection, Energy Shield und Armour bekommen dort fast nichts. Das Wichtigste ist aber Life auf jedem Item.</p>
  <div class="scroll"><table><tr><th>Helmet und Boots als</th><th class="num">Effective Hit Pool</th></tr>
  <tr><td><strong>Evasion</strong></td><td class="num gain">8.400</td></tr><tr><td>Evasion und Energy Shield</td><td class="num">7.600</td></tr><tr><td>Armour und Evasion</td><td class="num">7.100</td></tr><tr><td>Energy Shield</td><td class="num">6.300</td></tr><tr><td>Armour</td><td class="num">5.200</td></tr><tr><td>Evasion, aber ohne Life auf den Rares</td><td class="num">5.900</td></tr></table></div>
  <ol class="way"><li><strong>Fire, Cold und Lightning Resistance auf 75 %.</strong> Dir fehlen je 110 %. Fünf Rares mit je zwei bis drei Resistances und die 2 Runes reichen dafür.</li>
  <li><strong>70 bis 90 Life auf jedem Rare,</strong> auf dem Belt gern 130.</li>
  <li><strong>Evasion Rating</strong> auf Helmet und Boots. Reine Evasion-Bases sind zum Beispiel Desert Cap und Cavalry Boots.</li>
  <li><strong>Chaos Resistance</strong>, wenn noch Platz ist. Mit Evergrasping Ring machen Gegner in der Nähe extra Chaos Damage.</li></ol>
  <p>Evasion lässt dich vielen Hits ausweichen. Ein einzelner großer Hit tut trotzdem weh, also bei Bossen weiter ausweichen.</p>
  <h2 id="tree">Der Tree</h2><p>Dein Tree mit 96 Punkten ist gut. Es lohnen sich nur noch <strong>3 Punkte raus, 3 Punkte rein</strong>, zusammen etwa 12 % mehr Damage. Dazu stellst du 2 Attribut-Punkte um.</p>
  <div class="mwrap"><div class="mview"><div class="row mlegend">${["keep", "out", "new", "attr", "later"].map(k => `<span><i style="background:${M_STATE[k][1]}"></i>${M_STATE[k][0]}</span>`).join("")}</div>
  <div id="mcanvas">${mTree()}</div><div class="row"><button class="btn" data-mzoom="0.7" aria-label="Näher">+</button><button class="btn" data-mzoom="1.4" aria-label="Weiter weg">−</button><button class="btn" data-mzoom="home">Ganzer Plan</button></div><div id="minfo">${mInfo()}</div></div>
  <ol class="msteps">${MINION_TREE.steps.map(mStepRow).join("")}</ol></div>
  <p>So findest du es im Spiel: Suchwort kopieren, im Passive Tree in das Suchfeld einfügen. Die passenden Punkte leuchten dann auf.</p>
  <h2 id="shop">Einkaufsliste</h2><p>„Muss“ steckt meist schon im Filter. „Auch gut“ ist Bonus: Hast du zwei ähnliche Items zur Auswahl, nimm das mit mehr davon. Keine Treffer? Dann im Filter zuerst Life oder Resistance senken.</p>
  <h3 class="stage">1. Die leeren Plätze</h3><ul class="plain">
  ${rare("Amulet", "amulet", "+3 to Level of all Minion Skills, Life. Danach <strong>Warlord Leader anointen</strong>: 2 mal Concentrated Liquid Fear, 1 mal Liquid Paranoia.", "increased Evasion Rating, Resistances, Strength oder Intelligence.", "Mana, Accuracy, eigener Damage.")}
  ${rare("Helmet (Evasion)", "helmet", "+2 to Level of all Minion Skills, Life, zwei Resistances.", "Evasion Rating, Deflection Rating equal to % of Evasion Rating, Chaos Resistance, Intelligence. In den Socket später <strong>Idol of Ralakesh</strong> (etwa 15 Div, nur eins erlaubt): 8 % increased Reservation Efficiency of Minion Skills. Damit passt die Bloodthief Wasp schon ohne Diamond hinein. Rechnerisch 787.000 statt 692.000 Damage. Die Resistance Rune im Helmet fällt dafür weg.", "Critical Hit Chance, Accuracy, Mana.")}
  ${rare("Boots (Evasion)", "boots", "30 % oder mehr Movement Speed, Life, zwei bis drei Resistances.", "Evasion Rating, Deflection Rating, Chaos Resistance.", "")}
  ${rare("Belt", "belt", "Life, zwei Resistances und <strong>+2 to Level of all Minion Skills</strong>. Diese Zeile gibt es nur auf Belts aus dem Genesis Tree (Breach). Zu teuer? Dann ein normaler Belt mit viel Life und drei Resistances.", "Strength, mehr Life.", "Flask- und Charm-Werte.")}
  ${rare("Zweiter Ring", "ring", "Minions deal 20 % oder mehr increased Damage, Life, Resistances. Auch diese Zeile kommt aus dem Genesis Tree.", "Minions have increased Attack and Cast Speed (fast so gut wie Damage), Minions have increased maximum Life, Chaos Resistance.", "Damage für dich selbst, Mana, Cast Speed.")}</ul>
  <p><a class="btn" href="${esc(TRADE.ringplain)}" target="_blank" rel="noopener">Billiger Ring nur mit Life und Resistances</a></p>
  <p>Später ein zweiter solcher Minion-Ring statt des Evergrasping Ring: gleicher Damage, etwa 8 % mehr Effective Hit Pool, und Gegner bekommen keinen extra Chaos Damage mehr.</p>
  <h3 class="stage">2. Die drei Jewel Sockets im Tree</h3>
  <p><strong>Megalomaniac ist ein Jewel, kein Ring.</strong> Du steckst es in einen Jewel Socket im Passive Tree. Warlord Leader kommt per Anoint auf das Amulet. Auf dem Megalomaniac brauchst du deshalb zwei andere Notables.</p><ul class="plain">
  ${rare("2 Sapphires (Rare)", "sapphire", "Minions deal 9 % oder mehr increased Damage, Minions have 3 % oder mehr increased Attack and Cast Speed.", "Minions have increased Critical Damage Bonus (etwa halb so gut wie Minion Damage), Damage taken Recouped as Life, Minion Resistances, +1 % to Maximum Cold Resistance.", "Spell Damage, Mana, Energy Shield.")}
  ${rare("Alternative: Emerald (Rare)", "jewel", "Companions deal 15 bis 18 % increased Damage. Allein stärker als Minion Damage auf dem Sapphire, dafür fehlen Attack Speed und Crit.", "increased Evasion Rating (18 % sind etwa 3 % mehr Effective Hit Pool), Companions have increased maximum Life, Movement Speed, +1 % to Maximum Lightning Resistance, Stun Threshold.", "Bow, Spear, Projectile und eigener Attack Damage.")}
  </ul><ol class="nodes gear">
  ${gear("Megalomaniac", "megalomaniac", "ab 1 Div", "Jewel. Vergibt feste Notables, ohne dass du Punkte ausgibst. Mit Armed Force und Relentless Fallen etwa 10 % mehr Damage.", "mega", "zwei von diesen: Armed Force, Relentless Fallen, Entropic Incarnation, Bringer of Order. Der Link sucht die ersten beiden.", "Emboldening Lead wirkt nur, wenn du selbst triffst. Warlord Leader hast du schon auf dem Amulet.")}</ol>
  <h3 class="stage" id="diamond">3. Pale Sovereign's Demand</h3><p><strong>Ja, es gibt einen, der sich für dich lohnt.</strong> Kauf ihn aber erst, wenn alle leeren Plätze gefüllt sind. Seine Boni zählen, wie viele deiner Items eine passende Zeile haben. Mit fünf leeren Plätzen bringt er fast nichts.</p><ol class="nodes gear">
  ${gear("Pale Sovereign's Demand", "pale-sovereigns-demand", "ab ca. 35 Div", "Ersetzt einen der beiden Sapphires. Etwa 10 % mehr Damage und 10 % mehr Effective Hit Pool.", "diamond", "<strong>Lesser Leadership, Moderate Bond und Greater Vitae.</strong> Die Namen müssen genau stimmen. Der Preis gilt für irgendeine Kombination, deine kann mehr kosten.", "alle anderen Affinities.")}</ol>
  <ul class="plain"><li><strong>Moderate Bond</strong> braucht 4 Items mit einer Minion-Zeile: Helmet, Amulet, Belt und Ring. Dann kosten Begleiter weniger Spirit, und ein weiteres Beast passt hinein (Bloodthief Wasp).</li>
  <li><strong>Greater Vitae</strong> braucht Life auf 7 Items. The Fallen Formation und Sylvan's Effigy zählen schon, dazu Helmet, Boots, Belt, Ring und Amulet mit Life. Beim siebten: volle Heilung, wenn du auf Low Life fällst, höchstens alle 30 Sekunden. Path of Building rechnet das nicht mit, du bist dann also haltbarer als in der Tabelle.</li>
  <li><strong>Mit Idol of Ralakesh im Helmet</strong> reicht dein Spirit zusammen mit dem Diamond für noch ein Beast (Bramble Ape): rechnerisch 856.000 Damage, nur 9 Spirit frei.</li>
  <li>Jewels, Flasks, Charms und Runes zählen nicht als Items.</li>
  <li><strong>Lieber noch mehr Tank:</strong> Lesser Elusion, Moderate Elusion, Greater Vitae. Effective Hit Pool 10.400, dafür etwa 14 % weniger Damage als mit der ersten Kombination. <a class="btn" href="${esc(TRADE.diamondtank)}" target="_blank" rel="noopener">Tank-Version suchen</a></li></ul>
  <h3 class="stage">Das hast du schon</h3><ul class="plain"><li><strong>The Hammer of Faith, Treefingers, Sylvan's Effigy, Evergrasping Ring:</strong> alle behalten. Marohi Erqi brauchst du nicht mehr.</li>
  <li><strong>The Fallen Formation:</strong> 15 % ist der bestmögliche Wert. Es fehlen nur die 2 Sockets mit Greater Desert, Glacial oder Storm Rune (je 18 % Resistance).</li></ul>
  <h2>Gems</h2><div class="scroll"><table><tr><th>Skill</th><th>Supports</th></tr>
  ${gem("Bär (Wild Protector)", "Feeding Frenzy II, Rapid Attacks II, Brutality II, Hulking Minions")}
  ${gem("Mighty Silverfist", "Feeding Frenzy II, Hulking Minions, Brutality II, Rapid Attacks II, Minion Mastery")}
  ${gem("Diretusk Boar", "Feeding Frenzy II, Brutality II, Rapid Attacks II, Heavy Swing, Minion Mastery")}
  ${gem("Crag Leaper und Feral Primate", "Feeding Frenzy II, Brutality II, Rapid Attacks II, Heavy Swing, Minion Mastery")}
  ${gem("Pain Offering", "Prolonged Duration II. Stärkt deine Begleiter, braucht ein Skelett in der Nähe. Bringt etwa ein Drittel mehr Damage.")}
  ${gem("Skeletal Cleric", "Level 11, 74 Intelligence. Nur als Skelett für Pain Offering, keine Supports nötig.")}
  ${gem("Sniper's Mark", "Auf Bosse und starke Rares. Sylvan's Effigy gibt den Bonus nur gegen markierte Ziele.")}</table></div>
  <ul class="plain"><li><strong>Pure Brutality raus, Brutality II rein.</strong> Mit deinem neuen Tree machen die Begleiter auch Cold und Chaos Damage. Pure Brutality würde das wegwerfen.</li>
  <li>Silverfist und Boar stehen auf Level 11. Mit deinen 130 Dexterity geht Level 15 sofort.</li>
  <li>Raus: Raging Spirits, Solar Orb, Frost Bomb, Elemental Weakness.</li></ul>
  <h2>So spielst du es</h2><ol class="way"><li>Vorlaufen, die Begleiter springen die Gegner an. Beweg dich um sie herum statt davor.</li><li>Bei Rares und Bossen Sniper's Mark, dann Pain Offering.</li><li>Alles andere ist Ausweichen. Dein eigener Schlag wäre nur etwa 2 % vom Gesamtschaden.</li></ol>
  <h2 id="zoo">Der Zoo</h2><p>Jedes weitere Beast ist reiner Gewinn, solange dein Spirit reicht.</p>
  <h3 class="stage">Deine Begleiter mit allen Items aus der Liste</h3><div class="scroll"><table><tr><th>Begleiter</th><th>Wo zähmen</th><th class="num">Damage</th><th>Wann</th></tr>
  ${beast("Bär", "Ascendancy", "159.000", "hast du")}
  ${beast("Mighty Silverfist", "Jungle Ruins", "109.000", "hast du")}
  ${beast("Diretusk Boar", "Infested Barrens, Maps: Steppe, Sump", "131.000", "hast du")}
  ${beast("Crag Leaper", "Vastiri Outskirts (Akt 2), Maps", "105.000", "als Nächstes zähmen")}
  ${beast("Feral Primate", "Jungle Ruins (Akt 3), Maps", "95.000", "als Nächstes zähmen")}
  ${beast("Azmerian Wolf", "steckt in Sylvan's Effigy", "67.000", "hast du")}
  ${beast("Bloodthief Wasp", "Sandswept Marsh (Akt 3), Maps", "92.000", "mit Idol of Ralakesh oder Diamond")}</table></div>
  <ul class="plain"><li>Nur Rare Beasts lassen sich zähmen. Gut sind Hasted, extra Crits und Extra Damage. Ein Beast behält bis zu vier Modifier.</li>
  <li>Jedes Beast kostet einen Prozentsatz deines Spirits. Mehr Spirit hilft also kaum, Reservation Efficiency schon. Mit fünf Beasts und dem Bär bleiben etwa 30 Spirit frei, für ein weiteres brauchst du Idol of Ralakesh oder den Diamond.</li>
  <li><strong>Zekoa brauchst du nicht.</strong> Er macht in Path of Building genauso viel Damage wie Silverfist.</li></ul>
  <p><strong>Vierte Trial:</strong> Spirit und danach Idolatry. Idolatry erst, wenn Idols statt Runes in deinen Sockets stecken, sonst verlierst du Resistances.</p>
  <h2>Ganzen Build ansehen</h2><p>Der Guide-Planer zeigt einen sehr ähnlichen Build für Level 62, 75, 88 und 96, aber ohne den Zoo. Oben im Planer wechselst du die Stufe. Den eigenen Plan kannst du in Path of Building importieren (Import/Export Build). Die Rares darin sind Beispiele.</p>
  <p class="row"><button class="btn main" data-mpob="boss">PoB-Code: fünf Rares gekauft</button><button class="btn" data-mpob="max">PoB-Code: mit Minion-Belt, Ring und Jewels</button><button class="btn" data-mpob="zoo">PoB-Code: mit Diamond</button><a class="btn" href="https://maxroll.gg/poe2/planner/b6eggj08" target="_blank" rel="noopener">Planer Level 62 bis 96</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide" target="_blank" rel="noopener">Maxroll-Guide (1.0)</a></p>
  <h2>Aufgaben</h2>${DATA.tasks.filter(t => t.link === "minions" && t.id !== M_TASK && !t.title.startsWith("Überholt")).map(taskHtml).join("")}`;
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
