// The preview and both PNG formats use the same print-resolution canvas.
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
    [stats?.given ?? 0, "reviews given"], [stats?.received ?? 0, "reviews received"],
  ];
  const metricY = horizon + (tall ? 187 : 134);
  const column = (right - left + 36) / measures.length;
  measures.forEach(([amount, name], index) => {
    const x = left - 18 + column * (index + .5);
    type(formatNumber(amount), x, metricY, tall ? 116 : 94, plum, display, "center", column - 40);
    type(name, x, metricY + (tall ? 46 : 36), tall ? 31 : 27, plum, "Arial", "center", column - 24, 700);
    if (index) star(ctx, x - column / 2, metricY - 17, 10, "#b04d64");
  });

  const detailY = reviewOnly ? (tall ? 1095 : 792) : (tall ? 1145 : 849);
  const interval = tall ? 59 : 40;
  const green = "#176551";
  const red = "#ad3156";
  const muted = "#77445b";
  if (!reviewOnly && stats) {
    const pairs = [["+" + formatNumber(stats.added), "lines added", green],
      ["−" + formatNumber(stats.deleted), "lines deleted", red]];
    pairs.forEach(([value, caption, color], i) => {
      const x = left + i * 500;
      const baseline = detailY - (tall ? 90 : 64);
      type(value, x, baseline, tall ? 91 : 70, color, display, "left", 266);
      const advance = Math.min(ctx.measureText(value).width, 266);
      type(caption, x + advance + 16, baseline - 4, tall ? 35 : 30, color, "Georgia", "left", 175, "italic");
    });
    const records = [["BIGGEST CL", stats.largest, "+"], ["BIGGEST CLEANUP", stats.cleanup, "−"]];
    records.forEach(([caption, record, sign], i) => {
      const row = detailY + i * (tall ? 151 : 107);
      label(caption, left, row, 25, muted);
      type(record ? "#" + record.pull.pr : "—", left, row + interval + 12, tall ? 69 : 54);
      if (record) type(sign + formatNumber(record.lines), 471, row + interval + 12, tall ? 55 : 46,
        i ? red : green, display, "right", 195);
    });
  } else if (reviewOnly) {
    const latest = author.reviews.at(-1);
    label("LATEST MERGE YOU REVIEWED", left, detailY, 24, muted, "left", 430);
    type("#" + latest.pr, left, detailY + interval * 2, tall ? 100 : 80);
    type(dateLabel(latest.date), left, detailY + interval * 3 + 10, 35, muted, "Georgia", "left", 430, "italic");
  }

  const teamX = 562;
  label(reviewOnly ? "AUTHORS YOU REVIEWED" : "TOP REVIEWERS", teamX, detailY, 25, muted);
  label("PRs", right, detailY, 24, muted, "right");
  if (!reviewers.length) type(reviewOnly ? "No human authors" : "No recorded reviews", teamX, detailY + interval + 7, 29, muted, "Arial");
  for (const [i, [name, total]] of reviewers.entries()) {
    const row = detailY + (i + 1) * interval + 7;
    type("@" + name, teamX, row, tall ? 37 : 31, plum, "Arial", "left", 375, 700);
    label(total, right, row, tall ? 32 : 28, plum, "right");
  }

  // Connect monthly values as a constellation and mark each peak with a star.
  const graph = tall ? 1510 : 1095;
  const baseline = height - (tall ? 182 : 132);
  label(reviewOnly ? "PRs BY MERGE MONTH" : "MONTHLY MERGES", left, graph, 25, muted);
  label(active + (active === 1 ? " ACTIVE MONTH" : " ACTIVE MONTHS"), right, graph, 23, muted, "right");
  const max = Math.max(...author.months, 1);
  const spacing = (right - left) / 11;
  const points = author.months.map((value, i) => [left + i * spacing, baseline - value / max * (tall ? 140 : 58)]);
  ctx.beginPath();
  for (const [x,y] of points) ctx.lineTo(x,y);
  ctx.strokeStyle = "#ad7893";
  ctx.lineWidth = 3;
  ctx.stroke();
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
