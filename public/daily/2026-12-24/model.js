export const places=[
  {id:"gate",name:"광화문",english:"GWANGHWAMUN",scene:"광화문과 새하얀 기와지붕",angle:-.37,sky:["#102445","#1a426a","#5382a0","#fac597"]},
  {id:"church",name:"명동",english:"MYEONGDONG",scene:"명동성당과 종탑의 불빛",angle:-.19,sky:["#24163e","#432856","#a65b77","#ffb572"]},
  {id:"star",name:"잠실",english:"JAMSIL",scene:"잠실의 높은 타워와 관람차",angle:-.034,sky:["#0d2343","#125366","#359f98","#efc584"]}
];
export const lines=[
  "올겨울 가장 따뜻한 순간이\n너에게 닿기를 바라.",
  "눈이 오지 않아도 괜찮아.\n너에게 내릴 눈은 내가 준비했어!",
  "바쁜 한 해, 정말 고생 많았어.\n오늘만큼은 느긋하고 포근하게.",
  "올해도 곁에 있어 줘서 고마워.\n우리 내년에도 자주 웃자.",
  "반짝이는 거리의 불빛만큼\n네 하루가 환하게 빛나길.",
  "조금 멀리 있어도 마음은 가까이.\n메리 크리스마스!",
  "올 한 해 보내주신 따뜻한 마음에\n감사드립니다. 행복한 성탄 되세요.",
  "네가 있는 그곳에\n작은 겨울을 보낼게."
];
export const limit={message:80,from:12,rows:4};
export const url="https://po-mato.github.io/daily/2026-12-24/";
const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter("ko",{granularity:"grapheme"}):null;
export function letters(s){
  return segmenter?Array.from(segmenter.segment(s),x=>x.segment):Array.from(s);
}
export function clean(s){
  return s.normalize("NFC").replace(/\r\n?|[\u2028\u2029]/g,"\n").replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,"").trim();
}
export function validated(card){
  if(!card||!places.some(p=>p.id===card.place)||typeof card.message!=="string" || typeof card.from!=="string")return null;
  const message=clean(card.message),from=clean(card.from);
  if(!message.replace(/[\s\u200b-\u200f\u2060\ufe0f]/g,"")||message.length>500||from.length>84||from.includes("\n")||message.split("\n").length>limit.rows||
    letters(message).length>limit.message||letters(from).length>limit.from)return null;
  return {place:card.place,message,from};
}
// No network storage. Only the card fields are serialized into a URL fragment.
export function encode(card){
  const c=validated(card);
  if(!c)throw new Error("Check card length");
  const bytes=new TextEncoder().encode(JSON.stringify([c.place,c.message,c.from]));
  return "#post="+btoa(String.fromCharCode(...bytes)).replaceAll("/","_").replaceAll("+","-").replace(/=+$/,"");
}
export function decode(hash){
  if(!/^#post=[\w-]{5,2600}$/.test(hash))return null;
  try{
    const data=atob(hash.slice(6).replaceAll("_","/").replaceAll("-","+"));
    const raw=new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(data,a=>a.charCodeAt(0)));
    const arr=JSON.parse(raw);
    return Array.isArray(arr)&&arr.length===3?validated({place:arr[0],message:arr[1],from:arr[2]}):null;
  }catch{return null}
}
export function wrapped(message,measure,max){
  return message.split("\n").flatMap(line=>{
    const rows=[];let current="";
    for(const glyph of letters(line)){
      if(current&&measure(current+glyph)>max){
        const space=current.lastIndexOf(" ");
        if(space>current.length*.58){rows.push(current.slice(0,space));current=current.slice(space+1);}
        else {rows.push(current);current="";}
      }
      current+=glyph;
    }
    rows.push(current);
    return rows;
  });
}
export function randomSeries(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
