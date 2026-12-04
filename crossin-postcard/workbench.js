(() => {
  const $=id=>document.getElementById(id);
  const motion=window.postcardMotion;
  const stage=window.postcardStage;
  const {scenes,flows}=motion;
  const seconds=ms=>(ms/1000).toFixed(2);
  function summary(key){
    const scene=scenes[key];
    if(key==='stamp')return '点原型右下角的邮戳按钮。邮戳淡出后，Send a card 和 Reply 同时展宽。';
    if(scene.format==='portrait')return '点 Reply。竖图收至 182 × 243 pt，原文缩成灰色摘录，与照片底边对齐。';
    if(scene.format==='text')return '点 Reply。下方通栏原文向上移动，在信纸上半部居中落定为灰色摘录。';
    return '点 Reply。横图收至 241 × 181 pt，原文缩成灰色摘录，落在照片右侧。';
  }
  function duration(flow){
    return flow.editAt===undefined?seconds(flow.endAt)+' s':seconds(flow.editAt)+' s + '+seconds(flow.endAt-flow.editAt)+' s';
  }
  function urlScene(){
    const query=new URL(location.href).searchParams;
    if(query.get('flow')==='stamp')return 'stamp';
    switch(query.get('format')){
      case '2x3': return 'portrait-magic';
      case 'text': return 'text-magic';
      case '4x3': return 'magic';
      default: return 'portrait-magic';
    }
  }
  let active='',copyTimer;
  const buttons=[...document.querySelectorAll('.scene')];
  function clearCue(){
    document.querySelector('#phases [aria-pressed=true]')?.setAttribute('aria-pressed','false');
  }
  function makeGroup(key,group){
    const box=document.createElement('section');
    box.className='phase-group';
    const title=document.createElement('h4');
    title.textContent=group.trigger;box.append(title);
    for(const item of group.cues){
      const button=document.createElement('button');button.className='cue';button.type='button';
      button.setAttribute('aria-pressed','false');
      const head=document.createElement('span');head.className='cue-heading';
      const label=document.createElement('strong');label.textContent=item.name;
      const time=document.createElement('time');time.textContent=item.start+'–'+item.end+' ms';
      const detail=document.createElement('span');detail.className='detail';detail.textContent=item.detail;
      head.append(label,time);button.append(head,detail);
      button.onclick=()=>{
        stage.inspect(key,group.offset+item.end);
        clearCue();button.setAttribute('aria-pressed','true');
      };
      box.append(button);
    }
    return box;
  }
  function refreshFacts(){
    const flow=flows[active], p=flow.timings;
    $('duration').textContent=duration(flow);
    const isReply=active!=='stamp';
    $('travel-fact').hidden=!isReply;
    $('keyboard-fact').hidden=!isReply;
    $('shape-ease-label').textContent=isReply?'移动节奏':'按钮展宽曲线';
    $('shape-ease').textContent=isReply?'普通缓入缓出':'(0.22, 0.72, 0.20, 1)';
    if(isReply){
      $('travel-value').textContent=seconds(p.text)+' s';
      $('keyboard-value').textContent=seconds(p.keyboard)+' s';
    }
    $('phases').replaceChildren(...flow.groups.map(group=>makeGroup(active,group)));
    clearTimeout(copyTimer);$('copy-params').textContent='复制 JSON';
  }
  function select(key,updateURL=true){
    clearCue();
    if(key===active)return;
    active=key;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.scene===key));
    $('scene-summary').textContent=summary(key);
    refreshFacts();
    if(updateURL && ['http:','https:'].includes(location.protocol)){
      const u=new URL(location.href);
      const scene=scenes[key];
      u.searchParams.delete('tab');
      u.searchParams.set('flow',scene.effect||'stamp');
      if(scene.format)u.searchParams.set('format',{portrait:'2x3',landscape:'4x3',text:'text'}[scene.format]);
      else u.searchParams.delete('format');
      history.replaceState(null,'',u);
    }
  }
  function openScene(key,updateURL=true){
    stage.reset(key);
    select(key,updateURL);
  }
  for(const button of buttons)button.onclick=()=>openScene(button.dataset.scene);
  $('stamp').addEventListener('click',clearCue);
  $('reply').addEventListener('click',()=>select(stage.replyVariant));
  for(const id of ['reset','done','send','close','cancel','confirm'])$(id).addEventListener('click',clearCue);
  addEventListener('popstate',()=>openScene(urlScene(),false));
  $('copy-params').onclick=async()=>{
    const spec=scenes[active];
    const timeline=flows[active];
    const groups=timeline.groups.map((group,i)=>{
      const end=timeline.groups[i+1]?.offset??timeline.endAt;
      const tracks=timeline.tracks.filter(t=>t.start>=group.offset&&t.start<end)
        .map(t=>({...t,start:t.start-group.offset}));
      return {trigger:group.trigger,durationMs:end-group.offset,relationships:group.notes.map(([name,description])=>({name,description})),phases:group.cues,tracks};
    });
    const layout=spec.format?motion.formats[spec.format]:undefined;
    const json=JSON.stringify({name:spec.name,canvas:{width:430,height:932,unit:'pt'},timeUnit:'ms',
      layout,timings:timeline.timings,travelEasing:layout?{text:motion.sharedEase,photo:layout.photo?motion.sharedEase:undefined}:undefined,inkEasing:layout?timeline.tracks.filter(t=>t.selector==='#ink-box').map(t=>t.easing):undefined,groups},null,2);
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(json);
      else{
        const input=document.createElement('textarea');input.value=json;document.body.append(input);input.select();
        const copied=document.execCommand('copy');input.remove();if(!copied)throw Error('clipboard');
      }
      $('copy-params').textContent='已复制';
    }catch{
      const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='crossin-'+active+'.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);$('copy-params').textContent='已下载 JSON';
    }
    clearTimeout(copyTimer);copyTimer=setTimeout(()=>$('copy-params').textContent='复制 JSON',1500);
  };
  const initialQuery=new URLSearchParams(location.search);
  openScene(urlScene(),initialQuery.has('tab')||initialQuery.get('flow')==='reply');
})();
