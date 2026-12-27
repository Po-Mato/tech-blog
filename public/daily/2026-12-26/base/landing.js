import {assembly,turn,plate,white,gold,dark,iron,orange,red,lamp,ice,trim} from "./block.js";
import {aircraft} from "../flight/aircraft.js?v=9";
import {liveries} from "../flight/liveries.js";

// A wheeled maintenance stand keeps ski, float, twin-boom and ring-wing
// models on the same taxiway. Height is measured in aircraft-local units.
export const pads=[1.071,1.606,1.252,1.286,1.03];
export const berth=[-3.36,0,5.388],heading=2.593,scale=.742;
export function apron(root,profile,tick){
  const {hull,skin=0}=profile.hangar;
  const {part,b,finish}=assembly(root);
  part.position.fromArray(berth);
  part.rotation.y=heading;
  const span=[1.266,.784,.47,1.262,1.19][hull];
  const floor=.484;
  const stand=hull>1?.03:0;
  plate(b,dark,[0,.316,0],span*2+.6,2.04,.132);
  b.box(gold,[0,.385,0],[span*2+.58,.069,2.016]);
  for(const side of [-1,1]){
    const x=side*span,z=.714;
    const pos=hull===1?-.49:0;
    const length=hull===1?2.11:1.29;
    b.box(iron,[x,.451,pos],[.331,.066,length]);
    if(hull===3||hull===4){
      b.rod(trim,[x,.463,0],[x,.961,-.237],.118);
      b.box(dark,[x,.936,-.2],[.431,.149,1.282]);
      b.rod(iron,[.3*side,.381,.293],[.3*side,.84,.183],.098);
    }
    if(hull===2){
      b.rod(iron,[x,.389,-.15],[.299*side,.704,-.15],.082);
      b.box(dark,[.299*side,.652,-.15],[.23,.152,1.23]);
    }
    for(const end of [-1,1]){
      b.cyl(dark,[x,.241,z*end],.161,.161,.26,[0,0,turn],11);
      b.cyl(iron,[x+.143*side,.241,z*end],.089,.089,.059,[0,0,turn],8);
      b.box(orange,[x+.183*side,.406,z*end],[.162,.087,.3]);
    }
  }
  finish();
  const craft=aircraft({...liveries[skin],frame:hull});
  craft.root.scale.setScalar(scale);
  craft.root.position.y=floor+stand+scale*pads[hull];
  craft.root.traverse(obj=>{
    if(!obj.isMesh||!obj.material.vertexColors||obj.material.isMeshBasicMaterial)return;
    obj.castShadow=true;obj.receiveShadow=true;
  });
  part.add(craft.root);
  tick.push(t=>craft.spin(t*6.7));
}

export function markers(root,profile){
  const {b,lit,finish}=assembly(root);
  for(let i=0;i<12;i++){
    const x=-10.45+1.891*i,z=7.68;
    const level=profile.flight.stars[i]||0;
    b.box(dark,[x,.127,z],[1.44,.171,.31]);
    for(let j=-1;j<=1;j++){
      const active=j+1<level;
      (active?lit:b).box(active?lamp:trim,[x+j*.437,.234,z],[.314,.068,.231]);
    }
    if(level)b.box(gold,[x,.238,z-.144],[1.382,.054,.079]);
  }
  for(const [x,z] of [[-12.28,3.25],[-11.52,2.71],[-6.17,2.758],[-5.52,3.19],[9.55,2.754],[10.43,2.716],[11.29,2.74],[12.09,3.22]]){
    b.box(trim,[x,.061,z],[.384,.119,.398]);
    b.cyl(orange,[x,.354,z],.064,.169,.494,null,7);
    b.cyl(white,[x,.394,z],.096,.128,.132,null,7);
    b.cyl(red,[x,.149,z],.159,.174,.104,null,7);
  }
  // Taxi centreline with lead-in lights.
  for(let i=0;i<5;i++){
    const x=i*.913-10.78;
    b.box(ice,[x,.172,2.14],[.46,.023,.086]);
  }
  for(const x of [-1,1]){
    b.box(gold,[-8.92+x*2.672,.182,2.226],[.058,.048,1.035]);
  }
  finish();
}
