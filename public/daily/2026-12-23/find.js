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
  // A full school name such as 서울대학교 must not match 남서울대학교.
  const fullName=q.length>2 && /대(학교)?$/u.test(q);
  if (words.some(s => fullName ? normalize(s)===q : normalize(s).includes(q))) return true;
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
        if (site.area.includes("/") && term===site.area.split("/")[0]) continue;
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
// A site may be more specific than a province, e.g. 강원/삼척.
export function inArea(areas, area) {
  return !area || !areas || areas.split("·").some(site=>site===area || site.startsWith(area+"/"));
}
export function stageIndex(records, selected, area="") {
  const relevant = r=>inArea(r.areas,area);
  if (selected==="on-28") {
    const call=records.findIndex(r=>relevant(r) && r.kind==="meeting" && r.date.startsWith("28 "));
    if(call<0)return -1;
    // Keep only active status reports from the matching Dec 28 campus.
    const latest=records.findIndex(r=>relevant(r) && r.forMeeting==="28" && !r.supplement);
    return latest<0?call:latest;
  }
  if (selected.startsWith("on-")) {
    return records.findIndex(r=>relevant(r) && r.kind==="meeting" && r.date.split(" ")[0]===selected.slice(3));
  }
  if(selected==="joint" || selected==="rally" || selected==="education")return records.findIndex(r=>relevant(r) && r[selected]);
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
