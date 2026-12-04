(() => {
  const ease='cubic-bezier(.22,.72,.2,1)';
  const defaultTravelCurve='ease-in-out';
  const travelMs=700;
  const travelCurves={
    'ease-in-out':{label:'缓入缓出',points:[0.42,0,0.58,1]},
    'strong-ease-in-out':{label:'强缓入缓出',points:[0.72,0,0.28,1]},
    original:{label:'原曲线',points:[0.28,0.06,0.30,1]}
  };
  const keyboardEase='cubic-bezier(.28,0,.24,1)';
  const track=(selector,start,duration,from,to,easing=ease)=>({selector,start,duration,from,to,easing});
  const fade=(selector,start,duration,from,to)=>track(selector,start,duration,{opacity:from},{opacity:to},'linear');
  const card=(x,y,k=1,angle=0)=>({transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+k+')','--card-scale':String(k)});
  const y=n=>({transform:'translateY('+n+'px)'});
  const moveAndScale=(x,y,k)=>({transform:'translate('+x+'px,'+y+'px) scale('+k+')'});
  const part=(key,label,initial,max=2000,min=50)=>({key,label,initial,min,max});
  const group=(key,title,parts)=>({key,title,parts});
  const cue=(name,start,end,detail)=>({name,start,end,detail});
  const secs=ms=>(ms/1000).toFixed(2)+' 秒';
  const blendFraction=5/12;
  const blendPart=part('crossfade','长短文字交叠',Math.round(travelMs*blendFraction/10)*10);
  const sendFraction=.47;
  function fitDuration(value,{initial,min,max}){
    return Number.isFinite(value)?Math.max(min,Math.min(max,Math.round(value/10)*10)):initial;
  }
  const done=group('done','点击 Done',[
    part('dismiss','键盘收起',450),part('center','卡片回中',820,2500),
    part('postage','贴上邮票',320),part('postageHold','贴邮票后停留',160,1000,0),
    part('turn','卡片缩小与旋转',1000,3000),part('send','发送按钮入场',630)
  ]);
  const scenes={};
  for(const key of ['reply','magic']){
    const hand=key==='reply';
    scenes[key]={name:hand?'手写显现':'神奇移动',travelKeys:hand?['photo','circle']:['photo','circle','text'],groups:[group('reply','点击 Reply',[
      part('keyboard','键盘唤起与卡片上移',300,1500),
      part('photo','照片缩小与移动',travelMs,2500),part('circle','圆戳平移',travelMs,2500),
      ...(hand?[part('ink','手写笔迹显现',260),part('letter','原信文字淡出',280)]:
        [part('text','摘录缩小与移动',travelMs,2500),blendPart]),
      part('footer','邮票与底部按钮淡出',400),part('hold','上移前停留',150,1000,0)
    ]),done]};
  }
  scenes.stamp={name:'邮戳按钮收起',groups:[group('stamp','点击邮戳按钮',[
    part('press','按钮按下',110),part('hide','邮戳按钮消失',190),part('expand','两个按钮展宽',420,2500)
  ])]};

  function stampFlow(p){
    const expandAt=p.press+p.hide,endAt=expandAt+p.expand;
    const tracks=[
      track('#stamp',0,p.press,{transform:'scale(1)'},{transform:'scale(.92)'}),
      track('#stamp',p.press,p.hide,{transform:'scale(.92)'},{transform:'scale(.7)'}),
      track('#stamp',p.press,p.hide,{opacity:1,visibility:'visible'},{opacity:0,visibility:'hidden'},'linear'),
      track('#new-card',expandAt,p.expand,{width:'175px'},{width:'237px'}),
      track('#reply',expandAt,p.expand,{left:'207px',width:'111px'},{left:'269px',width:'141px'})
    ];
    return {tracks,endAt,groups:[{trigger:'点击邮戳按钮',offset:0,notes:[
      ['先收起，再展宽','按下后收起邮戳按钮。到 '+secs(expandAt)+' 它完全消失，剩余两个按钮才同步展宽，用时 '+secs(p.expand)+'。']
    ],cues:[
      cue('按钮按下',0,p.press,'按压时缩至 92%。'),cue('邮戳按钮收起',p.press,expandAt,'缩小并淡出邮戳按钮。'),
      cue('两个按钮展宽',expandAt,endAt,'两个按钮同步展宽，间距保持 12 pt。')
    ]}]};
  }

  function replyFlow(key,p,curve){
    const sharedEase='cubic-bezier('+curve.points.join(', ')+')';
    const hand=key==='reply';
    const arrival=Math.max(p.photo,p.circle);
    const inkAt=hand?Math.max(arrival,p.letter):0;
    const textEnd=hand?inkAt+p.ink:Math.max(p.text,p.crossfade);
    const settledAt=Math.max(arrival,textEnd,p.footer);
    const keyboardAt=settledAt+p.hold, editAt=keyboardAt+p.keyboard;
    const centerEnd=Math.max(p.center,p.dismiss);
    const turnAt=centerEnd+p.postage+p.postageHold;
    const sendAt=turnAt+Math.round(p.turn*sendFraction);
    const doneEnd=Math.max(turnAt+p.turn,sendAt+p.send);
    const tracks=[
      fade('#received-print',0,Math.min(180,p.photo),1,0),fade('#surround',0,Math.min(410,p.photo),1,0),
      ...['#actions','#postal'].map(s=>fade(s,0,p.footer,1,0)),
      fade('#paper',0,Math.min(620,p.photo),0,1),fade('#sender',0,Math.min(p.photo,780),0,1),
      track('#photo',0,p.photo,moveAndScale(0,0,1),moveAndScale(3,67,241/382),sharedEase),
      track('#circle',0,p.circle,{translate:'0px 0px'},{translate:'-93.405px -293.705px'},sharedEase)
    ];
    const cues=[cue('邮票与底部按钮淡出',0,p.footer,'邮票与底部按钮同步淡出。'),
      cue('照片落定',0,p.photo,'照片保持原比例缩小。'),cue('圆戳落定',0,p.circle,'圆戳保持原尺寸平移。')];
    if(hand){
      const ink=n=>Math.round(n*p.ink/260);
      tracks.push(track('#quote',0,p.letter,{opacity:1},{opacity:0},'ease-in-out'),
        fade('#quote-open',inkAt,ink(65),0,1));
      for(const [line,start,finish] of [[1,0,195],[2,25,235],[3,50,260]]){
        tracks.push(track('#excerpt .line-'+line,inkAt+ink(start),ink(finish)-ink(start),
          {backgroundPositionY:'0px'},{backgroundPositionY:'-1760px'},'steps(40, end)'));
      }
      tracks.push(fade('#quote-close',textEnd-ink(65),ink(65),0,1));
      cues.unshift(cue('原信淡出',0,p.letter,'原信正文整段淡出。'));
      cues.push(cue('笔迹写出',inkAt,textEnd,'笔迹连续显现，收引号随最后几笔出现。'));
    }else{
      const blend=n=>Math.round(n*p.crossfade/300);
      const move=n=>Math.round(n*p.text/720);
      tracks.push(track('#magic-quote',0,p.text,{...moveAndScale(7.87,313.55,1),color:'#133667'},
        {...moveAndScale(262.99,219.89,.7),color:'#a6a6a6'},sharedEase),
        track('.magic-tail',0,blend(240),{opacity:1},{opacity:0},'ease-in-out'),
        track('.magic-short',blend(60),p.crossfade-blend(60),{opacity:0},{opacity:1},'ease-in-out'),
        fade('#quote-open',move(450),move(170),0,1),fade('#quote-close',move(520),move(170),0,1));
      cues.push(cue('长短文字交叠',0,p.crossfade,'多余文字淡出，摘录在同一位置接续。'),
        cue('摘录落定',0,p.text,'文字边移动边缩小，逐渐变灰。'));
    }
    const untilArrival=(selector,ms)=>fade(selector,Math.max(0,arrival-ms),Math.min(ms,arrival),0,1);
    tracks.push(untilArrival('#postage-placeholder',270),untilArrival('#empty',240),
      track('#card',keyboardAt,p.keyboard,card(16,149),card(16,-15),keyboardEase),
      track('#keyboard',keyboardAt,p.keyboard,y(320),y(0),keyboardEase),
      track('#fonts',keyboardAt,p.keyboard,y(320),y(0),keyboardEase),fade('#fonts',keyboardAt,Math.round(p.keyboard*.7),0,1),
      track('#reply-chrome',keyboardAt,p.keyboard,{opacity:0},{opacity:1},'ease-in-out'),
      fade('#handle',keyboardAt,Math.round(p.keyboard*.6),1,0),
      track('#card',editAt,p.center,card(16,-15),card(15,155)),track('#keyboard',editAt,p.dismiss,y(0),y(325)),
      fade('#fonts',editAt,Math.round(p.dismiss*260/450),1,0),track('#fonts',editAt,Math.round(p.dismiss*400/450),y(0),y(155)),
      fade('#handle',editAt,Math.round(p.center*420/820),0,1),
      fade('#postage-placeholder',editAt+centerEnd,Math.round(p.postage*180/320),1,0),
      track('#reply-postage',editAt+centerEnd,p.postage,{...y(-4),opacity:0},{...y(0),opacity:1}),
      track('#card',editAt+turnAt,p.turn,card(15,155),card(44.1,144,.9068,2)),
      fade('#nav-edit',editAt+turnAt,Math.round(p.turn*.4),1,0),fade('#nav-back',editAt+turnAt,Math.round(p.turn*.4),0,1),
      track('#send-area',editAt+sendAt,p.send,y(110),y(0)),fade('#send-area',editAt+sendAt,Math.round(p.send*320/630),0,1));
    cues.push(cue('落定停留',settledAt,keyboardAt,'图文显全后停留，再升起键盘。'),
      cue('键盘与卡片上移',keyboardAt,editAt,'键盘、字体栏和卡片同步上移。'));
    return {tracks,editAt,centerEnd,settledAt,keyboardAt,endAt:editAt+doneEnd,groups:[
      {trigger:'点击 Reply',offset:0,cues,notes:[
        ['同步淡出','原信邮票和底部按钮同时开始、同时消失，共用 '+secs(p.footer)+'。'],
        ...(hand?[['开始手写','等照片、圆戳落定且原信文字淡出，才写出摘录。本次从 '+secs(inkAt)+' 开始。']]:[]),
        ['再升键盘','图文落定后停留 '+secs(p.hold)+'。键盘、字体栏和卡片在 '+secs(keyboardAt)+' 同时开始上移，用时 '+secs(p.keyboard)+'。']
      ]},
      {trigger:'点击 Done',offset:editAt,notes:[
        ['先回中，再贴票','键盘收起和卡片回中同时开始。点击后 '+secs(centerEnd)+' 两者都结束，开始贴邮票。'],
        ['发送按钮跟随卡片','卡片缩转总时长的 '+Math.round(sendFraction*100)+'% 处，发送按钮开始入场。本次是点 Done 后 '+secs(sendAt)+'。']
      ],cues:[
        cue('收起键盘',0,p.dismiss,'键盘与字体栏收起。'),cue('卡片回中',0,p.center,'卡片回到画板中央。'),
        cue('贴上回信邮票',centerEnd,centerEnd+p.postage,'回信邮票落入齿边框。'),
        cue('贴邮票后停留',centerEnd+p.postage,turnAt,'卡片准备进入发送预览。'),
        cue('卡片缩小与旋转',turnAt,turnAt+p.turn,'卡片缩至 90.7%，顺时针旋转 2°。'),
        cue('发送按钮入场',sendAt,sendAt+p.send,'按钮滑入底部操作区。')
      ]}
    ]};
  }
  const flows={};
  function configure(scene,values={},preferences={}){
    const timings={};
    for(const part of scenes[scene].groups.flatMap(g=>g.parts)){
      timings[part.key]=fitDuration(values?.[part.key],part);
    }
    const rules={};
    const keys=scenes[scene].travelKeys;
    if(keys){
      rules.travelCurve=Object.hasOwn(travelCurves,preferences?.travelCurve)?preferences.travelCurve:defaultTravelCurve;
      // Older drafts may already use different travel times. Keep those independently editable.
      rules.travelLinked=typeof preferences?.travelLinked==='boolean'?preferences.travelLinked:keys.every(k=>timings[k]===timings.photo);
      if(rules.travelLinked)for(const key of keys)timings[key]=timings.photo;
    }
    if(scene==='magic'){
      const proportional=fitDuration(timings.text*blendFraction,blendPart);
      rules.blendFollowsText=typeof preferences?.blendFollowsText==='boolean'?preferences.blendFollowsText:timings.crossfade===proportional;
      if(rules.blendFollowsText)timings.crossfade=proportional;
    }
    const flow=scene==='stamp'?stampFlow(timings):replyFlow(scene,timings,travelCurves[rules.travelCurve]);
    flows[scene]={...flow,timings,rules};
    return flows[scene];
  }
  const storageKey='crossin.motion.durations.v1';
  let saved;
  try{saved=JSON.parse(localStorage.getItem(storageKey));}catch{}
  const savedDefaultCurve=saved?.defaultTravelCurve??'strong-ease-in-out';
  // The previous public workbench saved a full snapshot even for untouched scenes.
  // Let its stock linked movement pick up this release's defaults; keep custom timings.
  for(const [scene,spec] of Object.entries(scenes)){
    const prior=saved?.[scene];
    const legacyMs=scene==='reply'?740:720;
    if(prior && spec.travelKeys && !prior.rules?.travelCurve && prior.rules?.travelLinked!==false
        && spec.travelKeys.every(k=>prior[k]===legacyMs)){
      for(const k of spec.travelKeys)delete prior[k];
      if(scene==='magic' && prior.crossfade===300 && prior.rules?.blendFollowsText!==false)delete prior.crossfade;
    }
    // A full snapshot includes inherited curves as well as overrides.
    if(prior?.rules?.travelCurve===savedDefaultCurve)delete prior.rules.travelCurve;
    configure(scene,prior,prior?.rules);
  }
  function save(){
    const snapshot=Object.fromEntries(Object.entries(flows).map(([k,v])=>[k,{...v.timings,rules:v.rules}]));
    try{localStorage.setItem(storageKey,JSON.stringify({...snapshot,defaultTravelCurve}));}catch{}
  }
  window.postcardMotion={scenes,flows,configure,save,blendFraction,travelCurves,defaultTravelCurve};
})();
