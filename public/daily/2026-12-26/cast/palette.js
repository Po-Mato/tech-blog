// One colour table shared across the whole postcard avoids pulsing bands
// and preserves the very small type on the printed section.
const size=32768;
const basis=[.94,1.25,.8];
const fixed=[0x000000,0x132843,0xfff8e0,0xfff0cd,0xffffff,0xaa382c,0x006768,0xffdf87,0x10223e,0xffbc4b];
export const tone=(rgb,i)=>((rgb[i]&248)<<7)|((rgb[i+1]&248)<<2)|(rgb[i+2]>>3);
function group(points){
  const mean=[0,0,0],sq=[0,0,0];
  let mass=0;
  for(const p of points){
    const w=p[3];mass+=w;
    for(let i=0;i<3;i++){
      mean[i]+=w*p[i];sq[i]+=w*p[i]*p[i];
    }
  }
  for(let i=0;i<3;i++){
    mean[i]/=mass;
    sq[i]=(sq[i]-mass*mean[i]*mean[i])*basis[i];
  }
  const v=Math.max(...sq),axis=sq.indexOf(v);
  return {points,mass,mean,axis,weight:points.length<2?0:v};
}
function halve({points,mass,axis}){
  points.sort((p,q)=>p[axis]-q[axis]);
  let mid=0,sum=0;
  while(mid<points.length-1&&sum<mass/2)sum+=points[mid++][3];
  return [group(points.slice(0,mid)),group(points.slice(mid))];
}
export function palette(samples){
  const counts=new Uint32Array(size),sums=new Uint32Array(size*3);
  for(const sample of samples)for(let k=0;k<sample.length;k+=4){
    const n=tone(sample,k);counts[n]++;
    for(let i=0;i<3;i++)sums[n*3+i]+=sample[k+i];
  }
  const colors=[];
  for(let n=0;n<size;n++)if(counts[n]){
    const a=counts[n];
    colors.push([sums[n*3]/a,sums[n*3+1]/a,sums[n*3+2]/a,a**.68]);
  }
  const sets=[group(colors)];
  while(sets.length<256-fixed.length){
    let b=0;
    for(let i=1;i<sets.length;i++)if(sets[i].weight>sets[b].weight)b=i;
    if(sets[b].weight<.0001)break;
    sets.splice(b,1,...halve(sets[b]));
  }
  const table=new Uint8Array(768);
  fixed.forEach((x,i)=>table.set([x>>>16,x>>>8,x],i*3));
  sets.forEach((p,i)=>table.set(p.mean.map(Math.round),(i+fixed.length)*3));
  const length=3*(sets.length+fixed.length),lookup=new Uint8Array(size);
  // The most common source within each bin is represented by its actual mean.
  // Unseen colours can occur in moving edges, so fill the entire lookup.
  for(let v=0;v<size;v++){
    const total=counts[v],u=v*3;
    const r=total?sums[u]/total:(v>>>10)*8+3;
    const g=total?sums[u+1]/total:((v>>>5)&31)*8+3;
    const b=total?sums[u+2]/total:(v&31)*8+3;
    let best=Infinity;
    for(let j=3;j<length;j+=3){
      const dr=r-table[j],dg=g-table[j+1],db=b-table[j+2];
      const diff=.94*dr*dr+1.25*dg*dg+.8*db*db;
      if(diff<best){lookup[v]=j/3;best=diff}
    }
  }
  return {table,lookup};
}
