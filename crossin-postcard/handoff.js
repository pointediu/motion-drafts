(() => {
  const byId = id => document.getElementById(id);
  const specs = window.postcardMotion;
  const stage = byId('stage');
  const play = byId('play');
  const replay = byId('replay');
  const rate = byId('rate');
  const copy = byId('copy');
  const compactTime = ms => (ms / 1000).toFixed(2) + ' s';
  let sceneKey = '';
  let cursor = 0;
  let speed = 1;
  let active = false;
  let last = 0;
  let animationFrame = 0;
  let stageAPI = null;
  let copyStatus;
  function sceneFromURL() {
    return new URL(location.href).searchParams.get('flow') === 'stamp' ? 'stamp' : 'reply';
  }
  function draw() {
    const scene = specs[sceneKey];
    stageAPI?.seek(cursor);
    for (const [i, cue] of Array.from(byId('timeline').children).entries()) {
      const phase = scene.phases[i];
      cue.classList.toggle('active', cursor >= phase.start && cursor <= phase.start + phase.duration);
    }
  }
  function transport(playing) {
    active = playing;
    play.textContent = playing ? 'Ⅱ 暂停' : '▶ 播放';
    cancelAnimationFrame(animationFrame);
  }
  function advance(now) {
    if (!active) return;
    cursor = Math.min(specs[sceneKey].duration, cursor + (now - last) * speed);
    last = now;
    draw();
    if (cursor >= specs[sceneKey].duration) transport(false);
    else animationFrame = requestAnimationFrame(advance);
  }
  function start(fromBeginning = false) {
    if (!stageAPI) return;
    if (fromBeginning || cursor >= specs[sceneKey].duration) cursor = 0;
    last = performance.now();
    transport(true);
    draw();
    animationFrame = requestAnimationFrame(advance);
  }
  function toggle() { if (active) transport(false); else start(); }
  function seek(ms) { transport(false); cursor = ms; draw(); }
  function addSceneButton(key, scene) {
    const button = document.createElement('button');
    button.className = 'scene';
    button.dataset.key = key;
    const mini = document.createElement('span'); mini.className = 'mini';
    const image = new Image(); image.src = 'assets/' + scene.image; image.alt = ''; mini.append(image);
    const label = document.createElement('span');
    const name = document.createElement('strong'); name.textContent = scene.short;
    const duration = document.createElement('small'); duration.textContent = compactTime(scene.duration);
    label.append(name, duration); button.append(mini, label);
    button.onclick = () => {
      if (key === sceneKey) return;
      const url = new URL(location.href); url.searchParams.set('flow',key); history.pushState(null,'',url);
      select(key);
    };
    byId('scenes').append(button);
  }
  function cueButton(phase) {
    const button = document.createElement('button'); button.className = 'cue';
    const header = document.createElement('header');
    const name = document.createElement('strong'); name.textContent = phase.title;
    const times = document.createElement('time');
    times.textContent = phase.start + '–' + (phase.start + phase.duration) + ' ms';
    const detail = document.createElement('p'); detail.textContent = phase.detail;
    header.append(name,times); button.append(header,detail);
    button.onclick = () => seek(phase.start + phase.duration);
    return button;
  }
  function select(key) {
    transport(false);
    sceneKey = key; stageAPI = null; cursor = 0;
    const scene = specs[key];
    byId('sceneTitle').textContent = scene.title;
    byId('trigger').textContent = scene.trigger;
    byId('summary').textContent = scene.summary;
    byId('duration').textContent = scene.duration.toLocaleString('en-US') + ' ms';
    byId('prototype').href = 'prototype.html?flow=' + key;
    byId('timeline').replaceChildren(...scene.phases.map(cueButton));
    for (const button of byId('scenes').children) button.setAttribute('aria-pressed', button.dataset.key === key);
    clearTimeout(copyStatus); copy.textContent = '复制 JSON';
    play.disabled = replay.disabled = true;
    stage.title = scene.title + '预览';
    stage.src = 'prototype.html?stage=1&flow=' + key;
    draw();
  }
  stage.addEventListener('load', () => {
    const frame = stage.contentWindow;
    if (new URL(frame.location.href).searchParams.get('flow') !== sceneKey || !frame.postcardStage) return;
    stageAPI = frame.postcardStage;
    play.disabled = replay.disabled = false;
    draw();
  });
  function parameterJSON() {
    const scene = specs[sceneKey];
    return JSON.stringify({
      name:scene.title, trigger:scene.trigger, canvas:{width:430,height:932,unit:'pt'},
      coordinates:'以父层左上角为原点；卡片缩放、旋转锚点为左上角，圆戳旋转锚点为左上角。',
      durationSeconds:scene.duration / 1000, playbackRate:1,
      valueUnits:'预览中 1 CSS px 对应画板 1 pt，角度使用 deg。',
      phases:scene.phases.map(p => ({
        name:p.title, delaySeconds:p.start/1000, detail:p.detail,
        tracks:p.tracks.map(t => ({
          layer:t.selector, from:t.from, to:t.to, durationSeconds:t.duration/1000,
          swiftUI:'Animation.timingCurve(' + t.curve.join(', ') + ', duration: ' + (t.duration/1000) + ').delay(' + p.start/1000 + ')'
        }))
      }))
    },null,2);
  }
  copy.onclick = async () => {
    const json = parameterJSON();
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(json);
      else {
        const field = document.createElement('textarea'); field.value = json; document.body.append(field); field.select();
        const ok = document.execCommand('copy'); field.remove(); if (!ok) throw new Error('clipboard');
      }
      copy.textContent = '已复制';
    } catch {
      const url = URL.createObjectURL(new Blob([json], {type:'application/json'}));
      const link = document.createElement('a'); link.href = url; link.download = 'crossin-' + sceneKey + '-motion.json';
      link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); copy.textContent = '已下载 JSON';
    }
    clearTimeout(copyStatus); copyStatus = setTimeout(()=>copy.textContent='复制 JSON',1800);
  };
  play.onclick = toggle;
  window.addEventListener('message', event => {
    if(event.source !== stage.contentWindow || event.origin !== location.origin) return;
    if(event.data === 'play-scene') start(true);
    if(event.data === 'play-stamp' || event.data === 'play-reply'){
      const key=event.data.slice(5);
      if(sceneKey === key){start(true);return;}
      const url=new URL(location.href);url.searchParams.set('flow',key);history.pushState(null,'',url);
      select(key);stage.addEventListener('load',()=>start(true),{once:true});
    }
  });
  replay.onclick = () => start(true);
  rate.onchange = () => { speed = Number(rate.value); last = performance.now(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) transport(false); });
  window.addEventListener('popstate', () => select(sceneFromURL()));
  for (const [key,scene] of Object.entries(specs)) addSceneButton(key,scene);
  select(sceneFromURL());
})();
