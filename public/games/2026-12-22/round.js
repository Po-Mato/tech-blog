/* Pure round logic. Time comes from the caller's monotonic clock. */
(function (root) {
  'use strict';
  const LIMIT = 45_000, PER_GIFT = 5, PRACTICE_GOAL = 5, SERVE_MS = 460;
  const types = ['찹쌀', '단호박', '쑥'];
  const guests = ['토끼', '곰', '여우', '너구리', '병아리', '고양이'];
  const pick = (count, rng) => Math.floor(rng() * count);
  // Challenge links replay exactly the same recipes and customers on both devices.
  function recipeSequence(tray) {
    let state = tray;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }
  function recipe(n, rng) {
    if (n < 2) return n === 0 ? [0, 1] : [2, 0];
    const size = n < 6 ? 3 : n < 13 ? 4 : 5;
    const row = [];
    for (let i = 0; i < size; i++) {
      let a = pick(3, rng);
      if (row[i - 1] === a && (i < 2 || row[i - 2] === a)) a = (a + 1 + pick(2, rng)) % 3;
      row.push(a);
    }
    return row;
  }

  class Round {
    constructor(practice = false, rng = Math.random) {
      this.rng = rng;
      this.practice = practice;
      this.phase = 'ready';
      this.paused = false;
      this.ms = LIMIT;
      this.last = 0;
      this.delay = 0;
      this.served = this.streak = this.longest = this.gifts = this.mistakes = 0;
      this.index = this.guest = 0;
      this.clean = true;
      this.order = recipe(0, rng);
    }
    get bowls() { return this.served + this.gifts; }
    get next() { return this.order[this.index]; }
    tick(now) {
      if (this.paused || this.phase === 'over') return;
      const dt = Math.max(0, now - this.last);
      this.last = Math.max(this.last, now);
      if (this.phase === 'ready') return;
      if (!this.practice) {
        this.ms = Math.max(0, this.ms - dt);
        if (!this.ms) { this.phase = 'over'; return; }
      }
      if (this.phase === 'serve' && (this.delay -= dt) <= 0) {
        if (this.practice && this.served === PRACTICE_GOAL) {
          this.phase = 'over';
          return;
        }
        this.guest = this.served < guests.length
          ? this.served
          : (this.guest + 1 + pick(guests.length - 1, this.rng)) % guests.length;
        this.order = recipe(this.served, this.rng);
        this.index = 0;
        this.clean = true;
        this.phase = 'play';
      }
    }
    pause(now) {
      this.tick(now);
      if (this.phase !== 'over') this.paused = true;
    }
    resume(now) {
      if (!this.paused) return;
      this.paused = false;
      this.last = now;
    }
    add(type, now) {
      this.tick(now);
      if (this.paused || (this.phase !== 'ready' && this.phase !== 'play') ||
          !Number.isInteger(type) || type < 0 || type > 2) return null;
      this.phase = 'play';
      if (type !== this.next) {
        this.streak = 0;
        this.clean = false;
        this.mistakes++;
        if (!this.practice) {
          this.ms = Math.max(0, this.ms - 1000);
          if (!this.ms) this.phase = 'over';
        }
        return { kind: 'miss' };
      }
      const slot = this.index++;
      if (this.index < this.order.length) return { kind: 'drop', slot };
      this.phase = 'serve';
      this.delay = SERVE_MS;
      this.served++;
      if (this.clean) this.streak++;
      this.longest = Math.max(this.longest, this.streak);
      const gift = this.streak > 0 && this.streak % PER_GIFT === 0;
      if (gift) this.gifts++;
      return { kind: 'serve', slot, gift };
    }
  }
  const api = { Round, types, guests, LIMIT, PER_GIFT, PRACTICE_GOAL, SERVE_MS, recipeSequence };
  if (typeof module !== 'undefined') module.exports = api;
  else root.MoonKitchen = api;
})(globalThis);
