import {dayTitle,time,kind,display,difference,observation} from "./model.js";
import {indexOf,momentAt,when,dateOf,replayHash,readReplay,census,changes,durationGroups,describe,chapters,chapterState,focusDescription,orderChanges} from "./replay-data.js";
import {scene} from "./replay-scene.js";
import {deltaPhrase} from "./chill.js";

const $=id=>document.getElementById("r-"+id);
const put=(id,label)=>{const el=$(id);if(el.textContent!==label)el.textContent=label};
const press=(id,active)=>$(id).setAttribute("aria-pressed",active);
const read=n=>n==null?"—":display(n,"°C");
const delta=n=>n==null?"—":(n>0?"+":"")+display(n,"°C");
const hourPad=h=>String(h).padStart(2,"0");
const symbol=key=>'<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><use href="#i-'+key+'"/></svg>';

export function replay({stations,projection,find,go,remember,tease}){
  const data=[census(stations,0),census(stations,1)];
  let active=false,state,series,station,level,placeKey="",tapeKey="",bars,rows;
  let rankKey="",crossing=false,allRows=false;
  let timer,seamTimer,speed=0,savedSeam=50,writing=false;
  const pair=()=>state?.split!=null;
  const cursor=()=>pair()?state.hour:indexOf(state);
  const total=()=>pair()?24:48;
  const picture=scene(projection,{container:$("board"),after:$("land"),ink:$("ink"),
    update:()=>{if(active)picture.show(state,series)}});
  function boundary(value){
    $("board").style.setProperty("--seam",value+"%");
    $("legend").firstElementChild.style.visibility=value>7?"visible":"hidden";
    $("legend").lastElementChild.style.visibility=value<93?"visible":"hidden";
    $("seam").value=value;
    picture.divide(value);
    $("seam").setAttribute("aria-valuetext","25일 "+value+"%, 26일 "+(100-value)+"%");
  }
  function current(){
    const text=pair()?"25일과 26일 "+time(state.hour)+" "+kind(state.metric)+" 비교":when(state)+" "+kind(state.metric);
    $("land").setAttribute("aria-label",text+" 지도. "+$("days").innerText.replaceAll("\n"," ")+" · 지점 선택은 지점명 버튼에서도 가능합니다.");
    $("split").hidden=!pair();$("legend").hidden=!pair();
    if(pair())boundary(state.split);
    put("hint",pair()?"경계선을 좌우로 움직여 보세요":"점을 눌러 지점을 바꾸세요");
    picture.show(state,series);
  }
  function tape(){
    const n=total(),pos=cursor(),key=n+"-"+state.metric;
    if(tapeKey!==key){
      tapeKey=key;
      $("range").max=n-1;
      $("bars").style.setProperty("--slots",n);
      $("tape").style.setProperty("--slots",n);
      let content="";
      const col=(level,color)=>{
        const pct=level.count?level.freezing/stations.length*100:0;
        return '<span class="r-bar '+color+'" style="--p:'+pct+'%"></span>';
      };
      for(let i=0;i<n;i++){
        const double=pair()?col(series[24+i],"now"):"";
        content+='<span class="r-slot">'+col(series[i],i<24?"prev":"now")+double+'</span>';
      }
      $("bars").innerHTML=content;
      bars=Array.from($("bars").children);
      const ticks=pair()?[0,4,8,12,16,20,23]:[0,6,12,18,24,30,36,42,47];
      $("ticks").innerHTML=ticks.map(i=>{
        const date=!pair()&&i%24===0;
        return '<span style="left:'+((i+.5)/n*100)+'%" class="'+(date?"date":"")+'">'+(date?dayTitle(i===0?"prev":"now"):hourPad(i%24))+'</span>';
      }).join("");
    }
    bars.forEach((bar,i)=>bar.classList.toggle("chosen",i===pos));
    put("clock",time(state.hour));
    $("range").value=pos;
    const summary=level.freezing+"곳 영하";
    $("range").setAttribute("aria-valuetext",pair()?time(state.hour)+", 25일 "+series[state.hour].freezing+"곳, 26일 "+series[state.hour+24].freezing+"곳 영하":when(state)+", "+summary);
    $("back").disabled=pos===0;$("forward").disabled=pos===n-1;
    put("axis","막대 높이 · "+kind(state.metric)+" 영하 지점 수");
  }
  function update(){
    const {day,id,hour,metric}=state;
    series=data[metric];station=stations.find(s=>s.id===id);level=series[indexOf(state)];
    const topic=kind(metric);
    $("screen").classList.toggle("double",pair());
    press("time",!pair());press("pair",pair());press("air",!metric);press("feel",!!metric);
    $("counts").setAttribute("aria-hidden",pair());$("two").setAttribute("aria-hidden",!pair());
    put("when",pair()?"같은 시각 · "+time(hour):when(state));
    if(pair()){
      const a=series[hour],b=series[24+hour],diff=changes(stations,hour,metric);
      put("count-a",a.freezing+" / "+a.count);
      put("count-b",b.freezing+" / "+b.count);
      put("count-label",topic+" 영하 지점 / 관측 지점");
      put("matched",diff.count===diff.down?"비교 가능한 "+diff.count+"곳 모두 전날보다 낮았어요.":"비교 가능한 "+diff.count+"곳 중 "+diff.down+"곳의 "+topic+"가 낮아졌어요.");
    }else{
      put("number",String(level.freezing));put("observed","/ "+level.count+"곳");
      put("below",topic+"가 영하였어요.");
      put("level",describe(level));
    }
    put("station",station.name);put("unit",time(hour)+" "+topic);
    put("prev-val",read(station.prev[hour]?.[metric]));put("now-val",read(station.now[hour]?.[metric]));
    press("prev-day",day==="prev");press("now-day",day==="now");
    $("prev-day").setAttribute("aria-label","25일 "+time(hour)+" "+read(station.prev[hour]?.[metric])+" 선택");
    $("now-day").setAttribute("aria-label","26일 "+time(hour)+" "+read(station.now[hour]?.[metric])+" 선택");
    const diff=difference(station,hour,metric);
    put("diff",diff==null?"한쪽 기록이 없어 비교할 수 없어요.":diff===0?"두 날의 관측값이 같아요.":"26일이 "+deltaPhrase(diff)+".");
    $("diff").classList.toggle("up",diff>0);
    $("src-a").href=observation("prev",hour);$("src-b").href=observation("now",hour);
    for(const name of ["source-now","station-link"])document.getElementById(name).href=observation(day,hour);
    const tail=id+"/"+dateOf(day)+"/"+hour;
    $("lab").href="#lab/"+tail;$("fly").href="#flight/s/"+tail;
    $("map").setAttribute("aria-label",station.name+" "+when(state)+" 지도에서 보기");
    for(const [i,el] of Array.from($("chapters").children).entries()){
      const chapter=chapters[i];
      const selected=indexOf(state)===chapter.i&&chapter.metric===metric&&chapter.id===id&&!pair();
      if(selected)el.setAttribute("aria-current","step");else el.removeAttribute("aria-current");
    }
    table();tape();ranking();current();
  }
  function ranking(){
    const {hour,metric}=state,order=$("order").value;
    const currentKey=[hour,metric,order,crossing,allRows].join("-");
    if(rankKey!==currentKey){
      rankKey=currentKey;
      const diff=changes(stations,hour,metric),entries=orderChanges(diff,hour,metric,order,crossing);
      const group=$("ranges");
      const count=diff.count;
      const missing=stations.length-count;
      put("rank-hour",time(hour));
      $("earlier").disabled=hour===0;$("later").disabled=hour===23;
      const measure=kind(metric);
      const summary=count===diff.down?"비교 가능한 "+count+"곳 모두 전날보다 "+measure+"가 낮았습니다.":
        "비교 가능한 "+count+"곳 중 "+diff.down+"곳에서 "+measure+"가 낮아졌습니다."+(diff.up?" "+diff.up+"곳은 높아졌습니다.":"")+(diff.flat?" "+diff.flat+"곳은 같았습니다.":"");
      put("transition",summary+(missing?" 한쪽 기록이 없는 "+missing+"곳은 제외했습니다.":""));
      put("n-cross",diff.crossed+"곳");press("cross",crossing);
      put("column",measure);
      group.setAttribute("aria-label",time(hour)+" 전날과 "+measure+" 비교");
      if(allRows&&entries.length<=5)allRows=false;
      const output=allRows?entries:entries.slice(0,5);
      const point=v=>100*(v+300)/450;
      group.innerHTML=output.map(row=>{
        const {station:s,a,b,delta:d}=row;
        const begin=point(a),end=point(b);
        const line="--a:"+begin.toFixed(3)+"%;--b:"+end.toFixed(3)+"%;";
        const change=(d>0?"+":"")+display(d,"°");
        const name=s.name+" · 25일 "+read(a)+", 26일 "+read(b)+", 차이 "+delta(d)+" · 지도에서 보기";
        return '<button data-place="'+s.id+'" aria-label="'+name+'"><b>'+s.name+'</b>'+
          '<span class="r-points" style="'+line+'" aria-hidden="true"><i></i><i></i></span>'+
          '<span>'+display(a,"°")+'</span><span>'+display(b,"°")+'</span>'+
          '<strong class="'+(d>0?"warmer":d<0?"cooler":"")+'">'+change+'</strong></button>';
      }).join("");
      group.scrollTop=0;
      $("no-rows").hidden=entries.length>0;
      $("expand").hidden=entries.length<=5;
      $("expand").setAttribute("aria-expanded",allRows);
      $("expand").innerHTML=(allRows?"다섯 곳만 보기":entries.length+"곳 모두 보기")+symbol("down");
    }
    for(const el of $("ranges").children){
      if(+el.dataset.place===state.id)el.setAttribute("aria-current","true");
      else el.removeAttribute("aria-current");
    }
  }
  function table(){
    const k=state.id+"/"+state.metric;
    if(placeKey!==k){
      placeKey=k;
      const info=durationGroups(station,state.metric),longest=info.longest;
      const [lo,hi]=[info.low,info.high];
      put("diary-title",station.name+"의 48시간");
      const summary=kind(state.metric)+" 기록 "+info.count+"개 중 "+info.total+"개가 0°C 미만입니다.";
      put("streak",summary+(longest?" "+when(momentAt(longest.from))+"부터 "+when(momentAt(longest.to))+"까지 "+longest.count+"번 연속 영하로 관측됐어요.":""));
      const item=(label,value)=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>';
      $("overview").innerHTML=item("정시 최저",read(lo))+item("정시 최고",read(hi))+item("관측값 없음",48-info.count+"개");
      $("rows").innerHTML=Array.from({length:24},(_,h)=>{
        const change=difference(station,h,state.metric);
        const values=[read(info.values[h]),read(info.values[h+24])];
        const aria=time(h)+" "+station.name+" "+kind(state.metric)+" 겹쳐 보기";
        return '<tr><th scope="row"><button aria-label="'+aria+'">'+time(h)+'</button></th><td>'+values[0]+'</td><td>'+values[1]+'</td><td class="'+(change>0?"warmer":change<0?"cooler":"")+'">'+delta(change)+'</td></tr>';
      }).join("");
      rows=Array.from($("rows").rows);
      rows.forEach((row,h)=>row.onclick=()=>focusTime({hour:h,split:savedSeam}));
    }
    rows.forEach((row,h)=>row.classList.toggle("current",h===state.hour));
  }
  function pause(){
    clearInterval(timer);timer=null;press("play",false);
    $("play").setAttribute("aria-label",pair()?"같은 시각 비교 재생":"48시간 재생");
  }
  function select(change,keep=false){
    if(!keep)pause();
    Object.assign(state,change);
    if(pair())savedSeam=state.split;
    update();remember();
    if(!timer)pause();
  }
  function focusTime(change){
    select(change);
    window.scrollTo({top:0,behavior:"instant"});
    $("range").focus({preventScroll:true});
  }
  function seek(i,keep=false){
    if(i>=0&&i<total())select(pair()?{hour:i}:momentAt(i),keep);
  }
  function play(){
    if(cursor()===total()-1)seek(0);
    press("play",true);$("play").setAttribute("aria-label","재생 멈춤");
    timer=setInterval(()=>{
      seek(cursor()+1,true);
      if(cursor()===total()-1)pause();
    },[1080,540,2160][speed]);
  }
  function choose(ids=null){
    pause();
    find({title:ids?"가까운 지점에서 선택":"48시간 관측 지점 찾기",
      current:state.id,view:{...state},done:id=>select({id})},ids);
  }
  function gotoMap(){
    pause();go({id:state.id,metric:state.metric,hour:state.hour,day:state.day});
  }
  function visibility(){if(document.hidden)pause()}
  for(const [i,item] of chapters.entries()){
    const b=document.createElement("button");
    b.innerHTML='<span>'+when(momentAt(item.i))+symbol("right")+'</span><b>'+item.title+'</b><small>'+item.body.replace(/\d+\.\d+(?:m|cm|도)/g,"<span class='r-nowrap'>$&</span>")+'</small>';
    b.onclick=()=>focusTime(chapterState(i));$("chapters").append(b);
  }
  $("order").onchange=()=>{pause();ranking()};
  $("ranges").onclick=e=>{
    const btn=e.target.closest("button[data-place]");
    if(btn)focusTime({id:+btn.dataset.place,split:savedSeam});
  };
  $("earlier").onclick=()=>select({hour:Math.max(0,state.hour-1)});
  $("later").onclick=()=>select({hour:Math.min(23,state.hour+1)});
  $("expand").onclick=()=>{
    pause();allRows=!allRows;ranking();
    if(!allRows)$("rank-title").scrollIntoView({behavior:"instant",block:"nearest"});
  };
  $("cross").onclick=()=>{pause();crossing=!crossing;allRows=false;ranking()};
  $("air").onclick=()=>select({metric:0});$("feel").onclick=()=>select({metric:1});
  $("time").onclick=()=>select({split:null});$("pair").onclick=()=>select({split:savedSeam});
  $("prev-day").onclick=()=>select({day:"prev",split:null});
  $("now-day").onclick=()=>select({day:"now",split:null});
  $("play").onclick=()=>timer?pause():play();
  $("back").onclick=()=>seek(cursor()-1);$("forward").onclick=()=>seek(cursor()+1);
  $("speed").onclick=()=>{
    speed=(speed+1)%3;put("speed",["1×","2×","0.5×"][speed]);
    if(timer){pause();play()}
  };
  $("range").onpointerdown=pause;
  $("range").oninput=e=>seek(+e.target.value);
  $("range").onfocus=()=>{if(timer)pause()};
  $("seam").onpointerdown=pause;
  $("seam").oninput=e=>{
    pause();savedSeam=state.split=+e.target.value;
    boundary(savedSeam);clearTimeout(seamTimer);
    seamTimer=setTimeout(syncPosition,120);
  };
  function syncPosition(){
    clearTimeout(seamTimer);
    if(active)remember();
  }
  $("seam").onchange=syncPosition;
  $("seam").onkeyup=syncPosition;
  $("board").onclick=e=>{
    if(pair())return;
    const ids=picture.nearby(e.clientX,e.clientY,e.pointerType==="touch"||$("board").clientWidth<560);
    if(ids.length===1)select({id:ids[0]});
    else if(ids.length)choose(ids);
  };
  $("find").onclick=$("choose").onclick=()=>choose();
  $("map").onclick=$("return").onclick=gotoMap;
  $("save").onclick=async()=>{
    if(writing)return;
    pause();writing=true;$("save").disabled=true;
    const selected={...state},town=station,all=series;
    try{
      const [{replayCard}]=await Promise.all([import("./replay-card.js"),document.fonts.ready]);
      if(!active)return;
      await replayCard(selected,town,all,picture.snapshot);
      tease("지도 카드를 이미지로 저장했어요.");
    }catch{tease("지도 카드를 저장하지 못했어요. 다시 시도해 주세요.")}
    finally{writing=false;$("save").disabled=false}
  };
  return {
    open(hash){
      pause();active=true;
      state=readReplay(hash,stations);
      crossing=false;allRows=false;$("order").value="drop";
      savedSeam=state.split??50;
      document.addEventListener("visibilitychange",visibility);
      picture.open();update();pause();
      document.fonts.ready.then(()=>{if(active)picture.show(state,series)});
    },
    close(){pause();clearTimeout(seamTimer);picture.close();active=false;document.removeEventListener("visibilitychange",visibility)},
    pause,hash:()=>replayHash(state),text:()=>pair()?station.name+" · "+time(state.hour)+" 전날과 겹쳐 보기":focusDescription(level,station)
  };
}
