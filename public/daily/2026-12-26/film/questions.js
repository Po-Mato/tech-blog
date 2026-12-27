import {chapters,length,indexAt} from "./book.js";

// Pause before the answer is visible. These marks are local, unranked and
// unrelated to the permanent 164-mission ledger. No account or timer.
const records=[
  [5.04,"26일 오전 7시, 세 곳 중 기온이 영상인 곳은 어디일까요?",
    ["서울","제주","부산"],1,"제주는 2.4°C였어요. 서울은 −12.6°C, 부산은 −4.7°C였어요."],
  [3.15,"26일 새벽 4시, 같은 자리에서 소포를 놓으면 전날보다 어느 쪽에 닿을까요?",
    ["북쪽","서쪽","남쪽"],2,"26일에는 북북서풍이 불어요. 게임 속 두 착지점은 남쪽으로 25.24m, 동쪽으로 40cm 벌어져요."],
  [2.56,"대관령의 이튿날 아침 7시 체감온도는 어디까지 떨어졌을까요?",
    ["−25.8°C","−16.5°C","−6.1°C"],0,"기온은 −16.5°C였지만 서풍이 초속 5.2m로 불며 체감온도는 −25.8°C였어요."],
  [5.76,"26일 정오, 서울의 세 건물을 난방하려면 열이 모두 몇 칸 필요할까요?",
    ["3칸","6칸","9칸"],2,"마을·온실·역이 각각 3칸씩 써요. 이 시간에 6칸을 생산하니 비축한 열도 필요해요."],
  [5.29,"26일의 시범 조종을 그대로 두 날에 적용하면 어느 쪽에서 더 많은 고리를 지날까요?",
    ["25일","26일","같아요"],1,"이 조종 기록으로 26일은 37개, 25일은 12개를 통과해요. 바람이 달라 고리에 닿는 시점이 달라져요."],
  [2.47,"같은 시각 산 너머 북강릉의 체감온도는 몇 도였을까요?",
    ["−7.5°C","−13.4°C","−24.8°C"],0,"밤 9시 북강릉은 대관령보다 체감온도가 17.3도 높았어요. −13.4°C는 강릉의 기록이에요."]
];
export const questions=records.map(([offset,ask,choices,right,why],i)=>({
  at:chapters[i].start+offset,index:i,ask,choices,right,why
}));
export const empty=()=>Array(questions.length).fill(null);
export function tally(answers){
  const correct=[],missed=[],remaining=[];
  for(const {index,right} of questions){
    const group=answers[index]===null?remaining:answers[index]===right?correct:missed;
    group.push(index);
  }
  const seen=correct.length+missed.length;
  return {correct,missed,remaining,seen,total:questions.length,done:!remaining.length};
}
// Seeking over a chapter never gives an answer, nor does it play an old
// question over a new picture. Unanswered chapters remain selectable.
export function cue(at,answers){
  if(!Number.isFinite(at)||at<0||at>=length)return null;
  const i=indexAt(at),q=questions[i];
  return answers[i]===null&&at>=q.at?q:null;
}
export const canAnswer=(i,n)=>Number.isInteger(i)&&i>=0&&i<questions.length&&Number.isInteger(n)&&n>=0&&n<questions[i].choices.length;
