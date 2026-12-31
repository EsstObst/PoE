"use strict";
// Seite "Minion-Umbau" mit zoombarem Passive Tree. Daten: tree-minions.js, Haken: Aufgabe "huntress-mb-tree4".
const M_TASK = "huntress-mb-tree4";
const M_STATE = { keep: ["Behalten", "#e2b04a"], out: ["Zurücknehmen", "#ff6b5c"], new: ["Neu nehmen", "#6fe08a"], attr: ["Attribut umstellen", "#7cc4ff"], later: ["Später", "#c79bff"], start: ["Start", "#f0e6cb"] };
const M_WHY = [
  "+25 Dexterity. Du hast danach noch 130 und brauchst höchstens 126.",
  "Companions deal 12% increased Damage. Ein kleiner Punkt neben Lifelong Friend, bitte im Tree zeigen lassen.",
  "2 mal Strength auf Intelligence. Wolf Pack auf Level 17 braucht 70 Intelligence, du hättest sonst 68.",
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
  const gem = g => `<li class="gem"><h3>${esc(g.name)}</h3><p class="dim">${esc(g.meta)}</p>${g.sup.length ? `<ol>${g.sup.map(([n, has, note]) => `<li><span>${esc(n)}${note ? ` <span class="dim">(${esc(note)})</span>` : ""}</span>${has ? `<span class="dim">hast du</span>` : `<strong class="gain">einsetzen</strong>`}</li>`).join("")}</ol>` : ""}${g.out ? `<p><strong class="gout">Raus:</strong> ${esc(g.out)}</p>` : ""}${g.why ? `<p>${esc(g.why)}</p>` : ""}${g.corrupt ? `<p class="dim">Corrupten lohnt sich, siehe unten.</p>` : ""}</li>`;
  const beast = (n, where, dps, when) => `<tr><td><strong>${n}</strong></td><td>${where}</td><td class="num">${dps}</td><td>${when}</td></tr>`;
  const rare = (n, key, must, also, skip) => `<li><strong>${n}</strong><br><strong>Muss:</strong> ${must}<br><strong>Auch gut:</strong> ${also}${skip ? `<br><span class="dim">Egal: ${skip}</span>` : ""}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Auf der Trade-Website suchen</a></li>`;
  return `<h1>Minion-Umbau</h1><p>Deine neuen Items sind richtig gut: Amulet, Helmet und Boots bleiben. Du hältst jetzt mehr als dreimal so viel aus wie vorher. Es fehlen noch <strong>der zweite Ring, zwei Sockets in The Fallen Formation und alle drei Jewels</strong>. Der größte Sprung kostet aber fast nichts: die Gems.</p>
  <p class="row"><a class="btn" href="#minions" data-mgo="next">So geht es weiter</a><a class="btn" href="#minions" data-mgo="gems">Gems</a><a class="btn" href="#minions" data-mgo="corrupt">Gems corrupten</a><a class="btn" href="#minions" data-mgo="auras">Auren</a><a class="btn" href="#minions" data-mgo="mods">Mod-Ranking</a><a class="btn" href="#minions" data-mgo="tree">Tree</a><a class="btn" href="#minions" data-mgo="shop">Einkaufsliste</a><a class="btn" href="#minions" data-mgo="zoo">Deine Begleiter</a></p>
  <h2>Was jeder Schritt bringt</h2><div class="scroll"><table><tr><th>Schritt</th><th class="num">Damage der Begleiter pro Sekunde</th><th class="num">Effective Hit Pool</th></tr>
  <tr><td>Jetzt</td><td class="num">145.000</td><td class="num">5.800</td></tr>
  <tr><td>1. Gems und Tree, mit Skeletal Sniper und Wolf Pack</td><td class="num gain">439.000</td><td class="num">5.100</td></tr>
  <tr><td>2. Crag Leaper und Feral Primate</td><td class="num gain">575.000</td><td class="num">5.100</td></tr>
  <tr><td>3. 20 % Quality auf alle Beast-Gems, dazu die Bloodthief Wasp</td><td class="num gain">626.000</td><td class="num">5.100</td></tr>
  <tr><td>4. Zweiter Ring mit Minion Damage, Runes in Body Armour und Gloves</td><td class="num gain">721.000</td><td class="num gain">8.000</td></tr>
  <tr><td>5. 2 Sapphires und Megalomaniac</td><td class="num gain">898.000</td><td class="num">8.000</td></tr>
  <tr><td>6a. Belt mit +2 Minion Skills</td><td class="num gain">1.045.000</td><td class="num">7.200</td></tr>
  <tr><td>6b. Oder ohne diesen Belt: Diamond, zweiter Minion-Ring, Bramble Ape</td><td class="num gain">966.000</td><td class="num gain">9.200</td></tr>
  <tr><td>Alles zusammen</td><td class="num gain">1.119.000</td><td class="num gain">8.800</td></tr></table></div>
  <p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Summe aller Begleiter, wenn alle treffen. Effective Hit Pool heißt: so viel Damage hältst du im Schnitt aus. Items, die du noch nicht hast, sind Beispiele. Annahme: The Fallen Formation und The Mórrigan's Balance zählen im Spiel beide. Wolf Pack ist mit 6 Wölfen gerechnet, der Azmerian Wolf mit 5 Supports.</p>
  <h2 id="next">So geht es weiter</h2><ol class="way">
  <li><strong>Gems umstellen (heute, etwa 1,5 Div).</strong> Die Liste steht direkt hier drunter. Discipline ausschalten, du brauchst den Spirit für die Beasts.</li>
  <li><strong>Tree:</strong> Der Punkt ist getauscht. Jetzt noch 2 Attribut-Punkte von Strength auf Intelligence. Das Intelligence brauchst du für Wolf Pack auf Level 17.</li>
  <li><strong>Crag Leaper und Feral Primate zähmen.</strong> Dein Spirit reicht für beide, auch mit Wolf Pack.</li>
  <li><strong>Alle Beast-Gems auf 20 % Quality, dann die Bloodthief Wasp zähmen.</strong> Lass in der Wasp erst einmal Heavy Swing und Minion Mastery weg: Für alle Supports brauchst du 80 Strength und 80 Intelligence, du hast 79 und 78. Danach bleiben etwa 19 Spirit frei.</li>
  <li><strong>Resistances: erledigt.</strong> Fire, Cold und Lightning stehen bei 75 %.</li>
  <li><strong>Greater Body Rune in die Gloves</strong> statt der Greater Iron Rune: +75 Life.</li>
  <li><strong>Drei Jewels kaufen.</strong> Deine Sockets im Tree sind noch leer.</li>
  <li><strong>Danach Belt oder Diamond,</strong> je nachdem, was du günstiger bekommst.</li></ol>
  <p><strong>Idol of Ralakesh (etwa 16 Div) kannst du dir sparen.</strong> Das hatte ich dir für die Wasp empfohlen. Mit Quality auf den Gems und ohne Hulking Minions im Silverfist passt sie auch so.</p>
  <h2 id="gems">Gems</h2><p>Die Supports sind nach Wirkung sortiert. Hast du weniger Sockets, lass die unteren weg. Den gleichen Support darfst du in mehreren Skills benutzen.</p>
  <ul class="gems">${GEMS.map(gem).join("")}</ul>
  <h3 class="stage">Warum diese Supports?</h3><ul class="plain">
  <li><strong>Feeding Frenzy II:</strong> 35 % more Damage, der stärkste Support. Dafür bekommen die Begleiter 30 % more Damage ab. Sie beleben sich selbst wieder, das ist also in Ordnung.</li>
  <li><strong>Brutality II statt Pure Brutality:</strong> Dein Tree gibt den Begleitern extra Cold und Chaos Damage. Pure Brutality würde das wegwerfen.</li>
  <li><strong>Rapid Attacks II:</strong> 20 % increased Attack Speed.</li>
  <li><strong>Heavy Swing:</strong> 35 % more Physical Damage für 10 % less Attack Speed. Unterm Strich ein klares Plus.</li>
  <li><strong>Minion Mastery:</strong> +1 Gem-Level, etwa 7 % mehr Damage. Der schwächste von den fünf, darum zuletzt.</li>
  <li><strong>Discipline aus dem Sceptre ausschalten.</strong> Es kostet Spirit, und du nutzt kaum Energy Shield.</li></ul>
  <h3 class="stage" id="wolf">Lohnt sich Wolf Pack?</h3><p><strong>Ja, nimm es mit.</strong> Mit deinen Items machen 6 Wölfe zusammen etwa 82.000 Damage, so viel wie ein Crag Leaper. Es kostet dich etwa 33 Spirit, ein gezähmtes Beast etwa 43, und du musst nichts zähmen. Mit 20 % Quality kommt laut Datenbank ein siebter Wolf dazu.</p>
  <p class="dim">Path of Building zählt nur einen Wolf, die 6 habe ich hochgerechnet. Im Spiel treffen selten alle gleichzeitig. Bleiben bei dir mindestens 10 Spirit frei, tausch Minion Mastery im Wolf Pack gegen Hulking Minions, das ist etwas stärker.</p>
  <h3 class="stage" id="corrupt">Gems gleich corrupten: der Weg zu Level 21</h3><p>Dein Trick stimmt. Ein +1 vom Corrupten bleibt am Gem, auch wenn du ihn später hochlevelst. Aus Level 20 wird dann 21. Du corruptest also einen billigen Gem mit niedrigem Level statt eines teuren.</p>
  <ol class="way"><li><strong>Billigen Gem schneiden.</strong> Wolf Pack geht ab Level 8, Tame Beast ab Level 7.</li>
  <li><strong>Perfect Jeweller's Orb</strong> (etwa 0,28 Div): setzt ihn sofort auf 5 Sockets.</li>
  <li><strong>Gemcutter's Prisms</strong> (je etwa 0,01 Div) bis 20 % Quality. Beides muss vorher passieren, danach geht es nicht mehr.</li>
  <li><strong>Vaal Orb</strong> (etwa 0,01 Div).</li>
  <li><strong>Erst jetzt hochleveln.</strong> Level 20 geht ab Character-Level 90, das +1 wirkt aber sofort.</li></ol>
  <div class="scroll"><table><tr><th>Ergebnis</th><th>Was dann?</th></tr>
  <tr><td>+1 Level</td><td><strong class="gain">Treffer.</strong> Behalten und hochleveln.</td></tr>
  <tr><td>Nichts, +1 Socket oder mehr Quality</td><td>Ganz normal benutzen. Bei 5 Sockets bewirkt +1 Socket nichts.</td></tr>
  <tr><td>Weniger Quality</td><td>Geht zur Not. Bei Beasts prüfen, ob dein Spirit noch reicht.</td></tr>
  <tr><td>−1 Level oder −1 Socket</td><td>Weg damit, neuen Gem nehmen.</td></tr></table></div>
  <ul class="plain"><li><strong>Bei Beasts: den Tame Beast Gem corrupten, bevor du zähmst.</strong> Geht es schief, verlierst du nur den Gem und nicht dein Beast. Das +1 soll beim Zähmen erhalten bleiben, das steht so in einem älteren Patch. Prüf es beim ersten Beast.</li>
  <li><strong>Silverfist und Boar, die du jetzt hast, nicht corrupten.</strong> Bau dir nebenbei neue Gems und zähm neu, sobald einer +1 hat.</li>
  <li><strong>Nicht nötig:</strong> Pain Offering, Skeletal Sniper und Sniper's Mark. Bär und Azmerian Wolf sind keine eigenen Gems.</li>
  <li><strong>Wie viel bringt es?</strong> +1 auf allen sechs Gems sind etwa 5 % mehr Damage. Die Chance auf +1 liegt nach Schätzungen aus der Community bei etwa 1 zu 8, ein Versuch kostet rund 0,33 Div. Corrupte also jeden neuen Gem einmal. Ganze Serien lohnen sich erst, wenn Ring und Jewels da sind.</li></ul>
  <h2 id="tree">Der Tree</h2><p>Bond of the Viper hast du schon genommen, sehr gut. Es fehlt nur noch <strong>ein Tausch</strong>, dazu 2 Attribut-Punkte.</p>
  <div class="mwrap"><div class="mview"><div class="row mlegend">${["keep", "out", "new", "attr", "later"].map(k => `<span><i style="background:${M_STATE[k][1]}"></i>${M_STATE[k][0]}</span>`).join("")}</div>
  <div id="mcanvas">${mTree()}</div><div class="row"><button class="btn" data-mzoom="0.7" aria-label="Näher">+</button><button class="btn" data-mzoom="1.4" aria-label="Weiter weg">−</button><button class="btn" data-mzoom="home">Ganzer Plan</button></div><div id="minfo">${mInfo()}</div></div>
  <ol class="msteps">${MINION_TREE.steps.map(mStepRow).join("")}</ol></div>
  <p>So findest du es im Spiel: Suchwort kopieren, im Passive Tree in das Suchfeld einfügen. Die passenden Punkte leuchten dann auf.</p>
  <h2 id="shop">Einkaufsliste</h2><p>„Auch gut“ ist Bonus: Hast du zwei ähnliche Items zur Auswahl, nimm das mit mehr davon. Keine Treffer? Dann im Filter zuerst Life senken.</p>
  <h3 class="stage">1. Zweiter Ring</h3><ul class="plain">
  ${rare("Ring mit Minion Damage", "ring", "Minions deal 20 % oder mehr increased Damage, Life, 38 % oder mehr Lightning Resistance und 15 % oder mehr Cold Resistance.", "Minions have increased Attack and Cast Speed (fast so gut wie Damage), Minions have increased maximum Life, etwas Strength und Intelligence für die letzten Supports.", "Damage für dich selbst, Mana, Cast Speed. Chaos Resistance hast du mit 70 % schon genug.")}
  ${rare("Günstiger: normaler Ring", "ringplain", "Life, 38 % oder mehr Lightning Resistance, 15 % oder mehr Cold Resistance.", "mehr Life, Intelligence.", "")}</ul>
  <h3 class="stage">2. Die drei Jewel Sockets im Tree</h3><ul class="plain">
  ${rare("2 Sapphires (Rare)", "sapphire", "Minions deal 9 % oder mehr increased Damage, Minions have 3 % oder mehr increased Attack and Cast Speed.", "Minions have increased Critical Damage Bonus (etwa halb so gut wie Minion Damage), Damage taken Recouped as Life, Minion Resistances, +1 % to Maximum Cold Resistance.", "Spell Damage, Mana, Energy Shield.")}
  ${rare("Alternative: Emerald (Rare)", "jewel", "Companions deal 15 bis 18 % increased Damage. Allein stärker als Minion Damage auf dem Sapphire, dafür fehlen Attack Speed und Crit.", "increased Evasion Rating (18 % sind etwa 3 % mehr Effective Hit Pool), Companions have increased maximum Life, Movement Speed, +1 % to Maximum Lightning Resistance, Stun Threshold.", "Bow, Spear, Projectile und eigener Attack Damage.")}
  </ul><ol class="nodes gear">
  ${gear("Megalomaniac", "megalomaniac", "ab 1 Div", "Jewel. Vergibt feste Notables, ohne dass du Punkte ausgibst. Mit Armed Force und Relentless Fallen etwa 10 % mehr Damage.", "mega", "zwei von diesen: Armed Force, Relentless Fallen, Entropic Incarnation, Bringer of Order. Der Link sucht die ersten beiden.", "Emboldening Lead wirkt nur, wenn du selbst triffst. Warlord Leader hast du schon auf dem Amulet.")}</ol>
  <h3 class="stage">3. Belt mit +2 Minion Skills</h3><p>Dein Belt ist gut und kann bleiben. Der Minion-Belt bringt etwa 16 % mehr Damage. Er ist kein Muss, schau ab und zu nach dem Preis.</p><ul class="plain">
  ${rare("Belt", "belt", "+2 to Level of all Minion Skills, Life, mindestens 50 % Fire und 35 % Cold Resistance. Dein jetziger Belt bringt viel Fire, Cold und Chaos Resistance, das fehlt dir sonst.", "Chaos Resistance, Strength.", "Flask- und Charm-Werte.")}</ul>
  <h3 class="stage" id="diamond">4. Pale Sovereign's Demand</h3><p>Für den Diamond brauchst du 4 Items mit einer Minion-Zeile. Helmet und Amulet hast du, dazu kommt der neue Ring. Als viertes geht der Minion-Belt <strong>oder ein zweiter Minion-Ring statt des Evergrasping Ring</strong>. Mit nur drei solchen Items verlierst du Damage, also nicht vorher kaufen.</p><ol class="nodes gear">
  ${gear("Pale Sovereign's Demand", "pale-sovereigns-demand", "ab ca. 35 Div", "Ersetzt einen der beiden Sapphires. Mit zweitem Minion-Ring und Bramble Ape etwa 8 % mehr Damage und 16 % mehr Effective Hit Pool.", "diamond", "<strong>Lesser Leadership, Moderate Bond und Greater Vitae.</strong> Die Namen müssen genau stimmen. Der Preis gilt für irgendeine Kombination, deine kann mehr kosten.", "alle anderen Affinities.")}</ol>
  <ul class="plain"><li><strong>Moderate Bond:</strong> Mit 4 Minion-Items kosten Begleiter weniger Spirit. Dann passt auch noch eine Bramble Ape dazu. Mit ihren Supports brauchst du 90 Strength und 90 Intelligence, plan dafür Attribute auf Ring oder Belt ein.</li>
  <li><strong>Greater Vitae:</strong> braucht Life auf 7 Items. Sechs hast du schon, der neue Ring mit Life ist das siebte. Dann heilt es dich voll, wenn du auf Low Life fällst, höchstens alle 30 Sekunden. Path of Building rechnet das nicht mit.</li></ul>
  <p><a class="btn" href="${esc(TRADE.ring2)}" target="_blank" rel="noopener">Zweiten Minion-Ring suchen</a></p>
  <h3 class="stage">Das bleibt</h3><p>The Hammer of Faith, Treefingers, Sylvan's Effigy, The Fallen Formation, Amulet, Helmet, Boots und Belt. Der Evergrasping Ring bleibt, bis du den Diamond kaufst.</p>
  <h2>So spielst du es</h2><ol class="way"><li>Vorlaufen, die Begleiter springen die Gegner an. Beweg dich um sie herum statt davor.</li><li>Bei Rares und Bossen Sniper's Mark, dann Pain Offering.</li><li>Alles andere ist Ausweichen. Dein eigener Schlag wäre nur etwa 2 % vom Gesamtschaden.</li></ol>
  <h2 id="auras">Welches Beast, wo und mit welchem Modifier?</h2><p>Team-Modifier helfen allen Begleitern, du brauchst jeden nur einmal. Auf welchem Beast sie sitzen, ist egal. <strong>Hasted</strong> hilft dagegen nur dem Beast selbst.</p>
  <div class="scroll"><table><tr><th>Beast</th><th>Wo</th><th>Bester Modifier</th><th>Auch gut</th></tr>
  <tr><td>Diretusk Boar</td><td>Infested Barrens (Akt 3), Checkpoint Troubled Camp. Maps: Steppe, Sump</td><td><strong>Haste Aura</strong></td><td>Extra Crits, Enraged</td></tr>
  <tr><td>Zekoa</td><td>Boss der Maps Riverside und Rupture, mit Tablets</td><td><strong>Extra Crits</strong></td><td>Enraged, Hasted</td></tr>
  <tr><td>Crag Leaper</td><td>Vastiri Outskirts (Akt 2)</td><td><strong>Extra Crits</strong></td><td>Enraged, Hasted</td></tr>
  <tr><td>Bramble Ape (statt Feral Primate)</td><td>Hunting Grounds (Akt 1), Map: Untainted Paradise</td><td><strong>Haste Aura, falls der Boar keine hat</strong></td><td>All Damage Shocks, Breaks Armour, Extra Physical Damage Aura</td></tr>
  <tr><td>Bloodthief Wasp</td><td>Sandswept Marsh (Akt 3)</td><td><strong>Extra Crits</strong></td><td>Enraged, Hasted</td></tr></table></div>
  <ul class="plain"><li><strong>Was es bringt:</strong> Haste Aura etwa 13 % mehr Damage für alle, Extra Physical Damage Aura etwa 7 %. Extra Crits macht Zekoa rund 55 % stärker, die anderen Beasts gut 20 %.</li>
  <li><strong>Boar mit Haste Aura:</strong> Infested Barrens (Akt 3), Checkpoint Troubled Camp. Begleiter ausschalten, Boar ansehen. Passt der Modifier nicht: Boar leben lassen, Esc, Respawn at Checkpoint.</li>
  <li><strong>Zekoa:</strong> Boss in Riverside und Rupture. Tablets mit „Unique Monsters have 1 additional Rare Modifier“ geben ihm die Modifier.</li>
  <li><strong>Mighty Silverfist</strong> behältst du, bis du Zekoa hast. Nur ein Unique Beast geht gleichzeitig. Haste Aura können Crag Leaper und Wasp laut Guide nicht haben.</li>
  <li><strong>Bramble Ape statt Feral Primate:</strong> gleicher Damage, fast gleiche Spirit-Kosten. Der Feral Primate ist ein schnelles Beast und kann Haste Aura wohl nicht haben. Hast du schon einen guten, behalte ihn.</li>
  <li>Mehr Modifier kosten laut Guide mehr Spirit. Ein oder zwei gute reichen.</li></ul>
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
  <tr><td><strong>C</strong></td><td>Energy Shield Aura, Temporal Bubble, Hinder Aura, Heals Allies</td><td>hilft beim Überleben</td></tr>
  <tr><td><strong>D</strong></td><td>Resistances, Accurate, Evasive, Siphons, Volatile, Explosionen, Minion-Modifier</td><td>egal</td></tr></table></div>
  <p><strong>Faustregel:</strong> Ein Modifier aus S reicht zum Zähmen. S plus A oder B ist ein Beast zum Behalten.</p>
  <p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Quellen: RaidDex, Maxroll, Poe-Vault, Path of Muffins.</p>
  <h2 id="zoo">Der Zoo</h2><p>Jedes weitere Beast ist reiner Gewinn, solange dein Spirit reicht.</p>
  <h3 class="stage">Deine Begleiter mit allen Items aus der Liste</h3><div class="scroll"><table><tr><th>Begleiter</th><th>Wo zähmen</th><th class="num">Damage</th><th>Wann</th></tr>
  ${beast("Bär", "Ascendancy", "165.000", "hast du")}
  ${beast("Mighty Silverfist", "Jungle Ruins", "115.000", "hast du")}
  ${beast("Diretusk Boar", "Infested Barrens, Maps: Steppe, Sump", "147.000", "hast du")}
  ${beast("Crag Leaper", "Vastiri Outskirts (Akt 2), Maps", "116.000", "als Nächstes zähmen")}
  ${beast("Feral Primate", "Jungle Ruins (Akt 3), Maps", "105.000", "als Nächstes zähmen")}
  ${beast("Azmerian Wolf", "steckt in Sylvan's Effigy", "152.000", "hast du, Supports fehlen")}
  ${beast("Wolf Pack (6 Wölfe)", "Uncut Spirit Gem, nicht zähmen", "111.000", "sofort")}
  ${beast("Bloodthief Wasp", "Sandswept Marsh (Akt 3), Maps", "101.000", "mit 20 % Quality auf den Beast-Gems")}
  ${beast("Bramble Ape", "Hunting Grounds (Akt 1), Maps", "107.000", "mit Diamond")}</table></div>
  <ul class="plain"><li>Nur Rare Beasts lassen sich zähmen. Welche Modifier gut sind, steht unter <a href="#minions" data-mgo="auras">Auren</a>. Ein Beast behält bis zu vier Modifier.</li>
  <li>Jedes Beast kostet einen Prozentsatz deines Spirits. Mehr Spirit hilft also kaum, Reservation Efficiency schon. Genau die gibt dir Quality auf dem Gem. Mit Silverfist, Boar, Crag Leaper, Feral Primate und Wolf Pack bleiben etwa 42 Spirit frei.</li>
  <li><strong>Zekoa statt Silverfist:</strong> gleicher Grundschaden, aber Zekoa kann mit Tablets Rare Modifier haben. Mehr dazu unter <a href="#minions" data-mgo="auras">Auren</a>.</li></ul>
  <p><strong>Vierte Trial:</strong> Spirit und danach Idolatry. Idolatry erst, wenn Idols statt Runes in deinen Sockets stecken, sonst verlierst du Resistances.</p>
  <h2>Ganzen Build ansehen</h2><p>Der Guide-Planer zeigt einen sehr ähnlichen Build für Level 62, 75, 88 und 96, aber ohne den Zoo. Oben im Planer wechselst du die Stufe. Den eigenen Plan kannst du in Path of Building importieren (Import/Export Build). Die Rares darin sind Beispiele, und die Supports vom Azmerian Wolf fehlen.</p>
  <p class="row"><button class="btn main" data-mpob="boss">PoB-Code: Schritt 4 (mit Ring)</button><button class="btn" data-mpob="max">PoB-Code: Schritt 5 (mit Jewels)</button><button class="btn" data-mpob="zoo">PoB-Code: alles zusammen</button><a class="btn" href="https://maxroll.gg/poe2/planner/b6eggj08" target="_blank" rel="noopener">Planer Level 62 bis 96</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide" target="_blank" rel="noopener">Maxroll-Guide (1.0)</a></p>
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
