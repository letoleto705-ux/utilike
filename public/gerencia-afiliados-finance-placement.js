'use strict';
(function(){
  const target=()=>document.getElementById('admin-panel-politica');
  const move=()=>{const destination=target();const section=document.querySelector('#financePolicy')?.closest('.card');if(destination&&section&&section.parentElement!==destination)destination.append(section)};
  move();
  new MutationObserver(move).observe(document.getElementById('dashboard')||document.body,{childList:true,subtree:true});
})();
