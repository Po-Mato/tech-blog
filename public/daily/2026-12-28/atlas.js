import {icon} from "./design.js";
import {project} from "./logic.js";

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
export function mapFigure(filtered,selected){
 const image=[],controls=[];
 for(const g of clusters){
   const list=filtered.filter(v=>g.ids.includes(v.id));
   if(!list.length)continue;
   const active=g.id===selected;
   const points=list.map(project);
   const axis=key=>points.reduce((s,p)=>s+p[key],0)/points.length;
   const x=axis("x"),y=axis("y");
   const r=Math.min(11,4+points.length);
   image.push(`<g class="line${active?" active":""}"><path d="M${g.x} ${g.y}L${x} ${y}"/>
   ${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="2.8"/>`).join("")}
   <circle class="ring" cx="${x}" cy="${y}" r="${r}"/><circle class="core" cx="${x}" cy="${y}" r="3.1"/></g>`);
   controls.push(`<button data-group="${g.id}" aria-pressed="${active}" class="place ${g.side}" style="top:${100*g.y/570}%">${g.name} <b>${list.length}<span class="sr">건</span></b></button>`);
 }
 return `<div class="map-head"><b>${selected?clusters.find(x=>x.id===selected).name+" 선택":"지역별 기록"}</b>${selected?`<button data-group="">전국 보기 ${icon("close",14)}</button>`:"<span>지역을 눌러 좁혀 보세요</span>"}</div>
 <div class="paper"><img alt="대한민국 캠퍼스 분포" width="535" height="570" src="./art/korea.svg"><svg viewBox="0 0 535 570" aria-hidden="true">${image.join("")}</svg>${controls.join("")}</div>
 <p class="fine">표시된 수는 현재 조건에 맞는 기록 수입니다. 원은 가까운 캠퍼스를 묶은 대표 위치입니다.</p>`;
}
