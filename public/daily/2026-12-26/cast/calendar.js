import {rgb,time} from "../model.js";
import {week,dayLine,value,source,nationwide} from "./story.js";
import {records} from "../archive.js";
import {el,icon} from "./panel.js";

const axis=[0,4,8,12,16,20,23];
const paint=t=>"rgb("+rgb(t).join(",")+")";
const scale=[-200,-150,-100,-50,0,50,100];

function layout(){
  return `<section class="cs-week" aria-labelledby="cs-station-label">
    <div class="cs-week-top">
      <div><h3 id="cs-station-label"></h3>
        <p id="cs-reading"></p></div>
      <div class="cs-steer">
        <button id="cs-back" aria-label="한 시간 전">${icon("left")}</button>
        <span id="cs-at"></span>
        <button id="cs-next" aria-label="한 시간 후">${icon("right")}</button>
      </div>
    </div>
    <div class="cs-wall">
      <div class="cs-head"><span>12월</span>
        <div class="cs-ticks">${axis.map(h=>`<span style="left:${(h+.5)*100/24}%">${String(h).padStart(2,"0")}</span>`).join("")}</div>
        <span>기온</span>
      </div>
      <div class="cs-rows">
        ${Array.from({length:7},(_,i)=>`<div class="cs-day">
          <b>${i+20}일</b><div aria-hidden="true"></div>
          <a target="_blank" rel="noreferrer"><span></span>${icon("arrow")}</a>
        </div>`).join("")}
        <div class="cs-needle">
          <input type="range" id="cs-slider" step="1" min="0" max="23" value="7" aria-label="7일간 기온 비교 시각">
        </div>
      </div>
    </div>
    <div class="cs-week-key">
      <p>표에서 시각을 고르면 영상도 바뀝니다. 수치를 누르면 관측표가 열려요.</p>
      <div class="cs-key">${scale.map(v=>`<span style="--chip:${paint(v)}">${v/10}</span>`).join("")}<span>°C</span><span>없음</span></div>
    </div>
    <aside id="cs-scale" aria-labelledby="cs-national">
      <div>
        <h4 id="cs-national">전국에서 같은 시각을 비교하면</h4>
        <p id="cs-nation"></p>
        <p id="cs-choices"></p>
      </div>
      <div>
        <div id="cs-dots" aria-hidden="true"></div>
        <p id="cs-outline"></p>
        <div id="cs-rest"></div>
      </div>
    </aside>
    <details id="cs-data">
      <summary>7일간 기온을 숫자로 보기 ${icon("down")}</summary>
      <div class="cs-table-zone">
        <table>
          <caption id="cs-caption"></caption>
          <thead><tr><th scope="col">시각</th>${Array.from({length:7},(_,i)=>`<th scope="col">${i+20}일</th>`).join("")}</tr></thead>
          <tbody id="cs-all"></tbody>
        </table>
      </div>
    </details>
  </section>`;
}
export function calendar(stations,select,place){
  el("calendar").innerHTML=layout();
  let data,id,s;
  const rows=[...el("calendar").querySelectorAll(".cs-day")];
  const rail=el("slider");
  const whole=nationwide(stations,records);
  const all=whole.filter(r=>r.lower===stations.length);
  const shortcut=r=>'<button data-record="'+r.hour+'">'+r.hour+'시</button>';
  el("choices").innerHTML="<span>97곳 모두 더 낮은 시각</span>"+all.map(shortcut).join("");
  el("scale").addEventListener("click",e=>{
    if(e.target.matches("[data-record]"))select(+e.target.dataset.record);
    if(e.target.matches("[data-to]"))place(+e.target.dataset.to);
  });
  function compare(){
    const {marks,hour,lower,complete}=whole[s.hour];
    el("nation").innerHTML="26일 "+time(hour)+" 기온이 앞선 6일의 같은 시각보다 낮은 곳<strong>"+complete+"곳 중 "+lower+"곳</strong>";
    el("outline").textContent="흰 테두리 · "+s.name+"  /  지점 하나에 점 하나";
    el("dots").innerHTML=marks.map((mark,i)=>'<i class="cs-'+mark+(stations[i].id===s.id?' cs-mine':'')+'"></i>').join("");
    const other=["tie","above","missing"].map((mark,j)=>{
      const buttons=stations.filter((_,i)=>marks[i]===mark).map(st=>'<button data-to="'+st.id+'">'+st.name+'</button>').join("");
      if(!buttons)return "";
      return '<div><span class="cs-'+mark+'">'+["최저 동률","최저보다 높음","기록 부족"][j]+'</span>'+buttons+'</div>';
    }).join("");
    el("rest").innerHTML=other||"97곳 모두 26일이 가장 낮았어요.";
    for(const b of el("choices").querySelectorAll("button")){
      if(+b.dataset.record===hour)b.setAttribute("aria-current","time");else b.removeAttribute("aria-current");
    }
  }
  rail.oninput=()=>select(+rail.value);
  el("next").onclick=()=>select(Math.min(s.hour+1,23));
  el("back").onclick=()=>select(Math.max(s.hour-1,0));
  el("all").addEventListener("click",e=>{
    const button=e.target.closest("button");
    if(button)select(+button.value);
  });
  function updateSite(site){
    id=site.id;data=week(site,records[id]);
    el("station-label").textContent=site.name+"의 일주일 기온";
    el("caption").textContent=site.name+" · 12월 20~26일 기온(°C) · 시각을 눌러 선택";
    for(const [i,row] of rows.entries()){
      row.querySelector("div").innerHTML=data[i].values.map(v=>v==null?'<i class="cs-missing"></i>':`<i style="background:${paint(v)}"></i>`).join("");
    }
    el("all").innerHTML=Array.from({length:24},(_,h)=>`<tr><th scope="row">
      <button value="${h}" aria-label="${h}시 선택">${h}시</button></th>
      ${data.map(({values:a})=>`<td>${a[h]==null?'<span class="sr">관측 없음</span><span aria-hidden="true">—</span>':(a[h]/10).toFixed(1)}</td>`).join("")}
    </tr>`).join("");
  }
  return next=>{
    s=next;
    if(s.id!==id)updateSite(s.site);
    const h=s.hour;
    el("at").textContent=time(h);
    rail.value=h;
    rail.setAttribute("aria-valuetext",time(h)+" · 26일 기온 "+value(data[6].values[h]));
    el("calendar").style.setProperty("--column",h);
    el("next").disabled=h===23;el("back").disabled=!h;
    el("reading").textContent=dayLine(data,h);
    compare();
    rows.forEach((row,i)=>{
      const {day,values}=data[i];
      const a=row.querySelector("a");
      const text=value(values[h]);
      a.href=source(day,h);
      a.querySelector("span").textContent=text;
      a.setAttribute("aria-label",day+"일 "+time(h)+" "+text+" · 기상청 관측표 열기");
    });
    for(const b of el("all").querySelectorAll("button")){
      if(+b.value===h)b.setAttribute("aria-current","time");else b.removeAttribute("aria-current");
    }
  };
}
