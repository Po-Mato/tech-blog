(() => {
  'use strict';
  const { Round, types, guests, LIMIT, PER_GIFT, PRACTICE_GOAL } = window.MoonKitchen;
  const audio = window.ShopSound;
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = Array.from($('controls').querySelectorAll('button'));
  const lamps = Array.from($('stars').children);
  const homeUrl = document.querySelector('link[rel="canonical"]').href;
  const read = key => { try { return localStorage.getItem('dalbit.' + key); } catch { return null; } };
  const write = (key,val) => { try { localStorage.setItem('dalbit.' + key, String(val)); return true; } catch { return false; } };
  const validCount = n => Number.isInteger(n) && n > 0 && n <= 117 ? n : 0;
  const search = new URL(location.href).searchParams;
  const challenge = validCount(Number(search.get('bowls')));
  const challengeTray = /^\d{6}$/.test(search.get('tray')) ? Number(search.get('tray')) : 0;
  let tray;
  let best = validCount(Number(read('best')));
  let sound = read('sound') !== 'off';
  let round = null, panel = '', shownOrder, shownTime, frame = 0, tipUntil = 0;
  let loading = false, artReady;
  const message = text => { $('spoken').textContent = text; };
  const animate = (el, frames, duration, easing='ease-out') =>
    !reduced.matches && el.animate ? el.animate(frames,{duration,easing}) : null;

  function refreshSound() {
    $('sound').setAttribute('aria-pressed',String(sound));
    $('sound').title = sound ? '소리 끄기' : '소리 켜기';
    $('sound').querySelector('use').setAttribute('href',sound ? '#sound-on' : '#sound-off');
  }

  function onSound() {
    sound = !sound;
    write('sound',sound ? 'on':'off');
    audio.unlock(sound);
    audio.music(!!round && round.phase !== 'over' && !round.paused);
    if (sound) audio.effect('start');
    refreshSound();
  }

  function loadArt() {
    if (!artReady) artReady = Promise.all(['counter','sheet','food'].map(name => {
      const img = new Image();
      img.src = 'art/' + name + '.webp';
      return img.decode().catch(() => {
        if (!img.naturalWidth) throw new Error('Unable to load ' + name);
      });
    }));
    return artReady;
  }

  function showHome() {
    closePanel();
    cancelAnimationFrame(frame);
    round = null;
    audio.music(false);
    document.documentElement.classList.remove('playing');
    $('play').hidden = $('pause').hidden = $('counter').hidden = true;
    $('cover').hidden = $('home').hidden = $('help').hidden = false;
    $('stage').dataset.screen = 'home';
    $('tagline').textContent = challenge ? '친구의 기록 ' + challenge + '그릇에 도전!' : '동짓밤 45초 요리 게임';
    $('best').hidden = !best;
    $('best').querySelector('b').textContent = best;
    $('particles').replaceChildren();
    $('bonus').textContent = '';
    clearTimeout(feedbackTimer);
    $('request').getAnimations().forEach(a => a.cancel());
  }

  async function start(practice) {
    if (loading) return;
    loading = true;
    audio.unlock(sound);
    $('start').disabled = true;
    $('start').querySelector('span').textContent = '준비 중';
    try {
      await loadArt();
    } catch {
      artReady = undefined;
      closePanel();
      showHome();
      $('tagline').textContent = '그림을 불러오지 못했어요. 다시 시작해 주세요.';
      return;
    } finally {
      loading = false;
      $('start').disabled = false;
      $('start').querySelector('span').textContent = '게임 시작';
    }
    closePanel();
    cancelAnimationFrame(frame);
    document.documentElement.classList.add('playing');
    window.scrollTo({top:0,behavior:'instant'});
    tray = (!practice && challengeTray) || Math.floor(100000+Math.random()*900000);
    round = new Round(practice, window.MoonKitchen.recipeSequence(tray));
    $('stage').dataset.screen = practice ? 'practice':'game';
    $('home').hidden = $('cover').hidden = $('help').hidden = true;
    $('play').hidden = $('pause').hidden = $('counter').hidden = false;
    $('particles').replaceChildren();
    $('bonus').textContent = '';
    $('timer').classList.toggle('practice',practice);
    $('timer').classList.remove('urgent');
    $('unit').textContent = practice ? '명' : '초';
    $('bowls').textContent = '0';
    shownTime = shownOrder = null;
    tipUntil = 0;
    showOrder();
    updateClock();
    audio.effect('start');
    audio.music(true);
    runFrame();
  }

  function showOrder() {
    shownOrder = round.order;
    const guest = $('guest');
    guest.classList.toggle('lower',round.guest > 2);
    guest.style.setProperty('--who-x', (round.guest % 3) * 50 + '%');
    guest.style.setProperty('--who-y', (round.guest > 2 ? '100%' : '0%'));
    animate(guest,[{opacity:.3,transform:'translate(-1.8vh,2vh)'},{opacity:1,transform:'none'}],245);
    $('rice').replaceChildren();
    const order = $('order');
    order.replaceChildren();
    for (const type of shownOrder) {
      const item = document.createElement('div');
      item.className = 'piece';
      item.dataset.ingredient = String(type);
      item.innerHTML = '<i class="ball b'+type+'" aria-hidden="true"></i>' +
        '<svg class="ic" aria-hidden="true"><use href="#tick"/></svg><span class="flavor">'+types[type]+'</span>';
      order.append(item);
    }
    $('order-title').textContent = '이 순서로 주세요!';
    $('request').classList.remove('served');
    $('bowl').getAnimations().forEach(a => a.cancel());
    animate($('bowl'),[{opacity:.55,transform:'translateY(1.1vh)'},{opacity:1,transform:'none'}],140);
    updateOrder();
    updateTip();
    message(guests[round.guest] + ' 주문. ' + round.order.map(t => types[t]).join(', '));
  }

  function updateOrder() {
    Array.from($('order').children).forEach((el,i) => {
      el.classList.toggle('done',i < round.index);
      el.classList.toggle('next',i === round.index);
    });
    const completed = round.streak > 0 && round.streak % PER_GIFT === 0 && round.phase === 'serve';
    const lit = completed ? PER_GIFT : round.streak % PER_GIFT;
    lamps.forEach((lamp,i) => lamp.classList.toggle('lit',i < lit));
    $('combo').textContent = completed ? '이웃 선물!' : round.streak ? round.streak+'연속 성공' : '연속 성공';
    buttons.forEach((b,t) => b.classList.toggle('suggest',t === round.next && (round.phase === 'ready' || round.practice)));
  }

  function updateTip() {
    const tip = $('tip');
    if (round.phase === 'ready') tip.textContent = '왼쪽부터 순서대로 담아요';
    else if (round.practice) tip.textContent = '연습 중 · 시간 제한이 없어요';
    else if (challenge) tip.textContent = round.bowls > challenge ? '친구의 기록을 넘었어요!' : '친구의 기록 ' + challenge + '그릇';
    else tip.textContent = round.served < 2 ? '주문 순서대로 톡톡!' : '5연속 성공하면 한 그릇 더!';
    tipUntil = 0;
  }

  function updateClock() {
    const sec = Math.ceil(round.ms / 1000);
    const label = round.practice ? Math.min(round.served + 1,PRACTICE_GOAL)+' / '+PRACTICE_GOAL : String(sec);
    if (label !== shownTime) {
      $('seconds').textContent = label;
      shownTime = label;
      if (!round.practice && sec <= 5 && sec > 0) audio.effect('tick');
      $('timer').classList.toggle('urgent', !round.practice && sec <= 10);
    }
    const fraction = round.practice ? round.served / PRACTICE_GOAL : round.ms / LIMIT;
    $('remaining').style.transform = 'scaleX(' + fraction.toFixed(4) + ')';
  }

  function step(time) {
    if (!round || round.paused || round.phase === 'over') return false;
    round.tick(time);
    if (shownOrder !== round.order) showOrder();
    if (tipUntil && time >= tipUntil) updateTip();
    updateClock();
    if (round.phase === 'over') { endRound(); return false; }
    return true;
  }
  function runFrame() {
    if (step(performance.now())) frame = requestAnimationFrame(runFrame);
  }

  // Target points measured on the visible soup ellipse in the bowl artwork.
  const slots = {
    2: [[40,32],[60,32]],
    3: [[35,29],[50,38],[65,29]],
    4: [[38,24],[61,24],[34,39],[65,39]],
    5: [[34,24],[65,24],[50,31],[33,40],[66,40]]
  };
  function plop(type,slot) {
    const ball = document.createElement('i');
    ball.className = 'ball b'+type;
    const [x,y] = slots[round.order.length][slot];
    ball.style.left = x+'%';
    ball.style.top = y+'%';
    $('rice').append(ball);
    if (reduced.matches) return;
    const from = buttons[type].querySelector('.ball').getBoundingClientRect();
    const to = ball.getBoundingClientRect();
    const dx = from.left + from.width/2 - to.left - to.width/2;
    const dy = from.top + from.height/2 - to.top - to.height/2;
    const arc = Math.max(dy*.48,to.height*1.7);
    const keys = [];
    for (let i=0;i<=12;i++) {
      const p=i/12, height=dy*(1-p) - 4*arc*p*(1-p);
      keys.push({transform:'translate(-50%,-50%) translate('+(dx*(1-p))+'px,'+height+'px) rotate('+(1-p)*90+'deg)'});
    }
    const motion = animate(ball,keys,195,'linear');
    if (motion) motion.onfinish = () => {
      if (ball.isConnected) {
        const stage = $('stage').getBoundingClientRect();
        burst(to.left + to.width/2 - stage.left,to.top + to.height/2 - stage.top,to.width*.55,5,false);
      }
    };
  }
  function burst(x,y,size,count,stars) {
    if (reduced.matches || !Element.prototype.animate) return;
    for (let i=0;i<count;i++) {
      const part = document.createElement('i');
      const angle = (i+.35)/count * Math.PI * (stars ? 2 : 1);
      const dx = Math.cos(angle) * size * (.85 + Math.random());
      const dy = -Math.sin(angle) * size * (.86 + Math.random());
      const width = (stars ? .23 : .17) * size;
      part.style.cssText='left:'+x+'px;top:'+y+'px;font-size:'+width+'px;';
      if (stars) part.innerHTML='<svg class="ic"><use href="#spark"/></svg>';
      else part.style.cssText += 'border-radius:50%;background:#ffd077;width:1em;height:1.2em;';
      $('particles').append(part);
      const motion=animate(part,[{opacity:1,transform:'scale(.7)'},{opacity:1,offset:.46,transform:'translate('+dx*.65+'px,'+dy*.75+'px)'},{opacity:0,transform:'translate('+dx+'px,'+(dy+size*.33)+'px) scale(.2)'}],stars ? 540 : 260);
      motion.onfinish=()=>part.remove();
    }
  }

  let feedbackTimer;
  function cheer(text, isGift) {
    const bonus=$('bonus');
    clearTimeout(feedbackTimer);
    bonus.getAnimations().forEach(a => a.cancel());
    bonus.textContent = text;
    const anim=animate(bonus,[
      {opacity:0,transform:'translate(-50%,10%) scale(.72)'},
      {opacity:1,offset:.2,transform:'translate(-50%,-14%) scale(1.1)'},
      {opacity:1,offset:.74,transform:'translate(-50%,-42%)'},
      {opacity:0,transform:'translate(-50%,-68%)'}
    ],isGift ? 790 : 520);
    if(anim) anim.onfinish=()=>{bonus.textContent='';};
    else feedbackTimer=setTimeout(()=>{bonus.textContent='';},560);
  }

  function choose(type) {
    const now=performance.now();
    if (panel || !step(now)) return;
    const event = round.add(type,now);
    if (!event) return;
    const control = buttons[type];
    animate(control,[{transform:'translateY(4px)'},{transform:'translateY(0)'}],115);
    updateOrder();
    updateClock();
    if (event.kind === 'miss') {
      audio.effect('oops');
      $('tip').textContent = (round.practice ? '' : '−1초 · ') + '다음은 ' + types[round.next] + '이에요!';
      tipUntil=now+1050;
      message($('tip').textContent);
      animate($('request'),[0,1,-1,.6,-.6,0].map(x=>({transform:'translateX('+x*7+'px)'})),240);
      if (!round.practice) animate($('seconds'),[{color:'#ff8262',transform:'scale(1.35)'},{transform:'none'}],350);
      if (round.phase === 'over') endRound();
      return;
    }
    updateTip();
    plop(type,event.slot);
    audio.effect('pop',type);
    if (event.kind === 'serve') {
      $('bowls').textContent = round.bowls;
      $('order-title').textContent = event.gift ? '한 그릇 더 나눠요!' : '잘 먹을게요!';
      $('request').classList.add('served');
      audio.effect(event.gift ? 'gift' : 'serve');
      cheer(event.gift ? '이웃에게도 한 그릇! +2' : '+1 그릇',event.gift);
      const guest=$('guest').getBoundingClientRect();
      const area=$('stage').getBoundingClientRect();
      burst(guest.left + guest.width/2 - area.left, guest.top + guest.height*.4 - area.top,guest.width*.43,event.gift ? 19 : 8,true);
      animate($('bowls'),[{transform:'translateY(-4px)',color:'#ffcd5a'},{transform:'none'}],300);
      animate($('bowl'),[{transform:'none'},{offset:.59,transform:'none'},{transform:'translate(0,-3.2vh)',opacity:.3}],460);
    } else {
      message('다음은 ' + types[round.next]);
    }
  }

  function openPanel(kind) {
    panel = kind;
    const help = kind === 'help', paused = kind === 'pause', result = kind === 'result';
    const practice = !!round?.practice;
    $('instructions').hidden = result;
    $('result').hidden = !result;
    $('dialog-title').textContent = help ? '게임 방법' : paused ? '잠시 쉬는 중' : practice ? '연습 완료!' : '오늘 영업 끝!';
    $('rules').innerHTML = practice && paused
      ? '연습할 때는 시간 제한이 없어요. 손님 다섯 명에게 팥죽을 나눠 주세요.'
      : '첫 입력부터 <b>45초</b>예요. 다 담으면 한 그릇 완성! 틀리면 1초가 줄고, 다섯 번 연속으로 성공하면 한 그릇을 더 나눠요.';
    $('main-action').textContent = paused ? '계속하기' : help || practice ? '게임 시작' : '한 판 더';
    $('alt-action').textContent = help ? '연습하기' : '처음으로';
    $('share').hidden = !result || practice;
    $('message').hidden = $('manual-copy').hidden = true;
    $('dismiss').setAttribute('aria-label',paused ? '계속하기' : result ? '처음으로':'닫기');
    if (!$('modal').open) $('modal').showModal();
    $('modal').scrollTop=0;
    $('main-action').focus({preventScroll:true});
  }
  function closePanel() {
    panel = '';
    if ($('modal').open) $('modal').close();
  }
  function pause() {
    if (!round || panel || round.phase === 'over') return;
    round.pause(performance.now());
    if (round.phase === 'over') { endRound(); return; }
    cancelAnimationFrame(frame);
    audio.music(false);
    openPanel('pause');
  }
  function resume() {
    closePanel();
    round.resume(performance.now());
    audio.unlock(sound);
    audio.music(true);
    runFrame();
  }
  function dismiss() {
    if (panel === 'pause') resume();
    else if (panel === 'result') showHome();
    else closePanel();
  }
  function endRound() {
    cancelAnimationFrame(frame);
    audio.music(false);
    audio.effect('end');
    const {bowls,served,longest,gifts,practice} = round;
    const fresh = !practice && bowls > best;
    let saved = true;
    if (fresh) {
      best = bowls;
      saved = write('best',best);
    }
    $('medal').textContent = practice ? '다섯 친구 모두 배불러요!' : bowls >= 25 ? '마을의 전설적인 팥죽 장인' : bowls >= 15 ? '줄 서서 먹는 동지 맛집' : bowls >= 7 ? '동네에서 소문난 요리사' : bowls ? '첫 영업을 마친 새내기' : '새알심 빚기부터 천천히';
    $('total').textContent=bowls;
    $('breakdown').textContent='손님 '+ served +'명 · 이웃 선물 '+gifts+'그릇';
    $('record').textContent=(practice ? '' : (fresh ? '새 기록! ' : '최고 ') + best + '그릇 · ')+'최장 '+longest+'연속 성공';
    $('challenge-result').hidden = !challenge || practice;
    $('challenge-result').textContent=bowls > challenge ? '친구의 기록을 넘었어요!' : '친구의 기록 '+challenge+'그릇';
    openPanel('result');
    if (!saved) notice('이 브라우저에서는 기록을 저장할 수 없어요.');
  }
  function notice(text) {
    $('message').textContent=text;
    $('message').hidden=false;
  }
  async function share() {
    if (panel !== 'result' || !round || round.practice) return;
    const url = homeUrl + '?bowls=' + round.bowls + '&tray=' + tray;
    const text = '달빛 팥죽집에서 45초 동안 팥죽 ' + round.bowls + '그릇을 나눴어요. 같은 주문으로 내 기록에 도전해 봐요!';
    const data = {title:'달빛 팥죽집',text,url};
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try { await navigator.share(data); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(text + '\n' + url);
      notice('기록과 주소를 복사했어요.');
    } catch {
      $('manual-copy').value = text + ' ' + url;
      $('manual-copy').hidden=false;
      $('manual-copy').select();
      notice('선택한 기록과 주소를 복사해 주세요.');
    }
  }
  $('start').onclick = () => start(false);
  $('practice').onclick = () => start(true);
  $('help').onclick = () => openPanel('help');
  $('dismiss').onclick = dismiss;
  $('modal').oncancel = e => { e.preventDefault(); dismiss(); };
  $('main-action').onclick = () => panel === 'pause' ? resume() : start(false);
  $('alt-action').onclick = () => panel === 'help' ? start(true) : showHome();
  $('sound').onclick = onSound;
  $('pause').onclick = pause;
  $('share').onclick = share;
  buttons.forEach((button,type) => {
    button.addEventListener('pointerdown',event => {
      if (event.button !== 0) return;
      event.preventDefault();
      choose(type);
    });
    button.addEventListener('click',event => {
      if (event.detail === 0 || !window.PointerEvent) choose(type);
    });
  });
  const keys = {KeyA:0,KeyS:1,KeyD:2,Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2};
  document.addEventListener('keydown',event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.repeat) return;
    if (panel) {
      if (event.code === 'KeyP' && panel === 'pause') resume();
      return;
    }
    if (!round) {
      if (event.code === 'Enter' && document.activeElement === document.body) start(false);
      return;
    }
    if (event.code === 'Escape' || event.code === 'KeyP') {
      event.preventDefault();
      pause();
    } else if (Object.hasOwn(keys,event.code)) {
      event.preventDefault();
      choose(keys[event.code]);
    }
  });
  document.addEventListener('visibilitychange',() => { if (document.hidden && round?.phase !== 'ready') pause(); });
  window.addEventListener('pagehide', pause);
  refreshSound();
  showHome();
  if ('requestIdleCallback' in window) requestIdleCallback(()=>loadArt().catch(()=>{}),{timeout:1500});
  else setTimeout(()=>loadArt().catch(()=>{}),650);
})();
