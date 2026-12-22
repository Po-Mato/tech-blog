const initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
export function normalize(value) {
  return value.normalize("NFC").toLowerCase().replace(/[\s·.,()\-]/gu, "");
}
export function chosung(value) {
  return [...normalize(value)].map(c => {
    const index = c.charCodeAt(0) - 44032;
    return index >= 0 && index < 11172 ? initials[Math.floor(index / 588)] : c;
  }).join("");
}
export function matches({name, aliases, area}, input, region) {
  if (region && !area.split("·").includes(region)) return false;
  const q = normalize(input);
  if (!q) return true;
  const words = [name, name+"학교", ...aliases.split(" "), ...area.split("·")];
  if (/^[ㄱ-ㅎ]+$/.test(q)) return words.some(s => chosung(s).includes(q));
  if (words.some(s => normalize(s).includes(q))) return true;
  const tokens = input.trim().split(/\s+/).map(normalize);
  return tokens.length > 1 && !tokens.some(t => /^(대|대학|대학교|학교)$/.test(t)) &&
    tokens.every(part => words.some(s => normalize(s).includes(part)));
}
export function stageIndex(records, selected, area="") {
  return records.findIndex(r => {
    if (area && r.areas && !r.areas.split("·").includes(area)) return false;
    if (selected === "day") return r.kind === "meeting" && r.date.startsWith("23 ");
    return selected === "all" || r.kind === selected;
  });
}
// Never promote a reported time into an actual outcome.
export function pastLabel(timestamp, deadline, now = Date.now()) {
  if (!timestamp || now < Date.parse(timestamp)) return "";
  return deadline ? "공고 기한 지남" : "예정 시각 지남";
}
