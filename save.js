'use strict';
// Збереження файлів на iPhone: системне меню «Поділитися» → «Зберегти у Файли».
window.claude={use:async()=>({save:({filename,data})=>new Promise((ok,no)=>{
 const file=new File([data],filename,{type:data.type||'application/octet-stream'});
 const box=document.createElement('div');
 box.style.cssText='position:fixed;inset:0;z-index:20;background:#0009;display:flex;align-items:flex-end;padding:16px';
 box.innerHTML='<div class="card" style="width:100%;max-width:480px;margin:0 auto"><p></p><button class="full primary">Зберегти або поділитися</button><button class="full">Скасувати</button></div>';
 box.querySelector('p').textContent=filename;
 const [go,cancel]=box.querySelectorAll('button');
 const done=(f,v)=>{box.remove();f(v)};
 cancel.onclick=()=>done(no,new Error('cancel'));
 go.onclick=async()=>{
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});done(ok)}catch(e){done(no,e)}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);done(ok)};
 document.body.append(box)})})};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
