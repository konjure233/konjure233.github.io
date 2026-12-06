/* Scoped to the graph: ordinary scrolling and page gestures elsewhere stay native. */
window.bindAtlasTrackpadZoom = function(viewport, {getSurface, getZoom, setZoom, onInteraction}) {
  let pointer=null, safariActive=false, lastScale=1, lastSafariAt=-Infinity;
  const contacts=new Map(),captures=new Set();
  let touchState=null,panOrigin=null,dragging=false,suppressClickUntil=-Infinity,lastTouchAt=-Infinity;
  const now=()=>performance.now();
  function point(event){
    const rect=viewport.getBoundingClientRect();
    const inside=p=>p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x>=rect.left && p.x<=rect.right && p.y>=rect.top && p.y<=rect.bottom;
    const supplied={x:event.clientX,y:event.clientY};
    return inside(supplied)?supplied:inside(pointer)?pointer:{x:rect.left+viewport.clientLeft+viewport.clientWidth/2,y:rect.top+viewport.clientTop+viewport.clientHeight/2};
  }
  function zoomAt(value,focus,destination=focus){
    const surface=getSurface(),before=surface.getBoundingClientRect();
    if(!(before.width>0 && before.height>0) || !Number.isFinite(value))return;
    const x=Math.max(0,Math.min(1,(focus.x-before.left)/before.width));
    const y=Math.max(0,Math.min(1,(focus.y-before.top)/before.height));
    onInteraction();setZoom(value);
    const after=surface.getBoundingClientRect();
    // Include centering margins and the browser's actual clamped scroll position.
    viewport.scrollLeft+=after.left+x*after.width-destination.x;
    viewport.scrollTop+=after.top+y*after.height-destination.y;
  }
  const prevent=event=>{if(event.cancelable)event.preventDefault();};
  function suppressClick(){suppressClickUntil=now()+500;}
  function capture(id){
    if(!viewport.setPointerCapture || captures.has(id))return;
    try{viewport.setPointerCapture(id);captures.add(id);}catch(_){}
  }
  function release(id){
    if(!captures.delete(id) || !viewport.releasePointerCapture)return;
    try{viewport.releasePointerCapture(id);}catch(_){}
  }
  function sample(){
    const points=[...contacts.values()];
    if(points.length<2)return points.length?{count:1,center:points[0]}:null;
    const [a,b]=points;
    return {count:2,center:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance:Math.hypot(b.x-a.x,b.y-a.y)};
  }
  function rebase(){
    touchState=sample();
    panOrigin=touchState && touchState.count===1
      ?{...touchState.center,left:viewport.scrollLeft,top:viewport.scrollTop}:null;
  }
  function beginTouch(event,id,x,y){
    if(!Number.isFinite(x) || !Number.isFinite(y))return;
    if(!contacts.size){dragging=false;suppressClickUntil=-Infinity;}
    contacts.set(id,{x,y});lastTouchAt=now();rebase();
    if(contacts.size>1){
      dragging=true;suppressClick();prevent(event);onInteraction();
      if(event.pointerId!==undefined)for(const key of contacts.keys())capture(key);
    }
  }
  function moveTouch(event,id,x,y){
    if(!contacts.has(id) || !Number.isFinite(x) || !Number.isFinite(y))return;
    contacts.set(id,{x,y});lastTouchAt=now();
    const next=sample(),previous=touchState;
    if(!next || !previous)return;
    if(next.count===2 && previous.count===2){
      prevent(event);suppressClick();
      if(previous.distance>0 && next.distance>0)zoomAt(getZoom()*next.distance/previous.distance,previous.center,next.center);
      touchState=next;return;
    }
    if(next.count!==previous.count){touchState=next;return;}
    const dx=next.center.x-previous.center.x,dy=next.center.y-previous.center.y;
    // Keep tiny finger motion a tap. Once dragging, keep processing small moves.
    if(!dragging && Math.hypot(dx,dy)<6)return;
    if(!dragging){dragging=true;onInteraction();if(event.pointerId!==undefined)capture(id);}
    prevent(event);suppressClick();
    // Browsers may round scroll offsets to device pixels. Calculate from the
    // drag origin so fractional moves cannot accumulate a rounding drift.
    viewport.scrollLeft=panOrigin.left+panOrigin.x-next.center.x;
    viewport.scrollTop=panOrigin.top+panOrigin.y-next.center.y;
    touchState=next;
  }
  function finishTouch(event,id){
    if(!contacts.has(id))return;
    if(dragging){prevent(event);suppressClick();}
    contacts.delete(id);release(id);lastTouchAt=now();rebase();
    if(!contacts.size)dragging=false;
  }
  function wheel(event){
    if(!event.ctrlKey || !Number.isFinite(event.deltaY) || event.deltaY===0)return;
    if(event.cancelable)event.preventDefault();
    // WebKit can report one pinch through both event families. Apply it once.
    if(contacts.size || now()-lastTouchAt<150 || safariActive || now()-lastSafariAt<150)return;
    const unit=event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1;
    const delta=Math.max(-120,Math.min(120,event.deltaY*unit));
    zoomAt(getZoom()*Math.exp(-delta/100),point(event));
  }
  function start(event){
    if(event.cancelable)event.preventDefault();
    // iOS may send gesture* as well as touch/pointer events for the same fingers.
    if(contacts.size || now()-lastTouchAt<150){safariActive=false;lastSafariAt=now();return;}
    safariActive=true;lastScale=Number.isFinite(event.scale) && event.scale>0?event.scale:1;
    lastSafariAt=now();onInteraction();
  }
  function change(event){
    if(contacts.size || now()-lastTouchAt<150){prevent(event);return;}
    if(!safariActive || !Number.isFinite(event.scale) || event.scale<=0)return;
    if(event.cancelable)event.preventDefault();
    const factor=event.scale/lastScale;lastScale=event.scale;lastSafariAt=now();
    zoomAt(getZoom()*factor,point(event));
  }
  function end(event){
    if(!safariActive)return;
    if(event.cancelable)event.preventDefault();
    safariActive=false;lastScale=1;lastSafariAt=now();
  }
  function reset(){
    if(contacts.size || dragging)suppressClick();
    contacts.clear();for(const id of [...captures])release(id);
    touchState=null;panOrigin=null;dragging=false;safariActive=false;lastScale=1;lastSafariAt=-Infinity;pointer=null;
  }
  if(window.PointerEvent){
    viewport.addEventListener('pointerdown',event=>{
      if(event.pointerType==='touch')beginTouch(event,event.pointerId,event.clientX,event.clientY);
    },{passive:false});
    // Window listeners keep a gesture coherent if a finger leaves the viewport.
    window.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch')moveTouch(event,event.pointerId,event.clientX,event.clientY);
    },{passive:false,capture:true});
    for(const type of ['pointerup','pointercancel'])window.addEventListener(type,event=>{
      if(event.pointerType==='touch')finishTouch(event,event.pointerId);
    },{passive:false,capture:true});
    viewport.addEventListener('lostpointercapture',event=>{
      // Taking capture from the touched SVG node also bubbles its implicit
      // lostpointercapture here. Only our viewport's own capture can end a drag.
      if(event.target!==viewport || !captures.has(event.pointerId))return;
      captures.delete(event.pointerId);finishTouch(event,event.pointerId);
    },{passive:false});
  }else{
    // Older iOS Safari has Touch Events but no Pointer Events. Use one family only.
    viewport.addEventListener('touchstart',event=>{
      for(const touch of event.changedTouches)beginTouch(event,touch.identifier,touch.clientX,touch.clientY);
    },{passive:false});
    window.addEventListener('touchmove',event=>{
      for(const touch of event.changedTouches)moveTouch(event,touch.identifier,touch.clientX,touch.clientY);
    },{passive:false,capture:true});
    for(const type of ['touchend','touchcancel'])window.addEventListener(type,event=>{
      for(const touch of event.changedTouches)finishTouch(event,touch.identifier);
    },{passive:false,capture:true});
  }
  viewport.addEventListener('click',event=>{
    if(now()>=suppressClickUntil)return;
    event.preventDefault();event.stopImmediatePropagation();
  },{capture:true});
  viewport.addEventListener('pointermove',event=>{pointer={x:event.clientX,y:event.clientY};},{passive:true});
  viewport.addEventListener('wheel',wheel,{passive:false});
  viewport.addEventListener('gesturestart',start,{passive:false});
  viewport.addEventListener('gesturechange',change,{passive:false});
  // Finish even if the cursor has left the graph before the fingers lift.
  window.addEventListener('gestureend',end,{passive:false,capture:true});
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
};
