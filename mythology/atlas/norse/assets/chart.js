(() => {
  'use strict';
  const D=window.PANTHEON_DATA, $=id=>document.getElementById(id), viewport=$('viewport'), chart=$('chart');
  const byId=new Map(D.nodes.map(n=>[n.id,n])), byEdge=new Map(D.edges.map(e=>[e.id,e]));
  const maps=new Map([...document.querySelectorAll('.pantheon')].map(el=>[el.dataset.map,el]));
  const detail=document.querySelector('.detail'),detailHome=document.createComment('detail home');
  detail.before(detailHome);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let mode=maps.has('standing-ai')?'standing-ai':(maps.has('medallion-geo')?'medallion-geo':'medallion'),zoom=1,selected=null,activeView='all',expanded=false,printState=null,animations=[];
  const tour={active:false,index:0,playing:false,timer:null,saved:null};
  document.documentElement.classList.add('js');
  try{const saved=localStorage.getItem('norse-mythology-atlas-style');if(maps.has(saved))mode=saved;}catch(_){}
  const svg=()=>maps.get(mode),layout=()=>D.layouts[mode];
  function dockDetail(){
    const floating=expanded || document.body.classList.contains('present');
    if(floating){if(detail.parentElement!==chart)chart.append(detail);}
    else if(detail.parentElement!==detailHome.parentElement)detailHome.after(detail);
    detail.classList.toggle('detail-floating',floating);
    detail.classList.toggle('has-selection',Boolean(selected));
  }
  function renderFeaturedSources(){
    const container=$('featured-sources');container.hidden=!D.featuredSources.length;container.replaceChildren(document.createTextNode('主要参考：'));
    D.featuredSources.forEach((key,index)=>{const source=D.sources[key];if(!source)return;
      if(index)container.append(document.createTextNode(' · '));
      const link=document.createElement('a');link.href=source.url;link.textContent=source.title;
      link.target='_blank';link.rel='noopener noreferrer';container.append(link);
    });
  }
  function stopAnimations(){animations.forEach(({animation,restore})=>{animation.cancel();restore();});animations=[];}
  function clearTimer(){clearTimeout(tour.timer);tour.timer=null;}
  function motionAllowed(){return !reduced.matches && $('tour-motion').checked;}
  function updateMotion(){if(reduced.matches){$('tour-motion').checked=false;$('tour-motion').disabled=true;$('tour-motion').title='已遵循系统的减少动态效果偏好';}else{$('tour-motion').disabled=false;$('tour-motion').title='按讲解顺序显示连线';}stopAnimations();}
  try{$('tour-motion').checked=localStorage.getItem('norse-mythology-atlas-motion')!=='off';}catch(_){}
  updateMotion();reduced.addEventListener('change',updateMotion);
  $('tour-motion').onchange=()=>{stopAnimations();try{localStorage.setItem('norse-mythology-atlas-motion',$('tour-motion').checked?'on':'off');}catch(_){}};
  function filterLayers(){for(const el of maps.values())for(const layer of ['variant','reference'])el.querySelectorAll('[data-layer="'+layer+'"]').forEach(edge=>edge.classList.toggle('layer-off',!$(layer==='variant'?'show-variants':'show-reference').checked));}
  function updateHighlights(){
    let focusNodes=null,focusEdges=null;
    if(selected){const edges=D.edges.filter(e=>e.nodes.includes(selected));focusEdges=new Set(edges.map(e=>e.id));focusNodes=new Set([selected,...edges.flatMap(e=>e.nodes)]);}
    else if(tour.active){const step=D.tour[tour.index];focusEdges=new Set(step.edge_ids);focusNodes=new Set([...step.node_ids,...step.edge_ids.flatMap(id=>byEdge.get(id).nodes)]);}
    for(const map of maps.values()){
      map.querySelectorAll('.node').forEach(el=>{el.classList.toggle('selected',el.dataset.node===selected);el.classList.toggle('tour-focus',Boolean(tour.active && !selected && focusNodes.has(el.dataset.node)));el.classList.toggle('dim',Boolean(focusNodes && !focusNodes.has(el.dataset.node)));el.setAttribute('aria-pressed',String(el.dataset.node===selected));});
      map.querySelectorAll('.edge').forEach(el=>{el.classList.toggle('active',Boolean(focusEdges && focusEdges.has(el.dataset.edge)));el.classList.toggle('dim',Boolean(focusEdges && !focusEdges.has(el.dataset.edge)));});
    }
  }
  function updateMore(node){
    const entry=node && D.externalLinks[node.id],link=$('detail-wiki');
    $('detail-more').hidden=!entry;
    if(!entry){link.removeAttribute('href');link.removeAttribute('aria-label');link.removeAttribute('title');return;}
    link.href=entry.url;
    link.title=entry.title;
    link.setAttribute('aria-label','查看'+node.label+'详情（新标签页）');
  }
  function resetDetail(){
    dockDetail();$('selection-status').textContent='';
    updateMore(null);
    $('detail-title').textContent='沿着连线认识众神';$('detail-en').textContent='选择任意角色';$('detail-description').textContent='点击立绘、圆徽或姓名，查看所有相邻关系、适用传统与出处。';$('detail-art').innerHTML='<span class="detail-symbol" aria-hidden="true">◇</span>';$('detail-relations').replaceChildren();$('detail-sources').replaceChildren();
  }
  function clear(){const previous=selected,restore=detail.classList.contains('detail-floating') && detail.contains(document.activeElement);selected=null;updateHighlights();resetDetail();if(restore && previous)svg().querySelector('[data-node="'+previous+'"]').focus({preventScroll:true});}
  function select(id,scroll=true){
    const n=byId.get(id);if(!n)return;pauseTour();stopAnimations();selected=id;updateHighlights();
    dockDetail();detail.scrollTop=0;
    const edges=D.edges.filter(e=>e.nodes.includes(id)),neighbors=new Set(edges.flatMap(e=>e.nodes));
    $('detail-title').textContent=n.label;$('detail-en').textContent=n.english;$('detail-description').textContent=n.detail;
    updateMore(n);
    $('detail-art').replaceChildren();
    const art=mode.endsWith('-ai')?(n.assetAi||n.asset):mode.endsWith('-geo')?(n.assetGeo||n.asset):n.asset;
    if(art||n.icon){const img=document.createElement('img');img.src=art||n.icon;img.alt=n.label+(art?'形象':'符号');$('detail-art').append(img);}else{const span=document.createElement('span');span.textContent=n.role;$('detail-art').append(span);}
    $('detail-relations').replaceChildren();
    edges.forEach(e=>{const p=document.createElement('p');p.textContent=e.summary||e.description;const small=document.createElement('small');small.textContent=(e.scope||'')+' · '+D.edgeTypes[e.type];p.append(document.createElement('br'),small);$('detail-relations').append(p);});
    [...neighbors].filter(other=>other!==id).forEach(other=>{const b=document.createElement('button');b.type='button';b.textContent='查看 '+byId.get(other).label;b.onclick=()=>{if(tour.active)closeTour(false);view(layout().nodeViews[other]||'all',false);select(other,false);if(detail.classList.contains('detail-floating'))$('clear-selection').focus({preventScroll:true});};$('detail-relations').append(b);});
    if(!edges.length){const p=document.createElement('p');p.textContent='此处保留独立节点，未连接亲属线。';$('detail-relations').append(p);}
    $('detail-sources').replaceChildren();
    const sourceKeys=new Set([...n.sources,...edges.flatMap(e=>e.sources||[])]);
    sourceKeys.forEach(key=>{const s=D.sources[key];if(!s)return;const a=document.createElement('a');a.href=s.url;a.textContent=s.title;a.target='_blank';a.rel='noopener noreferrer';$('detail-sources').append(a);});
    $('selection-status').textContent='已选择'+n.label+'，下方可查看简介、关系与出处。';
    if(scroll && detail.classList.contains('detail-floating'))$('clear-selection').focus({preventScroll:true});
    else if(scroll && matchMedia('(max-width:850px)').matches)detail.scrollIntoView({block:'nearest'});
  }
  for(const map of maps.values())map.querySelectorAll('.node').forEach(el=>{el.onclick=()=>select(el.dataset.node);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(el.dataset.node);}};});
  function fitTourBox(step){
    const cameraIds=new Set([...step.node_ids,...step.edge_ids.flatMap(id=>byEdge.get(id).nodes)]);
    const positions=[...cameraIds].map(id=>layout().positions[id]);
    const round=mode.startsWith('medallion');
    let x1=Math.min(...positions.map(p=>p.x))-190,y1=Math.min(...positions.map(p=>p.y))-(round?180:90);
    let x2=Math.max(...positions.map(p=>p.x))+190,y2=Math.max(...positions.map(p=>p.y))+(round?230:330);
    const minW=900,minH=600;
    if(x2-x1<minW){const c=(x1+x2)/2;x1=c-minW/2;x2=c+minW/2;}
    if(y2-y1<minH){const c=(y1+y2)/2;y1=c-minH/2;y2=c+minH/2;}
    return [Math.max(0,x1),Math.max(0,y1),Math.min(layout().canvas.width,x2)-Math.max(0,x1),Math.min(layout().canvas.height,y2)-Math.max(0,y1)];
  }
  function setZoom(z){
    zoom=Math.max(.5,Math.min(4,z));
    const box=svg().getAttribute('viewBox').trim().split(/\s+/).map(Number);
    const baseWidth=tour.active && box[2]>0 && box[3]>0 && viewport.clientHeight>0
      ?Math.min(viewport.clientWidth,viewport.clientHeight*box[2]/box[3])
      :viewport.clientWidth;
    svg().style.width=(baseWidth*zoom)+'px';$('zoom-value').textContent=Math.round(zoom*100)+'%';
  }
  function applyCamera(resetScroll=false){
    const L=layout(),r=L.regions.find(r=>r.id===activeView);
    const box=tour.active?fitTourBox(D.tour[tour.index]):r?L.viewBoxes[r.id]:[0,0,L.canvas.width,L.canvas.height];
    svg().setAttribute('viewBox',box.join(' '));
    $('view-title').textContent=tour.active?D.tour[tour.index].title:r?r.title:D.meta.title;
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(!tour.active && b.dataset.view===activeView)));
    setZoom(zoom);if(resetScroll){viewport.scrollTop=0;viewport.scrollLeft=0;}
  }
  function setMode(next){if(!maps.has(next))return;stopAnimations();mode=next;
    maps.forEach((el,id)=>{el.toggleAttribute('hidden',id!==mode);el.setAttribute('aria-hidden',String(id!==mode));});
    document.querySelectorAll('[data-map-style]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapStyle===mode)));
    document.querySelectorAll('[data-map-view]').forEach(b=>b.setAttribute('aria-pressed',String(mode.startsWith(b.dataset.mapView))));
    document.querySelectorAll('[data-map-skin]').forEach(b=>b.setAttribute('aria-pressed',String(mode.endsWith(b.dataset.mapSkin))));
    try{localStorage.setItem('norse-mythology-atlas-style',mode);}catch(_){}
    applyCamera(true);updateHighlights();if(selected)select(selected,false);
  }
  function view(id,clearSelected=true){if(tour.active)closeTour(false);activeView=id;zoom=1;if(clearSelected)clear();applyCamera(true);}
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
  document.querySelectorAll('[data-map-style]').forEach(b=>b.onclick=()=>setMode(b.dataset.mapStyle));
  document.querySelectorAll('[data-map-view]').forEach(b=>b.onclick=()=>{const skin=mode.slice(mode.indexOf('-')+1);setMode(b.dataset.mapView+'-'+skin);});
  document.querySelectorAll('[data-map-skin]').forEach(b=>b.onclick=()=>{const view=mode.slice(0,mode.indexOf('-'));const skin=b.dataset.mapSkin;setMode(view+'-'+skin);if(window.atlasTheme)window.atlasTheme.set(skin==='ai'?'dark':'light');});
  $('zoom-in').onclick=()=>setZoom(zoom+.25);$('zoom-out').onclick=()=>setZoom(zoom-.25);$('reset').onclick=()=>view('all');$('clear-selection').onclick=clear;
  new ResizeObserver(()=>setZoom(zoom)).observe(viewport);
  window.bindAtlasTrackpadZoom(viewport,{getSurface:svg,getZoom:()=>zoom,setZoom,onInteraction:pauseTour});
  function drawStep(){
    stopAnimations();if(!motionAllowed())return;
    svg().querySelectorAll('.edge.active:not(.layer-off) path').forEach(path=>{
      const dash=getComputedStyle(path).strokeDasharray;
      if(dash && dash!=='none'){
        const animation=path.animate([{opacity:.15},{opacity:1}],{duration:650,easing:'ease-out'});
        animations.push({animation,restore:()=>{}});return;
      }
      const length=path.getTotalLength();if(!Number.isFinite(length)||length===0)return;
      const previousDash=path.style.strokeDasharray,previousOffset=path.style.strokeDashoffset;
      const restore=()=>{path.style.strokeDasharray=previousDash;path.style.strokeDashoffset=previousOffset;};
      path.style.strokeDasharray=length+' '+length;
      const animation=path.animate([{strokeDashoffset:length},{strokeDashoffset:0}],{duration:900,easing:'ease-out'});
      animation.onfinish=restore;animations.push({animation,restore});
    });
  }
  function updatePlay(){const end=tour.index===D.tour.length-1;$('tour-play').textContent=tour.playing?'暂停导览':end?'重新播放':'播放导览';$('tour-play').setAttribute('aria-pressed',String(tour.playing));}
  function pauseTour(){clearTimer();tour.playing=false;updatePlay();stopAnimations();}
  function schedule(){clearTimer();if(!tour.playing)return;tour.timer=setTimeout(()=>{if(tour.index<D.tour.length-1)showStep(tour.index+1);else pauseTour();},D.tour[tour.index].seconds*1000);}
  function showStep(index){
    stopAnimations();tour.index=Math.max(0,Math.min(D.tour.length-1,index));selected=null;resetDetail();zoom=1;
    const step=D.tour[tour.index];$('tour-text').textContent=step.text;$('tour-step').value=String(tour.index);$('tour-count').textContent=(tour.index+1)+' / '+D.tour.length;
    $('tour-prev').disabled=tour.index===0;$('tour-next').disabled=tour.index===D.tour.length-1;
    if(tour.index===D.tour.length-1){clearTimer();tour.playing=false;}
    updatePlay();updateHighlights();applyCamera(true);drawStep();schedule();
  }
  function openTour(){
    if(tour.active)return;
    tour.saved={activeView,selected,zoom,variants:$('show-variants').checked,reference:$('show-reference').checked};
    tour.active=true;$('story-tour').hidden=false;$('tour-toggle').setAttribute('aria-expanded','true');
    $('show-variants').checked=true;$('show-reference').checked=true;filterLayers();showStep(tour.index);
  }
  function closeTour(restore=true){
    if(!tour.active)return;pauseTour();tour.active=false;$('story-tour').hidden=true;$('tour-toggle').setAttribute('aria-expanded','false');
    const saved=tour.saved;tour.saved=null;
    if(saved){$('show-variants').checked=saved.variants;$('show-reference').checked=saved.reference;filterLayers();if(restore){activeView=saved.activeView;zoom=saved.zoom;selected=saved.selected;}}
    updateHighlights();applyCamera(true);if(restore && selected)select(selected,false);else if(!selected)resetDetail();
  }
  D.tour.forEach((step,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=String(index+1).padStart(2,'0')+' · '+step.title;$('tour-step').append(option);});
  $('tour-toggle').onclick=()=>tour.active?closeTour():openTour();
  $('tour-close').onclick=()=>{closeTour();$('tour-toggle').focus();};
  $('tour-step').onchange=()=>{pauseTour();showStep(Number($('tour-step').value));};
  $('tour-prev').onclick=()=>showStep(tour.index-1);$('tour-next').onclick=()=>showStep(tour.index+1);
  $('tour-play').onclick=()=>{if(tour.playing){pauseTour();return;}if(tour.index===D.tour.length-1)showStep(0);tour.playing=true;updatePlay();schedule();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTour();});
  ['variant','reference'].forEach(layer=>{const input=$(layer==='variant'?'show-variants':'show-reference');input.onchange=()=>{if(tour.active){const checked=input.checked;closeTour(false);input.checked=checked;}filterLayers();};});
  function setExpanded(on){
    expanded=on;document.body.classList.toggle('map-expanded',on);
    dockDetail();
    $('map-fullscreen').setAttribute('aria-pressed',String(on));$('map-fullscreen').setAttribute('aria-label',on?'退出谱系图全屏':'全屏查看谱系图');$('fullscreen-label').textContent=on?'退出全屏':'全屏';$('fullscreen-status').textContent=on?'已进入图谱全屏，按 Escape 或退出全屏按钮返回。':'已退出图谱全屏。';
    if(on){chart.setAttribute('role','dialog');chart.setAttribute('aria-modal','true');chart.setAttribute('aria-label',D.meta.title+'，全屏阅读');}else{chart.removeAttribute('role');chart.removeAttribute('aria-modal');chart.removeAttribute('aria-label');}
    requestAnimationFrame(()=>setZoom(zoom));
  }
  async function enterMapFullscreen(){setExpanded(true);try{if(chart.requestFullscreen && document.fullscreenEnabled)await chart.requestFullscreen();}catch(_){}$('map-fullscreen').focus();}
  async function exitMapFullscreen(){if(document.fullscreenElement===chart){try{await document.exitFullscreen();}catch(_){$('fullscreen-status').textContent='请按 Escape 退出全屏。';return;}}setExpanded(false);$('map-fullscreen').focus();}
  $('map-fullscreen').onclick=()=>expanded?exitMapFullscreen():enterMapFullscreen();
  document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement===chart)setExpanded(true);else if(expanded){setExpanded(false);$('map-fullscreen').focus();}});
  $('present').onclick=()=>{const on=document.body.classList.toggle('present');$('present').setAttribute('aria-pressed',String(on));dockDetail();if(on)$('exit-present').focus();};
  $('exit-present').onclick=()=>{document.body.classList.remove('present');$('present').setAttribute('aria-pressed','false');dockDetail();$('present').focus();};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(selected && detail.classList.contains('detail-floating')){e.preventDefault();clear();return;}if(expanded){e.preventDefault();exitMapFullscreen();return;}if(tour.active){closeTour();$('tour-toggle').focus();return;}document.body.classList.remove('present');$('present').setAttribute('aria-pressed','false');clear();$('present').focus();}
    if(expanded && e.key==='Tab'){
      const focusable=[...chart.querySelectorAll('button,input,select,a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length && !el.disabled);
      const first=focusable[0],last=focusable[focusable.length-1];
      if(!first)return;
      if(!chart.contains(document.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus();return;}
      if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom+.25);}if(e.key==='-'){e.preventDefault();setZoom(zoom-.25);}if(e.key.toLowerCase()==='f'){e.preventDefault();expanded?exitMapFullscreen():enterMapFullscreen();}});
  window.addEventListener('beforeprint',()=>{pauseTour();printState={view:svg().getAttribute('viewBox'),width:svg().style.width,title:$('view-title').textContent,open:document.querySelector('.source-notes').open,present:document.body.classList.contains('present')};document.body.classList.remove('present');const L=layout();svg().setAttribute('viewBox',[0,0,L.canvas.width,L.canvas.height].join(' '));svg().style.width='100%';$('view-title').textContent=D.meta.title;document.querySelector('.source-notes').open=true;});
  window.addEventListener('afterprint',()=>{if(!printState)return;svg().setAttribute('viewBox',printState.view);svg().style.width=printState.width;$('view-title').textContent=printState.title;document.querySelector('.source-notes').open=printState.open;document.body.classList.toggle('present',printState.present);printState=null;});
  $('print').onclick=()=>window.print();
  renderFeaturedSources();setMode(mode);filterLayers();resetDetail();
  if(window.atlasTheme){
    const native=mode.endsWith('-geo')?'light':mode.endsWith('-ai')?'dark':null;
    const current=document.documentElement.dataset.theme;
    if(native&&current&&current!==native)window.atlasTheme.set(native,false);
  }
})();
