import {display,time,windName,kind} from "./model.js";

export const $=id=>document.getElementById(id);
export const metricTitle=m=>m===2?"풍속":kind(m);
export const unit=m=>m===2?"m/s":"°C";
export const formatted=(v,m)=>display(v,unit(m));
export const dateLabel=day=>day==="prev"?"25":"26";
export const swatches=["#77f2ff","#ffdf79","#ff9fc9","#8bf0ad"];
export function stats(rows,metric){
  const series=rows.map(row=>row?.[metric]??null);
  const samples=series.filter(n=>n!=null);
  if(!samples.length)return {min:null,max:null,mean:null,count:0,lowHour:-1,highHour:-1};
  const min=Math.min(...samples),max=Math.max(...samples),mean=samples.reduce((a,b)=>a+b,0)/samples.length;
  return {min,max,lowHour:series.indexOf(min),highHour:series.indexOf(max),
    mean:Math.sign(mean)*Math.round(Math.abs(mean)),count:samples.length};
}
export function recentSpread(items,day,hour,metric){
  const sorted=items.map(item=>[item.name,item[day][hour]?.[metric]]).filter(row=>row[1]!=null).sort((a,b)=>a[1]-b[1]);
  if(!sorted.length)return "이 시각의 관측 기록이 없습니다.";
  const [lo,low]=sorted[0],[hi,high]=sorted.at(-1);
  if(sorted.length===1)return lo+"의 "+metricTitle(metric)+" 기록만 있습니다.";
  if(low===high)return "선택한 지점의 기록이 같습니다.";
  const diff=formatted(high-low,metric);
  return lo+" · "+hi+"  "+metricTitle(metric)+" 차이 "+diff;
}
export function csv(stations,days=["now"]){
  const rows=[["날짜","시각(KST)","지점번호","지점","기온(°C)","체감온도(°C)","풍속(m/s)","풍향","자료"]];
  const real=n=>n==null?"":(n/10).toFixed(1);
  for(const day of days)for(const item of stations)item[day].forEach((row,hour)=>{
    rows.push(["2026-12-"+dateLabel(day),time(hour),item.id,item.name,
      real(row?.[0]),real(row?.[1]),real(row?.[2]),windName(row?.[3]),"기상청 도시별 관측"]);
  });
  return "\uFEFF"+rows.map(r=>r.join(",")).join("\r\n")+"\r\n";
}
export function saveCSV(stations,days,name){
  const b=new Blob([csv(stations,days)],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(b),a=document.createElement("a");
  a.href=url;a.download=name+".csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export function tag(tagName,text,cls){
  const e=document.createElement(tagName);
  if(text!=null)e.textContent=text;
  if(cls)e.className=cls;
  return e;
}
export function selectButtons(attr,val){
  document.querySelectorAll("["+attr+"]").forEach(el=>el.setAttribute("aria-pressed",String(el.getAttribute(attr)===String(val))));
}
export function changeTime(prefix,state,max){
  $(prefix+"time").textContent=time(state.hour);
  $(prefix+"slider").value=state.hour;$(prefix+"slider").max=max;
  $(prefix+"slider").setAttribute("aria-valuetext",time(state.hour));
  $(prefix+"-prev").disabled=state.hour===0;$(prefix+"-next").disabled=state.hour===max;
}
export function steer(prefix,last,change){
  const input=$(prefix+"slider");
  input.oninput=()=>change(+input.value);
  $(prefix+"-prev").onclick=()=>change(Math.max(0,+input.value-1));
  $(prefix+"-next").onclick=()=>change(Math.min(last,+input.value+1));
}
export function pickGroup(raw,all,fallback){
  const valid=raw.filter(id=>Number.isInteger(id)&&all.some(s=>s.id===id));
  return valid.length?Array.from(new Set(valid)).slice(0,4):[...fallback];
}
export function compareFrom(hash,stations,options){
  const parts=/^#compare[/](25|26)[/]([0-2])[/](\d{1,2})[/]([0-9,]{2,15})$/.exec(hash);
  if(!parts||+parts[3]>=stations[0].now.length)return {...options,ids:options.ids.slice()};
  return {day:parts[1]==="25"?"prev":"now",metric:+parts[2],hour:+parts[3],ids:pickGroup(parts[4].split(",").map(Number),stations,options.ids)};
}
export const compareHash=({day,metric,hour,ids})=>"#compare/"+[dateLabel(day),metric,hour,ids.join(",")].join("/");
