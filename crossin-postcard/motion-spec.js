(() => {
  const ease = [.22,.72,.20,1];
  const linear = [0,0,1,1];
  const move = (selector, from, to, duration, curve = ease) => ({selector,from,to,duration,curve});
  const fade = (selector,a,b,ms) => move(selector,{opacity:a},{opacity:b},ms,linear);
  const phase = (title,start,duration,detail,tracks) => ({title,start,duration,detail,tracks});
  const shift = y => ({transform:'translateY('+y+'px)'});
  const geometry = (left,top,width,height) => ({left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  const turn = (x,y,k,r) => ({transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+k+')'});
  const reply = {
    title:'回信流程',short:'回信流程',image:'liberty.jpg',duration:5800,editAt:2400,doneAt:3400,
    trigger:'点明信片下方的 Reply，或播放完整演示。',
    summary:'照片、圆戳和原文一起移入引用区，键盘随后升起。自动演示留出 1 秒展示回信内容，再从 Done 进入发送预览。',
    phases:[
      phase('原信重排',0,1350,'照片从 382 × 287 收为 182 × 243 pt，圆戳移至照片右上，原文收为右侧节选。',[
        move('#photo',geometry(8,12,382,287),geometry(8,28,182,243),1350),
        move('#circle',{left:'299.6px',top:'332px',transform:'rotate(0deg)'},{left:'143px',top:'16.6px',transform:'rotate(-13.67deg)'},1350),
        move('#quote',geometry(8,311,262,207),geometry(204,222,182,41),1350),
        fade('#full-quote',1,0,1000),fade('#short-quote',0,1,1100),
        fade('#received-print',1,0,180),fade('#surround',1,0,530),fade('#actions',1,0,400),
        fade('#postal',1,0,900),fade('#paper',0,1,820),fade('#sender',0,1,1050)
      ]),
      phase('引用区定格',1350,350,'让原信在新位置停留 350 ms，再带出键盘。',[
        fade('#finished-quote',0,1,160),fade('#reply-postage',0,1,280),fade('#empty',0,1,290)
      ]),
      phase('进入回信编辑',1700,700,'卡片上移 171 pt，键盘与字体栏从下方进入。',[
        move('#card',turn(16,156,1,0),turn(16,-15,1,0),700),
        move('#keyboard',shift(325),shift(0),650),move('#fonts',shift(200),shift(0),630),fade('#fonts',0,1,450),
        fade('#edit-head',0,1,620),fade('#handle',1,0,430)
      ]),
      phase('示例回信',2400,1000,'自动演示在编辑态停留 1 秒。交互原型中，完成时间由输入者决定。',[
        move('#writing',{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)'},970,linear),
        fade('#empty',1,0,110),fade('#enabled-done',0,1,240)
      ]),
      phase('完成，收起键盘',3400,820,'从 Done 起算，卡片先回到画板中央，保留正面阅读状态。',[
        move('#card',turn(16,-15,1,0),turn(15,155,1,0),820),
        move('#keyboard',shift(0),shift(325),450),fade('#fonts',1,0,260),move('#fonts',shift(0),shift(155),400),
        fade('#edit-head',1,0,430),fade('#enabled-done',1,0,450),fade('#done-head',0,1,450),fade('#handle',0,1,420)
      ]),
      phase('进入发送预览',4700,1100,'卡片缩至 90.7%，顺时针转 2°。留出短暂停顿后，发送按钮上移就位。',[
        move('#card',turn(15,155,1,0),turn(44.1,144,.9068,2),1000),fade('#done-head',1,0,400),fade('#preview-head',0,1,400)
      ]),
      phase('发送按钮就位',5170,630,'Send Postcard 上移 110 pt，在 Done 后约 2.4 秒落定。',[
        move('#send-area',shift(110),shift(0),630),fade('#send-area',0,1,320)
      ])
    ]
  };
  const stamp = {
    title:'邮戳按钮收起',short:'邮戳按钮收起',image:'stamp-thumb.webp',duration:720,
    trigger:'点明信片右下角的邮戳，查看三个按钮如何变成两个。',
    summary:'邮戳按钮先按下、淡出。New Postcard 与 Reply 连续展宽，图标和文字保持原尺寸，按钮间距保持 12 pt。',
    phases:[
      phase('邮戳按下',0,110,'邮戳按钮以中心为锚点缩至 92%。',[
        move('#stamp',{transform:'scale(1)'},{transform:'scale(.92)'},110)
      ]),
      phase('邮戳收起',110,220,'邮戳按钮继续缩小并淡出，释放右侧空间。',[
        move('#stamp',{transform:'scale(.92)'},{transform:'scale(.70)'},220),fade('#stamp',1,0,205)
      ]),
      phase('两个按钮展宽',230,490,'New Postcard 从 175 展宽至 237 pt。Reply 的左边缘从 207 移至 269 pt，宽度从 111 增至 141 pt。',[
        move('#new-card',{width:'175px'},{width:'237px'},490),
        move('#reply',{left:'207px',width:'111px'},{left:'269px',width:'141px'},490),
        fade('#new-card .final-skin',0,1,490),fade('#reply .final-skin',0,1,490)
      ])
    ]
  };
  window.postcardMotion={reply,stamp};
})();
