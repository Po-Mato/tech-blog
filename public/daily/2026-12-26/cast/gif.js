// GIF89a with a global palette. Transparent pixels keep the last screen.
// Bounding boxes make the still sky and typography free between transitions.
import {palette,tone} from "./palette.js";
import {duration} from "./story.js";

export const width=360,height=640,rate=10,frames=duration*rate;
const little=n=>[n&255,n>>8];
const literal=s=>Array.from(s,x=>x.charCodeAt(0));
function compressor(){
  const dictionary=new Uint16Array(1<<20);
  const used=new Uint32Array(4096);
  const bytes=new Uint8Array(width*height*2);
  return (indexed,left,top,right,bottom)=>{
    let sz=9,free=258;
    const code=256;
    let pending=0,bits=0,n=0;
    function write(value){
      pending|=value<<bits;bits+=sz;
      while(bits>=8){
        bytes[n++]=pending&255;
        pending>>>=8;bits-=8;
      }
    }
    function clear(){
      for(let j=258;j<free;j++)dictionary[used[j]]=0;
      sz=9;free=258;
    }
    let head=-1;
    write(code);
    for(let y=top;y<=bottom;y++){
      for(let u=y*width+left,end=y*width+right;u<=end;u++){
        const c=indexed[u];
        if(head<0){head=c;continue}
        const key=(head<<8)|c;
        if(dictionary[key]){head=dictionary[key];continue}
        write(head);
        if(free===1<<sz&&sz<12)sz++;
        if(free===4096){write(code);clear()}
        else{used[free]=key;dictionary[key]=free++}
        head=c;
      }
    }
    write(head);
    if(free===1<<sz&&sz<12)sz++;
    write(257);
    if(bits)bytes[n++]=pending&255;
    clear();
    const packed=new Uint8Array(2+n+Math.ceil(n/255));
    packed[0]=8;
    let k=1;
    for(let i=0;i<n;i+=255){
      const count=Math.min(255,n-i);packed[k++]=count;
      packed.set(bytes.subarray(i,i+count),k);
      k+=count;
    }
    return packed;
  };
}
export function strip(samples){
  const {table,lookup}=palette(samples);
  const text=t=>Uint8Array.from(t);
  const parts=[
    text([...literal("GIF89a"),...little(width),...little(height),247,0,0]),table,
    text([33,255,11,...literal("NETSCAPE2.0"),3,1,0,0,0])
  ];
  const prev=new Uint8Array(width*height),delta=prev.slice(),compress=compressor();
  let n=0;
  function append(data){
    if(data.length!==prev.length*4)throw new Error("Unexpected GIF frame size");
    let x0=width,x1=0,y0=height,y1=0;
    for(let i=0;i<prev.length;i++){
      const v=lookup[tone(data,4*i)];
      if(v===prev[i]){delta[i]=0;continue}
      prev[i]=delta[i]=v;
      const x=i%width,y=(i/width)|0;
      if(x<x0)x0=x;if(x>x1)x1=x;
      if(y<y0)y0=y;y1=y;
    }
    if(y0===height)x0=x1=y0=y1=0;
    parts.push(text([33,249,4,5,100/rate,0,0,0,44,...little(x0),...little(y0),
      ...little(x1-x0+1),...little(y1-y0+1),0]),compress(delta,x0,y0,x1,y1));
    n++;
  }
  function finish(){
    if(n!==frames)throw new Error("Incomplete GIF");
    return new Blob([...parts,text([59])],{type:"image/gif"});
  }
  return {append,finish};
}
