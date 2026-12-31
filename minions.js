"use strict";
// Seite "Minion-Zoo" mit zoombarem Passive Tree. Daten: tree-minions.js. Der Haken für Schritt 0 ist der erste Schritt der Aufgabe "huntress-z1-today".
const M_TASK = "huntress-z1-today";
const M_STATE = { keep: ["Behalten", "#e2b04a"], out: ["Zurücknehmen", "#ff6b5c"], new: ["Neu nehmen", "#6fe08a"], attr: ["Attribut umstellen", "#7cc4ff"], later: ["Später", "#c79bff"], start: ["Start", "#f0e6cb"] };
const M_WHY = [
  "2 mal Strength auf Intelligence. Danach hast du 79 Strength und 78 Intelligence. Wolf Pack auf Level 17 braucht je 70.",
  "Je Punkt: 10% increased Armour, Evasion and Energy Shield und mehr Life für die Begleiter. Zusammen etwa 7 % mehr Effective Hit Pool.",
  "Mehr Damage und Schutz: Sturdy Ally, Captivating Companionship und die Punkte dorthin.",
];
let mBox = null, mStep = -1, mNode = null, mDrag = null;
const mNodes = new Map(MINION_TREE.nodes.map(n => [n[0], n]));
const mBounds = (p, m) => { const xs = p.map(n => n[1]), ys = p.map(n => n[2]), x = Math.min(...xs) - m, y = Math.min(...ys) - m; return [x, y, Math.max(...xs) + m - x, Math.max(...ys) + m - y]; };
const mHome = () => mBounds(MINION_TREE.nodes.filter(n => ["keep", "new", "start"].includes(n[4])), 500);
const mKey = i => i === 0 ? `${M_TASK}:0` : "";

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
  const gem = g => `<li class="gem"><h3>${esc(g.name)}</h3><p class="dim">${esc(g.meta)}</p><p>${esc(g.todo)}</p>${g.sup.length ? `<ol>${g.sup.map(([n, has]) => `<li><span>${esc(n)}</span>${has ? `<span class="dim">hast du</span>` : `<strong class="gain">einsetzen</strong>`}</li>`).join("")}</ol>` : ""}</li>`;
  const open = GEMS.filter(g => g.todo), ready = GEMS.filter(g => !g.todo);
  const rare = (n, key, must, also, skip) => `<li><strong>${n}</strong><br><strong>Muss:</strong> ${must}<br><strong>Auch gut:</strong> ${also}${skip ? `<br><span class="dim">Egal: ${skip}</span>` : ""}<br><a class="btn" href="${esc(TRADE[key])}" target="_blank" rel="noopener">Auf der Trade-Website suchen</a></li>`;
  return `<h1>Dein Minion-Zoo</h1><p>Dein Zoo macht jetzt etwa <strong class="gain">622.000 Damage</strong>, gestern Abend waren es 145.000. Fire, Cold und Lightning Resistance sind voll, die Supports sitzen. Jetzt fehlen vor allem noch <strong>ein weiteres Beast und ein paar Gem-Level</strong>.</p>
  <p class="row"><a class="btn main" href="#minions" data-mgo="next">Nächste To-dos</a><a class="btn" href="#minions" data-mgo="gems">Gems</a><a class="btn" href="#minions" data-mgo="auras">Beasts zähmen</a><a class="btn" href="#minions" data-mgo="mods">Mod-Ranking</a><a class="btn" href="#minions" data-mgo="shop">Einkaufsliste</a><a class="btn" href="#minions" data-mgo="tree">Tree</a><a class="btn" href="#minions" data-mgo="corrupt">Gems corrupten</a></p>
  <h2 id="next">Deine nächsten To-dos</h2><p>Von oben nach unten. Aufklappen zeigt die Schritte zum Abhaken.</p>
  ${DATA.tasks.filter(t => t.link === "minions" && !t.old).map(taskHtml).join("")}
  <h2>Was jeder Schritt bringt</h2><div class="scroll"><table><tr><th>Schritt</th><th class="num">Damage pro Sekunde</th><th class="num">Effective Hit Pool</th></tr>
  <tr><td>Jetzt</td><td class="num">622.000</td><td class="num">7.800</td></tr>
  <tr><td>1. Kleine Upgrades von heute</td><td class="num gain">684.000</td><td class="num gain">8.500</td></tr>
  <tr><td>2. Crag Leaper (oder anderes kleines Beast)</td><td class="num gain">794.000</td><td class="num">8.500</td></tr>
  <tr><td>3. Megalomaniac</td><td class="num gain">839.000</td><td class="num">8.500</td></tr>
  <tr><td>4. Zekoa mit Extra Crits statt Silverfist</td><td class="num gain">916.000</td><td class="num">8.500</td></tr>
  <tr><td>5. Bramble Ape und Wasp statt Bramble Hulk</td><td class="num gain">1.018.000</td><td class="num">8.500</td></tr>
  <tr><td>6. Belt mit +2 Minion Skills</td><td class="num gain">1.195.000</td><td class="num">7.300</td></tr>
  <tr><td>7. Diamond, zweiter Minion-Ring, Feral Primate</td><td class="num gain">1.310.000</td><td class="num gain">8.900</td></tr></table></div>
  <p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Summe aller Begleiter, wenn alle treffen. Die Modifier deiner Beasts, auch Haste Aura, sind nicht mitgerechnet, nur Extra Crits auf Zekoa. Wolf Pack ist mit 6 Wölfen gerechnet. Items, die du noch nicht hast, sind Beispiele.</p>

  <h2 id="gems">Gems: das ist noch zu tun</h2><ul class="gems">${open.filter(g => !g.later).map(gem).join("")}</ul>
  <h3 class="stage">Für die nächsten Beasts</h3><ul class="gems">${open.filter(g => g.later).map(gem).join("")}</ul>
  <h3 class="stage">Fertig, nichts ändern</h3><ul class="plain">${ready.map(g => `<li><strong>${esc(g.name)}:</strong> ${esc(g.meta)}.</li>`).join("")}
  <li><strong>Discipline:</strong> anlassen. Es kostet dich laut Path of Building kein Spirit und bringt etwa 4 % mehr Effective Hit Pool. Mein früherer Tipp, es auszuschalten, war falsch.</li></ul>
  <details><summary>Warum diese Supports?</summary><ul class="plain">
  <li><strong>Feeding Frenzy II:</strong> 35 % more Damage, der stärkste Support. Dafür bekommen die Begleiter 30 % more Damage ab. Sie beleben sich selbst wieder, das ist also in Ordnung.</li>
  <li><strong>Brutality II statt Pure Brutality:</strong> Dein Tree gibt den Begleitern extra Cold und Chaos Damage. Pure Brutality würde das wegwerfen.</li>
  <li><strong>Rapid Attacks II:</strong> 20 % increased Attack Speed.</li>
  <li><strong>Heavy Swing:</strong> 35 % more Physical Damage für 10 % less Attack Speed. Unterm Strich ein klares Plus.</li>
  <li><strong>Minion Mastery:</strong> +1 Gem-Level, etwa 7 % mehr Damage. Der schwächste von den fünf, darum zuletzt.</li>
  <li><strong>Rage III:</strong> 1 % more Attack Damage pro Rage, bis 30 %. Seit Patch 0.5.0 geht es auch mit Minions. Ersetzt Minion Mastery, braucht aber 5 Strength mehr pro Gem. Erst am Boar testen: Dass er den Rage selbst bekommt, ist nicht bestätigt.</li>
  </ul></details>

  <h2 id="auras">Beasts in Maps fangen</h2><p>Spiel normale Maps und sieh dir jedes Rare Beast an. Spirit ist in Prozent angegeben, mit 20 % Quality und deinem Tree. Du hast jetzt etwa <strong>15 % frei</strong>.</p>
  <h3 class="stage">Passt sofort dazu</h3>
  <div class="scroll"><table><tr><th>Beast</th><th>Maps</th><th class="num">Spirit</th><th>Haste Aura möglich?</th></tr>
  <tr><td><strong>Crag Leaper</strong></td><td>in Maps, keine feste bekannt</td><td class="num">12 %</td><td>nein</td></tr>
  <tr><td><strong>Rasp Scavenger</strong> (kleinste Größe)</td><td>Confluence</td><td class="num">14 %</td><td>ja</td></tr>
  <tr><td><strong>Bramble Ape</strong></td><td>Untainted Paradise</td><td class="num">13 %</td><td>ja</td></tr>
  <tr><td><strong>Swarming Wasp</strong></td><td>Trenches</td><td class="num">13 %</td><td>nein</td></tr>
  <tr><td><strong>Winged Fiend</strong></td><td>Alpine Ridge</td><td class="num">14 %</td><td>ja</td></tr>
  <tr><td><strong>Feral Primate, Bloodthief Wasp, Rotting Crow</strong></td><td>in Maps, keine feste bekannt</td><td class="num">11 bis 13 %</td><td>nur die Crow</td></tr>
  <tr><td><strong>Scorpion Monkey</strong></td><td>Riverside, Rupture, Commune of the Lost, Ominous Altar, Overgrown</td><td class="num">14 %</td><td>nein</td></tr></table></div>
  <h3 class="stage">Kann den Bramble Hulk ersetzen</h3>
  <div class="scroll"><table><tr><th>Beast</th><th>Maps</th><th class="num">Spirit</th><th>Haste Aura möglich?</th></tr>
  <tr><td><strong>Sun Clan Scavenger</strong></td><td>Savannah, Mesa, Wetlands, Precursor Tower</td><td class="num">22 %, wie der Hulk</td><td>nein</td></tr>
  <tr><td><strong>Tombshrieker</strong></td><td>Ancient, Eastern und Western Gateway, The Matriarch Halls, The Patriarch Halls</td><td class="num">18 %</td><td>ja</td></tr>
  <tr><td><strong>Porcupine Goliath</strong></td><td>in Maps, keine feste bekannt</td><td class="num">18 %</td><td>ja</td></tr></table></div>
  <p>Der Sun Clan Scavenger macht etwa 70 % mehr Damage als der Hulk, die anderen beiden etwa 30 %. Tausch nur, wenn du dadurch keinen Team-Modifier verlierst.</p>
  <p><strong>Zähmen bei:</strong> All Damage Shocks, Breaks Armour, Haste Aura oder Extra Physical Damage Aura, wenn der Modifier deinem Team noch fehlt. Sonst bei Extra Crits oder Enraged.</p>
  <h3 class="stage" id="zekoa">Zekoa fangen</h3><ol class="way">
  <li><strong>3 Rare Tablets kaufen</strong> mit dem Suffix <strong>Unique Monsters have 1 additional Rare Modifier</strong>. Alle Tablet-Arten können ihn haben. Jedes gibt Zekoa einen Modifier.</li>
  <li><strong>Waystone mit mindestens 6 Modifiers</strong> nehmen, erst dann passen 3 Tablets hinein. Die Tier ist dafür egal, nimm eine niedrige.</li>
  <li><strong>Riverside oder Rupture finden:</strong> Atlas öffnen, <strong>Zekoa</strong> in die Suche tippen, mit Enter von Treffer zu Treffer springen. Kein Treffer: Richtung Swamp (Rupture) oder Forest (Riverside) weiterspielen. Dann bis zu der Map vorarbeiten, Waystone und die 3 Tablets einlegen.</li>
  <li><strong>Map leer machen.</strong> Vor dem Boss den Silverfist herausnehmen und den Tame Beast Gem mit 23 % Quality und +1 in einen Skill-Platz stecken, die Fähigkeit auf eine Taste legen.</li>
  <li><strong>Modifier lesen.</strong> Zähmen bei Extra Crits oder Enraged. Am besten ist beides. Sonst einfach töten und die nächste Map versuchen.</li>
  <li><strong>Mit den Begleitern auf etwa 15 % Life bringen,</strong> dann die starken Begleiter ausschalten.</li>
  <li><strong>Tame Beast wirken und in etwa 10 Sekunden töten.</strong> Den letzten Treffer selbst setzen, das verlangt ein Guide. Stirbt er ohne Wisps, ist er weg.</li>
  <li><strong>Silverfist auslassen,</strong> seine 5 Supports in den Zekoa-Gem setzen.</li></ol>
  <p class="dim">Zusammengetragen aus Guides, nicht selbst getestet.</p>
  <h3 class="stage" id="spirit">Brauchst du überhaupt so viel Spirit?</h3><p>Nur teilweise. Beasts kosten Prozent, für sie ist die Menge egal. Fest kosten nur Wolf Pack (33) und Skeletal Sniper (37). Mit einem weiteren kleinen Beast reichen dir etwa 335 von deinen 389 Spirit, für den fertigen Zoo etwa 370. <strong>Kauf also keinen Spirit mehr dazu.</strong> Besser ist Reservation Efficiency.</p>
  <h3 class="stage">So zähmst du</h3><ol class="way">
  <li><strong>Alle Begleiter ausschalten,</strong> auch Bär und Azmerian Wolf. Sonst töten sie das Beast.</li>
  <li><strong>Modifier ansehen.</strong> Passt nichts: leben lassen, Esc, Respawn at Checkpoint. Oder am Waypoint mit Strg+Klick eine neue Instanz öffnen.</li>
  <li><strong>Fast tot schlagen, Tame Beast wirken, selbst töten.</strong> Dafür hast du etwa 10 Sekunden.</li>
  <li><strong>Spirit prüfen.</strong> Mehr Modifier kosten laut Guide mehr Spirit.</li></ol>
  <ul class="plain"><li><strong>Bramble Hulk oder Bramble Ape?</strong> Du hast den Hulk gezähmt. Er kostet etwa 22 % Spirit, der Ape nur etwa 13 %. Behalte den Hulk wegen Haste Aura, bis ein anderes Beast sie hat. In den Hunting Grounds hast du als Rare bisher nur den großen Hulk gesehen, der kleine Ape ist dort wohl selten Rare. Such ihn nicht gezielt.</li>
  <li><strong>Porcupine Goliath:</strong> Mit Haste Aura ersetzt er den Hulk direkt, und dein Boar bleibt. Er macht etwa 28 % mehr Damage als der Hulk und kostet 18 statt 22 % Spirit. Er ist nicht zu schnell für Haste Aura, bestätigt ist sie bei ihm aber nicht.</li>
  <li><strong>Nur ein Unique Beast geht gleichzeitig,</strong> also Silverfist oder Zekoa. Zekoa ist gleich stark, kann aber Rare Modifier haben.</li>
  <li><strong>Das +1 bleibt beim Zähmen.</strong> Dein Boar und dein Hulk haben es laut Path of Building behalten.</li>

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

  <h2 id="shop">Einkaufsliste</h2><h3 class="stage">1. Megalomaniac</h3><ol class="nodes gear">
  ${gear("Megalomaniac", "megalomaniac", "ab 1 Div", "Jewel. Ersetzt den Sapphire Phoenix Curio. Etwa 6 % mehr Damage.", "mega", "Armed Force und Relentless Fallen. Entropic Incarnation oder Bringer of Order gehen auch.", "Warlord Leader hast du schon auf dem Amulet. Emboldening Lead wirkt nur, wenn du selbst triffst.")}</ol>
  <h3 class="stage">2. Belt mit +2 Minion Skills</h3><p>Der stärkste Kauf: etwa 17 % mehr Damage. Er ist kein Muss, schau ab und zu nach dem Preis.</p><ul class="plain">
  ${rare("Belt", "belt", "+2 to Level of all Minion Skills, Life, mindestens 52 % Fire und 45 % Cold Resistance. So viel verlierst du mit deinem jetzigen Belt.", "Chaos Resistance, Strength.", "Flask- und Charm-Werte.")}</ul>
  <h3 class="stage" id="diamond">3. Pale Sovereign's Demand und zweiter Minion-Ring</h3><p>Beides zusammen kaufen: Der Diamond braucht 4 Items mit einer Minion-Zeile. Helmet, Amulet und Ring hast du, der zweite Ring ist das vierte und ersetzt den Evergrasping Ring.</p><ul class="plain">
  ${rare("Zweiter Minion-Ring", "ring2", "Minions deal 20 % oder mehr increased Damage und Life.", "Minions have increased Attack and Cast Speed, Resistances, Strength und Intelligence.", "Damage für dich selbst, Mana, Cast Speed.")}</ul><ol class="nodes gear">
  ${gear("Pale Sovereign's Demand", "pale-sovereigns-demand", "ab ca. 35 Div", "Ersetzt den zweiten Sapphire. Mehr Effective Hit Pool und etwa 40 Spirit frei, das reicht für den Feral Primate.", "diamond", "<strong>Lesser Leadership, Moderate Bond und Greater Vitae.</strong> Die Namen müssen genau stimmen. Der Preis gilt für irgendeine Kombination, deine kann mehr kosten.", "alle anderen Affinities.")}</ol>
  <h3 class="stage">Das bleibt</h3><p>The Hammer of Faith, Treefingers, Sylvan's Effigy, The Fallen Formation, Amulet, Helmet, Boots, der Minion-Ring und der Emerald mit Companion Damage. <strong>Idol of Ralakesh</strong> brauchst du nicht.</p>

  <h2 id="tree">Der Tree</h2><p>Der Punkte-Tausch ist erledigt. Offen sind nur noch <strong>2 Attribut-Punkte</strong>. Ab Level 73 geht es mit den lila Punkten weiter.</p>
  <div class="mwrap"><div class="mview"><div class="row mlegend">${["keep", "out", "new", "attr", "later"].map(k => `<span><i style="background:${M_STATE[k][1]}"></i>${M_STATE[k][0]}</span>`).join("")}</div>
  <div id="mcanvas">${mTree()}</div><div class="row"><button class="btn" data-mzoom="0.7" aria-label="Näher">+</button><button class="btn" data-mzoom="1.4" aria-label="Weiter weg">−</button><button class="btn" data-mzoom="home">Ganzer Plan</button></div><div id="minfo">${mInfo()}</div></div>
  <ol class="msteps">${MINION_TREE.steps.map(mStepRow).join("")}</ol></div>

  <h2 id="corrupt">Gems corrupten</h2><p>Mach das nur mit <strong>neuen, leeren</strong> Gems. Boar, Hulk und Wolf Pack haben ihr +1 schon.</p>
  <ol class="way"><li>Billigen Tame Beast Gem nehmen (ab Level 7).</li><li><strong>Perfect Jeweller's Orb</strong> für 5 Sockets, <strong>Gemcutter's Prisms</strong> bis 20 % Quality. Danach geht beides nicht mehr.</li><li><strong>Vaal Orb.</strong> Bei +1 behalten, bei −1 Level oder −1 Socket weg damit.</li><li>Beast zähmen, dann hochleveln.</li></ol>
  <ul class="plain"><li><strong>Zweites Mal corrupten:</strong> geht mit Crystallised Corruption (etwa 0,4 Div). Der Gem geht dabei in etwa der Hälfte der Fälle kaputt. Nie mit einem gezähmten Beast darin.</li>
  <li>Ein +1 bringt pro Gem etwa 1 bis 2 % mehr Gesamt-Damage. Ein Versuch kostet rund 0,33 Div.</li></ul>

  <h2>So spielst du es</h2><ol class="way"><li>Vorlaufen, die Begleiter springen die Gegner an. Beweg dich um sie herum statt davor.</li><li>Bei Rares und Bossen Sniper's Mark, dann Pain Offering.</li><li>Alles andere ist Ausweichen. Dein eigener Schlag macht kaum Damage.</li></ol>
  <p><strong>Vierte Trial:</strong> Spirit und danach Idolatry. Idolatry erst, wenn Idols statt Runes in deinen Sockets stecken, sonst verlierst du Resistances.</p>
  <h2>Ganzen Build ansehen</h2><p>In Path of Building unter Import/Export Build einfügen. Gekaufte Rares darin sind Beispiele.</p>
  <p class="row"><button class="btn main" data-mpob="boss">PoB-Code: mit Crag Leaper</button><button class="btn" data-mpob="max">PoB-Code: ganzer Zoo mit Megalomaniac</button><button class="btn" data-mpob="zoo">PoB-Code: alles zusammen</button><a class="btn" href="https://maxroll.gg/poe2/pob/xql3jx0j" target="_blank" rel="noopener">Dein Stand vom 31.12.</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide" target="_blank" rel="noopener">Maxroll-Guide</a></p>`;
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
