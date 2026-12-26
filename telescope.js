"use strict";

// A deterministic sky keeps the stars on their paths across frames and replays.
const skyStars = Array.from({ length: 210 }, (_, i) => ({
  angle: i * 2.399963,
  radius: Math.sqrt((i + 1) / 210),
  size: 1 + (i * 73 % 19) / 11,
  color: ["#fff1cf", "#ef99b3", "#cbb5ff", "#ffcb83"][i % 4],
}));

function telescopeIntro(canvas, print, progress, view) {
  const width = view?.width ?? innerWidth;
  const height = view?.height ?? innerHeight;
  const density = view?.scale ?? Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  const ctx = canvas.getContext("2d");
  const ease = x => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  const focus = ease(progress / .55);
  const reveal = ease((progress - .65) / .35);
  const target = view?.visual ?? print.getBoundingClientRect();
  const radius = Math.min(width * .36, height * .25, 218);
  const lens = radius * (.44 + .56 * focus) + reveal ** 2 * Math.hypot(width, height);
  const x = width / 2 + (target.left + target.width / 2 - width / 2) * focus;
  const y = height / 2 + (target.top + target.height / 2 - height / 2) * focus;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  if (!view) ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#1c0b22";
  ctx.beginPath();
  ctx.rect(-width, -height, width * 2, height * 2);
  ctx.arc(0, 0, lens, 0, tau);
  ctx.fill("evenodd");
  ctx.globalAlpha = 1 - reveal;
  for (const { angle, radius: r, size, color } of skyStars) {
    const distance = Math.hypot(width, height) * r * (.42 + progress * .46);
    if (distance < lens + 22) continue;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.fillRect(distance, 0, size + progress ** 3 * 92 * r, size / 1.5);
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, lens, 0, tau);
  ctx.clip();
  ctx.globalAlpha = 1 - ease((progress - .33) / .35);
  ctx.fillStyle = "#371334";
  ctx.fillRect(-lens, -lens, 2 * lens, 2 * lens);
  const drift = (1 - focus) * radius;
  for (const {angle, radius: r, size, color} of skyStars) {
    point(ctx, r * radius * Math.cos(angle) + drift, r * radius * Math.sin(angle), size / 2, color);
  }
  const moonX = drift * 1.22 - radius * .59;
  point(ctx, moonX, -radius * .23, radius * .45, gold);
  point(ctx, moonX + radius * .14, -radius * .34, radius * .42, "#371334");
  star(ctx, moonX + radius * .31, -radius * .32, radius * .14, paper);
  ctx.restore();

  for (let i = 0; i < 72; i++) {
    ctx.rotate(tau / 72);
    ctx.fillStyle = i % 6 ? "#ffc98999" : paper;
    ctx.fillRect(lens + 6, -1, i % 6 ? 4 : 12, 1.5);
  }
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, lens, 0, tau);
  ctx.stroke();
  ctx.rotate(-2.7 + focus * 4.1 + progress * 3);
  for (const [i, color] of [gold, lilac, "#ff8cab"].entries()) {
    ctx.rotate(tau / 3);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, lens + 22, -1.4, 0);
    ctx.stroke();
    star(ctx, lens + 22, 0, i ? 9 : 17, color);
  }
  ctx.restore();
}
