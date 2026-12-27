import {assembly,turn,motion,pane,plate,stripe,gable,white,snow,red,gold,iron,teal,dark,line,orange,trim,fire,lamp,glass,shade,mint} from "./block.js";

const timber="#955335",maple="#dd793b",pine="#09636f",ironwork="#306578";

// The aircraft door is built open. The barrel vault remains hollow.
export function hangar(root,profile,tick){
  const kit=assembly(root),{part,b,lit,dim,finish}=kit;
  part.position.set(-8.89,0,-.32);
  const links=profile.hangar.open;
  const d=2,beam=3.59,wall=1.84;
  b.box(trim,[0,.12,0],[beam*2,.19,4.34]);
  b.box(ironwork,[0,1.05,-d],[beam*2,1.97,.16]);
  for(const s of [-1,1]){
    const x=s*beam;
    b.box(ironwork,[x,.99,0],[.24,2.03,4.1]);
    b.box(orange,[x,1.82,0],[.32,.3,4.16]);
    b.box(white,[x,.34,0],[.31,.27,4.18]);
    for(let k=0;k<9;k++)b.box(trim,[x,1,-1.9+k*.467],[.39,1.98,.11]);
    for(let k=-1;k<=1;k++)pane(kit,x+s*.195,1.17,1.22*k,.88,.47,k===0,s*turn);
    b.box(dark,[x,1,d],[1.08,2.13,.3]);
    b.box(orange,[x,.91,d+.19],[.9,1.77,.18]);
    for(const i of [-1,0,1])b.box(gold,[x+i*.24,.93,d+.3],[.064,1.73,.09]);
    dim.box("#c1f8ff",[x,1.83,d+.33],[.58,.11,.08]);
    lit.ball("#ff3d14",[x,2.04,d+.27],.11,null,6);
  }
  const point=(i,t,z)=>{
    const a=i/16*Math.PI;
    return [-(beam+t)*Math.cos(a),wall+(1.98+t)*Math.sin(a),z];
  };
  for(let i=0;i<16;i++){
    b.quad(line,point(i,0,-d),point(i,0,d),point(i+1,0,d),point(i+1,0,-d));
    b.triangle(trim,point(i,0,-d),point(i+1,0,-d),[0,wall,-d]);
    b.triangle(ironwork,point(i,0,d),point(i+1,0,d),[0,wall,d],true);
    for(let j=-2;j<=2;j++){
      const z=j*(d+.08)/2,a=point(i,.06,z),c=point(i+1,.06,z);
      b.rod(Math.abs(j)===2?orange:line,a,c,.114,7);
      if(j===2)dim.rod(i%2?fire:lamp,point(i,.03,z+.086),point(i+1,.03,z+.086),.039,6);
      if(i<=13&&i>=2&&j!==2){
        const z1=z+.974;
        b.quad(snow,point(i,.156,z),point(i,.156,z1),point(i+1,.156,z1),point(i+1,.156,z));
      }
    }
    if(i>3&&i<12){
      const ink=links*2>Math.abs((i-7.5)*2)?lamp:"#59a8b9";
      (ink===lamp?dim:b).quad(ink,point(i,-.22,d+.03),point(i+1,-.22,d+.03),
        point(i+1,-.55,d+.03),point(i,-.55,d+.03),true);
    }
  }
  b.box(trim,[0,1.97,2.08],[6.04,.34,.25]);
  b.box(orange,[0,2.18,2.16],[6.45,.15,.15]);
  b.rounded(white,[0,2.45,2.23],[3.76,.59,.14],.067);
  for(let i=0;i<5;i++){
    const x=(i-2)*.662;
    b.cyl(dark,[x,2.46,2.32],.226,.226,.055,[turn],8);
    (links>i?lit:b).cyl(i<links?gold:shade,[x,2.46,2.374],.149,.149,.06,[turn],8);
  }
  // Shelves, suspended work lights and gear inside the bay.
  for(let k=0;k<3;k++){
    b.box(iron,[0,.67*k+.42,-1.42],[5.96,.086,.95]);
    for(let i=0;i<6;i++){
      b.box([red,gold,teal][(k+i)%3],[.96*(i-2.5),.67*k+.724,-1.45],[.66,.45,.79]);
    }
    dim.box(lamp,[(k-1)*1.92,1.91,1.55],[1.35,.14,.4]);
  }
  const cable=motion(part,-2.28,2.06,.93,({b})=>{
    b.box(gold,[0,-.24,0],[.46,.38,.48]);
    b.rod(dark,[0,-.4,0],[0,-1.14,0],.04);
    b.tube(orange,[0,-1.26,0],.13,.048,null,Math.PI*1.63,12);
  });
  tick.push(t=>cable.position.x=2.47*Math.sin(t*.43));
  finish();
}

function cameraOnRoof(parent,count){
  const kit=assembly(parent);
  const {b,lit,dim,part}=kit;
  part.position.set(-.29,4.62,-.19);part.rotation.y=-.17;
  b.rounded(dark,[0,.28,0],[3.5,1.91,1.62],.23);
  b.rounded(gold,[0,1,0],[3.36,.49,1.7],.134);
  b.rounded(snow,[0,1.29,0],[3.28,.157,1.67],.075);
  b.rounded(trim,[-.15,1.52,.06],[1.28,.54,1.1],.16);
  b.box(dark,[-.15,1.52,.58],[.81,.33,.12]);
  dim.box(count>0?"#86ffff":"#4388ad",[-.15,1.52,.68],[.55,.186,.08]);
  b.cyl(red,[1.13,1.48,-.11],.26,.29,.21);
  b.box(orange,[-1.24,1,.87],[.62,.34,.14]);
  lit.box(lamp,[-1.24,1,.97],[.46,.165,.086]);
  for(const [z,r,h,c] of [[.85,1,.34,white],[1.07,.925,.29,trim],[1.24,.905,.18,orange],[1.4,.818,.32,dark],[1.58,.65,.067,glass]]){
    b.cyl(c,[.11,.207,z],r,r,h,[turn],24);
  }
  b.tube(line,[.11,.207,1.59],.738,.039);
  b.ball("#0983a6",[.11,.207,1.63],[.564,.564,.13],null,20);
  b.ball(dark,[.11,.207,1.687],[.42,.42,.123],null,20);
  lit.ball("#aaffff",[-.046,.434,1.81],[.16,.122,.05],[0,0,.46],10);
  lit.ball("#94dfee",[.338,.25,1.81],[.051,.051,.045],null,9);
  kit.finish();
}
export function studio(root,profile){
  const kit=assembly(root),{part,b,dim,finish}=kit;
  part.position.set(10.706,0,-.53);part.rotation.y=-.22;
  const count=profile.gallery.count;
  const w=4.8,h=2.71,d=4;
  b.box(timber,[0,h*.5,0],[w,h,d]);
  for(let i=0;i<5;i++){
    const height=.4+i*.52;
    b.box(maple,[0,height,0],[w+.073,.37,d+.09]);
  }
  for(const x of [-1,1])for(const z of [-1,1]){
    b.box("#994730",[2.36*x,1.46,1.99*z],[.24,2.92,.26]);
  }
  for(const dir of [-1,1]){
    for(let k=0;k<3;k++){
      pane(kit,dir*2.48,1.51,(k-1)*1.24,.8,1.24,k*8+(dir<0?25:1)<=count,dir*turn);
      if(dir===1)pane(kit,(k-1)*1.47,1.3,-2.11,1.08,1.41,k*8+49<=count,Math.PI);
    }
  }
  for(const x of [-1.48,1.48])pane(kit,x,1.38,2.08,1.25,1.19,x<0||count>0);
  b.box(pine,[0,1.16,2.1],[1.16,2.34,.15]);
  dim.box(lamp,[0,1.52,2.21],[.76,.94,.067]);
  b.box(teal,[0,1.54,2.25],[.061,1,.07]);
  b.box(teal,[0,1.5,2.26],[.81,.067,.07]);
  b.ball(gold,[-.41,.86,2.29],.096);
  b.box(timber,[0,.14,2.34],[2.09,.28,.78]);
  b.box(snow,[0,.077,2.81],[2.25,.15,.32]);
  gable(kit,w,h,d,1.61,maple,pine);
  b.rounded(orange,[0,2.42,2.36],[4.32,.18,1.11],.07,[.23]);
  b.rounded(snow,[0,2.54,2.36],[4.31,.113,1.1],.054,[.23]);
  for(let i=0;i<10;i++)b.box(i%2?white:red,[(i-4.5)*.421,2.28,2.92],[.423,.25,.092]);
  b.box(trim,[-.2,4.07,0],[2.76,.86,1.69]);
  cameraOnRoof(part,count);
  b.box(timber,[1.67,4.28,-1],[.74,1.93,.82]);
  b.box(red,[1.67,5.05,-1],[.94,.31,1.035]);
  b.box(snow,[1.67,5.26,-1],[.94,.15,1.04]);
  b.box(dark,[1.67,5.343,-1],[.64,.076,.71]);
  for(let i=0;i<3;i++){
    const x=i*.56-1.6;
    b.box(dark,[x,3,2.03],[.48,.58,.12]);
    if(count>i*24){
      stripe(b,[x,3,2.11],.43,.55,.08);
      dim.box([gold,mint,lamp][i],[x,3.05,2.136],[.35,.35,.08]);
    }
  }
  plate(b,iron,[0,.02,0],5.31,4.29);
  finish();
}
