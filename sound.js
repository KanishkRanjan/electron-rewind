"use strict";

// Playback and export use the same cues. All times here are in seconds.
const soundtrack = (() => {
  let context, clips, playing, loading;
  let enabled = true;
  try { enabled = localStorage.getItem("rewind-sound") !== "off"; } catch {}

  function load() {
    if (!loading) loading = new Promise((resolve, reject) => {
      if (window.rewindClips) return resolve();
      const script = document.createElement("script");
      script.src = "audio-data.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Unable to load sound"));
      document.head.append(script);
    }).then(async () => {
      const decoder = new OfflineAudioContext(2, 1, 48000);
      const audio = {};
      await Promise.all(Object.entries(window.rewindClips).map(async ([key, base64]) => {
        const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        audio[key] = await decoder.decodeAudioData(bytes.buffer);
      }));
      clips = audio;
    }).catch(error => {
      loading = null;
      throw error;
    });
    return loading;
  }

  function mix(ctx, count, offset) {
    const finale = (introDuration + (count - 1) * chapterTime) / 1000;
    const end = finale + finaleTime / 1000;
    if (offset >= end) return null;
    const bus = ctx.createGain();
    bus.connect(ctx.destination);
    const start = ctx.currentTime;
    const sources = [];
    const clock = t => start + t - offset;
    bus.gain.setValueAtTime(0, start);
    bus.gain.linearRampToValueAtTime(1, Math.min(start + .02, clock(end)));
    bus.gain.setValueAtTime(1, Math.max(start + .02, clock(end - .45)));
    bus.gain.linearRampToValueAtTime(0, clock(end));

    function cue(buffer, at, volume, rate = 1, pan = 0, from = 0) {
      const skip = from + Math.max(0, offset - at) * rate;
      if (skip >= buffer.duration || at >= end) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const level = ctx.createGain();
      level.gain.value = volume;
      const balance = ctx.createStereoPanner();
      balance.pan.value = pan;
      source.connect(level).connect(balance).connect(bus);
      source.start(Math.max(start, clock(at)), skip);
      source.stop(clock(end));
      sources.push(source);
      return level.gain;
    }

    // Shorter recaps crossfade into the same closing phrase under the last wave.
    const join = finale - .4;
    if (count === 9) {
      cue(clips.score, 0, .66);
    } else {
      if (offset < finale) {
        const bed = cue(clips.score, 0, .66);
        bed.setValueAtTime(.66 * Math.min(1, (finale - offset) / .4), clock(Math.max(offset, join)));
        bed.linearRampToValueAtTime(0, clock(finale));
      }
      const ending = cue(clips.score, join, .66, 1, 0, clips.score.duration - (end - join));
      if (ending && offset < finale) {
        ending.setValueAtTime(.66 * Math.max(0, (offset - join) / .4), clock(Math.max(offset, join)));
        ending.linearRampToValueAtTime(.66, clock(finale));
      }
    }
    cue(clips.launch, introDuration / 1000 - .08, .97);
    for (let i = 1; i < count; i++) {
      const crest = (introDuration + i * chapterTime) / 1000;
      const rate = [1, 1.08, .96][i % 3];
      cue(clips.swell, crest - .44 / rate, 1.55, rate);
    }
    for (let i = 0; i < 6; i++) {
      const rate = [.9, 1.17, 1, 1.24, .94, 1.1][i];
      cue(clips.burst, finale + firstBurst + i * burstInterval - .055 / rate,
        i % 2 ? .86 : 1.13, rate, i % 2 ? .42 : -.42);
    }
    return {count, origin:start - offset, stop() {
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, .005);
      for (const source of sources) source.stop(now + .025);
    }};
  }

  function stop() {
    playing?.stop();
    playing = null;
  }

  function label() {
    const button = document.getElementById("sound");
    button.setAttribute("aria-label", enabled ? "Mute sound" : "Enable sound");
    button.title = enabled ? "Mute sound" : "Enable sound";
    button.dataset.muted = !enabled;
  }

  // Unlock audio during the user's play/toggle gesture. Decoding may finish
  // later, so always join at the current story position.
  async function unlock() {
    if (!enabled) return;
    try {
      context ??= new AudioContext();
      await Promise.all([context.resume(), load()]);
      syncStorySound();
    } catch {
      enabled = false;
      stop();
      label();
      document.getElementById("sound").title = "Sound unavailable. Click to retry";
    }
  }

  function sync(count, time) {
    if (!enabled || !clips || context?.state !== "running") return;
    if (playing?.count === count && Math.abs(context.currentTime - playing.origin - time) < .16) return;
    stop();
    playing = mix(context, count, time);
  }

  async function render(count, seconds) {
    await load();
    const offline = new OfflineAudioContext(2, Math.round(seconds * 48000), 48000);
    mix(offline, count, 0);
    return offline.startRendering();
  }

  label();
  document.getElementById("sound").onclick = () => {
    enabled = !enabled;
    try { localStorage.setItem("rewind-sound", enabled ? "on" : "off"); } catch {}
    label();
    if (enabled) unlock();
    else stop();
  };
  return {unlock, stop, sync, render, get enabled() { return enabled; }};
})();
