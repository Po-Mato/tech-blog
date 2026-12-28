// The chapter and selected comparison live in the URL. Readers can return
// from a school or send one exact view, without writing a reading history.
export function nightPosition(pages,key,raw){
 const i=Math.max(0,pages.findIndex(p=>p.key===key));
 const {n,focus}=pages[i];
 const cut=typeof raw==="string"&&/^[1-9]\d?$/.test(raw)&&Number(raw)<=n?Number(raw)-1:focus;
 return {i,cut};
}
export const nightHash=(key,cut)=>"#night/"+key+"?cut="+(cut+1);

export function wireNight(edition,{copy,interrupt}){
 const book=document.getElementById("night");
 const $=q=>book.querySelector(q);
 const head=$("summary"),list=$("#night-index"),prev=$("#night-prev"),next=$("#night-next");
 const dots=Array.from(book.querySelectorAll(".night-meter i"));
 const pages=Array.from(book.querySelectorAll("[data-leaf]"),el=>{
   const tabs=Array.from(el.querySelectorAll("[data-jump-cut]"));
   return {key:el.dataset.leaf,el,tabs,n:tabs.length,focus:Number(el.dataset.focus),frames:Array.from(el.querySelectorAll("[data-cut]"))};
 });
 let i=0,cut=pages[0].focus;
 const hash=()=>nightHash(pages[i].key,cut);
 const top=()=>book.scrollIntoView({block:"start"});
 const status=$("#night-status");
 const name=()=>list.selectedOptions[0].textContent;
 function read(at,which=pages[at].focus,announce=false){
   i=at;cut=which;
   const p=pages[i];
   for(const [j,q] of pages.entries()){
     q.el.hidden=i!==j;
     dots[j].classList.toggle("here",i===j);
     dots[j].classList.toggle("past",i>j);
   }
   p.frames.forEach((frame,j)=>{
     frame.hidden=j!==cut;
     p.tabs[j].setAttribute("aria-pressed",j===cut);
   });
   list.value=p.key;
   // Keep both navigation controls usable when the same element has focus.
   prev.setAttribute("aria-disabled",String(i===0));
   next.querySelector("span").textContent=i===pages.length-1?"마치기":"다음";
   if(announce)status.textContent=name()+" · "+p.frames[cut].querySelector(".night-value").innerText.replace(/\n/g," ");
 }
 read(i);
 function save(first=false){
   if(first)history.pushState({nightStart:location.hash},"",hash());
   else history.replaceState(history.state,"",hash());
 }
 function turn(at){
   if(at<0||at>=pages.length)return;
   read(at,undefined,true);save();top();
 }
 function slice(j,move=false){
   const p=pages[i];
   if(j<0||j>=p.n)return;
   read(i,j,true);save();
   if(move)p.tabs[j].focus({preventScroll:true});
 }
 function close(){
   book.open=false;
   if(location.hash.split("/")[0]==="#night"){
     const before=history.state?.nightStart;
     const path=typeof before==="string"&&!before.startsWith("#night")?before:"#report";
     history.replaceState(null,"",path||location.pathname+location.search);
   }
   head.focus({preventScroll:true});top();
 }
 head.onclick=e=>{
   e.preventDefault();
   if(book.open){close();return;}
   interrupt();read(0,undefined,true);
   book.open=true;save(true);top();
 };
 prev.onclick=()=>turn(i-1);
 next.onclick=()=>i===pages.length-1?close():turn(i+1);
 list.onchange=()=>turn(list.selectedIndex);
 $("#night-link").onclick=()=>copy(edition.url+hash());
 book.addEventListener("click",e=>{
   const el=e.target.closest("[data-jump-cut]");
   if(el)slice(Number(el.dataset.jumpCut));
 });
 book.addEventListener("keydown",e=>{
   if(!book.open||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target===list)return;
   if(e.key==="Escape"){e.preventDefault();close();return;}
   if(!["ArrowRight","ArrowLeft"].includes(e.key))return;
   const dir=e.key==="ArrowRight"?1:-1;
   e.preventDefault();
   if(e.target.closest("[data-jump-cut]"))slice(cut+dir,true);
   else turn(i+dir);
 });
 let touch;
 const leaves=$("#night-leaves");
 leaves.addEventListener("touchstart",e=>{
   touch=e.touches.length===1&&e.target.closest(".night-screen")?e.touches[0]:null;
 },{passive:true});
 leaves.addEventListener("touchend",e=>{
   const last=e.changedTouches[0],start=touch;
   touch=null;
   if(!start||!last||e.touches.length||last.identifier!==start.identifier)return;
   const x=start.clientX-last.clientX,y=Math.abs(start.clientY-last.clientY);
   if(Math.abs(x)>Math.max(54,y*1.8))turn(i+Math.sign(x));
 },{passive:true});
 leaves.addEventListener("touchcancel",()=>{touch=null;},{passive:true});
 return {
   location:()=>book.open?hash():"",
   hide(){
     if(!book.open)return;
     book.open=false;
     if(location.hash==="#night"||location.hash.startsWith("#night/"))history.replaceState(null,"","#report");
   },
   visit(route,params){
     if(route!=="night"&&!route.startsWith("night/")){
       book.open=false;return false;
     }
     interrupt();
     const pos=nightPosition(pages,route.slice(6),params.get("cut"));
     read(pos.i,pos.cut,true);book.open=true;
     requestAnimationFrame(()=>{if(book.open)top();});
     return true;
   },
 };
}
