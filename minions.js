"use strict";
// Seite "Minion-Zoo" mit zoombarem Passive Tree. Daten: tree-minions.js.
const M_STATE = { keep: ["Behalten", "#e2b04a"], out: ["Zurücknehmen", "#ff6b5c"], new: ["Neu nehmen", "#6fe08a"], attr: ["Attribut umstellen", "#7cc4ff"], later: ["Später", "#c79bff"], start: ["Start", "#f0e6cb"] };
const M_WHY = ["3 Punkte, etwa 6 % mehr Effective Hit Pool. Im Laufen noch mehr Evasion."];
let mBox = null, mStep = -1, mNode = null, mDrag = null;
const mNodes = new Map(MINION_TREE.nodes.map(n => [n[0], n]));
const mBounds = (p, m) => { const xs = p.map(n => n[1]), ys = p.map(n => n[2]), x = Math.min(...xs) - m, y = Math.min(...ys) - m; return [x, y, Math.max(...xs) + m - x, Math.max(...ys) + m - y]; };
const mHome = () => mBounds(MINION_TREE.nodes.filter(n => ["keep", "new", "start"].includes(n[4])), 500);
const mKey = () => "";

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
    <div class="row"><button class="btn" data-mstep="${i}">${mStep === i ? "Alles zeigen" : "Im Tree zeigen"}</button>${kind === "new" ? `<button class="btn" data-mcopy="${esc(name.split(",")[0])}">Suchwort kopieren</button>` : ""}</div></div></li>`;
}
function minions() {
  const gear = (n, img, price, why, key, want, skip) => `<li><img src="img/uniques/${img}.png" alt=""><div><strong>${n}</strong><br>${why}<br><strong>Darauf achten:</strong> ${want}${skip ? `<br><span class="dim">Egal: ${skip}</span>` : ""}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Mit diesen Werten suchen</a></div><span class="num dim">${price}</span></li>`;
  const gem = g => `<li class="gem"><h3>${esc(g.name)}</h3><p class="dim">${esc(g.meta)}</p><p>${esc(g.todo)}</p>${g.sup.length ? `<ol>${g.sup.map(([n, has]) => `<li><span>${esc(n)}</span>${has ? `<span class="dim">hast du</span>` : `<strong class="gain">einsetzen</strong>`}</li>`).join("")}</ol>` : ""}</li>`;
  const open = GEMS.filter(g => g.todo), ready = GEMS.filter(g => !g.todo);
  const rare = (n, key, must, also, skip) => `<li><strong>${n}</strong><br><strong>Muss:</strong> ${must}<br><strong>Auch gut:</strong> ${also}${skip ? `<br><span class="dim">Egal: ${skip}</span>` : ""}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Auf der Trade-Website suchen</a></li>`;
  return `<h1>Dein Minion-Zoo</h1><p>Dein Team steht: Bär, Azmerian Wolf, Boar, Hulk, Werewolf Prowler, Zekoa und Wolf Pack, mit <strong>Haste Aura, Extra Physical Damage Aura und All Damage Shocks</strong>. Das sind etwa <strong class="gain">1,1 Millionen Damage</strong> gegen markierte Gegner, die Team-Modifier kommen noch obendrauf. <strong>Das Team bleibt so.</strong> Gems und Tree sind fertig, der Rest kommt aus Items: Damit geht noch fast das Doppelte.</p>
  <p class="row"><a class="btn main" href="#minions" data-mgo="next">Nächste To-dos</a><a class="btn" href="#minions" data-mgo="ring">Ring</a><a class="btn" href="#minions" data-mgo="mark">Mark</a><a class="btn" href="#minions" data-mgo="sceptre">Sceptre</a><a class="btn" href="#minions" data-mgo="gems">Gems</a><a class="btn" href="#minions" data-mgo="auras">Beasts zähmen</a><a class="btn" href="#minions" data-mgo="mods">Mod-Ranking</a><a class="btn" href="#minions" data-mgo="shop">Einkaufsliste</a><a class="btn" href="#minions" data-mgo="tree">Tree</a><a class="btn" href="#minions" data-mgo="corrupt">Gems corrupten</a></p>
  <h2 id="next">Deine nächsten To-dos</h2><p>Von oben nach unten. Aufklappen zeigt die Schritte zum Abhaken.</p>
  ${DATA.tasks.filter(t => t.link === "minions" && !t.old).map(taskHtml).join("")}
  <h2>Was jeder Schritt bringt</h2><div class="scroll"><table><tr><th>Schritt</th><th class="num">Kosten</th><th class="num">Damage pro Sekunde</th><th class="num">Effective Hit Pool</th></tr>
  <tr><td>Jetzt, mit Mark</td><td class="num"></td><td class="num">1.100.000</td><td class="num">12.200</td></tr>
  <tr><td>1. Ring mit Minions Break Armour</td><td class="num">Craft, ca. 10 Div</td><td class="num gain">1.420.000</td><td class="num">12.900</td></tr>
  <tr><td>2. Carved Majesty</td><td class="num">ca. 24 Div</td><td class="num gain">1.630.000</td><td class="num">12.900</td></tr>
  <tr><td>3. Drei gute Sapphires</td><td class="num">Preis offen</td><td class="num gain">1.740.000</td><td class="num">12.600</td></tr>
  <tr><td>4. Neuer Sceptre mit 5 Supports im Wolf</td><td class="num">ca. 4 Div plus Sceptre</td><td class="num gain">1.780.000</td><td class="num">12.700</td></tr>
  <tr><td>5. Helmet mit +1 als Corruption</td><td class="num">Preis offen</td><td class="num gain">1.920.000</td><td class="num">12.700</td></tr>
  <tr><td>6. Minion-Ring statt Beast Whorl</td><td class="num">Preis offen</td><td class="num gain">2.020.000</td><td class="num">12.600</td></tr></table></div>
  <p>Ein besserer Zekoa kommt extra dazu: mit Extra Crits etwa 8 %.</p><p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Summe aller Begleiter, wenn alle treffen. Ab Schritt 1 gegen Gegner mit vollständig gebrochener Armour, ab Schritt 2 dazu mit Onslaught. Die Modifier deiner Beasts sind nirgends mitgerechnet. Gerechnet auf dauerhaft markierte Gegner (Voltaic Mark), ohne Mark sind es jetzt etwa 810.000. Wolf Pack zählt mit 6 Wölfen. Die Rares sind Beispiele. Preise vom 1. Januar.</p>

  <h2 id="ring">Dein Ring: welche Resistances?</h2>
  <p><strong>Am einfachsten: Tausch den Evergrasping Ring, nicht Beast Whorl.</strong> Evergrasping hat keine Resistances, also braucht der neue auch keine. Alles andere bleibt, wie es ist.</p>
  <div class="scroll"><table><tr><th>Du ersetzt</th><th class="num">Fire</th><th class="num">Cold</th><th class="num">Lightning</th><th class="num">Damage mit Beispiel-Ring</th></tr>
  <tr><td><strong>Evergrasping Ring</strong> (mein Tipp)</td><td class="num gain">0 %</td><td class="num gain">0 %</td><td class="num gain">0 %</td><td class="num">1.430.000</td></tr>
  <tr><td>Beast Whorl</td><td class="num">mindestens 13 %</td><td class="num">mindestens 6 %</td><td class="num">mindestens 38 %</td><td class="num">1.460.000</td></tr></table></div>
  <p>Gleicher Ring in beiden Fällen: Minions Break Armour, 25 % Minion Damage, 100 Life. Der Unterschied ist nur 2 %, aber ohne Resistances findest du viel leichter einen.</p>
  <ul class="plain"><li><strong>Muss:</strong> Minions Break Armour, 2 bis 4 %.</li><li><strong>Auch gut:</strong> Minion Damage (ab 18 %), Minion Attack and Cast Speed, Life.</li><li><strong>Für später:</strong> 8 % Cold Resistance. Dann passt Carved Majesty sofort dazu.</li><li class="dim">Egal: alles andere.</li></ul>
  <p class="row"><a class="btn main" href="${esc(TRADE.breakring)}" target="_blank" rel="noopener">Ring für den Evergrasping-Platz</a><a class="btn" href="${esc(TRADE.breakringany)}" target="_blank" rel="noopener">Nur mit Break Armour</a><a class="btn" href="${esc(TRADE.breakringres)}" target="_blank" rel="noopener">Ring für den Beast-Whorl-Platz</a></p>

  <h2 id="mark">Welche Supports ins Mark?</h2>
  <p>Direkt mehr Damage gibt kein Support. <strong>Lohnend ist, was das Mark länger auf dem Gegner hält</strong> oder die Armour schneller bricht.</p>
  <div class="scroll"><table><tr><th>Support</th><th>Was er macht</th><th>Für dich</th></tr>
  <tr><td><strong>Prolonged Duration II</strong></td><td>35 % längere Dauer</td><td><strong class="gain">Jetzt einsetzen.</strong> Du musst seltener neu markieren</td></tr>
  <tr><td><strong>Eternal Mark</strong></td><td>Mark wird beim ersten Auslösen nicht verbraucht</td><td><strong class="gain">Jetzt einsetzen,</strong> als Sicherheit. Hilft nur, falls jemand den Gegner electrocuted</td></tr>
  <tr><td><strong>Mark for Death II</strong></td><td>Armour Break wirkt auf den markierten Gegner 40 % stärker</td><td><strong class="gain">Mit dem neuen Ring,</strong> dann statt Prolonged Duration II</td></tr>
  <tr><td>Charged Mark</td><td>Shocked Ground, wenn das Mark auslöst</td><td>nein, das soll es ja nicht, und Shock hast du schon</td></tr>
  <tr><td>Mark of Siphoning I und II</td><td>Mana, bei II auch Life, aus deinen eigenen Treffern</td><td>nein, du schlägst kaum selbst</td></tr>
  <tr><td>Cooldown Recovery</td><td>kürzerer Cooldown</td><td>nein, der ist nur 0,5 Sekunden</td></tr></table></div>
  <p><strong>Warum nicht alle drei?</strong> Prolonged Duration II und Mark for Death II brauchen je 5 Strength. Du hast 94 und brauchst jetzt schon 85, es passt also nur einer. <strong>Das Mark selbst bleibt auf Level 17:</strong> Mehr Level helfen deinen Begleitern nicht.</p>

  <h2 id="sceptre">Lohnt sich ein neuer Sceptre?</h2>
  <p><strong>Ja, aber erst nach dem Ring.</strong> Er bringt etwa 3 % mehr Damage für rund 4 Div plus den Sceptre. Ein normaler Sylvan's Effigy kostet fast nichts, einer mit guten Werten mehr.</p>
  <div class="scroll"><table><tr><th>Was</th><th class="num">Mehr Damage</th></tr>
  <tr><td>Fünfter Support im Azmerian Wolf (Heavy Swing)</td><td class="num">etwa 2 %</td></tr>
  <tr><td>100 % statt 93 % gegen Marked targets</td><td class="num">etwa 1,5 %</td></tr>
  <tr><td>Nur 80 % gegen Marked targets</td><td class="num">etwa 3 % weniger</td></tr></table></div>
  <ul class="plain"><li><strong>Muss:</strong> nicht corrupted, mindestens 93 % gegen Marked targets, Azmerian Wolf Level 19.</li><li><strong>Muss:</strong> mindestens +9 to all Attributes. Sonst fehlt dir Strength, um Heavy Swing und Mark for Death II zusammen zu tragen.</li><li class="dim">Egal: Spirit, 50 % reichen schon. Auch Quality und Life Regeneration.</li></ul>
  <ol class="way"><li><strong>Erst die Sockets, dann das Idol.</strong> Jeweller's Orbs für 5 Sockets kosten zusammen etwa 0,3 Div. Ich vermute nur, dass es an der Corruption lag. So verlierst du wenig, falls nicht.</li><li><strong>Primate Idol</strong> für rund 3,2 Div einsetzen. Deins steckt im alten Sceptre fest.</li><li><strong>Den neuen nicht corrupten.</strong></li></ol>
  <p class="row"><a class="btn main" href="${esc(TRADE.newsceptre)}" target="_blank" rel="noopener">Passenden Sylvan's Effigy suchen</a></p>

  <h2 id="craft">Dein Craft: Ring mit Minions Break Armour</h2>
  <p>Du suchst den Prefix <strong>Minions Break Armour equal to (2-4)% of Physical damage dealt</strong>. Deine Begleiter zerstören damit die Armour des Gegners. Danach schützt sie ihn nicht mehr, und er nimmt 25 % mehr Physical Damage. Das hilft dem ganzen Team, und genau dieser Effekt fehlt dir noch.</p>
  <p class="row"><a class="btn main" href="${esc(TRADE.breakring)}" target="_blank" rel="noopener">1. Was kostet ein fertiger Ring?</a><a class="btn" href="${esc(TRADE.craftring)}" target="_blank" rel="noopener">2. Ringe zum Craften suchen</a></p>
  <p>Kostet ein fertiger Ring weniger als etwa 10 Div, kauf ihn einfach.</p>
  <h3 class="stage">Das brauchst du</h3><div class="scroll"><table><tr><th>Was</th><th class="num">Preis pro Versuch</th><th>Wofür</th></tr>
  <tr><td><strong>Rare Ring</strong> mit freiem Prefix</td><td class="num">so billig wie möglich</td><td>nicht corrupted, noch nie desecrated</td></tr>
  <tr><td><strong>Altered Collarbone</strong></td><td class="num">0,8 Div</td><td>bringt den gesuchten Mod als Möglichkeit mit</td></tr>
  <tr><td><strong>Omen of Sinistral Necromancy</strong></td><td class="num">0,3 Div</td><td>es kommen nur Prefixes</td></tr></table></div>
  <p><strong>Guter Ring zum Start:</strong> mindestens 18 % Minion Damage und ein freier Prefix. Life und Minion Attack and Cast Speed sind ein Bonus. Resistances brauchst du nicht, nur 8 % Cold wären praktisch.</p>
  <h3 class="stage">So geht es</h3><ol class="way">
  <li><strong>Omen aktivieren:</strong> Rechtsklick auf Omen of Sinistral Necromancy.</li>
  <li><strong>Altered Collarbone auf den Ring.</strong> Er bekommt einen verdeckten Mod.</li>
  <li><strong>Am Well of Souls aufdecken.</strong> Du siehst drei Mods und suchst dir einen aus.</li>
  <li><strong>Minions Break Armour dabei?</strong> Nehmen, egal ob 2, 3 oder 4 %.</li>
  <li><strong>Nicht dabei?</strong> Der Ring ist durch, jeder geht nur einmal. Weiter mit dem nächsten.</li>
  <li><strong>Am Ende:</strong> Necrotic Catalysts (je 0,04 Div) bis 20 % Quality, das stärkt die Minion-Mods.</li></ol>
  <p><strong>Budget:</strong> Mit 10 Div schaffst du etwa 6 bis 7 Versuche, wenn die Ringe wenig kosten. Die genaue Chance ist nicht bekannt. Es gibt 8 solche besonderen Prefixes, dazu können normale kommen. Besser als etwa 1 von 3 pro Versuch ist es also wohl nicht. Hast du nach 7 Versuchen nichts, hör auf und kauf einen fertigen.</p>
  <p class="dim"><strong>Omen of Abyssal Echoes</strong> (2,9 Div) würfelt die drei Mods einmal neu. Das lohnt sich nur bei einem teuren Ring, sonst ist ein neuer Versuch billiger. Quellen: poe2db, RaidDex, MaxDPS. Nicht im Spiel getestet.</p>

  <h2 id="gems">Gems: das ist noch zu tun</h2><ul class="gems">${open.filter(g => !g.later).map(gem).join("")}</ul>
  <h3 class="stage">Fertig, nichts ändern</h3><ul class="plain">${ready.map(g => `<li><strong>${esc(g.name)}:</strong> ${esc(g.meta)}.</li>`).join("")}
  <li><strong>Discipline:</strong> anlassen. Es kostet dich laut Path of Building kein Spirit und bringt etwa 4 % mehr Effective Hit Pool. Mein früherer Tipp, es auszuschalten, war falsch.</li></ul>
  <details><summary>Warum diese Supports?</summary><ul class="plain">
  <li><strong>Feeding Frenzy II:</strong> 35 % more Damage, der stärkste Support. Dafür bekommen die Begleiter 30 % more Damage ab. Sie beleben sich selbst wieder, das ist also in Ordnung.</li>
  <li><strong>Brutality II statt Pure Brutality:</strong> Dein Tree gibt den Begleitern extra Cold und Chaos Damage. Pure Brutality würde das wegwerfen.</li>
  <li><strong>Rapid Attacks II:</strong> 20 % increased Attack Speed.</li>
  <li><strong>Heavy Swing:</strong> 35 % more Physical Damage für 10 % less Attack Speed. Unterm Strich ein klares Plus.</li>
  <li><strong>Minion Mastery:</strong> +1 Gem-Level, etwa 7 % mehr Damage. Heft ist etwas besser, braucht aber Strength.</li>
  <li><strong>Heft:</strong> 30 % more maximum Physical Damage. Bringt etwa 6 % mehr als Minion Mastery. Es sitzt bei dir schon in allen großen Beasts und im Bären.</li>
  <li><strong>Hulking Minions:</strong> 10 % mehr Damage und mehr Life, kostet sonst aber 30 % mehr Spirit. Darum nur bei Bär und Azmerian Wolf, die kosten kein Spirit.</li>
  </ul></details>

  <h2 id="auras">Beasts zähmen</h2><p><strong>Dein Team bleibt, wie es ist.</strong> Offen ist nur ein besserer Zekoa. Die Listen brauchst du nur, wenn du später doch mal tauschen willst.</p>
  <details><summary>Listen: welche Beasts und Modifier sich lohnen</summary><h3 class="stage">Fangen oder töten?</h3><ol class="way">
  <li><strong>Steht ein Team-Modifier dabei, den du noch nicht hast?</strong> Das ist jetzt vor allem <strong>Breaks Armour: fangen.</strong> Hier ist auch ein schwächeres Beast gut, denn der Modifier hilft allen.</li>
  <li><strong>Sonst Extra Crits oder Enraged?</strong> Fangen, wenn das Beast in einer der Tabellen unten steht oder klein ist.</li>
  <li><strong>Nur Hasted oder Extra Chaos Damage?</strong> Nur als Übergang, wenn du gerade einen freien Platz hast.</li>
  <li><strong>Nichts davon?</strong> Töten und weiter.</li></ol>
  <p><strong>Haste Aura, Extra Physical Damage Aura und All Damage Shocks hast du schon.</strong> Jeder zählt nur einmal, von den großen fehlt dir nur noch <strong>Breaks Armour</strong>. Hast du den Ring, brauchst du auch das nicht mehr. Ein Beast mit einem davon lohnt sich trotzdem, wenn es ein schwächeres mit demselben Modifier ersetzt. Von jeder Art geht nur eins.</p>
  <h3 class="stage">Kleine Beasts</h3><p>Du hast nur etwa <strong>4 % Spirit frei</strong>, mit 20 % Quality auf Zekoa 6 %. Ein kleines Beast passt darum nur im Tausch: <strong>mit All Damage Shocks statt dem Werewolf Prowler.</strong> Danach sind etwa 12 % frei, das reicht genau für eine <strong>Bloodthief Wasp</strong> dazu. Ein Beast mit <strong>Breaks Armour</strong> kann auch Wolf Pack ersetzen.</p>
    <div class="scroll"><table><tr><th>Beast</th><th>Maps</th><th class="num">Spirit</th><th class="num">Damage gegen Hulk</th><th>Haste Aura möglich?</th></tr>
  <tr><td><strong>Crag Leaper</strong></td><td>keine feste bekannt</td><td class="num">12 %</td><td class="num">+26 %</td><td>nein</td></tr>
  <tr><td><strong>Rasp Scavenger</strong> (kleinste Größe)</td><td>Confluence</td><td class="num">14 %</td><td class="num">+17 %</td><td>ja</td></tr>
  <tr><td><strong>Bramble Ape</strong></td><td>Untainted Paradise</td><td class="num">13 %</td><td class="num">+16 %</td><td>ja</td></tr>
  <tr><td><strong>Swarming Wasp</strong></td><td>Trenches</td><td class="num">13 %</td><td class="num">+14 %</td><td>nein</td></tr>
  <tr><td><strong>Plague Swarm</strong></td><td>keine feste bekannt</td><td class="num">13 %</td><td class="num">+14 %</td><td>nein</td></tr>
  <tr><td><strong>Winged Fiend</strong></td><td>Alpine Ridge</td><td class="num">14 %</td><td class="num">+10 %</td><td>ja</td></tr>
  <tr><td><strong>Vilespit Gull</strong></td><td>keine feste bekannt</td><td class="num">14 %</td><td class="num">+10 %</td><td>ja</td></tr>
  <tr><td><strong>Bloodthief Wasp</strong></td><td>keine feste bekannt</td><td class="num">11 %</td><td class="num">+9 %</td><td>nein</td></tr>
  <tr><td><strong>Rotting Crow</strong></td><td>keine feste bekannt</td><td class="num">12 %</td><td class="num">+7 %</td><td>ja</td></tr></table></div>
  <h3 class="stage">Große Beasts: statt Bramble Hulk</h3><p>Dein Hulk kostet 22 % Spirit, jedes dieser Beasts macht mehr Damage. Tausch nur, wenn du dadurch keinen Team-Modifier verlierst.</p>
  <div class="scroll"><table><tr><th>Beast</th><th>Maps</th><th class="num">Spirit</th><th class="num">Damage gegen Hulk</th><th>Haste Aura möglich?</th></tr>
  <tr><td><strong>Sun Clan Scavenger</strong></td><td>Savannah, Mesa, Wetlands, Precursor Tower</td><td class="num">22 %</td><td class="num">+69 %</td><td>nein</td></tr>
  <tr><td><strong>Dune Lurker</strong></td><td>keine feste bekannt</td><td class="num">20 %</td><td class="num">+39 %</td><td>nein</td></tr>
  <tr><td><strong>Tombshrieker</strong></td><td>Ancient, Eastern und Western Gateway, The Matriarch Halls, The Patriarch Halls</td><td class="num">18 %</td><td class="num">+31 %</td><td>ja</td></tr>
  <tr><td><strong>Winged Horror</strong></td><td>keine feste bekannt</td><td class="num">18 %</td><td class="num">+31 %</td><td>ja</td></tr>
  <tr><td><strong>Plague Nymph</strong></td><td>Hive</td><td class="num">17 %</td><td class="num">+29 %</td><td>ja</td></tr>
  <tr><td><strong>Antlion Charger</strong></td><td>Woodland</td><td class="num">22 %</td><td class="num">+28 %</td><td>ja</td></tr>
  <tr><td><strong>Rasp Scavenger</strong> (größte)</td><td>Confluence</td><td class="num">17 %</td><td class="num">+27 %</td><td>ja</td></tr>
  <tr><td><strong>Porcupine Goliath</strong></td><td>keine feste bekannt</td><td class="num">18 %</td><td class="num">+27 %</td><td>ja</td></tr>
  <tr><td><strong>Brimstone Crab</strong></td><td>Crimson Shores</td><td class="num">17 %</td><td class="num">+26 %</td><td>ja</td></tr>
  <tr><td><strong>Caustic Crab</strong></td><td>Untainted Paradise</td><td class="num">17 %</td><td class="num">+26 %</td><td>ja</td></tr>
  <tr><td><strong>Chaw Mongrel</strong></td><td>keine feste bekannt</td><td class="num">16 %</td><td class="num">+24 %</td><td>ja</td></tr></table></div>
  <p class="dim">Damage bei gleichem Gem-Level und gleichen Supports, ohne Modifier und ohne +1. Spirit gilt für 20 % Quality und deinen Tree. Haste Aura ist aus dem Tempo der Beasts abgeleitet, nicht im Spiel geprüft. „Keine feste bekannt“ heißt: kommt in Maps vor, aber Path of Building nennt keine bestimmte.</p>
  <p><strong>Lohnt sich ohne Team-Modifier nicht:</strong> Quill Crab, Porcupine Crab, Venomous Crab, Jellycrab, Quadrilla, Alpha Primate, Vile Vulture, Werewolf Prowler, Tendril Prowler, Fungal Wolf, Rotten Wolf.</p>
  <h3 class="stage">Welche Art ist das?</h3><p>Der Name eines Rares ist zufällig, zum Beispiel „Stoneroar“. Fahr mit der Maus über ein normales Monster, das genauso aussieht: Dort steht die Art. Geht das nicht, entscheide nach der Größe. So groß wie du oder kleiner ist meistens eins von den kleinen.</p>
  </details><h3 class="stage">So zähmst du</h3><ol class="way">
  <li><strong>Tame Beast bereithalten.</strong> Ein Gem mit 5 Sockets und 20 % Quality. Den mit 23 % Quality und +1 hebst du für ein Beast mit einem Team-Modifier und dazu Extra Crits oder Enraged auf.</li>
  <li><strong>Mit den Begleitern auf etwa 15 % Life bringen,</strong> dann alle ausschalten, auch Bär und Azmerian Wolf. Sonst töten sie das Beast.</li>
  <li><strong>Tame Beast wirken und selbst töten.</strong> Dafür hast du etwa 10 Sekunden.</li>
  <li><strong>Spirit prüfen.</strong> Laut einem Guide kosten mehr Modifier mehr Spirit.</li></ol>
  <h3 class="stage" id="zekoa">Zekoa neu fangen?</h3><p>Ja, wenn deiner weder Extra Crits noch Enraged hat. Mit Extra Crits macht er etwa 56 % mehr Damage, das sind rund 8 % für das ganze Team.</p>
  <details open><summary>So bekommst du Zekoa mit guten Modifiern</summary><ol class="way">
  <li><strong>Keine Riverside oder Rupture mehr?</strong> Nimm das Unique Tablet <strong>Anoint in Blood</strong> mit der Zeile <strong>Map contains Zekoa, the Headcrusher and many packs of brutish quadrapeds</strong>. Es setzt ihn in fast jede Map, nur nicht in Hunting Grounds. Die Zeile muss dabeistehen, es gibt viele andere Varianten. <a class="btn" href="${esc(TRADE.zekoatablet)}" target="_blank" rel="noopener">Tablet suchen</a></li>
  <li><strong>Gratis:</strong> In der Atlas-Suche auch <strong>Domain of Great Apes</strong> eintippen. Auch dort wartet Zekoa.</li>
  <li><strong>Gute Modifier:</strong> in die anderen Tablet-Slots Rare Tablets mit dem Suffix <strong>Unique Monsters have 1 additional Rare Modifier</strong>. 3 Slots gibt es ab 6 Modifiers auf der Waystone.</li>
  <li><strong>Vor dem Kampf deinen jetzigen Zekoa ausschalten,</strong> es geht nur ein Unique Beast gleichzeitig.</li>
  <li><strong>Nur bei Extra Crits oder Enraged zähmen,</strong> sonst töten.</li></ol></details>
  <h3 class="stage" id="spirit">Brauchst du mehr Spirit?</h3><p>Nein, kauf keinen dazu. Beasts kosten Prozent, für sie ist die Menge fast egal. Fest kostet nur noch Wolf Pack (33). Besser ist Reservation Efficiency.</p>

  <h3 class="stage" id="mods">Alle Modifier im Ranking</h3><div class="scroll"><table><tr><th>Rang</th><th>Modifier</th><th>Mehr Damage</th></tr>
  <tr><td><strong>S</strong></td><td>All Damage Shocks</td><td>alle +20 %, solange der Gegner geschockt ist</td></tr>
  <tr><td><strong>S</strong></td><td>Haste Aura</td><td>alle +13 bis 16 %</td></tr>
  <tr><td><strong>S</strong></td><td>Breaks Armour</td><td>alle etwa +14 %, sobald die Armour ganz gebrochen ist</td></tr>
  <tr><td><strong>A</strong></td><td>Extra Physical Damage Aura</td><td>alle +7 %</td></tr>
  <tr><td><strong>A</strong></td><td>Extra Crits</td><td>nur das Beast: +21 bis 26 %, Zekoa +56 %</td></tr>
  <tr><td><strong>A</strong></td><td>Enraged</td><td>nur das Beast: +22 bis 24 %, hält auch mehr aus</td></tr>
  <tr><td><strong>B</strong></td><td>Hasted</td><td>nur das Beast: +17 bis 19 %</td></tr>
  <tr><td><strong>B</strong></td><td>Extra Chaos Damage</td><td>nur das Beast: +15 bis 18 %</td></tr>
  <tr><td><strong>B</strong></td><td>Trail of Lightning, All Damage Impales, Periodically Enrages</td><td>gut, aber nicht genau berechnet</td></tr>
  <tr><td><strong>C</strong></td><td>Extra Fire, Cold oder Lightning Damage</td><td>nur das Beast: +3 bis 5 % gegen Bosse</td></tr>
  <tr><td><strong>C</strong></td><td>All Damage Ignites, Always Poisons, Always Bleeds</td><td>kleiner Bonus</td></tr>
  <tr><td><strong>C</strong></td><td>Temporary Invulnerability Aura (die beste davon), Energy Shield Aura, Elemental Resistance Aura, Temporal Bubble, Hinder Aura, Heals Allies</td><td>hilft beim Überleben</td></tr>
  <tr><td><strong>D</strong></td><td>Resistances, Accurate, Evasive, Siphons, Volatile, Explosionen, Minion-Modifier</td><td>egal</td></tr></table></div>
  <p><strong>Faustregel:</strong> Ein Modifier aus S reicht zum Zähmen. S plus A oder B ist ein Beast zum Behalten.</p>
  <p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Quellen: RaidDex, Maxroll, Poe-Vault, Path of Muffins.</p>

  <h2 id="shop">Einkaufsliste</h2><h3 class="stage">Drei gute Sapphires</h3><ul class="plain">
  ${rare("Rare Sapphire, drei Stück", "sapphire", "Minions deal 10 % oder mehr increased Damage, Minions have 3 % oder mehr increased Attack and Cast Speed, Minions have 16 % oder mehr increased Critical Damage Bonus", "Minion Resistances", "alles für dich selbst")}</ul>
  <p>Jeder bringt etwa 2,5 %, alle drei zusammen etwa 7 %. Ohne den Critical Damage Bonus bringt ein neuer fast nichts.</p>
  <h3 class="stage">Megalomaniac: nur beobachten</h3><p>Er ist auf <strong>1 Stück begrenzt</strong>. Mit zwei passenden Notables gibt es gerade nur einen, für 750 Div. Mit den beiden besten bringt er etwa 4 % mehr als ein guter Sapphire. Ich würde höchstens 30 Div zahlen. Am besten sind <strong>Relentless Fallen</strong> und <strong>Armed Force</strong>.</p>
  <p class="row"><a class="btn" href="${esc(TRADE.mega)}" target="_blank" rel="noopener">Megalomaniac: Markt prüfen</a></p>
  <h3 class="stage">Carved Majesty</h3><p>Ein Idol für die Gloves, etwa 24 Div: <strong>Companions gain Onslaught for 4 seconds on Hitting your Marked targets.</strong> Wirkt also nur bei markierten Gegnern. Du verlierst dafür 18 % Cold Resistance aus der Rune. 10 % hast du übrig, <strong>es fehlen also 8 % Cold,</strong> am besten auf dem neuen Ring.</p>
  <h3 class="stage">Luxus, wenn noch Geld da ist</h3><ul class="plain">
  ${rare("Minion-Ring statt Beast Whorl", "luxring", "Minions deal 18 % oder mehr increased Damage, Minions have 6 % oder mehr increased Attack and Cast Speed, dazu mindestens 13 % Fire, 6 % Cold und 38 % Lightning Resistance", "Minion Crit, Life", "Minion Life, Minion Resistances")}
  ${rare("Helmet mit +3 Minion Skills", "luxhelmet", "+2 to Level of all Minion Skills und dazu +1 als Corruption", "Life, Cold und Chaos Resistance, Evasion", "Mana")}</ul>
  <p>Der Helmet bringt etwa 7 %, der Ring etwa 5 %. Preise habe ich keine, schau erst nach.</p>
  <h3 class="stage">Lohnt sich nicht</h3><p><strong>Rare Two Hand Mace craften:</strong> selbst mit drei fast perfekten Prefixes nur etwa 6 % besser als dein Hammer. <strong>Mehr Spirit:</strong> bringt nichts. <strong>Headhunter und Mageblood:</strong> helfen dir, nicht deinen Begleitern.</p>
  <h3 class="stage">Später: mehr Chaos Resistance</h3><p>Der neue Belt hat dich 20 % Chaos Resistance gekostet, du bist bei 50 %. Wenn du mal ein Rare tauschst, achte darauf. Fire, Cold und Lightning sind mit dem Hammer voll.</p>
  <h3 class="stage" id="diamond">Pale Sovereign's Demand: erst mal nicht</h3><p>Der Diamond kostet ab 39 Div und macht dich nur zäher, solange kein weiteres Beast dazukommt. Dafür fehlt dir dann Intelligence. </p>
  <h3 class="stage">Das bleibt</h3><p>The Hammer of Faith, der Belt, Treefingers, Beast Whorl, The Fallen Formation, Amulet und Boots.</p>

  <h2 id="tree">Der Tree</h2><p><strong>Dein Tree ist fertig.</strong> Marked for Sickness und Staunch Deflection sind drin. Die lila Punkte sind für die nächsten drei Level.</p>
  <div class="mwrap"><div class="mview"><div class="row mlegend">${["keep", "later"].map(k => `<span><i style="background:${M_STATE[k][1]}"></i>${M_STATE[k][0]}</span>`).join("")}</div>
  <div id="mcanvas">${mTree()}</div><div class="row"><button class="btn" data-mzoom="0.7" aria-label="Näher">+</button><button class="btn" data-mzoom="1.4" aria-label="Weiter weg">−</button><button class="btn" data-mzoom="home">Ganzer Plan</button></div><div id="minfo">${mInfo()}</div></div>
  <ol class="msteps">${MINION_TREE.steps.map(mStepRow).join("")}</ol></div>

  <h2 id="corrupt">Gems corrupten</h2><p>Mach das nur mit <strong>neuen, leeren</strong> Gems. Boar, Hulk, Werewolf Prowler und Wolf Pack haben ihr +1 schon. Zekoa hat keins, mit ihm darin aber nicht corrupten.</p>
  <ol class="way"><li>Billigen Tame Beast Gem nehmen (ab Level 7).</li><li><strong>Perfect Jeweller's Orb</strong> für 5 Sockets, <strong>Gemcutter's Prisms</strong> bis 20 % Quality. Danach geht beides nicht mehr.</li><li><strong>Vaal Orb.</strong> Bei +1 behalten, bei −1 Level oder −1 Socket weg damit.</li><li>Beast zähmen, dann hochleveln.</li></ol>
  <ul class="plain"><li><strong>Zweites Mal corrupten:</strong> geht mit Crystallised Corruption (etwa 0,4 Div). Der Gem geht dabei in etwa der Hälfte der Fälle kaputt. Nie mit einem gezähmten Beast darin.</li>
  <li>Ein +1 bringt pro Gem etwa 1 bis 2 % mehr Gesamt-Damage. Ein Versuch kostet rund 0,33 Div.</li></ul>

  <h2>So spielst du es</h2><ol class="way"><li>Vorlaufen, die Begleiter springen die Gegner an. Beweg dich um sie herum statt davor.</li><li>Bei Rares und Bossen das Mark setzen und erneuern. Das ist dein einziger Pflicht-Button. Sylvan's Effigy gibt deinen Begleitern 93 % increased Damage gegen markierte Gegner.</li><li>Alles andere ist Ausweichen. Dein eigener Schlag macht kaum Damage.</li></ol>
  <p><strong>Vierte Trial:</strong> Eilt nicht. Der erste Punkt gibt nur 10 Spirit. Idolatry danach bringt etwa 4 % Damage, kostet dich mit deinen vielen Runes aber je 24 % Fire, Cold und Lightning Resistance.</p>
  <h2>Ganzen Build ansehen</h2><p>In Path of Building unter Import/Export Build einfügen. Gekaufte Rares darin sind Beispiele.</p>
  <p class="row"><button class="btn main" data-mpob="boss">PoB-Code: mit dem Ring</button><button class="btn" data-mpob="max">PoB-Code: bis zum Sceptre</button><button class="btn" data-mpob="zoo">PoB-Code: mit Luxus-Items</button><a class="btn" href="https://maxroll.gg/poe2/pob/2ynhah0j" target="_blank" rel="noopener">Dein Stand vom 1.1.</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide" target="_blank" rel="noopener">Maxroll-Guide</a></p>`;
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
