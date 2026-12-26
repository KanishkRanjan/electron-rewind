// Draw at export resolution so the preview and downloaded PNG share one layout.
function drawPoster(canvas, author, tall, sheet, cell) {
  const height = tall ? 1920 : 1350;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const plum = "#350d30";
  const cream = "#fff0cf";
  const gold = "#ffbf42";
  const red = "#c61e4c";
  const violet = "#bdabff";
  const display = "Barlow, Impact, sans-serif";
  const condensed = "Anton, Impact, sans-serif";
  const left = 54;
  const right = 1080 - left;
  const { stats, pulls, days } = author;
  const reviewOnly = !pulls.length;
  const handle = "@" + author.login;
  const active = author.months.filter(Boolean).length;
  const rank = reviewOnly ? author.reviewRank : author.rank;
  const population = reviewOnly ? reviewLeaders.length : authors.size;
  const rankName = reviewOnly ? "Review rank" : "Merge rank";
  const description = ["Electron Rewind 2026", handle, rankName + " #" + rank + " of " + population];

  function text(value, x, y, size, color = plum, align = "left", width = 970, face = display) {
    const weight = face === condensed ? 400 : face === display ? 800 : 700;
    ctx.font = weight + " " + size + "px " + face;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(String(value), x, y, width);
  }
  function label(value, x, y, size, color = plum, align = "left", width = 460) {
    text(value, x, y, size, color, align, width, "monospace");
  }
  // Center the whole pair so a two-digit delta and a six-digit one line up equally well.
  function pair(x, y, first, second, gap) {
    const width = ([value, size, , limit, face = display]) => {
      ctx.font = (face === display ? "800 " : "700 ") + size + "px " + face;
      return Math.min(limit, ctx.measureText(value).width);
    };
    const draw = ([value, size, color, limit, face], at) => text(value, at, y, size, color, "left", limit, face);
    const advance = width(first);
    const start = x - (advance + gap + width(second)) / 2;
    draw(first, start);
    draw(second, start + advance + gap);
  }
  function rule(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  // Leave the whole right side to the illustration. Square chapter prints
  // sit behind a curved edge, while Orbit has its own uninterrupted sky.
  const horizon = tall ? 710 : 550;
  rule(0, 0, 1080, height, plum);
  if (cell === null) {
    ctx.drawImage(sheet, 0, 0, 1080, tall ? 738 : 606);
  } else {
    const size = tall ? 638 : 580;
    const x = 1080 - size;
    const half = sheet.naturalWidth / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size * .61, horizon * .5, size * .56, 0, tau);
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + size * .61 + 9, horizon * .5, size * .56, 0, tau);
    ctx.clip();
    ctx.drawImage(sheet, (cell % 2) * half + 4, Math.floor(cell / 2) * half + 4,
      half - 8, half - 8, x, 0, size, horizon + 10);
    ctx.restore();
    star(ctx, 509, horizon * .09, 17, cream);
    star(ctx, 137, horizon * .88, 14, gold);
    star(ctx, 374, horizon * .81, 24, violet);
  }

  // Offset ink layers and a slightly sloping baseline form the cover lettering.
  ctx.save();
  ctx.translate(left, horizon * .15);
  ctx.rotate(-.055);
  ctx.transform(1, 0, -.085, 1, 0, 0);
  ctx.save();
  ctx.translate(43, tall ? 0 : -9);
  ctx.scale(.91, .91);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 43, 15, 0, 0, tau);
    ctx.lineWidth = 4;
    ctx.strokeStyle = cream;
    ctx.stroke();
    point(ctx, 43, 0, 5, gold);
    ctx.rotate(tau / 3);
  }
  point(ctx, 0, 0, 6, cream);
  ctx.restore();
  text("Electron", 96, tall ? 29 : 20, 83, cream, "left", cell === null ? 340 : 306, "Arial");
  const titleY = horizon * .33;
  const titleWidth = cell === null ? 452 : 405;
  const titleSize = tall ? 201 : 156;
  for (const [offset, color] of [[16, "#963072"], [9, "#ff4267"], [0, cream]]) {
    text("REWIND", -offset * .55, titleY + offset, titleSize, color, "left", titleWidth, condensed);
  }
  const yearY = horizon * .61;
  text("2026", 0, yearY, tall ? 174 : 132, gold, "left", 250, condensed);
  for (const [index, color] of ["#ff4867", gold].entries()) {
    const x = 269 + index * 43;
    const y = yearY - (tall ? 56 : 43);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 41, y - 35);
    ctx.lineTo(x + 41, y + 35);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();

  // A diagonal name strip carries the personal details and rank seal.
  const paperY = tall ? 938 : 704;
  rule(0, paperY - 40, 1080, height - paperY + 40, cream);
  ctx.save();
  ctx.translate(0, horizon);
  ctx.transform(1, -.035, 0, 1, 0, 0);
  rule(0, 0, 1080, paperY - horizon, gold);
  const maxSize = tall ? 112 : 92;
  ctx.font = "800 " + maxSize + "px " + display;
  const fit = Math.max(50, Math.min(maxSize, maxSize * 700 / ctx.measureText(handle).width));
  text(handle, left, (tall ? 80 : 52) + fit * .34, fit, plum, "left", 700);
  const first = reviewOnly ? "PR reviewer  /  electron/electron" : "First merge  " + dateLabel(pulls[0].date);
  const activity = active + (active === 1 ? " active month" : " active months");
  label(first.toUpperCase() + (reviewOnly ? "" : "   /   " + activity.toUpperCase()),
    left + 4, tall ? 177 : 129, tall ? 28 : 25, plum, "left", 700);
  description.push(first, activity);
  ctx.restore();

  ctx.save();
  ctx.translate(922, (horizon + paperY) / 2 - (tall ? 31 : 48));
  ctx.rotate(.1);
  const scale = tall ? 1.05 : .9;
  ctx.scale(scale, scale);
  ctx.beginPath();
  for (let i = 0; i < 72; i++) {
    const angle = i * tau / 72;
    const r = i % 2 ? 109 : 116;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.lineWidth = 5;
  ctx.strokeStyle = cream;
  ctx.stroke();
  ctx.fillStyle = red;
  ctx.fill();
  point(ctx, 0, 0, 99, cream);
  point(ctx, 0, 0, 96, red);
  label(rankName.toUpperCase(), 0, -48, 21, cream, "center", 145);
  text("#" + rank, 0, 33, 86, cream, "center", 160, condensed);
  label("OF " + population, 0, 68, 21, cream, "center");
  ctx.restore();

  const measures = reviewOnly ? [
    [stats.given, "review given", "reviews given"],
    [stats.reviewed, "PR reviewed", "PRs reviewed"],
    [active, "merge month", "merge months"],
    [stats.filed.length, "issue filed", "issues filed"],
  ] : [
    [pulls.length, "merged PR", "merged PRs"],
    [days.size, "active day", "active days"],
    [stats?.fixes.size ?? 0, "issue fixed", "issues fixed"],
    ...(stats?.given ? [[stats.given, "review given", "reviews given"]] : []),
  ];
  const metricY = paperY + (tall ? 124 : 93);
  const column = 1000 / measures.length;
  measures.forEach(([amount, singular, plural], index) => {
    const name = amount === 1 ? singular : plural;
    description.push(number.format(amount) + " " + name);
    const x = 40 + column * (index + .5);
    text(number.format(amount), x, metricY, tall ? 126 : 90,
      index ? plum : red, "center", column - 32, condensed);
    text(name, x, metricY + (tall ? 56 : 43), tall ? 37 : 31, plum, "center", column - 18, "Arial");
    if (index) rule(x - column / 2, metricY - (tall ? 88 : 65), 2, tall ? 132 : 100, "#bca38c");
  });

  const divider = tall ? 1163 : 867;
  const graph = tall ? 1454 : 1059;
  rule(left, divider, right - left, 3, plum);
  const split = reviewOnly ? author.reviews.length > 1 : stats?.largest && stats.cleanup;
  const separator = split ? graph - divider - 48 : reviewOnly ? 0 : (tall ? 85 : 53);
  rule(539, divider + 24, 2, separator, "#bca38c");
  const centers = [286, 794];
  if (reviewOnly) {
    const milestones = split ? [author.reviews[0], author.reviews.at(-1)] : [author.reviews[0]];
    for (const [i, pull] of milestones.entries()) {
      const title = split ? (i ? "Latest reviewed PR to merge" : "First reviewed PR to merge") : "Reviewed PR";
      const x = split ? centers[i] : 540;
      const when = "Merged " + dateLabel(pull.date);
      label(title.toUpperCase(), x, divider + (tall ? 66 : 43), 26, plum, "center");
      text("#" + pull.pr, x, divider + (tall ? 174 : 116), tall ? 100 : 68, red, "center", 410, condensed);
      text(when, x, graph - (tall ? 51 : 27), tall ? 38 : 30, plum, "center", 424, "Arial");
      description.push(title + " #" + pull.pr + " " + when);
    }
  } else if (stats) {
    // Each side pairs a line total with the PR that contributed most to it.
    const highlights = [
      [stats.added, "added", "#136353", "+", "Biggest PR", stats.largest],
      [stats.deleted, "deleted", red, "−", "Biggest cleanup", stats.cleanup],
    ];
    highlights.forEach(([amount, action, color, sign, title, record], i) => {
      const x = centers[i];
      const caption = (amount === 1 ? "line " : "lines ") + action;
      const value = sign + number.format(amount);
      pair(x, divider + (tall ? 95 : 67), [value, tall ? 91 : 71, color, 242],
        [caption, tall ? 35 : 30, plum, 193, "Arial"], 14);
      description.push(number.format(amount) + " " + caption);
      if (!record) return;
      const center = split ? x : 540;
      label(title.toUpperCase(), center, divider + (tall ? 163 : 113), tall ? 30 : 24, plum, "center");
      const row = graph - (tall ? 46 : 25);
      const size = tall ? 72 : 52;
      pair(center, row, ["#" + record.pull.pr, size, plum, 218],
        [sign + number.format(record.lines), size, color, 218], 20);
      description.push(title + " #" + record.pull.pr + " " + sign + number.format(record.lines));
    });
  }

  // A stereo equalizer runs across the bottom of the sleeve.
  rule(0, graph, 1080, height - graph, plum);
  const max = Math.max(...author.months, 1);
  const peaks = months.filter((_, i) => author.months[i] === max);
  const peakLabel = peaks.length > 2 ? peaks.length + " MONTHS" : peaks.join(" + ");
  const heading = reviewOnly ? "Reviewed PRs by merge month" : "Monthly merges";
  const y = graph + (tall ? 66 : 44);
  label(heading.toUpperCase(), left, y, tall ? 32 : 28, cream, "left", 550);
  label("PEAK  /  " + peakLabel + "   " + max + (max === 1 ? " PR" : " PRs"), right, y,
    tall ? 30 : 26, gold, "right", 401);
  const bottom = height - (tall ? 156 : 109);
  const spacing = (right - left) / 12;
  author.months.forEach((value, i) => {
    const x = left + (i + .5) * spacing;
    const peak = value === max;
    const bar = value ? Math.max(7, Math.round(value / max * (tall ? 175 : 96))) : 0;
    const color = peak ? gold : violet;
    if (value) {
      rule(x - 26, bottom - bar, 52, bar, color);
      for (let j = 13; j < bar - 2; j += 15) rule(x - 26, bottom - j, 52, 2, plum);
      label(value, x, bottom - bar - 10, tall ? 31 : 25, peak ? gold : cream, "center", 77);
    } else {
      rule(x - 26, bottom - 4, 52, 4, "#80526a");
    }
    label(months[i], x, bottom + (tall ? 44 : 34), tall ? 29 : 24, peak ? gold : cream, "center");
  });
  rule(left, height - (tall ? 83 : 55), right - left, 2, "#80526a");
  const footer = height - (tall ? 31 : 17);
  star(ctx, left + 16, footer - 11, 19, gold, 8);
  text("#ElectronRewind", left + 48, footer, tall ? 36 : 30, cream, "left", 480, "Arial");
  label("THROUGH " + dateLabel(snapshot.cutoff).toUpperCase(), right, footer, tall ? 26 : 23, cream, "right");
  description.push(heading, months.map((month, i) => month + " " + author.months[i]).join(", "));
  canvas.setAttribute("aria-label", description.join(". "));
}
