(() => {
  const ease = 'cubic-bezier(.22,.72,.2,1)';
  const sharedEase = 'cubic-bezier(.36,0,.18,1)';
  const travelStart=260, travelDuration=1200, arrival=travelStart+travelDuration;
  const track = (selector,start,duration,from,to,easing=ease) => ({selector,start,duration,from,to,easing});
  const fade = (selector,start,duration,from,to) => track(selector,start,duration,{opacity:from},{opacity:to},'linear');
  const card = (x,y,k=1,angle=0) => ({transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+k+')','--card-scale':String(k)});
  const y = n => ({transform:'translateY('+n+'px)'});
  const moveAndScale = (x,y,k) => ({transform:'translate('+x+'px,'+y+'px) scale('+k+')'});
  const editAt=2400, endAt=4800;
  const reply=[
    fade('#received-print',0,180,1,0),fade('#surround',0,530,1,0),fade('#actions',0,400,1,0),
    fade('#postal',0,900,1,0),fade('#paper',0,820,0,1),fade('#sender',0,1050,0,1),

    // Keep the first handwritten phrase in place as the letter becomes a three-line excerpt.
    track('#cut-tail',0,200,{maskPosition:'0% 0%'},{maskPosition:'0% 100%'},sharedEase),
    fade('#excerpt-rest',145,115,0,1),
    track('#quote',travelStart,travelDuration,moveAndScale(7.87,313.55,1),moveAndScale(262.99,219.89,.70),sharedEase),
    track('#quote',travelStart,travelDuration,{color:'rgb(19,54,103)'},{color:'rgb(166,166,166)'},'ease-in-out'),
    track('#photo',travelStart,travelDuration,moveAndScale(0,0,1),moveAndScale(3,67,241/382),sharedEase),
    track('#circle',travelStart,travelDuration,{translate:'0px 0px'},{translate:'-93.405px -293.705px'},sharedEase),
    fade('#quote-marks',arrival-280,280,0,1),

    fade('#reply-postage',arrival,280,0,1),fade('#empty',arrival,290,0,1),
    track('#card',1700,700,card(16,156),card(16,-15)),track('#keyboard',1700,650,y(325),y(0)),
    track('#fonts',1700,630,y(200),y(0)),fade('#fonts',1700,450,0,1),fade('#edit-head',1700,620,0,1),fade('#handle',1700,430,1,0),

    // Playback stops at editAt until the user supplies a reply and taps Done.
    track('#card',editAt,820,card(16,-15),card(15,155)),track('#keyboard',editAt,450,y(0),y(325)),
    fade('#fonts',editAt,260,1,0),track('#fonts',editAt,400,y(0),y(155)),fade('#edit-head',editAt,430,1,0),
    fade('#done-head',editAt,450,0,1),fade('#handle',editAt,420,0,1),
    track('#card',3700,1000,card(15,155),card(44.1,144,.9068,2)),fade('#done-head',3700,400,1,0),fade('#preview-head',3700,400,0,1),
    track('#send-area',4170,630,y(110),y(0)),fade('#send-area',4170,320,0,1)
  ];
  const stamp=[
    track('#stamp',0,110,{transform:'scale(1)'},{transform:'scale(.92)'}),
    track('#stamp',110,190,{transform:'scale(.92)'},{transform:'scale(.7)'}),
    track('#stamp',110,190,{opacity:1,visibility:'visible'},{opacity:0,visibility:'hidden'},'linear'),
    track('#new-card',300,420,{width:'175px'},{width:'237px'}),
    track('#reply',300,420,{left:'207px',width:'111px'},{left:'269px',width:'141px'})
  ];
  window.postcardMotion={reply,stamp,editAt,endAt,stampEnd:720};
})();
