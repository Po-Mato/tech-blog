import {dayTitle,display,time,windName,windVector} from "../model.js";
import {mix,limit,lerp} from "../paint.js";
import {lightAt} from "../aerial/view.js";

export const sites=["field","flight","tower","studio","hangar","post","power"];
export const focusName={field:"기지 전경",flight:"활주로",tower:"관제탑",studio:"사진관",hangar:"격납고",post:"탐사 우체국",power:"기상 관측소"};
export const baseLink=({id,day,hour,zone="field"})=>"#base/"+id+"/"+(day==="prev"?25:26)+"/"+hour+(zone==="field"?"":"/"+zone);
export function entry(hash,stations,initial){
  const hit=/^#base\/(\d{2,3})\/(25|26)\/(\d{1,2})(?:\/([a-z]+))?$/.exec(hash);
  if(!hit||!stations.some(s=>s.id===+hit[1])||+hit[3]>23||hit[4]&&!sites.includes(hit[4])){
    const {id,day,hour}=initial;
    return {id,day,hour,zone:"field"};
  }
  return {id:+hit[1],day:hit[2]==="25"?"prev":"now",hour:+hit[3],zone:hit[4]||"field"};
}
export const deg=n=>n==null?"기록 없음":display(n,"°C");
export function reading(stations,{id,day,hour}){
  const s=stations.find(item=>item.id===id),row=s[day][hour];
  const [air=null,feel=null,speed=null,direction=null]=row||[];
  const [east,south]=windVector(direction);
  const force=speed!=null&&direction!=null&&direction!==16?speed/10:0;
  const bearing=force?Math.atan2(east,south):0;
  const prev=day==="now"?"prev":"now";
  const other=s[prev][hour]?.[1]??null;
  const diff=other==null||feel==null?null:feel-other;
  const wind=speed==null||direction==null?"기록 없음":windName(direction)+" "+display(speed," m/s");
  return {id,day,hour,place:s.name,air,feel,speed,direction,force,bearing,diff,other,wind,
    otherDay:dayTitle(prev),east,south,label:s.name+" · "+dayTitle(day)+" "+time(hour)};
}

// Painted stage light for the model, not a reconstruction of local light.
export function sky(at){
  const {hour,force}=at;
  const {warm,night}=lightAt(hour);
  const tone=(day,sunset,blue)=>mix(mix(day,sunset,warm),blue,night);
  const azimuth=lerp(1.8,-1.9,limit((hour-6)/12));
  const angle=lerp(azimuth,-1.2,night);
  const rise=.92-.41*warm-.25*night;
  const dir=[Math.sin(angle)*Math.cos(rise),Math.sin(rise),Math.cos(angle)*Math.cos(rise)];
  const strength=limit(force/17);
  const key=tone("#fff8db","#ffb86d","#9fcfff");
  const fill=tone("#e4f2ff","#c6deff","#7c95ff");
  const bottom=tone("#c3daff","#aea7e1","#385da7");
  const rim=tone("#d8ffff","#ffe2c5","#b3e5ff");
  const field=tone("#72bcda","#947cb9","#143c6b");
  const deep=tone("#2868ad","#4b5890","#071d40");
  const edge=tone("#b3e6f1","#ffbe83","#4599a8");
  const rgb=k=>[1,3,5].map(i=>parseInt(k.slice(i,i+2),16)/255);
  return {...at,warm,night,strength,dir,key,fill,bottom,rim,deep,field,edge,
    swatch:{haze:rgb(field),key:rgb(key)}};
}
