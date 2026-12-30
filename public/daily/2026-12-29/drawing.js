import {lights, LIGHTS} from "./model.js";

const TAU = Math.PI * 2;
export function star(g, x,y,size,alpha,reflection=true) {
  g.save(); g.translate(x,y);
  g.globalAlpha=alpha;
  const aura=g.createRadialGradient(0,0,0,0,0,size*8);
  aura.addColorStop(0,"#ffe2aebb");aura.addColorStop(.24,"#fdce8244");
  aura.addColorStop(1,"#ffc97900");
  g.fillStyle=aura;
  g.fillRect(-size*8,-size*8,size*16,size*16);
  g.fillStyle="#fff3cd";
  g.beginPath(); g.ellipse(0,0,size*1.18,size,0,0,TAU);g.fill();
  if (reflection) {
    g.fillStyle="#ffd289";
    for(let i=0;i<5;i++) {
      g.globalAlpha=alpha*(.49-i*.086);
      g.fillRect((-1.75+Math.sin(x+i))*size,(i+1.7)*size*1.9,(3.4-i*.5)*size,Math.max(.44,size*.45));
    }
  }
  g.restore();
}
export function paintField(g,points,w,h,t,mode,progress=1) {
  const scale=mode==="mobile" ? Math.min(1.35,w/365) : Math.min(2.4,Math.max(1.3,w/780));
  points.forEach(({u,v,phase,scale:r},i)=>{
    const wave=Math.sin(phase+t*.6), amp=mode==="still"?1:1.85;
    const bright=(.74+wave*.21)*(i/LIGHTS<progress?1:.26);
    star(g,u*w,v*h+wave*amp,scale*r,bright,mode!=="still");
  });
}
export function field(canvas,mode) {
  const g=canvas.getContext("2d");
  let type, points, w, h;
  return (t,progress=1) => {
    const next=mode || (matchMedia("(max-width: 720px)").matches ? "mobile" : "sea");
    if(next!==type){type=next;points=lights(type)}
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(2,devicePixelRatio,Math.sqrt(4800000/(w*h)));
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    }
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
    if(mode==="still"){
      const tall=w<600;
      g.save();g.translate(tall?-w*.03:0,0);
      paintField(g,points,tall?w*1.06:w,h,t,type,progress);g.restore();
    } else paintField(g,points,w,h,t,type);
  };
}

// Original ink studies for the three parts of the ceremony.
export function ink(g,kind,x,y,k=1) {
  g.save();g.translate(x,y);g.scale(k,k);
  const blue="#376476",bronze="#996e40";
  function path(d,stroke=blue,width=1.5,fill=null) {
    const p=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  function dot(x,y,r,color) {
    g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill();
  }
  g.lineCap="round";g.lineJoin="round";
  if(kind==="time"){
    g.translate(0,-3);
    for(const radius of [50,55]){
      g.beginPath();g.arc(0,0,radius,-2.65,1.96+Math.PI*.38);g.strokeStyle=blue;g.lineWidth=radius===50?.72:1.55;g.stroke();
    }
    for(let i=0;i<60;i++){
      path(i%5 ? "M0 -45 v2":"M0 -45 v6",i%5?blue:bronze,i%5?.6:1.4);
      g.rotate(TAU/60);
    }
    g.save();g.rotate(3/60*TAU);path("M0 6V-36",blue,2);g.restore();
    g.rotate(-TAU/4+TAU*3/720);path("M0 5V-27",blue,2.7);dot(0,0,3,bronze);
    g.rotate(TAU/4-TAU*3/720);
    path("M-80 37Q-60 29-33 37T17 37T67 37 M-62 46Q-47 43-32 46T1 46",bronze,1.3);
  }else if(kind==="bloom"){
    path("M-72 47Q-37 41-15 49T61 47M-21 57Q5 61 22 57",bronze,1.1);
    g.translate(0,-6);
    for(let j=0;j<4;j++){
      const n=[24,22,18,14][j],s=[1,.77,.51,.31][j];
      for(let i=0;i<n;i++){
        g.save();g.rotate((i+j*.32)*TAU/n);g.scale(s,s*(.95+Math.cos(i*3.7)*.069));
        path("M0 0C-8 -19 -10 -52 -2 -55C13 -59 8 -10 0 0",blue,1/s,"#f7f6f0");
        path("M0 -9Q3 -33-2 -44",bronze,.5/s);
        g.restore();
      }
    }
    for(let i=0;i<40;i++)dot(Math.cos(i*2.4)*Math.sqrt(i)*1.3,Math.sin(i*2.4)*Math.sqrt(i)*1.3,1.2,bronze);
  }else{
    path("M-3 -13Q0 12 6 58 M0 -13Q3 12 9 58",bronze,1.4);
    path("M-79 11 Q-62 5-46 10T-19 12M-71 20Q-54 16-38 20T-18 21M22 32Q45 26 65 29T81 28",blue,.95);
    g.translate(-2,-11);g.rotate(.37);
    for(let i=0;i<4;i++){
      path("M0 0 L-41 -37 Q-10 -33 7 -23 Q13 -10 0 0",blue,1.25,"#abd1dc");
      path("M0 0 Q-18 -1-20 -18 Q-21 -29-41 -37Q-7 -34 0 0",blue,1,"#e7eeec");
      path("M-31 -31 Q-13 -24 -10 -11",blue,.65);
      g.rotate(TAU/4);
    }
    dot(0,0,4,bronze);dot(0,0,2,"#f7f6f0");
  }
  g.restore();
}
