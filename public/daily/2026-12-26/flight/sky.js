import {canvasFor,draw,skyAt,mix,random,grain,limit} from "../paint.js";
import {mountain} from "../landscape.js";

export const seaZones=new Set(["harbor","bridge","island","cliffs","jeju"]);
export const cities=new Set(["city","seoul","bridge","harbor"]);
export const arctic=new Set(["ridge","turbines","valley","cliffs"]);
export function colorsFor(course){
  const {zone,hour}=course,p=skyAt(hour),ocean=seaZones.has(zone);
  const sunset=hour>=16&&hour<=18,twilight=hour===7||hour===8||sunset;
  const night=hour<6||hour>=19;
  const fog=mix(p.horizon,p.haze,night?.66:.34);
  const skyBase=mix(p.zenith,night?"#061331":"#2269c5",night?.66:.09);
  const snow=mix("#cbe8ff",p.snow,.68);
  const soil=mix(p.shadow,p.mid,.48);
  const water=mix(p.near,sunset?"#765298":night?"#07376a":"#1da8c3",night?.25:.66);
  const coastal=zone==="jeju";
  const wood=mix(p.pine,"#144e57",night?.17:.56);
  return {...p,zone,ocean,twilight,night,sunset,fog,snow,soil,skyBase,water,coastal,wood};
}
export function paintSky(c,w,h,course,v){
  const d=draw(c),p=colorsFor(course);
  const {linear,ellipse,glow,box,shape,line}=d;
  const r=random(course.seed);
  const horizon=v.horizon*h;
  const [x,y]=[w*(p.sunset?.72:course.hour<6?.68:course.hour>18?.244:course.hour<10?.33:.704),horizon*(p.night?.45:p.twilight?.69:.4)];
  box(0,0,w,h,linear(0,0,0,horizon,p.skyBase,p.sky,p.haze,p.fog));
  const s=Math.min(w,h);
  if(p.night||p.twilight){
    for(let i=0;i<210;i++){
      const xs=r()*w,ys=r()*horizon*.9,f=limit(1-ys/horizon),radius=.37+r()**2*s*.0023;
      c.globalAlpha=(1-p.light)*f;
      ellipse(xs,ys,radius,radius,"#f4fbff");
      if(i%21===0){
        line("#ffffff",1,xs-radius*2.9,ys,xs+radius*2.9,ys);
        line("#ffffff",1,xs,ys-radius*3.5,xs,ys+radius*3.5);
      }
    }
    c.globalAlpha=1;
    if(!p.night)glow(x,y+h*.17,s*.61,p.horizon+"af");
  }
  const orb=p.night||course.hour===7;
  const radius=s*(orb?.037:p.twilight?.066:.042);
  glow(x,y,radius*5,p.sun+"5a");glow(x,y,radius*2,p.sun+"82");
  ellipse(x,y,radius,radius,orb?"#eaf3ff":"#fffbd7");
  if(orb){
    for(let i=0;i<16;i++){
      const a=r()*Math.PI*2,k=r()*.73,rad=(.034+.113*r())*radius;
      ellipse(x+radius*Math.cos(a)*k,y+radius*Math.sin(a)*k,rad,rad,"#8bb7ca26");
    }
  }
  // Thin cloud shelves, high in the sky, stay behind all course geometry.
  for(let j=0;j<29;j++){
    const sx=w*r(),sy=horizon*(.06+r()*.86),length=w*(.05+r()*.23);
    const color=mix(p.horizon,p.snow,r());
    const depth=s*(.002+.009*r());
    shape(color+(p.night?"29":"61"),sx-length*.33,sy,sx+length*.1,sy-depth*.18,
      sx+length*.3,sy-depth,sx+length*.57,sy-depth*1.31,sx+length*.64,sy-depth*.37,
      sx+length,sy-depth*.21,sx+length*.64,sy+depth*.24);
  }
  c.save();c.translate(0,horizon);c.scale(w/1050,Math.max(h,w*.49)/640);
  c.globalAlpha=p.ocean?.62:.79;
  for(const [a,b,e] of [[-79,384,56],[135,423,65],[321,309,51],[499,355,33],[647,408,54],[819,397,64],[1005,395,45]]){
    const height=e*(p.ocean?.59:.934)*(.79+r()*.36);
    mountain(d,p,a,-height,b,height+23,mix(p.far,p.fog,.29),r,.48);
  }
  c.restore();
  box(0,horizon-h*.051,w,h*.154,linear(0,horizon-h*.051,0,horizon+h*.099,p.fog+"00",p.fog+"df",p.fog));
  box(0,horizon+h*.102,w,h,p.fog);
  grain(d,w,h,.025,course.id+13);
  return p;
}
export function skyLayer(course,v){
  const w=Math.min(1730,Math.max(750,Math.round(v.width*1.25)));
  const h=Math.min(1500,Math.max(440,Math.round(w/v.aspect)));
  const c=canvasFor(w,h);paintSky(c,w,h,course,v);
  return c.canvas;
}
