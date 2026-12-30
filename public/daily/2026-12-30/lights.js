// Roadside signs and lighting each share a common ground anchor.
export function lamp(g,x,y,s,side,p) {
 g.save();g.translate(x,y);g.scale(side*s,s);
 g.fillStyle=p.post;g.fillRect(-1,-102,2,102);g.fillRect(-2,-24,4,24);
 g.fillRect(-17,-103,18,2);g.fillRect(-19,-102,10,3);
 g.fillStyle=p.light;g.fillRect(-18,-100,8,2);
 g.fillStyle=p.beam;g.fillRect(-20,-101,12,5);
 g.restore();
}
export function sign(g,x,y,w,marker,color) {
 g.save();g.translate(x,y);g.scale(w/200,w/200);
 g.fillStyle="#0d1027";g.fillRect(-113,-108,5,108);g.fillRect(108,-108,5,108);
 g.fillRect(-114,-112,228,26);
 g.fillStyle="#6a6290";g.fillRect(-113,-109,226,2);
 for(let k=-108;k<110;k+=12){
    g.fillRect(k,-98,3,12);
    g.fillStyle=k%24===0?"#fff1ad":"#f68650";
    g.fillRect(k,-101,7,3);
    g.fillStyle="#6a6290";
 }
 if(marker.finish){
   for(let i=0;i<34;i++)for(let j=0;j<4;j++){
     g.fillStyle=(j+i)%2?"#252039":"#ffefd3";g.fillRect(-102+i*6,-110+j*6,6,6);
   }
 }
 g.fillStyle="#070b20";g.fillRect(-49,-117,98,31);
 g.fillStyle=marker.finish?"#ffe566":color;g.fillRect(-48,-116,96,1.8);
 g.textAlign="center";g.font="bold 18px Mono,monospace";
 g.fillText(marker.finish?"FINISH":(marker.turn>0?"> ":"< ")+marker.label,0,-95,94);
 g.restore();
}

export function object(g,x,y,w,type,phase) {
  g.save();g.translate(x,y);g.scale(w/50,w/50);
  const rect=(c,l,t,b,h)=>{g.fillStyle=c;g.fillRect(l,t,b,h)};
  const diamond=(x,y,s,c)=>{
    g.beginPath();g.moveTo(x-s,y);g.lineTo(x,y-s*1.2);g.lineTo(x+s,y);g.lineTo(x,y+s*1.2);g.fillStyle=c;g.fill()
  };
  if(type==="gate"){
    rect("#20d2dc56",-25,-1,50,7);
    rect("#64fff2",-25,-1,50,1.5);
    for(const a of [-25,22]){
      rect("#133451",a-1,-29,5,29);rect("#37f4df",a,-28,3,28);
      rect("#ebffec",a+1,-28,1,22);
      rect("#37f4df",a<0?a:a-5,-28,8,2);
    }
    const y=-14+Math.sin(phase)*1.4;
    diamond(0,y,11,"#082436");diamond(0,y,9,"#56fff1");diamond(0,y,6,"#0b5c79");diamond(0,y,3,"#fffbd2");
  }else if(type==="cone"){
    rect("#19132899",-20,-1,40,3);
    for(const c of [-12,12]){
      rect("#19162a",c-10,-3,20,4);
      for(let i=0;i<=7;i++)rect(i===3||i===6?"#fffad7":"#ff6131",c-9+i,-3-i*3,18-2*i,3);
      rect("#fbdb56",c-3,-26,6,3);
    }
  }else{
    rect("#18152b99",-25,0,50,3);rect("#14152b",-18,-17,4,17);rect("#14152b",14,-17,4,17);
    rect("#471a39",-23,-21,46,15);rect("#fff2c2",-22,-20,44,12);
    for(let i=-22;i<15;i+=13)for(let q=0;q<6;q++)rect("#fa462f",i+5-q,-20+q*2,7,2);
    for(const a of [-18,13]){rect("#f64f24",a,-25,5,4);rect("#ffdb69",a+1,-25,3,2)}
  }
  g.restore();
}
