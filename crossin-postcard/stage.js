(() => {
  const $ = id => document.getElementById(id);
  const phone=$('device'), viewport=$('viewport'), field=$('message');
  const {flows,formats,scenes}=window.postcardMotion;
  function applyFormat(key){
    const scene=scenes[key],format=formats[scene.format];
    const {photo,letter,excerpt,open,close,postalY}=format;
    phone.dataset.format=scene.format;
    const pos=(el,x,y)=>Object.assign(el.style,{left:x+'px',top:y+'px'});
    const box=(el,w,h)=>Object.assign(el.style,{width:w+'px',height:h+'px'});
    $('photo').hidden=!photo;
    if(photo){pos($('photo'),photo.x,photo.y);box($('photo'),photo.w,photo.h);}
    pos($('postal'),316,postalY);
    const excerptScale=excerpt.size/20;
    box($('quote'),letter.w,letter.h);
    box($('excerpt'),excerpt.w,excerpt.h);
    const prefixHeight=21;
    for(const [id,k] of [['quote',1],['excerpt',excerptScale]]){
      $(id).style.setProperty('--prefix-w',format.prefixWidth*k+'px');
      $(id).style.setProperty('--prefix-h',prefixHeight*k+'px');
    }
    pos($('quote-open'),...open);
    pos($('quote-close'),...close);
    phone.style.setProperty('--excerpt-image','url("assets/quote-'+scene.format+'.webp")');
    $('excerpt').style.transform='scale('+(1/excerptScale)+')';
  }
  applyFormat('magic');
  let replyVariant='magic';
  let selectedScene='magic',stampTime=0;
  const stampFlow=flows.stamp;
  let replyFlow=flows.magic;
  let {editAt,endAt}=replyFlow;
  phone.dataset.replyVariant=replyVariant;
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let view='letter', frame=0, replyTime=0;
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
  const buttonTimeline=createTimeline(stampFlow.tracks);
  let replyTimeline=createTimeline(replyFlow.tracks);
  function setReplyVariant(key){
    // The postmark example in Figma always uses the landscape postcard.
    if(key==='stamp')key='magic';
    if(!flows[key] || flows[key]===replyFlow)return;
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
    stampTime=time;
    $('stamp').hidden=time>=stampFlow.timings.press+stampFlow.timings.hide;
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
    phone.classList.toggle('postmark-demo',selectedScene==='stamp');
    const editing=view==='editing';
    phone.classList.toggle('editing',editing);
    $('veil').hidden=view!=='discard';
    setActive('stamp',view==='letter' && selectedScene==='stamp' && stampTime===0);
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
  function returnToLetter(){
    cancelAnimationFrame(frame);field.blur();field.value='';
    setReplyVariant(replyVariant);
    layout='letters';uppercase=false;setFont(0);keys();
    renderStamp(selectedScene==='stamp'?0:stampFlow.endAt);
    seekReply(0);setView('letter');
  }
  function openEditor(){
    selectedScene=replyVariant;
    setReplyVariant(replyVariant);
    setView('opening');
    animate(seekReply,replyTime,editAt,()=>{
      setView('editing');
      if(matchMedia('(pointer:fine)').matches)field.focus({preventScroll:true});
    });
  }
  $('reply').onclick=openEditor;
  $('stamp').onclick=()=>{
    if(view!=='letter' || selectedScene!=='stamp' || stampTime!==0)return;
    setView('stamping');
    animate(renderStamp,0,stampFlow.endAt,()=>setView('letter'));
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
  $('send').onclick=()=>returnToLetter();
  $('reset').onclick=()=>returnToLetter();

  function back(){
    if(view==='discard'){cancelDiscard();return;}
    if(view==='preview'){openEditor();return;}
    if(view!=='editing')return;
    if(!field.value.trim()){returnToLetter();return;}
    setReplyVariant(replyVariant);field.blur();seekReply(editAt+replyFlow.centerEnd);setView('discard');$('cancel').focus();
  }
  function cancelDiscard(){
    seekReply(editAt);setView('editing');field.focus({preventScroll:true});
  }
  $('close').onclick=back;
  $('confirm').onclick=()=>returnToLetter();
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
    selectedScene=scene;
    if(scene==='stamp'){
      seekReply(0);renderStamp(time);
      setView(time===0 || time===stampFlow.endAt?'letter':'inspection');
      return;
    }
    renderStamp(stampFlow.endAt);
    setReplyVariant(scene);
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
      selectedScene=scene;
      if(scene==='stamp'){returnToLetter();$('stamp').click();return;}
      renderStamp(stampFlow.endAt);
      setReplyVariant(scene);
      if(trigger==='done'){
        seekReply(editAt);finishReply();return;
      }
      seekReply(0);
      setView('letter');
      openEditor();
    },
    get replyVariant(){return replyVariant;},
    reset(key){selectedScene=key;setReplyVariant(key);returnToLetter();}
  };
  returnToLetter();
})();
