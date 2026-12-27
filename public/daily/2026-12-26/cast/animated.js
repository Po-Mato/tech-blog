import {strip,width,height,frames,rate} from "./gif.js";
import {bounded,stop} from "./encode.js";

const idle=()=>new Promise(ok=>setTimeout(ok,0));
export async function animated(render,{signal,progress}){
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  function image(seconds){
    render(canvas,seconds);
    return ctx.getImageData(0,0,width,height).data;
  }
  let worker,main;
  const request=(message,transfers=[])=>bounded(new Promise((ok,fail)=>{
    worker.onerror=e=>{e.preventDefault();fail(Error("No GIF worker"))};
    worker.onmessage=e=>{if(e.data)ok(e.data);else fail(Error("GIF worker stopped"))};
    worker.postMessage(message,transfers);
  }),signal);
  try{
    stop(signal);
    const samples=[0,5.8,10.8,14].map(image);
    try{
      worker=new Worker(new URL("./worker.js",import.meta.url),{type:"module"});
      await request({samples});
    }catch{
      stop(signal);worker?.terminate();worker=null;
      main=strip(samples);
    }
    samples.length=0;
    for(let i=0;i<frames;i++){
      stop(signal);
      const pixels=image(i/rate);
      if(main){
        main.append(pixels);
        if(i%3===0)await idle();
      }else await request({pixels},[pixels.buffer]);
      progress((i+1)/(frames+1));
    }
    stop(signal);
    return main?main.finish():await request({finish:true});
  }finally{
    worker?.terminate();canvas.width=canvas.height=1;
  }
}
