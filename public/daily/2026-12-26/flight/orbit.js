// Orthogonal slices of a turntable, in model units. At each height we
// bound the model in a horizontal disc around Y. The perspective formula
// below fits every yaw angle without the plane breathing as it turns.
export const distance=24;
export function envelope(positions){
  const discs=new Map();
  for(let i=0;i<positions.length;i+=3){
    const radius=Math.hypot(positions[i],positions[i+2]);
    const key=Math.floor(positions[i+1]*32);
    discs.set(key,Math.max(discs.get(key)||0,radius));
  }
  const samples=[];
  for(const [key,r] of discs){
    samples.push({y:key/32,r},{y:(key+1)/32,r});
  }
  return samples;
}
export function lens(samples,elevation,aspect){
  const c=Math.cos(elevation),s=Math.sin(elevation);
  let width=0,bottom=0,top=0;
  for(const {r,y} of samples){
    const dz=distance-y*s;
    // The greatest horizontal slope is tangent to the rotated ellipse.
    // The vertical slope is monotone across a disc: test both extremes.
    width=Math.max(width,r/Math.sqrt(dz*dz-r*r*c*c));
    const a=(y*c-r*s)/(dz-r*c),b=(y*c+r*s)/(dz+r*c);
    bottom=Math.min(bottom,a,b);top=Math.max(top,a,b);
  }
  const tan=Math.max(width/(aspect*.897),(top-bottom)*.5/.867);
  return {degrees:360/Math.PI*Math.atan(tan),shift:(top+bottom)/(2*tan)};
}
