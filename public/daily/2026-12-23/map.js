import {stageIndex, inArea} from "./find.js?v=atlas12";

const $ = selector => document.querySelector(selector);
const all = (s, parent=document) => [...parent.querySelectorAll(s)];
const svgItem = (name, attrs) => {
  const el=document.createElementNS("http://www.w3.org/2000/svg",name);
  for (const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
  return el;
};
const mean = (list,key) => list.reduce((n,a)=>n+a[key],0)/list.length;

// Stack the labels as close as possible to their latitudes, never on top of one another.
export function layout(lanes,height) {
  const total=lanes.reduce((s,g)=>s+g.h,0);
  const gap=lanes.length<2 ? 0 : Math.max(0,Math.min(14,(height-total)/(lanes.length-1)));
  // Pool adjacent conflicting positions so dense regions fan out in both directions.
  const offsets=[],blocks=[];
  let used=0;
  for(const {cy,h} of lanes){
    offsets.push(used);
    blocks.push({mid:cy-h/2-used,n:1});
    used+=h+gap;
    while(blocks.length>1 && blocks.at(-2).mid>blocks.at(-1).mid){
      const b=blocks.pop(),a=blocks.pop(),n=a.n+b.n;
      blocks.push({n,mid:(a.mid*a.n+b.mid*b.n)/n});
    }
  }
  const slack=Math.max(0,height-(used-gap));
  const starts=blocks.flatMap(b=>Array(b.n).fill(Math.min(slack,Math.max(0,b.mid))))
    .map((d,i)=>d+offsets[i]);
  return starts;
}

// The silhouettes mirror the HTML legend even when two colors look alike.
function marker(p,r){
  const kind=p.link.dataset.view;
  const dot=svgItem("g",{class:"school-dot","data-view":kind,transform:`translate(${p.x} ${p.y})`});
  const sides={
    opinion:[[-1.15*r,0],[-.58*r,-r],[.58*r,-r],[1.15*r,0],[.58*r,r],[-.58*r,r]],
    unheld:[[-r*1.2,-r*.55],[r*1.2,-r*.55],[r*1.2,r*.55],[-r*1.2,r*.55]],
    opened:[[-r,-r],[r,-r],[r,r],[-r,r]],
    statement:[[-r,-r],[r,-r],[r,r],[-r,r]],
    signature:[[0,-1.28*r],[1.28*r,0],[0,1.28*r],[-1.28*r,0]],
    process:[[0,-1.3*r],[1.3*r,r],[-1.3*r,r]]
  };
  const outer=sides[kind]?svgItem("polygon",{points:sides[kind].join(" ")}):svgItem("circle",{r});
  dot.append(outer);
  if(kind==="opened")dot.append(svgItem("rect",{x:-r*.44,y:-r*.44,width:r*.88,height:r*.88,fill:"#fffefa",stroke:"none"}));
  if(kind==="result")dot.append(svgItem("circle",{r:r*.42,fill:"#fffefa",stroke:"none"}));
  return dot;
}

function draw(surface){
  const box=surface.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const base=surface.querySelector(".map-base");
  const r=base.getBoundingClientRect();
  const w=+base.getAttribute("width"), h=+base.getAttribute("height");
  const scale=Math.min(r.width/w,r.height/h);
  const mapX=r.left-box.left+(r.width-w*scale)/2;
  const mapY=r.top-box.top+(r.height-h*scale)/2;
  const position=el=>({x:mapX+scale*Number(el.dataset.x),y:mapY+scale*Number(el.dataset.y)});
  const overlay=surface.querySelector(".leaders");
  const routes=[],pins=[],targets=[];
  surface.spots=[];
  const jump=surface.querySelector("#to-seoul");
  if(jump && !jump.hidden){
    const {x,y}=position(jump);
    const dx=Math.max(0, surface.querySelector(".west").offsetWidth+6+jump.offsetWidth/2-x);
    jump.style.setProperty("--dx",dx+"px");
    jump.style.left=x+dx+"px";
    const neighbors=all(".map-school:not([hidden])",surface).map(position)
      .filter(p=>Math.abs(p.x-(x+dx))<jump.offsetWidth/2+10 && p.y<y && y-p.y<jump.offsetHeight+24);
    const bottom=Math.min(y-12,...neighbors.map(p=>p.y-12));
    jump.style.top=bottom+"px";
    if(bottom<y-12)routes.push(svgItem("path",{class:"jump-line",d:`M${x} ${bottom} V${y}`}));
    surface.spots.push({x,y,link:jump});
    targets.push(svgItem("circle",{class:"pin-target",cx:x,cy:y,r:9}));
    pins.push(svgItem("circle",{class:"seoul-dot",cx:x,cy:y,r:box.width<410?4:5}));
  }
  for(const rail of all(".rail",surface)){
    const left=rail.classList.contains("west");
    const items=all(".map-group:not([hidden])",rail).map(group=>{
      const points=all(".map-school:not([hidden])",group).map(link=>({...position(link),link}));
      const edge=group.getBoundingClientRect();
      const x=(left?edge.right:edge.left)-box.left+(left?3:-3);
      return {group,points,cx:mean(points,"x"),cy:mean(points,"y"),h:group.offsetHeight,x};
    });
    const starts=layout(items,box.height-12);
    items.forEach(({group,points,cx,cy,h,x},i)=>{
      const top=6+starts[i];
      group.style.top=top+"px";
      const y=top+h/2;
      const route=svgItem("path",{class:"leader",d:`M${x} ${y} H${x+(left?7:-7)} L${cx} ${cy}`});
      if(points.length>1) route.setAttribute("d",route.getAttribute("d")+` M${x} ${top+5} V${top+h-5}`);
      routes.push(route);
      for(const p of points){
        if(points.length>1)routes.push(svgItem("path",{class:"twig",d:`M${cx} ${cy} L${p.x} ${p.y}`}));
        const dot=marker(p,box.width<410?3.8:box.width>720?6.8:5);
        surface.spots.push(p);
        targets.push(svgItem("circle",{class:"pin-target",cx:p.x,cy:p.y,r:12}));
        p.link.marker=dot;
        p.link.leader=route;
        pins.push(dot);
      }
    });
  }
  if(jump && !jump.hidden)pins.push(pins.shift());
  overlay.replaceChildren(...routes,...pins,...targets);
}

// A busy rail can outgrow the preferred map height as new schools are added.
// Each panel has different controls above its rails. Let the grid match
// overall heights, while keeping each surface at its own minimum.
function fitLabels(container){
  let floor=0;
  for(const rail of all(".rail",container)){
    if(!rail.offsetWidth)continue;
    const groups=all(".map-group:not([hidden])",rail);
    const needed=groups.reduce((n,g)=>n+g.getBoundingClientRect().height,0)+Math.max(0,groups.length-1)*4+12;
    floor=Math.max(floor,Math.ceil(needed));
  }
  container.style.setProperty("--label-floor",floor+"px");
}

export function connectMap(schools) {
  const atlas=$("#atlas"),pair=$(".map-pair"),modal=$("#map-detail");
  const panels=all(".map-panel"),tabs=all("[data-map]");
  const surfaces=all(".map-surface");
  const allLinks=all(".map-school");
  const byId=new Map(schools.map(s=>[s.el.id,s]));
  const toSeoul=$("#to-seoul");
  let mode="map",renderPending=false;
  const zoom=$("#map-zoom"),zoomBody=zoom.querySelector(".zoom-body");
  const legend=$(".zoom-legend");
  const normalKeys=[...legend.children];
  const meetingKeys=all("#day-summary span").map(item=>{
    const label=item.cloneNode(true);
    label.querySelector("b").remove();
    return label;
  });
  const meetingLabels=Object.fromEntries(meetingKeys.map(k=>[k.dataset.view,k.textContent.trim()]));
  const drawMaps=()=>{
    if(renderPending || atlas.hidden)return;
    renderPending=true;
    requestAnimationFrame(()=>{
      renderPending=false;
      for(const panel of panels)if(panel.offsetWidth)fitLabels(panel);
      for(const surface of surfaces)draw(surface);
    });
  };
  const observer=new ResizeObserver(drawMaps);
  for (const surface of surfaces)observer.observe(surface);
  document.fonts.ready.then(drawMaps);

  // Restoring an absolute scroll offset after a screen-height change can
  // clip the last labels even though the new layout fits. Preserve any
  // scroll past the map and leave users reading another section alone.
  function alignAtlas(){
    drawMaps();
    if(location.hash!=="#atlas"||innerWidth<=900)return;
    requestAnimationFrame(()=>{
      if(location.hash!=="#atlas"||atlas.hidden||zoom.open||modal.open)return;
      const box=pair.getBoundingClientRect();
      if(box.top<0||box.top>innerHeight/4||box.height+6>innerHeight)return;
      const tools=$(".search-tools");
      const covered=getComputedStyle(tools).position==="sticky"&&box.top<tools.getBoundingClientRect().bottom;
      if(covered||box.bottom>innerHeight)atlas.scrollIntoView({block:"start"});
    });
  }
  window.addEventListener("resize",alignAtlas);
  window.addEventListener("pageshow",e=>{if(!e.persisted)alignAtlas();});

  function setScope(target){
    pair.dataset.focus=target;
    for (const tab of tabs) tab.setAttribute("aria-pressed",String(tab.dataset.map===target));
    drawMaps();
  }
  function setMode(next){
    mode=next;
    atlas.hidden=mode==="list" || !allLinks.some(a=>!a.hidden);
    for(const btn of all(".view-mode button")) btn.setAttribute("aria-pressed",String(btn.id==="mode-"+mode));
    drawMaps();
  }
  for(const tab of tabs) tab.addEventListener("click",()=>setScope(tab.dataset.map));
  $("#mode-map").addEventListener("click",()=>setMode("map"));
  $("#mode-list").addEventListener("click",()=>setMode("list"));
  let zoomed=null,origin=null;
  function restore(){
    if(!zoomed)return;
    pair.insertBefore(zoomed,zoomed===panels[0]?pair.firstElementChild:null);
    zoomed=null;
    origin?.focus({preventScroll:true});
    drawMaps();
  }
  function openZoom(panel,button){
    if(zoomed)restore();
    zoomed=panel;
    origin=button;
    $("#zoom-title").textContent=(panel===panels[0]?"전국 현황":"서울 확대")+" · "+panel.querySelector(".map-tally").textContent;
    zoomBody.append(panel);
    if(!zoom.open) zoom.showModal();
    zoom.querySelector("button").focus({preventScroll:true});
    zoomBody.scrollTop=0;
    drawMaps();
  }
  for (const panel of panels) {
    const button=panel.querySelector(".open-zoom");
    button.addEventListener("click",()=>openZoom(panel,button));
  }
  zoom.querySelector("button").addEventListener("click",()=>zoom.close());
  zoom.addEventListener("close",restore);
  toSeoul.addEventListener("click",()=>{
    if(zoom.open || matchMedia("(min-width:901px)").matches){
      openZoom(panels[1],zoom.open?origin:toSeoul);
      return;
    }
    setScope("seoul");
    const dest=$("#map-seoul");
    dest.querySelector(".map-school:not([hidden])")?.focus({preventScroll:true});
    dest.scrollIntoView({block:"nearest"});
  });

  const close=()=>modal.close();
  modal.querySelector("button").addEventListener("click",close);
  for (const dialog of [modal,zoom]) dialog.addEventListener("click",e=>{
    if(e.target===dialog){
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)dialog.close();
    }
  });
  modal.addEventListener("close",()=>modal.querySelector(".sheet-body").replaceChildren());
  function openCard(link){
    const {el,entries,records}=byId.get(link.dataset.school);
    modal.querySelector(".sheet-foot").hidden=false;
    const place=link.dataset.place;
    const local=entries.filter((_,i)=>inArea(records[i].areas,link.dataset.site));
    const first=entries[Number(link.dataset.index)];
    const context=document.createElement("span");
    context.textContent=place;
    $("#map-heading").replaceChildren(el.dataset.name," ",context);
    const content=modal.querySelector(".sheet-body");
    content.replaceChildren(...[first,...local.filter(e=>e!==first)].map(e=>e.cloneNode(true)));
    const follow=modal.querySelector(".sheet-foot a");
    follow.href="#"+el.id;
    follow.onclick=event=>{
      event.preventDefault();
      close();
      if(zoom.open){zoom.close();restore();}
      if(location.hash===follow.hash){
        el.open=true;
        el.querySelector("summary").focus({preventScroll:true});
        el.scrollIntoView({block:"start"});
      } else location.hash=el.id;
    };
    if(!modal.open)modal.showModal();
    else modal.querySelector("button").focus({preventScroll:true});
    content.scrollTop=0;
  }
  function chooseSchool(links,title="가까운 학교 "+links.length+"곳"){
    const content=modal.querySelector(".sheet-body");
    $("#map-heading").textContent=title;
    modal.querySelector(".sheet-foot").hidden=true;
    content.replaceChildren(...links.map(link=>{
      const b=document.createElement("button");
      b.className="spot-option";
      b.type="button";
      b.dataset.view=link.dataset.view;
      b.append(link.querySelector("i").cloneNode(true),link.getAttribute("aria-label"));
      b.addEventListener("click",()=>{
        openCard(link);
        const back=document.createElement("button");
        back.className="back-to-group";
        back.type="button";
        back.textContent="← "+title;
        back.addEventListener("click",()=>{
          chooseSchool(links,title);
          content.children[links.indexOf(link)].focus();
        });
        content.prepend(back);
      });
      return b;
    }));
    if (!modal.open) modal.showModal();
    content.scrollTop=0;
  }
  for(const surface of surfaces) surface.addEventListener("click",event=>{
    if(!event.target.matches(".pin-target"))return;
    const b=surface.getBoundingClientRect();
    const distance=p=>Math.hypot(event.clientX-b.left-p.x,event.clientY-b.top-p.y);
    const nearby=surface.spots.filter(p=>distance(p)<=13).sort((a,b)=>distance(a)-distance(b));
    if(!nearby.length)return;
    if(nearby[0].link===toSeoul){toSeoul.click();return;}
    const links=nearby.map(p=>p.link).filter(a=>a!==toSeoul);
    if(links.length===1)openCard(links[0]);
    else chooseSchool(links);
  });
  for(const link of allLinks){
    link.addEventListener("click",event=>{
      if (event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
      event.preventDefault();
      openCard(link);
    });
    const highlight=active=>{
      const dot=link.marker;
      if(!dot?.isConnected)return;
      if(active)dot.parentNode.append(dot);
      dot.classList.toggle("active",active);
      link.leader.classList.toggle("active",active);
    };
    for(const name of ["mouseenter","focus"])link.addEventListener(name,()=>highlight(true));
    for(const name of ["mouseleave","blur"])link.addEventListener(name,()=>highlight(false));
  }
  // Dense national views retain every pin. A region opens the same campus picker as nearby pins.
  const density=$(".map-density"),showNames=$("#show-names"),country=panels[0];
  const regions=all(".map-group",country).map(group=>{
    const button=document.createElement("button");
    button.type="button";
    button.className="region-count";
    button.setAttribute("aria-haspopup","dialog");
    const name=group.querySelector("strong").textContent;
    const count=document.createElement("b");
    button.append(name,count);
    group.append(button);
    const campuses=()=>all(".map-school:not([hidden])",group);
    button.addEventListener("click",()=>chooseSchool(campuses(),button.getAttribute("aria-label")));
    return ()=>{
      const n=campuses().length;
      count.textContent=n;
      button.setAttribute("aria-label",name+" 캠퍼스 "+n+"곳");
    };
  });
  function updateDensity(){
    const dense=!density.hidden;
    const names=showNames.getAttribute("aria-pressed")==="true";
    country.classList.toggle("regional",dense && !names);
    country.classList.toggle("packed",dense && names);
    density.querySelector("span").textContent=names?"캠퍼스별 현황":"지역별 캠퍼스 수";
    showNames.textContent=names?"지역별로 보기":"학교명 보기";
    drawMaps();
  }
  showNames.addEventListener("click",()=>{
    showNames.setAttribute("aria-pressed",String(showNames.getAttribute("aria-pressed")!=="true"));
    updateDensity();
  });
  let previousCount=schools.length;
  return function synchronize(selected,area,visible){
    const day=selected==="day"||selected==="on-28";
    const keys=day?meetingKeys:normalKeys;
    if(legend.firstElementChild!==keys[0])legend.replaceChildren(...keys);
    let seoul=0,rest=0;
    for(const link of allLinks){
      const {el,records,lines,focusArea}=byId.get(link.dataset.school);
      const index=stageIndex(records,selected,link.dataset.site);
      link.hidden=el.hidden || !inArea(link.dataset.site,focusArea) || index===-1;
      if(link.hidden)continue;
      if(link.dataset.area==="서울")seoul++;else rest++;
      const record=records[index];
      link.dataset.view=day && record.phase ? record.phase : record.kind;
      const category=day ? meetingLabels[link.dataset.view] : lines[index].querySelector(".tag").textContent;
      link.dataset.index=String(index);
      const label=link.dataset.name+" "+link.dataset.place+" · "+category;
      link.setAttribute("aria-label",label);
      link.title=label+" · "+lines[index].querySelector(".what").textContent;
    }
    for(const group of all(".map-group"))group.hidden=!group.querySelector(".map-school:not([hidden])");
    toSeoul.hidden=!seoul;
    toSeoul.querySelector("span").textContent=seoul;
    tabs[1].querySelector("span").textContent=seoul;
    tabs[1].disabled=!seoul;
    panels[0].querySelector(".map-tally").textContent=visible+"개 대학";
    panels[1].querySelector(".map-tally").textContent=seoul+"개 대학";
    panels[1].querySelector(".map-none").hidden=seoul>0;
    $("#map-count").textContent=visible+"개 대학 · "+(seoul+rest)+"개 캠퍼스";
    pair.classList.toggle("few",visible<=4);
    density.hidden=rest<=40;
    if (!density.hidden) for (const update of regions) update();
    updateDensity();
    pair.dataset.only=seoul && rest?"":seoul?"seoul":"korea";
    if(!seoul)setScope("korea");
    else if(!rest || area==="서울")setScope("seoul");
    else if(!area && selected==="all" && visible===schools.length && visible!==previousCount) setScope("korea");
    previousCount=visible;
    setMode(mode);
  };
}
