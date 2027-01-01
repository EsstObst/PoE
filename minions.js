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
  return `<h1>Dein Minion-Zoo</h1><p>Dein Team steht: Bär, Azmerian Wolf, Boar, Hulk, Werewolf Prowler, Zekoa und Wolf Pack, mit <strong>Haste Aura, Extra Physical Damage Aura und All Damage Shocks</strong>. Das sind etwa <strong class="gain">1,8 Millionen Damage</strong> gegen markierte Gegner mit gebrochener Armour, die Team-Modifier kommen noch obendrauf. <strong>Das Team bleibt so.</strong> Gems und Tree sind fertig, Ring und Carved Majesty sind drin. Mit Jewels, Helmet und zweitem Ring gehen noch fast 30 %.</p>
  <p class="row"><a class="btn main" href="#minions" data-mgo="next">Nächste To-dos</a><a class="btn" href="#minions" data-mgo="mark">Mark</a><a class="btn" href="#minions" data-mgo="gems">Gems</a><a class="btn" href="#minions" data-mgo="auras">Beasts zähmen</a><a class="btn" href="#minions" data-mgo="mods">Mod-Ranking</a><a class="btn" href="#minions" data-mgo="shop">Jewels und Einkaufsliste</a><a class="btn" href="#minions" data-mgo="flasks">Flasks und Charms</a><a class="btn" href="#minions" data-mgo="vaal">Items corrupten</a><a class="btn" href="#minions" data-mgo="tree">Tree</a><a class="btn" href="#minions" data-mgo="corrupt">Gems corrupten</a></p>
  <h2 id="next">Deine nächsten To-dos</h2><p>Von oben nach unten. Aufklappen zeigt die Schritte zum Abhaken.</p>
  ${DATA.tasks.filter(t => t.link === "minions" && !t.old).map(taskHtml).join("")}
  <h2>Was jeder Schritt bringt</h2><div class="scroll"><table><tr><th>Schritt</th><th class="num">Kosten</th><th class="num">Damage pro Sekunde</th><th class="num">Effective Hit Pool</th></tr>
  <tr><td>Jetzt</td><td class="num"></td><td class="num">1.820.000</td><td class="num">12.300</td></tr>
  <tr><td>1. Pale Sovereign's Demand und zwei Rare Diamonds</td><td class="num">Preis offen</td><td class="num gain">2.090.000</td><td class="num">12.000</td></tr>
  <tr><td>2. Helmet mit +1 als Corruption</td><td class="num">Preis offen</td><td class="num gain">2.250.000</td><td class="num">12.000</td></tr>
  <tr><td>3. Minion-Ring statt Evergrasping Ring</td><td class="num">Preis offen</td><td class="num gain">2.340.000</td><td class="num">12.800</td></tr>
  </table></div>
  <p>Ein besserer Zekoa kommt extra dazu: mit Extra Crits etwa 8 %.</p><p class="dim">Mit Path of Building gerechnet, nicht im Spiel getestet. Summe aller Begleiter, wenn alle treffen. Gegen Gegner mit vollständig gebrochener Armour und mit Onslaught. Ohne gebrochene Armour sind es jetzt etwa 1.370.000. Die Modifier deiner Beasts sind nirgends mitgerechnet. Gerechnet auf dauerhaft markierte Gegner (Voltaic Mark), ohne Mark sind es jetzt etwa 1.320.000. Wolf Pack zählt mit 6 Wölfen. Die Rares sind Beispiele. Preise vom 1. Januar.</p>

  <h2 id="mark">Welche Supports ins Mark?</h2>
  <p>Direkt mehr Damage gibt kein Support. <strong>Lohnend ist, was das Mark länger auf dem Gegner hält</strong> oder die Armour schneller bricht.</p>
  <div class="scroll"><table><tr><th>Support</th><th>Was er macht</th><th>Für dich</th></tr>
  <tr><td><strong>Prolonged Duration II</strong></td><td>35 % längere Dauer</td><td><strong class="gain">Hast du.</strong> Du musst seltener neu markieren</td></tr>
  <tr><td><strong>Eternal Mark</strong></td><td>Mark wird beim ersten Auslösen nicht verbraucht</td><td><strong>Nur im dritten Socket,</strong> als Sicherheit. Hilft nur, falls jemand den Gegner electrocuted</td></tr>
  <tr><td><strong>Mark for Death II</strong></td><td>Armour Break wirkt auf den markierten Gegner 40 % stärker</td><td><strong class="gain">Hast du, gute Wahl.</strong> Der Ring bricht die Armour damit schneller</td></tr>
  <tr><td>Charged Mark</td><td>Shocked Ground, wenn das Mark auslöst</td><td>nein, das soll es ja nicht, und Shock hast du schon</td></tr>
  <tr><td>Mark of Siphoning I und II</td><td>Mana, bei II auch Life, aus deinen eigenen Treffern</td><td>nein, du schlägst kaum selbst</td></tr>
  <tr><td>Cooldown Recovery</td><td>kürzerer Cooldown</td><td>nein, der ist nur 0,5 Sekunden</td></tr></table></div>
  <p>Beide zusammen brauchen genau deine 95 Strength. <strong>Verlierst du Strength, fällt einer aus.</strong> Eternal Mark braucht Intelligence und passt noch dazu. Das Mark selbst bleibt auf Level 17: Mehr Level helfen deinen Begleitern nicht.</p>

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

  <h2 id="shop">Deine drei Jewels</h2><p><strong>Nimm Diamonds statt Sapphires.</strong> Nur auf einem Rare Diamond gehen Minion Damage und Companion Damage zusammen, und beides zählt für deine Beasts.</p>
  <div class="scroll"><table><tr><th>Drei Jewels</th><th class="num">Mehr Damage</th></tr>
  <tr><td>Drei gute Sapphires (mein alter Tipp)</td><td class="num">6 %</td></tr>
  <tr><td>Drei Rare Diamonds ohne Crit-Zeile</td><td class="num">9 %</td></tr>
  <tr><td>Drei Rare Diamonds mit allen vier Zeilen</td><td class="num">13 %</td></tr>
  <tr><td><strong>Pale Sovereign's Demand und zwei solche Diamonds</strong></td><td class="num gain">15 %</td></tr></table></div>
  <h3 class="stage">Pale Sovereign's Demand: stark, aber gerade zu teuer</h3><p>Er zählt deine <strong>Items mit Minion-Mods</strong>. Du hast vier: Helmet, Amulet, Belt und Spirit Spiral. Damit bekommst du zusammen <strong>50 % increased Minion Damage</strong>:</p>
  <ul class="plain"><li><strong>Lesser Leadership:</strong> 12 %, ab 2 Items.</li><li><strong>Moderate Horde:</strong> 20 %, ab 4 Items.</li><li><strong>Greater Leadership:</strong> 18 %, ab 3 Items.</li></ul>
  <p><strong>Nur mit allen drei Zeilen kaufen.</strong> Mit zwei passenden ist er kaum besser als ein guter Rare Diamond. Deine Uniques zählen nicht mit, Companion-Mods auf ihnen wohl auch nicht. Tauschst du ein Minion-Item gegen eins ohne Minion-Mod, fallen die 20 % weg. Genau diese Kombination kostete am 1. Januar <strong>230 Div</strong>. Er bringt nur rund 2 % mehr als ein guter Rare Diamond, darum erst Diamonds und Helmet kaufen.</p>
  <p class="row"><a class="btn main" href="${esc(TRADE.diamondminion)}" target="_blank" rel="noopener">Genau diese drei Zeilen suchen</a></p>
  <h3 class="stage">Rare Jewels: deine Möglichkeiten</h3><p>Der Wert gilt pro Jewel, verglichen mit einem leeren Socket. Du kannst frei mischen. Nimm, was pro Prozent am wenigsten kostet.</p>
  <div class="scroll"><table><tr><th>Jewel</th><th>Diese Zeilen</th><th class="num">Damage</th><th></th></tr>
  <tr><td><strong>Diamond, alle vier Zeilen</strong></td><td>Minion Damage, Companion Damage, Attack and Cast Speed, Critical Damage Bonus</td><td class="num">8,9 %</td><td><a href="${esc(TRADE.jeweldia)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>Diamond ohne Crit</strong></td><td>Minion Damage, Companion Damage, Attack and Cast Speed</td><td class="num">7,6 %</td><td><a href="${esc(TRADE.jeweldia3)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>Sapphire, desecrated</strong></td><td>Minion Damage, Attack and Cast Speed, Critical Damage Bonus, dazu desecrated Companion oder Minion Damage</td><td class="num">7,2 %</td><td><a href="${esc(TRADE.sapphire2)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>Diamond ohne Minion Damage</strong></td><td>Companion Damage, Attack and Cast Speed, Critical Damage Bonus</td><td class="num">6,6 %</td><td><a href="${esc(TRADE.jeweldiac)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>Sapphire, normal</strong></td><td>Minion Damage, Attack and Cast Speed, Critical Damage Bonus</td><td class="num">5,5 %</td><td><a href="${esc(TRADE.sapphire)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>Emerald, desecrated</strong></td><td>Companion Damage, dazu desecrated Companion oder Minion Damage</td><td class="num">4,9 %</td><td><a href="${esc(TRADE.emerald2)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>Deine jetzigen</strong></td><td>je nach Jewel</td><td class="num">3 bis 4 %</td><td></td></tr>
  </table></div>
  <p><strong>Emeralds sind für dich die schwächste Wahl.</strong> Minion Attack Speed und Minion Crit gibt es darauf nicht. Nur mit Companion Damage und einer guten desecrated Zeile sind sie besser als deine jetzigen. Rubies lohnen sich gar nicht.</p>
  <h3 class="stage">Günstig selbst craften</h3><ol class="way"><li><strong>Sapphire kaufen</strong> mit Minion Damage, Attack and Cast Speed, Critical Damage Bonus und einem freien Prefix. ${`<a href="${esc(TRADE.sapphirebase)}" target="_blank" rel="noopener">suchen</a>`}</li>
  <li><strong>Preserved Cranium</strong> darauf (etwa 0,4 Div). Weil nur ein Prefix frei ist, kann auch nur ein Prefix dazukommen.</li><li><strong>Am Well of Souls aufdecken</strong> und Companion Damage (5 bis 10 %) oder Minion Damage (4 bis 8 %) nehmen.</li></ol>
  <p>Kommt nichts Passendes, behält er trotzdem seine drei guten Zeilen. Die genaue Chance kenne ich nicht.</p>
  <h3 class="stage">Megalomaniac: nur beobachten</h3><p>Er ist auf <strong>1 Stück begrenzt</strong>. Mit zwei passenden Notables gibt es gerade nur einen, für 750 Div. Mit den beiden besten bringt er etwa 4 % mehr als ein guter Sapphire. Ich würde höchstens 30 Div zahlen. Am besten sind <strong>Relentless Fallen</strong> und <strong>Armed Force</strong>.</p>
  <p class="row"><a class="btn" href="${esc(TRADE.mega)}" target="_blank" rel="noopener">Megalomaniac: Markt prüfen</a></p>
  <h3 class="stage">Luxus, wenn noch Geld da ist</h3><ul class="plain">
  ${rare("Minion-Ring statt Evergrasping Ring", "luxring", "Minions deal 18 % oder mehr increased Damage, Minions have 6 % oder mehr increased Attack and Cast Speed", "Minion Crit, Life", "Minion Life, Minion Resistances")}
  ${rare("Helmet mit +3 Minion Skills", "luxhelmet", "+2 to Level of all Minion Skills und dazu +1 als Corruption, mindestens 34 % Cold Resistance", "Life und Chaos Resistance, Evasion", "Mana")}</ul>
  <p>Der Helmet bringt etwa 7 %, der Ring etwa 4 %. Preise habe ich keine, schau erst nach.</p>
  <h3 class="stage">Lohnt sich nicht</h3><p><strong>Rare Two Hand Mace craften:</strong> selbst mit drei fast perfekten Prefixes nur etwa 6 % besser als dein Hammer. <strong>Mehr Spirit:</strong> bringt nichts. <strong>Headhunter und Mageblood:</strong> helfen dir, nicht deinen Begleitern.</p>
  <h3 class="stage">Später: mehr Chaos Resistance</h3><p>Der neue Belt hat dich 20 % Chaos Resistance gekostet, du bist bei 50 %. Wenn du mal ein Rare tauschst, achte darauf. Fire, Cold und Lightning sind mit dem Hammer voll.</p>
  <h3 class="stage">Das bleibt</h3><p>The Hammer of Faith, der Belt, Treefingers mit Carved Majesty, Spirit Spiral, Sylvan's Effigy, The Fallen Formation, Amulet und Boots.</p>

  <h2 id="flasks">Flasks und Charms</h2><p>Hier geht wenig Damage, aber ein Charm lohnt sich.</p><div class="scroll"><table><tr><th>Du hast</th><th>Was tun</th></tr>
  <tr><td><strong>Rite of Passage</strong> (Spirit Of The Ox)</td><td><strong class="gain">Gegen Spirit Of The Primate tauschen:</strong> 30 % increased Minion Damage und 23 % Chaos Resistance. Etwa 6 % mehr Damage, 10 bis 20 Sekunden nach jedem getöteten Rare oder Unique. Im Kampf gegen einen einzelnen Boss bringt er meist nichts</td></tr>
  <tr><td><strong>Thawing Charm</strong></td><td>Behalten, Freeze ist gefährlich. Besser: einer mit viel Recover Life when Used (bis 350)</td></tr>
  <tr><td><strong>Silver Charm</strong></td><td>Ist klein (92 Life), der Ox-Effekt gegen Slow fällt mit Primate aber weg. Also behalten</td></tr>
  <tr><td><strong>Ultimate Life Flask</strong></td><td>Gut. Ersatz nur mit 76 % oder mehr increased Amount Recovered und 0.25 Charges per Second</td></tr>
  <tr><td><strong>Ultimate Mana Flask</strong></td><td>Reicht völlig</td></tr></table></div>
  <p><strong>Alle haben 0 % Quality.</strong> Glassblower's Baubles bis 20 % sind billig. Flasks und Charms nicht corrupten, das bringt dir nichts.</p>
  <p class="row"><a class="btn main" href="${esc(TRADE.primate)}" target="_blank" rel="noopener">Rite of Passage mit Primate suchen</a></p>

  <h2 id="vaal">Lohnt es sich, Items zu corrupten?</h2><p><strong>Nein, nicht das, was du trägst.</strong> Ein Vaal Orb kann Mods neu würfeln, und dein Amulet oder Spirit Spiral zu verlieren wäre viel teurer als der mögliche Gewinn. <strong>Kauf gute Corruptions fertig:</strong></p>
  <div class="scroll"><table><tr><th>Fertig corrupted kaufen</th><th class="num">Mehr Damage</th><th></th></tr>
  <tr><td><strong>Helmet</strong> mit +2 und dazu +1 Minion Skills</td><td class="num">7,5 %</td><td><a href="${esc(TRADE.luxhelmet)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>Amulet</strong> mit +3 Minion Skills und +1 to Level of all Skills, dazu mindestens 40 Spirit</td><td class="num">7,5 %</td><td><a href="${esc(TRADE.amuletplus)}" target="_blank" rel="noopener">suchen</a></td></tr>
  <tr><td><strong>The Fallen Formation</strong> mit 17 bis 18 % statt 15 % Weapon Damage</td><td class="num">bis 2,4 %</td><td><a href="${esc(TRADE.fallen18)}" target="_blank" rel="noopener">suchen</a></td></tr></table></div>
  <p>Beim Amulet muss Warlord Leader schon drauf sein, oder du prüfst vorher, ob du corrupted Amulets noch anointen kannst. Und es muss deine Resistances ersetzen: etwa 43 % Fire, 10 % Cold und 10 % Lightning. Ob es The Fallen Formation mit mehr als 15 % wirklich gibt, ist eine Vermutung: Dein Sceptre liegt durch die Corruption auch über dem normalen Maximum.</p>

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
  <p class="row"><button class="btn main" data-mpob="boss">PoB-Code: mit Jewels</button><button class="btn" data-mpob="max">PoB-Code: dazu Helmet</button><button class="btn" data-mpob="zoo">PoB-Code: dazu Minion-Ring</button><a class="btn" href="https://maxroll.gg/poe2/pob/t0nk040j" target="_blank" rel="noopener">Dein Stand vom 1.1.</a><a class="btn" href="https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide" target="_blank" rel="noopener">Maxroll-Guide</a></p>`;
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
