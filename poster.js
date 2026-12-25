// Draw at export resolution. The editor, enlarged proof and PNG share one canvas.
function drawPoster(canvas, author, tall, sheet, cover, reviewers) {
  const height = tall ? 1920 : 1350;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const plum = "#32102f";
  const cream = "#fff0d2";
  const pink = "#ff93ac";
  const yellow = "#ffcf78";
  const violet = "#c9aff6";
  const accent = [pink, "#ffaa78", violet, yellow, "#89d9bf", "#abebc9", "#ff9b84", "#bbb6fe"][cover];
  const dark = "#492441";
  const display = "Barlow, Impact, sans-serif";
  const { stats, pulls, days } = author;
  const inset = 28;
  const left = 66;
  const right = 1080 - left;
  const top = tall ? 143 : 111;
  const side = tall ? 584 : 480;
  const seam = top + side;
  const metrics = seam + (tall ? 177 : 130);
  const notes = metrics + (tall ? 154 : 99);
  const graph = tall ? 1415 : 1070;
  const center = (inset + side + 1080 - inset) / 2;
  const max = Math.max(...author.months);
  const formatNumber = n => n.toLocaleString("en-US");

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function type(value, x, y, size, color = plum, face = display, align = "left", width = 960, weight = 800) {
    ctx.font = weight + " " + size + "px " + face;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(String(value), x, y, width);
  }
  function label(value, x, y, size = 24, color = dark, align = "left", width = 450) {
    type(value, x, y, size, color, "monospace", align, width, 700);
  }
  function rule(y, x1 = left, x2 = right) {
    rect(x1, y, x2 - x1, 2, "#43153355");
  }
  function line(x1, y1, x2, y2, color, thickness) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  rect(0, 0, 1080, height, plum);
  rect(inset, top, 1080 - inset * 2, graph - top, cream);
  const cy = top / 2;
  ctx.save();
  ctx.translate(83, cy);
  ctx.rotate(-.19);
  for (const color of [yellow, pink, violet]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(Math.PI / 3);
  }
  star(ctx, 0, 0, 8, cream);
  ctx.restore();
  type("Electron Rewind", 140, cy + 19, 54, cream, "Georgia", "left", 658, "italic bold");
  for (let i = 0; i < 3; i++) {
    const x = 785 + i * 26;
    line(x, cy + 23, x + 24, cy - 23, [pink, violet, yellow][i], 16);
  }
  type("2026", 1034, cy + 24, 68, accent, display, "right");

  const half = sheet.naturalWidth / 2;
  const cell = cover % 4;
  ctx.drawImage(sheet, (cell % 2) * half + 3, Math.floor(cell / 2) * half + 3,
    half - 6, half - 6, inset, top, side, side);
  const panelStart = inset + side;
  const panelWidth = 1080 - inset - panelStart;
  const middle = top + side * .35;
  type(formatNumber(pulls.length), center, middle, tall ? 225 : 196, plum, display, "center", panelWidth - 38);
  label(pulls.length === 1 ? "MERGED PR" : "MERGED PRs", center, middle + 43, 30, plum, "center");
  const divider = middle + (tall ? 76 : 65);
  rule(divider, panelStart + 30, 1052 - 30);
  const measures = [[days.size, days.size === 1 ? "active day" : "active days"],
    [stats?.fixes.size ?? 0, stats?.fixes.size === 1 ? "issue fixed" : "issues fixed"],
    [stats?.given ?? 0, "reviews given"], [stats?.received ?? 0, "reviews received"]];
  const column = panelWidth / 2;
  const rowHeight = (seam - divider) / 2;
  rect(center, divider + 14, 2, seam - divider - 28, "#43153355");
  rule(divider + rowHeight, panelStart + 30, 1022);
  measures.forEach(([amount, name], index) => {
    const x = panelStart + column * (index % 2 + .5);
    const y = divider + rowHeight * (Math.floor(index / 2) + .6);
    type(formatNumber(amount), x, y, tall ? 83 : 69, plum, display, "center", column - 20);
    type(name, x, y + (tall ? 34 : 28), 26, plum, "Arial", "center", column - 22, 700);
  });

  rect(inset, seam, 1024, metrics - seam, accent);
  const nameY = (seam + metrics) / 2;
  const handle = "@" + author.login;
  const nameSize = tall ? 110 : 98;
  ctx.font = "800 " + nameSize + "px " + display;
  const fitted = Math.min(nameSize, 697 / ctx.measureText(handle).width * nameSize);
  type(handle, left, nameY + fitted * .34, fitted, plum, display, "left", 697);
  ctx.save();
  ctx.setLineDash([9, 8]);
  line(791, seam, 791, metrics, plum, 2);
  ctx.restore();
  label("MERGE RANK", 920, nameY - (tall ? 30 : 22), 23, plum, "center");
  type("#" + author.rank, 920, nameY + (tall ? 56 : 45), tall ? 94 : 74, plum, display, "center", 194);
  for (const x of [inset, 1080 - inset]) point(ctx, x, nameY, 20, plum);

  const deltaY = (metrics + notes) / 2;
  if (stats) {
    const pairs = [["+" + formatNumber(stats.added), "lines added", "#146251"],
      ["−" + formatNumber(stats.deleted), "lines deleted", "#a8274b"]];
    pairs.forEach(([value, caption, color], i) => {
      const x = left + i * 499;
      const fontSize = tall ? 72 : 60;
      type(value, x, deltaY + 18, fontSize, color, display, "left", 263);
      const advance = Math.min(ctx.measureText(value).width, 263);
      type(caption, x + advance + 14, deltaY + 15, 29, plum, "Arial", "left", 183, 700);
    });
  }
  rule(notes);
  const y = notes + (tall ? 58 : 42);
  const interval = tall ? 57 : 40;
  rect(518, notes + 22, 2, graph - notes - 44, "#43153355");
  const records = [["BIGGEST CL", stats?.largest, "+"], ["BIGGEST CLEANUP", stats?.cleanup, "−"]];
  records.forEach(([caption, record, sign], i) => {
    const row = y + i * (tall ? 149 : 105);
    label(caption, left, row, 24);
    const value = record ? "#" + record.pull.pr : "—";
    type(value, left, row + interval + 11, tall ? 62 : 49);
    if (record) type(sign + formatNumber(record.lines), 480, row + interval + 11, tall ? 53 : 44,
      i ? "#a8274b" : "#146251", display, "right", 192);
  });
  label("TOP REVIEWERS", 555, y, 24);
  label("PRs", right, y, 24, dark, "right");
  if (!reviewers.length) type("No recorded reviews", 555, y + interval + 7, 29, dark, "Arial");
  for (const [i, [name, total]] of reviewers.entries()) {
    const row = y + (i + 1) * interval + 7;
    type("@" + name, 555, row, tall ? 35 : 31, plum, "Arial", "left", 375, 700);
    label(total, right, row, tall ? 32 : 28, plum, "right");
  }

  const footer = height - (tall ? 93 : 66);
  label("MONTHLY MERGES", left, graph + (tall ? 62 : 42), 25, cream);
  const active = author.months.filter(Boolean).length;
  label(active + (active === 1 ? " ACTIVE MONTH" : " ACTIVE MONTHS"), right,
    graph + (tall ? 62 : 42), 23, accent, "right");
  const baseline = footer - (tall ? 77 : 49);
  const spacing = (right - left) / 12;
  author.months.forEach((value, i) => {
    const x = left + (i + .5) * spacing;
    const color = value === max ? yellow : violet;
    const bar = value ? Math.max(7, value / max * (tall ? 205 : 72)) : 3;
    rect(x - 23, baseline - bar, 46, bar, value ? color : "#906b89");
    if (value) label(value, x, baseline - bar - 10, 24, cream, "center");
    label(months[i], x, baseline + 32, 22, value === max ? yellow : cream, "center");
  });
  line(left, footer, right, footer, "#a780a3", 1);
  label("electron/electron", left, footer + (tall ? 56 : 39), 22, cream);
  label("THROUGH " + dateLabel(snapshot.cutoff).toUpperCase(), right,
    footer + (tall ? 56 : 39), 22, cream, "right");
}
