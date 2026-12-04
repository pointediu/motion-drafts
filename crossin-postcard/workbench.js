(() => {
  const $=id=>document.getElementById(id);
  const motion=window.postcardMotion;
  const stage=window.postcardStage;
  const {scenes,flows}=motion;
  const seconds=ms=>(ms/1000).toFixed(2);
  function summary(key){
    const scene=scenes[key];
    if(key==='stamp')return '邮戳按钮收起后，Send a card 和 Reply 同时展宽。';
    const visual=scene.format==='text'?'信纸中央':'照片右下方';
    if(scene.effect==='reply')return (scene.format==='text'?'原信淡出后':'照片落定后')+'，摘录在'+visual+'快速写出。';
    return '原信缩小并逐渐转灰，连续移动到'+visual+'的摘录位置。';
  }
  function duration(flow){
    return flow.editAt===undefined?seconds(flow.endAt)+' s':seconds(flow.editAt)+' s + '+seconds(flow.endAt-flow.editAt)+' s';
  }
  function urlScene(){
    const query=new URL(location.href).searchParams;
    const flow=query.get('flow')||(query.get('tab')==='drafts'?'reply':'magic');
    if(flow==='stamp')return 'stamp';
    const prefix={'2x3':'portrait-','4x3':'',text:'text-'}[query.get('format')]||'';
    const key=prefix+flow;
    return Object.hasOwn(scenes,key)?key:'magic';
  }
  let active='',copyTimer;
  const buttons=[...document.querySelectorAll('.scene')];
  const tabs=[...document.querySelectorAll('.catalog-tabs [role=tab]')];
  let lastReply=urlScene()==='stamp'?'magic':urlScene();
  function updateCatalog(key){
    if(key!=='stamp')lastReply=key;
    const current=scenes[lastReply].effect==='reply'?'panel-drafts':'panel-magic';
    for(const tab of tabs){
      const panel=$(tab.getAttribute('aria-controls')), selected=panel.id===current;
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex=selected?0:-1;
      panel.hidden=!selected;
    }
  }
  function switchTab(tab){
    const effect=tab.id==='tab-drafts'?'reply':'magic';
    const {format}=scenes[lastReply];
    const key=Object.keys(scenes).find(k=>scenes[k].format===format && scenes[k].effect===effect);
    if(key!==active)openScene(key);
  }
  for(const tab of tabs){
    tab.onclick=()=>switchTab(tab);
    tab.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const target=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs.find(item=>item!==tab);
      target.focus();switchTab(target);
    };
  }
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
    const flow=flows[active], spec=scenes[active], p=flow.timings;
    $('duration').textContent=duration(flow);
    const isReply=active!=='stamp';
    $('keyboard-fact').hidden=$('text-ease').hidden=!isReply;
    const hasTravel=Boolean(p.photo||p.text);
    $('travel-fact').hidden=!hasTravel;
    $('travel-value').textContent=hasTravel?seconds(p.photo??p.text)+' s':'';
    $('shape-ease-label').textContent=isReply?'移动曲线':'按钮曲线';
    $('shape-ease-label').parentElement.hidden=isReply&&!hasTravel;
    $('shape-ease').textContent=isReply?'缓入缓出 · (0.42, 0, 0.58, 1)':'(0.22, 0.72, 0.20, 1)';
    if(isReply){
      $('keyboard-value').textContent=seconds(p.keyboard)+' s';
      $('text-label').textContent=spec.effect==='reply'?'手写显现':'摘录移动';
      $('text-value').textContent=seconds(p.ink??p.text)+' s';
    }
    $('phases').replaceChildren(...flow.groups.map(group=>makeGroup(active,group)));
    clearTimeout(copyTimer);$('copy-params').textContent='复制 JSON';
  }
  function select(key,updateURL=true){
    clearCue();
    if(key===active)return;
    active=key;
    updateCatalog(key);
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
  $('reply').addEventListener('click',()=>select(stage.replyVariant));
  $('stamp').addEventListener('click',()=>select('stamp'));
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
      layout,timings:timeline.timings,travelEasing:layout&&(layout.photo||spec.effect==='magic')?motion.sharedEase:undefined,groups},null,2);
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
  openScene(urlScene(),false);
})();
