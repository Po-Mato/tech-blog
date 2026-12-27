// C major pentatonic. Use floor so the boundary between -0.1°C and 0°C is audible.
// One quarter per hour, two consecutive eighths for the two days.
export const pulse=2/3;
export const days=["prev","now"];
const intervals=[0,2,4,7,9];
export const pitch=v=>{
  if(v==null)return null;
  const step=Math.floor(v/20),octave=Math.floor(step/5);
  return 72+12*octave+intervals[step-5*octave];
};
export const noteName=m=>m==null?"쉼":["도","","레","","미","","","솔","","라","",""][m%12]+(Math.floor(m/12)-1);
export const timing=(h,d)=>(h*2+d)/3;
export const cell=t=>Math.min(47,Math.max(0,Math.floor(t*3+.000001)));
export const atTime=t=>cell(t)>>1;
export function score(site){
  return Array.from({length:48},(_,i)=>{
    const hour=i>>1,part=i%2;
    const temperature=site[days[part]][hour]?.[0]??null;
    return {hour,part,temperature,key:pitch(temperature),start:timing(hour,part)};
  });
}
export function melody(id){
  return new URL("../art/box-"+id+".m4a",import.meta.url).href;
}
const label=text=>Array.from(new TextEncoder().encode(text));
const num=n=>[n>>>24,n>>>16,n>>>8,n].map(t=>t&255);
function delta(ticks){
  const bytes=[ticks&127];
  for(let n=ticks>>>7;n>0;n>>>=7)bytes.unshift(128|(n&127));
  return bytes;
}
const quarter=480,end=24*quarter;
function track(name,events){
  const b=label(name),data=[0,255,3,...delta(b.length),...b];
  let last=0;
  for(const [at,...bytes] of events){
    data.push(...delta(at-last),...bytes);
    last=at;
  }
  data.push(...delta(end-last),255,47,0);
  return [...label("MTrk"),...num(data.length),...data];
}
// Type 1 with a tempo track and two independently editable performances.
// No external MIDI devices, browser permissions or SysEx.
export function midi(site){
  const header=[...label("MThd"),...num(6),0,1,0,3,quarter>>>8,quarter&255];
  const tempo=track("Coldmap "+site.id,[
    [0,255,81,3,...num(666667).slice(1)],
    [0,255,88,4,6,2,24,8]
  ]);
  const voices=days.map((_,i)=>{
    const events=[[0,192+i,i?10:12],[0,176+i,10,i?90:38],[0,176+i,7,98]];
    for(const {hour,part,key} of score(site)){
      if(key==null||part!==i)continue;
      const at=quarter*hour+part*quarter/2;
      events.push([at,144+i,key,hour%6===0?96:82],[at+211,128+i,key,0]);
    }
    return track(site.name+" 2026-12-"+(25+i),events);
  });
  return Uint8Array.from([...header,...tempo,...voices.flat()]);
}
