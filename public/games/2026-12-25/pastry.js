// Original cake art. Draw at any scale for the menu, falling slices and keepsakes.
const tau=Math.PI*2;
const cocoa="#592535";
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function pastry(c){
  c.lineJoin=c.lineCap="round";
  function grad(x,y,x2,y2,...colors){
    const g=c.createLinearGradient(x,y,x2,y2);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  const down=(y,h,...cols)=>grad(0,y,0,y+h,...cols);
  const across=(x,w,...cols)=>grad(x,0,x+w,0,...cols);
  function ink(p,color,stroke,w=2){
    if(color){c.fillStyle=color;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  function path(d,...style){ink(new Path2D(d),...style)}
  function oval(x,y,rx,ry,fill,stroke,w,turn=0){
    const p=new Path2D();p.ellipse(x,y,rx,ry,turn,0,tau);ink(p,fill,stroke,w);
  }
  function box(x,y,w,h,r,...style){
    const p=new Path2D();p.roundRect(x,y,w,h,r);ink(p,...style);
  }
  function at(x,y,scale,rot,draw){
    c.save();c.translate(x,y);c.rotate(rot);c.scale(scale,scale);
    draw();c.restore();
  }
  function sparkle(x,y,r,col="#fffef0",edge="#f2942b",s=1){
    at(x,y,r/20,0,()=>{
      path("M0 -21 Q3 -3 17 0 Q3 3 0 21 Q-3 3 -17 0 Q-3 -3 0 -21Z",col,edge,s*2.4);
    });
  }
  function leaf(x,y,scale,rot,dark=false){
    at(x,y,scale,rot,()=>{
      path("M0 0 Q-27 -16 -9 -43 L0 -52 Q21 -40 21 -18 Q18 -3 0 0",down(-49,51,dark?"#49ad71":"#c6f170","#4fa866","#1c8359"),"#2c6540",3);
      path("M-1 -3 Q6 -19 0 -41 M2 -17 L-6 -24 M2 -26 L10 -32",null,"#dfef8a",2.5);
    });
  }
  function berry(x,y,scale,rot=0,face=false){
    at(x,y,scale,rot,()=>{
      const shell="M0 58 C-18 59 -53 18 -56 -14 C-60 -46 -31 -62 0 -52 C32 -64 60 -46 56 -13 C53 18 21 58 0 58Z";
      path(shell,down(-54,110,"#fb4650","#ff3845","#ee173b","#c60a36"),"#862437",4.2);
      c.save();c.clip(new Path2D(shell));
      path("M-62 -5 Q-13 73 50 6 L60 -10 L35 67 H-49Z","#ad022e52");
      path("M-60 1 Q-51 -53 -3 -45 Q32 -51 46 -32 Q1 -33 -13 9 Q-45 30 -60 1","#ff727550");
      path("M-43 -19 Q-48 -34 -26 -39 Q-22 -33 -36 -19 Q-40 -16 -43 -19","#ffe7d8");
      oval(-43,-12,2.8,3.1,"#fff7dd");
      for(let j=0;j<5;j++){
        const n=[5,6,5,4,3][j];
        for(let i=0;i<n;i++){
          const sx=(i-(n-1)/2)*[19,18,19,17,14][j],sy=j*18-34+Math.abs(sx)*.06;
          if((sy<0&&sx<-31&&sy<-9)||(face&&Math.abs(sx)<36&&sy>-20&&sy<31))continue;
          const tilt=-sx/80;
          oval(sx+.6,sy+1,2.8,4.8,"#a806304d",null,0,tilt);
          oval(sx,sy-.3,1.95,3.42,"#ffdf87",null,0,tilt);
        }
      }
      if(face){
        for(const side of [-1,1]){
          oval(31*side,10,8,5,"#ff9598");
          oval(19*side,-1,5.1,7.2,"#471a2b");
          oval(19*side-1.3,-3.4,1.55,2.05,"#fffce6");
          path("M"+(31*side-2)+" 9 l-1 2 M"+(31*side+2)+" 9 l-1 2",null,"#fff0c2",1.2);
        }
        path("M-7 8 Q0 18 7 8",null,"#521928",3);
      }
      c.restore();
      path("M-31 -48 Q-18 -70 3 -53 Q21 -76 40 -47 Q24 -50 13 -46 Q32 -45 37 -33 Q13 -30 6 -39 Q2 -26 -8 -24 Q-19 -34 -12 -44 Q-30 -36 -43 -42 Q-40 -47 -31 -48Z",down(-66,45,"#d5e94d","#74c954","#32904e"),"#316130",3.2);
      path("M-6 -44 Q-4 -66 2 -71 Q9 -75 10 -66 Q4 -58 4 -46","#79bd4b","#336331",2.7);
      path("M-5 -42 L-8 -33 M11 -43 Q18 -44 27 -38 M-14 -49 L-28 -46",null,"#d1ed73",2.5);
    });
  }
  function sliced(x,y,w,h){
    c.save();c.translate(x,y);c.scale(w/70,h/70);
    path("M0 -32 C20 -30 38 3 33 19 Q28 35 0 32 Q-31 35 -33 18 C-38 0 -17 -32 0 -32Z",down(-30,62,"#ef2440","#ff4154","#f31836"),"#c82c3d",2.3);
    path("M0 -26 C15 -24 33 4 26 18 Q12 31 -16 25 C-42 15 -13 -27 0 -26Z",down(-24,56,"#ff7680","#fe6670","#ff944f"));
    path("M0 -19 C-2 -6 -17 12 -15 18 Q0 13 16 18 Q12 12 0 -19Z","#ffcab0");
    path("M-11 6 L-23 9 M-7 -5 L-15 -8 M11 8 L23 12 M10 -1 L17 -3 M3 -10 L9 -16 M0 -13 L0 -16 M-15 15 L-23 18 M11 14 L19 18",null,"#ffd6b9",2.5);
    oval(-14,-13,5.2,2.25,"#fff3cb",null,0,-.81);
    c.restore();
  }

  function whip(x,y,scale,rot=0){
    at(x,y,scale,rot,()=>{
      path("M-35 7 C-57 -14 -15 -26 -6 -36 Q6 -49 2 -57 Q23 -53 20 -38 C38 -29 32 -19 36 -16 C63 18 1 26 -35 7Z",down(-52,68,"#fffee9","#fffef0","#fddca9"),"#ab5c40",2.5);
      path("M18 -37 C12 -12 -37 -12 -15 14 C-63 -11 11 -12 18 -37 M34 -23 C40 -4 -7 3 11 16 Q6 19 -6 15 C-26 -6 32 -8 34 -23",down(-39,52,"#ffdda6","#ffe6ba","#f4b780"));
      path("M-26 -18 Q-8 -31 0 -38 M-9 -9 Q5 -17 9 -19 M7 -2 Q23 -9 28 -14",null,"#fffef7",4.8);
    });
  }
  function biscuit(x,y,r,rot){
    at(x,y,r/43,rot,()=>{
      const p=new Path2D();
      for(let i=0;i<10;i++){
        const a=i*tau/10-Math.PI/2,d=i%2?24.5:39;
        p.lineTo(Math.cos(a)*d,Math.sin(a)*d);
      }
      p.closePath();
      ink(p,"#efab32","#8a4c2b",12);ink(p,"#ffda56","#ffbf43",5);
      path("M-18 -10 L-9 -11 L-2 -27",null,"#fff6ba",5);
    });
  }
  function plate(x,y,scale){
    at(x,y,scale,0,()=>{
      oval(0,105,269,46,"#b0543528");
      oval(-8,98,203,36,"#80303230");
      oval(0,98,154,29,"#328477",cocoa,5);
      oval(0,92,156,29,"#b7efdb",cocoa,5);
      path("M-49 3 C-45 57 -75 63 -140 84 Q-161 94 -115 103 Q0 126 116 103 Q162 93 135 84 C78 65 42 56 47 3Z",across(-136,270,"#8edbcc","#edfce2","#b9f4de","#75bdae","#96dac8"),"#603032",4);
      path("M-110 84 Q-60 70 -52 50 Q-36 66 -110 84 M62 56 Q30 60 17 90 Q73 85 101 82 Q78 69 62 56","#448d8054");
      path("M-116 92 Q-55 105 -18 103",null,"#fffde5",6);
      oval(0,35,63,13,"#6ec1ad","#505342",4);
      path("M-296 -2 Q-309 52 -15 53 Q280 54 299 -1Z",down(-3,54,"#327f76","#8cd9c5","#68bba8"),cocoa,5);
      oval(0,-3,302,46,"#baf1d7",cocoa,5);
      oval(0,-6,288,41,"#fffbdd","#fffde7",4);
      oval(0,-6,270,35,"#bfe5c9","#6bb7a8",2);
      path("M-267 13 Q-219 32 -111 34",null,"#fffceb",6);
      oval(-89,36,9,2.8,"#fffde7");
    });
  }
  // Elliptical bands share a common arc so pastry layers sit flush.
  function band(y,h,w,bow,fill,stroke,line=3){
    const p=new Path2D();
    p.moveTo(-w,y);
    p.bezierCurveTo(-w*.82,y+bow*1.32,w*.82,y+bow*1.32,w,y);
    p.lineTo(w,y+h);
    p.bezierCurveTo(w*.84,y+h+bow*1.34,-w*.84,y+h+bow*1.34,-w,y+h);
    p.closePath();ink(p,fill,stroke,line);
    return p;
  }
  function sponge(y,h,w,seed,chocolate=false){
    const rand=random(seed);
    const tone=chocolate?["#592438","#9d513b","#a35b41","#8b4036","#5e2736"]:["#d57532","#ffc15f","#ffe193","#ffbd5f","#d56936"];
    const p=band(y,h,w,32,across(-w,w*2,...tone),"#924130",3.2);
    c.save();c.clip(p);
    for(let i=0;i<530;i++){
      const size=rand()*3.4+.33,light=rand()>.54;
      oval((rand()-.5)*2*w,y+rand()*(h+32),size*1.22,size*.8,light?"#fff4c065":chocolate?"#43142560":"#bc542b42",null,0,rand()*3);
    }
    c.restore();
  }
  function filling(y,h,w,seed){
    band(y,h,w,33,across(-w,2*w,"#ecb690","#fff3ce","#fffdf0","#fff6d8","#ffd0a4"),"#a85e46",2.7);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*w*.248;
      const shift=i===0||i===7?13:i===1||i===6?5:0;
      sliced(x,y+h*.47+32-shift,52+Math.sin(i+seed)*4,h-.7);
    }
    band(y-1,7,w,30,"#f4b27768");
  }
  function icing(){
    const d="M-231 -350 Q-237 -333 -232 -303 Q-228 -280 -211 -285 Q-199 -288 -198 -277 C-195 -219 -151 -220 -150 -259 C-149 -280 -124 -276 -119 -263 C-103 -228 -81 -235 -73 -256 Q-61 -278 -40 -263 C-22 -248 -34 -205 1 -207 C36 -210 12 -268 46 -267 Q66 -268 75 -246 C88 -215 112 -227 118 -250 Q128 -282 146 -266 C154 -257 149 -240 169 -238 Q196 -234 195 -275 Q195 -289 209 -290 Q238 -282 232 -346Z";
    path(d,"#dc714e66");
    c.save();c.translate(0,-7);
    path(d,down(-336,142,"#fffeef","#fff9dc","#ffe5be","#ffd7a5"),"#9d4a3b",4);
    path("M-185 -278 Q-185 -247 -174 -247 M-17 -244 Q-15 -221 -5 -221 M161 -265 Q159 -254 166 -251",null,"#fffef1",6);
    c.restore();
  }
  function cake(){
    // y = 0 is the serving plate.
    path("M-227 -345 Q-244 -335 -227 -17 C-230 32 203 29 228 -16 L228 -344Z","#f3b67a",cocoa,10);
    sponge(-55,39,229,13);
    band(-64,11,228,32,"#bb2342","#862938",2.6);
    filling(-127,66,228,39);
    sponge(-165,40,229,213,true);
    band(-175,12,229,32,"#cc1c3b","#862938",2.2);
    filling(-238,66,229,38);
    sponge(-277,41,229,11);
    band(-312,39,229,33,"#f54542","#981c31",3);
    sponge(-349,41,229,31,true);
    icing();
    oval(0,-349,232,44,"#fffde8","#944837",4);
    oval(0,-347,212,36,"#ffe1ab");
    oval(0,-349,200,31,"#fff8da");
    for(let i=0;i<9;i++)whip((i-4)*50,-358-16*Math.sin(i*Math.PI/8),.79,i*.06-.26);
    leaf(-180,-383,1.28,-.88);
    leaf(-171,-393,1.37,-.5,true);
    leaf(163,-382,1.31,.7);
    leaf(160,-380,1.2,1.3,true);
    berry(-138,-393,.97,-.59);
    berry(135,-393,1,.52);
    biscuit(100,-482,43,.21);
    whip(-62,-377,1.04,-.12);whip(57,-374,1.02,.21);
    berry(-6,-450,1.56,-.079,true);
    whip(-199,-342,.73,-.25);whip(200,-339,.81,.1);
    for(let i=0;i<7;i++){
      const x=(i-3)*56,y=-337+14*Math.cos((i-3)*.42);
      if(i%2===0)whip(x,y,.82,.05*i-.19);
      else berry(x,y-14,.59,(i-3)*.165);
    }
    for(const [x,y,angle] of [[-207,-345,.45],[43,-341,0],[177,-356,-.56],[-85,-361,-.8],[-166,-336,1.4],[76,-320,.49]]){
      at(x,y,1,angle,()=>box(-2,-5,5,12,2,"#ff6872"));
    }
  }
  function hero(){
    c.save();c.translate(350,576);
    plate(0,0,1);cake();
    oval(-235,91,86,16,"#9e412533");oval(201,81,73,15,"#9e412526");
    berry(-238,49,.9,-1.14);leaf(-190,86,.8,1.24);
    berry(215,48,.73,.85);
    at(168,72,.93,.76,()=>sliced(0,0,65,66));
    sprinkle(-272,-297,27);sprinkle(264,-385,23);sprinkle(-153,-502,17);
    sparkle(296,-186,12,"#fffcea","#eea02a");sparkle(-293,-229,10,"#fffcea","#eea02a");
    c.restore();
  }
  function sprinkle(x,y,r){
    sparkle(x,y,r,"#ffdb57","#bd6425",1.25);
    oval(x-1,y-r*.15,r*.07,r*.19,"#fff6be");
  }

  // Slice origin is its top center. The height for collision tests is 46 units.
  function slice(w,flavor=0){
    const rim=flavor===1?"#632738":flavor===2?"#ad3437":"#8a412c";
    const bun=flavor===1?["#bc6b46","#9e523f","#733434"]:flavor===2?
      ["#ffaea4","#ff9894","#ee6b62"]:["#ffe29c","#ffce76","#eda346"];
    const left=-w/2;
    box(left,0,w,46,6,down(28,18,...bun),cocoa,2.3);
    c.save();const clip=new Path2D();clip.roundRect(left,0,w,46,6);c.clip(clip);
    const rand=random(1281+flavor);
    for(let i=0;i<w*.47;i++){
      oval(left+rand()*w,34+rand()*11,rand()*1.45+.28,rand()*.84+.3,i%2?"#fff0ae93":"#81303349");
    }
    box(left,29,w,6,0,flavor===2?"#d92a46":"#ab2734",rim,1.1);
    box(left,2,w,29,1,across(left,w,"#ffdcac","#fffde8","#fff3d4","#ffd6ae"));
    const n=Math.max(1,Math.round(w/30)),size=w/n;
    for(let i=0;i<n;i++)sliced(left+size*(i+.5),18,Math.min(size*.8,26),26);
    box(left,1,w,7,1,"#ffdcad98");
    c.restore();
    box(left,0,w,46,6,null,cocoa,2.4);
    box(left-1,-.6,w+2,8,4,"#fff9dc","#913f35",1.65);
    box(left+2,0,w-4,3,2,"#fffef3");
    path("M"+(left+2)+" 34 h"+(w-4),null,"#ffb358",1.25);
  }
  function podium(){
    oval(0,79,162,19,"#9f4c322a");oval(0,75,99,17,"#428674",cocoa,3);
    oval(0,70,99,17,"#a3ecd5",cocoa,3);
    path("M-19 5 Q-13 57 -90 67 Q-73 84 0 79 Q73 84 90 67 Q14 57 19 5Z",across(-76,153,"#7bd2c3","#f0ffe5","#9be4d4","#65bfaf"),cocoa,2.8);
    oval(0,33,29,8,"#80cebc",cocoa,2.4);
    path("M-155 1 Q-153 28 -2 28 Q156 28 156 2Z",down(0,25,"#358674","#8aebce"),cocoa,3);
    oval(0,0,156,15,"#bcfcdf",cocoa,3);oval(0,0,144,12,"#fff7d5","#489f90",1.7);
    oval(0,3,119,8,"#ba7c4244");
    path("M-133 13 Q-119 17 -74 20",null,"#ffffe3",3.7);
  }
  function topper(w){
    const scale=Math.min(.68,Math.max(.37,w/299));
    at(0,-1,scale,0,()=>{
      if(w>85){whip(62,-9,.82,.19);whip(-62,-9,.82,-.16)}
      if(w>155){berry(118,-26,.54,.38);berry(-118,-26,.54,-.52)}
      berry(0,-44,1,-.05,true);
      if(w>95)biscuit(53,-86,22,.21);
    });
  }
  return {hero,berry,sliced,whip,sprinkle,sparkle,leaf,biscuit,podium,slice,topper};
}
