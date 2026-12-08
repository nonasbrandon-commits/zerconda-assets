// Z-View elevator music: an original lounge / bossa loop played live with the
// Web Audio API (electric piano, upright bass, vibraphone, soft shaker).
// Composed for Zerconda, so there is nothing to license. It plays while the
// glass elevator rides up or down and fades out when the ride ends.
(() => {
  const BPM = 96, BEAT = 60 / BPM, BAR = BEAT * 4;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // F major: Fmaj7 Dm7 Gm7 C7 Am7 D7 Gm7 C7
  const CHORDS = [
    {root: 41, voicing: [53, 57, 60, 64]},
    {root: 38, voicing: [50, 53, 57, 60]},
    {root: 43, voicing: [53, 55, 58, 62]},
    {root: 36, voicing: [52, 55, 58, 62]},
    {root: 45, voicing: [52, 55, 57, 60]},
    {root: 38, voicing: [54, 57, 60, 62]},
    {root: 43, voicing: [53, 55, 58, 62]},
    {root: 36, voicing: [52, 55, 58, 60]},
  ];
  // [bar, beat, note, beats]
  const MELODY = [
    [0, 0, 69, 1], [0, 1, 72, 1], [0, 2, 76, 2],
    [1, .5, 74, 1], [1, 1.5, 72, .5], [1, 2, 69, 2],
    [2, 0, 70, 1], [2, 1, 74, 1], [2, 2, 77, 1.5], [2, 3.5, 76, .5],
    [3, 0, 74, 1.5], [3, 1.5, 72, .5], [3, 2, 70, 2],
    [4, 0, 72, 1], [4, 1, 76, 1], [4, 2, 79, 2],
    [5, .5, 78, 1], [5, 1.5, 76, .5], [5, 2, 74, 2],
    [6, 0, 74, 1], [6, 1, 70, 1], [6, 2, 67, 1], [6, 3, 69, 1],
    [7, 0, 70, 1.5], [7, 1.5, 67, .5], [7, 2, 64, 2],
  ];
  const COMP = [[0, 1.2], [1.5, .9], [3, .8]];   // bossa piano hits per bar

  let ctx = null, master = null, dry = null, wet = null, noise = null;
  let playing = false, nextBar = 0, barIndex = 0, timer = null, loopNo = 0;

  function setup(given) {
    if (ctx && !given) return true;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC && !given) return false;
    ctx = given || new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    dry = ctx.createGain(); dry.gain.value = .8; dry.connect(master);
    // small room reverb from a decaying noise impulse
    const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const verb = ctx.createConvolver(); verb.buffer = ir;
    wet = ctx.createGain(); wet.gain.value = .28; verb.connect(wet); wet.connect(master);
    dry.verb = verb;
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    noise = nb;
    return true;
  }
  const out = (node, send = .5) => { node.connect(dry); const s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(dry.verb); };

  function ep(t, midi, len, vel) {          // electric piano: sine + soft bell partial, gentle tremolo
    const g = ctx.createGain(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = "sine"; o1.frequency.value = hz(midi);
    o2.type = "sine"; o2.frequency.value = hz(midi) * 4.01; g2.gain.setValueAtTime(.18, t); g2.gain.exponentialRampToValueAtTime(.001, t + .35);
    const trem = ctx.createOscillator(), td = ctx.createGain(); trem.frequency.value = 4.6; td.gain.value = vel * .18; trem.connect(td); td.connect(g.gain);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .012); g.gain.exponentialRampToValueAtTime(vel * .35, t + .6); g.gain.setTargetAtTime(0, t + len, .12);
    o1.connect(g); o2.connect(g2); g2.connect(g); out(g, .45);
    for (const o of [o1, o2, trem]) { o.start(t); o.stop(t + len + .8); }
  }
  function bass(t, midi, len) {
    const g = ctx.createGain(), o = ctx.createOscillator(), lp = ctx.createBiquadFilter();
    o.type = "triangle"; o.frequency.value = hz(midi); lp.type = "lowpass"; lp.frequency.value = 420;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .02); g.gain.exponentialRampToValueAtTime(.12, t + len); g.gain.setTargetAtTime(0, t + len, .06);
    o.connect(lp); lp.connect(g); out(g, .12); o.start(t); o.stop(t + len + .5);
  }
  function vibe(t, midi, len) {             // vibraphone: bell envelope and slow vibrato
    const g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o.type = "sine"; o.frequency.value = hz(midi); o2.type = "sine"; o2.frequency.value = hz(midi) * 3.98; g2.gain.value = .06;
    const lfo = ctx.createOscillator(), ld = ctx.createGain(); lfo.frequency.value = 5.2; ld.gain.value = .045; lfo.connect(ld);
    const amp = ctx.createGain(); amp.gain.value = 1; ld.connect(amp.gain);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .006); g.gain.exponentialRampToValueAtTime(.07, t + .5); g.gain.setTargetAtTime(0, t + len * .95, .25);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(amp); out(amp, .6);
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + len + 1.4); }
  }
  function shaker(t, accent) {
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; hp.type = "highpass"; hp.frequency.value = 6500;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(accent ? .05 : .025, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .09);
    s.connect(hp); hp.connect(g); out(g, .15); s.start(t, Math.random() * .8); s.stop(t + .12);
  }

  function scheduleBar(t, i) {
    const ch = CHORDS[i];
    for (const [b, len] of COMP) for (const m of ch.voicing) ep(t + b * BEAT + Math.random() * .012, m, len * BEAT, .055);
    bass(t, ch.root, 1.4 * BEAT); bass(t + 2 * BEAT, ch.root + 7, 1.4 * BEAT); bass(t + 3.5 * BEAT, ch.root + (i % 2 ? 5 : 7), .45 * BEAT);
    for (let e = 0; e < 8; e++) shaker(t + e * BEAT / 2 + (e % 2 ? .02 : 0), e % 4 === 2);
    // the tune comes in on the second pass so the ride opens on a soft groove
    if (loopNo > 0 || i >= 4) for (const [bar, beat, note, beats] of MELODY) if (bar === i) vibe(t + beat * BEAT, note, beats * BEAT);
  }
  function pump() {
    if (!playing) return;
    while (nextBar < ctx.currentTime + .6) {
      scheduleBar(nextBar, barIndex);
      nextBar += BAR; barIndex = (barIndex + 1) % CHORDS.length; if (!barIndex) loopNo++;
    }
  }
  function start() {
    if (playing || !setup()) return;
    playing = true; barIndex = 0; loopNo = 0;
    ctx.resume().catch(() => {});
    nextBar = ctx.currentTime + .08;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(.5, ctx.currentTime, .4);
    pump(); timer = setInterval(pump, 150);
  }
  function stop() {
    if (!playing) return;
    playing = false; clearInterval(timer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, .5);
  }
  // offline render of the loop (used to make a preview file)
  async function renderPreview(seconds = 40) {
    const keep = [ctx, master, dry, wet, noise];
    const off = new OfflineAudioContext(2, Math.round(44100 * seconds), 44100);
    setup(off); master.gain.value = .5; loopNo = 0;
    let t = .05, i = 0; while (t < seconds - 1) { scheduleBar(t, i); t += BAR; i = (i + 1) % CHORDS.length; if (!i) loopNo++; }
    const buf = await off.startRendering();
    [ctx, master, dry, wet, noise] = keep;
    return buf;
  }
  let muted = false;
  try { muted = localStorage.getItem("zerconda-elevator-music-muted") === "true"; } catch {}
  globalThis.zviewElevatorMusic = {start, stop, renderPreview, get playing() { return playing; },
    set muted(v) { muted = !!v; try { localStorage.setItem("zerconda-elevator-music-muted", String(muted)); } catch {} if (muted) stop(); }, get muted() { return muted; }};
  // browsers only allow sound after the player has pressed something: unlock the
  // audio on the first key or tap so the ride music can start on its own later
  const unlock = () => { if (setup()) ctx.resume().catch(() => {}); };
  for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, unlock, {capture: true, passive: true});
  // follow the Z-View glass elevator
  setInterval(() => {
    const lift = globalThis.zviewLift;
    const ride = !!lift?.riding && !muted && document.visibilityState === "visible";
    if (ride) start(); else stop();
  }, 200);
})();
