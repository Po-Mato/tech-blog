import {dayTitle,time} from "../model.js";
import {reading,deg} from "./weather.js";

// A tour of the observations in KST, not a reconstruction of the path of
// a storm or an actual railway. Each question is scored from the archive.
const schedule=[
  [102,0,"hangar",108,"한밤의 섬","두 곳을 한눈에","#compare/26/1/0/102,108"],
  [100,7,"power",100,"같은 고개, 다른 아침","전날과 겹쳐 보기","#replay/100/26/7/1/50"],
  [216,8,"tower",108,"엇갈린 순서","두 도시의 바람","#compare/26/1/8/216,108"],
  [108,12,"flight",159,"한낮의 활주로","서울 한낮 비행","#flight/m/3"],
  [185,15,"post",189,"제주의 두 얼굴","고산 바람 실험","#lab/185/26/15"],
  [104,21,"studio",100,"산 너머 불빛","고갯길 촬영하기","#aerial/12/26"]
];
export const stops=schedule.map(([id,hour,zone,other,title,action,href],i)=>({
  id,hour,zone,other,title,action,href,day:"now",stop:i+1
}));
export const pickup=stop=>{
  const {id,hour,zone,day}=stops[stop-1];
  return {id,hour,zone,day,stop};
};
export const trainHash=n=>"#base/train/"+n;
export function trainEntry(raw){
  const m=/^#base\/train\/([1-6])$/.exec(raw);
  return m?pickup(+m[1]):null;
}
export function quiz(stations,n){
  const stop=stops[n-1];
  const p=reading(stations,stop);
  const q=reading(stations,{id:stop.other,hour:stop.hour,day:n===2?"prev":"now"});
  const minus=(x,y)=>deg(Math.abs(x-y));
  const names=[p.place,q.place];
  const first=n===2?dayTitle(p.day):p.place,second=n===2?dayTitle(q.day):q.place;
  let prompt,choices,right,why;
  const gap=minus(p.feel,q.feel);
  if(n===1){
    prompt="서울 기온은 "+deg(q.air)+"예요. 자정에 체감온도가 더 낮았던 곳은 어디일까요?";
    choices=names;
    right=Number(q.feel<p.feel);
    why="백령도는 기온이 "+minus(p.air,q.air)+" 높았지만, 풍속이 서울의 세 배를 넘었어요. 체감온도는 거꾸로 "+gap+" 낮았죠.";
  }else if(n===2){
    prompt="전날 같은 시각의 체감온도는 "+deg(q.feel)+"였어요. 하루 사이 얼마나 떨어졌을까요?";
    choices=[minus(p.air,q.air),gap];
    right=1;
    why="기온 차이는 "+choices[0]+", 체감온도 차이는 "+gap+"였어요. 서풍도 초속 4.3m에서 5.2m로 강해졌어요.";
  }else if(n===3){
    prompt="태백의 풍속은 초속 0.9m, 서울은 1.7m였어요. 기온이 낮은 태백에서 체감온도도 더 낮았을까요?";
    choices=["태백이 더 낮았다","서울이 더 낮았다"];
    right=Number(q.feel<p.feel);
    why="태백은 바람이 약해서 체감온도와 기온이 같았어요. 기온은 서울이 "+minus(p.air,q.air)+" 높았지만 체감온도는 "+gap+" 낮았어요.";
  }else if(n===4){
    prompt="서울의 기온은 낮에도 "+deg(p.air)+"였어요. 같은 시각 부산의 기온도 영하였을까요?";
    choices=["부산도 영하","부산은 영상"];
    right=Number(q.air>0);
    why="남쪽 항구 부산의 기온도 "+deg(q.air)+"까지 내려가 있었어요. 바람은 서울보다 강해 부산의 체감온도는 "+deg(q.feel)+"였죠.";
  }else if(n===5){
    prompt="두 곳 다 기온은 영상이었어요. 고산과 서귀포 중 체감온도가 영하였던 곳은 어디일까요?";
    choices=["고산만","두 곳 모두"];
    right=Number(q.feel<0);
    why="고산의 바람은 초속 18.9m, 서귀포는 3.2m였어요. 기온은 "+minus(p.air,q.air)+", 체감온도는 "+gap+" 차이가 났어요.";
  }else{
    prompt="산을 넘어 대관령으로 가면 체감온도가 "+deg(q.feel)+"예요. 북강릉과 얼마나 차이 날까요?";
    choices=[minus(p.air,q.air),gap];
    right=1;
    why="기온 차이는 "+choices[0]+"였어요. 바람이 강한 대관령에서 기온과 체감온도 차이가 더 벌어졌어요.";
  }
  const previousAir=reading(stations,{id:stop.other,day:"prev",hour:stop.hour}).air;
  return {...stop,p,q,first,second,prompt,choices,right,why,previousAir,
    when:dayTitle(p.day)+" "+time(p.hour),name:p.place};
}
export function checkTicket(questions,answers){
  const results=questions.map(({right},i)=>[0,1].includes(answers[i])?Number(answers[i]===right):null);
  const tried=results.filter(v=>v!==null).length;
  const correct=results.filter(v=>v===1).length;
  const complete=tried===questions.length;
  const ahead=results.indexOf(null)+1;
  return {results,tried,correct,complete,ahead};
}
