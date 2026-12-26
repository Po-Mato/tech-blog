// Research aircraft with a pair of counter-rotating ducted fans.
import {assembly,hull,glass,foil,fan,both,port,ivory,metal,dark,ink,meridian,flake} from "./frame-kit.js";
import {TAU,mix} from "../paint.js";

function duct(a,p,s){
  const {g,lights}=a;
  const x=3.99*s,y=.259;
  // A closed swept shroud with a rounded lip and internal guide vanes.
  const cross=[
    [1.193,-.367],[1.227,-.186],[1.153,.594],[1.121,.69],[1.075,.936],[.983,.96],
    [.912,.838],[.971,.256],[.998,-.197],[1.038,-.354],[1.098,-.419]
  ];
  const palette=[p.stripe,p.body,p.accent,p.accent,metal,dark,ink,dark,p.accent,ivory,p.stripe];
  const point=(ang,r,z)=>[x+r*Math.sin(ang),y+r*Math.cos(ang),z+.02*Math.cos(ang)];
  const shape=(i,j)=>point(TAU*i/36,...cross[j%cross.length]);
  for(let i=0;i<36;i++){
    for(let j=0;j<cross.length;j++){
      const paint=j===1&&i%12<2?p.stripe:palette[j];
      g.quad(paint,shape(i,j),shape(i+1,j),shape(i+1,j+1),shape(i,j+1));
    }
    if(i%9===0){
      const dir=i*TAU/36;
      g.rod(metal,point(dir,.127,.459),point(dir,.935,.679),.048,8,.064);
    }
  }
  g.cyl(p.accent,[x,y,.426],.175,.162,.685,meridian,20);
  g.cyl(metal,[x,y,.783],.148,.177,.102,meridian,18);
  fan(a,p,[x,y,.047],.893,9,s*.759,true);
  lights.tube("#b5fbff",[x,y,-.399],1.083,.03,null,TAU,36);
  lights.tube("#57f5ff",[x,y,.937],.975,.047,null,TAU,36);
  lights.ball("#e3fff9",[x,y,.833],[.116,.116,.058]);
  lights.ball(port(s),[x+s*1.214,y,-.116],[.086,.08,.109]);
  for(let j=0;j<4;j++){
    const z=.089+j*.113;
    g.rod(p.accent,[x-.24,1.412,z],[x+.24,1.416,z],.033,6);
  }
  const line=[x+s*.97,y+.546,-.14];
  g.rod(p.body,line,[s*5.248,1.261,.825],.108,8,.047);
  lights.rod("#82fdfb",[s*5.138,1.029,.395],[s*5.24,1.284,.844],.034);
}
function feather(a,p,s){
  const {g,lights}=a;
  foil(g,s,[[.281,.028,-2.175,2.91,.276],[1.116,.041,-1.864,2.729,.217],
    [1.814,.15,-1.003,2.51,.177],[1.995,.179,-.816,2.45,.162],[2.12,.192,-.727,2.429,.16],
    [2.689,.237,-.316,2.148,.139],[2.82,.252,-.143,1.031,.12],[2.94,.241,.048,.69,.09]
  ],[p.body,p.body,ivory,p.accent,p.body,p.stripe,p.accent],mix(dark,p.accent,.25),p.stripe);
  // Offset stabilisers: canted in side profile and strongly splayed.
  foil(g,s,[[.084,1.256,.594,2.949,.139],[.737,1.714,1.152,3.007,.096],
    [1.315,2.174,1.853,3.317,.067],[1.486,2.32,2.062,3.38,.053],
    [1.789,2.571,2.423,3.531,.038],[1.858,2.634,2.54,3.563,.019]],
    [p.accent,p.body,p.stripe,p.accent,ivory],p.accent,null,true);
  lights.rod(port(s),[2.164*s,1.336,1.871],[s*2.607,1.854,2.543],.031);
  g.rod(p.accent,[.669*s,.267,2.077],[s*2.338,.249,1.698],.021);
  // Short canards set forward of the main airfoil.
  foil(g,s,[[.387,-.016,-2.656,-1.763,.087],[1.646,.067,-2.087,-1.425,.064],
    [2.03,.111,-1.839,-1.344,.059],[2.249,.143,-1.662,-1.309,.032]],
    [p.stripe,ivory,p.accent],p.accent,ivory);
  g.rod(metal,[s*2.136,.111,-1.881],[s*2.136,.143,-1.23],.041,7,.026);
  lights.ball("#77f9fe",[s*2.139,.112,-1.899],.056);
}

export function aurora(p,ghost){
  const a=assembly(ghost),{g,lights}=a;
  hull(g,[
    [-3.811,-.219,.03,.028],[-3.26,-.123,.339,.197],[-2.693,-.069,.503,.316],
    [-2.244,-.041,.648,.433],[-1.795,.014,.768,.532],[-.875,.057,.949,.68],
    [-.135,.072,1.024,.774],[.381,.084,1.069,.794],[1.054,.076,.974,.707],
    [1.698,.064,.802,.605],[2.414,.033,.652,.454],[2.734,.012,.563,.402],
    [2.803,.009,.493,.36],[3.199,-.008,.294,.222],[3.481,-.064,.055,.038]
  ],(i,c)=>i===1?dark:i===2||i===10?p.stripe:c<-.42?ink:c<-.23?ivory:i>10?p.accent:p.body,0,16);
  glass(g,p,0,.457,-.954,.759,.73,1.575);
  for(const s of both){
    feather(a,p,s);
    duct(a,p,s);
    hull(g,[
      [-.384,.312,.096,.111],[.392,.332,.203,.234],[1.19,.31,.317,.279],
      [2.345,.096,.303,.298],[2.931,.036,.246,.231],[3.007,.043,.229,.21]
    ],(i,c)=>i>3?metal:c>0?p.accent:p.stripe,s*.953,14);
    g.cyl(dark,[.95*s,.034,3.028],.193,.23,.104,meridian,18);
    lights.tube("#62f7ff",[.95*s,.033,3.091],.132,.034,null,TAU,22);
    lights.ball(ivory,[.954*s,.027,3.132],[.109,.095,.077],null,12);
    g.rod(p.stripe,[s*.086,-.133,-3.654],[s*.572,.194,-2.201],.048);
    g.rod(dark,[s*.58,.171,-2.218],[s*.967,.292,-.37],.072);
    lights.rod("#b6faff",[s*.743,.247,-1.616],[s*.929,.323,-.676],.035);
    g.rod(p.accent,[s*.647,-.331,-.834],[s*.863,-.64,.431],.088);
    g.rod(dark,[s*.863,-.632,.418],[s*.757,-.49,1.638],.092);
  }
  if(!ghost)flake(g,0,.844,1.009,.524,ivory);
  g.rod(p.accent,[0,-.216,-3.68],[0,-.228,-3.935],.048,6,.019);
  lights.ball("#fff7a9",[0,-.23,-3.94],.035);
  return a.finish();
}
