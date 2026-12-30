export const LIGHTS = 179;
export const PERIOD = 60_000;
export const DEFAULT = "한 분 한 분을 기억하겠습니다.";

// Elapsed time advances only when a visitor is actually present.
export class Silence {
  constructor(now) {
    this.remaining = PERIOD;
    this.started = now;
  }
  get playing() { return this.started !== null && this.remaining > 0; }
  read(now) {
    const spent = this.playing ? Math.max(0, now - this.started) : 0;
    return Math.max(0, this.remaining - spent);
  }
  pause(now) {
    this.remaining = this.read(now);
    this.started = null;
  }
  resume(now) {
    if (!this.playing && this.remaining) this.started = now;
  }
  end() {
    this.remaining = 0;
    this.started = null;
  }
}

export function timerText(ms) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

const segmenter = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("ko", {granularity:"grapheme"}) : null;
export function splitText(source, limit = Infinity) {
  const result = [];
  for (const part of segmenter ? segmenter.segment(source) : source) {
    result.push(segmenter ? part.segment : part);
    if (result.length >= limit) break;
  }
  return result;
}
export function linesFor(text, measure, width) {
  const out = [];
  for (const para of text.split(/\r?\n/)) {
    let line = "";
    for (const ch of splitText(para.trim())) {
      if (line && measure(line + ch) > width) {
        const at = line.lastIndexOf(" ");
        // Prefer a nearby space, then allow a break between Hangul syllables.
        const pivot = at >= line.length * .62 ? at : line.length;
        out.push(line.slice(0, pivot).trimEnd());
        line = (line.slice(pivot) + ch).trimStart();
      } else line += ch;
    }
    out.push(line);
  }
  return out;
}
export function fitText(text, measure, width, height, start = 64) {
  // Long, intentionally line-broken messages should be edited, never clipped.
  for (let size = start; size >= 34; size -= 2) {
    const advance = Math.ceil(size * 1.58);
    const rows = linesFor(text, s => measure(s, size), width);
    if (rows.length * advance <= height && rows.every(line => measure(line,size)<=width))
      return { size, advance, rows };
  }
  return null;
}

// Seeded, stratified placement keeps every light through resizes and exports.
export function lights(mode) {
  let seed = 12290903;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  const points = [];
  for (let i=0; i<LIGHTS; i++) {
    const x = (i+.25+random()*.5)/LIGHTS;
    const y = random(), z = random();
    let u,v;
    if (mode === "still") {
      // A quiet ring around the text.
      const a=x*Math.PI*2, r = .86+y*.23;
      u=.5+Math.cos(a)*r*.43;
      v=.5+Math.sin(a)*r*.426;
    } else if (mode === "mobile") {
      u=.026+.948*x;
      v=.815+Math.sin(7*x+.12)*.037+(.55*y+.45*z-.5)*.162;
    } else {
      u=.018+.966*x;
      v=.84+.037*Math.sin(7.2*x-.34)-.075*x+(.54*y+.46*z-.5)*.147;
    }
    points.push({u,v,phase:random()*Math.PI*2,scale:.28+random()**2*.91});
  }
  return points;
}
