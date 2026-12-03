(() => {
  const ease = 'cubic-bezier(.22,.72,.2,1)';
  const textEase = 'cubic-bezier(.36,0,.18,1)';
  const track = (selector,start,duration,from,to,easing=ease) => ({selector,start,duration,from,to,easing});
  const fade = (selector,start,duration,from,to) => track(selector,start,duration,{opacity:from},{opacity:to},'linear');
  const shape = (x,y,w,h) => ({left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  const card = (x,y,k=1,angle=0) => ({transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+k+')'});
  const y = n => ({transform:'translateY('+n+'px)'});
  const quote = (x,y,k) => ({transform:'translate('+x+'px,'+y+'px) scale('+k+')'});
  const editAt=2400, endAt=4800;
  const reply=[
    track('#photo',0,1350,shape(8,12,382,287),shape(8,28,182,243)),
    // Preserve the destination centre from the artwork, with the original stamp upright.
    track('#circle',0,1350,{transform:'translate(0px,0px)'},{transform:'translate(-149.4px,-324.7px)'}),
    fade('#received-print',0,180,1,0),fade('#surround',0,530,1,0),fade('#actions',0,400,1,0),
    fade('#postal',0,900,1,0),fade('#paper',0,820,0,1),fade('#sender',0,1050,0,1),

    // Preserve the handwriting of the shared first three lines. Remove only the
    // unquoted lines and reveal the few additional characters in the excerpt.
    track('#quote .remaining',0,490,{maskPosition:'0% 0%'},{maskPosition:'0% 100%'},textEase),
    track('#quote',0,580,quote(7.87,313.55,1),quote(7.87,313.55,.70),textEase),
    track('#quote',70,450,{color:'rgb(19,54,103)'},{color:'rgb(166,166,166)'},textEase),
    track('#quote .second',0,580,y(0),y(-3),textEase),
    track('#quote .third',0,580,y(0),y(-6),textEase),
    fade('#quote .ending',430,140,0,1),
    track('#quote',700,650,quote(7.87,313.55,.70),quote(203.89,222.92,.70),textEase),

    fade('#finished-quote',1350,160,0,1),fade('#reply-postage',1350,280,0,1),fade('#empty',1350,290,0,1),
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
    fade('#initial-actions',0,36,1,0),
    track('#stamp',0,110,{transform:'scale(1)'},{transform:'scale(.92)'}),
    track('#stamp',110,220,{transform:'scale(.92)'},{transform:'scale(.7)'}),fade('#stamp',110,205,1,0),
    track('#new-card',230,490,{width:'175px'},{width:'237px'}),
    track('#reply',230,490,{left:'207px',width:'111px'},{left:'269px',width:'141px'}),
    fade('#new-card .final-skin',230,490,0,1),fade('#reply .final-skin',230,490,0,1),fade('#settled-actions',650,70,0,1)
  ];
  window.postcardMotion={reply,stamp,editAt,endAt,stampEnd:720};
})();
