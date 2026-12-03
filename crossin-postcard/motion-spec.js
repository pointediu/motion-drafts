(() => {
  const ease = 'cubic-bezier(.22,.72,.2,1)';
  const sharedEase = 'cubic-bezier(.36,0,.18,1)';
  const track = (selector,start,duration,from,to,easing=ease) => ({selector,start,duration,from,to,easing});
  const fade = (selector,start,duration,from,to) => track(selector,start,duration,{opacity:from},{opacity:to},'linear');
  const card = (x,y,k=1,angle=0) => ({transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+k+')','--card-scale':String(k)});
  const y = n => ({transform:'translateY('+n+'px)'});
  const moveAndScale = (x,y,k) => ({transform:'translate('+x+'px,'+y+'px) scale('+k+')'});
  const letterExitMs=400;
  const writingStarts=1360;
  const lineGap=140, lineDuration=220;
  const writingEnds=writingStarts+2*lineGap+lineDuration;
  const handwriting=[
    track('#quote',0,330,{opacity:1},{opacity:0},'ease-in-out'),
    fade('#quote-open',writingStarts,lineDuration,0,1),
    ...[1,2,3].map(line=>track('#excerpt .line-'+line,writingStarts+(line-1)*lineGap,
      lineDuration,{opacity:0},{opacity:1},'ease-in-out')),
    fade('#quote-close',writingEnds-lineDuration,lineDuration,0,1)
  ];
  const magicArrival=1800;
  const magicText=[
    track('#magic-quote',0,magicArrival,
      {...moveAndScale(7.87,313.55,1),color:'#133667'},
      {...moveAndScale(262.99,219.89,.7),color:'#a6a6a6'},sharedEase),
    track('.magic-tail',0,460,{opacity:1},{opacity:0},'ease-in-out'),
    track('.magic-short',150,430,{opacity:0},{opacity:1},'ease-in-out'),
    fade('#quote-open',1290,340,0,1),fade('#quote-close',1390,340,0,1)
  ];

  function replyFlow(textTracks,arrival,liftStart,editAt){
    const liftDuration=editAt-liftStart;
    const tracks=[
      fade('#received-print',0,180,1,0),fade('#surround',0,530,1,0),
      ...['#actions','#postal'].map(selector=>fade(selector,0,letterExitMs,1,0)),
      fade('#paper',0,820,0,1),fade('#sender',0,1050,0,1),
      track('#photo',0,arrival,moveAndScale(0,0,1),moveAndScale(3,67,241/382),sharedEase),
      track('#circle',0,arrival,{translate:'0px 0px'},{translate:'-93.405px -293.705px'},sharedEase),
      ...textTracks,
      track('#card',liftStart,liftDuration,card(16,156),card(16,-15),sharedEase),
      track('#keyboard',liftStart,liftDuration,y(325),y(0),sharedEase),
      track('#fonts',liftStart,liftDuration,y(200),y(0),sharedEase),fade('#fonts',liftStart,liftDuration*.7,0,1),
      track('#reply-chrome',liftStart,liftDuration,{opacity:0},{opacity:1},'ease-in-out'),
      fade('#handle',liftStart,liftDuration*.6,1,0),
      fade('#postage-placeholder',arrival-270,270,0,1),fade('#empty',arrival-240,240,0,1),

      // Done starts a separate, manually triggered playback from the editor.
      track('#card',editAt,820,card(16,-15),card(15,155)),track('#keyboard',editAt,450,y(0),y(325)),
      fade('#fonts',editAt,260,1,0),track('#fonts',editAt,400,y(0),y(155)),fade('#handle',editAt,420,0,1),
      fade('#postage-placeholder',editAt+820,180,1,0),
      track('#reply-postage',editAt+820,320,{...y(-4),opacity:0},{...y(0),opacity:1},ease),
      track('#card',editAt+1300,1000,card(15,155),card(44.1,144,.9068,2)),
      fade('#nav-edit',editAt+1300,400,1,0),fade('#nav-back',editAt+1300,400,0,1),
      track('#send-area',editAt+1770,630,y(110),y(0)),fade('#send-area',editAt+1770,320,0,1)
    ];
    return {tracks,editAt,endAt:editAt+2400};
  }
  const variants={
    reply:replyFlow(handwriting,writingStarts,writingEnds,writingEnds+760),
    magic:replyFlow(magicText,magicArrival,400,magicArrival)
  };
  const stamp=[
    track('#stamp',0,110,{transform:'scale(1)'},{transform:'scale(.92)'}),
    track('#stamp',110,190,{transform:'scale(.92)'},{transform:'scale(.7)'}),
    track('#stamp',110,190,{opacity:1,visibility:'visible'},{opacity:0,visibility:'hidden'},'linear'),
    track('#new-card',300,420,{width:'175px'},{width:'237px'}),
    track('#reply',300,420,{left:'207px',width:'111px'},{left:'269px',width:'141px'})
  ];
  window.postcardMotion={variants,stamp,stampEnd:720,letterExitMs};
})();
