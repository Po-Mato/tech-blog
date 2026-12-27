import {display,fragment,observation,time,windName} from "../model.js";

export const length=72,interval=12;
export const filmName="하루 만에 영하가 된 87곳";
export const series="한파 극장";
export const chapters=[
  {id:100,hour:7,place:"전국",title:"파랗게 바뀐 아침",action:"두 날의 지도 겹치기",
    url:"#replay/100/26/7/0/50",cover:"dawn",
    intro:"12월 25일과 26일, 아침 7시",
    lines:[
      "두 날의 기온이 모두 기록된 96곳을 비교했어요.",
      "영하였던 곳은 5곳에서 92곳으로 늘었어요.",
      "87곳의 기온이 0°C 이상에서 영하로 떨어졌어요."
    ]},
  {id:185,hour:4,place:"제주 고산",title:"거꾸로 간 소포",action:"고산에 소포 보내기",
    url:"#post/s/185/4",cover:"parcel",
    intro:"세 시간 전, 제주 서쪽 끝",
    lines:[
      "25일 새벽 4시에는 남서풍이 초속 11.8m로 불었어요.",
      "26일 같은 시각에는 북북서풍이 초속 22.7m로 불었어요.",
      "출발 위치와 낙하산이 같아도 게임 속 두 착지점은 25.24m 벌어져요."
    ]},
  {id:100,hour:7,place:"대관령",title:"고갯마루의 아침",action:"고갯길 항공 사진 찍기",
    url:"#aerial/1/26",cover:"pass",
    intro:"아침 7시, 대관령",
    lines:[
      "대관령의 기온은 25일 영하 1.3도에서 26일 영하 16.5도로 내려갔어요.",
      "서풍도 초속 4.3m에서 5.2m로 강해졌어요.",
      "체감온도는 하루 사이 19.7도 내려가 영하 25.8도였어요."
    ]},
  {id:108,hour:12,place:"서울",title:"얼어붙은 한낮",action:"정오의 난방 교대 시작",
    url:"#hearth/1",cover:"stove",
    intro:"낮 12시, 서울",
    lines:[
      "서울은 25일 낮 12시 기온이 영상 2.3도였어요.",
      "26일에는 같은 시각에 영하 9.2도를 기록했어요.",
      "게임 속 세 건물이 쓰는 열은 3칸에서 9칸으로 늘어요. 26일에는 6칸을 생산해요."
    ]},
  {id:185,hour:15,place:"제주 고산",title:"영상에서도 영하처럼",action:"두 날의 시범 비행 보기",
    url:"#flight/demo/11",cover:"wing",
    intro:"오후 3시, 다시 고산",
    lines:[
      "고산의 기온은 영상 1.0도였어요.",
      "초속 18.9m의 북북서풍 속에 체감온도는 영하 7.8도였어요.",
      "같은 조종 기록으로 25일에는 고리 12개, 26일에는 37개를 통과해요."
    ]},
  {id:104,hour:21,place:"북강릉",title:"불빛을 따라",action:"한파 열차 마지막 역으로",
    url:"#base/train/6",cover:"rail",
    intro:"밤 9시, 고개를 넘어",
    lines:[
      "대관령의 체감온도는 밤 9시에도 영하 24.8도였어요.",
      "산 너머 북강릉은 영하 7.5도였어요. 두 곳의 차이는 17.3도예요.",
      "이 시각 전국 97곳 중 93곳이 영하였고, 성산은 정확히 0도였어요."
    ]}
].map((c,i)=>({...c,index:i,n:i+1,start:i*interval,until:(i+1)*interval}));

// A chapter corresponds to a weather reading. A second place is optional
// and should never alter the observations shown in the film.
export const link=(index=0,place=0)=>"#film/"+(index+1)+(place?"/"+place:"");
export const indexAt=t=>Math.min(chapters.length-1,Math.max(0,Math.floor((Number.isFinite(t)?t:0)/interval)));
export function decode(hash,stations){
  const invalid={index:0,place:0,invalid:true};
  if(hash==="#film"||hash==="#film/")hash=link(0);
  if(typeof hash!=="string"||hash.length>16)return invalid;
  const tuple=/^#film\/([1-6])(?:\/([1-9][0-9]{1,2}))?$/.exec(hash);
  if(!tuple)return invalid;
  const index=Number(tuple[1])-1,place=Number(tuple[2]||0);
  if(place&&!stations.some(s=>s.id===place))return invalid;
  return {index,place,invalid:false};
}
export function matched(stations,hour){
  const rows=stations.filter(s=>s.prev[hour]?.[0]!=null&&s.now[hour]?.[0]!=null);
  const frozen=key=>rows.filter(s=>s[key][hour][0]<0).length;
  const passed=rows.filter(s=>s.prev[hour][0]>=0&&s.now[hour][0]<0);
  return {rows,previous:frozen("prev"),current:frozen("now"),passed,missing:stations.length-rows.length};
}
export function facts(station,hour){
  const degree=n=>display(n,"°C");
  return ["prev","now"].map((key,i)=>{
    const row=station[key][hour],temp=row?.[0],feel=row?.[1];
    const air=temp==null?"관측 없음":degree(temp);
    const perceived=feel==null?"관측 없음":degree(feel);
    const wind=row?.[2]==null||row?.[3]==null?"관측 없음":windName(row[3])+" "+display(row[2]," m/s");
    return {day:25+i,hour:time(hour),air,perceived,wind,map:fragment({id:station.id,day:key,hour,metric:0}),
      table:observation(key,hour)};
  });
}
