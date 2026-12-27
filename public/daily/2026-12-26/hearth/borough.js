import {assembly,turn,white,red,ice,teal,trim,lamp,snow,gold,mint,
  gable,pane,iron,motion} from "../base/block.js";
import {TAU} from "../paint.js";
import {copper,brass,ink,cobalt} from "./deck.js";

const wood="#8f3c2d",cream="#fff5d2",beet="#d43129",leaf="#068263";
export const anchors=[[-8.16,1.7,.37],[0,2.58,-4.29],[8.04,1.95,.55]];
export const taps=[[-8.17,.82,3.24],[0,1.43,-2.352],[8.4,.82,3.41]];
export const steam=[[-7.198,5.15,.772],[-1.266,3.793,3.628],[-9.349,4.285,.171]];
function lights(kit,i,tick){
  const part=kit.finish(),panels=part.children.filter(m=>m.material.userData.dusk);
  // Distinct window light at cold, regular and festive stock levels.
  tick.push((t,s)=>{
    const stock=s.grid[i],value=stock<3?.42:stock<6?.87:1.33;
    for(const m of panels){
      m.visible=stock>0;
      m.material.color.setScalar(value*(1+.324*s.night));
    }
  });
}
function cottage(kit,x,y,z,a,scale,wall,roof){
  const {b,dim,frame}=kit;
  frame([x,y,z],a,scale);
  b.rounded(ink,[0,.238,0],[3.577,.427,2.991],.137);
  b.box(wall,[0,1.52,0],[3.261,2.371,2.78]);
  b.box(wood,[0,.53,0],[3.33,.294,2.86]);
  for(const s of [-1,1]){
    for(const far of [-1,1]){
      b.box(wood,[1.542*s,1.504,far*1.395],[.131,2.286,.128]);
    }
    pane(kit,1.636*s,1.6,.674,.656,.866,true,s*turn);
    pane(kit,1.636*s,1.689,-.629,.809,.713,true,s*turn);
    pane(kit,s*.975,1.65,1.401,.726,.826);
    b.box(wood,[s*.975,1.661,1.479],[.725,.067,.034]);
    b.box(white,[s*.975,2.145,1.441],[.96,.121,.136]);
  }
  b.box(wood,[0,2.662,0],[3.372,.185,2.866]);
  b.box(teal,[0,1.207,1.424],[.739,1.5,.181]);
  dim.box(lamp,[0,1.562,1.539],[.46,.479,.063]);
  b.ball(brass,[.216,1.207,1.555],.073,null,6);
  b.box(wood,[0,2.193,1.552],[1.176,.162,.464],[.21]);
  b.box(snow,[0,2.326,1.548],[1.21,.114,.509],[.21]);
  for(let i=0;i<3;i++)b.box(i===0?cream:copper,[0,.451-i*.115,1.587+i*.228],[1.062,.18,.281]);
  gable(kit,3.263,2.754,2.83,1.628,roof,roof);
  for(const s of [-1,1]){
    b.rod(wood,[0,4.38,1.623],[1.909*s,2.541,1.623],.127,6);
    b.rod(white,[0,4.526,1.627],[1.897*s,2.661,1.627],.087,6);
  }
  b.cyl(gold,[0,3.293,1.461],.384,.384,.146,[turn],10);
  dim.cyl(lamp,[0,3.293,1.553],.254,.254,.079,[turn],10);
  for(const [w,h] of [[.519,.049],[.049,.51]])b.box(wood,[0,3.293,1.631],[w,h,.046]);
  b.box(wood,[-.89,4.075,.245],[.517,1.641,.54]);
  b.box(red,[-.89,4.87,.246],[.66,.209,.651]);
  b.box(snow,[-.89,5.015,.246],[.698,.147,.673]);
  b.box(ink,[-.89,5.091,.246],[.45,.04,.45]);
}
export function village(root,tick){
  const kit=assembly(root),{b,dim,frame}=kit;
  b.rounded(trim,[-8,.138,.28],[7.642,.222,6.042],.105);
  b.rounded(snow,[-8,.278,.28],[7.703,.189,6.062],.092);
  cottage(kit,-7.92,.296,-2.17,.12,.896,"#ffd587",cobalt);
  cottage(kit,-9.66,.266,.82,.258,.778,red,wood);
  cottage(kit,-6.321,.29,.743,-.239,.952,cream,beet);
  frame([-8,.21,.31]);
  for(let i=0;i<4;i++){
    b.cyl(wood,[-.791,.643+i*.237,.824],.16,.158,.989,[turn],6);
    b.cyl(brass,[-.791,.643+i*.237,1.328],.137,.141,.051,[turn],6);
  }
  b.box(snow,[-.791,1.51,.848],[.472,.198,1.11]);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(.729+i*.54);
      b.box(wood,[x,.562,2.827],[.23,.87,.217]);
      b.box(snow,[x,1.04,2.827],[.28,.129,.299]);
    }
    b.box(copper,[1.896*s,.794,2.896],[2.537,.193,.119]);
    for(let i=0;i<6;i++){
      dim.ball(i%2?lamp:"#ff9b32",[s*(.838+.389*i),.8,2.982],.079,null,6);
    }
  }
  lights(kit,0,tick);
}

function plant({b,dim},x,y,z,r,order){
  b.cyl("#af4b36",[x,y+.311*r,z],.274*r,.2*r,.54*r,null,7);
  b.cyl(brass,[x,y+.55*r,z],.31*r,.31*r,.134*r,null,7);
  b.cyl(leaf,[x,y+1.071*r,z],.04,.067,.96*r,null,6);
  for(let i=0;i<4;i++){
    const a=i*turn+.45*order,dx=Math.cos(a),dz=Math.sin(a);
    b.rock(i%2?"#279650":"#8bd04e",[x+r*dx*.222,y+r*(.82+i*.142),z+r*dz*.222],
      [.321*r,.113*r,.196*r],[.21,-a,.64]);
  }
  for(let i=0;i<3;i++){
    const a=i*2.1;
    dim.rock(order%2?"#ff6c38":"#ffd076",[x+.171*Math.cos(a)*r,y+1.37*r+i*.086,z+.189*Math.sin(a)*r],[.157*r,.164*r,.163*r]);
  }
}
export function garden(root,tick){
  const kit=assembly(root),{b,dim,frame}=kit;
  frame([0,.136,-4.981]);
  b.rounded(cobalt,[0,.247,0],[7.251,.563,4.726],.254);
  b.rounded(ice,[0,.55,0],[7.298,.214,4.804],.094);
  b.rounded(leaf,[0,.81,0],[6.783,.424,4.08],.079);
  b.box(ink,[0,1.952,-1.82],[6.516,2.29,.254]);
  b.box("#198484",[0,1.983,0],[6.34,2.048,3.579]);
  b.box(mint,[0,2.797,0],[6.5,.119,3.978]);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const z=-1.417+i*.941;
      dim.box("#61dbad",[side*3.221,1.943,z],[.069,1.641,.83]);
      b.box(cobalt,[side*3.287,1.925,z+.497],[.133,1.991,.123]);
    }
  }
  // Curved greenhouse panes divided by brass glazing bars.
  const segments=14;
  const point=(i,z,r=1)=>{
    const a=Math.PI*i/segments;
    return [-3.393*r*Math.cos(a),2.755+1.691*r*Math.sin(a),z];
  };
  for(let i=0;i<segments;i++){
    b.triangle(i%2?"#50bda4":"#25949c",point(i,1.98),point(i+1,1.98),[0,2.75,1.98]);
    b.triangle(teal,point(i,-1.97),point(i+1,-1.97),[0,2.75,-1.97],true);
    for(let j=0;j<5;j++){
      const z=-2.084+j*.837,w=z+.837;
      const fill=["#219b9c","#8ceacc","#3ad0bb","#73ebcc","#239caa"][(i*3+j*7)%5];
      const g=(i+j)%3?b:dim;
      g.quad(fill,point(i,z),point(i,w),point(i+1,w),point(i+1,z));
      b.rod(ink,point(i,z,1.014),point(i,w,1.014),.036,5);
      b.rod(cream,point(i,z,1.028),point(i+1,z,1.028),.044,5);
    }
    b.rod(teal,point(i,2.141,1.022),point(i+1,2.141,1.022),.119,7);
    b.rod(snow,point(i,2.134,1.094),point(i+1,2.134,1.094),.074,7);
  }
  b.rod(brass,point(7,2.19,1.037),point(7,-2.181,1.037),.13,8);
  b.rod(snow,point(7,2.15,1.108),point(7,-2.176,1.108),.109,8);
  for(let k=0;k<9;k++){
    const x=(k-4)*.807;
    b.box(cream,[x,1.877,1.972],[.114,1.858,.109]);
    if(k%2===1)b.box(copper,[x,1.904,1.98],[.167,1.967,.135]);
    if(!k||k===8)continue;
    if(k!==4)plant(kit,x,.867,2.08,.892+(k%3)*.091,k);
  }
  b.box(ink,[0,1.893,2.033],[.796,1.982,.142]);
  dim.box(lamp,[0,2.096,2.117],[.642,1.324,.128]);
  b.box(leaf,[0,2.057,2.193],[.088,1.711,.067]);
  b.box(white,[0,2.818,1.979],[6.739,.149,.317]);
  b.cyl(cobalt,[0,3.621,2.109],.627,.627,.213,[turn],15);
  b.cyl(gold,[0,3.621,2.211],.528,.54,.077,[turn],15);
  for(const s of [-1,1])b.rock(leaf,[s*.165,3.641+s*.07,2.279],[.234,.106,.083],[0,0,s*.71]);
  b.box(leaf,[0,3.467,2.277],[.056,.309,.062]);
  lights(kit,1,tick);
}

export function station(root,tick){
  const kit=assembly(root),{b,dim,frame}=kit;
  frame([8.088,.07,.29]);
  b.rounded(cobalt,[0,.182,0],[6.47,.497,5.972],.184);
  b.rounded(cream,[0,.459,0],[6.533,.119,6.083],.058);
  b.box(beet,[0,1.694,-.742],[5.618,2.477,3.331]);
  b.box(ink,[0,.733,-.731],[5.682,.468,3.417]);
  b.box(white,[0,2.628,-.713],[5.706,.187,3.489]);
  for(const s of [-1,1]){
    pane(kit,2.83*s,1.738,.12,1.074,1.157,true,s*turn);
    pane(kit,2.83*s,1.738,-1.306,1.07,1.157,true,s*turn);
    for(let i=0;i<2;i++)pane(kit,(1.469+i*.847)*s,1.722,.972,.611,1.18);
    const top=[0,3.822,-.714];
    b.box(cobalt,[0,3.335,-.713+1.009*s],[6.17,.237,2.411],[s*.405]);
    b.box(snow,[0,3.466,-.713+1.041*s],[6.247,.197,2.396],[s*.405]);
    b.triangle(beet,[2.747*s,2.813,-2.496],[2.747*s,2.813,1.045],[2.747*s,top[1],top[2]]);
    b.box(ink,[s*2.578,1.283,2.319],[.161,1.711,.161]);
    b.box(gold,[s*2.578,1.508,2.319],[.184,.214,.189]);
    b.box(cobalt,[s*1.869,2.349,1.849],[2.151,.217,1.562],[.194]);
    b.box(white,[s*1.869,2.443,1.857],[2.152,.117,1.6],[.194]);
    for(let i=0;i<4;i++)dim.box(lamp,[s*(1.207+i*.405),2.085,2.512],[.245,.134,.223]);
    b.box(copper,[1.893*s,.957,1.917],[1.097,.102,.371]);
    for(const d of [-.38,.38])b.box(iron,[1.893*s+d,.741,1.917],[.091,.401,.309]);
  }
  b.box(cream,[0,2.788,.67],[2.175,4.801,2.682]);
  b.box(beet,[0,2.335,.989],[2.194,3.763,2.131]);
  for(const sign of [-1,1])b.box(white,[sign*.974,2.341,2.062],[.17,3.704,.149]);
  b.box(ink,[0,1.713,2.109],[1.26,1.568,.229]);
  b.cyl(ink,[0,2.465,2.112],.624,.624,.224,[turn],16);
  dim.cyl(lamp,[0,2.412,2.227],.509,.509,.081,[turn],16);
  dim.box("#ffd08a",[0,1.61,2.23],[.998,1.613,.093]);
  b.box(ink,[0,1.88,2.293],[.079,1.846,.056]);
  b.box(ink,[0,2.348,2.293],[1.09,.095,.073]);
  b.box(gold,[0,3.101,2.019],[2.339,.267,.286]);
  b.box(white,[0,3.228,2.075],[2.391,.097,.406]);
  b.box(cream,[0,4.279,1.709],[2.198,1.943,1.087]);
  b.box(cobalt,[0,5.176,1.171],[2.478,.261,2.746]);
  b.cone(ink,[0,6.136,1.162],1.926,1.834,4,[0,Math.PI/4,0]);
  b.cone(snow,[0,6.268,1.157],1.79,1.774,4,[0,Math.PI/4,0]);
  b.cyl(brass,[0,7.182,1.133],.058,.107,.759,null,6);
  b.ball(gold,[0,7.593,1.133],.134,null,8);
  b.cyl(ink,[0,4.228,2.244],.864,.864,.177,[turn],24);
  b.cyl(brass,[0,4.228,2.338],.826,.826,.159,[turn],24);
  dim.cyl(lamp,[0,4.228,2.435],.701,.707,.102,[turn],24);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    b.box(ink,[.608*Math.sin(a),4.228+.608*Math.cos(a),2.491],[.057,i%3?.091:.155,.053],[0,0,-a]);
  }
  b.box(ink,[0,4.49,2.589],[.069,.542,.082]);
  b.ball(beet,[0,4.228,2.649],.102,null,7);
  const hand=motion(root,8.088,4.298,.29+2.535,({b})=>b.box(ink,[0,.209,0],[.124,.517,.093]));
  tick.push((t,s)=>{hand.rotation.z=-s.hour*TAU/12});
  lights(kit,2,tick);
}
