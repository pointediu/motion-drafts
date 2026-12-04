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
  // All coordinates are in points, relative to the 398 × 562 postcard.
  const formats={
    landscape:{label:'4:3 横图', photo:{x:8,y:12,w:382,h:287,endY:59,endW:241},
      letter:{x:8,y:311,w:262,h:207},excerpt:{x:263,y:199,w:123,h:41,size:14},
      open:[255,194],close:[384,227],postalY:311},
    portrait:{label:'2:3 竖图', photo:{x:8,y:12,w:258,h:344,endY:28,endW:182},
      letter:{x:8,y:364,w:382,h:154},excerpt:{x:204,y:230,w:182,h:41,size:14},
      open:[196,225],close:[386,256],postalY:12},
    text:{label:'纯文字',photo:null,letter:{x:12,y:235,w:258,h:283},
      excerpt:{x:66,y:126,w:266,h:47,size:16},open:[52,120],close:[332,158],postalY:34}
  };
  const doneTimes={dismiss:450,center:820,postage:320,postageHold:160,turn:1000,send:630};
  const scenes={},flows={};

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

  function replyFlow(format,hand,p){
    const {photo,letter,excerpt}=format;
    const arrival=photo?travelMs:p.footer;
    const inkAt=hand?Math.max(arrival,p.letter):0;
    const textEnd=hand?inkAt+p.ink:travelMs;
    const settledAt=Math.max(arrival,textEnd,p.footer);
    const keyboardAt=settledAt+p.hold, editAt=keyboardAt+p.keyboard;
    const centerEnd=Math.max(p.center,p.dismiss);
    const turnAt=centerEnd+p.postage+p.postageHold;
    const sendAt=turnAt+Math.round(p.turn*sendFraction);
    const doneEnd=Math.max(turnAt+p.turn,sendAt+p.send);
    const tracks=[
      fade('#surround',0,410,1,0),
      ...(photo?['#actions','#postal','#circle']:['#actions','#postal']).map(s=>fade(s,0,p.footer,1,0)),
      fade('#paper',0,Math.min(arrival,620),0,1)
    ];
    const cues=[cue('原信邮票与按钮淡出',0,p.footer,photo?'原信邮票、圆戳和底部按钮同步淡出。':'右上角的邮票和底部按钮同步淡出。')];
    if(photo){
      tracks.push(track('#photo',0,travelMs,moveAndScale(0,0,1),
        moveAndScale(0,photo.endY-photo.y,photo.endW/photo.w),sharedEase));
      cues.push(cue('照片落定',0,travelMs,'保持画幅和裁切，等比缩小到摘录左侧。'));
    }
    if(hand){
      tracks.push(track('#quote',0,p.letter,{opacity:1},{opacity:0},'ease-in-out'),
        fade('#quote-open',inkAt,65,0,1));
      for(const [i,start,end] of [[1,0,195],[2,25,235],[3,50,260]]){
        tracks.push(track('#hand-ink i:nth-child('+i+')',inkAt+start,end-start,
          {maskPosition:'100% 0%'},{maskPosition:'0% 0%'},'linear'));
      }
      tracks.push(fade('#quote-close',textEnd-65,65,0,1));
      cues.unshift(cue('原信淡出',0,p.letter,'原信正文整段渐隐。'));
      cues.push(cue('手写显现',inkAt,textEnd,'摘录在最终位置快速写出，收引号随后出现。'));
    }else{
      tracks.push(track('#moving-copy',0,travelMs,{...moveAndScale(letter.x,letter.y,1),color:'#133667'},
        {...moveAndScale(excerpt.x,excerpt.y,excerpt.size/20),color:'#a6a6a6'},sharedEase),
        track('#quote',0,p.crossfade,{opacity:1},{opacity:0},'ease-in-out'),
        track('#morph-excerpt',0,p.crossfade,{opacity:0},{opacity:1},'ease-in-out'),
        fade('#quote-open',440,160,0,1),fade('#quote-close',510,160,0,1));
      cues.push(cue('长短文字交叠',0,p.crossfade,'原文与摘录柔和交叠，移动从第一帧开始。'),
        cue('摘录落定',0,travelMs,'摘录边移动、边缩小，并逐渐变灰。'));
    }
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
        ...(hand?[['开始手写','原信淡出后，在摘录位置写出文字。本次从 '+secs(inkAt)+' 开始。']]:[]),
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
    for(const effect of ['reply','magic']){
      const hand=effect==='reply';
      const key=formatKey==='landscape'?effect:formatKey+'-'+effect;
      const name=format.label+' · '+(hand?'手写显现':'神奇移动');
      scenes[key]={name,format:formatKey,effect};
      const timings={...doneTimes,keyboard:300,footer:400,hold:150,
        ...(format.photo?{photo:travelMs}:{}),...(hand?{letter:280,ink:260}:{text:travelMs,crossfade:290})};
      flows[key]={...replyFlow(format,hand,timings),timings};
    }
  }
  scenes.stamp={name:'邮戳按钮收起'};
  const stampTimes={press:110,hide:190,expand:420};
  flows.stamp={...stampFlow(stampTimes),timings:stampTimes};
  window.postcardMotion={scenes,flows,formats,sharedEase};
})();
