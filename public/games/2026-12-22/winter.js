/* Ambient snow and steam. Stop painting when the shop leaves the screen. */
(() => {
  const stage = document.getElementById('stage');
  const sky = document.getElementById('weather'), ctx = sky.getContext('2d');
  if (!ctx) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let width=0, height=0, flakes=[], onScreen=true, frame=0, last=0;
  const TAU = 2*Math.PI;
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const pixelRatio = Math.min(1.5,window.devicePixelRatio || 1);
    sky.width = Math.round(width*pixelRatio);
    sky.height = Math.round(height*pixelRatio);
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    flakes = Array.from({length:Math.min(108,Math.ceil(width*height/11000))},() => ({
      x:Math.random()*width, y:Math.random()*height*.72,
      radius:.55+Math.random()*1.65, phase:Math.random()*TAU, velocity:.55+Math.random()*.85
    }));
    sync();
  }
  function steam(t,home) {
    const portrait = width/height <= .9;
    const base = height * (home ? (portrait ? .60 : .585) : (portrait ? .636 : .523));
    const size = Math.min(height,width);
    const left = width*.5;
    for(let i=0;i<3;i++) {
      const phase = (t*.00035 + i*.33) % 1;
      const x = left + ((i-1)*.055 + Math.cos(phase*5+i)*.012)*size;
      const y = base - .109*phase*size;
      ctx.beginPath();
      ctx.lineWidth = size*(.005 + phase*.006);
      ctx.lineCap = 'round';
      ctx.strokeStyle='rgba(255,242,212,'+(.175*Math.sin(Math.PI*phase))+')';
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+size*.019,y-size*.02,x-size*.019,y-size*.03,x+size*.002,y-size*.049);
      ctx.stroke();
    }
  }
  function paint(time) {
    frame = requestAnimationFrame(paint);
    if (time-last<32) return;
    const elapsed=Math.min(.06,(time-last)/1000);
    last=time;
    ctx.clearRect(0,0,width,height);
    const home=stage.dataset.screen === 'home';
    const horizon=height*(home ? .73 : .56);
    for(const flake of flakes) {
      flake.y += elapsed*flake.velocity*(22 + flake.radius*15);
      flake.x += elapsed*(Math.sin(flake.phase+time*.001)*9 + 4);
      if(flake.y>horizon) { flake.y=-3; flake.x=Math.random()*width; }
      if(flake.x>width+2) flake.x=-2;
      if(flake.x<-3) flake.x=width;
      const alpha=Math.min(.82,flake.radius*.35)*Math.min(1,Math.max(0,(horizon-flake.y)/(.23*height)));
      ctx.fillStyle='rgba(247,252,255,'+alpha+')';
      ctx.beginPath();ctx.arc(flake.x,flake.y,flake.radius,0,TAU);ctx.fill();
    }
    steam(time,home);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (preference.matches) { ctx.clearRect(0,0,width,height); return; }
    if (onScreen && !document.hidden && !document.querySelector('dialog[open]')) frame=requestAnimationFrame(paint);
  }
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;sync();}).observe(stage);
  new MutationObserver(sync).observe(document.getElementById('modal'),{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',sync);
  preference.addEventListener('change',sync);
})();
