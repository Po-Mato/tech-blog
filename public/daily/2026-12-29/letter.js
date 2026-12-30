import {ink,paintField} from "./drawing.js";
import {splitText,fitText,lights,DEFAULT} from "./model.js";
const $=id=>document.getElementById(id);
const serif='Story, "AppleMyungjo","Nanum Myeongjo","Batang",serif';
const esc=s=>s.replace(/\t/g," ").trim();

function surface(g,theme,img){
  const cream=theme==="wind",sea=theme==="sea",night=theme==="night";
  g.fillStyle=cream?"#f6f4ed":"#051b29";g.fillRect(0,0,1200,1500);
  if(sea && img.complete && img.naturalWidth) {
    const h=1180,w=h*img.naturalWidth/img.naturalHeight;
    const x=img.naturalWidth/img.naturalHeight>1.4 ? .707 : .51;
    g.drawImage(img,600-w*x,0,w,h);
    const fade=g.createLinearGradient(0,0,0,h);
    fade.addColorStop(0,"#04121b44");fade.addColorStop(.37,"#04121b00");
    fade.addColorStop(.535,"#051b2938");fade.addColorStop(.752,"#051b29ec");
    fade.addColorStop(1,"#051b29");g.fillStyle=fade;g.fillRect(0,0,1200,h);
  }
  if (night||cream) {
    const wash=g.createRadialGradient(600,night?1400:200,10,600,night?1200:140,1350);
    wash.addColorStop(0,night?"#285066":"#fffefa");
    wash.addColorStop(1,night?"#021124":"#e6ede8");g.fillStyle=wash;g.fillRect(0,0,1200,1500);
  }
  if (cream) {
    g.save();g.translate(604,380);ink(g,"wind",0,0,3.8);g.restore();
    g.strokeStyle="#749298";g.lineWidth=2;
    for(let j=0;j<5;j++){
      g.beginPath();g.moveTo(0,605+j*16);
      g.bezierCurveTo(410,535+j*28,744,712+j*2,1200,548+j*23);g.stroke();
    }
  } else {
    g.save();g.translate(0,night?-10:180);
    paintField(g,lights("mobile"),1200,night?745:786,1.72,"sea");
    if(night){
      g.fillStyle="#ffedce";g.beginPath();g.arc(600,372,64,0,2*Math.PI);g.fill();
      const moon=g.createRadialGradient(600,372,30,600,372,240);
      moon.addColorStop(0,"#ffe7b52e");moon.addColorStop(1,"#ffda9900");g.fillStyle=moon;
      g.fillRect(350,122,500,500);
    }
    g.restore();
  }
  g.strokeStyle=cream?"#36596566":"#ffffff5c";
  g.lineWidth=2;g.strokeRect(38,38,1124,1424);
}
export function initCard(){
  const input=$("words"),card=$("card"),g=card.getContext("2d"),large=$("large");
  const save=$("save"),saved=$("saved"),zoom=$("zoom"),erase=$("erase");
  const confirm=$("confirm"),img=$("dawn");
  const preview=large.querySelector("img");
  const occasion=document.querySelector(".intro .event").textContent.trim();
  let composing=false,queued=false;
  const labels={sea:"흰 국화",night:"별빛",wind:"바람개비"};
  const font=size=>{g.font="600 "+size+"px "+serif};
  const measure=(s,size)=>{font(size);return g.measureText(s).width};
  function paint(){
    queued=false;
    const theme=document.querySelector('input[name="theme"]:checked').value;
    const cream=theme==="wind";
    const text=esc(input.value)||DEFAULT;
    const count=splitText(input.value,101).length;
    const layout=count>100 ? null : fitText(text,measure,1010,theme==="sea"?415:550);
    save.disabled=zoom.disabled=!layout;
    erase.disabled=!input.value;
    $("length").textContent=(count>100?"100자 초과":count+" / 100자");
    input.setAttribute("aria-invalid",String(!layout));
    const error=layout?"":count>100?"100자 이내로 줄여 주세요.":"줄바꿈을 줄이면 엽서에 모두 담을 수 있습니다.";
    if(saved.textContent!==error)saved.textContent=error;
    surface(g,theme,img);
    const paper=cream?"#153549":"#fff8e9";
    const gold=cream?"#635334":"#ffdb9c";
    g.textAlign="center";g.textBaseline="middle";
    if(layout){
      font(layout.size);g.fillStyle=paper;
      const y=(theme==="sea"?1096:1002)-(layout.rows.length-1)*layout.advance/2;
      layout.rows.forEach((line,i)=>g.fillText(line,600,Math.round(y+i*layout.advance),1010));
    }else{
      font(39);g.fillStyle=paper;g.fillText(error,600,1024,1000);
    }
    g.fillStyle=gold;g.fillRect(546,1324,108,2);
    g.font="550 35px Sans, sans-serif";
    g.fillText(occasion,600,1370,1010);
    g.font="500 26px Sans, sans-serif";
    g.fillText("2026. 12. 29",600,1416);
    card.setAttribute("aria-label",occasion+" · "+labels[theme]+" 추모 엽서. "+(layout?text:error));
  }
  function update(){
    if(composing||queued)return;
    queued=true; requestAnimationFrame(paint);
  }
  input.addEventListener("compositionstart",()=>{composing=true});
  input.addEventListener("compositionend",()=>{composing=false;update()});
  input.addEventListener("input",update);
  for(const el of document.querySelectorAll('input[name="theme"]'))el.addEventListener("change",update);
  erase.addEventListener("click",()=>confirm.showModal());
  confirm.querySelector(".primary").addEventListener("click",()=>{
    input.value="";paint();confirm.close();input.focus();
  });
  confirm.querySelector(".secondary").addEventListener("click",()=>confirm.close());
  zoom.addEventListener("click",()=>{
    paint();if(zoom.disabled)return;
    preview.src=card.toDataURL("image/png");
    preview.alt=card.getAttribute("aria-label");
    large.showModal();
  });
  large.querySelector("button").addEventListener("click",()=>large.close());
  large.addEventListener("close",()=>{preview.removeAttribute("src");preview.alt="추모 엽서 미리보기"});
  save.addEventListener("click",()=>{
    paint();if(save.disabled)return;
    try{
      const a=document.createElement("a");
      // Keep activation on mobile Safari and give the download a real MIME type.
      const bytes=atob(card.toDataURL("image/png").split(",")[1]);
      const binary=new Uint8Array(bytes.length);
      for(let i=0;i<bytes.length;i++)binary[i]=bytes.charCodeAt(i);
      const url=URL.createObjectURL(new Blob([binary],{type:"image/png"}));
      a.download="기억의-물결-20261229.png";a.href=url;
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30_000);
      saved.textContent="저장 요청을 보냈습니다. 다운로드가 안 되면 엽서를 크게 열어 저장해 주세요.";
    }catch{saved.textContent="이 브라우저에서 저장할 수 없습니다."}
  });
  input.value="";
  window.addEventListener("pageshow",()=>{input.value="";paint()});
  window.addEventListener("pagehide",()=>{
    if(large.open)large.close();
    input.value="";paint();
  });
  img.addEventListener("load",update);
  document.fonts.ready.then(update);paint();
}
