import {wrapped,places,randomSeries} from "./model.js";
const red="#aa252b",pine="#113d33";
function star(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);c.fillStyle="#d49940";c.beginPath();
  c.moveTo(0,-1);
  for(let i=0;i<4;i++){
    c.quadraticCurveTo(.097,-.10,1,0);
    c.rotate(Math.PI/2);
  }
  c.fill();c.restore();
}
function paper(height){
  const sheet=document.createElement("canvas");
  sheet.width=1200;sheet.height=height;
  const c=sheet.getContext("2d");
  const warm=c.createLinearGradient(0,20,1200,height);
  warm.addColorStop(0,"#f8efd9");warm.addColorStop(.45,"#fffbef");warm.addColorStop(1,"#f7edd8");
  c.fillStyle=warm;c.fillRect(0,0,1200,height);
  const rand=randomSeries(height);
  c.fillStyle="#9e712b10";
  for(let i=0;i<height*31;i++)c.fillRect(rand()*1200,rand()*height,1.1,1.3);
  for(const edge of [0,height-12]){
    for(let i=-1;i<18;i++){
      const x=i*72;
      c.fillStyle=i%2?red:"#185a48";
      c.beginPath();c.moveTo(x,edge+12);c.lineTo(x+9,edge);c.lineTo(x+51,edge);
      c.lineTo(x+42,edge+12);c.closePath();c.fill();
    }
  }
  for(const d of [34,42]){
    c.strokeStyle="#bf9a5c";c.lineWidth=d===34?2:1;c.strokeRect(d,d,1200-2*d,height-2*d);
  }
  for(const x of [42,1158])for(const y of [42,height-42])star(c,x,y,21);
  c.textAlign="center";c.textBaseline="middle";
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
  return c;
}
function script(c,word,x,y,px,max){
  c.save();c.translate(x,y);c.rotate(-.052);
  c.font=px+"px Hand, cursive";c.fillStyle=red;c.fillText(word,0,0,max);c.restore();
}
function stars(c,points){for(const p of points)star(c,...p)}
function extra(c,caption,x,y,r,px=22){
  c.fillStyle="#5d6149";c.font="650 "+px+"px UI, sans-serif";
  c.save();if("letterSpacing" in c)c.letterSpacing="4px";
  c.fillText(caption,x,y,2*r-26);c.restore();
  star(c,x-r,y,10);star(c,x+r,y,10);
}
function text(c,words,w,h,px){
  let rows,step;
  do{
    c.font="500 "+px+"px UI, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
    rows=wrapped(words,s=>c.measureText(s).width,w);
    step=px*1.52;
    if(rows.length*step<=h)break;
  }while(--px>=12);
  return {rows,step:Math.min(step,h/rows.length)};
}
export function renderCard(card,globe){
  const c=paper(1680);
  script(c,"Merry Christmas",600,162,114,900);
  stars(c,[[201,159,19],[965,119,14],[273,350,22],[929,305,15],[125,644,12],[1036,880,23],[208,989,18],[1042,480,13]]);
  c.drawImage(globe,168,237,864,864);
  const bottom=card.from?1417:1512;
  const {rows,step}=text(c,card.message,965,bottom-1122,51);
  const origin=(bottom+1122-(rows.length-1)*step)/2;
  c.fillStyle=pine;
  rows.forEach((row,i)=>c.fillText(row,600,origin+i*step,965));
  if(card.from){
    c.font="650 38px UI, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
    const measured=Math.min(700,c.measureText(card.from).width);
    c.fillText(card.from,670,1481,700);
    script(c,"From.",574-measured/2,1481,51,132);
  }
  const place=places.find(p=>p.id===card.place);
  c.strokeStyle="#ceb483";c.lineWidth=1.5;c.beginPath();c.moveTo(105,1541);c.lineTo(1095,1541);c.stroke();
  extra(c,"SEOUL    ·    "+place.english+"    ·    2026",600,1585,335);
  return c.canvas;
}
export function renderCover(globe){
  const c=paper(630);
  stars(c,[[112,146,14],[533,113,12],[605,234,17],[655,466,9],[1095,148,15],[1076,519,13]]);
  c.drawImage(globe,618,51,530,530);
  script(c,"Merry Christmas",355,190,74,478);
  c.fillStyle=pine;c.font="800 60px LetterSerif,serif";c.fillText("서울 스노우볼 우체국",352,300,540);
  c.font="530 31px UI,sans-serif";c.fillText("눈 내리는 크리스마스 카드 만들기",351,381,495);
  extra(c,"SEOUL    ·    2026. 12. 24",350,477,201,18);
  return c.canvas;
}
