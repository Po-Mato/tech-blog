import {cities,days,photos,zooms,clock,locate,initial,flight,advice,encodeShot,decodeShot,remember,rating,timestamp,shareUrl,changeNight,clamp} from './model.js';
import {landscape,plane,capture} from './scene.js';
const $=id=>document.getElementById(id);
const storage={
  get(key,fallback){try{return JSON.parse(localStorage.getItem('moonshot.'+key)??'null')??fallback;}catch{return fallback;}},
  set(key,value){try{localStorage.setItem('moonshot.'+key,JSON.stringify(value));return true;}catch{return false;}}
};
const overlay=$('overlay'),view=$('view'),land=$('land'),air=$('air'),moment=$('moment');
const airbrush=air.getContext('2d');
const settings=initial();
const images=new Map();
let pause=matchMedia('(prefers-reduced-motion: reduce)').matches;
let sound=storage.get('sound',true)!==false;
let phase=1.52,prevTime=0,currentPose=flight(phase);
let geo=null,lastRender=0,frame=0,scheduled=0,inView=true,painted='';
let chosen=null,canStore=true;
const saved=storage.get('album',[]);
let album=Array.isArray(saved)?saved.filter(s=>decodeShot(s)).slice(0,9):[];
let best=Number(storage.get('best',0));
if(!Number.isInteger(best)||best<0||best>100) best=0;
function imageFor(day) {
  if(!images.has(day)) {
    const i=new Image();i.src=photos[day];images.set(day,i);
    i.addEventListener('load',()=>{if(settings.day===day) requestPaint();});
    i.addEventListener('error',()=>{images.delete(day);if(day===settings.day)$('hint').textContent='월면을 불러오지 못했어요. 새로고침해 주세요.';});
  }
  return images.get(day);
}
function format(t){return (t>=1440?'다음 날 ':'')+clock(t);}
function syncControls(){
  const {city,minute,day,lens}=settings;
  const {rise,transit,set,alt,az,direction}=locate(settings);
  $('city').value=city;$('night').value=day;
  $('city-name').textContent=cities[city].name;
  $('night-name').textContent='12월 '+day+'일';
  $('bearing').style.transform='rotate('+az+'deg)';
  $('azimuth').textContent=direction+' '+Math.round(az)+'°';
  $('altitude').textContent='고도 '+Math.round(alt)+'°';
  $('rollover').hidden=minute<1440;
  $('when').textContent=clock(minute);
  $('magnification').textContent=zooms[lens]+'×';
  $('lens').setAttribute('aria-label','현재 '+zooms[lens]+'배, 줌 배율 변경');
  moment.min=rise;moment.max=set;moment.value=minute;
  moment.setAttribute('aria-valuetext',format(minute)+' '+direction+' 고도 '+Math.round(alt)+'도');
  for(const [id,time] of Object.entries({rise,transit,set})){
    const btn=$(id);
    btn.querySelector('b').textContent=clock(time);
    btn.setAttribute('aria-label',btn.querySelector('span').textContent+' '+format(time));
    btn.setAttribute('aria-pressed',minute===time);
  }
  $('best').textContent=best;
  land.setAttribute('aria-label',cities[city].name+' '+timestamp(day,minute)+'의 슈퍼문, '+direction+' 고도 '+Math.round(alt)+'도');
}
function updateTable(){
  const {city}=settings;
  $('table-title').textContent=cities[city].name+'에서 달이 뜨고 지는 시각';
  days.forEach((day,i)=>{
    const row=$('times').rows[i];
    const {rise,transit,set}=cities[city][day];
    [rise,transit,set].forEach((time,j)=>row.cells[j+1].textContent=format(time));
    row.toggleAttribute('data-current',settings.day===day);
  });
}
function drawPlane(){
  airbrush.clearRect(0,0,air.width,air.height);
  plane(airbrush,geo,currentPose,air.height);
}
function drawScene(){
  scheduled=0;
  const {width,height}=view.getBoundingClientRect();
  const dpr=Math.min(devicePixelRatio,2,2180/width,1700/height);
  const w=Math.round(width*dpr),h=Math.round(height*dpr);
  if(!w || !h)return;
  const image=imageFor(settings.day);
  if (!image.naturalWidth) {
    $('shutter').disabled=true;
    syncMotion();
    return;
  }
  const key=[w,h,settings.city,settings.day,settings.minute,settings.lens].join(':');
  if (painted===key) {
    $('shutter').disabled=false;
    syncMotion();
    return;
  }
  for(const canvas of [land,air]){
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
  }
  geo=landscape(land,settings,image);
  painted=key;
  currentPose=flight(phase,geo);
  const {X,Y,W,R}=geo;
  Object.assign($('target').style,{
    left:X/W*100+'%',top:Y/10+'%',width:R*2.22/W*100+'%',height:R*.222+'%'
  });
  drawPlane();
  $('shutter').disabled=!image.naturalWidth;
  syncMotion();
}
function requestPaint() {
  if(!scheduled)scheduled=requestAnimationFrame(drawScene);
}
function refresh() { syncControls();requestPaint(); }
function canFly() {
  return !pause && !overlay.open && !document.hidden && inView && geo && !$('shutter').disabled;
}
function tick(now){
  frame=0;
  if(!canFly())return;
  if(prevTime)phase=(phase+Math.min(90,now-prevTime)/1000)%12;
  prevTime=now;
  if(now-lastRender>=14){
    lastRender=now;
    currentPose=flight(phase,geo);
    drawPlane();
  }
  frame=requestAnimationFrame(tick);
}
function syncMotion(){
  if(!canFly()) {
    cancelAnimationFrame(frame);frame=prevTime=0;
  } else if(!frame)frame=requestAnimationFrame(tick);
}
function setPause(value) {
  pause=value;
  $('freeze').querySelector('use').setAttribute('href',pause?'#play':'#pause');
  $('freeze').setAttribute('aria-label',pause?'비행기 움직이기':'비행기 멈추기');
  $('hint').classList.toggle('paused',pause);
  $('hint').textContent=pause?'멈춤 · 재생 버튼으로 비행을 시작하세요':'비행기가 달 한가운데 올 때 셔터를 누르세요';
  syncMotion();
}
function setSound(value) {
  sound=value;
  $('sound').querySelector('use').setAttribute('href',sound?'#on':'#off');
  $('sound').setAttribute('aria-pressed',String(sound));
}
$('freeze').onclick=()=>setPause(!pause);
$('sound').onclick=()=>{setSound(!sound);storage.set('sound',sound);};
$('city').onchange=$('night').onchange=()=>{
  Object.assign(settings,changeNight(settings,$('city').value,Number($('night').value)));
  refresh();updateTable();
};
moment.oninput=()=>{settings.minute=Number(moment.value);refresh();};
for(const id of ['rise','transit','set']) $(id).onclick=()=>{
  settings.minute=cities[settings.city][settings.day][id];refresh();
};
$('lens').onclick=()=>{settings.lens=(settings.lens+1)%zooms.length;refresh();};
document.addEventListener('visibilitychange',syncMotion);
new ResizeObserver(requestPaint).observe(view);
new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;syncMotion();}).observe(view);
setSound(sound);setPause(pause);refresh();updateTable();
let soundCtx;
function snapSound() {
  if(!sound)return;
  try {
    const ac=soundCtx??=new AudioContext();
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    for(const [delay,freq,level] of [[0,2200,.38],[.067,970,.24]]) {
      const n=Math.floor(ac.sampleRate*.062),buf=ac.createBuffer(1,n,ac.sampleRate);
      const data=buf.getChannelData(0);
      for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*Math.exp(-i*6.8/n);
      const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
      filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.9;gain.gain.value=level;
      noise.buffer=buf;noise.connect(filter).connect(gain).connect(ac.destination);noise.start(ac.currentTime+delay);
    }
  } catch { /* Sound is optional. */ }
}
function modal(type,title) {
  $('modal-title').textContent=title;
  $('status').textContent='';
  $('copy').hidden=true;
  for(const id of ['help','photo','album']) $(id+'-body').hidden=type!==id;
  overlay.className=type+(type==='photo' && chosen.aspect<1?' upright':'');
  if(!overlay.open) overlay.showModal();
  overlay.scrollTop=0;
  syncMotion();
}
function closeModal() {
  if(overlay.open)overlay.close();
}
overlay.addEventListener('close',()=>{
  syncMotion();
  if(new URL(location.href).searchParams.has('shot')){
    const clean=new URL(location.href);
    clean.searchParams.delete('shot');
    history.replaceState(null,'',clean);
  }
});
overlay.addEventListener('click',e=>{if(e.target===overlay)closeModal();});
$('close').onclick=$('understood').onclick=$('to-story').onclick=$('to-camera').onclick=closeModal;
$('guide').onclick=()=>modal('help','촬영 방법');
function describe(s) {
  return cities[s.city].name+' · '+timestamp(s.day,s.minute)+' · '+zooms[s.lens]+'×';
}
function photo(s,source='mine') {
  chosen=s;
  const result=rating(s.offset);
  const label=source==='link'?'공유받은 한 컷':result.title;
  const canvas=capture(s,imageFor(s.day),1200);
  canvas.role='img';canvas.setAttribute('aria-label',describe(s)+' 비행기 사진 '+result.score+'점');
  $('snapshot').replaceChildren(canvas);
  $('taken').textContent=describe(s);
  $('value').textContent=result.score+'점';
  $('feedback').textContent=source==='link'?'같은 하늘에서 내 타이밍으로 찍어 보세요.':advice(s);
  $('again').querySelector('span').textContent=source==='link'?'이 장면에 도전하기':'다시 찍기';
  modal('photo',label);
}
function updateThumb() {
  const s=decodeShot(album[0]);
  if(!s)return;
  const img=imageFor(s.day);
  const draw=()=>{
    if(album[0]===encodeShot(s)) {
      $('album').querySelector('.thumbnail').replaceChildren(capture(s,img,166));
      $('album').setAttribute('aria-label','내 사진첩 '+album.length+'장');
    }
  };
  if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true});
}
function shoot() {
  if(overlay.open || !geo || !inView || $('shutter').disabled)return;
  if(scheduled) {cancelAnimationFrame(scheduled);drawScene();}
  if($('shutter').disabled)return;
  const aspect=clamp(land.width/land.height,.4,4);
  const shot=decodeShot(encodeShot({...settings,...currentPose,aspect}));
  if(!shot)return;
  snapSound();
  const score=rating(shot.offset).score;
  best=Math.max(best,score);
  $('best').textContent=best;
  album=remember(album,shot);
  canStore=storage.set('album',album)&&storage.set('best',best);
  $('flash').hidden=false;
  setTimeout(()=>$('flash').hidden=true,180);
  photo(shot);
  updateThumb();
  if (!canStore)$('status').textContent='브라우저 저장소를 쓸 수 없어 이번 화면에서만 보관해요.';
}
$('shutter').onclick=shoot;
$('again').onclick=()=>{
  const {city,day,lens,minute}=chosen;
  Object.assign(settings,{city,day,lens,minute});
  phase=1.42;currentPose=flight(phase);
  refresh();updateTable();setPause(false);closeModal();
};
$('album').onclick=()=>{
  const content=$('grid');
  content.replaceChildren();
  $('empty').hidden=album.length!==0;
  $('local-note').textContent=canStore?'이 브라우저에 최근 아홉 장을 보관합니다.':'이번 화면을 닫으면 사진이 사라집니다.';
  modal('album','내 사진첩');
  for(const value of album){
    const s=decodeShot(value),img=imageFor(s.day);
    const btn=document.createElement('button'),label=document.createElement('span');
    label.textContent=rating(s.offset).score+'점';
    btn.setAttribute('aria-label',describe(s)+' '+label.textContent);
    btn.onclick=()=>photo(s);
    btn.disabled=true;
    function thumbnail(){
      if(btn.isConnected) {
        btn.replaceChildren(capture(s,img,310),label);
        btn.disabled=false;
      }
    }
    content.append(btn);
    if(img.naturalWidth)thumbnail();else img.addEventListener('load',thumbnail,{once:true});
  }
};
$('download').onclick=()=>{
  const shot=chosen;
  const canvas=capture(shot,imageFor(shot.day),1920,true);
  canvas.toBlob(blob=>{
    if(!blob){$('status').textContent='사진을 만들지 못했어요. 다시 시도해 주세요.';return;}
    const a=document.createElement('a');
    const date=shot.day+Math.floor(shot.minute/1440);
    a.href=URL.createObjectURL(blob);a.download='moonshot-'+shot.city+'-2026-12-'+date+'-'+clock(shot.minute).replace(':','')+'.jpg';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  },'image/jpeg',.94);
};
$('share').onclick=async()=>{
  const url=shareUrl(chosen,location.href);
  const score=rating(chosen.offset).score;
  try {
    if(navigator.share){
      await navigator.share({title:'슈퍼문 한 컷',text:'내 사진은 '+score+'점! 비행기를 달 한가운데 담아 보세요.',url});
      return;
    }
    await navigator.clipboard.writeText(url);
    $('status').textContent='이 사진을 여는 링크를 복사했어요.';
  } catch(error){
    if(error?.name==='AbortError')return;
    $('copy').hidden=false;$('copy').value=url;$('copy').select();
    $('status').textContent='주소를 복사해서 공유하세요.';
  }
};
document.addEventListener('keydown',e=>{
  if(overlay.open || e.ctrlKey || e.altKey || e.metaKey || !inView)return;
  if(e.target.matches('select, input[type=text], a'))return;
  if(e.code==='Space' && !e.target.closest('button')){
    e.preventDefault();if(!e.repeat)shoot();
  } else if (e.code==='KeyP' && !e.repeat) setPause(!pause);
  else if(e.code==='KeyZ' && !e.repeat)$('lens').click();
});
updateThumb();
const shared=decodeShot(new URL(location.href).searchParams.get('shot'));
if(shared) {
  const showShared=()=>{if(!overlay.open)photo(shared,'link');};
  const img=imageFor(shared.day);
  if(img.naturalWidth)showShared();else img.addEventListener('load',showShared,{once:true});
}
