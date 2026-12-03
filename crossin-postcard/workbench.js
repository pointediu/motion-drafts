(() => {
  const $=id=>document.getElementById(id);
  const motion=window.postcardMotion;
  const stage=window.postcardStage;
  const cue=(name,start,end,detail)=>({name,start,end,detail});
  const scenes={
    reply:{
      name:'回信流程', duration:'2.40 s × 2',
      summary:'点击 Reply 后，原信重排为引用区。输入回信并点击 Done，再进入发送预览。',
      groups:[
        {trigger:'点击 Reply',offset:0,cues:[
          cue('原文截为三行',0,260,'保留开头，余文收为三行摘录。此时仍是原字号和深蓝色。'),
          cue('三者同步起步',260,860,'照片、摘录与圆戳一起移动。点此查看途中一帧：照片保持原比例，摘录正在缩小并变灰。'),
          cue('落入回信版式',860,1460,'横图等比收至约 241 × 181 pt。摘录落在右侧，缩至 70%，由深蓝过渡至灰色 #A6A6A6。圆戳全程保持原尺寸。'),
          cue('键盘升起',1700,2400,'卡片上移 171 pt，进入编辑态并等待输入。')
        ]},
        {trigger:'点击 Done',offset:motion.editAt,cues:[
          cue('收起键盘',0,820,'键盘收起，卡片回到画板中央。'),
          cue('进入发送预览',1300,2400,'明信片缩至 90.7%，顺时针转 2°。引用圆戳的外圈保持 70 pt，发送按钮随后就位。')
        ]}
      ]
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
  const urlScene=()=>new URL(location.href).searchParams.get('flow')==='stamp'?'stamp':'reply';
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
    $('shape-ease-label').textContent=key==='reply'?'照片、摘录与圆戳':'按钮曲线';
    $('shape-ease').textContent=key==='reply'?'(0.36, 0, 0.18, 1)':'(0.22, 0.72, 0.20, 1)';
    $('text-ease').hidden=key!=='reply';
    $('phases').replaceChildren(...spec.groups.map(group=>makeGroup(key,group)));
    clearTimeout(copyTimer);$('copy-params').textContent='复制 JSON';
    if(updateURL){
      const u=new URL(location.href);
      u.searchParams.set('flow',key);
      history.replaceState(null,'',u);
    }
  }
  for(const button of buttons)button.onclick=()=>{
    stage.reset();select(button.dataset.scene);
  };
  $('reply').addEventListener('click',()=>select('reply'));
  $('stamp').addEventListener('click',()=>select('stamp'));
  for(const id of ['reset','done','send','close','cancel','confirm'])$(id).addEventListener('click',clearCue);
  addEventListener('popstate',()=>{stage.reset();select(urlScene(),false);});
  $('copy-params').onclick=async()=>{
    const spec=scenes[active];
    const groups=spec.groups.map((group,i)=>{
      const end=spec.groups[i+1]?.offset??(active==='reply'?motion.endAt:motion.stampEnd);
      const tracks=motion[active].filter(t=>t.start>=group.offset&&t.start<end)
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
  select(urlScene(),false);
})();
