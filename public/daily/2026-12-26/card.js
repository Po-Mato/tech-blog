import {QrCode} from "./qr.js";
import {CANONICAL} from "./model.js";
import {draw,canvasFor} from "./paint.js";

// The encoded link always points to this work and contains only the current public settings.
export function card(width=1080,height=1350){
  const ctx=canvasFor(width,height);
  const d=draw(ctx);
  function text(value,x,y,size,options={}){
    const {align="left",color="#f8fcff",weight=660,mono=false,width:space=width-2*x}=options;
    ctx.save();
    ctx.font=(mono?"500 ":weight+" ")+size+"px "+(mono?"Meter,monospace":"Frost,sans-serif");
    ctx.letterSpacing=(mono?0:-size*.029)+"px";
    ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="alphabetic";
    if(space>0)ctx.fillText(value,x,y,space);else ctx.fillText(value,x,y);
    ctx.restore();
  }
  function qr(hash,cx,cy,area){
    if(!/^#[0-9a-z/-]{1,94}$/.test(hash))throw new Error("Unsupported card parameters");
    const symbol=QrCode.encodeText(CANONICAL+hash,QrCode.Ecc.QUARTILE);
    const n=symbol.size,scale=Math.floor(area/(n+8));
    if(scale<3)throw new Error("QR is too small");
    const x0=Math.round(cx-n*scale/2),y0=Math.round(cy-n*scale/2);
    d.round(cx-area/2,cy-area/2,area,area,14,"#ffffff");
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      if(symbol.getModule(x,y))d.box(x0+x*scale,y0+y*scale,scale,scale,"#071a32");
    }
  }
  async function png(name,encode){
    const prepared=typeof encode==="function"?await encode(ctx.canvas):null;
    const blob=prepared||await new Promise((resolve,reject)=>ctx.canvas.toBlob(b=>b?resolve(b):reject(new Error("PNG generation")),"image/png"));
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;link.download=name+".png";
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  return {...d,text,qr,png};
}
