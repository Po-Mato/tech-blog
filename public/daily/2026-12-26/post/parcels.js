import * as T from "../flight/engine.js";
import {TAU,limit} from "../paint.js";
import {assembly,motion,turn,white,snow,dark,trim,orange,gold,lamp} from "../base/block.js";
import {scarlet,mail,navy,cyan,cream} from "./plaza.js";
import {envelope} from "./office.js";
import {ringHeight,altitude} from "./fall.js";
import {eye} from "./score.js";

const cocoa="#723927",rubber="#26334e",ribbon="#e6232a";
const ease=t=>limit(t)**2*(3-2*limit(t));
// Visibility is assigned to the mesh as well as its group for the CPU rasterizer.
function toggle(part,on){
  if(part.visible===on)return;
  part.traverse(child=>{child.visible=on});
}
export function gift({b},side=1,wrap=ribbon){
  b.rounded(cocoa,[0,.162,0],[1.925,.216,1.648],.092);
  b.rounded("#ffac45",[0,.931,0],[1.972,1.642,1.707],.13);
  b.rounded("#c97530",[0,1.384,0],[2.052,.331,1.768],.065);
  b.rounded("#ffd476",[0,1.612,0],[2.109,.414,1.857],.086);
  b.box(wrap,[0,.959,0],[.352,1.796,1.912]);
  b.box(wrap,[0,.984,0],[2.145,1.762,.318]);
  b.box(white,[.579,.964,side*.873],[.546,.428,.054]);
  for(let i=0;i<2;i++)b.box(navy,[.589,.91+i*.121,side*.905],[.377-i*.129,.052,.024]);
  for(const s of [-1,1]){
    b.tube(wrap,[.286*s,2.003,0],.236,.077,[0,0,.3],TAU,12);
  }
  b.ball(gold,[0,2,0],.19,null,8);
}

function carrier(root,tick){
  const kit=assembly(root,true);
  const {b,lit}=kit;
  b.rounded(navy,[0,-.377,0],[2.919,.566,2.345],.229);
  b.rounded(mail,[0,.144,0],[3.179,.978,2.564],.391);
  b.rounded(snow,[0,.617,-.056],[2.383,.56,2.127],.222);
  b.rounded(dark,[0,.152,1.153],[2.227,.779,.56],.232);
  for(const i of [-1,1]){
    lit.ball("#abffef",[i*.521,.189,1.439],[.201,.214,.108],null,8);
    b.rod(navy,[.713*i,-.43,0],[1.358*i,-1.382,0],.138);
    b.rod(rubber,[i*1.364,-1.378,-1.051],[i*1.364,-1.378,1.109],.177,7);
    b.box(orange,[i*.765,.91,-.067],[.29,.081,1.58]);
  }
  b.box(scarlet,[0,.929,-.051],[1.674,.055,1.045]);
  for(const s of [-1,1])b.rod(white,[.738*s,.976,-.532],[0,.977,.064],.066,6);
  const tips=[];
  for(const i of [-1,1])for(const k of [-1,1]){
    const x=i*2.377,z=k*1.916;
    b.rod(navy,[i*.818,-.219,k*.629],[x,.149,z],.197,8);
    b.cyl(i<0?cyan:orange,[x,.228,z],.386,.452,.671,null,9);
    b.cyl(navy,[x,.614,z],.26,.397,.223,null,9);
    b.tube(trim,[x,.621,z],1.553,.06,[turn,0,0],TAU,19);
    lit.cyl(k===1?lamp:"#fe6650",[x,-.131,z],.341,.284,.232,null,8);
    const rotor=motion(kit.part,x,.775,z,({b})=>{
      b.cyl(white,[0,.038,0],.158,.27,.274,null,10);
      for(const s of [-1,1]){
        b.box(rubber,[s*.716,0,0],[1.303,.085,.214],[s*.201,0,0]);
        b.box(white,[s*1.231,0,0],[.268,.093,.235],[s*.201,0,0]);
      }
    });
    tips.push({rotor,k:i*k});
  }
  const pod=kit.finish();
  const latch=motion(root,0,0,0,({b})=>{
    b.cyl(rubber,[0,.197,0],.206,.272,.521);
    b.cyl(gold,[0,.063,0],.302,.303,.186);
  });
  tick.push((t,{flight:o})=>{
    const {waiting,baseX,baseZ}=o;
    const a=waiting?0:o.at,fly=limit(a/1.46);
    const phase=t*3.3;
    const bob=.128*Math.sin(phase);
    const sign=baseX<0?-1:1;
    pod.position.set(baseX+sign*fly*fly*39,altitude+3.06+bob+fly*13.2,baseZ-fly*fly*33);
    pod.rotation.z=Math.sin(phase)*.036-sign*Math.sin(fly*3.27)*.27;
    pod.rotation.y=.18-sign*ease(fly)*.837;
    pod.rotation.x=Math.cos(phase)*.033-.221*Math.sin(fly*3.1);
    for(const {rotor,k} of tips)rotor.rotation.y=k*t*24.676+phase*.083;
    toggle(pod,fly<1);
    latch.position.set(baseX,altitude+2.02+bob*.46,baseZ);
    toggle(latch,a<.036);
  });
}

function seal(root,tick){
  const ring=motion(root,0,ringHeight,0,({b,lit})=>{
    const r=eye/100+.185;
    b.tube(cocoa,[0,0,0],r,.219,[turn,0,0],TAU,43);
    b.tube(gold,[0,.093,0],r,.211,[turn,0,0],TAU,43);
    lit.tube("#fff087",[0,.244,0],r,.087,[turn,0,0],TAU,44);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      b.box(orange,[Math.sin(a)*1.57,.029,Math.cos(a)*1.57],[.303,.156,.286],[0,a,0]);
    }
    for(const s of [-1,1]){
      b.box(cream,[s*1.892,.055,0],[.852,.131,.397]);
      b.box(gold,[s*1.771,.063,.343],[.647,.141,.217]);
    }
  });
  const star=motion(root,0,0,0,({b,lit})=>{
    b.box(gold,[0,0,0],[1.796,1.236,.127]);
    envelope(lit,0,0,.062,1.555,"#ffe484",cocoa);
  });
  tick.push((t,{view,flight:o})=>{
    const {x,z}=view.leg.ring;
    ring.position.set(x,ringHeight,z);
    const won=!o.waiting&&view.drop.stamp&&o.packet.h<=ringHeight;
    const k=won?.244:0;
    ring.scale.setScalar(1+k*(1+Math.sin(t*5)));
    star.position.set(x,ringHeight+1.27+.209*Math.cos(t*3.884)+(won?1.44:0),z-1.622);
    star.rotation.y=.248*Math.sin(t*2.51);
    star.scale.setScalar(won?1.684:1);
  });
}

function canopy(root,main,trimColor){
  const kit=assembly(root,true),{b}=kit;
  const panels=12;
  // Each gore’s four curved sections include a convex crown and a scalloped edge.
  const p=(k,s)=>{
    const angle=k*TAU/panels;
    const swell=Math.sin(k*Math.PI)**2;
    const r=3.14*Math.sin(s*1.459)*(.97+.044*swell);
    return [r*Math.sin(angle),7.82-2.303*(1-Math.cos(s*1.459))-.178*s*s*swell,r*Math.cos(angle)];
  };
  for(let k=0;k<panels;k++){
    const shade=k%2?white:main;
    for(let l=0;l<4;l++){
      for(let j=0;j<2;j++){
        const a=k+j*.5,u=l/4,v=u+.25;
        if(l)b.quad(shade,p(a,u),p(a,v),p(a+.5,v),p(a+.5,u));
        else b.triangle(shade,p(a,0),p(a,v),p(a+.5,v));
        if(l===3)b.rod(trimColor,p(a,1),p(a+.5,1),.061,5);
      }
      b.rod(k%2?cream:main,p(k,l/4),p(k,l/4+.25),.043,5);
    }
    const a=k*TAU/panels;
    b.rod(rubber,[Math.sin(a)*.465,1.919,Math.cos(a)*.465],p(k,1),.039,5);
  }
  b.cyl(trimColor,[0,7.846,0],.371,.546,.178,null,15);
  b.cyl(white,[0,7.974,0],.198,.257,.166,null,12);
  return kit.finish();
}

function delivery(root,tick){
  const box=motion(root,0,0,0,gift);
  const rig=new T.Group();
  root.add(rig);
  const chutes=[[mail,gold],[cyan,gold],[orange,mail]].map(([c,a])=>canopy(rig,c,a));
  tick.push((t,{flight:o,view})=>{
    const {baseX,baseZ,b,waiting,packet:p}=o;
    const dt=o.t-b.duration,at=waiting?0:o.at;
    const pulse=waiting?.054*Math.sin(t*3.3):0;
    const lift=dt>0?.192*Math.abs(Math.sin(Math.min(dt/.24,1)*Math.PI)):0;
    const sway=p.open*(1-ease((dt+.21)/.21));
    box.position.set(waiting?baseX:p.x,p.h+.213+pulse+lift,waiting?baseZ:p.z);
    box.rotation.y=.162*Math.cos(at*4)+sway*(.283*Math.sin(at*4.257)+.371);
    box.rotation.z=sway*.091*Math.cos(at*5.571);
    box.rotation.x=sway*.083*Math.sin(at*4.761);
    toggle(box,!p.out);
    const s=view.leg.options[view.aim.mode].scale;
    const drag=limit(p.u/6);
    const air=ease(p.open);
    const spread=s*(.113+air*.887)*(1-.963*ease(dt/.416));
    const fold=ease(dt/.479);
    const stretch=(.297+air*.703)*s*(1-.929*fold);
    const roll=.067*Math.sin(at*4)-drag*.167*b.east;
    const nod=.056*Math.cos(at*4)+drag*.167*b.south;
    rig.position.set(p.x,p.h+.191+1.918*(1-stretch)-fold*1.43,p.z);
    rig.rotation.set(nod*air,.346*Math.sin(at*1.423),roll*air);
    rig.scale.set(spread,stretch,spread);
    chutes.forEach((part,i)=>toggle(part,i===view.aim.mode&&!p.out&&p.open>.016&&dt<.394));
  });
}
export function parcels(root,tick){
  seal(root,tick);carrier(root,tick);delivery(root,tick);
}
