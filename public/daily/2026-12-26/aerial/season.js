import {mix,limit,lerp} from "../paint.js";
import {lightAt} from "./view.js";

// Artist's colours and sun direction. They are not observations of light,
// snow cover, vegetation or clouds. Values are display-referred sRGB.
const skies={
  noon:{
    zenith:"#13408c",blue:"#40b7ec",veil:"#e7f5ff",cloud:"#fff9de",cloudShade:"#94c7e5",
    key:"#fff6d7",fill:"#c4d9ff",sun:"#fffac6",haze:"#83badd",
    rock:"#456987",trees:"#175771",grass:"#6d9d9d",valley:"#37587f",shade:"#5686bc",
    snow:"#f2fcff",deep:"#0d4a85",ocean:"#1677aa",coast:"#48c9ce",foam:"#d0ffff",lit:"#a7ffe1"
  },
  dawn:{
    zenith:"#232c68",blue:"#ac8dbd",veil:"#ffc08f",cloud:"#ffecba",cloudShade:"#dc89a8",
    key:"#ffb778",fill:"#9cb8fc",sun:"#fffddd",haze:"#d5999a",
    rock:"#574a78",trees:"#162f61",grass:"#4f7298",valley:"#353e79",shade:"#7089cc",
    snow:"#ffdbb5",deep:"#224179",ocean:"#456ba5",coast:"#6faede",foam:"#ffe1c6",lit:"#ffaf75"
  },
  dark:{
    zenith:"#07112f",blue:"#203667",veil:"#557ba1",cloud:"#799cd0",cloudShade:"#324b81",
    key:"#80c3ff",fill:"#798dcd",sun:"#defbff",haze:"#355584",
    rock:"#273467",trees:"#0c2348",grass:"#32476a",valley:"#1f2b5b",shade:"#263c7d",
    snow:"#99caff",deep:"#041633",ocean:"#123060",coast:"#246493",foam:"#94d9f7",lit:"#ffd478"
  }
};
export const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export function light(plan){
  const {warm,night}=lightAt(plan.hour),theme={};
  for(const k of Object.keys(skies.noon)){
    const day=mix(skies.noon[k],skies.dawn[k],warm);
    theme[k]=mix(day,skies.dark[k],night);
  }
  const swatch=Object.fromEntries(Object.entries(theme).map(([key,value])=>[key,rgb(value)]));
  const angles=[.19,-.44,1.28,-.31,-.22,.71,2.79,-.15,.08,-.31,.80,-.80];
  const angle=angles[plan.index]??(.77*plan.side);
  const rise=lerp(.63,.098,warm)*(1-night)+.13*night;
  const dir=[-Math.sin(angle)*Math.cos(rise),Math.sin(rise),-Math.cos(angle)*Math.cos(rise)];
  const isSea=["deep","islands","volcano"].includes(plan.biome);
  const treeline=plan.biome==="volcano"?.56:plan.biome==="cities"?.88:.67;
  const snowline=limit(treeline-.14*(plan.biome==="ridge")+.04*(isSea),.26,.9);
  return {theme,swatch,dir,rise,warm,night,snowline,angle,isSea};
}
export function sunHint(color){
  const n=color.night,m=color.warm;
  return {key:2.34-m*.18-n*.94,sky:1.88-.43*n,rim:1.1+.5*m+.75*n};
}
