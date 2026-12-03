(() => {
  const $ = id => document.getElementById(id);
  const phone=$('device'), field=$('message');
  const params=new URLSearchParams(location.search);
  const sceneKey=params.get('flow')==='stamp'?'stamp':'reply';
  const embedded=params.has('stage') && parent!==window;
  const scene=window.postcardMotion[sceneKey];
  document.documentElement.className=embedded?'embedded':'standalone';
  document.querySelector('.switcher a[href="?flow='+sceneKey+'"]').setAttribute('aria-current','page');
  const animations=[], initialized=new Set();
  let time=0,frame=0,reverseTarget=0,editing=false,font=0,layout='letters',uppercase=false;
  function size(){
    const reserve=!embedded && innerWidth<=700 ? 49 : 0;
    const h=innerHeight-reserve,scale=Math.min(innerWidth/430,h/932);
    phone.style.transform='translateX(-50%) scale('+scale+')';
    phone.style.top=Math.max(0,(h-932*scale)/2)+'px';
  }
  function nativeInput(){
    const view=window.visualViewport;
    const open=editing && document.activeElement===field && view && innerHeight-view.height>110;
    phone.classList.toggle('native-keyboard',Boolean(open));
  }
  size();addEventListener('resize',size);
  window.visualViewport?.addEventListener('resize',nativeInput);
  field.addEventListener('focus',nativeInput);field.addEventListener('blur',()=>phone.classList.remove('native-keyboard'));
  for(const group of scene.phases){
    for(const track of group.tracks){
      const el=document.querySelector(track.selector);
      for(const [prop,value] of Object.entries(track.from)){
        const key=track.selector+'/'+prop;
        if(!initialized.has(key)){el.style[prop]=value;initialized.add(key);}
      }
      const a=el.animate([track.from,track.to],{duration:track.duration,delay:group.start,fill:'forwards',easing:'cubic-bezier('+track.curve.join(',')+')'});
      a.pause();a.currentTime=0;animations.push(a);
    }
  }
  function hot(id,on){
    const el=$(id);el.inert=!on;
    if(el.tagName==='BUTTON')el.disabled=!on;
    el.style.pointerEvents=on?'auto':'none';
  }
  function seek(to){
    time=Math.max(0,Math.min(scene.duration,to));
    for(const a of animations)a.currentTime=time;
    const letter=time===0, stamped=sceneKey==='stamp' && time>=scene.duration;
    $('initial-actions').style.opacity=sceneKey==='stamp'?Math.max(0,1-time/36):1;
    $('settled-actions').style.opacity=sceneKey==='stamp'?Math.max(0,(time-650)/70):0;
    phone.toggleAttribute('data-raised',sceneKey==='reply'&&time>150);
    editing=!embedded && sceneKey==='reply' && time===scene.editAt;
    phone.classList.toggle('editing',editing);
    const ready=sceneKey==='reply' && time===scene.duration;
    hot('reply',letter||stamped);hot('stamp',letter);
    hot('done',editing&&Boolean(field.value.trim()));
    hot('close',!embedded && (editing||ready));
    hot('send',ready);hot('fonts',editing);hot('keyboard',editing);
    field.readOnly=!editing;field.tabIndex=editing?0:-1;field.style.pointerEvents=editing?'auto':'none';
    if(!embedded && sceneKey==='reply' && field.value.trim() && time===scene.editAt)$('enabled-done').style.visibility='visible';
    else $('enabled-done').style.visibility='';
    $('enabled-done').classList.toggle('manual-done',editing&&Boolean(field.value.trim()));
  }
  function animateTo(to,callback){
    cancelAnimationFrame(frame);
    const from=time,start=performance.now(),ms=Math.abs(to-from);
    if(ms===0 || matchMedia('(prefers-reduced-motion: reduce)').matches){seek(to);callback?.();return;}
    function tick(now){
      const t=Math.min(1,(now-start)/ms);
      seek(from+(to-from)*t);
      if(t<1)frame=requestAnimationFrame(tick);else callback?.();
    }
    frame=requestAnimationFrame(tick);
  }
  function trigger(key){
    if(embedded){parent.postMessage('play-'+key,location.origin);return;}
    if(sceneKey!==key){const u=new URL(location.href);u.searchParams.set('flow',key);u.searchParams.set('play','1');location.assign(u);return;}
    animateTo(sceneKey==='stamp'?scene.duration:scene.editAt);
  }
  function reset(){
    cancelAnimationFrame(frame);$('veil').hidden=true;field.blur();field.value='';phone.classList.remove('custom');
    setFont(0);layout='letters';uppercase=false;keys();seek(0);
  }
  function setFont(index){
    font=index;phone.dataset.font=String(index);
    [...$('fonts').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===font)));
  }
  function updateText(){
    phone.classList.toggle('custom',Boolean(field.value));
    seek(time);
  }
  function enter(value){
    if(!editing)return;
    if(value==='shift'){uppercase=!uppercase;keys();return;}
    if(value==='ABC'||value==='123'||value==='emoji'){layout=value==='emoji'?'emoji':layout==='letters'?'numbers':'letters';keys();return;}
    let a=field.selectionStart,b=field.selectionEnd;
    if(value==='delete'){if(a===b)a-=Array.from(field.value.slice(0,a)).at(-1)?.length||0;value='';}
    field.setRangeText(value,a,b,'end');field.focus({preventScroll:true});updateText();
  }
  const keybox=$('keyboard');
  function key(x,y,w,h,name,value,show){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',name);
    Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    if(show){b.textContent=name;b.className='alternate';}
    b.onpointerdown=e=>e.preventDefault();b.onclick=()=>enter(value);keybox.append(b);
  }
  function keys(){
    keybox.replaceChildren();
    const rows=layout==='letters'?['qwertyuiop','asdfghjkl','zxcvbnm']:layout==='numbers'?['1234567890','@#$%&*-+/','!?.,:()']:['🙂😊💌🌷☀️✨🖤🐈🌿💙','🎉👍👋💫🏞🌼🎈☕🌍','💛🗽📮📷💐🌙✉'];
    const emojiRows=[['🙂','😊','💌','🌷','☀️','✨','🖤','🐈','🌿','💙'],['🎉','👍','👋','💫','🏞','🌼','🎈','☕','🌍'],['💛','🗽','📮','📷','💐','🌙','✉']];
    rows.forEach((row,i)=>{
      const chars=layout==='emoji'?emojiRows[i]:Array.from(uppercase?row.toUpperCase():row);
      chars.forEach((c,j)=>key([6,27,65][i]+43*j,27+i*55,37,44,c,c,layout!=='letters'||uppercase));
    });
    key(6,138,47,44,'Shift','shift',false);key(378,138,47,44,'删除','delete',false);
    key(6,193,92,43,layout==='letters'?'ABC':'abc','ABC',layout!=='letters');
    key(104,193,222,43,'空格',' ',false);key(330,193,94,43,'换行','\n',false);
    key(24,245,52,56,'表情','emoji',false);
  }
  $('reply').onclick=()=>trigger('reply');$('stamp').onclick=()=>trigger('stamp');
  $('reset').onclick=reset;
  field.addEventListener('input',updateText);
  [...$('fonts').children].forEach((b,i)=>{b.onpointerdown=e=>e.preventDefault();b.onclick=()=>setFont(i);});
  $('done').onclick=()=>{if(editing&&field.value.trim()){field.blur();seek(scene.doneAt);animateTo(scene.duration);}};
  $('send').onclick=()=>{
    if(embedded){parent.postMessage('play-scene',location.origin);return;}
    reset();
  };
  function back(){
    if(!$('veil').hidden){$('cancel').click();return;}
    if(time===scene.duration&&sceneKey==='reply'){animateTo(scene.editAt);return;}
    if(!editing)return;
    if(!field.value.trim()){reset();return;}
    field.blur();reverseTarget=time;seek(4220);$('veil').hidden=false;$('cancel').focus();
  }
  $('close').onclick=back;
  $('confirm').onclick=reset;
  $('cancel').onclick=()=>{$('veil').hidden=true;seek(reverseTarget);field.focus();};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!embedded){e.preventDefault();back();}
    if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&editing)$('done').click();
  });
  window.postcardStage={seek};
  reset();
  if(!embedded && params.get('play')==='1')trigger(sceneKey);
})();
