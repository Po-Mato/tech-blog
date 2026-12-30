// Rear silhouette, built in local pixel coordinates. Body parallax follows steering.
export const PAINTS=[
 {name:"체리 레드",light:"#ffad69",base:"#fc4438",shade:"#c40b30",low:"#630f33"},
 {name:"라군 블루",light:"#c5fff2",base:"#31e2df",shade:"#117baf",low:"#19397c"},
 {name:"택시 옐로",light:"#fff4ad",base:"#ffca38",shade:"#eb681f",low:"#8e3727"},
 {name:"라일락",light:"#ffdaff",base:"#cf94ff",shade:"#815fe1",low:"#4e2598"}
];
export function car(g,x,y,width,paint,steer=0,boost=false,brake=false,time=0,ghost=false){
  g.save();
  g.translate(Math.round(x),Math.round(y));
  g.scale(width/104,width/104);
  const {light,base,shade,low}=PAINTS[paint]||PAINTS[0],black="#0c0b20",metal="#72779c";
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const polygon=(c,...coords)=>{
    g.fillStyle=c;g.beginPath();
    for(let i=0;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
    g.closePath();g.fill();
  };
  const k=Math.round(steer*5);
  if(!ghost) {
    polygon("#0d0928ae",-54,-8,-43,-15,44,-15,54,-8,59,0,48,4,-48,4,-61,1);
    rect("#090b21aa",-47,0,94,3);
    if(boost)rect("#25edff66",-41,1,82,2);
  }
  // Tires and running gear
  for(const side of [-1,1]){
    const wheel=side<0?-46:32;
    rect(black,wheel,-17,14,18);rect("#302644",wheel+2,-6,10,1);
    for(let j=0;j<4;j++)rect("#201b32",wheel+1+j*3,-4,1,4);
    rect(black,side===1?40:-53,-34,13,6);
    rect(base,side===1?44:-52,-34,8,3);
    rect(light,side===1?45:-51,-34,6,1);
  }
  polygon(black,-49,-29,-38+k,-34,-29+k,-47,-20+k,-49,21+k,-49,29+k,-47,38+k,-34,49,-29,51,-21,49,-4,-49,-4,-51,-21);
  polygon(base,-48,-26,-38+k,-33,-28+k,-46,-17+k,-48,16+k,-48,28+k,-46,38+k,-33,48,-26,48,-13,-48,-13);
  polygon(light,-29+k,-45,-20+k,-48,20+k,-48,28+k,-45,17+k,-46,-18+k,-46);
  polygon("#232442",-33+k,-31,-24+k,-44,24+k,-44,34+k,-31);
  polygon("#66416b",-25+k,-42,24+k,-42,28+k,-37,4+k,-37);
  polygon("#ee7c64",6+k,-41,24+k,-41,26+k,-38);
  for(let j=0;j<5;j++){
    const m=22+j*2;
    rect("#0c1230",-m+k,-42+2.5*j,m*2,1.45);
  }
  polygon(shade,-43,-29,-34+k,-33,34+k,-33,44,-29,39,-24,-38,-24);
  polygon(light,-48,-26,-40,-31,-32,-31,-37,-27);
  polygon(light,48,-26,40,-31,32,-31,37,-27);
  rect(low,-40,-29,80,4);rect(black,-32,-35,4,10);rect(black,28,-35,4,10);
  // Wing, deck and rim insulation
  rect(black,-47,-37,94,5);rect(light,-46,-37,92,1);rect("#432747",-45,-36,90,1);
  rect(black,-47,-38,3,8);rect(black,44,-38,3,8);
  rect(shade,-48,-28,96,20);rect(base,-48,-28,96,3);rect(light,-46,-28,92,1);
  rect(black,-46,-24,92,10);rect("#280f2e",-16,-22,32,7);
  for(let j=0;j<3;j++)rect("#54405b",-15,-22+3*j,30,1);
  rect("#f6d083",-3,-21,6,3);
  for(const side of [-1,1]){
    const at=side<0?-45:19;
    rect("#aa1241",at,-23,26,8);
    for(let j=0;j<2;j++){
      const a=at+1+j*12;
      rect("#ff4336",a,-22,11,6);
      rect(brake?"#fff9d0":"#ff9841",a+1,-21,9,4);
      rect(brake?"white":"#ffdb7b",a+1,-21,9,1.5);
    }
    if(brake){rect("#ff23185c",at-4,-26,34,14);rect("#fff4ac",at+2,-21,21,3)}
  }
  rect(base,-49,-14,98,4);rect(light,-48,-14,96,1);
  rect(low,-48,-10,96,4);rect(black,-38,-8,76,4);
  rect("#46415f",-14,-12,28,6);rect("#fff3c7",-11,-12,22,6);
  rect(black,-9,-11,4,1);rect(black,-4,-11,2,1);rect(black,3,-11,6,1);
  rect(black,-9,-9,7,1);rect(black,0,-9,2,1);rect(black,4,-9,4,1);
  for (const at of [-31,24]) {
    rect(metal,at,-8,8,5);rect("#170d24",at+1,-7,6,3);
    if(boost){
      const tail=10+Math.sin(42*time+at)*5;
      polygon("#5e5aff",at-1,-6,at+10,-6,at+3,tail*1.8);
      polygon("#1ce6ff",at,-6,at+9,-6,at+3,tail*1.2);
      polygon("#e8ffff",at+1,-6,at+7,-6,at+4,tail*.5);
    }
  }
  g.restore();
}
