export const formatKm=km=>km.toFixed(1)+"km";
export const approxM=m=>Math.abs(Math.round(m/10)*10).toLocaleString("ko-KR")+"m";
export const depthLabel=value=>Math.round(value/10)===0?"해수면 부근":(value<0?"수심 약 ":"높이 약 ")+approxM(value);

// The profile is an interpolated elevation slice along the great circle,
// not a walking route or an altimeter reading from a weather instrument.
export function profile(tr,read){
  const count=Math.max(96,Math.ceil(tr.distance/.15));
  const samples=new Float32Array(count+1);
  let low=Infinity,high=-Infinity,point=0,trough=0;
  for(let i=0;i<=count;i++){
    const p=tr.locate(tr.distance*(i/count-.5));
    const value=read(p);
    if(!Number.isFinite(value))throw new RangeError("Missing profile sample");
    if(value>high){high=value;point=i}
    if(value<low){low=value;trough=i}
    samples[i]=value;
  }
  return {samples,low,high,point:point/count,trough:trough/count};
}

export function at(section,t){
  const {samples}=section;
  const k=Math.max(0,Math.min(1,t))*(samples.length-1),i=Math.floor(k);
  return i===samples.length-1?samples[i]:samples[i]+(samples[i+1]-samples[i])*(k-i);
}

// Average only the display mosaic when one mesh cell spans multiple DEM
// cells. The numerical cross-section always uses the original samples.
function surface(tr,read,step){
  if(step<.54)return (x,z)=>read(tr.locate(x,z),step<.35);
  const d=step*.28;
  return (x,z)=>{
    const centre=read(tr.locate(x,z));
    if(centre==null)return centre;
    const a=read(tr.locate(x-d,z-d))??centre;
    const b=read(tr.locate(x+d,z-d))??centre;
    const c=read(tr.locate(x+d,z+d))??centre;
    const e=read(tr.locate(x-d,z+d))??centre;
    return (4*centre+a+b+c+e)/8;
  };
}
// Keep the same vertical scale across graphics devices. The reference
// sampling lattice is fixed even when the displayed patch uses fewer faces.
function scaleFor(tr,read,section){
  let high=section.high;
  for(let j=0;j<=72;j++)for(let i=0;i<=120;i++){
    const m=read(tr.locate(tr.width*(i/120-.5),tr.depth*(j/72-.5)));
    if(!Number.isFinite(m))throw Error("Missing reference cell");
    high=Math.max(high,m);
  }
  const target=12.5*Math.min(1,Math.pow(39/tr.distance,.6));
  return Math.max(1,Math.round(target*tr.width*100/Math.max(350,high))/10);
}
export function landscape(tr,read,quality=1){
  const section=profile(tr,read);
  const nx=quality===2?320:quality===1?224:136;
  const nz=Math.round(nx*tr.depth/tr.width/2)*2;
  const ground=new Float32Array((nx+1)*(nz+1));
  const level=surface(tr,read,tr.width/nx);
  let summit=section.high;
  for(let z=0,k=0;z<=nz;z++){
    for(let x=0;x<=nx;x++,k++){
      const value=level(tr.width*(x/nx-.5),tr.depth*(z/nz-.5));
      if(!Number.isFinite(value))throw new RangeError("Missing terrain cell");
      ground[k]=value;summit=Math.max(summit,value);
    }
  }
  const exaggeration=scaleFor(tr,read,section);
  const height=exaggeration*.1/tr.width;
  const half=tr.distance/tr.width*50;
  const pos=(t,offset=0)=>[(2*t-1)*half,Math.max(0,at(section,t))*height+offset,0];
  return {tr,nx,nz,ground,section,summit,exaggeration,height,half,pos};
}
