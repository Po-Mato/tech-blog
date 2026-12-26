import {dayTitle,display,time,windName,windVector} from "../model.js";
import {available} from "../chill.js";
import {terrain,limit} from "../paint.js";

export const chapters=["첫 비행","산맥과 해안","강풍 관측대"];
// Each flight uses the station's actual temperature, wind speed and wind bearing.
// Route placement, heating and boost effects are fictional game rules.
export const missions=[
  {
    id:156,hour:7,title:"첫 신호",zone:"city",goal:["center",3],
    fact:"광주는 초속 0.8m의 약한 바람이 불었어요. 이 시각 기온과 체감온도는 모두 영하 4.8도였어요.",
    lesson:"하늘색 고리의 중심으로 기체를 옮겨 보세요. 날개가 조금 벗어나도 기체 가운데가 통과하면 성공이에요.",
    tracks:["cccllcu","uerrcdc","zllqurc"],heat:[6,14],storm:[],swing:[]
  },
  {
    id:216,hour:8,title:"은빛 능선",zone:"ridge",goal:["heat",3],
    fact:"태백의 기온은 전날 아침 1.0도에서 영하 13.6도로 떨어졌어요. 바람은 초속 0.9m였어요.",
    lesson:"추울수록 열이 빨리 줄어요. 주황 고리 속 불꽃을 통과하면 열을 크게 보충해요.",
    tracks:["ccruucc","ddlquuc","rreccdl"],heat:[3,8,13,19],storm:[],swing:[]
  },
  {
    id:108,hour:12,title:"서울의 영하 한낮",zone:"seoul",goal:["streak",6],
    fact:"한낮의 서울은 영하 9.2도였어요. 전날 낮 12시보다 11.5도 낮고, 바람까지 더해 체감은 영하 15.4도였어요.",
    lesson:"옆바람이 기체를 오른쪽으로 밀어요. 비행 방향과 반대로 조금씩 보정하며 연속으로 고리를 통과하세요.",
    tracks:["cclquuec","rrxccllc","ddzlucre"],heat:[4,11,17,22],storm:[7,13,19],swing:[]
  },
  {
    id:159,hour:17,title:"노을빛 항구",zone:"bridge",goal:["clean",2],
    fact:"부산은 오후 5시에도 영하 1.3도였어요. 북서풍이 초속 5.4m로 불어 체감온도는 영하 6.8도였어요.",
    lesson:"붉은 소용돌이를 피하세요. 번개 버튼이나 스페이스바로 집중 비행을 켜면 잠시 느려지고 한 번 보호받아요.",
    tracks:["ccruecrd","zlcquerc","rdxzclqc"],heat:[5,10,16,22],storm:[4,6,8,11,14,18,20,23],swing:[]
  },
  {
    id:100,hour:7,title:"영하 25.8도",zone:"turbines",goal:["energy",65],
    fact:"26일 정시 자료에서 체감온도가 가장 낮았던 순간이에요. 대관령 기온은 영하 16.5도, 서풍은 초속 5.2m였어요.",
    lesson:"오래 비행하면 기체가 식어요. 주황 고리와 하늘색 고리를 번갈아 지나며 기체의 열을 지키세요.",
    tracks:["cccrxeuq","lcddrzcl","qcuercdx","ldcu"],heat:[4,9,15,20,25,28],storm:[6,11,13,18,22,24],swing:[]
  },
  {
    id:273,hour:7,title:"하루 사이 21.3도",zone:"valley",goal:["center",10],
    fact:"오전 7시 문경의 체감온도는 영상 3.6도에서 영하 17.7도로 21.3도나 낮아졌어요. 양일 같은 시각의 체감온도를 비교한 결과예요.",
    lesson:"흔들리는 고리의 움직임을 먼저 읽어 보세요. 고리 한가운데를 지나면 점수와 집중 에너지를 더 얻어요.",
    tracks:["cclquurr","cdxxzllc","qculcder","crdu"],heat:[3,10,16,22,27],storm:[4,6,9,15,17,21,24,26],swing:[8,12,18,21,25]
  },
  {
    id:135,hour:9,title:"고갯길 사이로",zone:"ridge",goal:["streak",10],
    fact:"추풍령에서 시속 약 26km에 해당하는 초속 7.1m의 서남서풍이 관측됐어요. 기온은 영하 9.2도, 체감온도는 영하 17.8도였어요.",
    lesson:"가까운 고리 뒤로 보이는 다음 방향을 살피세요. 집중 비행은 중심을 여러 번 맞히면 더 빨리 다시 쓸 수 있어요.",
    tracks:["cclzdlqcu","ercdrxcr","lcqclzdcu","ecrc"],heat:[4,9,14,20,26,29],storm:[4,8,11,13,15,16,18,19,21,24,27],swing:[6,10,20,23,27]
  },
  {
    id:165,hour:13,title:"목포 앞바다",zone:"harbor",goal:["clean",1],
    fact:"목포의 기온은 영하 0.8도였지만, 초속 9.4m의 북서풍에 체감은 영하 7.9도까지 내려갔어요.",
    lesson:"붉은 소용돌이 사이에 안전한 길이 있어요. 집중을 남겨 두었다가 길이 좁아질 때 사용해 보세요.",
    tracks:["ccrxcueq","lzdcrecu","rqczlxdc","rqcurc"],heat:[5,11,15,21,26,30],storm:[3,5,7,9,10,12,13,15,17,18,20,23,25,26,28],swing:[7,11,14,20,24,28]
  },
  {
    id:115,hour:15,title:"울릉도 관측소",zone:"cliffs",goal:["heat",5],
    fact:"울릉도 지면에는 당시 41.7cm의 눈이 쌓여 있었어요. 이 수치는 이날 새로 내린 눈의 양과 구분해야 해요.",
    lesson:"움직이는 주황 고리를 놓치지 마세요. 관측을 마치면 한파 기록에서 섬의 적설과 바람을 확인할 수 있어요.",
    tracks:["cruelqcrx","dclqcrurd","zxlqcceru","clcqrd"],heat:[4,9,14,19,25,31],storm:[4,6,8,11,12,15,17,19,21,23,25,28,30,31],swing:[3,7,9,12,14,18,20,25,29,32]
  },
  {
    id:102,hour:0,title:"자정의 빛",zone:"island",goal:["streak",11],
    fact:"백령도에서 26일이 시작된 순간 기온은 영하 6.8도였어요. 북북서풍이 초속 15.8m로 불어 체감온도는 영하 18도였어요.",
    lesson:"북쪽을 향해 날아가는 기체에 맞바람이 강하게 불어요. 고리가 다가오는 속도가 평소보다 느려진 만큼 중심을 노려 보세요.",
    tracks:["cccuecrcl","zdlcuecrx","dzeurclcq","ulcxrcc"],heat:[4,10,15,21,28,32],storm:[4,6,9,11,12,14,15,17,18,22,24,26,28,29,31,32],swing:[4,6,11,13,17,20,21,25,26,29,31]
  },
  {
    id:185,hour:15,title:"제주 고산의 강풍",zone:"jeju",goal:["center",14],
    fact:"제주 고산의 기온은 영상 1.0도였지만 초속 18.9m의 북북서풍이 불었어요. 체감온도는 영하 7.8도였어요.",
    lesson:"강한 바람이 속도와 방향을 모두 바꿔요. 고리의 이동 방향을 보고 한발 먼저 움직여 중심을 노려 보세요.",
    tracks:["ccquerecx","dzlxcercq","dlqrxlcue","rucxlzcqrc"],heat:[6,12,17,22,27,33],storm:[3,5,6,8,9,11,12,15,17,18,20,23,24,25,27,29,31,33,34,36],swing:[4,5,9,11,13,16,18,20,22,24,25,27,29,32,35]
  },
  {
    id:100,hour:19,title:"마지막 서풍",zone:"turbines",goal:["energy",55],
    fact:"오후 7시 대관령 기온은 영하 14.2도, 체감은 영하 25.6도였어요. 두 값의 차이 11.4도는 26일 정시 기록 중 가장 컸어요.",
    lesson:"강한 서풍과 추위가 동시에 찾아왔어요. 지금까지 익힌 기동으로 마지막 신호를 모두 모아 보세요.",
    tracks:["ccuecxlqc","drxluzcre","rqczlcrde","ulxdzcqru","ecxzlc"],heat:[4,10,16,21,27,32,37,41],storm:[4,5,7,9,10,12,14,15,17,19,20,21,23,25,26,28,29,30,33,34,36,37,39,41],swing:[3,6,10,12,14,16,18,21,23,24,26,28,29,31,33,34,36,38,41]
  }
];
export const knownTerrain=id=>({100:"turbines",108:"seoul",115:"cliffs",159:"bridge",185:"jeju",184:"jeju",189:"jeju",188:"jeju",273:"valley"})[id]||terrain(id);
export const routeFor=(index=0)=>({index,...pick(missions[index]),day:"now"});
function pick({id,hour}){return {id,hour}}
export const fromStation=({id,hour,day})=>({id,hour,day,index:-1});
export function routeHash({index,id,hour,day}){
  return index>=0?"#flight/m/"+(index+1):"#flight/s/"+id+"/"+(day==="prev"?25:26)+"/"+hour;
}
export function parseRoute(hash,stations,start=0){
  const chosen=/^#flight\/m\/(\d{1,2})$/.exec(hash);
  if(chosen&&+chosen[1]>0&&+chosen[1]<=missions.length)return routeFor(+chosen[1]-1);
  const custom=/^#flight\/s\/(\d{2,3})\/(25|26)\/(\d{1,2})$/.exec(hash);
  if(custom&&+custom[3]<24&&stations.some(s=>s.id===+custom[1])){
    return {index:-1,id:+custom[1],day:custom[2]==="26"?"now":"prev",hour:+custom[3]};
  }
  return routeFor(Number.isInteger(start)&&missions[start]?start:0);
}
export function conditions(station,{hour,day}){
  const row=station[day][hour];
  if(!available(row))return null;
  const [air,feel,speed,dir]=row;
  const [east,south]=windVector(dir);
  const cross=speed/10*east,along=-speed/10*south;
  return {air,feel,speed,dir,cross,along,
    // A northbound course. The observed vector is scaled for playability.
    drift:Math.tanh(cross/13)*.74,
    velocity:1+Math.tanh(along/16)*.188,
    chill:limit((5-air/10)/23),
    desc:display(air,"°C")+" · "+windName(dir)+" "+display(speed," m/s")+" · 체감 "+display(feel,"°C")};
}
export function weatherText(c){
  if(!c)return "바람 기록 없음";
  const side=Math.abs(c.cross)<.7?"":c.cross>0?"오른쪽으로 밀려요":"왼쪽으로 밀려요";
  const head=Math.abs(c.along)<1.6?"":c.along<0?"맞바람에 느려져요":"뒷바람에 빨라져요";
  return [side,head].filter(Boolean).join(" · ")||"바람의 영향이 작아요";
}
export function flightName(station,{day,hour}){return station.name+" · "+dayTitle(day)+" "+time(hour)}
export function goalLabel([name,n]){
  return {
    center:"정중앙 "+n+"회 이상",
    heat:"주황 고리 "+n+"개 이상",
    streak:n+"개 이상 연속 통과",
    clean:"충돌 "+n+"회 이하",
    energy:"남은 열 "+n+"% 이상"
  }[name];
}
