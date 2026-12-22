/* Small original pentatonic winter tune, synthesized on interaction. */
(() => {
  let ac, volume, beat = 0, loop, active = false, playing = false;
  const notes = [62,66,69,0,71,69,66,0,64,66,62,59,57,0,0,0,
    62,64,66,69,71,0,74,0,73,71,69,66,64,0,0,0,
    59,62,66,0,69,66,64,0,62,64,66,62,59,0,0,0,
    57,62,64,66,69,0,71,69,66,64,62,0,62,0,0,0];
  const bass = [38, 43, 45, 38, 38, 43, 45, 45, 35, 43, 38, 35, 43, 45, 38, 38];
  function unlock(on) {
    active = !!on;
    if (!active && !ac) return;
    try {
      if (!ac) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ac = new Audio();
        volume = ac.createGain();
        volume.connect(ac.destination);
      }
      if (active && ac.state === 'suspended') ac.resume().catch(() => {});
      volume.gain.setTargetAtTime(active ? .33 : 0, ac.currentTime, .012);
    } catch { active = false; }
  }
  function note(midi, duration, level, offset = 0, tone = 'sine', bend = 0) {
    if (!ac || !active || ac.state !== 'running') return;
    const from = ac.currentTime + offset;
    const oscillator = ac.createOscillator(), gain = ac.createGain();
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    oscillator.type = tone;
    oscillator.frequency.setValueAtTime(frequency, from);
    if (bend) oscillator.frequency.exponentialRampToValueAtTime(frequency * bend, from + duration * .78);
    gain.gain.setValueAtTime(.0001, from);
    gain.gain.linearRampToValueAtTime(level, from + Math.min(.015,duration/5));
    gain.gain.exponentialRampToValueAtTime(.0001, from + duration);
    oscillator.connect(gain).connect(volume);
    oscillator.start(from);
    oscillator.stop(from + duration + .01);
  }
  function pulse() {
    if (!playing || !active || document.hidden || !ac) return;
    const n = notes[beat];
    if (n) {
      note(n,.76,.072);
      note(n+12,.54,.018,0,'triangle');
    }
    if (beat%4 === 0) note(bass[beat/4],1.4,.076,0,'triangle');
    else if (beat%4 === 2) note(bass[(beat-2)/4]+19,.83,.036);
    beat = (beat + 1) % notes.length;
  }
  function music(on) {
    if (loop) clearInterval(loop);
    loop = undefined;
    playing = !!on;
    if (playing && active) {
      pulse();
      loop = setInterval(pulse, 308);
    }
  }
  function effect(name, type=0) {
    if (name === 'pop') {
      note([53,57,60][type],.15,.28,0,'sine',1.95);
      note([74,78,81][type],.2,.07,.038);
    } else if (name === 'oops') {
      note(53,.18,.15,0,'triangle',.62);
    } else if (name === 'tick') {
      note(81,.1,.09);
    } else if (name === 'end') {
      [69,66,62,57,62].forEach((k,i)=>note(k,.68,.17,.14*i));
    } else {
      const chord = name === 'gift' ? [74,78,81,86,90] : name === 'serve' ? [74,81] : [66,69,74];
      chord.forEach((k,i)=>note(k,.36,.13,.064*i + (name === 'serve' ? .058 : 0)));
    }
  }
  window.ShopSound = {unlock,music,effect};
})();
