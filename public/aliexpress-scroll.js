export function bindAliScroll({viewport,slider,dock,left,right,enabled=()=>true}) {
  const maximum=()=>Math.max(0,viewport.scrollWidth-viewport.clientWidth);
  const embedded=window.parent!==window;
  let dockInParent=false;
  function sync() {
    const max=maximum();
    const visible=enabled()&&max>=2;
    dock.hidden=!visible||dockInParent;
    slider.value=max?Math.round(viewport.scrollLeft/max*1000):0;
    slider.setAttribute('aria-valuetext',Math.round(Number(slider.value)/10)+'% da rolagem horizontal');
    if(embedded)window.parent.postMessage({type:'utilike:ali-scroll-state',visible,max,left:viewport.scrollLeft},location.origin);
  }
  viewport.addEventListener('scroll',sync,{passive:true});
  const setRatio=ratio=>{viewport.scrollLeft=maximum()*Math.max(0,Math.min(1,ratio));};
  slider.oninput=()=>setRatio(Number(slider.value)/1000);
  const step=direction=>{viewport.scrollLeft+=direction*Math.max(110,viewport.clientWidth*.65);};
  left.onclick=()=>step(-1);
  right.onclick=()=>step(1);
  if(embedded)window.addEventListener('message',event=>{
    if(event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='utilike:ali-scroll-command')return;
    const {action,value}=event.data;
    if(action==='mounted'){if(!dockInParent){dockInParent=true;sync();}return;}
    if(action==='status')sync();
    if(action==='ratio'&&Number.isFinite(value))setRatio(value);
    if(action==='step')step(value===-1?-1:1);
  });
  const observer=new ResizeObserver(sync);
  observer.observe(viewport);
  observer.observe(viewport.querySelector('table'));
  sync();
  return sync;
}
