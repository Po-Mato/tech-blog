const origin = "https://po-mato.github.io";
const endpoint = "https://adoryyijubdobyfjlzew.supabase.co/functions/v1/daily-views";
// Supabase publishable key. No client role can execute the counting RPC.
const apikey = "sb_publishable_qYKOTqi0dBie5ewLDGk2VQ_v32-4O4_";

function viewBody(work) {
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1" ||
      navigator.globalPrivacyControl || navigator.webdriver || !crypto.randomUUID) return;
  return JSON.stringify({ work, nonce: crypto.randomUUID() });
}

async function request(body) {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 7000);
  try {
    const response = await fetch(endpoint, {
      method: body ? "POST" : "GET",
      mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
      redirect: "error", cache: "no-store", keepalive: Boolean(body),
      headers: body ? { apikey, "content-type": "application/json" } : { apikey },
      body, signal: timeout.signal,
    });
    if (response.status >= 500) throw new Error("Counter unavailable");
    if (!response.ok) return;
    const { counts } = await response.json();
    if (counts && typeof counts === "object" && !Array.isArray(counts)) return counts;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One write per visible, top-level document. The catalog only reads.
 * @param {(counts: Record<string, number>) => void} render
 * @param {string} [work]
 */
export function watchDailyViews(render, work) {
  const stop = () => {};
  if (location.origin !== origin || window.top !== window) return stop;
  if (work) {
    const route = location.pathname.match(/^\/(daily|games)\/(\d{4}-\d{2}-\d{2})\/(?:index\.html)?$/);
    if (!route || work !== route[1] + "-" + route[2]) return stop;
  } else if (!/^\/daily\/(?:index\.html)?$/.test(location.pathname)) return stop;

  let disposed = false, busy = false, started = false;
  async function refresh() {
    if (disposed || busy || document.visibilityState !== "visible" ||
        document.prerendering || navigator.onLine === false) return;
    busy = true;
    try {
      const body = work && !started ? viewBody(work) : undefined;
      started = true;
      let counts;
      try {
        counts = await request(body);
      } catch {
        // Reuse the same nonce if a response was lost after the write committed.
        await new Promise(resolve => setTimeout(resolve, 1100));
        if (!disposed && document.visibilityState === "visible") counts = await request(body);
      }
      if (!counts && body && !disposed) counts = await request();
      if (counts && !disposed) render(counts);
    } catch {
      // Leave the placeholder or last confirmed value. No impact on the project.
    } finally {
      busy = false;
    }
  }
  const restored = event => { if (event.persisted) void refresh(); };
  document.addEventListener("visibilitychange", refresh);
  document.addEventListener("prerenderingchange", refresh);
  window.addEventListener("pageshow", restored);
  window.addEventListener("online", refresh);
  void refresh();
  return () => {
    disposed = true;
    document.removeEventListener("visibilitychange", refresh);
    document.removeEventListener("prerenderingchange", refresh);
    window.removeEventListener("pageshow", restored);
    window.removeEventListener("online", refresh);
  };
}

export function formatDailyViews(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value.toLocaleString("ko-KR") : "—";
}

export function startDetailViews() {
  const badge = document.querySelector("[data-daily-work]");
  const output = badge?.querySelector("[data-daily-value]");
  const id = badge?.getAttribute("data-daily-work");
  if (!id || !output || badge.hasAttribute("data-counting")) return;
  badge.setAttribute("data-counting", "");
  watchDailyViews(counts => {
    const value = formatDailyViews(counts[id]);
    output.textContent = value === "—" ? value : value + "회";
    const label = value === "—" ? "조회수 확인 불가" : "누적 조회 " + value + "회";
    badge.setAttribute("aria-label", label + " · 집계 기준 보기");
  }, id);
}
