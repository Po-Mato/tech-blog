import * as T from "./engine.js";
import {Batch,enamel,glow,turn,spriteLabel} from "./geometry.js";
import {snow as snowplane} from "./snow.js";
import {sea} from "./sea.js";
import {radar} from "./radar.js";
import {aurora} from "./aurora.js";
import {mix,TAU} from "../paint.js";

const snow="#fff8e9",tire="#12213a",steel="#7d9daf",rim="#e6eadf",lamp="#fff39a";
function bodyForm(g,livery){
  const {body:paint,stripe,accent:navy}=livery;
  // Station profiles run from the nose to the raised tail.
  const rings=[
    [-3.18,-.1,.075,.084],[-3.08,-.035,.4,.38],[-2.87,.006,.628,.542],
    [-2.46,.036,.75,.645],[-1.74,.056,.827,.737],[-.5,.016,.827,.808],
    [.51,-.02,.745,.722],[1.17,.003,.58,.537],[2.54,.156,.341,.334],
    [3.28,.26,.235,.218],[3.62,.285,.104,.118],[3.71,.28,.01,.012]
  ];
  const point=([z,y,rx,ry],a)=>[Math.sin(a)*rx,y+Math.cos(a)*ry,z];
  const n=24;
  for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
    const a=j*TAU/n,b=(j+1)*TAU/n;
    const l=rings[i-1],r=rings[i];
    const dot=Math.cos(a+Math.PI/n);
    const color=i===1?navy:i===2?stripe:dot<-.45?navy:dot<-.25?snow:i===8?stripe:i===10?navy:paint;
    g.quad(color,point(l,a),point(r,a),point(r,b),point(l,b));
  }
}
function wing(g,sign,p){
  const {body,stripe,accent}=p;
  // A swept, slightly dihedral airfoil with flaps, segmented tips and two pinstripes.
  const segments=[
    [.39,-1.43,1.01,.03,.261],[1.42,-1.39,.95,.05,.202],[2.07,-1.36,.94,.07,.189],
    [3.29,-1.16,.91,.14,.144],[3.51,-1.12,.9,.161,.146],[3.62,-1.105,.888,.18,.134],
    [3.79,-1.072,.871,.19,.134],[4.71,-.85,.84,.278,.107],[4.97,-.78,.77,.318,.102],
    [5.13,-.645,.676,.38,.082],[5.21,-.404,.486,.428,.065],[5.24,-.06,.316,.558,.041]
  ];
  const palette=[body,body,body,snow,body,snow,stripe,body,accent,accent,accent];
  const section=([x,lead,end,h,t])=>[
    [x*sign,h,lead],[x*sign,h+t*.71,lead+.057],[x*sign,h+t,lead+(end-lead)*.24],
    [x*sign,h+t*.52,end-.37],[x*sign,h+.016,end],[x*sign,h-t*.28,end-.23],
    [x*sign,h-t*.55,lead+.18]
  ];
  for(let i=0;i<segments.length-1;i++){
    const a=section(segments[i]),b=section(segments[i+1]);
    for(let j=0;j<a.length;j++){
      const next=(j+1)%a.length;
      const col=j===0&&i<7?stripe:j===3&&i<7?mix(palette[i],accent,.19):j>4?accent:palette[i];
      g.quad(col,a[j],a[next],b[next],b[j],sign<0);
    }
  }
  for(const [idx,flip] of [[0,true],[segments.length-1,false]]){
    const pts=section(segments[idx]);
    for(let j=2;j<pts.length;j++)g.triangle(accent,pts[0],pts[j-1],pts[j],flip);
  }
  g.rod(accent,[2.02*sign,.173,.61],[4.78*sign,.341,.501],.024,6);
  for(const x of [2.2,2.78,4.15])g.box(accent,[x*sign,.113+x*.058,.741],[.064,.056,.38],[.11,0,0]);
  // Raised winglet and a small tip light.
  g.rod(body,[5.07*sign,.34,-.21],[5.25*sign,.86,.39],.075,7,.026);
}
function motors(g,s,paint){
  const x=1.979*s;
  for(const [z,r1,r2,len,tone] of [
    [-.54,.47,.42,1.68,paint.body],[-1.42,.48,.46,.26,paint.stripe],
    [-1.641,.46,.431,.27,paint.accent],[-1.799,.45,.459,.074,steel],
    [-1.854,.4,.4,.055,tire],[-1.922,.279,.309,.114,paint.accent],
    [.375,.324,.45,.3,paint.body],[.63,.247,.32,.25,paint.accent],
    [.779,.25,.246,.155,steel],[.863,.205,.204,.04,tire]
  ])g.cyl(tone,[x,.145,z],r1,r2,len,[turn,0,0],18);
  const t=paint.accent;
  g.ball(paint.stripe,[x,.145,-2.029],[.195,.195,.25]);
  g.ball(rim,[x,.14,-1.19],[.142,.522,.23]);
  for(let j=0;j<4;j++){
    g.rounded(t,[x,.56,-.901+j*.113],[.324,.086,.08],.03,[.08,0,0]);
  }
  // Struts and short retractable skis, with non-uniform covers.
  g.rod(t,[s*.45,-.42,.35],[s*1.626,-.83,-.14],.057);
  g.rod(steel,[x,-.07,-.682],[s*1.68,-.915,-.271],.096);
  g.rounded(t,[s*1.68,-.909,-.205],[.34,.326,1.298],.154);
  g.rounded(paint.body,[s*1.68,-.867,-.228],[.37,.235,1.091],.114);
  g.rounded(paint.stripe,[s*1.68,-1.034,-.266],[.299,.054,1.423],.035);
}
function tail(g,p){
  const {body,stripe,accent}=p;
  for(const s of [-1,1]){
    const a=[.04*s,.315,1.764],b=[1.78*s,.437,2.516],c=[1.803*s,.413,2.908],e=[.093*s,.312,3.138];
    const low=([x,y,z])=>[x,y-.107,z];
    g.quad(body,a,b,c,e,s>0);g.quad(accent,low(a),low(b),low(c),low(e),s<0);
    for(const [t,u] of [[a,b],[b,c],[c,e]])g.quad(accent,t,low(t),low(u),u,s<0);
    g.rod(stripe,a,b,.052,8,.1);
    g.rounded(accent,[s*1.52,.393,2.674],[.18,.135,.59],.056,[0,.13*s,.03*s]);
    g.rounded(snow,[s*1.281,.387,2.65],[.106,.137,.67],.05,[0,.116*s,.03*s]);
  }
  const fin=[
    [1.462,.36],[2.391,1.52],[2.7,1.76],[3.195,1.748],[3.401,.381],[3.33,.19]
  ];
  const along=(f,k)=>[k*(.115-f[1]*.026),f[1],f[0]];
  for(const s of [-1,1]){
    const q=fin.map(f=>along(f,s));
    for(let j=2;j<q.length;j++)g.triangle(accent,q[0],q[j-1],q[j],s<0);
    const x=.131*s;
    g.quad(body,[x,.396,1.85],[x,1.626,2.742],[x,1.596,3.03],[x,.382,2.925],s<0);
    g.quad(snow,[x*1.021,.383,2.127],[x*1.021,1.391,2.85],[x*1.021,1.371,3.039],[x*1.021,.394,2.363],s<0);
  }
  for(let j=0;j<fin.length;j++){
    const next=fin[(j+1)%fin.length];
    g.quad(j===2?stripe:accent,along(fin[j],-1),along(fin[j],1),along(next,1),along(next,-1));
  }
  g.ball(lamp,[0,1.781,3.049],[.083,.085,.096]);
  g.cyl(rim,[0,-.036,2.91],.06,.041,.46,[.37,0,0]);
  g.cyl(tire,[0,-.226,2.85],.121,.121,.085,[0,0,turn],12);
}
function cabin(g,p){
  const {body,accent}=p;
  // Faceted glass in three tones with a padded sill and two cabin frames.
  g.ball(accent,[0,.511,-.564],[.722,.556,1.53],[.085,0,0],28);
  g.ball(p.glass,[0,.632,-.577],[.665,.797,1.44],[.085,0,0],28);
  g.ball("#a2faff",[-.268,1.334,-.864],[.109,.038,.314],[-.021,-.06,.442]);
  for(const [z,rx,ry] of [[-1.22,.619,.758],[.171,.578,.648]]){
    const arc=Array.from({length:15},(_,i)=>{
      const a=i/14*Math.PI;
      return [rx*Math.cos(a),.632+ry*Math.sin(a),z+.075*Math.sin(a)];
    });
    for(let j=1;j<arc.length;j++)g.rod(accent,arc[j-1],arc[j],.0455,8);
  }
  for(const s of [-1,1]){
    g.rod(snow,[.635*s,.723,-1.22],[.631*s,.71,.221],.04);
    g.rounded(accent,[s*.765,.066,-1.665],[.132,.217,.204],.033);
    g.rounded(snow,[s*.832,.066,-1.686],[.06,.154,.152],.027);
    g.rod(steel,[.31*s,-.39,-2.229],[.32*s,-.54,-2.85],.023);
  }
  g.cyl(accent,[0,-.074,-3.181],.156,.154,.06,[turn,0,0]);
  g.ball("#718ba7",[0,-.074,-3.213],[.116,.116,.061]);
  g.ball("#ddfaff",[-.031,-.048,-3.281],[.033,.033,.011]);
  g.rod(body,[0,.58,.911],[0,1.098,1.021],.061,8,.031);
  g.ball(lamp,[0,1.09,1.015],.057);
  g.cyl(accent,[0,-.627,-1.419],.24,.218,.236);
  g.ball(steel,[0,-.816,-1.415],[.241,.179,.252]);
  g.cyl(tire,[0,-.86,-1.617],.09,.125,.18,[turn,0,0]);
  g.ball("#8ce6ff",[0,-.866,-1.72],[.087,.089,.047]);
  for(let j=0;j<5;j++)g.box(accent,[0,.659-j*.033,1.001+j*.114],[.347,.046,.06],[-.26,0,0]);
}
function prop(){
  const g=new Batch();
  for(let i=0;i<3;i++){
    const a=i*TAU/3;
    const blade=(r,y=.145)=>[Math.sin(a)*r,Math.cos(a)*r+y,0];
    g.rod(tire,blade(.059),blade(.706),.081,9,.093);
    g.rod(tire,blade(.695),blade(1.048),.096,9,.061);
    g.rod("#ffdf88",blade(.99),blade(1.091),.072,9,.032);
  }
  return g;
}
const types=[null,snowplane,sea,radar,aurora];
export function aircraft(livery,ghost=false){
  if(types[livery.frame])return types[livery.frame](livery,ghost);
  const g=new Batch(),lights=new Batch();
  bodyForm(g,livery);
  for(const s of [-1,1]){
    wing(g,s,livery);motors(g,s,livery);
    lights.ball(s<0?"#ff302a":"#4affa2",[s*5.235,.82,.345],.087);
    lights.ball("#ffc55a",[s*1.979,.145,.883],[.122,.122,.065]);
    lights.ball("#ecfaff",[s*2.55,.107,-1.303],[.12,.056,.147]);
  }
  lights.ball("#fff3db",[0,1.787,3.06],.065);
  tail(g,livery);cabin(g,livery);
  const root=new T.Group();
  if(ghost){
    root.add(g.mesh(new T.MeshBasicMaterial({color:0xb9f8ff,opacity:.177,transparent:true,depthWrite:false})));
    root.add(lights.mesh(glow()));return {root,spin:()=>{}};
  }
  root.add(g.mesh(enamel()));root.add(lights.mesh(glow()));
  const props=[],propeller=prop().mesh(enamel());
  const blur=new T.Mesh(new T.CircleGeometry(1.096,40),
    new T.MeshBasicMaterial({color:0xd7ebff,transparent:true,opacity:.092,depthWrite:false,side:T.DoubleSide}));
  for(const s of [-1,1]){
    const motor=new T.Group(),blade=propeller.clone(),disk=blur.clone();
    blade.position.y=-.145;
    motor.add(blade,disk);motor.position.set(s*1.979,.145,-1.966);
    props.push(motor);root.add(motor);
  }
  // Original insignia and a painted flight number above the main planes.
  const crest=spriteLabel(256,256,c=>{
    c.translate(128,128);
    c.fillStyle=livery.accent;c.beginPath();c.arc(0,0,115,0,TAU);c.fill();
    c.strokeStyle=snow;c.lineWidth=12;c.beginPath();c.arc(0,0,100,0,TAU);c.stroke();
    c.lineCap="round";
    for(let i=0;i<6;i++){
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-74);c.moveTo(0,-48);c.lineTo(-21,-64);c.moveTo(0,-48);c.lineTo(21,-64);c.stroke();
      c.rotate(Math.PI/3);
    }
  });
  const number=spriteLabel(256,210,c=>{
    c.fillStyle=livery.accent;c.textAlign="center";c.textBaseline="middle";
    c.font="900 183px Frost,Arial,sans-serif";c.fillText("26",128,110);
  });
  for(const s of [-1,1]){
    const symbol=new T.Mesh(new T.PlaneGeometry(.945,.937),s>0?number:crest);
    symbol.position.set(s*2.852,.347,-.135);
    symbol.rotation.set(-turn+.056,0,.057*s);
    root.add(symbol);
  }
  return {root,spin:t=>{props.forEach((motor,i)=>motor.rotation.z=t*(i===0?1:-1))}};
}
