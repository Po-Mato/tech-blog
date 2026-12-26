// The hangar uses the same validated plans as the tower. Only the choice
// of aircraft is stored here. No extra progress flags or flight modifiers.
import {campaign} from "./tower/game.js";
import {createLog} from "./tower/log.js";

export const models=[
  {
    key:"first", name:"첫빛", kind:"쌍발 관측기", mission:1,
    kit:"쌍발 프로펠러", note:"양쪽 프로펠러가 서로 반대로 돌아요. 넓은 유리 조종석과 날개 위 눈꽃이 비행대의 첫 표식이에요."
  },
  {
    key:"snow", name:"설피", kind:"스키 복엽기", mission:5,
    kit:"설상 착륙대", note:"두 층의 날개를 가느다란 버팀대로 잇고 발밑에는 휜 스키를 달았어요. 눈 덮인 산마루를 누비는 관측기예요."
  },
  {
    key:"sea", name:"너울", kind:"해상 비행정", mission:9,
    kit:"날개 아래 부표", note:"배처럼 뾰족한 바닥과 좌우 부표가 물에 닿아요. 엔진은 물보라를 피할 수 있게 높은 날개 위에 얹었어요."
  },
  {
    key:"radar", name:"솔개", kind:"레이더 관측기", mission:3,
    kit:"회전식 레이더", note:"두 꼬리 사이에 둥근 관측 접시가 돌아요. 가늘게 뻗은 주날개와 한 줄로 이어진 꼬리날개를 찾아보세요."
  },
  {
    key:"aurora", name:"극광", kind:"쌍환 실험기", mission:11,
    kit:"고리형 추진기", note:"날개 양끝의 고리 안에서 날이 돌아요. 뒤로 쓸린 날개와 두 줄의 불빛이 먼바다 위에서도 길을 밝혀요."
  }
];
export const hangarLink=index=>"#flight/hangar/"+index;
export function readHangar(hash){
  const entry=typeof hash==="string"&&/^#flight\/hangar\/([0-4])$/.exec(hash);
  return entry?Number(entry[1]):null;
}
export function access(records,index){
  if(!Number.isInteger(index)||!models[index])return null;
  if(index===0)return {open:true,completed:[],missing:[]};
  const completed=[],missing=[];
  for(let n=(index-1)*6+1;n<=index*6;n++){
    const done=[26,25].some(day=>records[n+"/"+day]?.grade>0);
    (done?completed:missing).push(n);
  }
  return {open:!missing.length,completed,missing};
}
export const HULL="coldmap.hull.26.v1";
const shelves=new WeakMap();
export function fleet(stations,storage=()=>globalThis.localStorage){
  if(shelves.has(stations))return shelves.get(stations);
  const get=campaign(stations),log=createLog(get,storage);
  const status=index=>access(log.data.records,index);
  let index=0,stored=true;
  function refresh(){
    log.refresh();
    try{
      const value=storage().getItem(HULL);
      const saved=/^[0-4]$/.test(value)?Number(value):0;
      if(stored)index=status(saved).open?saved:0;
    }catch{stored=false}
    if(!status(index).open)index=0;
    return index;
  }
  function select(next){
    if(!status(next)?.open)return false;
    index=next;
    try{storage().setItem(HULL,String(index));stored=true}catch{stored=false}
    return true;
  }
  refresh();
  const service={log,get,status,refresh,select,active:()=>index,stored:()=>stored};
  shelves.set(stations,service);
  return service;
}
