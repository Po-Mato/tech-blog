const KEY="closing-rally.20261230.v1";
const valid=(x)=>x&&Number.isFinite(x.seconds)&&x.seconds>0&&x.seconds<1500 &&
 /^(S|A|B|C)$/.test(x.grade) && Number.isSafeInteger(x.clears)&&x.clears>=0&&x.clears<=100;
export function newBook(){
  let durable=true;
  const blank=()=>({races:{},paint:0,muted:true,ghost:true});
  let current=blank();
  try{
    const obj=JSON.parse(localStorage.getItem(KEY));
    if(obj?.races&&typeof obj.races==="object"&&!Array.isArray(obj.races)){
      for(const [k,v] of Object.entries(obj.races)){
        if(/^(KOSPI|KOSDAQ)-(close|year|q[1-4]|m([1-9]|1[012]))-(tour|pro)$/.test(k)&&valid(v)){
          if(!Array.isArray(v.trace)||v.trace.length>6500||v.trace.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))delete v.trace;
          current.races[k]=v;
        }
      }
      current.paint=[0,1,2,3].includes(obj.paint)?obj.paint:0;
      current.muted=obj.muted!==false;
      current.ghost=obj.ghost!==false;
    }
  }catch{durable=false}
  function save(){
    try{ localStorage.setItem(KEY,JSON.stringify(current));durable=true }catch{durable=false}
  }
  return {
    get durable(){return durable},
    get data(){return current},
    set(k,v){current[k]=v;save()},
    record(key,res,trace){
      const old=current.races[key], best=!old||old.seconds>res.seconds;
      const g=[old?.highest||old?.grade,res.grade].filter(x=>/^[SABC]$/.test(x)).sort((a,b)=>"SABC".indexOf(a)-"SABC".indexOf(b))[0];
      const row=best?{...res,trace}:old;
      row.highest=g;
      row.runs=Math.min(999999,(Number.isSafeInteger(old?.runs)?old.runs:0)+1);
      current.races[key]=row;
      save();
      return {best,former:old?.seconds,row};
    },
    reset(){current.races={};save()}
  };
}
