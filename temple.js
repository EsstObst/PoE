"use strict";
// Seite "Vaal Temple". Inhalte stehen in DATA.temple, die Planer-Logik (cells, analyse) in app.js.
// Das Brett liegt schräg wie im Spiel: Eingang unten links, Atziri oben rechts.
const ROMAN = ["", "I", "II", "III", "IV"];
// Eine Tür gibt es nur mit einem Path oder wenn ein Raum den anderen hochstuft.
function door(a, b) {
  if (!a || !b) return false;
  if (a.r === "path" || b.r === "path") return true;
  // Der Architect verbindet sich mit jedem Nachbarn.
  if (a.r === "architect" || b.r === "architect") return true;
  // Ein Dynamo versorgt Räume nur über den Weg. Türen hat er höchstens zu seinen eigenen Helfern.
  for (const [g, o] of [[a, b], [b, a]]) if (g.r === "generator") return DATA.rooms.generator.by.includes(o.r);
  return !!(DATA.rooms[a.r].by?.includes(b.r) || DATA.rooms[b.r].by?.includes(a.r));
}
// o: w = Felder pro Zeile, nums = {Feld: Nummer}, ghost/bad/bait = Set von Feldern, med/hint = Feld, cut = Array, click, gates, label
function iso(list, o = {}) {
  const w = o.w || 9, h = list.length / w, X = 52, Y = 45;
  const at = i => { const c = i % w, r = h - 1 - Math.floor(i / w); return [X * (c + r), Y * (c - r)]; };
  const dia = ([x, y], k) => `M${x - X * k} ${y}L${x} ${y - Y * k}L${x + X * k} ${y}L${x} ${y + Y * k}Z`;
  const size = i => list[i].r === "path" ? .42 : .8;
  const has = (s, i) => !!s && s.has(i);
  const links = [], gaps = [];
  list.forEach((c, i) => { if (c) for (const j of [i % w < w - 1 && i + 1, i + w < list.length && i + w]) if (j && list[j]) (door(c, list[j]) ? links : gaps).push([i, j]); });
  const line = ([i, j], cls) => { const [a, b] = at(i), [c, d] = at(j); return `<path class="${cls}" d="M${a} ${b}L${c} ${d}"/>`; };
  let ends = "", endIcons = "";
  if (o.gates) {
    const e = [X * 3, -Y * -5], z = [X * 13, -Y * 5], e9 = at(76), t1 = at(4);
    ends = [[e, e9], [z, t1]].filter((_, k) => list[k ? 4 : 76]).map(([p, q]) => `<path class="wall" d="M${p}L${q}"/>`).join("");
    endIcons = `${[[e, e9], [z, t1]].filter((_, k) => list[k ? 4 : 76]).map(([p, q]) => `<path class="floor" d="M${p}L${q}"/>`).join("")}
      <path class="gatebox" d="${dia(e, .8)}"/><path class="gatebox" d="${dia(z, .8)}"/><image href="img/rooms/atziri.webp" x="${z[0] - 29}" y="${z[1] - 29}" width="58" height="58"/>
      <text class="gatename" x="${e[0] - 50}" y="${e[1] + 8}" text-anchor="end">Eingang</text><text class="gatename" x="${z[0] + 50}" y="${z[1] + 8}">Atziri</text>`;
  }
  const edge = !o.gates ? "" : "ABCDEFGHI".split("").map((l, c) => c === 4 ? "" : `<text class="edge" x="${X * c - X * .78}" y="${Y * c + Y * .9 + 6}">${l}</text>`).join("")
    + Array.from({ length: 9 }, (_, r) => `<text class="edge" x="${X * (8 - r) - X * .78}" y="${-Y * (8 - r) - Y * .7 + 6}">${r + 1}</text>`).join("");
  const pad = o.gates ? 20 : 6, x0 = -X - pad - (o.gates ? 20 : 0), y0 = -Y * h - pad, vw = X * (w + h) + (x0 + X) * -2, vh = Y * (w + h) + pad * 2;
  return `<svg class="iso ${o.click ? "play" : ""}" viewBox="${x0} ${y0} ${vw} ${vh}" ${o.click ? 'role="group"' : 'role="img"'} aria-label="${esc(o.label || "Tempel")}">
  ${list.map((c, i) => `<path class="tile" d="${dia(at(i), .94)}"/>`).join("")}${edge}
  <g>${ends}${links.map(l => line(l, "wall")).join("")}${list.map((c, i) => c ? `<path class="wallbox" d="${dia(at(i), size(i))}"/>` : "").join("")}</g>
  <g>${links.map(l => line(l, "floor")).join("")}${list.map((c, i) => c ? `<path class="floorbox ${c.r === "path" ? "" : DATA.rooms[c.r].item ? "sell" : "room"}" d="${dia(at(i), size(i))}"/>` : "").join("")}${endIcons}</g>
  ${o.gaps ? gaps.map(([i, j]) => { const a = at(i), b = at(j), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; return `<path class="nodoor" d="M${x - 11} ${y - 11}l22 22m0 -22l-22 22"/>`; }).join("") : ""}
  ${list.map((c, i) => {
    const [x, y] = at(i), room = c && DATA.rooms[c.r], tier = c && !NOTIER.includes(c.r);
    const name = `${label(i)}: ${c ? room.name + (tier ? ` Tier ${ROMAN[c.t]}` : "") : "leer"}`;
    const ring = has(o.ghost, i) ? "ghost" : has(o.bad, i) ? "bad" : has(o.bait, i) ? "bait" : o.hint === i ? "hint" : "";
    return `<g class="${o.cut?.[i] ? "cut" : ""}" ${o.click ? `data-cell="${i}" role="button" tabindex="0" aria-label="${esc(name)}"` : ""}>${o.gates ? `<title>${esc(name)}</title>` : ""}
      <path class="hit" d="${dia([x, y], .94)}"/>${ring ? `<path class="ring ${ring}" d="${dia([x, y], .86)}"/>` : ""}
      ${c && c.r !== "path" ? `<image href="img/rooms/${c.r}.webp" x="${x - 28}" y="${y - 29}" width="56" height="56"/>` : ""}
      ${tier && !o.plain ? `<text class="rt" x="${x + 15}" y="${y + 25}">${ROMAN[c.t]}</text>` : ""}
      ${o.med === i ? `<image href="img/medallions/quipolatl.webp" x="${x - 20}" y="${y - 66}" width="40" height="40"/>` : ""}
      ${o.nums?.[i] ? `<circle class="numdot" cx="${x}" cy="${y - 36}" r="16"/><text class="numtxt" x="${x}" y="${y - 29}">${o.nums[i]}</text>` : ""}</g>`;
  }).join("")}</svg>`;
}
const mini = (rows, o) => {
  const c = rows.join(" ").split(" ").map(t => t === ".." ? null : { r: CODE[t.slice(0, 2)], t: +(t[2] || 1) });
  return iso(c, { w: rows[0].split(" ").length, gaps: true, ...o, bad: new Set(o.bad), bait: new Set(o.bait) });
};
const pic = r => `<img src="img/rooms/${r}.webp" alt="">`;

function temple() {
  const P = DATA.temple, a = analyse(), cur = DATA.layouts.find(l => l.id === state.layout);
  const got = b => !!state.done[`${P.build.id}:${b.cell}`];
  const now = preset(P.build.layout), nums = {}, ghost = new Set();
  P.build.cards.forEach((b, n) => { nums[b.cell] = n + 1; if (!got(b)) ghost.add(b.cell); });
  const left = ghost.size;
  const chain = P.chains.find(c => c.id === state.goal) || P.chains[0], goal = preset(chain.layout);
  const worth = list => list.reduce((s, c) => s + (c && c.t >= 3 && DATA.rooms[c.r].item ? price(c.r)?.div || 0 : 0), 0);
  const sells = Object.entries(DATA.rooms).filter(([k, r]) => r.item && price(k)).sort((x, y) => price(y[0]).div - price(x[0]).div);
  const bad = new Set(a.out.filter(o => o.kind === "fix" && o.at >= 0).flatMap(o => o.all || [o.at]));
  return `<h1>Vaal Temple</h1>
  <p>Atziri ist offen. So legst du deine Karten vor dem Run. Das Brett liegt genauso wie in deiner Konsole: Eingang unten links, Atziri oben rechts.</p>

  <section class="tsplit"><div class="board">${iso(now, { nums, ghost, gates: true, label: "Dein Tempel mit den nächsten Räumen" })}</div>
  <div><h2>In dieser Reihenfolge legen</h2><ol class="cards">${P.build.cards.map((b, n) => `<li class="${got(b) ? "got" : ""}"><label><input type="checkbox" data-done="${P.build.id}:${b.cell}" ${got(b) ? "checked" : ""}><b>${n + 1}</b>${pic(now[b.cell].r)}<span><strong>${esc(DATA.rooms[now[b.cell].r].name)}</strong><br>${esc(b.why)}</span></label></li>`).join("")}</ol>
  <p class="${left ? "dim" : "gain"}">${left ? `Noch ${left} ${left === 1 ? "Karte" : "Karten"}. Hak ab, was liegt. Fehlt dir eine Karte, warte auf sie und leg den Rest als Köder links an den Weg.` : "Alles liegt. Schick mir einen Screenshot."}</p></div></section>

  <h2>Dein nächstes Ziel</h2>
  <p class="aim">${pic("smithy")}<span><strong>Architect und Atziri in einem Run.</strong> Nimm vorher den Infuser aus der Bronzeworks mit, im besten Fall etwa ${de(price("smithy").div, 1)} Div wert.</span></p>
  <ol class="way">${P.runs.map(s => `<li>${s}</li>`).join("")}</ol>
  <h3 class="sub">Welche Karte kommt wohin?</h3>
  <ul class="draws">${P.draws.map(([r, t]) => `<li>${r ? pic(r) : `<img src="img/medallions/uromoti.webp" alt="">`}<div><strong>${r ? esc(DATA.rooms[r].name) : "Alles andere"}</strong><br>${esc(t)}</div></li>`).join("")}</ul>

  <h2>Was ist gut, was ist schlecht?</h2>
  <div class="rules">${P.rules.map(r => `<section><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p><div class="pair">
    <figure class="good">${mini(r.good.rows, { ...r.good, label: "Gut: " + r.good.text })}<figcaption><strong>Gut</strong> ${esc(r.good.text)}</figcaption></figure>
    <figure class="nope">${mini(r.nope.rows, { ...r.nope, label: "Schlecht: " + r.nope.text })}<figcaption><strong>Schlecht</strong> ${esc(r.nope.text)}</figcaption></figure></div></section>`).join("")}</div>
  <h3 class="sub">Wer macht wen besser?</h3>
  <p>Jeder passende Helfer hebt den Raum um einen Tier. Zwei verschiedene bringen ihn also auf Tier III. Der Dynamo ist die Ausnahme: Er liegt nicht daneben, sondern am Weg und wirkt über den Weg.</p>
  <ul class="helps">${P.helps.map(k => `<li><span class="eq">${DATA.rooms[k].by.map(pic).join("<i>+</i>")}<i>=</i>${pic(k)}</span><span><strong>${esc(DATA.rooms[k].name)}</strong><br><span class="dim">mit ${DATA.rooms[k].by.map(b => esc(DATA.rooms[b].name)).join(" und ")}</span></span></li>`).join("")}</ul>

  <h2 id="goals">Zwei Schlangen mit je 8 Räumen</h2>
  <p>Beide beginnen mit deiner Bronzeworks und kommen ohne Depot aus.</p>
  <div class="row filters">${P.chains.map(c => `<button class="btn" data-goal="${c.id}" aria-pressed="${c === chain}">${esc(c.name)}</button>`).join("")}</div>
  <section class="tsplit"><div class="board">${iso(goal, { gates: true, med: chain.med, bait: new Set(chain.bait), label: chain.name })}</div>
  <div><h3>${esc(chain.title)}</h3><p>${esc(chain.text)}</p>
  <ol class="strip">${chain.order.map(i => `<li title="${esc(DATA.rooms[goal[i].r].name)}">${pic(goal[i].r)}<span>${ROMAN[goal[i].t]}</span></li>`).join("")}</ol>
  <p>Räume zum Verkaufen: <strong class="gain">bis zu ${de(worth(goal), 1)} Div</strong>, einmal pro Aufbau.</p>
  <h3 class="sub">Nimm sie, wenn</h3><p>${esc(chain.when)}</p><h3 class="sub">Achte auf</h3><p>${esc(chain.care)}</p>
  <p class="dim">Roter Rand: Köder, darf verschwinden. Der Pfeil zeigt, wohin Quipolatl's Medallion kommt.</p>
  <button class="btn main" data-load="${chain.layout}">In den Planer laden</button></div></section>
  <p class="dim">${esc(P.unsure)}</p>

  <h2 id="planner">Planer: erst hier testen, dann im Spiel legen</h2>
  <p>Im Spiel kannst du eine gelegte Karte nicht einfach zurücknehmen. Hier schon.</p>
  <ol class="way">${P.how.map(s => `<li>${s}</li>`).join("")}</ol>
  <div class="row"><label for="layout">Layout</label><select id="layout">${cur ? "" : "<option selected disabled>Dein gespeichertes Layout</option>"}${DATA.layouts.map(l => `<option value="${l.id}" ${l.id === state.layout ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>
  <button class="btn" data-act="reset">Zurücksetzen</button><button class="btn" data-act="clear">Leeren</button><button class="btn" data-act="copy">Layout kopieren</button><button class="btn" data-act="paste">Layout einfügen</button></div>
  <h3 class="sub">Raum auswählen</h3>
  <div class="palette"><button class="tool" data-tool="tier" aria-pressed="${tool === "tier"}">Tier ändern</button><button class="tool" data-tool="erase" aria-pressed="${tool === "erase"}">Weg&shy;nehmen</button>
  ${Object.entries(DATA.rooms).map(([k, r]) => `<button class="tool" data-tool="${k}" aria-pressed="${tool === k}" title="${esc(r.name)}">${k === "path" ? "" : pic(k)}<span>${esc(r.name)}</span></button>`).join("")}</div>
  <p>${toolText()}</p>
  <section class="tsplit"><div class="board">${iso(cells, { gates: true, click: true, bad, hint, cut: a.cut, label: "Planer" })}</div>
  <div><h3>Das würde ich ändern</h3>
  <ul class="advice">${a.out.map(o => `<li class="${o.kind}">${o.at >= 0 ? `<button data-hint="${o.at}">${esc(o.text)}</button>` : esc(o.text)}</li>`).join("") || "<li>Passt so.</li>"}</ul>
  <p>Räume zum Verkaufen: <strong class="gain">bis zu ${de(a.value, 1)} Div</strong></p></div></section>

  <h2>Was lohnt sich zum Verkaufen?</h2><div class="scroll"><table><tr><th>Raum ab Tier III</th><th>Item</th><th class="num">Preis</th></tr>
  ${sells.map(([k, r]) => `<tr><td>${pic(k)}${esc(r.name)}</td><td><img src="img/items/${r.item}.webp" alt="">${esc(price(k).name)}${["corruption", "sacrificial", "thaumaturge"].includes(k) ? " (im Spiel prüfen)" : ""}</td><td class="num gain">${de(price(k).div, 2)} Div</td></tr>`).join("")}</table></div>
  <p class="dim">Preise von poe.ninja, ${PRICES.date}. Bei der Bronzeworks zählt der teuerste von vier möglichen Infusern.</p>

  <h2 id="restricted">Restricted Rooms: welche nehmen?</h2>
  <p>Du legst sie nach dem Architect an seiner Konsole. Erreichst du einen, ist er nach dem Run weg. Von oben nach unten: der beste zuerst.</p>
  <div class="scroll"><table><tr><th>Raum</th><th>Was ist drin?</th><th>Bester Drop</th><th>Urteil</th></tr>
  ${DATA.restricted.map(([k, n, w, top, u]) => `<tr><td>${pic(k)}${esc(n)}</td><td>${esc(w)}</td><td>${esc(top)}</td><td><strong>${esc(u)}</strong></td></tr>`).join("")}</table></div>
  <p class="dim">Preise vom 2. Januar 2027. Drop-Raten sind nirgends veröffentlicht.</p>

  <h2>Lohnt sich die Kette für dich?</h2><p>Trag jeden Zyklus ein: beide Runs plus die Maps für die Beacons. Atziri's Communion nicht mitzählen, sonst verzerrt ein Glückstreffer alles.</p>
  ${runsHtml()}
  <form class="row add" id="run"><select name="kind" aria-label="Variante"><option value="rush">Nur Rush</option><option value="chain">Mit Kette</option></select>
  <input type="number" name="min" min="1" step="1" required placeholder="Minuten" aria-label="Minuten"><input type="number" name="div" min="0" step="0.1" required placeholder="Div" aria-label="Erlös in Div"><button class="btn main">Zyklus eintragen</button>
  ${state.runs.length ? '<button type="button" class="btn" data-act="undo">Letzten löschen</button>' : ""}</form>

  <h2>Medallions</h2><div class="cols">${DATA.medallions.map(([k, n, t, own]) => `<div class="med"><img src="img/medallions/${k}.webp" alt=""><div><strong>${esc(n)}</strong>${own ? ` <span class="gain">${esc(own)}</span>` : ""}<br>${esc(t)}</div></div>`).join("")}</div>
  ${areaTasks("temple")}`;
}
