import {windVector} from "../model.js";

// Approximate great-circle distance and local travel heading. Only the game
// uses this little energy model. One leg always advances the clock one hour.
const rad=Math.PI/180;
const nearest=x=>Math.sign(x)*Math.round(Math.abs(x));
export function track(from,to){
  const lat1=from.lat*rad,lat2=to.lat*rad,dLat=lat2-lat1,dLon=(to.lon-from.lon)*rad;
  const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
  const km=Math.round(12742*Math.asin(Math.min(1,Math.sqrt(h))));
  const dx=Math.cos((lat1+lat2)/2)*dLon,dy=-dLat,len=Math.hypot(dx,dy);
  if(!len)throw new RangeError("Coincident stations");
  return {km,east:dx/len,south:dy/len,travel:3+Math.round(km/15)};
}
export function price(direction,row){
  if(!row||![0,1,2,3].every(i=>Number.isInteger(row[i])))throw new RangeError("Missing observation");
  const [air,feel,speed,dir]=row,[east,south]=windVector(dir);
  const push=speed/10*(direction.east*east+direction.south*south);
  const heat=Math.ceil(Math.max(0,-air)/30);
  const gust=-nearest(push*.8)||0;
  const base=direction.travel+gust+heat;
  // At least one unit is spent. A thermal shield removes the heating and
  // headwind surcharge, retaining any benefit of a tailwind.
  const cost=Math.max(1,base);
  const guarded=Math.max(1,direction.travel+Math.min(gust,0));
  return {...direction,air,feel,speed,dir,push,heat,gust,base,cost,guarded,saving:cost-guarded};
}

export function schedule(spec,stations){
  const {start,ids,packs=0,calls=[],charge=0}=spec,n=ids.length;
  const nodes=ids.map(id=>stations.find(s=>s.id===id));
  const validTime=Number.isInteger(start)&&start>=0&&start+n<=23;
  if(!validTime||n<3||n>9||nodes.some(s=>!s)||new Set(ids).size!==n||![0,1,2].includes(packs)){
    throw new RangeError("Invalid itinerary");
  }
  const due=Array(n).fill(0),reserved=Array(n+1).fill(0);
  for(const [id,hour] of calls){
    const at=ids.indexOf(id),turn=hour-start;
    if(at<1||!Number.isInteger(hour)||turn<1||turn>=n||due[at]||reserved[turn])throw new RangeError("Invalid appointment");
    due[at]=hour;
    reserved[turn]=at;
  }
  const refill=charge?ids.indexOf(charge):-1;
  if(charge&&(refill<1||packs!==1))throw new RangeError("Invalid supply station");
  const ways=nodes.map(a=>nodes.map(b=>a===b?null:track(a,b)));
  const fare=(day,from,to,hour)=>price(ways[from][to],nodes[to][day][hour]);
  for(const station of nodes){
    for(let hour=start;hour<=start+n;hour++){
      for(const day of ["now","prev"]){
        const row=station[day][hour];
        if(!row||![0,1,2,3].every(i=>Number.isInteger(row[i])))throw new RangeError("Missing observation");
      }
    }
  }
  return {spec,nodes,n,due,reserved,refill,start,packs,fare};
}
