import { locate, zooms, clamp, cities, timestamp, rating } from './model.js';

const PI = Math.PI;
const ease = v => { v=clamp(v,0,1); return v*v*(3-2*v); };
const rand = seed => () => {
  seed = (Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
};
function blend(a,b,t) {
  return '#' + [1,3,5].map(i => {
    const from = parseInt(a.slice(i,i+2),16), to = parseInt(b.slice(i,i+2),16);
    return Math.round(from + (to-from)*t).toString(16).padStart(2,'0');
  }).join('');
}
function paint(c,brush, x,y,w,h) {
  c.fillStyle=brush;
  c.fillRect(x,y,w,h);
}
function circle(c,brush,x,y,r) {
  c.fillStyle=brush;
  c.beginPath(); c.arc(x,y,r,0,PI*2); c.fill();
}
function path(c,color,w,points) {
  c.beginPath();
  for (const [i,[x,y]] of points.entries()) {
    if (i) c.lineTo(x,y);
    else c.moveTo(x,y);
  }
  if (w) { c.lineWidth=w; c.strokeStyle=color; c.stroke(); }
  else { c.closePath(); c.fillStyle=color; c.fill(); }
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  paint(c,g,x-r,y-r,r*2,r*2);
}
function vert(c,y,h,...stops) {
  const g=c.createLinearGradient(0,y,0,y+h);
  for (const [at,color] of stops) g.addColorStop(at,color);
  return g;
}
function lamp(c,x,y,r,color) {
  glow(c,x,y,r*5,color+'70');
  circle(c,color,x,y,r);
}
export function geometry(w,h,state) {
  const W=w/h*1000, data=locate(state), z=zooms[state.lens];
  const R=Math.min(209,W*.203)*z;
  const X=W*(.5+clamp((data.az-180)/130,-1,1)*.072);
  const ceiling=Math.max(350,R*1.11+(W<1250 ? 153 : 40));
  const Y=485-ease((data.alt+6)/85)*(485-ceiling);
  return {W,X,Y,R, ...data};
}
const colors = {
  midnight:['#05081b','#101b42','#243769','#454179','#776189'],
  indigo:['#060e30','#1c356d','#5354a2','#cc7495','#ffb878'],
  gold:['#112e65','#5157a6','#d08292','#ffa366','#ffd893'],
  blue:['#214d85','#508bb3','#93c3da','#f4cbaf','#fff5c9'],
};
function sky(c,{W,X,Y,R,sun,alt},seed,image) {
  const rng=rand(6310+seed);
  const night=ease((-sun-6)/14), light=ease((sun+8)/8), day=ease((sun+.5)/9);
  const colorsAtSun = colors.indigo.map((color,i) =>
    blend(blend(blend(color,colors.midnight[i],night),colors.gold[i],light),colors.blue[i],day));
  const horizon=colorsAtSun[4];
  paint(c,vert(c,0,765,...[0,.39,.63,.82,1].map((t,i)=>[t,colorsAtSun[i]])),0,0,W,1000);
  c.save();
  c.globalAlpha=.8;
  glow(c,W*.16,782,W*.4,horizon+'5a');
  c.globalAlpha=1;
  // Several hundred stars with different magnitudes, fixed for each location.
  for(let k=0;k<W*.53;k++) {
    const x=rng()*W, y=rng()*730, shine=rng(), r=(.6+Math.pow(shine,6)*1.9);
    c.globalAlpha=(1-light)*(.2+.75*shine)*(1-ease(y/720));
    if (shine>.976) {
      glow(c,x,y,10,'#d0e1ff80');
      path(c,'#ffffeef0',1,[[x-4,y],[x+4,y]]);
      path(c,'#ffffeef0',1,[[x,y-6],[x,y+6]]);
    }
    circle(c,k%5?'#fffbe1':'#b1f8ff',x,y,r);
  }
  c.restore();
  // Attenuated atmospheric halo and a large theatrical view of the lunar disc.
  const low=1-ease((alt+2)/30);
  const moonColor=blend('#fff6e0','#ffba6f',low*.86);
  glow(c,X,Y,R*2.65, moonColor+'72');
  glow(c,X,Y,R*1.33, moonColor+'b0');
  c.save();
  c.beginPath(); c.arc(X,Y,R,0,2*PI); c.clip();
  paint(c,moonColor,X-R,Y-R,R*2,R*2);
  if (image && image.naturalWidth) {
    // Original NASA frame is kept intact. Display only its illuminated disc in the viewfinder.
    c.globalCompositeOperation='multiply';
    c.globalAlpha=.87;
    c.drawImage(image,X-1.047*R,Y-1.047*R,2.094*R,2.094*R);
    c.globalAlpha=.26;
    c.globalCompositeOperation='screen';
    c.drawImage(image,X-1.047*R,Y-1.047*R,2.094*R,2.094*R);
    c.globalAlpha=.36;
    c.globalCompositeOperation='lighter';
    paint(c,vert(c,Y-R,2*R,[0,'#e4d5ad'],[.55,'#d9aa7f'],[1,'#bc8057']),X-R,Y-R,R*2,R*2);
  }
  c.restore();
  c.strokeStyle='#fff2c8b0';c.lineWidth=2;
  c.beginPath();c.arc(X,Y,R,0,2*PI);c.stroke();
  // Thin broken banks of cirrus, distant behind the buildings.
  for(let j=0;j<18;j++) {
    const start=(rng()-.10)*W;
    const y=365+rng()*310;
    const w=90+rng()*W*.35;
    if(y < Y+.64*R && start < X+R && start+w>X-R) continue;
    for(let i=0;i<30;i++) {
      const at=rng(), span=rng()*w*.27;
      const x=start+at*w;
      const h=1+rng()*3, y1=y+Math.sin(at*6)*3 + rng()*rng()*13;
      const tone=j%3===0?'#ffe0ba1b':'#37245117';
      path(c,tone,0,[[x,y1],[x+span,y1-h],[x+span*.75,y1],[x+span*.19,y1+h]]);
    }
  }
  return {night,light,day,horizon};
}

function mountains(c,W,seed,at,height,base,summit,color) {
  const rng=rand(seed), points=[[0,830]];
  let noise=0;
  for (let x=0;x<W+5;x+=4) {
    const u=x/W;
    noise=noise*.82+(rng()-.5)*6;
    const ridge=Math.cos(u*23+seed)*.11+Math.sin(u*41+seed)*.085+Math.sin(u*86+seed*.2)*.04;
    const peak=Math.max(0,1-Math.abs(u-at)*base)**1.5;
    points.push([x,summit-height*(peak+ridge)+noise]);
  }
  points.push([W,830]); path(c,color,0,points);
}

function mast(c,x,y,K,style) {
  c.save();c.translate(x,y);c.scale(K,K);
  const cold=style%2===0?'#8ce7fa':'#ffc77d';
  path(c,'#161b34',0,[[-12,0],[-4,-128],[4,-128],[12,0]]);
  path(c,'#eb9168',1.9,[[-9,-17],[-3,-127]]);
  paint(c,'#1a2336',-3,-225,6,114);
  paint(c,'#10111f',-1,-266,2,58);
  paint(c,'#e6875b',-2,-219,4,52);
  for(let i=0;i<7;i++)paint(c,'#3e2744',-3,-219+i*8,6,2);
  path(c,'#10172d',0,[[-19,-150],[19,-150],[12,-124],[4,-115],[-4,-115],[-12,-124]]);
  for(let i=0;i<3;i++){
    paint(c,'#202034',-21+i,-151+i*7,42-2*i,6);
    paint(c,cold,-20+i,-150+i*7,40-2*i,2.8);
  }
  paint(c,'#222236',-12,-161,24,6);paint(c,cold,-11,-160,22,1.5);
  for (const [dx,dy] of [[0,-265],[0,-202],[18,-151],[-18,-151]]) lamp(c,dx,dy,2.2,'#ff6a4a');
  glow(c,0,-144,31,cold+'42');
  c.restore();
}
function city(c,W,seed,cityId,weather) {
  const rng=rand(seed);
  const scale=clamp(W/1700,.57,1.19);
  const coastal=['busan','incheon','jeju','gangneung'].includes(cityId);
  const dusk=weather.day*.46+weather.light*.16;
  const base=blend('#060e25','#3c4d64',dusk);
  const windows=['#ffce82','#ffc46d','#e8b2a0','#ffab67','#a7dafa','#ffd899','#fff9d8'];
  const offset=cityId==='seoul' ? .184 : .15+rng()*.125;
  const K=cityId==='jeju'?.6:1;
  const lit=[];
  mountains(c,W,seed+55,.87,134,3.5,636,blend('#583962',weather.horizon,.35));
  mountains(c,W,seed+18,offset,143*scale,4,666,blend('#292851',weather.horizon,.16));
  if (['seoul','daegu','gwangju','daejeon'].includes(cityId))
    mast(c,W*offset,697-143*scale,scale*.94,seed);
  if (cityId==='jeju') {
    mountains(c,W,seed+29,.26,176,2.75,688,'#2c3156');
    for(let i=0;i<4;i++) {
      const x=W*(.71+i*.076), y=588+i%2*18;
      paint(c,'#171c3b',x,y,4,180);
      for(let j=0;j<3;j++) {
        const a=2*PI*j/3+i*.6;
        path(c,'#181935',3,[[x+2,y],[x+Math.cos(a)*48*scale,y+Math.sin(a)*48*scale]]);
      }
      lamp(c,x+2,y,2,'#ffa365');
    }
  }
  function block(x,y,w,h,level,special=false) {
    const side=w*(.17+rng()*.19),Y=y-h;
    const back=level===0;
    const frontColor=back?blend('#282752',weather.horizon,.24+rng()*.10):blend(base,'#536393',.15+level*.01+rng()*.21);
    const sideColor=blend(frontColor,base,.5);
    paint(c,frontColor,x,Y,w,h);paint(c,sideColor,x+w-side,Y,side,h);
    paint(c,blend(frontColor,'#f8aaa3',.34),x,Y,w,1.2);
    const edge=back?3:5;
    if(rng()>.5)paint(c,sideColor,x+w*.13,Y-w*.11,w*.54,w*.12);
    if(rng()>.69){
      const sx=x+w*.5, H=w*.35;
      paint(c,sideColor,sx,Y-H,1.5,H);
      if(h>90) lamp(c,sx,Y-H,1.4,'#ff795d');
    }
    const gap=back?4:5.8;
    const shade=windows[Math.floor(rng()*windows.length)];
    const bands=level===1 && rng()>.62;
    for(let j=Y+5;j<y-2;j+=gap) {
      if(bands)paint(c,sideColor,x,j-1,w,3.2);
      if(back && rng()>.35)continue;
      for(let sx=x+2;sx<x+w-edge;sx+=edge+1) {
        if(rng()>.42-weather.day*.29)continue;
        const ton=rng()>.71?windows[Math.floor(rng()*windows.length)]:shade;
        c.globalAlpha=(back?.3:.50)+rng()*.47;
        paint(c,ton,sx,j,edge*(bands?.9:.54),level===2?3:1.8);
      }
    }
    c.globalAlpha=1;
    if(special || (level>0 && h>185)) {
      const light=seed%2===0?'#f6ad69':'#80dfff';
      paint(c,light,x,Y,2.1,h);paint(c,light,x+w-2,Y,1.3,h);
      paint(c,'#ffca77',x,Y+2,w,2.2);
      lamp(c,x+w-3,Y,2,'#ff7864');
      if(special) {
        for(let i=0;i<3;i++)paint(c,'#f8be83',x+5,Y+7+i*5,w-10,1.6);
      }
    }
    if (level===2)lit.push([x+w*.53,shade]);
  }
  for(let x=-15;x<W;) {
    const w=8+rng()*30*scale;
    block(x,762,w,30+(38+rng()*85)*K,0);x+=w*(.83+rng()*.32);
  }
  for(let x=-10;x<W;) {
    const w=19+rng()*42*scale;
    const edge=clamp(Math.abs(x/W-.5)*2,.1,1);
    block(x,782,w,45+K*(rng()**2*142*edge+40)*scale,1);x+=w*.87+8*scale;
  }
  if (cityId==='seoul' || cityId==='busan') {
    c.save();c.translate(W*.834,770);c.scale(scale,scale);
    const h=cityId==='seoul'?346:298;
    const outline=[[-45,0],[-34,-118],[-20,-249],[-8,-h],[0,-h+26],[10,-h+2],[24,-231],[37,-102],[45,0]];
    path(c,'#131c35',0,outline);
    c.save();c.clip();
    for(let y=-h;y<0;y+=4.5) {
      paint(c,'#2d3961',-47,y,96,2.4);
      for(let j=-45;j<46;j+=4) if(rng()>.57)
        paint(c,rng()>.48?'#ffce81':'#a0cfed',j,y,2,1.8);
    }
    for(let j=-4;j<=4;j++)path(c,'#394c72',1.4,[[j*2,-h],[j*10,0]]);
    c.restore();
    path(c,'#ffcf86',1.9,outline);
    path(c,'#ffc291',2,[[0,-h+26],[0,-h+78]]);
    lamp(c,-8,-h,2.7,'#ff725f');lamp(c,10,-h+2,2,'#ffd496');
    c.restore();
    block(W*.887,780,43*scale,232*scale,1,true);
    block(W*.77,780,57*scale,184*scale,1,true);
  } else if(cityId!=='jeju'){
    const focus=(.75+.137*rng())*W;
    for(let j=-1;j<=1;j++)
      block(focus+j*47*scale,765,40*scale,(240+rng()*100)*scale,1,true);
  }
  for(let x=-20;x<W;) {
    const w=16+rng()*48*scale;
    block(x,801,w,50+rng()*rng()*98*K*scale,2);x+=w*.92;
  }
  paint(c,base,0,780,W,33);
  for(let x=0;x<W;x+=9+rng()*25) {
    const col=windows[(rng()*windows.length)|0];
    lamp(c,x,782-rng()*4,1+rng()*2,col);
    if(rng()>.4)lit.push([x,col]);
  }
  return {lit,coastal,scale,base};
}

function bridge(c,W,seed,{coastal,scale,base}) {
  const rng=rand(seed+117);
  const deck=767, span=coastal?W*.66:clamp(279*scale,150,300);
  const start=coastal?W*.17:(W%span)*.44;
  if (coastal) {
    const p=91*scale;
    for(const x of [start,start+span]) {
      paint(c,base,x-5,deck-p-17,10,p+70);
      paint(c,'#e8cbac',x-5,deck-p-18,2,p+24);
      lamp(c,x,deck-p-18,2.7,'#ff745d');
    }
    for(let i=-1;i<=1;i++){
      const x1=start+i*span;
      let last=[x1,deck-p];
      for(let q=0;q<=80;q++){
        const t=q/80,x=x1+span*t,y=deck-11-(p-10)*(2*t-1)**2;
        path(c,'#ccddfa',1.6,[last,[x,y]]);
        if (x>0 && x<W && q%2===0) {
          paint(c,'#8d9cb7',x,y,1,deck-y);
          lamp(c,x,y,1.3,'#ffe8a9');
        }
        last=[x,y];
      }
    }
  }
  for(let x=start-span;x<W;x+=span) {
    paint(c,base,x-8,deck,16,51);
    paint(c,'#bf572e',x-8,deck+6,2,36);
    if(!coastal) {
      const n=12;
      for(let k=0;k<n;k++){
        const xx=x+span*k/n,b=span/n;
        const pts=[[xx,deck],[xx+b/2,deck-17],[xx+b,deck]];
        path(c,'#321c35',5,pts); path(c,'#eb7041',2,pts);
      }
      paint(c,'#ea8c4f',x,deck-18,span,2);
    }
    lamp(c,x+9,deck+9,2.3,'#ffbb69');
  }
  paint(c,'#12162b',0,deck,W,9);
  paint(c,'#ffa457',0,deck,W,2);
  paint(c,'#cb6d4a',0,deck+8,W,1);
  for(let x=0;x<W;x+=28*scale) {
    paint(c,'#131a33',x,deck-24,1.3,24);
    lamp(c,x,deck-24,1.8,'#ffc874');
    lamp(c,x+rng()*15,deck-3,1.5,rng()>.5?'#ff6544':'#fff4cc');
  }
}
function river(c,W,seed,{lit,base},weather) {
  const rng=rand(seed+19);
  const horizon=809;
  const tint=blend('#293969',weather.horizon,.2+weather.light*.1);
  paint(c,vert(c,horizon,200,[0,'#18182e'],[.35,tint],[1,base]),0,horizon,W,202);
  for (const [x, color] of lit) {
    const deep=12+rng()*181;
    for(let k=1;k<deep;k+=1+rng()*4) {
      const dx=(rng()-.5)*(10+k*.14);
      const size=1+rng()*(6+k*.12);
      c.globalAlpha=(1-k/deep)*rng()*.91;
      paint(c,color,x+dx-size/2,horizon+k,size,1+rng()*2);
    }
  }
  for(let k=0;k<W*1.8;k++){
    const t=rng();
    c.globalAlpha=rng()*.72;
    paint(c,k%6===0?tint:base,rng()*W,horizon+t*192,2+rng()*t*38,.5+rng()*1.8);
  }
  c.globalAlpha=1;
}
function reflection(c,{X,R},seed) {
  const horizon=809,rng=rand(seed+132);
  for(let k=0;k<880;k++) {
    const y=rng()*192;
    const span=R*(.55+y*.006);
    const x=(rng()+rng()+rng()-1.5)*span*.48;
    const w=4+rng()*y*.17;
    c.globalAlpha=Math.max(0,.7-Math.abs(x)/span*1.35)*(.08+rng()*.92)*(1-y/318);
    paint(c,rng()>.44?'#ffb349':'#ffe598',X+x-w/2,horizon+y,w,.75+rng()*1.8);
  }
  c.globalAlpha=1;
}
// A single cached city layer per preview. The thousands of windows stay put
// while the clock, changing sky, and the moon's reflection are scrubbed.
const skylines = new WeakMap();
function skyline(canvas,g,seed,id) {
  const key=[canvas.width,canvas.height,id].join(':');
  const previous=skylines.get(canvas);
  if (previous?.key===key) return previous.layer;
  const layer=document.createElement('canvas');
  layer.width=canvas.width;layer.height=canvas.height;
  const ctx=layer.getContext('2d');
  ctx.scale(layer.height/1000,layer.height/1000);
  const evening={horizon:'#ffb878',day:0,light:0};
  const features=city(ctx,g.W,seed,id,evening);
  bridge(ctx,g.W,seed,features);
  river(ctx,g.W,seed,features,evening);
  if(canvas.isConnected)skylines.set(canvas,{key,layer});
  return layer;
}
// The landscape is rendered once per viewpoint. Only the airplane moves between shots.
export function landscape(canvas,state,image) {
  const c=canvas.getContext('2d',{alpha:false});
  const {width:w,height:h}=canvas, g=geometry(w,h,state);
  const seed=Object.keys(cities).indexOf(state.city)*349+1402;
  c.save(); c.scale(h/1000,h/1000);
  const weather=sky(c,g,seed,image);
  c.globalAlpha=1-.17*weather.day;
  c.drawImage(skyline(canvas,g,seed,state.city),0,0,g.W,1000);
  c.globalAlpha=1;
  reflection(c,g,seed);
  const shade=c.createRadialGradient(g.W*.5,510,330,g.W*.5,510,Math.hypot(g.W*.5,500));
  shade.addColorStop(0,'#00031400');shade.addColorStop(1,'#00031468');
  paint(c,shade,0,0,g.W,1000);
  c.restore();
  return g;
}

export function plane(c,geom,pose,h) {
  const {X,Y,R}=geom;
  const x=X+pose.offset*R, y=Y-pose.offset*R*.108;
  const size=R*.0138;
  c.save();c.scale(h/1000,h/1000);
  c.translate(x,y);c.rotate(-.108);c.scale(size*pose.sign,size);
  c.lineJoin='round';
  const shape=new Path2D('M-34 -1 L-43 -13 L-38 -13 Q-36 -13 -34 -11 L-23 -3 L-13 -3 L-26 -16 L-21 -16 L1 -3 L23 -3 Q29 -3 32 0 Q39 2 36 4 Q34 6 26 6 L6 6 L-21 18 L-26 18 L-13 6 L-27 5 L-35 3 L-42 5 L-45 4 L-39 1 Z');
  c.fillStyle='#090d1b';c.fill(shape);
  c.lineWidth=.45;c.strokeStyle='#ffe8a476';c.stroke(shape);
  c.fillStyle='#090d1b';
  for (const dy of [-8,6]) {
    c.beginPath(); c.roundRect(-10,dy,11,4.5,1.8); c.fill();
  }
  paint(c,'#ffcb90',25,-1,4,1.2);
  for(let j=-19;j<24;j+=2.8) paint(c,'#fff0b9',j,.3,1,.84);
  lamp(c,-41,-12,.88,'#ff5031');
  lamp(c,-22,17.5,.85,'#ff563b');
  lamp(c,31,.2,.85,'#fff9dd');
  c.restore();
}

export function capture(shot, image, width=1440, frame=false) {
  const canvas=document.createElement('canvas');
  const w=canvas.width=Math.round(Math.min(width,width*shot.aspect*1.25));
  const h=canvas.height=Math.round(w/shot.aspect);
  const geom=landscape(canvas,shot,image);
  plane(canvas.getContext('2d'),geom,shot,h);
  if (!frame) return canvas;
  // The saved file includes the exact observing time and an illustration credit.
  const page=document.createElement('canvas');
  const pad=Math.round(w*.028), textSize=clamp(w*.024,18,41);
  page.width=w+2*pad;page.height=h+2*pad+textSize*3.6;
  const ctx=page.getContext('2d');
  paint(ctx,'#f8f5ed',0,0,page.width,page.height);
  ctx.drawImage(canvas,pad,pad);
  ctx.fillStyle='#17171f';
  ctx.font='800 '+textSize+'px Lens, sans-serif';
  ctx.fillText('슈퍼문 한 컷    /    '+cities[shot.city].name+'    '+timestamp(shot.day,shot.minute)+' KST',pad,h+pad+textSize*1.84);
  ctx.textAlign='right';ctx.fillText(rating(shot.offset).score+'점',w+pad,h+pad+textSize*1.84);
  ctx.font=Math.round(textSize*.58)+'px Meter, monospace';ctx.textAlign='left';
  ctx.fillStyle='#44404c';
  ctx.fillText('2026   •   Moon: NASA SVS / Ernie Wright   •   Simulated scene',pad,h+pad+textSize*3,w);
  return page;
}
