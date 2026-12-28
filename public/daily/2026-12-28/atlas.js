import {icon} from "./design.js?v=dadbb86dd923";
import {groupFor,groupLabels,project} from "./logic.js?v=95768e3d3efb";

// Label anchors sit outside the densest area of the map. Each marker still
// uses a campus coordinate. No nearest-neighbour guessing or remote tiles.
const left=[
 ["서울","sejong syu kwangwoon hansung sku chongshin smuseoul"],
 ["인천","ginue inu"],
 ["의왕·시흥","knut tuk"],
 ["용인","mju yongin hufs khu"],
 ["천안","koreatech smucheonan"],
 ["청주","knue"],
 ["부여","knuh"],
 ["대전","kaist"],
 ["전주","jbnu"],
 ["광주","gnue chosun"],
 ["무안","mokpo"]
];
const right=[
 ["춘천","hallym chuncheon"],["강릉","gangneung"],["삼척","samcheok"],
 ["원주","yonsei wonju"],["충주","konkuk"],["구미","kumoh"],
 ["대구","knu"],["경산","dhu yeungnam daegu"],["김해","inje"],
 ["부산","deu ksu pknu tu cup"]
];
export const clusters=[left,right].flatMap((side,i)=>side.map(([name,ids],j)=>({
 name,ids:ids.split(" "),id:ids.split(" ")[0],
 x:i===0?115:420,y:(i===0?44:48)+j*(i===0?44:48),side:i===0?"west":"east"
})));
// The clustered map includes the one cross-midnight call. The linked atlas
// is a different, strictly Dec 28 cut with individual campus points.
export function slices(list){
 const keys=Object.keys(groupLabels);
 const counts=Object.fromEntries(keys.map(k=>[k,0]));
 for(const v of list)counts[groupFor(v)]++;
 return keys.map(id=>({id,label:groupLabels[id],n:counts[id]})).filter(x=>x.n);
}
export function regionName(g,list){
 if(g.id!=="knut")return g.name;
 return !list.some(v=>v.id==="knut")?"시흥":!list.some(v=>v.id==="tuk")?"의왕":g.name;
}
export function regionalPlot(filtered,selected,{divide=slices,focus,clock=false}={}){
 const image=[],controls=[];
 for(const g of clusters){
   const list=filtered.filter(v=>g.ids.includes(v.id));
   if(!list.length)continue;
   const active=g.id===selected;
   const name=regionName(g,list);
   const current=list.some(v=>focus?.has(v.id));
   const points=list.map(project);
   const axis=key=>points.reduce((s,p)=>s+p[key],0)/points.length;
   const x=axis("x"),y=axis("y");
   const r=Math.min(12,6+points.length),parts=divide(list);
   let cursor=0;
   const pie=parts.map(({id,n})=>{
     const dash=100*n/list.length;
     const sector=`<circle class="pie-${id}" cx="${x}" cy="${y}" r="${r*.5}" fill="none" stroke-width="${r}" pathLength="100" stroke-dasharray="${dash} ${100-dash}" stroke-dashoffset="${-cursor}" transform="rotate(-90 ${x} ${y})"/>`;
     cursor+=dash;return sector;
   }).join("");
   const desc=parts.map(p=>p.label+" "+p.n+"건").join(", ");
   // On small screens the label tracks are taller than the map. With the
   // original SVG scale preserved, extend the leaders into both margins.
   const phoneY=(g.y-285)*824/570+285;
   image.push(`<g class="line${active?" active":""}${current?" current":""}"><path class="desktop-tie" d="M${g.x} ${g.y}L${x} ${y}"/><path class="phone-tie" d="M${g.x} ${phoneY}L${x} ${y}"/>
   ${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="2.8"/>`).join("")}
   <circle class="ring" cx="${x}" cy="${y}" r="${r+.5}"/>${pie}<circle class="core" cx="${x}" cy="${y}" r="2.3"/></g>`);
   controls.push(`<button ${clock?'data-where':'data-group'}="${g.id}" aria-pressed="${active}" class="place ${g.side}${current?" current":""}" style="top:${100*g.y/570}%" title="${name} · ${desc}">${name} <b>${list.length}<span class="sr">건</span></b><span class="sr"> · ${current?"이 시각 기록 포함 · ":""}${desc}</span></button>`);
 }
 return {drawing:image.join(""),buttons:controls.join("")};
}
export function mapFigure(filtered,selected){
 const {drawing,buttons}=regionalPlot(filtered,selected);
 return `<div class="map-head"><b>${selected?regionName(clusters.find(x=>x.id===selected),filtered)+" 선택":"지역별 기록"}</b>${selected?`<button data-group="">전국 보기 ${icon("close",14)}</button>`:`<a class="pano-link" href="#panorama" aria-haspopup="dialog">캠퍼스별 시간 비교 ${icon("out",15)}</a>`}</div>
 <div class="paper"><img alt="대한민국 캠퍼스 분포" width="535" height="570" src="./art/korea.svg"><svg viewBox="0 0 535 570" aria-hidden="true">${drawing}</svg>${buttons}</div>
 <div class="slice-key">${slices(filtered).map(p=>`<span><i class="pie-${p.id}"></i>${p.label} <b>${p.n}</b></span>`).join("")}</div>
 <p class="fine">원은 인접한 캠퍼스를 묶었습니다. 숫자는 필터에 맞는 기록 수입니다.${filtered.some(v=>v.day===27)?" 전날 소집한 의왕 1건을 포함합니다.":""}</p>
 <a class="to-clock-map" href="#replay/latest?view=map">28일 시각별 지도 재생 ${icon("clock",15)}</a>
 <a class="to-atlas" href="../2026-12-23/#meetings-28">28일 공고 41건을 캠퍼스별 지도로 보기 ${icon("out",15)}</a>`;
}
