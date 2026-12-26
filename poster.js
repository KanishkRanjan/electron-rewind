// The preview and both PNG formats use the same print-resolution canvas.
function drawPoster(canvas, author, tall, sheet, cover) {
  const height = tall ? 1920 : 1350;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const plum = "#32102f";
  const cream = "#fff0d2";
  const pink = "#ff93ac";
  const yellow = "#ffcf78";
  const violet = "#c9aff6";
  const accent = [pink, "#ffaa78", violet, yellow, "#89d9bf", "#abebc9", "#ff9b84", "#bbb6fe"][cover];
  const display = "Barlow, Impact, sans-serif";
  const { stats, pulls, days } = author;
  const reviewOnly = !pulls.length;
  const left = 62;
  const right = 1080 - left;
  const horizon = tall ? 714 : 520;
  const formatNumber = n => n.toLocaleString("en-US");

  function type(value, x, y, size, color = plum, face = display, align = "left", width = 960, weight = 800) {
    ctx.font = weight + " " + size + "px " + face;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(String(value), x, y, width);
  }
  function label(value, x, y, size = 24, color = plum, align = "left", width = 450) {
    type(value, x, y, size, color, "monospace", align, width, 700);
  }
  // Center the pair as a unit, even when one value is several digits longer.
  function pair(x, y, first, second, gap) {
    const width = ([value, size, , face, limit, weight = 800]) => {
      ctx.font = weight + " " + size + "px " + face;
      return Math.min(ctx.measureText(value).width, limit);
    };
    const draw = ([value, size, color, face, limit, weight], at) =>
      type(value, at, y, size, color, face, "left", limit, weight);
    const advance = width(first);
    const start = x - (advance + gap + width(second)) / 2;
    draw(first, start);
    draw(second, start + advance + gap);
  }
  function ellipse(rx, ry, color, thickness, start = 0, end = Math.PI * 2) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, start, end);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }

  // A curved paper edge follows the orbit, with three narrow bands of ink.
  ctx.fillStyle = plum;
  ctx.fillRect(0, 0, 1080, height);
  for (const [offset, color] of [[-35, "#f57c92"], [-23, yellow], [-11, "#b5a2ef"], [0, cream]]) {
    const base = horizon + offset;
    ctx.beginPath();
    ctx.moveTo(0, base);
    ctx.bezierCurveTo(390, base + 117, 731, base - 150, 1080, base - 37);
    ctx.lineTo(1080, height);
    ctx.lineTo(0, height);
    ctx.fillStyle = color;
    ctx.fill();
  }
  const mast = tall ? 102 : 65;
  ctx.save();
  ctx.translate(left + 36, mast);
  ctx.rotate(-.19);
  for (const color of [yellow, pink, violet]) {
    ellipse(36, 13, color, 3.6);
    ctx.rotate(Math.PI / 3);
  }
  star(ctx, 0, 0, 8, cream);
  ctx.restore();
  type("Electron Rewind", left + 95, mast + 17, 53, cream, "Georgia", "left", 534, "italic bold");
  label("2 0 2 6", right, mast + 10, 32, accent, "right");

  const planet = tall ? 229 : 202;
  const cx = tall ? 778 : 792;
  const cy = tall ? 407 : 287;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-.42);
  const orbit = tall ? 312 : 294;
  ellipse(orbit, planet * .42, accent, 3);
  ellipse(orbit - 11, planet * .48, cream, 1.5);
  star(ctx, -orbit * .94, planet * .14, 22, yellow);
  point(ctx, orbit * .96, -planet * .12, 7, cream);
  ctx.rotate(.42);
  point(ctx, 0, 0, planet + 6, plum);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, planet, 0, Math.PI * 2);
  ctx.clip();
  const half = sheet.naturalWidth / 2;
  const cell = cover % 4;
  ctx.drawImage(sheet, (cell % 2) * half + 4, Math.floor(cell / 2) * half + 4,
    half - 8, half - 8, -planet, -planet, planet * 2, planet * 2);
  ctx.restore();
  ellipse(planet, planet, cream, 3);
  ctx.restore();
  star(ctx, 578, mast + 41, 15, accent);
  star(ctx, 522, cy - 51, 9, cream);
  star(ctx, 469, cy + 25, 18, yellow);
  star(ctx, 1015, cy - 167, 13, cream);

  const handle = "@" + author.login;
  const handleSize = tall ? 91 : 84;
  ctx.font = "800 " + handleSize + "px " + display;
  const fitted = Math.min(handleSize, Math.max(44, 475 / ctx.measureText(handle).width * handleSize));
  type(handle, left, tall ? 245 : 178, fitted, accent, display, "left", 475);
  const score = reviewOnly ? stats.given : pulls.length;
  const scoreLabel = reviewOnly ? (score === 1 ? "review given" : "reviews given") :
    (score === 1 ? "merged PR" : "merged PRs");
  type(formatNumber(score), left - 6, horizon - 125, tall ? 370 : 253, cream, display, "left", 390);
  type(scoreLabel, left, horizon - 56, 54, cream, "Georgia", "left", 405, "italic");

  // A round ink stamp straddles the illustration and the paper.
  ctx.save();
  // Leave the fourth astronaut visible on the crew cover.
  ctx.translate(cover === 7 ? 596 : 908, horizon - 71);
  ctx.rotate(cover === 7 ? -.12 : .12);
  point(ctx, 0, 0, 108, plum);
  point(ctx, 0, 0, 101, accent);
  ellipse(92, 92, plum, 2);
  label(reviewOnly ? "REVIEW" : "MERGE", 0, -43, 21, plum, "center");
  type("#" + (reviewOnly ? author.reviewRank : author.rank), 0, 29, 84, plum, display, "center", 145);
  label("RANK", 0, 62, 21, plum, "center");
  ctx.restore();

  const active = author.months.filter(Boolean).length;
  const measures = reviewOnly ? [
    [stats.reviewed, stats.reviewed === 1 ? "PR reviewed" : "PRs reviewed"],
    [active, active === 1 ? "merge month" : "merge months"],
    [stats.filed.length, stats.filed.length === 1 ? "issue filed" : "issues filed"],
  ] : [
    [days.size, days.size === 1 ? "active day" : "active days"],
    [stats?.fixes.size ?? 0, stats?.fixes.size === 1 ? "issue fixed" : "issues fixed"],
    [active, active === 1 ? "active month" : "active months"],
    ...(stats?.given ? [[stats.given, stats.given === 1 ? "review given" : "reviews given"]] : []),
  ];
  const description = [handle, formatNumber(score) + " " + scoreLabel,
    (reviewOnly ? "Review" : "Merge") + " rank #" + (reviewOnly ? author.reviewRank : author.rank)];
  const metricY = horizon + (tall ? 187 : 134);
  const column = (right - left + 36) / measures.length;
  measures.forEach(([amount, name], index) => {
    description.push(formatNumber(amount) + " " + name);
    const x = left - 18 + column * (index + .5);
    type(formatNumber(amount), x, metricY, tall ? 116 : 94, plum, display, "center", column - 40);
    type(name, x, metricY + (tall ? 46 : 36), tall ? 31 : 27, plum, "Arial", "center", column - 24, 700);
    if (index) star(ctx, x - column / 2, metricY - 17, 10, "#b04d64");
  });

  const muted = "#77445b";
  const red = "#ad3156";
  const green = "#176551";
  const detailY = horizon + (tall ? 350 : 270);
  const centers = [left + 222, right - 222];
  if (!reviewOnly && stats) {
    // Pair each total with the PR that contributed the most to it.
    const highlights = [
      [stats.added, "added", green, "+", "Biggest PR", stats.largest],
      [stats.deleted, "deleted", red, "−", "Biggest cleanup", stats.cleanup],
    ];
    highlights.forEach(([amount, action, color, sign, title, record], index) => {
      const x = centers[index];
      const total = sign + formatNumber(amount);
      const caption = (amount === 1 ? "line " : "lines ") + action;
      pair(x, detailY, [total, tall ? 92 : 76, color, display, 252],
        [caption, tall ? 35 : 30, color, "Georgia", 182, "italic"], 14);
      description.push(formatNumber(amount) + " " + caption);
      if (!record) return;
      const center = stats.largest && stats.cleanup ? x : 540;
      const row = detailY + (tall ? 97 : 72);
      label(title.toUpperCase(), center, row, tall ? 29 : 26, muted, "center");
      const y = row + (tall ? 88 : 66);
      pair(center, y, ["#" + record.pull.pr, tall ? 83 : 65, plum, display, 215],
        [sign + formatNumber(record.lines), tall ? 70 : 56, color, display, 205], 22);
      description.push(title + " #" + record.pull.pr + " " + sign + formatNumber(record.lines));
    });
  } else if (reviewOnly) {
    const first = author.reviews[0];
    const latest = author.reviews.at(-1);
    const milestones = first === latest ? [["Reviewed PR", first, 540]] :
      [["First reviewed PR to merge", first, centers[0]], ["Latest reviewed PR to merge", latest, centers[1]]];
    for (const [title, pull, x] of milestones) {
      label(title.toUpperCase(), x, detailY - 20, 26, muted, "center");
      type("#" + pull.pr, x, detailY + (tall ? 82 : 59), tall ? 100 : 80, plum, display, "center");
      const when = "Merged " + dateLabel(pull.date);
      type(when, x, detailY + (tall ? 147 : 112), tall ? 36 : 31, muted, "Georgia", "center", 432, "italic");
      description.push(title + " #" + pull.pr + " " + when);
    }
  }

  // Connect monthly values as a constellation and mark each peak with a star.
  const graph = tall ? 1370 : 1020;
  const baseline = height - (tall ? 182 : 132);
  label(reviewOnly ? "PRs BY MERGE MONTH" : "MONTHLY MERGES", left, graph, 25, muted);
  if (!reviewOnly) {
    const milestone = "First merge · " + dateLabel(pulls[0].date);
    label(milestone.toUpperCase(), right, graph, 23, muted, "right");
    description.push(milestone);
  }
  description.push(reviewOnly ? "Reviewed PRs by merge month" : "Monthly merges");
  description.push(months.map((month, i) => month + " " + author.months[i]).join(", "));
  canvas.setAttribute("aria-label", description.join(". "));
  const max = Math.max(...author.months, 1);
  const spacing = (right - left) / 11;
  const points = author.months.map((value, i) => [left + i * spacing, baseline - value / max * (tall ? 220 : 106)]);
  const path = new Path2D();
  for (const [x,y] of points) path.lineTo(x,y);
  const wash = ctx.createLinearGradient(0, graph + 40, 0, baseline);
  wash.addColorStop(0, "#f57c9266");
  wash.addColorStop(1, "#ffcf781a");
  const area = new Path2D(path);
  area.lineTo(right, baseline);
  area.lineTo(left, baseline);
  ctx.fillStyle = wash;
  ctx.fill(area);
  ctx.strokeStyle = "#ad7893";
  ctx.lineWidth = 3;
  ctx.stroke(path);
  points.forEach(([x,y], i) => {
    const value = author.months[i];
    const peak = value === max;
    point(ctx, x, y, peak ? 17 : 10, cream);
    if (peak) star(ctx, x, y, 19, red, 6);
    else point(ctx, x, y, value ? 8 : 5, value ? plum : "#ad7893");
    if (value) label(value, x, y - 23, 25, peak ? red : plum, "center");
    label(months[i], x, baseline + 43, 22, peak ? red : plum, "center");
  });
  const footer = height - (tall ? 61 : 31);
  label("electron/electron", left, footer, 23, muted);
  star(ctx, 540, footer - 8, 15, red);
  label("THROUGH " + dateLabel(snapshot.cutoff).toUpperCase(), right, footer, 22, muted, "right");
}
