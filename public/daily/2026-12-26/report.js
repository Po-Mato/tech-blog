import {display,matches,observation,time} from "./model.js";
import {formatted,metricTitle,saveCSV,changeTime,steer,selectButtons,tag,$} from "./series.js";
import {records} from "./archive.js";
import {weekAt,heatColor,matrix,reportFrom,reportHash} from "./report-model.js";

export function report({stations,go,remember}){
  const last=stations[0].now.length-1;
  let view={metric:1,hour:7,week:7,sort:"low"};
  let displayed=[];
  const jump=(id,hour,metric)=>go({id,hour,metric:metric===2?1:metric,day:"now"});
  function buildWeek(h){
    view.week=h;
    const values=weekAt(stations,records,h);
    const fragment=document.createDocumentFragment();
    for(const row of values){
      const a=tag("a",null,"stat-bar");
      a.target="_blank";a.rel="noreferrer";a.href=observation("now",h).replace(".26.", "."+row.day+".");
      a.setAttribute("aria-description","12월 "+row.day+"일 "+time(h)+", "+row.count+"곳 중 영하 "+row.cold+"곳, 기상청 원문");
      const bar=tag("div",null,"fill-bar");
      bar.style.setProperty("--p",(row.cold/row.count*100)+"%");
      const count=tag("span",null,"week-count");count.append(tag("b",row.cold),tag("small","/"+row.count));
      a.append(count,bar,tag("span",row.day+"일"));
      fragment.append(a);
    }
    $("week-chart").replaceChildren(fragment);
    changeTime("w",{hour:h},last);
    $("week-lead").textContent=time(h)+" 정시 기온을 비교하면 25일에는 "+values[5].cold+"곳, 26일에는 "+values[6].cold+"곳이 영하였습니다.";
    remember();
  }
  function stories(){
    const f=document.createDocumentFragment();
    for(const [id,h,title,metric,detail] of [
      [273,7,"문경 · 체감온도",1,"전날 같은 시각보다 21.3°C 낮았습니다."],
      [185,15,"제주 고산 · 바람",2,"북북서풍에 체감온도 −7.8°C를 기록했습니다."],
      [115,15,"울릉도 · 적설",3,"오전 7시 적설은 17.3cm였습니다. 오후 3시에는 두 배를 넘었습니다."]
    ]){
      const row=stations.find(s=>s.id===id).now[h];
      const value=metric===3?display(records[id].snow[last+1+h],"cm"):formatted(row[metric],metric);
      const b=tag("button",null,"event"),label=tag("span",time(h)+"  "+title);
      b.append(label,tag("b",value),tag("span",detail),tag("span","지도로 보기  ↗"));
      b.onclick=()=>jump(id,h,metric===3?0:metric);
      f.append(b);
    }
    $("episodes").replaceChildren(f);
  }
  function setHour(h){
    view.hour=h;
    document.querySelector(".heat-header>span:last-child").textContent=String(h).padStart(2,"0")+"시";
    changeTime("r",view,last);
    $("rows").style.setProperty("--hour",(100*(h+.5)/(last+1))+"%");
    $("rslider").style.setProperty("--pct",100*h/last+"%");
    for(const {s,btn,value} of displayed){
      value.textContent=formatted(s.now[h]?.[view.metric],view.metric);
      btn.setAttribute("aria-label",s.name+" "+time(h)+" "+metricTitle(view.metric)+" "+value.textContent+" 지도 열기");
    }
    remember();
  }
  function showRows(){
    const {metric,sort}=view;
    const word=$("heat-search").value.trim();
    const sites=matrix(stations.filter(s=>matches(s,word)),metric,sort);
    const frag=document.createDocumentFragment();
    displayed=[];
    for(const s of sites){
      const row=tag("div",null,"heat-row");
      const btn=tag("button",s.name);btn.onclick=()=>jump(s.id,view.hour,metric);
      const plot=tag("div",null,"heat-line");
      for(const [hour,r] of s.now.entries()){
        const cell=tag("i"),v=r?.[metric];
        if(v!=null)cell.style.background=heatColor(v,metric);
        cell.title=s.name+" · "+time(hour)+"  "+formatted(v,metric);
        plot.append(cell);
      }
      plot.onclick=e=>{
        const rect=plot.getBoundingClientRect();
        setHour(Math.max(0,Math.min(last,Math.floor((e.clientX-rect.x)*(last+1)/rect.width))));
      };
      plot.setAttribute("aria-hidden","true");
      const value=tag("span");
      row.append(btn,plot,value);frag.append(row);
      displayed.push({s,btn,value});
    }
    if(!sites.length)frag.append(tag("p","일치하는 지점이 없습니다.","hint"));
    $("all-csv").title="전국 97개 지점의 시간별 기록 내려받기";
    $("rows").replaceChildren(frag);$("heat-scroller").scrollTop=0;
    $("matches").textContent=sites.length+"곳";
    $("matrix-scale").classList.toggle("velocity",metric===2);
    $("matrix-scale").replaceChildren(tag("span",metric===2?"0":"−25"),tag("i"),tag("span",metric===2?"23 m/s":"10°C"));
    selectButtons("data-rmode",metric);
    $("heat-sort").value=sort;
    $("rslider").setAttribute("aria-label","전국 "+metricTitle(metric)+" 비교 시각");
    setHour(view.hour);
  }
  document.querySelectorAll("[data-rmode]").forEach(el=>el.onclick=()=>{view.metric=+el.dataset.rmode;showRows()});
  $("heat-search").oninput=showRows;
  $("heat-sort").onchange=()=>{view.sort=$("heat-sort").value;showRows()};
  $("all-csv").onclick=()=>saveCSV(stations,["now"],"12월26일-전국-기온-체감온도-바람");
  steer("w",last,buildWeek);steer("r",last,setHour);
  const labels=[0,6,12,18,last];
  for(const h of labels){
    const n=tag("span",time(h).slice(0,2));n.style.left=(h+.5)/(last+1)*100+"%";$("heat-hours").append(n);
  }
  stories();
  return {open(hash){
    view=reportFrom(hash,last)||view;
    $("heat-search").value="";
    buildWeek(view.week);showRows();
  },hash:()=>reportHash(view),text:()=>"12월 26일 "+time(view.hour)+" · 전국 시간별 "+metricTitle(view.metric)+" 기록"};
}
