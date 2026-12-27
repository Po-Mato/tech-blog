import {assembly,motion,turn,white,red,snow,iron,teal,lamp,gold,trim} from "../base/block.js";
import {TAU,lerp} from "../paint.js";
import {brass,copper,ink,cobalt} from "./deck.js";

const steel="#23435c",rose="#ee5126",azure="#0c91a6";
export const lineColors=["#ff8356","#5df1bc","#67d4ff"];
export const directions=[
  [[-1.02,.858,3.676],[-3.41,.858,3.676],[-4.13,.858,4.396],[-6.977,.858,4.396],[-7.614,.858,3.759],[-7.614,.858,2.689]],
  [[0,.949,3.021],[0,.949,-2.891]],
  [[1.02,.858,3.676],[3.41,.858,3.676],[4.13,.858,4.396],[6.977,.858,4.396],[7.614,.858,3.759],[7.614,.858,2.689]]
];
const along=(a,b,t)=>a.map((n,i)=>lerp(n,b[i],t));
const length=(a,b)=>Math.hypot(...a.map((n,i)=>b[i]-n));
export const pipePath=directions.map(points=>{
  const span=points.slice(1).map((p,i)=>length(points[i],p));
  const total=span.reduce((n,v)=>n+v,0);
  return t=>{
    let left=t*total;
    for(let i=0;i<span.length;i++){
      if(left<=span[i])return along(points[i],points[i+1],left/span[i]);
      left-=span[i];
    }
    return points.at(-1);
  };
});
export function pipes(root,tick){
  const kit=assembly(root),{b,lit}=kit;
  for(const [index,path] of directions.entries()){
    const glow=assembly(root,true);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],c=path[i];
      b.rod(steel,a,c,.31,9);
      b.rod(copper,a,c,.328,12);
      b.rod(brass,along(a,c,.084),along(a,c,.92),.342,11);
      const start=[a[0],a[1]+.222,a[2]],end=[c[0],c[1]+.222,c[2]];
      b.rod(ink,start,end,.207,8);
      glow.lit.rod(lineColors[index],start,end,.239,8);
      for(const j of [.058,.942]){
        const k=.085/length(a,c);
        b.rod(steel,along(a,c,j-k),along(a,c,j+k),.502,11);
        b.rod(copper,along(a,c,j-.51*k),along(a,c,j+.51*k),.528,11);
      }
      if(i<path.length-1){
        b.ball(brass,c,.429,null,9);
        b.cyl(iron,[c[0],.373,c[2]],.163,.2,.692,null,7);
        b.cyl(cobalt,[c[0],.123,c[2]],.274,.31,.226,null,7);
      }
    }
    for(const f of [.335,.59,.778]){
      const p=pipePath[index](f);
      b.cyl(ink,[p[0],.304,p[2]],.236,.29,.439,null,7);
    }
    const mesh=glow.finish();
    tick.push((t,s)=>{
      for(const m of mesh.children)m.visible=s.heat[index]>0;
    });
    const [x,y,z]=path.at(-1);
    b.cyl(steel,[x,y-.028,z],.452,.466,1.033,null,12);
    lit.cyl(lineColors[index],[x,y+.173,z],.489,.491,.143,null,12);
    b.cyl(brass,[x,y+.513,z],.491,.489,.192,null,12);
    b.cyl(ink,[x,y+.7,z],.1,.099,.223);
    b.tube(rose,[x,y+.832,z],.325,.062,[turn],TAU,10);
    b.box(rose,[x,y+.832,z],[.622,.081,.081]);
    b.box(rose,[x,y+.832,z],[.084,.082,.626]);
  }
  kit.finish();
}
function turbine(root,tick,sign,phase){
  const x=sign*5.692,z=-5.074,h=5.621;
  const {b,lit,frame,finish}=assembly(root);
  frame([x,.164,z]);
  b.cyl(trim,[0,.506,0],.941,1.184,1.221,null,12);
  b.cyl(snow,[0,1.144,0],.916,.992,.174,null,12);
  b.cyl(white,[0,3.23,0],.222,.407,4.864,null,10);
  for(let i=0;i<2;i++)b.cyl(rose,[0,1.73+i*.71,0],.393-i*.021,.416-i*.021,.296);
  b.cyl(steel,[0,1.208,0],.496,.565,.241);
  b.rounded(cobalt,[0,h-.141,-.179],[.74,.701,1.541],.205);
  b.rounded(snow,[0,h+.147,-.146],[.805,.349,1.58],.163);
  lit.ball("#ff5f51",[0,h+.363,-.717],.111,null,6);
  finish();
  const rotor=motion(root,x,h+.061,z+.557,({b})=>{
    for(let i=0;i<3;i++){
      const a=TAU*i/3;
      const at=(dx,dy,dz)=>[dx*Math.cos(a)+dy*Math.sin(a),dy*Math.cos(a)-dx*Math.sin(a),dz];
      const p=(u,v,w=.04)=>at(u,v,w);
      b.rod(steel,p(0,0),p(0,.84),.117,7);
      for(const s of [-1,1]){
        const z=s*.05;
        b.quad(white,p(-.124,.342,z),p(.233,.342,z),p(.108,1.712,z),p(-.093,1.753,z));
        b.quad(rose,p(-.093,1.753,z),p(.108,1.712,z),p(.056,2.212,z),p(-.077,2.212,z));
      }
      b.rod(white,p(-.109,.345,0),p(-.084,1.74,0),.061,6);
    }
    b.cyl(red,[0,0,.105],.198,.327,.452,[turn],10);
    b.ball(snow,[0,0,.322],.197,null,8);
  });
  let yaw=phase;
  tick.push((t,s,dt)=>{
    yaw=(yaw+dt*Math.min(3.24,s.force*.251))%TAU;
    rotor.rotation.z=-yaw;
  });
}

export function plant(root,tick){
  turbine(root,tick,-1,.32);turbine(root,tick,1,1.63);
  const {b,lit,dim,frame,finish}=assembly(root);
  const z=4.169;
  frame([0,0,z]);
  for(const [h,r,d,c] of [[.224,2.585,.351,ink],[.468,2.373,.175,brass],[.636,2.211,.177,steel],
    [.91,1.98,.564,azure],[1.209,1.938,.144,ink],[1.374,1.83,.191,copper],[1.853,1.668,.834,rose],
    [2.25,1.74,.247,brass],[2.413,1.691,.176,steel],[2.601,1.569,.267,teal]]){
    b.cyl(c,[0,h,0],r-.032,r,d,null,24);
  }
  b.cyl(copper,[0,2.813,0],.951,1.556,.456,null,24);
  b.cyl(ink,[0,3.02,0],.836,1.005,.171,null,20);
  lit.cyl("#ffae37",[0,3.191,0],.73,.761,.282,null,16);
  b.cyl(brass,[0,3.397,0],.604,.896,.194,null,16);
  b.cyl(ink,[0,3.542,0],.319,.483,.159,null,14);
  b.ball(gold,[0,3.592,0],.298,null,9);
  for(let i=0;i<20;i++){
    const a=i*TAU/20,dx=Math.sin(a),dz=Math.cos(a);
    b.box(steel,[2.371*dx,.386,2.371*dz],[.482,.343,.784],[0,a,0]);
    b.cyl(brass,[2.45*dx,.568,2.45*dz],.078,.094,.139,null,6);
    if(i<2||i>18)continue;
    b.box(ink,[dx*1.676,1.801,dz*1.676],[.399,.684,.226],[0,a,0]);
    dim.box(i%4?lamp:"#ffb145",[dx*1.753,1.811,dz*1.753],[.253,.518,.162],[0,a,0]);
  }
  // Two stacks and the little crossover behind the front dial.
  for(const side of [-1,1]){
    const h=side===1?2.56:3.425;
    const x=side*1.266;
    b.cyl(ink,[x,1.43,-.56],.488,.591,1.742,null,12);
    b.cyl(copper,[x,2.135,-.583],.37,.395,1.782,null,12);
    b.cyl(steel,[x,h-.452,-.569],.263,.367,1.696,null,12);
    b.cyl(brass,[x,h+.017,-.553],.442,.413,.233,null,12);
    b.cyl(rose,[x,h+.208,-.555],.461,.428,.19,null,12);
    b.cyl(ink,[x,h+.311,-.548],.343,.343,.067,null,12);
    b.rod(ink,[side*.603,2.518,1.21],[side*1.433,2.425,.887],.141,7);
    b.rod(brass,[side*1.433,2.425,.887],[side*1.412,.902,1.033],.132,7);
    b.rod(ink,[side*1.412,.902,1.033],[side*1.136,.914,1.64],.145,7);
    b.ball(copper,[side*1.433,2.425,.887],.216,null,8);
    b.ball(copper,[side*1.412,.902,1.033],.209,null,8);
  }
  b.cyl(ink,[0,1.634,1.686],.875,.868,.598,[turn],20);
  b.cyl(brass,[0,1.634,2.032],.792,.789,.193,[turn],20);
  b.cyl(steel,[0,1.634,2.141],.708,.711,.154,[turn],20);
  lit.cyl("#ffad44",[0,1.634,2.24],.626,.63,.095,[turn],20);
  for(let i=-2;i<=2;i++)b.box(ink,[.219*i,1.638,2.287],[.073,1.249-i*i*.073,.073]);
  b.box(ink,[0,1.622,2.288],[1.27,.069,.087]);
  const dial=motion(root,0,2.791,z+1.374,({b,lit})=>{
    b.cyl(ink,[0,0,0],.576,.563,.256,[turn],16);
    lit.cyl(white,[0,0,.164],.464,.483,.093,[turn],16);
    for(let i=-3;i<=3;i++){
      const a=i*Math.PI/6;
      b.box(i>1?red:ink,[.381*Math.sin(a),.381*Math.cos(a),.238],[.031,.092,.047],[0,0,-a]);
    }
  });
  dial.rotation.x=-.387;
  const needle=motion(dial,0,0,.284,({b})=>{
    b.box(rose,[0,.142,0],[.077,.407,.056]);
    b.ball(ink,[0,0,.039],.076,null,6);
  });
  tick.push((t,s)=>{needle.rotation.z=(.5-Math.min(1,s.power/13))*Math.PI});
  finish();
}
export function lampRow(root,tick){
  const kit=assembly(root),{b}=kit;
  const bulbs=[];
  for(let j=0;j<16;j++){
    const x=(j-7.5)*1.041;
    b.rounded(ink,[x,-.934,9.628],[.916,.574,.223],.101);
    b.box(brass,[x,-.921,9.742],[.713,.369,.097]);
    b.box(cobalt,[x,-.921,9.802],[.621,.267,.079]);
    const part=motion(root,x,-.921,9.873,({lit})=>lit.box(lamp,[0,0,0],[.654,.277,.12]));
    bulbs.push(part.children[0]);
  }
  tick.push((t,s)=>{
    for(const [i,m] of bulbs.entries()){
      const first=s.scores[i]?.stars,alt=s.twins[i]?.stars;
      m.visible=!!(first||alt);
      if(m.visible)m.material.color.set(first&&alt?0xffd089:first?0xfffece:0xc1fbfd);
    }
  });
  kit.finish();
}
