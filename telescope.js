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

let skyTexture;
function drawObservatory(canvas, seconds) {
  const ctx = canvas.getContext("2d");
  const plum = "#301333";
  const pink = "#ff8c9f";
  const ivory = "#ffefc7";
  const honey = "#ffbc66";
  function paint(path, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }
  ctx.fillStyle = "#45204e";
  ctx.fillRect(0, 0, 627, 627);
  for (const {angle, radius, size, color} of skyStars) {
    point(ctx, 313 + 441 * radius * Math.cos(angle), 313 + 441 * radius * Math.sin(angle), size, color);
  }
  for (const [x,y] of [[96,125],[524,232],[259,53],[172,236],[564,76]]) {
    star(ctx, x, y, 16 + Math.sin(seconds * 3 + x) * 6, ivory);
  }
  // Ringed planet, with the far half of the ring behind the globe.
  ctx.save();
  ctx.translate(451 + 16 * Math.cos(seconds), 107 + 9 * Math.sin(seconds));
  ctx.rotate(-.31);
  ctx.strokeStyle = ivory;
  ctx.lineWidth = 13;
  function ring(angle) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 116, 25, 0, angle, angle + Math.PI);
    ctx.stroke();
  }
  ring(Math.PI);
  point(ctx, 0, 0, 72, pink);
  paint("M-72 0 A72 72 0 0 1 72 0Z", honey);
  paint("M-63 -35 Q0 -15 63 -35 Q51 -55 39 -61 Q0 -46 -39 -61Z", "#ffda89");
  ring(0);
  ctx.restore();

  paint("M0 383 L89 305 196 419 274 387 386 428 564 274 627 348V627H0Z", "#ba8ad4");
  paint("M0 451L89 305 50 398 120 354 253 490 564 274 498 394 582 333 627 398V627H0Z", "#825090");
  paint("M0 437Q160 552 365 470T627 421V627H0Z", "#e57991");
  paint("M0 571 Q223 449 627 550V627H0Z", plum);
  paint("M0 570Q185 462 493 526Q195 504 0 591Z", pink);
  // Legs pivot at the same brass joint as the optical tube.
  paint("M242 373L279 373 167 571 144 571Z M246 375H270L275 586H253Z M257 371H285L409 566H382Z", honey);
  paint("M255 373L277 373 167 571H157Z M265 373H280L409 566H397Z", pink);
  ctx.save();
  ctx.translate(263, 383);
  ctx.scale(.92, .92);
  ctx.rotate(-.62 + .09 * Math.sin(seconds * 1.6) + .38 * Math.exp(-seconds * 2.7));
  ctx.fillStyle = plum;
  ctx.fillRect(-191,-57,374,65);
  ctx.fillStyle = honey;
  ctx.fillRect(-193,-49,91,35);
  ctx.fillRect(-206,-61,24,60);
  paint("M-133 -77 L175 -100 V36 L-133 10Z", ivory);
  paint("M-133 -25L175 -17V36L-133 10Z", "#ef9486");
  for (const x of [-120, 32, 129]) {
    ctx.fillStyle = plum;
    ctx.fillRect(x, -79 - (x + 120) * .075, 19, 92 + (x + 120) * .16);
  }
  ctx.fillStyle = honey;
  ctx.fillRect(162,-111,36,155);
  ctx.fillStyle = plum;
  ctx.fillRect(198,-104,13,141);
  point(ctx,0,0,39,plum);
  point(ctx,0,0,27,honey);
  point(ctx,0,0,10,plum);
  star(ctx,208,-99,17 + 14 * Math.cos(seconds * 5),ivory);
  ctx.restore();
  if (!skyTexture) {
    skyTexture = document.createElement("canvas");
    skyTexture.width = skyTexture.height = 627;
    const grain = skyTexture.getContext("2d");
    const pixels = grain.createImageData(627,627);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const gray = Math.random() > .5 ? 255 : 0;
      pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = gray;
      pixels.data[i+3] = Math.random() * 42;
    }
    grain.putImageData(pixels,0,0);
  }
  ctx.drawImage(skyTexture,0,0);
}
