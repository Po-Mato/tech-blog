import {randomSeries} from "./model.js";

const PI=Math.PI,TAU=2*PI;
const disk=(c,x,y,rx,ry=rx)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU)};
function ramp(grad,stops){
  stops.forEach((s,i)=>Array.isArray(s)?grad.addColorStop(s[0],s[1]):grad.addColorStop(i/(stops.length-1),s));
  return grad;
}
const horizontal=(c,x,w,stops)=>ramp(c.createLinearGradient(x,0,x+w,0),stops);
const vertical=(c,y,h,stops)=>ramp(c.createLinearGradient(0,y,0,y+h),stops);
export function halo(c,x,y,r,color,opacity=1){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.32,color+"65");g.addColorStop(1,color+"00");
  c.save();c.globalAlpha*=opacity;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
export function gleam(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(.82,1);
  c.fillStyle=color;c.beginPath();c.moveTo(0,-r);
  for(let i=0;i<4;i++){c.quadraticCurveTo(r*.077,-r*.077,r,0);c.rotate(PI/2)}
  c.fill();c.restore();
}
export function clip(c){
  disk(c,500,458,441);c.clip();
  c.beginPath();c.rect(0,0,1000,840);c.clip();
}
export function sky(c,place,yaw){
  const random=randomSeries(2265),a=yaw-place.angle;
  c.save();clip(c);
  c.fillStyle=vertical(c,25,701,place.sky);c.fillRect(0,0,1000,1000);
  halo(c,380,628,560,"#9dceef",.33);
  const mx=place.id==="church"?272:place.id==="gate"?695:713;
  const x=mx-a*69,y=178;
  halo(c,x,y,139,"#ffdc84",.45);halo(c,x,y,77,"#fff2bc",.62);
  disk(c,x,y,39);c.fillStyle=vertical(c,y-39,78,["#fffdef","#ffe29d"]);c.fill();
  for(let i=0;i<206;i++){
    const xx=random()*1030-169*a, yy=20+random()*565;
    const r=random()*1.55+.6;
    if((xx-x)**2+(yy-y)**2<45**2)continue;
    c.globalAlpha=.28+random()*.65;
    if(i%11===0){gleam(c,xx,yy,r*5,"#ffecaf");halo(c,xx,yy,r*8,"#ffde72",.61)}
    else{disk(c,xx,yy,r);c.fillStyle=i%4?"#fff":"#ffd795";c.fill()}
  }
  c.globalAlpha=1;
  for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(-20,850);
    for(let x=0;x<1040;x+=14){
      const u=x+a*78;
      c.lineTo(x,426+i*54+Math.sin(u/75+i*2)*49+Math.cos(u/36+i)*13+random()*12);
    }
    c.lineTo(1038,851);c.fillStyle=["#bcd0e943","#5b7d9c7a","#375b7d93"][i];c.fill();
  }
  for(let i=0;i<2;i++){
    for(let x0=-92;x0<1110;x0+=29){
      const x=x0-a*91,y=(place.id==="star"?369:476)+i*76+random()*120,w=random()*26+19;
      c.fillStyle=i?"#193455":"#30516b";
      c.fillRect(x,y,w,702-y);
      if(random()<.68)c.fillRect(x+6,y-11,w*.53,12);
      for(let j=0;j<10;j++)for(let k=0;k<3;k++){
        if(random()<.43)continue;
        c.fillStyle=random()<.6?"#ffd597a0":"#b6e2f874";
        c.fillRect(x+5+k*.27*w,y+6+j*12,4,5);
      }
    }
  }
  c.restore();
}
export function illumination(c,lights){
  c.save();clip(c);c.globalCompositeOperation="screen";
  for(const [x,y,r,color]of lights)halo(c,x,y,r,color,r>42?.35:.54);
  c.restore();
}
export function glass(c){
  c.save();clip(c);
  const g=c.createRadialGradient(500,458,291,500,458,446);
  c.fillStyle=ramp(g,[[0,"#a3dbff00"],[.47,"#88d5fc0a"],[.72,"#85caef30"],[.85,"#91caf759"],[.93,"#0b2c5248"],[.966,"#ffffffb3"],[.98,"#ccf6ff80"],[1,"#2f495dcb"]]);
  c.fillRect(0,0,1000,950);
  const curve=(x,y,a,b,t,start,end)=>{
    c.save();c.translate(x,y);c.rotate(t);c.scale(a,b);
    const grad=ramp(c.createLinearGradient(0,-1,0,1),[start,end]);
    c.fillStyle=grad;disk(c,0,0,1);c.fill();c.restore();
  };
  curve(294,159,151,42,-.603,"#fffcf567","#e4edff00");
  curve(176,278,77,16,-.987,"#fffcf55b","#f5fcff08");
  curve(829,349,111,31,1.141,"#f9ffff29","#e7f5ff00");
  for(const [r,a,b,weight]of [[416,3.57,4.88,6],[417,2.13,3.37,3],[422,4.98,6.44,4],[405,.065,.753,4],[394,3.9,4.5,2]]){
    const x=500+r*Math.cos(a),y=458+r*Math.sin(a);
    const g=c.createLinearGradient(x,y,500+r*Math.cos(b),458+r*Math.sin(b));
    c.strokeStyle=ramp(g,["#ffffff05","#fffef4e0","#ffffff02"]);
    c.lineWidth=weight;c.beginPath();c.arc(500,458,r,a,b);c.stroke();
  }
  c.lineWidth=5;c.strokeStyle="#eafaffab";disk(c,500,458,438);c.stroke();
  c.lineWidth=1.75;c.strokeStyle="#355469a0";disk(c,500,458,440);c.stroke();
  c.restore();
}

const wood=["#3d141a","#72171c","#c54132","#85211e","#94191b","#a32824","#551118","#2a1118"];
const gilt=["#6f3417","#e6a74b","#fff3b6","#cb7f2a","#f2c069","#fff1ab","#b76520","#f0bf68","#753617"];
// Rolled mahogany and brass mouldings follow the same perspective as the snow.
function band(c,r1,r2,top,bottom,depth,colors){
  c.fillStyle=horizontal(c,500-Math.max(r1,r2),2*Math.max(r1,r2),colors);
  c.beginPath();c.ellipse(500,top,r1,depth,0,PI,0,true);
  c.lineTo(500+r2,bottom);c.ellipse(500,bottom,r2,depth,0,0,PI);
  c.closePath();c.fill();
}
export function footShadow(c){
  c.save();c.translate(500,980);c.scale(1,.131);
  halo(c,16,-139,461,"#4f210d",.55);
  halo(c,5,-100,363,"#421806",.57);
  c.restore();
}
export function pedestal(c,place){
  c.save();
  const lip=77;
  band(c,337,352,880,909,lip,wood);band(c,352,344,908,917,lip,gilt);
  band(c,335,352,865,905,lip,wood);band(c,346,352,882,892,lip,gilt);
  band(c,318,341,841,881,lip,wood);band(c,332,342,865,878,lip,gilt);
  band(c,318,332,841,866,lip,["#320e17","#93362b","#230e0e"]);
  band(c,314,329,790,856,lip,wood);band(c,325,329,844,850,lip,gilt);
  band(c,331,314,777,799,lip,["#4b1d19","#ac3b27","#531318","#421117"]);
  band(c,335,332,768,783,lip,gilt);
  band(c,328,335,756,771,lip,wood);
  band(c,324,330,752,765,lip,gilt);
  // Fill outside the lower sphere where the glass meets the rim.
  for(const side of [-1,1]){
    c.save();if(side===1){c.translate(1000,0);c.scale(-1,1)}
    c.fillStyle=horizontal(c,175,41,["#995526","#f8c661","#e6b461"]);
    c.beginPath();c.moveTo(176,753);c.quadraticCurveTo(174,742,193,740);c.lineTo(226,778);c.lineTo(191,782);c.closePath();c.fill();
    c.restore();
  }
  const random=randomSeries(74);
  for(let i=0;i<18;i++){
    c.strokeStyle=i%2?"#e588591c":"#260f1421";c.lineWidth=.6+random()*2;
    c.beginPath();c.ellipse(500,801+random()*39,315,lip,0,.04,PI-.04);c.stroke();
  }
  for(const d of [-1,1])for(const u of [0,1,2]){
    const x=d*(185+u*47);
    gleam(c,500+x,820+lip*Math.sqrt(1-x*x/(320*320)),u===0?11:6,"#f6c579");
  }
  c.shadowColor="#2307067a";c.shadowBlur=8;c.shadowOffsetY=5;
  c.fillStyle=horizontal(c,346,308,gilt);c.beginPath();c.roundRect(346,865,308,78,19);c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;
  c.lineWidth=1.7;c.strokeStyle="#67310ca6";c.beginPath();c.roundRect(352,871,296,66,15);c.stroke();
  for(const x of [369,631]){
    disk(c,x,904,5);c.fillStyle="#72391f";c.fill();
    disk(c,x-1,902,4);c.fillStyle="#fff2b5";c.fill();
  }
  c.textAlign="center";c.fillStyle="#532413";
  c.font='800 35px LetterSerif, serif';
  c.fillText(Array.from(place.name).join("  "),500,917);
  c.restore();
}
export function createSnow(seed=21,count=165){
  const rand=randomSeries(seed);
  return Array.from({length:count},(_,i)=>{
    const phi=rand()*TAU,rr=Math.sqrt(rand())*.91;
    return {x:Math.sin(phi)*rr,z:Math.cos(phi)*rr,h:rand(),phase:rand()*TAU,v:.035+rand()*.074,
      size:i%14===0?4.15:1.34+rand()*1.6,alpha:.4+rand()*.58};
  });
}
export function moveSnow(flakes,dt,t,force,turn=0){
  for(const p of flakes){
    const a=(force*(p.v*5+1.1)+Math.sin(p.phase+t)*.024)*dt+turn*.26;
    const x=p.x*Math.cos(a)-p.z*Math.sin(a);
    p.z=p.x*Math.sin(a)+p.z*Math.cos(a);p.x=x;
    p.h=(1+p.h+dt*(p.v-force*(.35+.6*Math.sin(p.phase+t*6))))%1;
  }
}
export function snow(c,flakes,t,force,front){
  c.save();clip(c);
  c.fillStyle="#fff";
  for(const p of flakes){
    if((p.z>0)!==front)continue;
    const extent=Math.sqrt(1-p.x*p.x-p.z*p.z);
    const floor=Math.min(303+98*p.z,extent*422);
    const x=500+422*p.x+Math.sin(t*1.73+p.phase)*9;
    const y=459-extent*417+p.h*(417*extent+floor);
    const r=p.size*(1+.55*p.z);
    c.globalAlpha=p.alpha*Math.min(1,p.h*14,(1-p.h)*18);
    if(force>.2){c.beginPath();c.ellipse(x,y,r,r*(1+force*.55),p.phase+t,0,TAU)}
    else disk(c,x,y,r);
    c.fill();
    if(r>3.6)halo(c,x,y,r*2.94,"#ffffff",.53);
  }
  c.restore();
}
