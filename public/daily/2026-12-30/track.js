import {runData,nameOf,MARKETS,NAMES} from "./market.js";

export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const STEP=4;
export const LANE=3.6;
export const EDGE=5.55;
export function buildTrack({market,code,mode}) {
  const data=runData(market,code), close=code==="close", yearly=code==="year";
  const n=data.rows.length;
  const length=close?1568:yearly?n*23:code[0]==="q"?n*38:n*62;
  const section=length/n;
  const getRow=z=>clamp(Math.floor(z/section),0,n-1);
  // Spread sharp transitions smoothly; integration is done in road metres.
  const road=[];
  for(let s=0;s<=length+730;s+=STEP){
    const sample=s/section-.5;
    const idx=Math.floor(sample);
    const r=offset=>data.rows[clamp(idx+offset,0,n-1)].rank;
    const alpha=(1-Math.cos((sample-idx)*Math.PI))/2;
    const curve=r(0)*(1-alpha)+r(1)*alpha;
    const ease=clamp((s-16)/50,0,1)*clamp((length+10-s)/70,0,1);
    road.push(ease===0?0:ease*Math.sign(curve)*Math.sqrt(Math.abs(curve)/12)*.00235);
  }
  const bend=s=>road[clamp(Math.round(s/STEP),0,road.length-1)];
  const gates=[], markers=[], hazards=[];
  // Every marked lane has a clear approach. The lead-in and finish are clear too.
  const count=close?n*2:Math.floor((length-80)/(mode==="pro"?86:108));
  let hash=market+data.rows.reduce((v,r)=>((v*31+r.rank+12)>>>0),1230);
  function rand(){hash=(Math.imul(1664525,hash)+1013904223)>>>0;return hash/4294967296}
  for(let i=0;i<count;i++){
    const at=close?(i+1)*(length/(count+1)):105+i*(length-170)/Math.max(1,count-1);
    const row=data.rows[getRow(at)];
    const lane=close?
      (i%2?Math.sign(row.rank):(Math.abs(row.rank)>=6?0:-Math.sign(row.rank))):
      (Math.abs(row.rank)>=3?Math.sign(row.rank):0);
    const gate={at,lane,tag:row.tag};
    gates.push(gate);
    if(i>=1&&(mode==="pro"||i%3!==0)){
      const other=[-1,0,1].filter(l=>l!==lane);
      hazards.push({at,lane:other[Math.floor(rand()*2)],type:rand()<.42?"cone":"barrier"});
    }
  }
  for(let i=0;i<n;i++){
    const row=data.rows[i];
    if(close||(!yearly&&code[0]!=="q"&&i%5===0)||row.price!==null||i===0){
      const at=close?(i+.6)*section:(i+.7)*section;
      if(at<length-60)markers.push({at,label:row.tag,turn:Math.sign(row.rank)});
    }
  }
  markers.push({at:length,label:"FINISH",finish:true});
  return {market,code,mode,close,length,section,data,road,bend,getRow,gates,hazards,markers,
    key:[MARKETS[market],code,mode].join("-"),title:NAMES[market]+" · "+nameOf(code),
    course:MARKETS[market]+" / "+nameOf(code)};
}
// Align the player's gate results with the same interval in both markets.
export function splits(track,log){
  const pair=[0,1].map(i=>runData(i,track.code));
  const monthly=track.code.startsWith("m");
  const prior=pair.map(p=>p.before);
  const parts=new Map();
  track.data.rows.forEach((row,i)=>{
    // A lone last trading day fits inside the clear finish zone. Include it
    // in the preceding group so every displayed split contains gates.
    const group=Math.min(Math.floor(i/5),Math.floor((track.data.rows.length-2)/5));
    const id=track.close?i:monthly?group:row.month;
    if(!parts.has(id))parts.set(id,{id,tag:track.close?row.tag:monthly?row.tag:row.month+"월",start:i,count:0,clears:0,total:0,values:[0,0]});
    const piece=parts.get(id);
    piece.count++;
    for(const [market,data] of pair.entries()){
      const sample=data.rows[i];
      if(monthly){
        piece.values[market]+=Number(sample.rank>0);
      }else if(sample.price!=null){
        piece.values[market]=(sample.price-prior[market])*100/prior[market];
        if(!track.close)prior[market]=sample.price;
      }
    }
  });
  const list=[...parts.values()];
  track.gates.forEach((g,i)=>{
    const row=track.getRow(g.at);
    const piece=list.find(r=>row>=r.start&&row<r.start+r.count);
    piece.total++;
    if(log[i])piece.clears++;
  });
  return {rows:list,monthly,explanation:track.close?"전일 종가 대비 등락률과 내 게이트 통과 수":monthly?"시작일부터 5거래일씩 묶은 상승 일수와 내 게이트 통과 수입니다. 끝에 하루만 남으면 앞 구간에 합칩니다.":"전월 말 대비 등락률과 내 게이트 통과 수"};
}
