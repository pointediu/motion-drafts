(() => {
  const ease='cubic-bezier(.22,.72,.2,1)';
  const travelMs=700;
  const sharedEase='cubic-bezier(0.42, 0, 0.58, 1)';
  const keyboardEase='cubic-bezier(.28,0,.24,1)';
  const track=(selector,start,duration,from,to,easing=ease)=>({selector,start,duration,from,to,easing});
  const fade=(selector,start,duration,from,to)=>track(selector,start,duration,{opacity:from},{opacity:to},'linear');
  const card=(x,y,k=1,angle=0)=>({transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+k+')','--card-scale':String(k)});
  const y=n=>({transform:'translateY('+n+'px)'});
  const moveAndScale=(x,y,k)=>({transform:'translate('+x+'px,'+y+'px) scale('+k+')'});
  const cue=(name,start,end,detail)=>({name,start,end,detail});
  const secs=ms=>(ms/1000).toFixed(2)+' 秒';
  const sendFraction=.47;
  const quoteMark={w:7,h:6};
  // All coordinates are in points, relative to the 398 × 562 postcard.
  // Anchors are local points. For each text block they are alpha-weighted ink
  // centers from the source and excerpt masks, so shortening the copy cannot pull it sideways.
  const formats={
    landscape:{label:'4:3 横图', photo:{x:8,y:12,w:382,h:287,endY:59,endW:241},
      letter:{x:8,y:311,w:262,h:207,anchor:[119.154,106.095]},excerpt:{x:263,y:199,w:123,h:41,size:14,anchor:[56.752,22.149]},
      open:[255,194],close:[384,227],postalY:311},
    portrait:{label:'2:3 竖图', photo:{x:8,y:12,w:258,h:344,endY:28,endW:182},
      letter:{x:8,y:364,w:382,h:154,anchor:[177.761,71.111]},
      excerpt:{x:204,y:230,w:182,h:41,size:14,anchor:[86.975,21.785]},
      open:[196,225],close:[386,256],postalY:12},
    text:{label:'纯文字',photo:null,letter:{x:8,y:271,w:382,h:247,anchor:[177.842,82.204]},
      excerpt:{x:66,y:126,w:266,h:47,size:16,anchor:[121.716,24.440]},open:[52,120],close:[332,158],postalY:12}
  };
  const doneTimes={dismiss:450,center:820,postage:320,postageHold:160,turn:1000,send:630};
  const scenes={},flows={};

  function excerptWindow(format,duration){
    const {letter,excerpt,open,close}=format;
    const left=Math.min(excerpt.x,open[0],close[0]);
    const top=Math.min(excerpt.y,open[1],close[1]);
    const right=Math.max(excerpt.x+excerpt.w,open[0]+quoteMark.w,close[0]+quoteMark.w);
    const bottom=Math.max(excerpt.y+excerpt.h,open[1]+quoteMark.h,close[1]+quoteMark.h);
    // Card coordinates keep the landing frame still while the ink inside it keeps moving.
    const rect=(l,t,r,b)=>({clipPath:`polygon(${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px)`});
    return track('#copy-window',0,duration,
      rect(Math.min(letter.x,left),Math.min(letter.y,top),
        Math.max(letter.x+letter.w,right),Math.max(letter.y+letter.h,bottom)),
      rect(left,top,right,bottom),sharedEase);
  }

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

  function replyFlow(format,p){
    const {photo,letter,excerpt}=format;
    const arrival=photo?p.photo:p.footer;
    const settledAt=Math.max(arrival,p.text,p.footer);
    const keyboardAt=settledAt+p.hold, editAt=keyboardAt+p.keyboard;
    const centerEnd=Math.max(p.center,p.dismiss);
    const turnAt=centerEnd+p.postage+p.postageHold;
    const sendAt=turnAt+Math.round(p.turn*sendFraction);
    const doneEnd=Math.max(turnAt+p.turn,sendAt+p.send);
    const tracks=[
      fade('#surround',0,410,1,0),
      ...['#actions','#postal','#circle'].map(s=>fade(s,0,p.footer,1,0)),
      fade('#paper',0,Math.min(arrival,620),0,1)
    ];
    const cues=[cue('原信邮票与按钮淡出',0,p.footer,'原信邮票、圆戳和底部按钮同步淡出。')];
    if(photo){
      tracks.push(track('#photo',0,p.photo,moveAndScale(0,0,1),
        moveAndScale(0,photo.endY-photo.y,photo.endW/photo.w),sharedEase),
        excerptWindow(format,p.textFrame));
    }
    tracks.push(
      track('#moving-copy',0,p.text,
        {...moveAndScale(letter.x+letter.anchor[0],letter.y+letter.anchor[1],1),color:'#133667'},
        {...moveAndScale(excerpt.x+excerpt.anchor[0],excerpt.y+excerpt.anchor[1],excerpt.size/20),color:'#a6a6a6'},sharedEase),
      track('#quote',0,p.crossfade,
        {opacity:1,maskPosition:'0% 0%'},{opacity:0,maskPosition:'0% 100%'},sharedEase),
      track('#excerpt',0,p.crossfade,{opacity:0},{opacity:1},sharedEase)
    );
    cues.push(
      cue(photo?'图文同步落定':'摘录落定',0,p.text,photo?'照片和文字同步起步、加速和减速，等比缩小到各自的落点。':'原文向信纸中央移动，等比缩小并转灰。'),
      cue('原文渐隐为摘录',0,p.crossfade,'从起步起，文字边缩小、边转灰，末尾逐渐淡去。'+
        (photo?'到 '+secs(p.textFrame)+' 时，文字和引号的显示范围收至最终摘录框。':'摘录和引号一起落定。'))
    );
    const untilArrival=(selector,ms)=>fade(selector,Math.max(0,arrival-ms),Math.min(ms,arrival),0,1);
    tracks.push(untilArrival('#postage-placeholder',270),untilArrival('#empty',240),
      track('#card',keyboardAt,p.keyboard,card(16,149),card(16,-15),keyboardEase),
      track('#keyboard',keyboardAt,p.keyboard,y(320),y(0),keyboardEase),
      track('#fonts',keyboardAt,p.keyboard,y(320),y(0),keyboardEase),fade('#fonts',keyboardAt,Math.round(p.keyboard*.7),0,1),
      track('#reply-chrome',keyboardAt,p.keyboard/2,{opacity:0},{opacity:1},'ease-in-out'),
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
        ['摘录显现','截短、转灰和缩放同步开始，共用 '+secs(p.text)+' 的缓入缓出。'],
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
  for(const [formatKey,format] of Object.entries(formats)){
    const key=formatKey==='landscape'?'magic':formatKey+'-magic';
    scenes[key]={name:format.label+' · 神奇移动',format:formatKey,effect:'magic'};
    const timings={...doneTimes,keyboard:300,footer:400,hold:150,text:travelMs,crossfade:travelMs,
      ...(format.photo?{photo:travelMs,textFrame:560}:{})};
    flows[key]={...replyFlow(format,timings),timings};
  }
  scenes.stamp={name:'邮戳按钮收起'};
  const stampTimes={press:110,hide:190,expand:420};
  flows.stamp={...stampFlow(stampTimes),timings:stampTimes};
  window.postcardMotion={scenes,flows,formats,sharedEase,quoteMark};
})();
