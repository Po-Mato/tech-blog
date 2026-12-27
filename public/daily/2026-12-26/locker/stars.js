// One node per dated task. Only completed tasks receive luminous points.
// Order is stable and matches the mission index, including all three lenses.
const graphs={};
function picture(name,x,y){
  const points=[],edges=[];
  graphs[name]={points,edges,x,y};
  function place(a,b){
    const i=points.findIndex(p=>p[0]===a&&p[1]===b);
    if(i>=0)return i;
    return points.push([a,b])-1;
  }
  function chain(vertices,cycle=false){
    const ids=vertices.map(p=>place(...p));
    for(let i=1;i<ids.length;i++)edges.push([ids[i-1],ids[i]]);
    if(cycle)edges.push([ids.at(-1),ids[0]]);
  }
  function arc(cx,cy,r,n,begin=0,end=2*Math.PI,closed=true){
    const vertices=Array.from({length:n},(_,i)=>{
      const a=begin+(end-begin)*i/(closed?n:n-1);
      return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
    });
    chain(vertices,closed);
  }
  function path(vertices,counts){
    const nodes=[];
    for(let i=0;i<counts.length;i++){
      const [a,b]=vertices[i],[c,d]=vertices[i+1];
      for(let j=0;j<counts[i];j++){
        nodes.push([a+(c-a)*j/counts[i],b+(d-b)*j/counts[i]]);
      }
    }
    nodes.push(vertices.at(-1));
    chain(nodes);
  }
  return {chain,arc,path,place};
}
{
  const {chain}=picture("flight",145,148);
  chain([[-78,-11],[-25,-31],[27,-52],[78,-72],[60,-25],[42,22],[24,69],[-8,41],[-41,13]],true);
  chain([[-41,13],[-1,-15],[39,-44],[78,-72]]);
  chain([[-41,13],[-33,62],[-8,41]]);
}
{
  const {arc,place,path}=picture("tower",386,126);
  place(0,-20);
  path([[0,-20],[-42,78],[42,78],[0,-20]],[7,4,7]);
  path([[-24,36],[24,36]],[4]);
  path([[-36,64],[36,64]],[4]);
  for(const x of [0,Math.PI]){
    arc(0,-20,37,5,x-.87,x+.87,false);
    arc(0,-20,66,7,x-.96,x+.96,false);
  }
}
{
  const {path}=picture("hearth",608,127);
  path([[38,-89],[-67,17],[-11,17],[-39,90],[72,-21],[9,-21],[38,-89]],[7,6,3,7,6,3]);
}
{
  const {path,arc,chain}=picture("aerial",849,138);
  path([[-90,46],[-90,-30],[-79,-41],[-39,-41],[-25,-62],[25,-62],[39,-41],[79,-41],
    [90,-30],[90,46],[79,57],[-79,57],[-90,46]],[5,1,3,2,4,2,3,1,5,1,12,1]);
  arc(0,7,35,18);
  arc(0,7,20,10);
  chain([[52,-20],[68,-20],[68,-7],[52,-7]],true);
}
export const skyMap=graphs;

function shine(d,x,y,r,color){
  const w=r*.36;
  d.shape(color,x,y-r,x+w,y-w,x+r,y,x+w,y+w,x,y+r,x-w,y+w,x-r,y,x-w,y-w);
  d.ellipse(x,y,w*1.3,w*1.3,"#fffdf1");
}
export function constellations(d,atlas){
  for(const group of atlas.sections){
    const {hue,values,key}=group;
    const {x,y,points,edges}=graphs[key];
    const clear=group.count===group.total;
    d.at(x,y,1,0,()=>{
      d.glow(0,0,132,hue+(clear?"29":group.count?"1c":"0b"));
      for(const [a,b] of edges){
        const lit=values[a]&&values[b];
        d.line(hue+(lit?"f0":"9d"),lit?2.4:2,...points[a],...points[b]);
      }
      points.forEach(([u,v],i)=>{
        if(!values[i]){
          const r=key==="flight"?4.1:3.4;
          d.ellipse(u,v,r,r,"#19375b",0,hue,1.7);
          return;
        }
        const gilded=values[i]===3;
        const size=key==="flight"?9:key==="aerial"?5.8:6.8;
        d.glow(u,v,size*2.35,hue+"d8");
        shine(d,u,v,size,gilded?"#ffe597":hue);
      });
    });
  }
}
