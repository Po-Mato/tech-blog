// A compact high-lift survey biplane with a radial cowling and paired skis.
import {assembly,hull,foil,glass,fan,beacon,flake,both,port,ivory,metal,dark,ink,meridian} from "./frame-kit.js";
import {TAU} from "../paint.js";

function runners(g,s,p){
  const x=s*1.07;
  const path=[[-2.4,-1.155,.04],[-2.29,-1.34,.141],[-1.94,-1.475,.237],[-1.65,-1.52,.248],
    [.06,-1.52,.24],[.29,-1.49,.219],[.44,-1.43,.102]];
  const point=(i,edge,offset)=>[x+edge*path[i][2],path[i][1]+offset,path[i][0]];
  for(let i=0;i<path.length-1;i++){
    const color=i===2?p.stripe:p.body;
    g.quad(color,point(i,-1,0),point(i+1,-1,0),point(i+1,1,0),point(i,1,0));
    g.quad(ink,point(i,-1,-.092),point(i,1,-.092),point(i+1,1,-.092),point(i+1,-1,-.092));
    for(const side of both){
      g.quad(dark,point(i,side,0),point(i,side,-.092),point(i+1,side,-.092),point(i+1,side,0));
    }
  }
  g.rod(ink,[x,-1.31,-.43],[x,-1.46,-1.46],.081);
  g.rod(metal,[s*.435,-.4,-1.68],[x,-1.407,-1.07],.067);
  g.rod(p.accent,[s*.59,-.52,-.13],[x,-1.407,-1.07],.067);
  g.rod(ink,[x,-1.37,-1.07],[0,-1.37,-1.07],.038);
  g.rod(p.accent,[s*.41,-.55,-1.34],[0,-1.37,-1.07],.047);
  g.rod(metal,[x,-1.35,-1.07],[x,-1.51,-1.07],.139);
  g.rod(dark,[s*.41,-.584,-2.05],[x,-1.165,-2.354],.018);
}
export function snow(p,ghost){
  const a=assembly(ghost),{g,lights}=a;
  hull(g,[
    [-2.51,.004,.617,.64],[-2.27,.007,.806,.802],[-1.57,.045,.837,.769],[-1.28,.043,.835,.725],
    [-1.17,.034,.816,.709],[-.457,.072,.76,.724],[.633,.115,.679,.628],[1.32,.174,.545,.511],
    [2.176,.247,.348,.328],[2.44,.25,.302,.291],[2.6,.264,.279,.27],[3.36,.286,.16,.165],[3.579,.31,.025,.034]
  ],(i,c)=>c<-.58?p.accent:c<-.26?ivory:i===3||i===9?p.stripe:i===4||i===10?p.accent:p.body);
  for(const [z,r1,r2,len,tone] of [
    [-2.24,.853,.863,.508,p.body],[-2.538,.874,.87,.145,p.stripe],[-2.673,.867,.824,.14,p.accent],
    [-2.756,.81,.766,.058,metal],[-2.8,.774,.753,.052,ink],[-2.866,.32,.294,.137,p.accent]
  ])g.cyl(tone,[0,0,z],r1,r2,len,meridian,26);
  for(let i=0;i<11;i++){
    const t=TAU*i/11;
    const r=(m,z)=>[Math.sin(t)*m,Math.cos(t)*m,z];
    g.rod(metal,r(.318,-2.823),r(.623,-2.842),.114,6,.172);
    g.rod(dark,r(.422,-2.84),r(.632,-2.845),.168,6,.14);
    g.ball(ivory,r(.792,-2.767),.024);
  }
  fan(a,p,[0,0,-2.999],1.476,4,1);
  glass(g,p,0,.548,.562,.634,.733,1.036);
  for(const s of both){
    const deck=[[.005,1.351,-2.108,-.187,.132],[.66,1.351,-2.108,-.187,.131],[2.78,1.395,-1.987,-.148,.122],
      [3.628,1.434,-1.934,-.126,.112],[3.76,1.44,-1.924,-.121,.11],[4.159,1.46,-1.893,-.112,.11],
      [4.679,1.48,-1.842,-.095,.096],[4.951,1.505,-1.76,-.166,.077],[5.108,1.563,-1.59,-.305,.048],
      [5.199,1.612,-1.297,-.605,.02]];
    foil(g,s,deck,[p.accent,p.body,p.body,ivory,p.stripe,p.body,p.accent,p.accent,p.stripe],p.accent,p.stripe);
    const lower=deck.map(([x,y,b,e,t])=>[x*.928,y-1.749,b+.68,e+.58,t*.936]);
    foil(g,s,lower,[p.body,p.body,p.stripe,p.accent,ivory,p.body,p.body,p.stripe,p.accent],p.accent,p.stripe);
    if(!ghost)flake(g,s*2.997,1.55,-1.203,.507,ivory,s*.047);
    lights.ball(port(s),[s*5.171,1.624,-1.091],.079);
    lights.ball("#fff8b5",[s*4.728,-.17,-.315],.077);
    for(const z of [-1.56,-.49]){
      const A=[s*3.44,1.461,z],B=[s*3.207,-.278,z+.575];
      g.rod(p.accent,A,B,.083);
      g.rod(p.stripe,[s*3.32,.55,z+.315],[s*3.28,.234,z+.413],.089);
      g.rod(ink,[s*.986,1.385,z-.25],[s*.567,.27,z+.185],.061);
      g.rod(metal,[s*.83,-.275,z+.54],A,.019);
      g.rod(metal,[s*1.173,1.384,z-.1],B,.019);
    }
    g.rod(dark,[s*3.423,1.419,-.449],[s*3.2,-.288,-.936],.044);
    runners(g,s,p);
    // Exhaust stacks, fabric seam and a short tailplane.
    g.rod(metal,[s*.662,-.263,-2.16],[s*.82,-.272,-1.61],.095);
    g.rod(dark,[s*.827,-.272,-1.61],[s*.837,-.272,-1.536],.082);
    g.rod(p.stripe,[s*.604,.264,1.036],[s*.249,.298,2.808],.043);
    foil(g,s,[[.04,.391,2.125,3.36,.096],[1.24,.416,2.418,3.416,.081],
      [1.575,.434,2.587,3.455,.045],[1.857,.457,2.865,3.427,.02]],[p.stripe,ivory,p.body],p.accent,p.body);
  }
  foil(g,1,[[.27,0,1.89,3.526,.105],[.88,0,2.24,3.54,.095],[1.346,0,2.59,3.57,.076],
    [1.583,0,2.751,3.529,.06],[1.772,0,2.893,3.474,.02]],[p.body,p.accent,ivory,p.stripe],p.accent,null,true);
  beacon(lights,[0,1.774,3.18],"#ff5138",.73);
  g.rod(dark,[0,.044,2.88],[0,-.249,3.49],.058);
  g.rod(metal,[0,-.238,3.39],[0,-.239,3.76],.058);
  return a.finish();
}
