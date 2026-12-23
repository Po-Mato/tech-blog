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
// Match a named campus without exposing an unrelated campus's vote as its result.
export function campusQuery(school, sites, input) {
  const raw=input.trim();
  if (!sites.length || !raw || (sites.length===1 && !raw.includes("캠퍼스"))) return {query:input,area:""};
  const names=[school.name,school.name+"학교",...school.aliases.split(" ")].map(normalize);
  const tokens=raw.split(/\s+/);
  if (tokens.some(t=>/^(대|대학|대학교|학교)$/u.test(t)))return {query:input,area:""};
  for (const [index,token] of tokens.entries()) {
    const word=normalize(token).replace(/캠퍼스$/u,"");
    if (!word) continue;
    for (const site of sites) {
      for (const term of site.terms) {
        if (!word.endsWith(term)) continue;
        const prefix=word.slice(0,-term.length);
        if (prefix && !names.includes(prefix)) continue;
        const rest=tokens.slice();
        rest[index]=prefix;
        return {query:rest.join(" ").trim(),area:site.area};
      }
    }
  }
  return {query:input,area:""};
}
export function stageIndex(records, selected, area="") {
  const relevant = r=>!area || !r.areas || r.areas.split("·").includes(area);
  if(selected==="joint" || selected==="rally")return records.findIndex(r=>relevant(r) && r[selected]);
  if(selected==="day"){
    const meeting=records.findIndex(r=>relevant(r) && r.kind==="meeting" && r.date.startsWith("23 "));
    if(meeting===-1)return -1;
    // Only explicitly linked reports can supersede that day's advertised time.
    const latest=records.findIndex(r=>relevant(r) && r.forMeeting==="23");
    return latest<0?meeting:latest;
  }
  return records.findIndex(r=>relevant(r) && (selected==="all" || r.kind===selected));
}
// Never promote a reported time into an actual outcome.
export function pastLabel(timestamp, deadline, now = Date.now()) {
  if (!timestamp || now < Date.parse(timestamp)) return "";
  return deadline ? "공고 기한 지남" : "예정 시각 지남";
}
