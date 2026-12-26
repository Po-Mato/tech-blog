import {time,dayTitle} from "./model.js";
import {$,swatches,metricTitle,formatted,stats,recentSpread,saveCSV,tag,changeTime,steer,selectButtons,compareFrom,compareHash} from "./series.js";
const svgNS="http://www.w3.org/2000/svg";
const attr=(node,name,value)=>node.setAttribute(name,value);
const el=(type,options,text)=>{
  const out=document.createElementNS(svgNS,type);
  for(const [key,v] of Object.entries(options))attr(out,key,v);
  if(text!=null)out.textContent=text;
  return out;
};
function plot(sites,view){
  const svg=$("cplot"),w=svg.clientWidth,h=svg.clientHeight;
  if(!w||!h)return;
  const {metric,day,hour}=view;
  const series=sites.map(s=>s[day].map(row=>row?.[metric]));
  const all=series.flat().filter(v=>v!=null),n=series[0].length-1;
  if(!all.length){svg.replaceChildren();return}
  const bottom=Math.floor(Math.min(...all)/50)*50,top=Math.max(bottom+100,Math.ceil(Math.max(...all)/50)*50);
  const x=i=>36+(w-52)*i/n,y=v=>17+(h-49)*(top-v)/(top-bottom);
  const node=document.createDocumentFragment(),add=(...args)=>node.append(el(...args));
  const step=top-bottom>(w<500?200:275)?100:50;
  for(let v=bottom;v<=top;v+=step){
    add("text",{x:28,y:y(v)+4,"text-anchor":"end"},String(v/10).replace("-","−")+(metric===2?"":"°"));
    add("line",{x1:36,y1:y(v),x2:w-16,y2:y(v),stroke:v===0?"#6d91bd":"#284565","stroke-dasharray":v===0?"2 0":"3 5"});
  }
  for(let t=0;t<=n;t++){
    if((t%(w<570?6:3)===0&&t<n-1)||t===n){
      add("text",{x:x(t),y:h-7,"text-anchor":"middle"},time(t).slice(0,2));
    }
  }
  add("line",{x1:x(hour),x2:x(hour),y1:4,y2:h-26,stroke:"#e8f8ff","stroke-dasharray":"4 3"});
  for(const [i,line] of series.entries()){
    const color=swatches[i];let d="";
    for(const [index,value] of line.entries()){
      if(value==null)continue;
      const a=x(index),b=y(value);
      d+=(line[index-1]==null?"M":"L")+a+","+b;
      add("circle",{cx:a,cy:b,r:w<480?1.65:2.45,fill:color});
    }
    add("path",{d,fill:"none",stroke:color,"stroke-width":2.5,"stroke-linejoin":"round","stroke-linecap":"round"});
    if(line[hour]!=null){
      add("circle",{cx:x(hour),cy:y(line[hour]),r:9,fill:color,"fill-opacity":.22});
      add("circle",{cx:x(hour),cy:y(line[hour]),r:5.4,fill:color,stroke:"#061529","stroke-width":2});
    }
  }
  svg.replaceChildren(node);
}
export function comparison({stations,find,go,remember}){
  let view={ids:[100,108,159,184],day:"now",hour:7,metric:1};
  const last=stations[0].now.length-1;
  const getSites=()=>view.ids.map(id=>stations.find(s=>s.id===id));
  const pick=i=>find({
    title:i===view.ids.length?"비교 지점 추가":"비교 지점 바꾸기",
    skip:view.ids.filter((id,j)=>i!==j),
    current:view.ids[i],view,
    done:id=>{view.ids[i]=id;render()}
  });
  function cards(sites){
    const row=$("city-cards");
    const frag=document.createDocumentFragment();
    for(let i=0;i<4;i++){
      const site=sites[i],c=tag("div",null,"city");
      if(!site){
        const add=tag("button","＋ 지점 추가","empty-city");
        add.onclick=()=>pick(sites.length);
        if(i===sites.length)c.append(add);
        else c.classList.add("spacer");
        frag.append(c);continue;
      }
      c.style.setProperty("--tone",swatches[i]);
      const select=tag("button",null,"city-pick");
      attr(select,"aria-label",site.name+" 지점 바꾸기");attr(select,"aria-haspopup","dialog");
      select.append(tag("b",site.name),tag("span",null,"city-value"));select.onclick=()=>pick(i);
      c.append(select);
      if(sites.length>1){
        const remove=tag("button","×","remove");
        attr(remove,"aria-label",site.name+" 비교에서 빼기");
        remove.onclick=()=>{view.ids.splice(i,1);render();$("city-cards").querySelector(".empty-city")?.focus({preventScroll:true})};
        c.append(remove);
      }
      frag.append(c);
    }
    row.replaceChildren(frag);
  }
  const mapLink=(site,hour)=>go({id:site.id,hour,metric:view.metric===2?1:view.metric,day:view.day});
  function tables(sites){
    const {day,metric}=view;
    const rows=document.createDocumentFragment(),hourly=document.createDocumentFragment();
    const heading=tag("tr"),head=tag("thead"),body=tag("tbody");
    heading.append(tag("th","시각"));head.append(heading);hourly.append(head,body);
    for(const [i,site] of sites.entries()){
      const label=tag("th",site.name);label.style.color=swatches[i];heading.append(label);
      const {min,max,mean,count,lowHour,highHour}=stats(site[day],metric);
      const tr=tag("tr"),column=tag("th"),button=tag("button",site.name+" ↗");
      button.style.color=swatches[i];button.onclick=()=>mapLink(site,view.hour);column.append(button);tr.append(column);
      for(const [v,h] of [[min,lowHour],[max,highHour]]){
        const td=tag("td"),show=tag("button",formatted(v,metric));
        if(h>=0){show.append(tag("small",time(h)));show.onclick=()=>step(h)}
        td.append(show);tr.append(td);
      }
      tr.append(tag("td",formatted(mean,metric)),tag("td",count+"회"));
      rows.append(tr);
    }
    $("stats").tBodies[0].replaceChildren(rows);
    $("range-title").textContent=dayTitle(day)+" "+metricTitle(metric)+" 기록";
    for(let h=0;h<=last;h++){
      const tr=tag("tr"),header=tag("th"),button=tag("button",time(h));
      button.onclick=()=>step(h);header.append(button);tr.append(header);
      for(const s of sites){
        const v=s[day][h]?.[metric];
        tr.append(tag("td",formatted(v,metric)));
      }
      body.append(tr);
    }
    $("readings").replaceChildren(hourly);
  }
  function step(h){
    view.hour=h;
    const sites=getSites();
    changeTime("c",view,last);
    const values=Array.from($("city-cards").querySelectorAll(".city-value"));
    sites.forEach((site,i)=>{
      const v=site[view.day][view.hour]?.[view.metric];
      values[i].textContent=formatted(v,view.metric);
      values[i].setAttribute("aria-label",site.name+" "+formatted(v,view.metric));
    });
    $("between").textContent=recentSpread(sites,view.day,h,view.metric);
    Array.from($("readings").tBodies[0].rows).forEach((row,i)=>row.classList.toggle("chosen-row",i===h));
    plot(sites,view);remember();
  }
  function render(){
    selectButtons("data-cday",view.day);selectButtons("data-cmode",view.metric);
    cards(getSites());tables(getSites());step(view.hour);
  }
  steer("c",last,step);
  document.querySelectorAll("[data-cday]").forEach(el=>el.onclick=()=>{view.day=el.dataset.cday;render()});
  document.querySelectorAll("[data-cmode]").forEach(el=>el.onclick=()=>{view.metric=+el.dataset.cmode;render()});
  $("download-csv").onclick=()=>saveCSV(getSites(),[view.day],"한파-비교-12월"+dayTitle(view.day)+"-"+getSites().map(s=>s.name).join("-"));
  new ResizeObserver(()=>plot(getSites(),view)).observe($("cplot"));
  return {
    open(hash){view=compareFrom(hash,stations,view);render()},
    at(state){
      const ids=[state.id,...view.ids.filter(id=>id!==state.id)].slice(0,4);
      if(ids.length===1)ids.push(state.id===108?100:108);
      return compareHash({...state,ids});
    },
    hash:()=>compareHash(view),
    text:()=>dayTitle(view.day)+" "+time(view.hour)+" · "+getSites().map(s=>s.name).join(" · ")+" "+metricTitle(view.metric)+" 비교"
  };
}
