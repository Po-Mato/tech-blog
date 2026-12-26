import {rgb} from "./model.js";
import {stats} from "./series.js";
export const weekAt=(sites,records,hour)=>Array.from({length:7},(_,day)=>{
  const temps=sites.map(s=>day<5?records[s.id].past[day*24+hour]:s[day===5?"prev":"now"][hour]?.[0]).filter(v=>v!=null);
  return {day:day+20,count:temps.length,cold:temps.filter(t=>t<0).length};
});
export function heatColor(value,metric){
  if(value==null)return "";
  const color=metric===2?rgb(90-value*1.5):rgb(value);
  return "rgb("+color.join(",")+")";
}
export function matrix(sites,metric,sort){
  if(sort==="name")return sites;
  const rows=sites.map(s=>({item:s,...stats(s.now,metric)}));
  rows.sort(sort==="low"?(a,b)=>(a.min??Infinity)-(b.min??Infinity):(a,b)=>(b.max??-Infinity)-(a.max??-Infinity));
  return rows.map(row=>row.item);
}
export function reportFrom(hash,max){
  const m=/^#report[/]([012])[/](\d{1,2})[/](\d{1,2})[/](low|high|name)$/.exec(hash);
  return m&&+m[2]<=max&&+m[3]<=max?{metric:+m[1],hour:+m[2],week:+m[3],sort:m[4]}:null;
}
export const reportHash=({metric,hour,week,sort})=>"#report/"+[metric,hour,week,sort].join("/");
