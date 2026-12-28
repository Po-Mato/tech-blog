import {matches, stageIndex, inArea, pastLabel, campusQuery, normalize} from "./find.js?v=atlas12";
import {connectMap} from "./map.js?v=atlas14";

const $ = selector => document.querySelector(selector);
const q = $("#q");
const region = $("#region");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const schools = [...document.querySelectorAll(".school")].map(el => {
  const lines = [...el.querySelectorAll(".record-line")];
  const sites=[...document.querySelectorAll(`.map-school[data-school="${el.id}"]`)]
    .map(({dataset:d})=>({area:d.site,terms:d.terms.split(" ").map(normalize).filter(Boolean)}));
  return {el, lines, sites, records:lines.map(x=>x.dataset), entries:[...el.querySelectorAll(".entry")]};
});
const shared = new Map([["#meetings","day"],["#declaration","joint"],["#rally","rally"],["#education","education"]]);
for (const btn of document.querySelectorAll("#schedule [data-filter]")) {
  shared.set("#meetings-"+btn.dataset.filter.slice(3),btn.dataset.filter);
}
let selected = "all";
const synchronize=connectMap(schools);

function updateDates() {
  for (const label of document.querySelectorAll("[data-end]")) {
    label.textContent = pastLabel(label.dataset.end, label.dataset.until==="true");
  }
}
function refresh() {
  let visible = 0;
  const callDate=selected==="day"?"23":selected==="on-28"?"28":"";
  const progress={unheld:0,opinion:0,result:0,opened:0,process:0,meeting:0};
  const counts = new Map(filterButtons.map(btn=>[btn.dataset.filter,0]));
  for (const school of schools) {
    const {el,lines,records,entries,sites}=school;
    const {query,area}=campusQuery(el.dataset,sites,q.value);
    school.focusArea=area || region.value;
    const match = inArea(area,region.value) && matches(el.dataset,query,school.focusArea.split("/")[0]);
    if (match) {
      for (const key of counts.keys()) {
        if (stageIndex(records,key,school.focusArea)!==-1) counts.set(key,counts.get(key)+1);
      }
    }
    const index = stageIndex(records,selected,school.focusArea);
    el.hidden = !match || index===-1;
    if (el.hidden) {el.open=false;continue;}
    visible++;
    if (callDate) {
      // One joint call can span two sites. Two separate calls at one university count twice.
      for (const r of records) {
        if (r.kind!=="meeting" || !r.date.startsWith(callDate+" ") || !inArea(r.areas,school.focusArea)) continue;
        const latest=records[stageIndex(records,selected,r.areas.split("·")[0])];
        progress[latest.phase || latest.kind]++;
      }
    }
    lines.forEach((line,i)=>{line.hidden = i!==index;});
    const parent = el.querySelector(".entries");
    // Promote the selected stage, leaving the school's other records readable.
    const sorted = [entries[index], ...entries.filter((_, i)=>i!==index)];
    if (sorted.some((item,i)=>parent.children[i]!==item)) parent.replaceChildren(...sorted);
  }
  const dated=selected.startsWith("on-");
  $("#schedule").hidden=selected!=="meeting" && !dated;
  for (const btn of filterButtons) {
    btn.setAttribute("aria-pressed", String(btn.dataset.filter===selected || (dated && btn.dataset.filter==="meeting")));
    const badge=btn.querySelector("span");
    if (badge) badge.textContent=counts.get(btn.dataset.filter);
  }
  const day=$("#day-summary");
  day.hidden=!callDate || visible===0;
  if(!day.hidden){
    for(const item of day.children)item.querySelector("b").textContent=progress[item.dataset.view]+"건";
  }
  $("#joint-note").hidden=!(selected==="joint" || selected==="rally") || !visible;
  $("#education-note").hidden=selected!=="education" || !visible;
  synchronize(selected,region.value,visible);
  $("#count").textContent=visible+"곳";
  $(".empty").hidden=visible!==0;
  $("#clear").hidden=q.value.length===0;
}
function reset() {
  q.value="";
  region.value="";
  selected="all";
  refresh();
}
function unfocusHash() {
  if (location.hash.startsWith("#finder?") || location.hash==="#atlas" || shared.has(location.hash) || schools.some(({el})=>location.hash==="#"+el.id)) {
    history.replaceState(null,"",location.pathname+location.search);
  }
}
function change() {
  const fragment = [...shared.keys()].find(key=>shared.get(key)===selected);
  if (fragment && !region.value && !q.value) {
    history.replaceState(null,"",fragment);
  } else unfocusHash();
  refresh();
  if ($("#finder").getBoundingClientRect().top < -24) $("#finder").scrollIntoView({block:"start"});
}

for (const btn of filterButtons) btn.addEventListener("click",()=>{
  const next=btn.dataset.filter;
  selected=next===selected ? (next.startsWith("on-") ? "meeting" : "all") : next;
  change();
});
q.addEventListener("input", change);
region.addEventListener("change", change);
$("#clear").addEventListener("click",()=>{q.value="";q.focus();change();});
$("#reset").addEventListener("click",()=>{unfocusHash();reset();$("#finder").scrollIntoView();q.focus({preventScroll:true});});

function openFromHash() {
  // The Dec 28 clock links here when a campus is outside its shorter list.
  // Only the local filter sees the text. It never becomes a selector or markup.
  if (location.hash.startsWith("#finder?")) {
    selected="all";
    region.value="";
    q.value=(new URLSearchParams(location.hash.slice(8)).get("q")||"").slice(0,q.maxLength);
    refresh();
    $("#finder").scrollIntoView({block:"start"});
    return;
  }
  if (location.hash==="#atlas" || shared.has(location.hash)) {
    selected=shared.get(location.hash) || "all";
    region.value="";
    q.value="";
    refresh();
    $("#mode-map").click();
    $("[data-map=korea]").click();
    $(selected==="joint" || selected==="rally" || selected==="education" ? ".joint-bar" : selected.startsWith("on-") ? "#finder" : location.hash).scrollIntoView({block:"start"});
    return;
  }
  const row=schools.find(({el})=>"#"+el.id===location.hash);
  if (!row) return;
  if (row.el.hidden) reset();
  row.el.open=true;
  row.el.querySelector("summary").focus({preventScroll:true});
  row.el.scrollIntoView({block:"start"});
}
window.addEventListener("hashchange",openFromHash);
for(const link of document.querySelectorAll('#guide a[href^="#"]')) link.addEventListener("click",event=>{
  if (event.currentTarget.hash===location.hash) {
    event.preventDefault();
    openFromHash();
  }
});

let toastTimer;
function notify(message) {
  const toast=$(".toast");
  toast.textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{toast.textContent="";},3200);
}
for (const {el} of schools) {
  const a=el.querySelector(".permalink");
  a.addEventListener("click",async event=>{
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url=new URL(a.hash,location.href);
    url.search="";
    try {
      await navigator.clipboard.writeText(url.href);
      notify(el.dataset.name+" 기록 링크를 복사했습니다.");
    } catch {
      // Selecting an explicit URL also works in browsers with clipboard access disabled.
      let input=el.querySelector(".copy-field");
      if (!input) {
        input=document.createElement("input");
        input.className="copy-field";
        input.readOnly=true;
        input.setAttribute("aria-label","복사할 학교 링크");
        a.parentElement.after(input);
      }
      input.value=url.href;
      input.focus();
      input.select();
      notify("선택된 학교 링크를 복사해 주세요.");
    }
  });
}
updateDates();
setInterval(updateDates,30000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)updateDates();});
refresh();
document.documentElement.classList.add("ready");
openFromHash();
window.addEventListener("pageshow",()=>{refresh();updateDates();});
