import {count,fps,scoreTrack,mp4} from "./movie.js";

export const songURL=new URL("../art/cast-train.m4a",import.meta.url).href;
const idle=()=>new Promise(ok=>setTimeout(ok,0));
export function stop(signal){
  if(signal.aborted)throw new DOMException("Cancelled","AbortError");
}
export function bounded(operation,signal,ms=16000){
  stop(signal);
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>done(reject,new Error("Encoding paused")),ms);
    const onabort=()=>done(reject,new DOMException("Cancelled","AbortError"));
    signal.addEventListener("abort",onabort,{once:true});
    function done(f,value){clearTimeout(timer);signal.removeEventListener("abort",onabort);f(value)}
    Promise.resolve(operation).then(value=>done(resolve,value),error=>done(reject,error));
  });
}
const config=(width,height)=>({width,height,codec:width>720?"avc1.420028":"avc1.42001f",avc:{format:"avc"},
  framerate:fps,bitrate:width>720?8400000:4200000,latencyMode:"quality"});
export async function mp4Available(w=720,h=1280){
  if(!globalThis.VideoEncoder||!globalThis.VideoFrame)return false;
  try{return (await VideoEncoder.isConfigSupported(config(w,h))).supported}catch{return false}
}
async function soundtrack(signal,score){
  const r=await bounded(fetch(score,{signal,redirect:"error"}),signal);
  if(!r.ok)throw Error("No score");
  return scoreTrack(await bounded(r.arrayBuffer(),signal));
}
const stamp=i=>Math.round(i*1000000/fps);

export async function movie(render,{width=720,sound=true,signal,progress,music=songURL}){
  const height=width*16/9;
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const video={width,height,samples:[],keyframes:[],description:null};
  let failed;
  const audio=sound?await soundtrack(signal,music):null;
  const encoder=new VideoEncoder({
    output(chunk,metadata){
      if(failed||signal.aborted)return;
      const i=video.samples.length;
      if(Math.abs(chunk.timestamp-stamp(i))>500){
        failed=new Error("Reordered or missing frame");return;
      }
      const bytes=metadata?.decoderConfig?.description;
      if(bytes){
        const header=new Uint8Array(bytes);
        if(video.description&&(header.length!==video.description.length||header.some((v,k)=>v!==video.description[k]))){
          failed=new Error("Unstable AVC configuration");return;
        }
        video.description=header.slice();
      }
      if(chunk.type==="key")video.keyframes.push(i+1);
      const body=new Uint8Array(chunk.byteLength);
      chunk.copyTo(body);video.samples.push(body);
    },
    error(e){failed=e}
  });
  try{
    encoder.configure(config(width,height));
    let then=performance.now();
    for(let i=0;i<count;i++){
      stop(signal);
      if(failed)throw failed;
      render(canvas,i/fps);
      const frame=new VideoFrame(canvas,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i),alpha:"discard"});
      try{encoder.encode(frame,{keyFrame:i%(fps*2)===0})}finally{frame.close()}
      if(encoder.encodeQueueSize>=7){
        // Keep only a few surfaces alive on memory constrained phones.
        await bounded(new Promise(ok=>encoder.addEventListener("dequeue",ok,{once:true})),signal);
      }
      if(performance.now()-then>28||i===count-1){
        progress((i+1)/(count+2));
        await idle();then=performance.now();
      }
    }
    await bounded(encoder.flush(),signal);
    if(failed)throw failed;
    stop(signal);
    return mp4(video,audio);
  }finally{
    if(encoder.state!=="closed")encoder.close();
    canvas.width=canvas.height=1;
  }
}
