// Twin-boom pusher. The dark belt, mast, rotating disc and luminous sweep
// are structural parts, not a graphic facing the camera.
import * as T from "./engine.js";
import {Batch,enamel,glow} from "./geometry.js";
import {assembly,hull,foil,glass,fan,both,port,ivory,metal,dark,ink} from "./frame-kit.js";
import {TAU} from "../paint.js";

function radome(a,p){
  for(const s of both){
    a.g.rod(p.accent,[s*.317,.35,.217],[s*.724,1.41,.648],.085);
    a.g.rod(metal,[s*.24,.224,1.29],[s*.581,1.384,.321],.054);
    a.g.rod(p.body,[s*.558,.316,-.246],[s*.498,1.45,.477],.082);
  }
  a.g.cyl(p.accent,[0,1.263,.484],.692,.474,.15,null,24);
  a.g.cyl(metal,[0,1.365,.484],.455,.495,.19,null,24);
  const r=new Batch(),strip=new Batch();
  r.cyl(p.accent,[0,-.139,0],1.377,.72,.176,null,36);
  r.cyl(ink,[0,.013,0],1.395,1.378,.157,null,36);
  r.cyl(p.stripe,[0,.117,0],1.339,1.401,.061,null,36);
  r.cyl(ivory,[0,.181,0],.922,1.339,.091,null,36);
  r.cyl(p.accent,[0,.249,0],.423,.921,.056,null,36);
  r.cyl(p.body,[0,.296,0],.342,.424,.075,null,28);
  r.ball(ivory,[0,.327,0],[.22,.07,.22]);
  for(let i=0;i<18;i++){
    const t=TAU*i/18;
    const at=(ratio,h)=>[ratio*Math.sin(t),h,ratio*Math.cos(t)];
    const b=(i%6)<2;
    strip.rod(b?"#6cffed":p.stripe,at(1.397,-.03),at(1.397,.051),b?.031:.018);
    if(i%6===0){
      r.rod(p.body,at(1.316,.149),at(.927,.236),.088);
      r.rod(ivory,at(.908,.234),at(.466,.299),.052);
    }
  }
  if(a.ghost){
    a.g.cyl(p.body,[0,1.545,.484],1.406,1.311,.305,null,36);
  }else{
    const group=new T.Group();
    group.add(r.mesh(enamel()),strip.mesh(glow()));
    a.rotate(group,[0,1.573,.484],"y",.049);
  }
}
function boom(a,s,p){
  const {g,lights}=a,x=1.757*s;
  hull(g,[
    [-1.824,.064,.039,.046],[-1.653,.043,.224,.213],[-1.482,.056,.275,.272],
    [-1.167,.062,.307,.33],[-.947,.065,.342,.348],[-.217,.118,.32,.318],
    [.712,.151,.25,.241],[1.971,.246,.156,.152],[2.599,.264,.142,.128],[3.421,.29,.095,.129],[3.689,.298,.026,.027]
  ],(i,c)=>i===2||i===8?p.stripe:i===1||i===3||c<-.34?p.accent:i===7&&c<.49?ivory:p.body,x,16);
  g.rod(metal,[x,.072,-1.803],[x,.061,-2.086],.05,6,.026);
  lights.ball(port(s),[x,.061,-2.09],.032);
  foil(g,s,[[.245,1.752,1.784,3.512,.139],[.645,1.78,2.246,3.54,.116],[1.093,1.858,2.564,3.579,.089],
    [1.286,1.9,2.738,3.607,.07],[1.511,1.94,2.923,3.614,.037],[1.552,1.96,2.986,3.58,.024]],
    [p.body,p.body,p.accent,p.stripe,ivory],p.accent,p.stripe,true);
  lights.ball("#fcf5af",[1.963*s,1.559,3.275],.068);
  foil(g,s,[[.001,.449,2.648,3.548,.073],[1.339,.479,2.643,3.535,.073],
    [1.864,.501,2.626,3.527,.069],[2.201,.519,2.934,3.508,.032]],[ivory,p.stripe,p.body],p.accent,p.accent);
  g.rod(dark,[s*1.734,-.05,.561],[s*1.788,-.282,.812],.063);
  g.ball(metal,[s*1.786,-.292,.835],[.076,.11,.23]);
  g.rod(p.stripe,[s*1.923,.34,2.738],[s*1.927,.603,3.217],.043);
}

export function radar(p,ghost){
  const a=assembly(ghost),{g,lights}=a;
  hull(g,[
    [-3.564,-.154,.036,.037],[-3.382,-.15,.373,.359],[-3.234,-.144,.438,.416],
    [-2.993,-.122,.52,.468],[-2.514,-.063,.706,.571],[-1.777,.026,.883,.697],
    [-.823,.005,.837,.713],[-.235,-.025,.741,.602],[.459,-.009,.577,.488],
    [1.021,.032,.415,.348],[1.243,.056,.366,.315],[1.39,.093,.217,.226],[1.61,.092,.143,.141]
  ],(i,c)=>i<3?dark:i===3||i===10?p.stripe:i===11||i===12||c<-.439?p.accent:c<-.084?ivory:p.body);
  g.ball(p.glass,[0,-.273,-3.401],[.208,.166,.167]);
  g.rod(dark,[0,-.333,-3.434],[0,-.382,-3.724],.039,7,.012);
  glass(g,p,0,.456,-1.653,.713,.847,1.053);
  fan(a,p,[0,.078,1.656],1.226,5,-1);
  for(const s of both){
    foil(g,s,[
      [.369,.05,-1.474,.895,.197],[1.785,.124,-1.104,.781,.166],[2.443,.158,-.918,.756,.124],
      [3.648,.231,-.666,.735,.104],[3.862,.266,-.625,.728,.095],[4.036,.312,-.599,.738,.083],
      [4.98,.583,-.417,.729,.056],[5.145,.746,-.32,.764,.042],[5.256,1.18,.054,.849,.028]
    ],[p.body,p.stripe,p.body,ivory,p.accent,p.body,p.stripe,p.accent],p.accent,ivory);
    lights.ball(port(s),[s*5.238,1.168,.109],.085);
    g.rod(dark,[2.217*s,.193,.459],[3.75*s,.302,.451],.016);
    g.rod(dark,[3.733*s,.309,.455],[4.92*s,.601,.475],.016);
    g.rod(metal,[s*2.901,.28,-.783],[s*2.901,.293,-1.357],.049,8,.027);
    for(const x of [2.57,3.426,4.371]){
      const h=.154+(x-2.3)*.078+Math.max(0,x-3.69)*.18;
      g.rod(p.accent,[s*x,h+.062,.448],[s*x,h+.007,.767],.023);
    }
    boom(a,s,p);
  }
  radome(a,p);
  return a.finish();
}
