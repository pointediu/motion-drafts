(() => {
  const $ = id => document.getElementById(id);
  const phone=$('device'), viewport=$('viewport'), field=$('message');
  const {flows,formats,scenes}=window.postcardMotion;
  function applyFormat(key){
    const scene=scenes[key],format=formats[scene.format];
    const {photo,letter,excerpt,open,close,postalY}=format;
    phone.dataset.format=scene.format;
    phone.dataset.effect=scene.effect;
    const pos=(el,x,y)=>Object.assign(el.style,{left:x+'px',top:y+'px'});
    const box=(el,w,h)=>Object.assign(el.style,{width:w+'px',height:h+'px'});
    $('photo').hidden=!photo;
    if(photo){pos($('photo'),photo.x,photo.y);box($('photo'),photo.w,photo.h);}
    const textOnly=scene.format==='text';
    $('postal').src=textOnly?'assets/incoming-stamp.webp':'assets/postal.png';
    pos($('postal'),textOnly?316:278,postalY);
    $('circle').hidden=textOnly;
    pos($('circle'),299.611,postalY+21);
    $('moving-copy').style.transform='translate('+letter.x+'px,'+letter.y+'px)';
    box($('quote'),letter.w,letter.h);
    pos($('excerpt'),excerpt.x,excerpt.y);box($('excerpt'),excerpt.w,excerpt.h);
    pos($('quote-open'),open[0]-excerpt.x,open[1]-excerpt.y);
    pos($('quote-close'),close[0]-excerpt.x,close[1]-excerpt.y);
    phone.style.setProperty('--excerpt-image','url("assets/quote-'+scene.format+'.webp")');
    phone.style.setProperty('--excerpt-w',excerpt.w+'px');
    phone.style.setProperty('--excerpt-h',excerpt.h+'px');
    phone.style.setProperty('--line-height',excerpt.size+'px');
    $('morph-excerpt').style.transform='scale('+(20/excerpt.size)+')';
  }
  applyFormat('magic');
  let replyVariant='magic';
  let replyFlow=flows.magic, stampFlow=flows.stamp;
  let {editAt,endAt}=replyFlow;
  phone.dataset.replyVariant=replyVariant;
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let view='letter', stamped=false, frame=0, replyTime=0;
  let layout='letters', uppercase=false;

  function size(){
    const scale=Math.min(viewport.clientWidth/430,viewport.clientHeight/932);
    phone.style.transform='translateX(-50%) scale('+scale+')';
    phone.style.top=(viewport.clientHeight-932*scale)/2+'px';
  }
  new ResizeObserver(size).observe(viewport);
  size();

  function nativeInput(){
    const vv=window.visualViewport;
    const showing=view==='editing' && document.activeElement===field && vv && innerHeight-vv.height>110;
    phone.classList.toggle('native-keyboard',Boolean(showing));
  }
  window.visualViewport?.addEventListener('resize',nativeInput);
  field.addEventListener('focus',nativeInput);
  field.addEventListener('blur',()=>phone.classList.remove('native-keyboard'));

  function createTimeline(tracks){
    const initialValues=new Map();
    const animations=tracks.map(track=>{
      const el=document.querySelector(track.selector);
      for(const [prop,value] of Object.entries(track.from)){
        const key=track.selector+'/'+prop;
        if(!initialValues.has(key)){
          const cssName=prop.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
          const original=el.style.getPropertyValue(cssName);
          initialValues.set(key,()=>el.style.setProperty(cssName,original));
          el.style.setProperty(cssName,String(value));
        }
      }
      const a=el.animate([track.from,track.to],{duration:track.duration,delay:track.start,fill:'forwards',easing:track.easing});
      a.pause();a.currentTime=0;
      return a;
    });
    return {
      seek(time){for(const a of animations)a.currentTime=time;},
      dispose(){
        for(const a of animations)a.cancel();
        for(const restore of initialValues.values())restore();
      }
    };
  }
  let buttonTimeline=createTimeline(stampFlow.tracks);
  let replyTimeline=createTimeline(replyFlow.tracks);
  function setReplyVariant(key){
    if(key==='stamp' || !flows[key] || flows[key]===replyFlow)return;
    replyTimeline.dispose();
    replyVariant=key;
    phone.dataset.replyVariant=key;
    applyFormat(key);
    replyFlow=flows[key];
    ({editAt,endAt}=replyFlow);
    replyTime=view==='preview'?endAt:view==='editing'?editAt:0;
    replyTimeline=createTimeline(replyFlow.tracks);
  }
  const outlines=[...$('actions').querySelectorAll('.button-outline')];
  for(const svg of outlines){
    svg.pauseAnimations();
    svg.setCurrentTime(0);
    const path=svg.querySelector('path');
    const timing=stampFlow.tracks.find(t=>t.selector==='#'+svg.parentElement.id && 'width' in t.to);
    const morph=document.createElementNS(svg.namespaceURI,'animate');
    morph.setAttribute('attributeName','d');
    morph.setAttribute('values',path.getAttribute('d')+';'+path.dataset.expanded);
    morph.setAttribute('begin',timing.start+'ms');
    morph.setAttribute('dur',timing.duration+'ms');
    morph.setAttribute('calcMode','spline');
    morph.setAttribute('keyTimes','0;1');
    morph.setAttribute('keySplines',timing.easing.slice('cubic-bezier('.length,-1).replaceAll(',',' '));
    morph.setAttribute('fill','freeze');
    path.append(morph);
  }
  function renderStamp(time){
    buttonTimeline.seek(time);
    for(const svg of outlines)svg.setCurrentTime(time/1000);
  }
  function seekReply(time){
    replyTime=time;
    replyTimeline.seek(time);
    phone.toggleAttribute('data-raised',time>150);
    phone.toggleAttribute('data-composed',time>editAt);
  }
  function setActive(id,active){
    const el=$(id);
    el.inert=!active;
    if(el.tagName==='BUTTON')el.disabled=!active;
    el.style.pointerEvents=active?'auto':'none';
  }
  function updateText(){
    const hasText=Boolean(field.value.trim());
    phone.classList.toggle('custom',Boolean(field.value));
    phone.classList.toggle('has-text',hasText);
    setActive('done',view==='editing' && hasText);
  }
  function setView(next){
    view=next;
    const editing=view==='editing';
    phone.classList.toggle('editing',editing);
    $('veil').hidden=view!=='discard';
    setActive('stamp',view==='letter' && !stamped);
    setActive('reply',view==='letter');
    setActive('close',editing || view==='preview');
    setActive('send',view==='preview');
    setActive('keyboard',editing);setActive('fonts',editing);
    field.readOnly=!editing;field.tabIndex=editing?0:-1;
    field.style.pointerEvents=editing?'auto':'none';
    updateText();
  }
  function animate(render,from,to,finish){
    cancelAnimationFrame(frame);
    const start=performance.now(),duration=Math.abs(to-from);
    if(reduceMotion.matches || duration===0){render(to);finish();return;}
    function tick(now){
      const t=Math.min(1,(now-start)/duration);
      render(t===1?to:from+(to-from)*t);
      if(t<1)frame=requestAnimationFrame(tick);
      else finish();
    }
    render(from);
    frame=requestAnimationFrame(tick);
  }
  function setFont(index){
    phone.dataset.font=String(index);
    [...$('fonts').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function returnToLetter(clearStamp){
    cancelAnimationFrame(frame);field.blur();field.value='';
    if(clearStamp)stamped=false;
    setReplyVariant(replyVariant);
    layout='letters';uppercase=false;setFont(0);keys();
    renderStamp(stamped?stampFlow.endAt:0);seekReply(0);setView('letter');
  }
  function openEditor(){
    setReplyVariant(replyVariant);
    setView('opening');
    animate(seekReply,replyTime,editAt,()=>{
      setView('editing');
      if(matchMedia('(pointer:fine)').matches)field.focus({preventScroll:true});
    });
  }
  $('reply').onclick=openEditor;
  $('stamp').onclick=()=>{
    setView('stamping');
    animate(renderStamp,0,stampFlow.endAt,()=>{stamped=true;setView('letter');});
  };
  $('done').onclick=()=>{
    if(view!=='editing' || !field.value.trim())return;
    finishReply();
  };
  function finishReply(){
    setReplyVariant(replyVariant);
    field.blur();setView('finishing');
    animate(seekReply,editAt,endAt,()=>setView('preview'));
  }
  $('send').onclick=()=>returnToLetter(false);
  $('reset').onclick=()=>returnToLetter(true);

  function back(){
    if(view==='discard'){cancelDiscard();return;}
    if(view==='preview'){openEditor();return;}
    if(view!=='editing')return;
    if(!field.value.trim()){returnToLetter(false);return;}
    setReplyVariant(replyVariant);field.blur();seekReply(editAt+replyFlow.centerEnd);setView('discard');$('cancel').focus();
  }
  function cancelDiscard(){
    seekReply(editAt);setView('editing');field.focus({preventScroll:true});
  }
  $('close').onclick=back;
  $('confirm').onclick=()=>returnToLetter(false);
  $('cancel').onclick=cancelDiscard;
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();back();}
    if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&view==='editing'){e.preventDefault();$('done').click();}
  });
  field.addEventListener('input',updateText);
  [...$('fonts').children].forEach((b,i)=>{
    b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>setFont(i);
  });

  function enter(value){
    if(view!=='editing')return;
    if(value==='shift'){uppercase=!uppercase;keys();return;}
    if(value==='switch'){layout=layout==='letters'?'numbers':'letters';keys();return;}
    if(value==='emoji'){layout=layout==='emoji'?'letters':'emoji';keys();return;}
    let start=field.selectionStart,end=field.selectionEnd;
    if(value==='delete'){
      if(start===end)start-=Array.from(field.value.slice(0,start)).at(-1)?.length||0;
      value='';
    }
    field.setRangeText(value,start,end,'end');
    if(matchMedia('(pointer:fine)').matches)field.focus({preventScroll:true});
    updateText();
  }
  const keybox=$('keyboard');
  function key(x,y,w,h,label,value,draw=false){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
    Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    if(draw){b.textContent=label;b.className='alternate';}
    b.onpointerdown=e=>e.preventDefault();b.onclick=()=>enter(value);keybox.append(b);
  }
  function keys(){
    keybox.replaceChildren();
    const letters=['qwertyuiop','asdfghjkl','zxcvbnm'];
    const numbers=['1234567890','@#$%&*-+/','!?.,:()'];
    const emoji=[['🙂','😊','💌','🌷','☀️','✨','🖤','🐈','🌿','💙'],['🎉','👍','👋','💫','🏞','🌼','🎈','☕','🌍'],['💛','🗽','📮','📷','💐','🌙','✉']];
    const rows=layout==='emoji'?emoji:layout==='numbers'?numbers:letters;
    rows.forEach((row,i)=>Array.from(row).forEach((char,j)=>{
      const c=uppercase?char.toUpperCase():char;
      key([6,27,65][i]+43*j,27+i*55,37,44,c,c,layout!=='letters'||uppercase);
    }));
    key(6,138,47,44,'Shift','shift');key(378,138,47,44,'删除','delete');
    key(6,193,92,43,layout==='letters'?'ABC':'abc','switch',layout!=='letters');
    key(104,193,222,43,'空格',' ');key(330,193,94,43,'换行','\n');
    key(24,245,52,56,'表情','emoji');
  }
  function inspect(scene,time){
    cancelAnimationFrame(frame);
    field.blur();
    if(scene==='stamp'){
      seekReply(0);
      stamped=time===stampFlow.endAt;
      renderStamp(time);
      setView(stamped || time===0?'letter':'inspection');
      return;
    }
    setReplyVariant(scene);
    renderStamp(stamped?stampFlow.endAt:0);
    seekReply(time);
    if(time===editAt)setView('editing');
    else if(time===endAt)setView('preview');
    else if(time===0)setView('letter');
    else setView('inspection');
  }
  window.postcardStage={
    inspect,
    preview(scene,trigger){
      cancelAnimationFrame(frame);
      field.blur();
      setReplyVariant(scene);
      if(trigger==='done'){
        seekReply(editAt);finishReply();return;
      }
      seekReply(0);
      setView('letter');
      if(scene==='stamp'){
        stamped=false;renderStamp(0);$('stamp').click();
      }else{
        renderStamp(stamped?stampFlow.endAt:0);openEditor();
      }
    },
    get replyVariant(){return replyVariant;},
    reset(key){setReplyVariant(key);returnToLetter(true);}
  };
  returnToLetter(true);
})();
