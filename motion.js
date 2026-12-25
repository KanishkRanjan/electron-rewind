// The four printed panels share a 627-unit coordinate system. Keep the
// original ink texture on moving parts by separating them once at load time.
function illustrationPlayer(sheet, chapters, canvas) {
  const size = 627;
  const ctx = canvas.getContext("2d");
  const panels = [];
  const limit = n => Math.max(0, Math.min(1, n));
  const ease = n => 1 - (1 - limit(n)) ** 3;

  function layer() {
    const buffer = document.createElement("canvas");
    buffer.width = buffer.height = size;
    return buffer.getContext("2d");
  }

  function cut(source, path) {
    const part = layer();
    part.clip(new Path2D(path));
    part.drawImage(source.canvas, 0, 0);
    return part.canvas;
  }

  // Fill the vacated area with adjacent printed sky, retaining its grain.
  function replaceInk(source, path, x, y, w, h) {
    source.save();
    source.clip(new Path2D(path));
    const tile = layer();
    tile.canvas.width = w;
    tile.canvas.height = h;
    tile.drawImage(source.canvas, x, y, w, h, 0, 0, w, h);
    source.fillStyle = source.createPattern(tile.canvas, "repeat");
    source.fillRect(0, 0, size, size);
    source.restore();
  }

  let ship, flag, foreground;
  function prepare() {
    if (panels.length || !sheet.naturalWidth) return;
    for (let i = 0; i < 4; i++) {
      const panel = layer();
      panel.drawImage(sheet, i % 2 * size, Math.floor(i / 2) * size, size, size, 0, 0, size, size);
      panels.push(panel);
    }
    const rocketPath = "M215 257 Q276 128 400 120 L464 69 L581 22 L539 156 L504 185 Q472 315 356 358 L354 294 L324 263 L304 249Z";
    ship = cut(panels[0], rocketPath);
    // Keep the dark portholes intact while keying the plum sky off the fins.
    const sprite = ship.getContext("2d");
    const pixels = sprite.getImageData(0, 0, size, size);
    for (let y = 0; y < 360; y++) {
      for (let x = 215; x < 581; x++) {
        if (x + y > 548 && x + y < 675 && x - y > 78) continue;
        const i = (y * size + x) * 4;
        if (pixels.data[i] < 106) pixels.data[i + 3] = 0;
      }
    }
    sprite.putImageData(pixels, 0, 0);
    replaceInk(panels[0], "M212 266L251 149L414 82L567 8L605 32L496 273L360 368L310 306L256 316Z", 333, 2, 63, 53);
    // Round off the smoke bank below the departing engine.
    for (const [x, y, r] of [[247, 355, 55], [303, 375, 52], [201, 348, 42]]) {
      const clouds = panels[0];
      clouds.save();
      clouds.beginPath();
      clouds.arc(x, y, r, 0, 2 * Math.PI);
      clouds.clip();
      clouds.drawImage(sheet, 4, 395, 125, 125, x - r, y - r, 2 * r, 2 * r);
      clouds.restore();
    }
    const flagPath = "M324 62 L453 62 L467 71 L467 138 L324 138 Z";
    flag = cut(panels[1], flagPath);
    replaceInk(panels[1], flagPath, 213, 92, 46, 34);
    foreground = cut(panels[3], "M0 627V450L165 447L196 327L224 311L269 332L298 306L337 298L358 314L410 295L423 348L402 400L415 465L627 507V627Z");
    replaceInk(panels[3], "M0 0H627V510L408 476L148 464L0 451Z", 272, 256, 35, 33);
  }

  function launch(t) {
    // Travel along the axis of the nose cone, then clear the frame.
    const lift = limit(t / 2.5);
    const offset = 170 * (1 - ease(lift)) - 395 * limit((t - 3.35) / 1.75) ** 2;
    ctx.save();
    ctx.translate(-offset, offset);
    ctx.translate(364, 229);
    ctx.rotate(Math.PI / 4);
    const length = 267 + 16 * Math.sin(t * 31) - offset * 1.36;
    for (const [width, color] of [[23, "#ff729a"], [16, "#ffda84"], [9, "#fff6cf"]]) {
      ctx.beginPath();
      ctx.moveTo(-width, -27);
      ctx.lineTo(0, length * (.8 + width / 170));
      ctx.lineTo(width, -27);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
    ctx.drawImage(ship, -offset, offset);
    for (let i = 0; i < 19; i++) {
      const age = (t * .8 + i / 19) % 1;
      ctx.fillStyle = i % 2 ? "#ffd5c9" : "#ff8dae";
      ctx.globalAlpha = .7 * (1 - age);
      ctx.beginPath();
      ctx.arc(92 + i % 5 * 36 - 100 * age, 390 + i % 4 * 43 - age * 110, 8 + 30 * age, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function wave(t) {
    for (let x = 324; x < 467; x++) {
      const u = (x - 324) / 152;
      const shift = 13 * u * Math.sin(u * 7 - t * 5);
      ctx.drawImage(flag, x, 62, 1, 76, x, Math.round(62 + shift), 1, 76);
    }
  }

  function boot(t) {
    ctx.save();
    ctx.clip(new Path2D("M236 168 Q237 145 257 147 L462 170 Q472 172 474 187 L495 387 Q495 404 475 403 L243 397 Q226 396 227 378Z"));
    const aperture = ease((t - .76) / .74);
    ctx.fillStyle = "#210f28";
    ctx.fillRect(215, 130, 300, 145 - aperture * 145);
    ctx.fillRect(215, 275 + aperture * 145, 300, 145);
    if (t > .32 && t < 1.5) {
      const width = 287 * ease((t - .32) / .48);
      ctx.fillStyle = "#fff5bf";
      ctx.globalAlpha = 1 - aperture;
      ctx.fillRect(360 - width / 2, 272, width, 6);
      ctx.fillRect(212, 138, 300, 280 * aperture);
    }
    if (t > 1.3) {
      ctx.fillStyle = "#ffde9b26";
      for (let y = 140 + t * 14 % 7; y < 405; y += 7) ctx.fillRect(210, y, 300, 1);
      ctx.fillStyle = "#fff5cb35";
      ctx.fillRect(208, 119 + ((t - 1.3) * 166) % 330, 300, 19);
    }
    ctx.restore();
  }

  function fireworks(t) {
    const bursts = [[303,109,0,135], [94,211,.41,87], [523,172,.75,102], [405,229,1.24,66], [162,74,1.62,73]];
    bursts.forEach(([x, y, delay, radius], index) => {
      const age = (t - delay) / 1.66;
      if (age < 0 || age > 1) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = ["#ffe185", "#ff9257", "#fc779b"][index % 3];
      ctx.globalAlpha = Math.min(1, 2.5 * (1 - age));
      ctx.lineCap = "round";
      for (let i = 0; i < 30; i++) {
        ctx.rotate(Math.PI / 15);
        const outer = radius * ease(age * 1.25) * (i % 2 ? .66 : 1);
        ctx.lineWidth = Math.max(1, 8 * (1 - age));
        ctx.beginPath();
        ctx.moveTo(outer * age, 0);
        ctx.lineTo(outer, 0);
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.drawImage(foreground, 0, 0);
    // Let the final bursts settle into the original full-bleed print.
    ctx.globalAlpha = ease((t - 1.78) / 1.35);
    ctx.drawImage(sheet, size, size, size, size, 0, 0, size, size);
    ctx.globalAlpha = 1;
  }

  // The second set uses independent pieces of the same printed artwork.
  const modules = [];
  const debris = [];
  let mechanism, planet;
  function prepareChapters() {
    if (panels[4]) return;
    for (let i = 0; i < 4; i++) {
      const panel = layer();
      const half = chapters.naturalWidth / 2;
      panel.drawImage(chapters, i % 2 * half, Math.floor(i / 2) * half, half, half, 0, 0, size, size);
      panels.push(panel);
    }
    const station = panels[4];
    const parts = [
      "M0 145H143L115 242H129V271H112L92 360H0Z",
      "M506 145H627V360H460L485 271H469V244H484Z",
      "M129 183H252V63H378V180H469V336H378V419H252V336H129Z",
    ];
    for (const shape of parts) {
      modules.push(cut(station, shape));
      replaceInk(station, shape, 159, 82, 62, 48);
    }

    replaceInk(station, "M121 214H144V300H121Z M455 205H484V304H455Z", 163, 82, 62, 48);
    const vacuum = panels[5];
    for (const [x, y, radius] of [[38,344,33], [58,414,47], [108,478,32], [48,525,36]]) {
      const sprite = layer();
      sprite.beginPath();
      sprite.arc(x, y, radius, 0, tau);
      sprite.clip();
      sprite.drawImage(vacuum.canvas, 0, 0);
      debris.push({x, y, sprite: sprite.canvas});
    }
    replaceInk(vacuum, "M0 293H110L124 397L156 538L122 589H0Z", 25, 189, 77, 64);

    // The drive gear and wrench turn together, leaving the corner gears fixed.
    const machine = panels[6];
    const gear = "M294 53H362L367 96L398 108L428 75L497 117L500 139L480 157L497 187L540 166L576 232L540 260L547 298L593 307L585 385L538 391L522 435L555 470L509 521L470 508L432 538L438 576L368 590L349 554H295L272 591L196 565L209 525L174 504L137 552Q101 580 66 548Q31 494 68 459L107 430L80 395L97 377L52 370V294L97 284L109 251L74 224L115 151L151 170L177 144L165 105L233 70L258 108L284 98Z";
    mechanism = cut(machine, gear);
    replaceInk(machine, gear, 260, 6, 59, 39);
    replaceInk(machine, "M49 420H139V470H49Z M169 528H242V571H169Z M507 303H598V388H507Z", 260, 6, 59, 39);

    const crew = panels[7];
    const ring = "M453 0H627V103H453Z";
    planet = cut(crew, ring);
    replaceInk(crew, ring, 33, 83, 52, 39);
  }

  function dock(t) {
    const drift = Math.sin(t * 2) * 6;
    const gap = 155 * (1 - ease((t - .25) / 1.35));
    ctx.drawImage(modules[0], -gap, drift);
    ctx.drawImage(modules[1], gap, drift);
    ctx.drawImage(modules[2], 0, drift - 203 * (1 - ease(t / .85)));
    if (t < 1.25) return;
    for (let i = 0; i < 3; i++) {
      const pulse = (t - 1.25 + i * .45) % 1.35;
      ctx.globalAlpha = 1 - pulse / 1.35;
      ctx.strokeStyle = "#ffe6a0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(315, 77 + drift, 12 + pulse * 58, -2.42, -.72);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    point(ctx, 282 + Math.floor(t * 3) % 3 * 26, 257 + drift, 7, "#fff5ad");
  }

  function sweep(t) {
    for (const [i, piece] of debris.entries()) {
      const phase = (t / 2.35 + i / 4) % 1;
      const intake = phase ** 2;
      const scale = Math.min(1, phase * 7) * (1 - intake);
      ctx.save();
      ctx.translate(piece.x + (150 - piece.x) * intake,
        piece.y + (410 - piece.y) * intake - Math.sin(phase * Math.PI) * 39);
      ctx.rotate(phase * tau * (i % 2 ? 1 : -1));
      ctx.scale(scale, scale);
      ctx.drawImage(piece.sprite, -piece.x, -piece.y);
      ctx.restore();
    }
    for (let i = 0; i < 9; i++) {
      const phase = (i / 9 + t * .86) % 1;
      point(ctx, 12 + 134 * phase, 413 + Math.sin(i * 8) * 96 * (1 - phase), 4 * (1 - phase), "#451337");
    }
    point(ctx, 432 + Math.floor(t * 4) % 3 * 65, 387, 14, "#fff19b");
  }

  function repair(t) {
    const ratchet = t * 1.18;
    const step = Math.floor(ratchet);
    const turn = (step % 2 ? 1 : -1) * (ease((ratchet - step) * 1.85) - .5);
    ctx.save();
    ctx.translate(314, 327);
    ctx.rotate(turn * .49);
    ctx.drawImage(mechanism, -314, -327);
    ctx.restore();
    const flash = Math.max(0, 1 - Math.abs(ratchet - step - .48) * 5);
    star(ctx, 474, 132, flash * 47, "#fffbc0");
    star(ctx, 111, 453, flash * 26, "#fffbc0");
  }

  function lineOfLight(x, y) {
    ctx.fillStyle = "#fffbe356";
    ctx.translate(x, y);
    ctx.rotate(.44);
    ctx.fillRect(-5, -128, 16, 256);
    ctx.fillRect(17, -128, 5, 256);
  }

  function signal(t) {
    ctx.drawImage(planet, -8 + 7 * Math.cos(t), 3 + 4 * Math.sin(t * 1.7));
    const helmets = [[225,136], [416,183], [165,386], [431,411]];
    helmets.forEach(([x, y], i) => {
      const phase = (t * .48 + 1 - i / 4) % 1;
      if (phase > .46) return;
      const intensity = Math.sin(phase / .46 * Math.PI);
      ctx.globalAlpha = intensity;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 90, 0, tau);
      ctx.clip();
      const reflection = x - 120 + phase * 530;
      lineOfLight(reflection, y);
      ctx.restore();
      ctx.strokeStyle = "#fff3ac";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 100 + 26 * phase, -2.74, -.81);
      ctx.stroke();
      star(ctx, x + 69, y - 79, 23 * intensity, "#fffac7");
    });
    ctx.globalAlpha = 1;
  }

  const render = [launch, wave, boot, fireworks, dock, sweep, repair, signal];
  return (index, milliseconds, still) => {
    const source = index < 4 ? sheet : chapters;
    if (!sheet.naturalWidth || !source.naturalWidth) return;
    prepare();
    if (index >= 4) prepareChapters();
    ctx.save();
    ctx.translate(-3, -3);
    ctx.scale(633 / 627, 633 / 627);
    if (still) {
      const half = source.naturalWidth / 2;
      ctx.drawImage(source, index % 2 * half, Math.floor(index % 4 / 2) * half, half, half, 0, 0, size, size);
    } else {
      ctx.drawImage(panels[index].canvas, 0, 0);
      render[index](milliseconds / 1000);
    }
    ctx.restore();
  };
}
