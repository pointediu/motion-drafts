(() => {
  const $=id=>document.getElementById(id);
  const motion=window.postcardMotion;
  const stage=window.postcardStage;
  const cue=(name,start,end,detail)=>({name,start,end,detail});
  const letterExit=cue('邮票与底部按钮淡出',0,motion.letterExitMs,'原信邮票和底部按钮同步线性淡出。');
  function doneGroup(key){
    return {trigger:'点击 Done',offset:motion.variants[key].editAt,cues:[
      cue('收起键盘',0,820,'键盘收起，卡片回到画板中央。'),
      cue('贴上回信邮票',820,1140,'卡片回到中央后，邮票轻轻落到右侧齿边框内。'),
      cue('进入发送预览',1300,2400,'明信片缩至 90.7%，顺时针转 2°。引用圆戳的外圈保持 70 pt，发送按钮随后就位。')
    ]};
  }
  const scenes={
    reply:{
      name:'手写显现',duration:'2.62 s + 2.40 s',
      summary:'点击 Reply，照片和圆戳先落定，三行手写摘录在照片右下方依次淡入。三行显全后，卡片随键盘上移。',
      textLabel:'摘录逐行淡入',textValue:'0.50 s · 3 行',
      groups:[{trigger:'点击 Reply',offset:0,cues:[
        cue('原信淡出',0,330,'原信正文整段淡出，照片与圆戳开始移动。'),
        letterExit,
        cue('照片与圆戳落定',0,1360,'照片等比缩小，圆戳平移。此时卡片仍在原位。'),
        cue('首行显现',1360,1580,'每行整行淡入 220 ms，相邻两行错开 140 ms。'),
        cue('三行显全',1360,1860,'末行和收引号一起显全，此刻卡片仍在原位。'),
        cue('整卡上移',1860,2620,'照片、邮戳和摘录随卡片一起上移 171 pt，键盘同时升起。')
      ]},doneGroup('reply')]
    },
    magic:{
      name:'神奇移动',duration:'1.80 s + 2.40 s',
      summary:'点击 Reply，信文边移动边缩小，颜色逐渐转灰。多余文字在途中淡出，摘录与照片、圆戳一起到位。',
      textLabel:'文字移动',textValue:'1.80 s · 连续缓动',
      groups:[{trigger:'点击 Reply',offset:0,cues:[
        cue('原文开始收短',0,230,'起始短语持续可见，其余笔迹柔和淡出，同时整段已开始缩小、移动。'),
        letterExit,
        cue('摘录接续',150,580,'保留的短语衔接三行摘录，位置、字号和颜色沿同一条缓动曲线继续变化。'),
        cue('图文与圆戳落定',0,1800,'照片保持比例，圆戳保持尺寸，摘录收至灰色小字。卡片与键盘在这段移动中就位。')
      ]},doneGroup('magic')]
    },
    stamp:{
      name:'邮戳按钮收起',duration:'0.72 s',
      summary:'点击右下角邮戳按钮，New Postcard 和 Reply 展宽。两个按钮之间保留 12 pt。',
      groups:[{trigger:'点击邮戳按钮',offset:0,cues:[
        cue('按钮按下',0,110,'底部按钮以中心为锚点缩至 92%。'),
        cue('邮戳按钮收起',110,300,'邮戳按钮缩至 70% 并完全淡出，其余两个按钮保持原位。'),
        cue('两个按钮展宽',300,720,'New Postcard 从 175 展宽至 237 pt，Reply 从 111 展宽至 141 pt，间距保持 12 pt。')
      ]}]
    }
  };
  function urlScene(){
    const key=new URL(location.href).searchParams.get('flow');
    return Object.hasOwn(scenes,key)?key:'reply';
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
  function select(key,updateURL=true){
    clearCue();
    if(key===active)return;
    active=key;
    const spec=scenes[key];
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.scene===key));
    $('scene-summary').textContent=spec.summary;
    $('duration').textContent=spec.duration;
    const isReply=key!=='stamp';
    $('shape-ease-label').textContent=isReply?'照片与圆戳曲线':'按钮曲线';
    $('shape-ease').textContent=isReply?'(0.36, 0, 0.18, 1)':'(0.22, 0.72, 0.20, 1)';
    $('text-ease').hidden=!isReply;
    $('text-label').textContent=spec.textLabel||'';
    $('text-value').textContent=spec.textValue||'';
    $('phases').replaceChildren(...spec.groups.map(group=>makeGroup(key,group)));
    clearTimeout(copyTimer);$('copy-params').textContent='复制 JSON';
    if(updateURL){
      const u=new URL(location.href);
      u.searchParams.set('flow',key);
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
    const timeline=motion.variants[active]||{tracks:motion.stamp,endAt:motion.stampEnd};
    const groups=spec.groups.map((group,i)=>{
      const end=spec.groups[i+1]?.offset??timeline.endAt;
      const tracks=timeline.tracks.filter(t=>t.start>=group.offset&&t.start<end)
        .map(t=>({...t,start:t.start-group.offset}));
      return {trigger:group.trigger,durationMs:end-group.offset,phases:group.cues,tracks};
    });
    const json=JSON.stringify({name:spec.name,canvas:{width:430,height:932,unit:'pt'},timeUnit:'ms',groups},null,2);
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
