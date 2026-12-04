(() => {
  const $=id=>document.getElementById(id);
  const motion=window.postcardMotion;
  const stage=window.postcardStage;
  const {scenes,flows}=motion;
  const seconds=ms=>(ms/1000).toFixed(2);
  const summaries={
    reply:'照片和圆戳落定后，右下角摘录快速写出。全文显现后，卡片随键盘上移。',
    magic:'信文边移动边缩小、转灰。图文和圆戳落定后，卡片随键盘上移。',
    stamp:'点击右下角邮戳按钮，Send a card 和 Reply 展宽。两个按钮之间保留 12 pt。'
  };
  function duration(flow){
    return flow.editAt===undefined?seconds(flow.endAt)+' s':seconds(flow.editAt)+' s + '+seconds(flow.endAt-flow.editAt)+' s';
  }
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
  function refreshFacts(){
    const flow=flows[active], spec=scenes[active], p=flow.timings;
    for(const button of buttons)button.querySelector('small').textContent=duration(flows[button.dataset.scene]);
    $('duration').textContent=duration(flow);
    const isReply=active!=='stamp';
    const defaultRules=!isReply||(flow.rules.travelLinked && flow.rules.blendFollowsText!==false && flow.rules.travelCurve===motion.defaultTravelCurve);
    $('restore-speed').disabled=defaultRules&&spec.groups.every(g=>g.parts.every(item=>p[item.key]===item.initial));
    $('keyboard-fact').hidden=$('text-ease').hidden=!isReply;
    $('shape-ease-label').textContent=isReply?'移动曲线':'按钮曲线';
    $('shape-ease').textContent=isReply?'('+motion.travelCurves[flow.rules.travelCurve].points.join(', ')+')':'(0.22, 0.72, 0.20, 1)';
    if(isReply){
      $('keyboard-value').textContent=p.keyboard+' ms · 预览值';
      $('text-label').textContent=active==='reply'?'手写摘录':'文字移动';
      $('text-value').textContent=seconds(p.ink??p.text)+' s';
    }
    $('phases').replaceChildren(...flow.groups.map(group=>makeGroup(active,group)));
    refreshRules(flow);
    clearTimeout(copyTimer);$('copy-params').textContent='复制 JSON';
  }
  function refreshRules(flow){
    const panel=$('speed-groups');
    for(const input of panel.querySelectorAll('[data-rule]'))input.checked=flow.rules[input.dataset.rule];
    const travel=panel.querySelector('.travel-controls');
    if(travel){
      for(const button of travel.querySelectorAll('[data-curve]')){
        button.setAttribute('aria-pressed',String(button.dataset.curve===flow.rules.travelCurve));
      }
      const linked=flow.rules.travelLinked;
      const keys=scenes[active].travelKeys;
      const members=keys.includes('text')?'照片、圆戳和摘录':'照片和圆戳';
      travel.querySelector('.rule-hint').textContent=linked?members+'同起同落，共用移动曲线。':'可分别调节。重新联动时，沿用照片时长。';
      for(const key of keys){
        const row=travel.querySelector('[data-part="'+key+'"]');
        row.hidden=linked&&key!=='photo';
        if(key==='photo'){
          const label=linked?'共同移动时长':'照片缩小与移动';
          row.querySelector('label').textContent=label;
          row.querySelector('input[type=number]').setAttribute('aria-label',linked?label+'（秒）':label+'时长（秒）');
        }
      }
    }
    const blend=panel.querySelector('.blend-controls');
    if(blend){
      const follows=flow.rules.blendFollowsText;
      blend.querySelector('.speed-row').hidden=follows;
      blend.querySelector('.rule-hint').textContent=follows?
        '交叠用时 '+seconds(flow.timings.crossfade)+' s，按摘录移动时长的约 '+Math.round(motion.blendFraction*100)+'% 计算，最短 0.05 s。':
        '交叠时长可单独调节。';
    }
    for(const row of panel.querySelectorAll('[data-part]')){
      const ms=flow.timings[row.dataset.part];
      const range=row.querySelector('input[type=range]');
      range.value=ms;range.setAttribute('aria-valuetext',seconds(ms)+' 秒');
      row.querySelector('input[type=number]').value=seconds(ms);
    }
    const notes=panel.querySelectorAll('.sequence-notes');
    flow.groups.forEach((g,i)=>{
      if(!notes[i])return;
      notes[i].replaceChildren(...g.notes.map(([label,description])=>{
        const item=document.createElement('div');
        const name=document.createElement('dt');name.textContent=label;
        const detail=document.createElement('dd');detail.textContent=description;
        item.append(name,detail);return item;
      }));
    });
  }
  function controlRow(part){
    const row=document.createElement('div');row.className='speed-row';row.dataset.part=part.key;
    const label=document.createElement('label');label.textContent=part.label;
    const range=document.createElement('input');range.type='range';
    range.id='speed-'+active+'-'+part.key;label.htmlFor=range.id;
    range.min=part.min;range.max=part.max;range.step=10;
    const value=document.createElement('span');value.className='speed-value';
    const number=document.createElement('input');number.type='number';number.inputMode='decimal';
    number.min=seconds(part.min);number.max=seconds(part.max);number.step='0.01';
    number.setAttribute('aria-label',part.label+'时长（秒）');
    const unit=document.createElement('span');unit.textContent='s';unit.setAttribute('aria-hidden','true');
    function show(ms){
      range.value=ms;range.setAttribute('aria-valuetext',seconds(ms)+' 秒');
      number.value=seconds(ms);
    }
    function apply(ms){
      const current=flows[active].timings;
      if(!Number.isFinite(ms)){show(current[part.key]);return;}
      motion.configure(active,{...current,[part.key]:ms},flows[active].rules);
      refreshFacts();
    }
    range.oninput=()=>apply(range.valueAsNumber);
    range.onchange=motion.save;
    function commitNumber(){
      const ms=number.valueAsNumber*1000;
      if(Number.isFinite(ms) && ms!==flows[active].timings[part.key]){
        apply(ms);motion.save();
      }else show(flows[active].timings[part.key]);
    }
    number.onchange=commitNumber;
    number.onblur=commitNumber;
    number.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();number.blur();}};
    show(flows[active].timings[part.key]);value.append(number,unit);row.append(label,range,value);
    return row;
  }
  function ruleBox(css,rule,labelText,rows){
    const box=document.createElement('div');box.className='rule-box '+css;
    const label=document.createElement('label');label.className='rule-toggle';
    const input=document.createElement('input');input.type='checkbox';input.dataset.rule=rule;
    const text=document.createElement('span');text.textContent=labelText;
    const hint=document.createElement('p');hint.className='rule-hint';hint.id=active+'-'+rule+'-hint';
    input.setAttribute('aria-describedby',hint.id);
    input.onchange=()=>{
      const flow=flows[active];
      motion.configure(active,flow.timings,{...flow.rules,[rule]:input.checked});
      motion.save();refreshFacts();
    };
    label.append(input,text);box.append(label,hint,...rows);return box;
  }
  function curvePicker(){
    const field=document.createElement('fieldset');field.className='curve-picker';
    const legend=document.createElement('legend');legend.textContent='移动曲线';field.append(legend);
    const options=document.createElement('div');field.append(options);
    for(const [key,curve] of Object.entries(motion.travelCurves)){
      const button=document.createElement('button');button.type='button';button.dataset.curve=key;
      const ns='http://www.w3.org/2000/svg';
      const graph=document.createElementNS(ns,'svg');graph.setAttribute('viewBox','-2 -2 44 24');graph.setAttribute('aria-hidden','true');
      const path=document.createElementNS(ns,'path');
      const [x1,y1,x2,y2]=curve.points;
      path.setAttribute('d','M0 20 C'+[40*x1,20*(1-y1),40*x2,20*(1-y2),40,0].join(' '));graph.append(path);
      button.append(graph,curve.label);
      button.onclick=()=>{
        const flow=flows[active];
        if(flow.rules.travelCurve===key)return;
        motion.configure(active,flow.timings,{...flow.rules,travelCurve:key});
        motion.save();refreshFacts();
      };
      options.append(button);
    }
    return field;
  }
  function renderControls(){
    const groups=scenes[active].groups.map((g,index)=>{
      const details=document.createElement('details');details.className='speed-group';details.open=index===0;
      const title=document.createElement('summary');title.textContent=g.title;details.append(title);
      if(g.key==='reply'){
        const parts=Object.fromEntries(g.parts.map(p=>[p.key,p]));
        const keys=scenes[active].travelKeys;
        const travel=ruleBox('travel-controls','travelLinked','移动时长联动',keys.map(k=>controlRow(parts[k])));
        travel.append(curvePicker());details.append(travel);
        if(parts.crossfade){
          details.append(ruleBox('blend-controls','blendFollowsText','文字交叠跟随摘录时长',[controlRow(parts.crossfade)]));
        }else details.append(controlRow(parts.letter),controlRow(parts.ink));
        details.append(controlRow(parts.footer),controlRow(parts.hold),controlRow(parts.keyboard));
      }else details.append(...g.parts.map(controlRow));
      const notes=document.createElement('dl');notes.className='sequence-notes';notes.setAttribute('aria-label','衔接规则');
      details.append(notes);
      const preview=document.createElement('button');preview.type='button';preview.className='preview-speed';
      preview.textContent=g.key==='stamp'?'预览按钮收起':'预览 '+(g.key==='reply'?'Reply':'Done');
      preview.onclick=()=>{clearCue();stage.preview(active,g.key);};
      details.append(preview);return details;
    });
    $('speed-groups').replaceChildren(...groups);
  }
  $('restore-speed').onclick=()=>{
    motion.configure(active);motion.save();
    refreshFacts();
  };
  function select(key,updateURL=true){
    clearCue();
    if(key===active)return;
    active=key;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.scene===key));
    $('scene-summary').textContent=summaries[key];
    renderControls();refreshFacts();
    if(updateURL && ['http:','https:'].includes(location.protocol)){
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
    const timeline=flows[active];
    const groups=timeline.groups.map((group,i)=>{
      const end=timeline.groups[i+1]?.offset??timeline.endAt;
      const tracks=timeline.tracks.filter(t=>t.start>=group.offset&&t.start<end)
        .map(t=>({...t,start:t.start-group.offset}));
      return {trigger:group.trigger,durationMs:end-group.offset,relationships:group.notes.map(([name,description])=>({name,description})),phases:group.cues,tracks};
    });
    const rules={...timeline.rules};
    if(spec.travelKeys)rules.travelMembers=spec.travelKeys;
    if(active==='magic')rules.blendFraction=motion.blendFraction;
    const json=JSON.stringify({name:spec.name,canvas:{width:430,height:932,unit:'pt'},timeUnit:'ms',timings:timeline.timings,rules,groups},null,2);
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
