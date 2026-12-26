"use strict";

const firstBurst = .9;
const burstInterval = .88;
const palettes = [
  ["#310724", "#ffbe47", "#b93472", "#f95788", "#ffb4b0"],
  ["#100525", "#ffc751", "#995086", "#e06155", "#ffda91"],
  ["#280927", "#98f5ba", "#704789", "#ec84a7", "#ffcb88"],
  ["#220620", "#ffcd5d", "#8f3c70", "#ffa174", "#ffdb94"],
  ["#0f0920", "#ffdb86", "#4378bb", "#74c3cb", "#ffdfa0"],
  ["#021f22", "#a9f2c7", "#468589", "#80c1bb", "#ffe29e"],
  ["#2e0922", "#ffbe66", "#b53657", "#ff816b", "#ffcb79"],
  ["#320528", "#ffba61", "#71478c", "#ff8aa6", "#ffda9a"],
  ["#290824", "#ffd28d", "#815190", "#ef8e99", "#ffd089"],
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


// Animated subjects have clean background plates. The remaining chapters
// share unmodified ink with the card editor. No frame moves a bitmap.
const framing = {4:1.7, 5:1.64, 6:1.64, 7:1.48};
const sceneNames = ["Launch","Summit","Desktop","Fireworks","Station","Cleanup","Repairs","Crew","Observatory"];
const backdrops = new Map();
for (const [name, src] of Object.entries(window.rewindBackdrops)) {
  const image = new Image();
  image.src = src;
  backdrops.set(name, image);
}

function sceneArt(index) {
  const name = sceneNames[index];
  return backdrops.get(name) ?? illustrations[motifs.indexOf(name)];
}

function storyStage(canvas, visual, view) {
  const subjects = animatePrint();
  return (index, milliseconds, still) => {
    const ctx = sizeCanvas(canvas, view);
    const w = view?.width ?? canvas.clientWidth;
    const h = view?.height ?? canvas.clientHeight;
    const portrait = !!view || matchMedia("(max-aspect-ratio: 9/10), (max-width:700px) and (orientation:portrait)").matches;
    const bounds = view?.visual ?? visual.getBoundingClientRect();
    const clock = still ? (index === 3 ? 3.08 : 2.35) : milliseconds / 1000;
    const [sky, accent] = palettes[index];
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,w,h);

    // In portrait, frame the subject above the statistic. In landscape
    // extend the printed horizon behind the text all the way to the rail.
    const base = portrait ? bounds.top + bounds.height : h;
    const maxHeight = portrait ? bounds.height : h - Math.min(86,h * .105);
    const height = Math.min(maxHeight, w * (portrait ? 1.12 : .73));
    const width = portrait ? Math.max(w, Math.min(height * 1.78, w * (framing[index] ?? 1.8)))
      : Math.min(w, height * 2.18);
    const left = w - width;
    const top = base - height;
    const image = sceneArt(index);
    if (image?.naturalWidth && height > 0) {
      ctx.save();
      ctx.translate(left, top);
      ctx.scale(width / 768, height / 432);
      ctx.drawImage(image, 0, 0, 768, 432);
      subjects(ctx, index, clock);
      ctx.restore();
    }

    function shade(x,y,dx,dy,stops) {
      const gradient = ctx.createLinearGradient(x,y,x+dx,y+dy);
      for (const [stop,color] of stops) gradient.addColorStop(stop,color);
      ctx.fillStyle = gradient;
      ctx.fillRect(0,0,w,h);
    }
    shade(0,top,0,height*.10,[[0,sky],[1,sky+"00"]]);
    if (left > 0) shade(left,0,width*.23,0,[[0,sky],[1,sky+"00"]]);
    if (portrait) {
      // A three-color print edge connects art and copy without a box.
      for (const [i,color] of ["#fa456c",accent,sky].entries()) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, base-5+i*3);
        ctx.lineTo(w, base-16+i*3);
        ctx.lineTo(w,h);
        ctx.lineTo(0,h);
        ctx.fill();
      }
    } else {
      shade(0,0,w*.53,0,[[0,sky+"b0"],[.62,index === 7 ? sky+"da" : sky+"68"],[1,sky+"00"]]);
      shade(0,h*.75,0,h*.25,[[0,"#16051c00"],[1,"#16051cf0"]]);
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
