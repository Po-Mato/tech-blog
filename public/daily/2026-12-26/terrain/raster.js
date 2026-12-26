// NOAA NCEI, ETOPO 2022 · https://doi.org/10.25921/fd45-gt74
// Samples refer to pixel centres, heights in metres. Land and sea floor
// share the same vertical datum. This is an illustration, not a survey.
const width=600,height=540,west=124,north=39.25,cols=3,rows=3,res=240;
export const tiles=Array.from({length:rows*cols},(_,id)=>({
  id,w:width,h:height,rate:res,west:west+(id%cols)*width/res,north:north-Math.floor(id/cols)*height/res
}));
export const overview={id:9,w:840,h:660,west:121,north:41,rate:60};
export const blocks=[...tiles,overview];
const filename=id=>"profile-"+id+".bin";
export const fileNames=blocks.map(b=>filename(b.id));
export const predictor=(a,b,c)=>c>=Math.max(a,b)?Math.min(a,b):c<=Math.min(a,b)?Math.max(a,b):a+b-c;
export function decode(bytes,block){
  const {w,h}=block,pixels=w*h;
  if(bytes.length!==pixels*2)throw new RangeError("Unexpected height data length");
  const samples=new Int16Array(pixels);
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
    const prediction=y?(x?predictor(samples[k-1],samples[k-w],samples[k-w-1]):samples[k-w]):(x?samples[k-1]:0);
    const code=(bytes[pixels+k]<<8)|bytes[k];
    const value=prediction+((code>>1)^-(code&1));
    if(value< -11500||value>9000)throw new RangeError("Invalid height");
    samples[k]=value;
  }
  return samples;
}
// Bounding the four edges with short arcs needs less than a pixel
// of padding. The extra margin includes neighbours used by interpolation.
export function coverage(tr){
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  function add({lat,lon}){
    left=Math.min(left,lon);right=Math.max(right,lon);
    top=Math.max(top,lat);bottom=Math.min(bottom,lat);
  }
  for(let k=-16;k<=16;k++){
    const x=k*tr.width/32,z=k*tr.depth/32;
    add(tr.locate(x,tr.depth/2));add(tr.locate(x,-tr.depth/2));
    add(tr.locate(tr.width/2,z));add(tr.locate(-tr.width/2,z));
  }
  const pad=.033;
  left-=pad;right+=pad;top+=pad;bottom-=pad;
  const list=tiles.filter(t=>t.west<right&&t.west+width/res>left&&t.north>bottom&&t.north-height/res<top);
  if(left<west||right>west+width*cols/res||top>north||bottom<north-height*rows/res)list.push(overview);
  return list;
}
const blend=(a,b,t)=>a+(b-a)*t;
function slope(a,b){return a*b<=0?0:2*a*b/(a+b)}
function curve(a,b,c,d,t){
  const start=slope(b-a,c-b),end=slope(c-b,d-c);
  return blend(b,c,t*t*(3-2*t))+t*(1-t)*((1-t)*start-t*end);
}
export function sampler(collection){
  function read(x,y){
    const id=Math.floor(y/height)*cols+Math.floor(x/width);
    return collection[id]?.[(y%height)*width+(x%width)];
  }
  function coarse(lat,lon){
    const {w,h,west,north,rate,id}=overview;
    const x=(lon-west)*rate-.5,y=(north-lat)*rate-.5;
    if(x<0||x>=w-1||y<0||y>=h-1)return null;
    const data=collection[id];
    if(!data)return null;
    const u=Math.floor(x),v=Math.floor(y),i=v*w+u;
    return blend(blend(data[i],data[i+1],x-u),blend(data[i+w],data[i+w+1],x-u),y-v);
  }
  function smooth(i,j,t){
    const a=read(i-1,j),b=read(i,j),c=read(i+1,j),d=read(i+2,j);
    return a==null||b==null||c==null||d==null?NaN:curve(a,b,c,d,t);
  }
  return ({lat,lon},soft=false)=>{
    const x=(lon-west)*res-.5,y=(north-lat)*res-.5;
    if(x<0||x>=width*cols-1||y<0||y>=height*rows-1)return coarse(lat,lon);
    const i=Math.floor(x),j=Math.floor(y);
    if(soft&&i>0&&j>0&&i+2<width*cols&&j+2<height*rows){
      const f=x-i;
      const z=curve(smooth(i,j-1,f),smooth(i,j,f),smooth(i,j+1,f),smooth(i,j+2,f),y-j);
      if(Number.isFinite(z))return z;
    }
    const a=read(i,j),b=read(i+1,j),c=read(i,j+1),d=read(i+1,j+1);
    if(d==null||a==null||b==null||c==null)return null;
    return blend(blend(a,b,x-i),blend(c,d,x-i),y-j);
  };
}

const requests=new Map();
async function retrieve(block){
  const url=new URL("../art/"+fileNames[block.id],import.meta.url);
  const res=await fetch(url);
  if(!res.ok)throw new Error("Elevation tile unavailable");
  if(!res.body||typeof DecompressionStream!=="function"){
    const {unzlibSync}=await import("./unpack.js");
    const compressed=new Uint8Array(await res.arrayBuffer());
    const data=unzlibSync(compressed,{out:new Uint8Array(2*block.w*block.h+1)});
    return decode(data,block);
  }
  const reader=res.body.pipeThrough(new DecompressionStream("deflate")).getReader();
  const bytes=new Uint8Array(block.w*block.h*2);
  let pos=0;
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      bytes.set(value,pos);pos+=value.length;
    }
  }finally{reader.releaseLock()}
  return decode(bytes.subarray(0,pos),block);
}
function request(block){
  if(!requests.has(block.id))requests.set(block.id,retrieve(block).catch(e=>{requests.delete(block.id);throw e}));
  return requests.get(block.id);
}
export async function loadTerrain(tr){
  const list=coverage(tr);
  const pieces=await Promise.all(list.map(request));
  const grid=[];
  list.forEach(({id},i)=>grid[id]=pieces[i]);
  return sampler(grid);
}
