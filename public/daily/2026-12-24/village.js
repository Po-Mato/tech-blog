// Seoul in miniature. Units are centimetres on a ten-centimetre square stage.
// Bake the little parts together once. Only the camera angle changes on a drag.
import * as T from "./three.js";
const PI=Math.PI,TAU=2*PI,angle=.236;
const ice=0xf6fbff,blueIce=0xc4dbf4,red=0xae2527,gold=0xffb634,oak=0x813c27;
const sine=Math.sin,cosine=Math.cos;
const cache=new Map();
function geometry(key,build){
  if(!cache.has(key))cache.set(key,build());
  return cache.get(key);
}
function newBatch(){
  const pos=[],col=[],norm=[],index=[];
  const p=new T.Vector3(),n=new T.Vector3(),c=new T.Color();
  const add=(geo,matrix,hex)=>{
    const {position,normal}=geo.attributes;
    const base=pos.length/3,inv=matrix.clone().invert().transpose();
    c.set(hex);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(matrix);
      n.fromBufferAttribute(normal,i).transformDirection(inv);
      pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);
    }
    if(geo.index)for(const i of geo.index.array)index.push(i+base);
    else for(let i=0;i<position.count;i++)index.push(base+i);
  };
  const mesh=material=>{
    const g=new T.BufferGeometry();
    for(const [key,values] of [["position",pos],["normal",norm],["color",col]])g.setAttribute(key,new T.Float32BufferAttribute(values,3));
    g.setIndex(index);
    return new T.Mesh(g,material);
  };
  return {add,mesh};
}
function village(place){
  const solid=newBatch(),shine=newBatch(),halos=[];
  let model=new T.Matrix4(),seed=112;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function frame(x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    return new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,"YXZ"))
      .scale(new T.Vector3(w,h,d)).setPosition(x,y,z).premultiply(model);
  }
  function at(x,y,z,a,f,s=1){
    const outer=model;model=frame(x,y,z,s,s,s,0,a);f();model=outer;
  }
  function box(x,y,z,w,h,d,c,bev=0,rx=0,rz=0,lit=false){
    const geo=bev?geometry([w,h,d,bev].join(","),()=>new T.RoundedBoxGeometry(w,h,d,1,bev)):
      geometry("unit",()=>new T.BoxGeometry(1,1,1));
    (lit?shine:solid).add(geo,frame(x,y,z,bev?1:w,bev?1:h,bev?1:d,rx,0,rz),c);
  }
  function ball(x,y,z,w,h,d,c,lit=false,detail=10){
    const geo=geometry("orb"+detail,()=>new T.SphereGeometry(1,detail,Math.max(5,detail*.65|0)));
    (lit?shine:solid).add(geo,frame(x,y,z,w,h,d),c);
  }
  function cyl(x,y,z,rTop,rBottom,h,c,sides=16,rx=0,rz=0,lit=false){
    const ratio=rTop/rBottom;
    const geo=geometry("cyl"+ratio.toFixed(4)+"-"+sides,()=>new T.CylinderGeometry(ratio,1,1,sides));
    (lit?shine:solid).add(geo,frame(x,y,z,rBottom,h,rBottom,rx,0,rz),c);
  }
  function rail(x1,y1,z1,x2,y2,z2,r,c,lit=false){
    const dir=new T.Vector3(x2-x1,y2-y1,z2-z1);
    const geo=geometry("pole",()=>new T.CylinderGeometry(1,1,1,7));
    const m=new T.Matrix4().compose(new T.Vector3((x1+x2)/2,(y1+y2)/2,(z1+z2)/2),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),new T.Vector3(r,dir.length(),r));
    (lit?shine:solid).add(geo,m.premultiply(model),c);
  }
  function glow(x,y,z,r,color=0xffd372){
    const v=new T.Vector3(x,y,z).applyMatrix4(model);
    halos.push({v,r,c:"#"+color.toString(16).padStart(6,"0")});
  }
  function bulb(x,y,z,r=.033,color=0xffecae,light=true){
    ball(x,y,z,r,r,r,color,true,8);
    if(light)glow(x,y,z,r*5,color);
  }
  function star(x,y,z,r){
    const shape=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*PI/5,rr=(i%2?.48:1);
      const point=[sine(a)*rr,cosine(a)*rr];
      if(i)shape.lineTo(...point);else shape.moveTo(...point);
    }
    shape.closePath();
    const geo=geometry("star",()=>new T.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:true,bevelThickness:.09,bevelSize:.065,bevelSegments:2,curveSegments:2}));
    shine.add(geo,frame(x,y,z,r,r,r),0xffdf80);glow(x,y,z,.7,0xffc43d);
  }
  function shadow(x,z,w,d,y=.035){
    ball(x,y,z,w,.039,d,0xa4bfdc,false,18);
  }
  function fir(x,z,H,party=false,y=0){
    const s=H/2;
    at(x,y,z,0,()=>{
      shadow(0,0,.64,.48,.027);
      cyl(0,.23,0,.083,.107,.46,oak);
      const layers=party?5:4;
      for(let i=0;i<layers;i++){
        const u=i/(layers-1),r=.58-.35*u,h=.8-u*.15,b=.21+u*1.12;
        cyl(0,b+h/2,0,0,r,h,i%2?0x146355:0x105047,15);
        const f=party?.17:.13;
        cyl(0,b+h/2+f*.54,0,0,r*(1-f*.87),h-f,ice,15);
        const count=party?12:7;
        for(let j=0;j<count;j++){
          const a=j*TAU/count+i*.48,cr=r*(1-f*.88);
          ball(cr*sine(a)*.88,b+f+.033,cr*cosine(a)*.88,
          r*.19,.036+random()*.058,r*.2,ice,false,7);
        }
      }
      if(party){
        for(let i=0;i<77;i++){
          const a=i*.358,v=i/77,h=.31+1.5*v,rad=.535-.412*v+.025*cosine(9*v);
          const x=sine(a)*rad,z=cosine(a)*rad;
          if(i%3)bulb(x,h,z,.026, i%7 ? 0xffde85:0xff7548,i%2===0&&z>-.1);
          else ball(x,h,z,.052,.057,.052,i%2?0xe51a2c:gold);
        }
        star(0,2.04,0,.164);
        glow(0,.9,.38,.76);
      }
    },s);
  }
  function lamp(x,z,s=1){
    at(x,.01,z,0,()=>{
      shadow(0,0,.16,.11);
      cyl(0,.08,0,.06,.115,.16,0x26364b);
      cyl(0,.51,0,.022,.036,.86,0x23374a);
      cyl(0,.9,0,.128,.075,.065,gold,8);
      cyl(0,1.047,0,.126,.087,.245,0xffe5a6,6,0,0,true);
      cyl(0,1.24,0,.025,.17,.15,0x254854,6);
      cyl(0,1.273,0,.02,.15,.131,ice,6);
      for(let j=0;j<6;j++)rail(.08*sine(j*PI/3),.91,.08*cosine(j*PI/3),.128*sine(j*PI/3),1.18,.128*cosine(j*PI/3),.011,oak);
      glow(0,1.05,0,.64,0xffad36); glow(0,1.05,0,.34,0xffd274);
      ball(0,1.37,0,.035,.045,.035,gold);
    },s);
  }
  function present(x,z,s,c,a=0){
    at(x,.033,z,a,()=>{
      shadow(.015,0,.57,.51);
      box(0,.42,0,1,.86,.9,c,.058);
      box(0,.79,0,1.06,.19,.95,c,.04);
      const band=c===gold?red:gold;
      box(0,.45,0,.165,.92,.97,band);box(0,.45,0,1.08,.92,.15,band);
      for(const d of [-1,1]){
        const t=geometry("bow",()=>new T.TorusGeometry(.165,.047,5,12));
        solid.add(t,frame(d*.149,.99,0,1,.54,1,0,0,d*.43),band);
      }
    },s);
  }
  function snowman(x,z,scale){
    at(x,.065,z,.39,()=>{
      shadow(0,0,.422,.29);
      ball(0,.31,0,.352,.365,.337,ice,false,22);ball(0,.808,0,.28,.27,.272,0xfffffb,false,22);
      cyl(0,.586,0,.284,.31,.098,red,24);
      box(.125,.467,.30,.125,.334,.041,red,.017,0,.22);
      box(.15,.36,.324,.121,.042,.015,0xffd990,0,0,.22);
      for(let i=0;i<2;i++)ball(0,.28+i*.145,.33,.031,.035,.026,0x423535);
      for(const d of [-1,1]){
        ball(.097*d,.818,.246,.028,.032,.022,0x281d2e);
        ball(.159*d,.753,.214,.044,.025,.026,0xf59d83);
        rail(d*.249,.44,0,d*.56,.674,.035,.023,oak);
        rail(d*.477,.607,.03,d*.476,.71,.03,.015,oak);
      }
      cyl(0,.772,.328,.009,.046,.174,0xff7011,12,PI/2);
      ball(.025,1,0,.266,.205,.267,0xb71825,false,16);
      cyl(0,.959,0,.30,.292,.078,ice,20);
      ball(.159,1.179,0,.093,.093,.093,ice);
    },scale);
  }
  function lightString(x0,y0,z0,x1,y1,z1,dip,count){
    let prev;
    for(let i=0;i<=count;i++){
      const t=i/count;
      const p=[x0+(x1-x0)*t,y0+(y1-y0)*t-4*dip*t*(1-t),z0+(z1-z0)*t];
      if(prev)rail(...prev,...p,.011,0x663e28);
      bulb(p[0],p[1]-.045,p[2],.038,0xffdc81,i%2===0);
      prev=p;
    }
  }
  function chalet(x,z,s,a,wall,roof){
    at(x,0,z,a,()=>{
      shadow(0,0,.91,.69);
      box(0,.52,0,1.27,1,1.01,wall,.035);
      for(let i=0;i<9;i++)box(0,.995+i*.06,0,1.28-i*.14,.073,1.01,wall);
      for(const d of [-1,1]){
        box(d*.387,1.24,0,1.04,.14,1.30,roof,.032,0,-d*.65);
        box(d*.398,1.325,0,1.04,.117,1.34,ice,.046,0,-d*.65);
        for(let i=0;i<4;i++)bulb(d*(.08+i*.20),1.45-i*.15,.67,.031,0xffdf87,i%2===0);
        box(d*.416,.53,.523,.30,.36,.052,0xffd288,.01,0,0,true);
        box(d*.416,.53,.558,.035,.38,.035,oak); box(d*.416,.53,.558,.32,.03,.035,oak);
        glow(d*.416,.54,.54,.335,0xffb243);
        box(d*.634,.48,0,.076,.92,1.04,oak);
      }
      box(0,.347,.522,.32,.695,.084,0x4b3025,.02);
      box(0,.507,.579,.183,.165,.012,0xffcf85,0,0,0,true);
      box(.385,1.465,-.165,.215,.54,.28,wall);
      box(.385,1.74,-.165,.248,.092,.31,ice,.033);
      ball(0,1.19,.526,.102,.108,.024,0xffdf94,true);
    },s);
  }

  // A polygon growing from the base to a semicircular arch.
  function arch(x,b,z,w,h,d,c,lit=false){
    const geo=geometry("arch",()=>{
      const a=new T.Shape();
      a.moveTo(-.5,0);a.lineTo(.5,0);a.lineTo(.5,.64);
      a.bezierCurveTo(.5,1.13,-.5,1.13,-.5,.64);a.lineTo(-.5,0);
      return new T.ExtrudeGeometry(a,{depth:1,bevelEnabled:false});
    });
    (lit?shine:solid).add(geo,frame(x,b,z,w,h,d),c);
  }
  function gateRoof(y,w,d,h){
    const tile=0x1b3749,jade=0x116054;
    const N=42;
    for(let i=0;i<N;i++){
      const u=(i+.5)/N*2-1,x=w*u/2;
      const lift=.465*h*u**6,depth=d*(1-.078*u**4);
      const ridge=1-Math.max(0,Math.abs(u)-.56)*1.87;
      const dy=h*.75*ridge+.055;
      const a=Math.atan2(dy,depth/2),s=Math.hypot(depth/2,dy);
      const W=w/N;
      box(x,y+lift-.052,0,W*1.085,.155,depth,tile,.018);
      box(x,y+lift-.135,0,W*1.024,.065,depth-.066,jade);
      if(!(i%2)){
        box(x,y+lift-.18,0,W*.7,.07,depth-.12,0xd89745);
        ball(x,y+lift-.056,depth*.5+.01,.027,.026,.022,0xb29751);
      }
      for(const side of [-1,1]){
        box(x,y+lift+dy/2,side*depth/4,W*1.11,.069,s+.028,tile,0,side*a);
        box(x,y+lift+dy/2+.052,side*depth/4,W*1.023,.087,s*(.80+.065*sine(i*1.21)),ice,.025,side*a);
        if(i%3!==0)ball(x,y+lift+.048,side*(depth/2-.014),W*.68,.031+random()*.036,.11,ice,false,7);
      }
    }
    box(0,y+h*.75+.104,0,w*.61,.176,.24,tile,.042);
    box(0,y+h*.75+.178,0,w*.59,.104,.246,ice,.042);
    for(const side of [-1,1]){
      box(side*w*.301,y+h*.75+.17,0,.135,.312,.247,tile,.035,0,-side*.28);
      ball(side*w*.309,y+h*.75+.32,0,.102,.045,.143,ice);
    }
  }
  function palace(){
    at(-.52,0,-.62,.15,()=>{
      const stone=0xbeb7ae;
      shadow(0,0,2.95,1.51);
      box(0,.65,0,5.03,1.30,1.93,stone,.046);
      for(let row=0;row<6;row++){
        const n=row%2?11:12;
        for(let j=0;j<n;j++)box((j-(n-1)/2)*5.02/n,.115+row*.21,.973,5/n-.007,.199,.061,
          [0xd2cabe,0xc2bcb4,0xcec5b6,0xd8cfc2][(j*5+row)%4],.008);
      }
      for(const j of [-1,0,1]){
        const x=j*1.45,W=j?.76:.90,H=j?.96:1.12;
        arch(x,0,1.008,W+.16,H+.114,.061,0x948a7c);
        arch(x,0,1.07,W,H,.033,0x472929);
        arch(x,0,1.11,W*.78,H*.89,.025,0xffac45,true);
        for(let k=-2;k<=2;k++)box(x+k*W*.123,.35,1.15,.024,.71,.026,0x692a18);
        for(let k=0;k<2;k++)box(x,.354+.24*k,1.15,W*.76,.036,.03,0x692a18);
        glow(x,.405,1.2,.64,0xff9941);
        box(x,.064,1.315,W+.105,.123,.53,0xeddfc8,.028);
      }
      box(0,1.32,0,5.22,.115,2.15,ice,.024);
      box(0,1.421,0,5.038,.157,1.982,0xd7cdb6);
      for(let i=-10;i<=10;i++)box(i*.239,1.536,.973,.123,.175,.106,0xede5d0);
      box(0,1.647,.969,5.12,.055,.138,ice);
      for(let i=0;i<2;i++){
        const width=4.46-i*.715,y=1.50+1.57*i,depth=1.41-i*.18,height=i?.895:1.008;
        box(0,y+height*.506,0,width,height,depth,0xb73523,.026);
        const windows=i?10:12;
        for(let j=0;j<windows;j++){
          const step=width/windows,x=(j-(windows-1)/2)*step;
          box(x,y+height*.522,depth/2+.005,step*.79,.469,.045,0xffc568,0,0,0,true);
          for(let k=-1;k<=1;k++)box(x+k*step*.19,y+height*.522,depth/2+.032,.021,.494,.028,0x8e291c);
          box(x,y+height*.545,depth/2+.043,step*.9,.025,.029,0x8e291c);
          if(!(j%2))glow(x,y+height*.518,depth/2+.052,.36);
        }
        for(let j=-3;j<=3;j++){
          const x=j*width/6;
          cyl(x,y+height/2,depth/2+.127,.074,.084,height,0xc4291b);
          box(x,y+height*.844,depth/2+.127,.28,.09,.24,0x117261);
          box(x,y+height*.9,depth/2+.127,.374,.056,.322,0xffb646);
          if(j!==0){
            ball(x,y+.52,depth/2+.278,.104,.144,.106,0xfd4021,true);
            cyl(x,y+.67,depth/2+.278,.071,.064,.045,gold);
            cyl(x,y+.367,depth/2+.278,.054,.054,.047,gold);
            glow(x,y+.51,depth/2+.30,.268,0xff7613);
          }
        }
        for(const d of [-1,1]){
          for(let k=0;k<3;k++)box(d*(width/2+.018),y+.466,k*.358-.38,.04,.39,.266,0xffbf52,0,0,0,true);
        }
        box(0,y+height-.085,0,width+.415,.157,depth+.756,0x0c6456);
        box(0,y+height-.171,0,width+.325,.04,depth+.479,gold);
        gateRoof(y+height+.083,width+.952,depth+1.21,i?1.04:.872);
      }
      box(0,3.514,.952,.815,.384,.114,0xd3a15c,.028);
      box(0,3.514,1.022,.775,.34,.04,0x17342f);
      // 門化光, read from the right on the gate plaque.
      const glyphs=[
        [[0,8,0,0],[0,0,3,0],[3,0,3,3],[0,1.5,3,1.5],[0,3,3,3],[5,0,8,0],[8,0,8,8],[5,0,5,3],[5,3,8,3],[5,1.5,8,1.5],[8,8,6.5,8]],
        [[3,0,0,4],[2,2,2,8],[4.8,0,4.8,8],[4.8,8,8,8],[8,8,8,6.1],[8,1.4,4.8,4.6]],
        [[4,0,4,3.7],[1,1,2.3,2.5],[7,1,5.7,2.5],[0,3.7,8,3.7],[2.8,3.7,2.65,6],[2.65,6,.7,8],[5.1,3.7,5.1,8],[5.1,8,8,8],[8,8,8,6.1]]
      ];
      glyphs.forEach((g,j)=>{
        const x=(j-1)*.244-.084;
        for(const [a,b,c,d] of g)rail(x+a*.021,3.613-b*.025,1.049,x+c*.021,3.613-d*.025,1.049,.0085,0xffda89,true);
      });
    },.909);
    fir(-2.84,.01,2.21);fir(-2.99,.885,1.52);fir(-2.127,.918,1.04);
    fir(2.82,-.21,2.09);fir(2.11,.795,3.1,true);fir(2.905,1.075,1.05);
    lamp(-1.616,1.23,.923);lamp(.89,1.135,.889);
    snowman(-1.413,2.263,.914);
    present(1.277,2.00,.367,red,-.23);present(1.847,1.812,.482,gold,.106);
    present(2.353,1.674,.328,0x006d63,-.27);
    lightString(-3,.97,1,-1.57,1.05,1.2,.342,7);
  }

  function cathedral(){
    const brick=0x9e4232,cream=0xffd5a0,slate=0x264459;
    function pointed(x,b,z,h,w){
      arch(x,b,z,w+.089,h+.05,.073,0x592a32);
      arch(x,b+.042,z+.084,w,h-.05,.056,0xffc74b,true);
      box(x,b+h*.48,z+.142,.029,h,.023,0x643139);
      box(x,b+h*.56,z+.15,w,.029,.026,0x643139);
      box(x,b,z+.059,w+.209,.068,.25,cream);
      glow(x,b+h*.41,z+.18,w*1.24);
    }
    at(-.37,.007,-.485,.47,()=>{
      shadow(0,0,2.78,2.18);
      box(0,.997,-.334,2.781,1.996,3.076,brick,.041);
      for(const d of [-1,1]){
        box(d*.728,2.308,-.345,1.74,.188,3.393,slate,.025,0,-d*.534);
        box(d*.726,2.394,-.345,1.76,.107,3.401,ice,.032,0,-d*.534);
        box(d*1.29,.77,-.27,.846,1.536,3.2,brick,.012);
        box(d*1.565,1.702,-.29,.91,.188,3.37,slate,.026,0,-d*.513);
        box(d*1.57,1.783,-.29,.923,.079,3.376,ice,.026,0,-d*.513);
        for(let i=0;i<=4;i++){
          const z=1.209-i*.743;
          box(d*1.704,.804,z,.231,1.612,.127,0xb75b43,.016);
          box(d*1.706,1.553,z,.263,.069,.173,cream);
          if(i<4)at(d*1.725,.19,z-.37,d*PI/2,()=>pointed(0,.143,.009,.917,.302));
        }
        for(let i=0;i<2;i++)pointed(d*(.804+.492*i),.412,1.341,.845,.24);
        cyl(d*1.602,1.965,1.298,0,.153,.753,slate,6);
        for(let i=0;i<5;i++)bulb(d*(.46+i*.257),2.575-i*.133,1.377,.035);
      }
      const z=1.224;
      box(0,1.882,z,1.23,3.744,1.161,brick,.024);
      for(const d of [-1,1]){
        box(d*.582,1.923,z+.593,.125,3.86,.151,0xc57150);
        box(d*.596,3.8,z+.603,.174,.112,.184,ice);
        cyl(d*.593,4.106,z+.587,0,.129,.502,slate,4);
        pointed(d*.203,2.714,z+.612,.668,.213);
        at(d*.622,0,z,d*PI/2,()=>pointed(0,2.702,.01,.682,.344));
      }
      for(const h of [1.402,2.541,3.579,3.718]){
        box(0,h,z,1.337,.083,1.275,cream);
        box(0,h+.052,z,1.343,.052,1.294,ice);
      }
      arch(0,0,1.832,.819,1.247,.118,cream);arch(0,0,1.953,.721,1.141,.042,0x6d2521);
      arch(0,0,2.003,.614,1.05,.061,0xfeae32,true);
      box(0,.519,2.077,.053,1.062,.065,oak);
      box(0,.81,2.076,.644,.068,.066,oak);
      for(let i=0;i<3;i++)box(0,.051*i,2.2-i*.112,1.11-i*.089,.077,.46,0xe9dcc7,.02);
      glow(0,.55,2.11,.76);
      cyl(0,2.036,1.851,.468,.468,.14,cream,18,PI/2);
      cyl(0,2.036,1.938,.389,.389,.054,0x3d3045,22,PI/2);
      for(let i=0;i<10;i++){
        const a=i*PI/5;
        bulb(.247*sine(a),2.036+.247*cosine(a),1.98,.068,i%2?0xffb63f:0xffdf93,false);
      }
      bulb(0,2.036,2,.123);glow(0,2.036,2,.566);
      cyl(0,3.862,z,.613,.987,.292,slate,4);
      cyl(0,3.913,z,.608,.946,.214,ice,4);
      cyl(0,4.612,z,0,.674,1.523,slate,8);
      for(let j=0;j<8;j++){
        const a=j*PI/4;rail(.654*cosine(a),3.93,z+.654*sine(a),0,5.36,z,.019,0x82a1c1);
      }
      cyl(0,5.461,z,.021,.031,.495,gold);
      box(0,5.566,z,.298,.048,.042,gold);bulb(0,5.569,z,.039);
    });
    fir(-2.74,.17,2.54);fir(-2.98,1.05,1.32);fir(2.88,.22,1.66);
    fir(2.082,1.082,3.08,true);snowman(-1.377,2.295,.91);
    lamp(-1.97,1.772,.93);lamp(.987,1.606,.85);
    present(1.57,2.251,.381,red,-.34);present(2.23,1.85,.462,gold,.28);
    lightString(-2.64,1.41,.7,-1.976,1.05,1.772,.253,5);
  }
  function market(){
    // The tall curved silhouette on the lake and winter market huts.
    at(-.32,.005,-1.353,-.193,()=>{
      const levels=21;
      for(let i=0;i<levels;i++){
        const f=i/levels,h=5.304/levels,y=h*i;
        const radius=.816-.566*f+.095*sine(PI*f);
        const color=i%3===2?0x4d7797:0x446381;
        cyl(0,y+h*.5,0,radius-.026,radius,h,color,14);
        cyl(0,y+.017,0,radius+.008,radius+.008,.024,0x213e5e,14);
        for(let j=0;j<14;j++){
          const a=j*PI/7;
          const x=radius*sine(a),z=radius*cosine(a);
          rail(x,y,z,x*.968,y+h,z*.968,.014,0xb5def4);
          if(i>3&&i<20&&random()>.29)at(x,y,z,a,()=>box(0,h*.5,.001,radius*.12,.083,.029,random()>.38?0xffcc73:0xa1e4ff,0,0,0,true));
        }
      }
      for(const d of [-1,1]){
        box(d*.143,5.412,0,.216,.357,.358,0xccdeef,.018,0,-d*.22);
        rail(d*.042,5.254,.192,d*.071,5.557,.192,.034,0xffd784,true);
      }
      bulb(0,5.534,0,.056,0xff6b3e);glow(0,5.45,0,.542,0x97cfff);
    });
    // A small observation wheel rimmed with fairy lights.
    at(-1.886,1.924,-.507,.22,()=>{
      const rim=geometry("wheel",()=>new T.TorusGeometry(1,.058,8,60));
      solid.add(rim,frame(0,0,0),0xb93a34);
      for(let i=0;i<14;i++){
        const a=i*TAU/14,x=sine(a),y=cosine(a);
        rail(0,0,.02,x,y,.02,.012,0xf5c977);
        bulb(x,y,.074,.032);
        rail(x,y,.07,x,y-.157,.07,.013,oak);
        box(x,y-.197,.072,.19,.146,.158,i%2?red:0x06785c,.04);
        box(x,y-.114,.072,.207,.066,.173,ice,.018);
        bulb(x,y-.174,.155,.042,0xffc251,false);
      }
      ball(0,0,.084,.176,.176,.083,gold);
      for(const d of [-1,1])rail(0,0,.006,.636*d,-1.92,.05,.069,red);
    });
    chalet(1.247,-.951,1.116,-.425,0xbd6043,0x8e2e27);
    chalet(2.494,-.534,.748,-.453,0x448579,0x99393d);
    chalet(-1.678,.902,.939,.326,0xb24028,0x10725c);
    chalet(-2.78,.303,.669,.614,0xaa6839,red);
    fir(.513,.286,2.62,true);fir(-2.948,1.14,1.38);fir(2.83,.427,2.054);
    fir(2.444,1.536,1.372);lamp(.02,1.073,.973);lamp(-2.274,1.638,.806);
    snowman(1.53,2.24,.915);
    present(-.951,1.978,.421,gold,-.37);present(-.631,2.282,.285,red,.085);
    lightString(.01,1.085,1.08,-2.282,.96,1.66,.426,11);
  }

  cyl(0,-.271,0,3.66,3.52,.46,blueIce,80);
  cyl(0,-.042,0,3.582,3.674,.117,ice,84);
  for(let i=0;i<35;i++){
    const a=i*TAU/35,r=3.21;
    ball(r*sine(a),-.086,r*cosine(a),.34+random()*.10,.108+random()*.092,.365,ice);
  }
  // Fresh footsteps across the square.
  for(let i=0;i<12;i++)ball(.16*sine(i*.7)-.1+(i%2?.076:-.076),.016,3.18-i*.19,.051,.011,.092,blueIce);
  if(place==="gate")palace();
  else if(place==="star")market();
  else cathedral();
  const group=new T.Group();
  group.add(solid.mesh(new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x292936,side:T.DoubleSide})));
  group.children[0].castShadow=group.children[0].receiveShadow=true;
  group.add(shine.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  return {group,halos};
}
export function newWorld(canvas) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,preserveDrawingBuffer:true,antialias:true,powerPreference:"low-power"});
  renderer.shadowMap.enabled=true;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,5,-5,.1,80);
  cam.position.set(0,2.15+19*sine(angle),19*cosine(angle));
  cam.lookAt(0,2.15,0);
  scene.add(new T.HemisphereLight(0xfff8f5,0x7064aa,1.14));
  const sun=new T.DirectionalLight(0xffead3,1.68);
  sun.position.set(-5,8,5);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-5,right:5,top:7,bottom:-4,near:.5,far:20});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00044;sun.shadow.normalBias=.021;sun.shadow.radius=3;
  scene.add(sun);
  const rim=new T.DirectionalLight(0xb3dcff,1.68);
  rim.position.set(5,4,-5);scene.add(rim);
  const glow=new T.PointLight(0xffb054,2.4,4.8,1.77);
  glow.position.set(.1,1.4,2.49);scene.add(glow);
  let key,active;
  function disposeActive(){
    if(!active)return;
    scene.remove(active.group);
    active.group.children.forEach(c=>{c.geometry.dispose();c.material.dispose()});
    active=null;
  }
  const v=new T.Vector3();
  function render(place,yaw,size){
    if(canvas.width!==size)renderer.setSize(size,size,false);
    if(key!==place){
      disposeActive();
      active=village(place);
      scene.add(active.group);key=place;
    }
    active.group.rotation.y=yaw;
    renderer.render(scene,cam);
    return active.halos.map(l=>{
      v.copy(l.v).applyMatrix4(active.group.matrixWorld).project(cam);
      return [(v.x+1)*500,(1-v.y)*500,l.r*100,l.c];
    });
  }
  return {render,dispose:()=>{disposeActive();renderer.dispose()}};
}
