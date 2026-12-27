import {play,mode,decode,advance,permitted} from "./circuit.js";
import {tip,explain} from "./review.js";

export function session(stage,journal,shared){
  const viewer=Array.isArray(shared);
  const card=journal.read(stage);
  let actions=viewer?shared.slice():card.draft.slice();
  let run=play(stage,actions);
  const future=[];
  let mark=viewer?0:Math.min(run.index,stage.count-1);
  let main=null,flip=false,boost=false,advice=null,win=card.win,improved=false;
  const stop=()=>viewer||run.fail||run.done;
  const row=()=>stage.rows[Math.min(mark,stage.count-1)];
  const choice=()=>main===null?null:mode(main,flip,boost);
  function prepare(id){
    if(stop()||!permitted(row(),run.state,id))return false;
    ({main,flip,boost}=decode(id));
    return true;
  }
  function preview(){
    if(stop())return null;
    return advance(row(),run.state,choice());
  }
  function choose(index){
    if(!Number.isInteger(index)||index<0||index>2)return false;
    return prepare(mode(index,flip,boost));
  }
  function switchSide(){
    if(stop()||!stage.rules.reverse||main===null)return false;
    flip=!flip;return true;
  }
  function bank(){
    if(stop()||!stage.rules.bank||run.state.charge<2)return false;
    boost=!boost;return true;
  }
  function save(){
    const result=journal.note(stage,actions);
    if(!result)throw Error("Invalid move");
    ({run,win,improved}=result);
    mark=Math.min(run.index,stage.count-1);
    main=advice=null;flip=boost=false;
  }
  function send(){
    const next=preview();
    if(!next)return null;
    actions.push(next.id);
    future.length=0;save();
    return next;
  }
  function undo(count=1){
    if(viewer||!Number.isInteger(count)||!actions.length||count<1||count>actions.length)return false;
    for(let i=0;i<count;i++)future.push(actions.pop());
    save();return true;
  }
  function redo(){
    if(stop()||!future.length)return false;
    actions.push(future.pop());save();return true;
  }
  function reset(){
    if(viewer)return false;
    actions=[];future.length=0;save();return true;
  }
  function hint(){
    if(viewer||run.done)return null;
    const result=tip(stage,run);
    advice=explain(stage,run,result);
    return advice;
  }
  function use(){
    if(!advice||viewer)return false;
    const {rewind,id}=advice;
    if(rewind&&!undo(rewind))return false;
    advice=null;
    return prepare(id);
  }
  function seek(n){
    if(!viewer||!Number.isInteger(n)||n<0||n>=stage.count)return false;
    mark=n;return true;
  }
  function stats(){
    const finished=run.done||run.fail;
    const at=viewer?run.steps[mark]:finished?run.steps.at(-1):null;
    const current=at||preview();
    const option=current?row().options[current.id]:null;
    const state=at?.state??run.state;
    const score=viewer?run.steps.slice(0,mark+1).reduce((n,t)=>n+t.points,0):run.score;
    return {run,state,row:row(),option,move:current,score,mark,win,improved,viewer,
      inactive:stop(),main,boost,flip,advice,canRedo:future.length>0,actions:actions.slice()};
  }
  return {stats,choose,switchSide,bank,send,undo,redo,reset,hint,use,
    dismiss:()=>{advice=null},seek};
}
