const dock=document.getElementById('aliParentDock');
const slider=document.getElementById('aliParentSlider');
const panels=[
  {panel:document.getElementById('painel-integracao-aliexpress'),frame:document.getElementById('aliIntegrationFrame')},
  {panel:document.getElementById('painel-reprecificacao-aliexpress'),frame:document.getElementById('aliRepricingFrame')}
];
const active=()=>panels.find(({panel})=>!panel.hidden && !panel.closest('#painel-fornecedores').hidden);
function send(frame,action,value){
  frame?.contentWindow?.postMessage({type:'utilike:ali-scroll-command',action,value},location.origin);
}
function sync(){
  const entry=active();
  const state=entry?.state;
  dock.hidden=!(state?.visible && state.max>=2);
  if(dock.hidden)return;
  slider.value=Math.round(state.left/state.max*1000);
  slider.setAttribute('aria-valuetext',Math.round(Number(slider.value)/10)+'% da rolagem horizontal');
}
for(const entry of panels){
  entry.frame.addEventListener('load',()=>{entry.state=null;sync();send(entry.frame,'status');});
  new MutationObserver(()=>{sync();if(entry===active())send(entry.frame,'status');})
    .observe(entry.panel,{attributes:true,attributeFilter:['hidden']});
}
new MutationObserver(sync).observe(document.getElementById('painel-fornecedores'),{attributes:true,attributeFilter:['hidden']});
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.data?.type!=='utilike:ali-scroll-state')return;
  const entry=panels.find(({frame})=>event.source===frame.contentWindow);
  if(!entry)return;
  const {left,max,visible}=event.data;
  if(!Number.isFinite(left)||!Number.isFinite(max))return;
  entry.state={left,max,visible};
  send(entry.frame,'mounted');
  sync();
});
slider.oninput=()=>send(active()?.frame,'ratio',Number(slider.value)/1000);
document.getElementById('aliParentLeft').onclick=()=>send(active()?.frame,'step',-1);
document.getElementById('aliParentRight').onclick=()=>send(active()?.frame,'step',1);
