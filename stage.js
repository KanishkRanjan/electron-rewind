"use strict";

const firstBurst = .9;
const burstInterval = .88;

// Each palette runs from the sky through the three moving bands at the horizon.
const palettes = [
  ["#390d32", "#ffb1c4", "#b93472", "#f95788", "#ffb4b0"],
  ["#ff9d70", "#581440", "#995086", "#d98a96", "#ffda91"],
  ["#c6adef", "#531841", "#704789", "#ec84a7", "#ffcb88"],
  ["#270e2c", "#ffe19d", "#8f3c70", "#ffa174", "#ffdb94"],
  ["#361234", "#ffdb86", "#457c81", "#74c3a9", "#ffdfa0"],
  ["#a4e1c8", "#5c174a", "#468589", "#80c1bb", "#ffe29e"],
  ["#470f32", "#ffbe86", "#b53657", "#ff816b", "#ffcb79"],
  ["#c2b9fb", "#46174a", "#71478c", "#ff8aa6", "#ffda9a"],
  ["#45204e", "#ffd28d", "#815190", "#ef8e99", "#ffd089"],
];

// An export supplies a fixed logical viewport, independent of the browser window.
function sizeCanvas(canvas, view) {
  const scale = view?.scale ?? Math.min(devicePixelRatio, 1.6);
  const width = view?.width ?? canvas.clientWidth;
  const height = view?.height ?? canvas.clientHeight;
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return ctx;
}

function storyStage(canvas, visual, copy, view) {
  const artboard = document.createElement("canvas");
  artboard.width = artboard.height = 627;
  const print = illustrationPlayer(art, chapterArt, artboard);
  const grain = document.createElement("canvas");
  grain.width = grain.height = 170;
  const texture = grain.getContext("2d");
  const dust = texture.createImageData(170, 170);
  for (let i = 0; i < dust.data.length; i += 4) {
    const shade = Math.random() > .5 ? 255 : 0;
    dust.data[i] = dust.data[i + 1] = dust.data[i + 2] = shade;
    dust.data[i + 3] = Math.random() * 19;
  }
  texture.putImageData(dust, 0, 0);
  const texturePattern = view && canvas.getContext("2d").createPattern(grain, "repeat");
  if (!view) canvas.parentElement.style.setProperty("--grain", "url(" + grain.toDataURL() + ")");
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => clamp(value) ** 2 * (3 - 2 * clamp(value));
  let ctx, w, h, cx, cy, size, time, palette, portrait;

  function stars(index) {
    const light = [1,2,5,7].includes(index);
    for (const [i, dot] of skyStars.entries()) {
      const x = (w * (i * .618034 % 1) + time * (2 + i % 4)) % w;
      const y = h * (i * .28476 % 1);
      const dim = portrait ? y > h * .48 : x < w * .49;
      ctx.globalAlpha = (dim ? .18 : .56) * (.72 + .28 * Math.sin(time * 2 + i));
      const color = light ? "#7e3058" : dot.color;
      if (i % 13 === 1 && !dim) star(ctx, x, y, 4 + 3 * Math.sin(i + time * 2), color);
      else point(ctx, x, y, dot.size * .64, color);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      if (index === 3 && i === 1) continue;
      const phase = (time * .24 + i * .34 + .06) % 1;
      const x = w * (i * .31 + .05 + phase * .24);
      const y = h * (.32 + .19 * (i % 2) - phase * .28);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-.48);
      ctx.globalAlpha = Math.sin(phase * Math.PI) ** 2 * (i === 0 && !portrait ? .48 : 1);
      const length = Math.min(w * .18, 220);
      const tail = ctx.createLinearGradient(-length, 0, 0, 0);
      tail.addColorStop(0, palette[1] + "00");
      tail.addColorStop(1, palette[1]);
      ctx.fillStyle = tail;
      ctx.fillRect(-length, -1, length, 2);
      star(ctx, 0, 0, 12 + i * 3, palette[1]);
      ctx.restore();
    }
  }

  function waves(index) {
    // Keep the navigation on the light foreground band at every phase.
    const footer = Math.max(h <= 550 ? 53 : 64, h * .118);
    // Allow extra lines in a PR caption without sending the waves over the text.
    const clearance = Math.max(0, h - footer - (view?.copyBottom ?? copy.getBoundingClientRect().bottom) + h * .015);
    const rise = x => portrait ? 0 : smooth((x / w - .43) * 6);
    const depth = Math.min(h * (portrait ? .032 : .076), 115);
    if (index === 0) {
      // Two banks of rolling smoke, tallest directly under the engine.
      for (let layer = 0; layer < 2; layer++) {
        const step = Math.max(1, Math.min(w / 10, h * .115));
        ctx.fillStyle = layer ? "#e84480" : "#ac2a62";
        ctx.beginPath();
        for (let i = -1; i * step < w + step; i++) {
          const x = step * (i + .45 * layer + .09 * Math.sin(time + i));
          const plume = portrait ? 0 : Math.exp(-(((x / w - .61) * 6) ** 2));
          const r = step * (.85 + .17 * Math.sin(i * 8 + layer + time) + .4 * plume);
          const height = depth * (1.25 + 1.4 * plume - layer * .45) + r * .62;
          const y = h - footer + r - Math.min(height, clearance + rise(x - r) * height);
          ctx.moveTo(x + r,y);
          ctx.arc(x,y,r,0,tau);
        }
        ctx.fill();
      }
    }
    for (let i = 0; i < 3; i++) {
      const phase = time * (.68 + i * .13) + index + i * .8;
      ctx.beginPath();
      for (let x = 0; x <= w + 8; x += 8) {
        const u = x / w;
        const swell = .47 + .32 * Math.sin(u * 6 + phase) + .18 * Math.cos(u * 10 - phase);
        const height = Math.min(depth * (portrait ? 1 : .48 + .52 * smooth((u - .22) * 2)),
          clearance / 2.7 + rise(x) * depth);
        const y = h - footer - height * ((2 - i) * .75 + swell * (1.2 - i * .38));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w,h);
      ctx.lineTo(0,h);
      ctx.fillStyle = palette[i+2];
      ctx.fill();
    }
  }

  function orbit(image, index) {
    const r = size * .491;
    ctx.save();
    ctx.translate(cx, cy + Math.sin(time * 1.58) * r * .022);
    ctx.rotate(-.4 + .11 * Math.sin(time * .7 + index));
    for (const [i, scale] of (portrait ? [1.4, 1.49] : [1.28, 1.35]).entries()) {
      const phase = time * (.6 + i * .14) + i * Math.PI + index;
      const rx = r * scale;
      const ry = r * (.56 + i * .19);
      ctx.globalAlpha = .55;
      ctx.strokeStyle = palette[1];
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, tau);
      ctx.stroke();
      ctx.globalAlpha = 1;
      star(ctx, rx * Math.cos(phase), ry * Math.sin(phase), r * .068, palette[1]);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(cx, cy + Math.sin(time * 1.58) * r * .022);
    ctx.beginPath();
    ctx.arc(0,0,r,0,tau);
    ctx.strokeStyle = palette[1];
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.clip();
    ctx.drawImage(image, -r, -r, 2*r, 2*r);
    ctx.restore();
  }

  function launch(ship) {
    // Position the rocket in viewport coordinates so it can fly beyond the illustration.
    const flight = .29 * (1 - smooth(time / 2.45)) - 1.32 * clamp((time - 3.05) / 2.4) ** 2;
    const x = cx + size * (.12 - flight);
    const y = cy + size * (flight - .09);
    const scale = size / 535;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    const trail = (portrait ? size * .53 : h - cy + size * .2) * 1.45 - flight * size * 1.41;
    for (const [i, color] of ["#ed407c", "#ffa4ad", "#ffe6ac"].entries()) {
      const width = (99 - 34 * i) * scale;
      const length = trail * (1 - i * .12);
      const glow = ctx.createLinearGradient(0, 0, 0, length);
      glow.addColorStop(0,color);
      glow.addColorStop(.53,color);
      glow.addColorStop(1,color + "00");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(-16 * scale, -32 * scale);
      for (const sign of [-1,1]) {
        for (let step = 0; step <= 48; step++) {
          const u = sign < 0 ? step / 48 : 1 - step / 48;
          const flutter = 1 + .12 * Math.sin(17 * u - time * 8 + i);
          ctx.lineTo(sign * (scale * (18 - 5 * i) + width * u * flutter), length * u);
        }
      }
      ctx.lineTo(16 * scale, -32 * scale);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale, scale);
    ctx.drawImage(ship, -379,-219);
    ctx.restore();
  }

  function moon(figure) {
    const radius = Math.max(w * 1.17, h * .86);
    const surface = h - Math.max(70, h * .158);
    ctx.save();
    ctx.translate(w / 2, surface);
    ctx.beginPath();
    ctx.arc(0, radius, radius, 0, tau);
    ctx.fillStyle = "#ffdb98";
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = "#a25065";
    for (let i = 0; i < 33; i++) {
      const x = ((i * .618 % 1) - .5) * w;
      const y = (i * .28317 % 1) * h * .14 + .025 * h;
      if (Math.abs(x) > .32 * w) continue;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + i % 6 * 3, 1 + i % 5, -.08, 0, tau);
      ctx.fill();
    }
    ctx.restore();
    if (!figure) return;
    const scale = Math.min(h * .245, w * .53) / 236;
    ctx.save();
    ctx.translate(w / 2, surface + 28 * scale);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#350f30";
    ctx.beginPath();
    ctx.ellipse(-12,0,93,8,-.045,0,tau);
    ctx.fill();
    ctx.drawImage(figure, -298,-535);
    ctx.restore();
  }

  function celebration() {
    const colors = ["#ffd582", "#ff82ae", "#d3adff", "#ff9f73"];
    for (let i = 0; i < 8; i++) {
      const ageSeconds = time + 1.45 - firstBurst - i * burstInterval;
      if (ageSeconds < 0) continue;
      const phase = ageSeconds % 8;
      const side = i % 2 ? 1 : -1;
      const targetX = w * (.5 + side * (.35 + .055 * Math.sin(i * 5)));
      const targetY = h * (portrait ? .54 + .04 * Math.cos(i) : .37 + .12 * Math.cos(i * 3));
      const color = colors[i % colors.length];
      ctx.strokeStyle = color;
      ctx.lineCap = "round";
      if (phase < 1.45) {
        const arc = t => [targetX - side * w * .17 * (1 - t) ** 2, targetY + (h - targetY) * (1 - t) ** 1.65];
        for (let k = 0; k < 22; k++) {
          const u = (phase - k * .023) / 1.45;
          if (u <= 0) break;
          ctx.globalAlpha = (1 - k / 22) * clamp((1.45 - phase) * 4);
          ctx.lineWidth = 3 - k * .1;
          ctx.beginPath();
          ctx.moveTo(...arc(u));
          ctx.lineTo(...arc(Math.max(0,u - .018)));
          ctx.stroke();
        }
        star(ctx, ...arc(phase / 1.45), 10, color);
      } else if (phase < 4.8) {
        const age = (phase - 1.45) / 3.35;
        const radius = Math.min(w * .185, h * .26) * (.84 + .18 * Math.cos(i));
        for (let j = 0; j < 40; j++) {
          const angle = tau * j / 40 + i;
          const speed = radius * (.64 + .36 * Math.cos(j * 7) ** 2);
          const arc = t => {
            const reach = speed * (1 - (1 - t) ** 3);
            return [targetX + reach * Math.cos(angle), targetY + reach * Math.sin(angle) + radius * t * t];
          };
          ctx.globalAlpha = smooth(age * 6) * (1 - smooth((age - .35) * 1.55));
          ctx.lineWidth = (j % 2 ? 1.5 : 3) * (1 - age) + .3;
          ctx.beginPath();
          for (let k = 0; k <= 8; k++) ctx.lineTo(...arc(age * (.54 + .46 * k / 8)));
          ctx.stroke();
          if (j % 4 === 0) star(ctx, ...arc(age), 3 + 3 * Math.sin(j + time * 5), paper);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  return (index, milliseconds, still) => {
    ctx = sizeCanvas(canvas, view);
    w = view?.width ?? canvas.clientWidth;
    h = view?.height ?? canvas.clientHeight;
    portrait = view ? true : matchMedia("(max-aspect-ratio: 9/10), (max-width:700px) and (orientation:portrait)").matches;
    const bounds = view?.visual ?? visual.getBoundingClientRect();
    cx = bounds.left + bounds.width / 2;
    cy = bounds.top + bounds.height / 2;
    size = bounds.width;
    time = still ? (index === 3 ? 3.5 : 2.65) : milliseconds / 1000;
    palette = palettes[index];
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, w, h);
    stars(index);
    const image = index === 8 ? artboard : print(index, milliseconds, still);
    if (index === 8) drawObservatory(artboard, time);
    if (index === 3) {
      celebration();
      moon(image);
    } else {
      if (image && index === 0) launch(image);
      waves(index);
      if (image && index !== 0) orbit(image, index);
    }
    if (texturePattern) {
      ctx.save();
      ctx.resetTransform();
      ctx.fillStyle = texturePattern;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  };
}

// Sweep the old scene away in layers. Only change the text once it is fully covered.
function drawTide(canvas, palette, progress, backwards, view) {
  const ctx = sizeCanvas(canvas, view);
  const w = view?.width ?? canvas.clientWidth;
  const h = view?.height ?? canvas.clientHeight;
  if (!view) ctx.clearRect(0,0,w,h);
  ctx.save();
  if (backwards) {
    ctx.translate(w,h);
    ctx.rotate(Math.PI);
  }
  for (let i = 0; i < 3; i++) {
    const edge = h * (1.2 - 3.08 * progress + i * .11);
    const swell = x => .13 * h * Math.sin(x / w * 5.3 - progress * 4 + i * .42);
    ctx.beginPath();
    for (let x = 0; x < w + 10; x += 9) ctx.lineTo(x, edge + swell(x));
    for (let x = w + 9; x >= -9; x -= 9) ctx.lineTo(x, edge + h * 1.48 + swell(x));
    ctx.fillStyle = palette[2+i];
    ctx.fill();
  }
  ctx.restore();
}
