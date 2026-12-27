import {observation} from "../model.js";
import {fleet,hangarLink} from "../fleet.js";
import {logbook} from "../flight/pilot.js?v=7";
import {journey} from "./journey.js";
import {darkroom} from "./proofs.js";
import {collection} from "./library.js";
import {opened,adjacent,parseView,viewLink,printLink,score} from "./album.js";
import {filters,exposed,pose,measure} from "./exposure.js";
import {panel,write,get,toggle} from "./panel.js";
import {viewFacts,filmstrip,result} from "./story.js";
import {rig,finish} from "./rig.js";
import {camera} from "./camera.js";
import {twin} from "./twin.js";
import {gallery,dialogs} from "./gallery.js";
import {download,filter,filtered,reelCard,posterCard} from "./prints.js";

export function aerial({stations,remember,tease}){
  panel();
  const book=collection(stations),team=fleet(stations),pilot=logbook(stations);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const root=get("app");
  let plan=null,world=null,index=0,item=null,source=null,saved=false,pending=null;
  let master=null,sheet=null,frame=0,skin=0,raf=0,ticket=0;
  const device=rig({update:ready,fail});
  const cam=camera({rig:device,onPhoto,onExit:back,reduced,tease});
  const lab=darkroom(device);
  const galleryUI=gallery(stations,book,choose,lab,poster,schedule);
  let sheetName="";
  const settings=()=>({...exposed(index),frame,skin});
  const current=()=>book.data.photos[plan.tag]?.[index];
  let overlap=false;
  const match=twin({device,stations,remember,restore:()=>{if(plan){remember();schedule()}},save});
  const hash=()=>match.hash()??(item?printLink(plan,item.settings):pending?printLink(plan,pending):viewLink(plan,index));
  const text=()=>plan.pair+" · "+plan.label+" · 하늘 사진관"+(item?" "+item.score+"점":"");
  function scroll(){
    if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:"start",behavior:"instant"});
  }
  function state(mode){
    root.dataset.state=mode;
    const busy=mode==="loading",blocked=busy||mode==="failed";
    root.setAttribute("aria-busy",String(busy));
    get("review").hidden=mode!=="review";
    for(const key of ["heading","stamp","paging","quick"])get(key).hidden=blocked;
    get("lobby").hidden=mode==="review";
    get("load").hidden=!blocked;
    get("retry").hidden=mode!=="failed";
    get("load").querySelector("span").textContent=busy?"비행 준비 중":"지형을 불러올 수 없어요";
    if(blocked)delete root.dataset.loaded;
  }
  function paint(){
    raf=0;
    if(!world||cam.active()||item||pending||dialogs.some(key=>get(key).open)||document.hidden)return;
    device.display({...settings(),u:0});
  }
  function schedule(){
    if(world&&!raf&&!cam.active()&&!item)raf=requestAnimationFrame(paint);
  }
  new ResizeObserver(schedule).observe(get("berth"));
  function closeDialogs(){
    lab.cancel();match.stop();
    for(const id of dialogs)if(get(id).open)get(id).close();
    sheet=null;get("negative").replaceChildren();
  }
  function recents(){
    const day=opened(book.data,plan.date);
    write("total",day.count+"/"+day.total);
    get("album").title=plan.date+"일 추천 구간 "+day.count+" / "+day.total+"장";
    get("warn").hidden=book.persistent();
    if(world)filmstrip(world,index,book.data);
  }
  function craft(){
    pilot.refresh();frame=team.refresh();skin=pilot.data.skin;
    const details=finish({frame,skin});
    write("craft",details.model+" · "+details.name);
    get("hangar").href=hangarLink(frame);
  }
  function ready(next,kind){
    if(!plan||next.plan.tag!==plan.tag)return;
    world=next;
    root.dataset.loaded=kind;
    get("flag").textContent=kind==="canvas"?"간편 그래픽":"비행 게임";
    viewFacts(world,index);recents();craft();
    get("both").hidden=get("weather").hidden=index===1||!plan.reverse;
    if(cam.active()){
      cam.refresh(world);return;
    }
    if(pending&&!item){
      const photo=pending;pending=null;preview(photo);
      if(item&&overlap)compare();
      return;
    }
    if(item)return;
    state("lobby");
    if(overlap)compare();
    schedule();
    write("status",plan.pair+" "+plan.label+" · "+get("place").textContent+" "+get("reading").textContent);
  }
  function fail(){
    if(!plan)return;
    cam.exit(true);world=null;closeDialogs();
    if(item)pending=item.settings;
    item=master=null;
    state("failed");
    write("status","지형이 표시되지 않아요. 다시 시도하거나 다른 구간을 선택해 주세요.");
  }
  function compare(){
    overlap=false;void match.show(world,item?.settings,settings());
  }
  function choose(next,n=0,photo=null,origin=null,twinMode=false){
    if(!next)return;
    ticket++;cam.exit(true);closeDialogs();
    plan=next;index=n;pending=photo;source=origin;item=master=null;saved=false;overlap=twinMode;
    if(world?.plan.tag!==plan.tag)world=null;
    book.refresh();recents();
    get("terrain").href=plan.map;
    get("source").href=observation(plan.day,plan.hour);
    remember();
    if(world)ready(world,root.dataset.loaded);
    else{
      write("loading-text",plan.pair+" · "+plan.label);
      state("loading");void device.show(plan);
    }
  }
  function back(){
    if(!world)return;
    choose(plan,index);scroll();
    get("start").focus({preventScroll:true});
  }
  function start(n){
    if(!world)return;
    if(item||n!==index)choose(plan,n);
    cam.start(world,settings());
  }
  function treatment(n,update=true){
    if(!master||!item)return;
    filter(master,get("image"),n);
    item.settings.filter=n;
    for(let i=0;i<filters.length;i++)toggle("filter-"+i,i===n);
    if(update&&(saved||source==="best")){
      saved=book.store(plan,item.settings);
      if(!saved)source=null;
      recents();
    }
    if(saved||source==="best")lab.preview(plan,item,get("image"));
    remember();
  }
  function preview(data){
    const picture=device.render(data);
    if(!picture){
      pending=data;return;
    }
    const p=pose(world,data);
    item={...score(world,data),target:measure(world,data,p),t:p.t};
    master=picture;
    state("review");
    recents();result(world,item,saved,source);
    get("image").setAttribute("aria-label",plan.pair+" "+plan.label+" · "+get("subject").textContent+" 비행 게임 장면");
    treatment(data.filter,false);
    write("status",get("result").textContent+" "+item.score+"점 · "+get("keep").textContent);
    scroll();
    get("subject").tabIndex=-1;
    get("subject").focus({preventScroll:true});
  }
  function onPhoto(data){
    source=null;saved=book.store(plan,data);
    if(saved)cam.sound.play("win");
    preview(data);
  }

  function contact(){
    if(!world||get("contact").open)return;
    const list=book.data.photos[plan.tag];
    if(!list?.every(Boolean))return;
    write("contact-name","비행 사진 모음");
    get("contact").dataset.kind="strip";
    sheetName="하늘사진관-"+plan.date+"일-"+plan.hour+"시-"+plan.a+"-"+plan.b+"-모음";
    get("contact").showModal();
    get("reel-save").disabled=true;
    write("negative","세 장을 모으는 중…");
    const id=++ticket;
    requestAnimationFrame(()=>{
      if(id!==ticket||!get("contact").open)return;
      try{
        const proofs=[];
        for(const photo of list){
          const img=device.render(photo.settings,740);
          if(!img)throw Error("Missing frame");
          proofs.push(filtered(img,photo.settings.filter));
        }
        sheet=reelCard(world,list,proofs);
        const image=sheet.c.canvas;
        image.setAttribute("aria-label",plan.pair+" "+plan.label+"의 출발, 풍경, 도착 사진");
        get("negative").replaceChildren(image);
        get("reel-save").disabled=false;
      }catch{
        write("negative","사진을 모을 수 없어요. 창을 닫고 다시 시도해 주세요.");
      }
    });
  }
  async function poster(plans,date){
    if(get("contact").open||!world)return;
    const totals=opened(book.data,date);
    if(!totals.count)return;
    const rows=plans.map(trip=>book.data.photos[trip.tag]?.slice()||[null,null,null]);
    write("contact-name",date+"일 비행 사진첩");
    sheetName="하늘사진관-"+date+"일-비행사진첩";
    get("contact").dataset.kind="poster";
    get("reel-save").disabled=true;
    get("contact").showModal();
    write("negative","앨범에서 사진을 불러오는 중…");
    const id=++ticket;
    const live=()=>id===ticket&&get("contact").open;
    try{
      const poster=posterCard(date,totals);
      let count=0;
      for(const [i,trip] of plans.entries()){
        const row=rows[i];
        if(!live())return;
        const images=await lab.photos(trip,row,live);
        if(!images)throw Error("Photo unavailable");
        const previews=await Promise.all(images.map(async(src,n)=>{
          if(!row[n])return null;
          if(!src)throw Error("Preview unavailable");
          const image=new Image();image.src=src;await image.decode();return image;
        }));
        if(!live())return;
        poster.row(trip,row,previews);
        count+=row.filter(Boolean).length;
        write("negative",count+" / "+totals.count+"장 모으는 중…");
      }
      if(!live())return;
      sheet=poster;
      sheet.c.canvas.setAttribute("aria-label",date+"일 추천 구간 비행 사진 "+totals.count+"장 · "+totals.points+"점");
      get("negative").replaceChildren(sheet.c.canvas);
      get("reel-save").disabled=false;
    }catch{
      if(live())write("negative","사진을 모을 수 없어요. 닫고 해당 구간을 다시 열어 주세요.");
    }
  }
  async function save(button,action){
    if(button.disabled)return;
    button.disabled=true;
    try{await action()}
    catch{tease("사진을 저장할 수 없어요. 잠시 후 다시 시도해 주세요.")}
    finally{button.disabled=false}
  }
  get("contact").addEventListener("close",()=>{
    if(get("contact").open)return;
    sheet=null;get("negative").replaceChildren();
    schedule();
  });
  get("both").onclick=get("weather").onclick=compare;
  get("strip").onclick=get("printall").onclick=contact;
  get("reel-save").onclick=e=>{
    if(sheet)void save(e.currentTarget,()=>sheet.png(sheetName));
  };
  get("download").onclick=e=>{
    if(item)void save(e.currentTarget,()=>download(world,item,get("image")));
  };
  filters.forEach((_,n)=>{get("filter-"+n).onclick=()=>treatment(n)});
  get("select").onclick=()=>{book.refresh();galleryUI.browse(plan)};
  get("album").onclick=()=>{book.refresh();galleryUI.open(plan)};
  get("next").onclick=()=>choose(adjacent(stations,plan));
  get("prev").onclick=()=>choose(adjacent(stations,plan,-1));
  get("retry").onclick=()=>choose(plan,index,pending,source);
  get("quick").onclick=get("start").onclick=get("redo").onclick=()=>start(index);
  get("return").onclick=back;
  get("best").onclick=()=>{if(current())choose(plan,index,current().settings,"best")};
  get("advance").onclick=()=>{
    if(index<2)start(index+1);
    else{choose(adjacent(stations,plan));scroll();get("select").focus({preventScroll:true})}
  };
  for(const n of [0,1,2])get("chapter-"+n).onclick=()=>choose(plan,n);
  for(const date of [25,26])get("day-"+date).onclick=()=>{
    if(date!==plan.date&&plan.reverse)choose(journey(stations,{a:plan.a,b:plan.b,hour:plan.hour,day:plan.reverse}),index);
  };
  function open(raw){
    const view=parseView(raw,stations);
    if(!view){
      if(raw!=="#aerial")tease("관측이 온전한 첫 촬영 구간을 열었어요.");
      choose(journey(stations));return;
    }
    choose(view.plan,view.index,view.photo,view.photo?"shared":null,!!view.twin);
  }
  function close(){
    ticket++;cam.exit(true);closeDialogs();cam.sound.close();
    cancelAnimationFrame(raf);raf=0;
    plan=world=master=pending=item=null;
    delete root.dataset.loaded;
    device.close();
  }
  document.addEventListener("visibilitychange",()=>{
    if(!plan)return;
    if(document.hidden)cam.pause();
    else{
      book.refresh();recents();
      if(cam.active())cam.refresh(world);
      else{craft();schedule()}
    }
  });
  return {open,hash,text,close,pause:cam.pause};
}
