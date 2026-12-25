"use strict";

(() => {
  const dialog = $("movie");
  const canvas = $("film");
  const player = $("screening");
  const status = $("movie-status");
  const button = $("render");
  const save = $("save-movie");
  const share = $("send-movie");
  const meter = $("movie-progress");
  const formats = $("movie-format");
  const fps = 30;
  const bitrate = 6_000_000;
  const audioOption = $("movie-audio");
  let library, job, film, file, resume;

  // Use the same illustrated stage at a fixed size. Controls and browser UI never
  // enter the frame. Leave space at both ends for story viewers' overlays.
  const view = { width:432, height:768, scale:2.5 };
  const ctx = canvas.getContext("2d", {alpha:false});
  let draw;
  function layout(chapter) {
    const tall = view.height === 768;
    const final = chapter.artIndex === 3;
    const crew = chapter.reviewers ?? [];
    const size = final ? 0 : crew.length ? (tall ? 234 : 153) : tall ? 300 : 210;
    const top = tall ? 159 : 75;
    const visual = {left:(view.width - size) / 2, top, width:size, height:size};
    const lines = [];
    const ink = [1,2,5,7].includes(chapter.artIndex) ? "#32112e" : paper;
    const accent = palettes[chapter.artIndex][1];
    let y = final ? (tall ? 185 : 98) : top + size + (tall ? 30 : 18);
    function line(text, font, color, height, delay, x = 216, align = "center", width = 370) {
      lines.push({text, font, color, y:y + height / 2, delay, x, align, width});
      y += height;
    }
    line(chapter.label, "italic bold " + (tall ? 23 : 20) + "px Georgia,serif", accent, tall ? 30 : 25, 100);
    ctx.font = "800 100px Barlow";
    const titleSize = Math.min(tall ? 80 : 62, 36600 / ctx.measureText(chapter.title).width);
    y += 5;
    line(chapter.title, "800 " + titleSize + "px Barlow", ink, titleSize * 1.1, 200);
    y += 8;
    if (chapter.description) {
      const textSize = chapter.description.length > 96 ? 16 : tall ? 19 : 17;
      ctx.font = "500 " + textSize + "px system-ui,sans-serif";
      let row = "";
      for (const word of chapter.description.split(" ")) {
        const next = row ? row + " " + word : word;
        if (row && ctx.measureText(next).width > 352) {
          line(row, ctx.font, ink, textSize * 1.36, 300);
          row = word;
        } else row = next;
      }
      line(row, ctx.font, ink, textSize * 1.36, 300);
    }
    for (const [i,[name, count]] of crew.entries()) {
      const height = tall ? 34 : 29;
      const delay = 300 + i * 230;
      line("@" + name, "bold 17px system-ui", ink, height, delay, 49, "left", 245);
      y -= height;
      line(count + (count === 1 ? " PR" : " PRs"), "bold 15px monospace", ink, height, delay, 383, "right", 74);
    }
    // Fit long PR titles and four-person crews above the waves without cropping text.
    if (!final) {
      const trim = Math.max(0, y - (tall ? 617 : 448));
      visual.height = visual.width = Math.max(90, size - trim);
      visual.left = (view.width - visual.width) / 2;
      for (const line of lines) line.y -= size - visual.height;
      y -= size - visual.height;
    }
    return {visual, copyBottom:y + 19, lines, ink, accent};
  }

  function makeFilm(author, ratio) {
    view.height = ratio === "story" ? 768 : 540;
    sizeCanvas(canvas, view);
    draw ??= storyStage(canvas, null, null, view);
    const chapters = makeScenes(author);
    const layouts = chapters.map(layout);
    const last = chapters.length - 1;
    const frames = Math.ceil((introDuration + last * chapterTime + finaleTime) * fps / 1000);
    function paint(ms) {
      const intro = ms < introDuration;
      const time = Math.max(0, ms - introDuration);
      const index = Math.min(last, Math.floor(time / chapterTime));
      const t = time - index * chapterTime;
      const chapter = chapters[index];
      const {visual, copyBottom, lines, ink, accent} = layouts[index];
      Object.assign(view, {visual, copyBottom});
      draw(chapter.artIndex, index === last ? t : Math.min(t, duration), false);
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      const mast = ratio === "story" ? 106 : 31;
      ctx.font = "italic bold 21px Georgia,serif";
      ctx.fillStyle = ink;
      ctx.fillText("Electron Rewind ’26", 216, mast);
      const offset = ctx.measureText("Electron Rewind ’26").width / 2 + 16;
      star(ctx, 216 - offset, mast, 8, accent);
      star(ctx, 216 + offset, mast, 8, accent);
      ctx.fillStyle = accent;
      ctx.font = "bold 14px monospace";
      ctx.fillText("@" + author.login, 216, mast + 24, 350);
      for (const line of lines) {
        const entry = index ? Math.min(1, Math.max(0, (t - line.delay) / 620)) : 1;
        ctx.globalAlpha = 1 - (1 - entry) ** 3;
        ctx.textAlign = line.align;
        ctx.font = line.font;
        ctx.fillStyle = line.color;
        ctx.fillText(line.text, line.x, line.y + 22 * (1 - ctx.globalAlpha), line.width);
      }
      ctx.restore();
      if (intro) telescopeIntro(canvas, null, ms / introDuration, view);
      const destination = t >= duration ? index + 1 : index;
      const progress = .5 + (time - destination * chapterTime) / waveDuration;
      if (destination > 0 && destination <= last && progress >= 0 && progress < 1) {
        drawTide(canvas, palettes[chapters[destination].artIndex], progress, false, view);
      }
    }
    return {paint, frames, count:chapters.length, login:author.login, ratio};
  }

  function loadLibrary() {
    if (!library) library = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "mediabunny-1.66.8.min.js";
      script.onload = () => resolve(window.Mediabunny);
      script.onerror = () => {
        library = null;
        reject(new Error("Could not load the video encoder."));
      };
      document.head.append(script);
    });
    return library;
  }

  async function encode(movie, signal, withAudio) {
    const {Output, BufferTarget, CanvasSource, Mp4OutputFormat, WebMOutputFormat, canEncodeVideo} = movie.lib;
    const options = {width:canvas.width, height:canvas.height, bitrate, frameRate:fps};
    const audioOptions = {numberOfChannels:2, sampleRate:48000, bitrate:160000};
    const supportsAudio = codec => !withAudio || movie.lib.canEncodeAudio(codec, audioOptions);
    const mp4 = await canEncodeVideo("avc", options) && await supportsAudio("aac");
    const codec = mp4 ? "avc" : "vp9";
    if (!mp4 && !(await canEncodeVideo(codec, options) && await supportsAudio("opus"))) {
      throw new DOMException("No compatible video encoder", "NotSupportedError");
    }
    signal.throwIfAborted();
    let mix, audio;
    if (withAudio) {
      status.textContent = "Mixing music and effects…";
      mix = await soundtrack.render(movie.count, movie.frames / fps);
      signal.throwIfAborted();
      audio = new movie.lib.AudioBufferSource({codec:mp4 ? "aac" : "opus", bitrate:audioOptions.bitrate});
    }
    const ext = mp4 ? "mp4" : "webm";
    const target = new BufferTarget();
    const output = new Output({target, format:mp4 ? new Mp4OutputFormat({fastStart:"in-memory"}) : new WebMOutputFormat()});
    const source = new CanvasSource(canvas, {codec, bitrate, keyFrameInterval:2});
    output.addVideoTrack(source, {frameRate:fps});
    if (audio) output.addAudioTrack(audio);
    let updated = -1;
    try {
      await output.start();
      for (let frame = 0; frame < movie.frames; frame++) {
        signal.throwIfAborted();
        // Interleave half-second blocks to keep both encoders moving together.
        if (audio && frame % 15 === 0) {
          const start = frame * mix.sampleRate / fps;
          const length = Math.min(mix.length - start, mix.sampleRate / 2);
          const block = new AudioBuffer({length, sampleRate:mix.sampleRate, numberOfChannels:2});
          for (let ch = 0; ch < 2; ch++) mix.copyFromChannel(block.getChannelData(ch), ch, start);
          await audio.add(block);
        }
        movie.paint(frame * 1000 / fps);
        await source.add(frame / fps, 1 / fps);
        signal.throwIfAborted();
        const percent = Math.floor(frame / movie.frames * 100);
        if (updated !== percent) {
          meter.value = updated = percent;
          if (percent % 10 === 0) status.textContent = "Rendering " + ext.toUpperCase() + " · " + percent + "%";
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
      await output.finalize();
      return new File([target.buffer], "electron-rewind-2026-" + movie.login + "-" + movie.ratio + (withAudio ? "-sound." : "-silent.") + ext,
        {type:"video/" + ext});
    } finally {
      if (output.state !== "finalized") await output.cancel();
    }
  }

  function clearMovie() {
    job?.abort();
    job = null;
    film = file = null;
    player.pause();
    player.removeAttribute("src");
    player.load();
    if (save.href) URL.revokeObjectURL(save.href);
    save.removeAttribute("href");
    save.hidden = share.hidden = player.hidden = meter.hidden = true;
    button.hidden = canvas.hidden = audioOption.disabled = formats.disabled = false;
    button.disabled = true;
  }

  async function configure() {
    clearMovie();
    const author = selected;
    const ratio = formats.querySelector(":checked").value;
    const controller = job = new AbortController();
    status.textContent = "Preparing preview…";
    $("movie-details").textContent = "@" + author.login;
    $("movie-meta").textContent = "";
    button.textContent = "Create video";
    try {
      const [lib] = await Promise.all([loadLibrary(), document.fonts.load("800 60px Barlow"), ...sheets.map(image => image.decode())]);
      if (controller.signal.aborted) return;
      film = {...makeFilm(author, ratio), lib};
      film.paint(introDuration + 2350);
      $("movie-details").textContent = film.count + " chapters · " + Math.round(film.frames / fps) + " seconds" + (audioOption.checked ? " · Stereo" : " · Silent");
      $("movie-meta").textContent = "1080 × " + canvas.height + " px · 30 fps";
      status.textContent = "Your full Rewind, from the telescope to the fireworks. Created on this device.";
      button.disabled = false;
    } catch (error) {
      if (!controller.signal.aborted) {
        status.textContent = "Couldn’t load the preview. Check your connection and reopen video export.";
        console.error(error);
      }
    }
  }

  async function render() {
    if (!film || !job) return;
    if (formats.disabled) {
      configure();
      return;
    }
    const {signal} = job;
    formats.disabled = audioOption.disabled = true;
    meter.value = 0;
    meter.hidden = false;
    button.textContent = "Cancel";
    status.textContent = "Checking video support…";
    try {
      const result = await encode(film, signal, audioOption.checked);
      if (signal.aborted) return;
      file = result;
      player.src = save.href = URL.createObjectURL(file);
      save.download = file.name;
      const ext = file.type.split("/")[1].toUpperCase();
      save.textContent = "Download " + ext + " ↓";
      status.textContent = (file.size / 1e6).toFixed(1) + " MB · " +
        (ext === "MP4" ? "Your film is ready." : "This browser supports WebM. For MP4, try Chrome or Safari.");
      canvas.hidden = button.hidden = meter.hidden = true;
      player.hidden = save.hidden = false;
      formats.disabled = audioOption.disabled = false;
      share.hidden = !navigator.canShare?.({files:[file]});
      save.focus({preventScroll:true});
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      meter.hidden = true;
      formats.disabled = audioOption.disabled = false;
      button.textContent = "Try again";
      status.textContent = audioOption.checked
        ? "Couldn’t create a video with sound. Uncheck music and effects for a silent video, or try another browser."
        : error.name === "NotSupportedError" ?
        "Video encoding is unavailable here. Open this page in a recent Chrome or Safari browser." :
        "Couldn’t finish the video. Close other tabs and try again.";
    }
  }

  function open() {
    if (!selected) return;
    resume = story.open && !paused;
    if (resume) $("pause").click();
    audioOption.checked = soundtrack.enabled;
    dialog.showModal();
    configure();
  }
  $("video").onclick = $("final-video").onclick = open;
  $("movie-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    clearMovie();
    if (resume && story.open && paused) $("pause").click();
  };
  formats.onchange = audioOption.onchange = configure;
  button.onclick = render;
  share.onclick = async () => {
    try {
      await navigator.share({files:[file]});
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "Sharing failed. Download the video to share it manually.";
    }
  };
})();
