import {DATES,YEAR} from "./season.js";

// Point values in hundredths. Each row is a reported observation, not a tick feed.
export const MARKETS = ["KOSPI","KOSDAQ"];
export const NAMES = ["코스피","코스닥"];
export const SOURCES=[
 ["연합뉴스", "https://www.yna.co.kr/view/AKR20261230035700008"],
 ["머니투데이", "https://www.mt.co.kr/stock/2026/12/30/2026123009150883398"],
 ["연합뉴스", "https://www.yna.co.kr/view/AKR20261230035751008"],
 ["연합뉴스", "https://www.yna.co.kr/view/AKR20261230082700008"],
 ["뉴스1", "https://www.news1.kr/finance/market-exr/6403081"],
 ["연합인포맥스", "https://news.einfomax.co.kr/news/articleView.html?idxno=4451949"]
];
export const PREVIOUS=[523844,76180];
export const DAY=[
 ["09:00",516062,75884,2,"두 지수 모두 하락 출발"],
 ["09:02",516405,76010,0,"두 지수 모두 시가 위로"],
 ["09:04",516299,76213,1,"코스닥이 전날 종가를 넘어섰습니다"],
 ["09:23",515358,76976,2,"두 시장의 방향이 갈렸습니다"],
 ["11:06",515628,76964,3,"코스피는 전날보다 1.57% 하락"],
 ["13:26",514991,77132,4,"코스닥이 770선을 넘어섰습니다"],
 ["15:30",517780,77911,5,"코스피 하락, 코스닥 상승 마감"]
];
export const POINTS=MARKETS.map((_,i)=>DAY.map(d=>d[i+1]));
export const PRICE=POINTS.map(s=>s.at(-1));
export const pct=(before,after)=>(after-before)*100/before;
export const fix=v=>(v/100).toLocaleString("ko-KR",{minimumFractionDigits:2,maximumFractionDigits:2});
export const sign=v=>(v<0?"−":v>0?"+":"")+Math.abs(v).toFixed(2)+"%";
export const dateName=d=>d.slice(0,2)+"."+d.slice(2);
export const months=Array.from({length:12},(_,i)=>i+1);
export const codes=["close","year",...["q1","q2","q3","q4"],...months.map(m=>"m"+m)];
export function nameOf(code) {
  if(code==="close")return "폐장일";
  if(code==="year")return "연간";
  return code.slice(1)+(code[0]==="m"?"월":"분기");
}
export function readRoute(hash) {
  const match=/^#race\/(kospi|kosdaq)\/(close|year|q[1-4]|m(?:[1-9]|1[012]))(?:\/(tour|pro))?$/.exec(hash);
  if(!match)return null;
  return {market:match[1]==="kospi"?0:1,code:match[2],mode:match[3]||"tour"};
}
export const routeFor=({market,code,mode})=>"#race/"+MARKETS[market].toLowerCase()+"/"+code+"/"+mode;
export function runData(market,code) {
  const {monthly,turns}=YEAR[MARKETS[market]];
  if(code==="close"){
    const values=POINTS[market],before=PREVIOUS[market];
    return {before,end:PRICE[market],label:"12월 30일",rows:values.map((price,i)=>{
      const step=pct(i?values[i-1]:before,price);
      return {tag:DAY[i][0],price,rank:Math.sign(step)*Math.min(12,Math.max(1,Math.round(Math.abs(step)*12))),month:12};
    })};
  }
  const step=code==="year"?12:code[0]==="q"?3:1;
  const first=code==="year"?0:(Number(code.slice(1))-1)*step;
  const rows=[];
  DATES.forEach((d,i)=>{
    const month=Number(d.slice(0,2));
    if(month<=first||month>first+step)return;
    const last=month!==Number(DATES[i+1]?.slice(0,2));
    rows.push({tag:dateName(d),month,rank:turns[i],price:last?monthly[month]:null});
  });
  return {before:monthly[first],end:monthly[first+step],rows,label:rows[0].tag+" – "+rows.at(-1).tag};
}
export function observations(span,market){
  const {monthly}=YEAR[MARKETS[market]];
  if(span==="close")return DAY.map(([tag,a,b,source,note],i)=>({
    tag,value:market?b:a,before:PREVIOUS[market],prior:i?POINTS[market][i-1]:PREVIOUS[market],source:SOURCES[source],note,code:"close"}));
  return months.map(m=>{
    const rows=runData(market,"m"+m).rows;
    const rank=rows.reduce((total,row)=>total+(row.rank>0?1:0),0);
    return {tag:rows.at(-1).tag,value:monthly[m],before:monthly[0],prior:monthly[m-1],code:"m"+m,
      note:rows.length+"거래일 중 "+rank+"일 상승",source:["네이버페이 증권","https://stock.naver.com/domestic/index/"+MARKETS[market]+"/price"]};
  });
}
