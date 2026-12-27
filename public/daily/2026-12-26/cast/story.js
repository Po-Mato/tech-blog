import {kind,display,windName,time,difference,observation,fragment} from "../model.js";

// All temperatures are integer tenths. The four shots are *about* the same
// clock hour, except for the explicitly day-wide third shot.
export const second=4,stops=["고른 시각","전날과 비교","가장 추운 시각","전국에서"],duration=stops.length*second;
export const trains=["동백","청록","남빛"];
export const where=seconds=>Math.min(stops.length-1,Math.max(0,Math.floor(seconds/second)));
export const tag=({id,hour,metric,train,music})=>music?"#cast/music/"+id+"/"+train:"#cast/"+[id,hour,metric,train].join("/");
export const value=n=>n==null?"관측 없음":display(n,"°C");
export const stamp=h=>String(h).padStart(2,"0")+"시";
export const phrase=(n,prefix="")=>n==null?"비교할 수 없어요":n===0?"변화 없음":prefix+value(Math.abs(n))+(n<0?" 하락":" 상승");
export function read(hash,all,at={id:100,hour:7,metric:1}){
  const song=/^#cast[/]music[/](\d{2,3})[/]([012])$/.exec(hash);
  if(song&&all.some(s=>s.id===+song[1]))return {id:+song[1],hour:7,metric:0,train:+song[2],music:true};
  const p=/^#cast[/](\d{2,3})[/]([01]?\d|2[0-3])(?:[/]([01])(?:[/]([012]))?)?$/.exec(hash);
  if(p&&all.some(s=>s.id===+p[1]))return {id:+p[1],hour:+p[2],metric:+(p[3]??1),train:+(p[4]??0)};
  return {id:at.id,hour:at.hour,metric:at.metric,train:0};
}
export function readings(all,spec){
  const {id,hour,metric}=spec;
  const site=all.find(s=>s.id===id),name=site.name,label=kind(metric),other=kind(1-metric);
  const series=site.now.map(row=>row?.[metric]??null);
  const known=series.filter(n=>n!=null);
  const low=known.length?Math.min(...known):null,high=known.length?Math.max(...known):null;
  const hours=n=>n==null?[]:series.flatMap((t,i)=>t===n?[i]:[]);
  const lows=hours(low),highs=hours(high);
  const current=series[hour],before=site.prev[hour]?.[metric]??null;
  const row=site.now[hour],extra=row?.[1-metric]??null;
  const speed=row?.[2]??null,dir=row?.[3]??null;
  const delta=difference(site,hour,metric);
  const points=all.map(s=>({site:s,v:s.now[hour]?.[metric]??null})).filter(x=>x.v!=null);
  const place=current==null?null:points.filter(x=>x.v<current).length+1;
  const peers=points.filter(x=>x.v===current).length;
  const n=points.length,frozen=points.filter(x=>x.v<0).length;
  const observed=known.length,below=known.filter(v=>v<0).length;
  const wind=speed==null?"바람 관측 없음":(windName(dir)||"풍속")+" "+display(speed," m/s");
  const rank=place==null?"순위 없음":(peers>1?"공동 ":"")+place+"위";
  const notes=[
    [stamp(hour)+"의 "+name,label+" "+value(current),other+" "+value(extra)+" · "+wind],
    ["전날 "+stamp(hour)+" 대비",phrase(delta),"25일 "+value(before)+" · 26일 "+value(current)],
    ["26일 정시 "+observed+"회",label+" 최저 "+value(low),lows.length?lows.map(stamp).join(" · ")+"에 가장 낮았어요.":"기록이 없어요."],
    ["전국 "+n+"곳의 "+stamp(hour),place==null?label+" 순위 없음":label+" 낮은 순 "+rank,place==null?"관측값이 없어 순위에서 제외했어요.":peers>1?"같은 값이 "+peers+"곳이에요.":place===1?"전국에서 가장 낮았어요.":"더 낮은 곳은 "+(place-1)+"곳이에요."]
  ];
  return {...spec,name,label,other,site,series,low,high,lows,highs,current,before,extra,delta,speed,dir,wind,points,place,peers,n,rank,observed,below,frozen,notes};
}
export const describe=s=>s.music?s.name+" 기온 오르골 · 12월 25일과 26일, 0시부터 23시까지":s.name+" · 12월 26일 "+stamp(s.hour)+" "+s.label+" "+value(s.current)+(s.delta==null?"":" · 전날 대비 "+phrase(s.delta));
export const mapLink=(s,h=s.hour,metric=s.metric)=>fragment({id:s.id,day:"now",hour:h,metric});
export const source=(date,hour)=>observation("now",hour).replace("2026.12.26.","2026.12."+date+".");
export function week(site,entry){
  return Array.from({length:7},(_,i)=>{
    const values=i<5?entry.past.slice(i*24,(i+1)*24):site[i===5?"prev":"now"].map(r=>r?.[0]??null);
    const known=values.filter(t=>t!=null);
    return {day:20+i,values,n:known.length,low:known.length?Math.min(...known):null,high:known.length?Math.max(...known):null};
  });
}
export function dayLine(data,hour){
  const list=data.map(r=>r.values[hour]),now=list.at(-1),valid=list.filter(n=>n!=null);
  if(now==null)return "26일 "+stamp(hour)+"에는 기온 기록이 없어요.";
  if(valid.length===1)return "이 시각에는 26일 기온만 남아 있어요.";
  const n=valid.filter(v=>v<now).length+1,tied=valid.filter(v=>v===now).length>1;
  const base="26일 "+time(hour)+" 기온은 "+valid.length+"일 중 ";
  if(n===1)return base+(tied?"최저 기온과 같았어요.":"가장 낮았어요.");
  return base+(tied?"공동 ":"")+["","","두","세","네","다섯","여섯","일곱"][n]+" 번째로 낮았어요.";
}

export function nationwide(stations,archive){
  const weeks=stations.map(s=>week(s,archive[s.id]));
  return Array.from({length:24},(_,hour)=>{
    const marks=[];
    let complete=0,lower=0,tied=0;
    for(const days of weeks){
      const list=days.map(d=>d.values[hour]);
      if(list.some(v=>v==null)){marks.push("missing");continue}
      complete++;
      const prior=Math.min(...list.slice(0,6));
      marks.push(list[6]<prior?"low":list[6]===prior?"tie":"above");
      if(list[6]<prior)lower++;
      if(list[6]===prior)tied++;
    }
    return {hour,complete,lower,tied,marks};
  });
}
