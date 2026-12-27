// Loaded before hydration in both portals. With a stalled document WebKit can keep the failed resource even on reload.
// An explicit retry refreshes only the missing same-origin immutable files without cookies or request referrer.
// The load check also catches a stylesheet that failed before this inline listener ran.
export const assetRecovery = String.raw`(function(){
 var waiting=false,retrying=false,files=new Set();
 function missing(el){
   try{return !el.sheet||!el.sheet.cssRules.length}
   catch(ignore){return true}
 }
 function notice(){
  if(document.getElementById('mayami-asset-help'))return;
  var styles=Array.from(document.querySelectorAll('link[rel="stylesheet"]')).filter(source);
  var cover=styles.length&&styles.every(missing)&&typeof HTMLDialogElement!=='undefined'?document.createElement('dialog'):null;
  var card=document.createElement('section'),title=document.createElement('strong'),text=document.createElement('span');
  card.id='mayami-asset-help';
  card.setAttribute('role','alert');
  card.style.cssText='position:fixed;z-index:2147483647;bottom:calc(12px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:min(410px,calc(100% - 24px));box-sizing:border-box;background:#211b32;color:white;padding:15px 16px;border-radius:16px;box-shadow:0 6px 28px #0004;font:14px/1.45 system-ui,sans-serif;display:grid;grid-template-columns:auto auto;gap:8px 12px;max-height:90vh;overflow:auto';
  title.style.cssText=text.style.cssText='grid-column:1/-1;color:white;font-size:14px;margin:0';
  title.textContent='No se cargó toda la página';
  function button(label,main){
    var b=document.createElement('button');
    b.type='button';b.textContent=label;
    b.style.cssText='border:1px solid #a896c9;padding:8px 10px;min-height:44px;border-radius:10px;font:600 14px/1.25 system-ui,sans-serif;cursor:pointer;'+(main?'background:#e6dcff;color:#2e1054':'background:transparent;color:white');
    return b;
  }
  var refresh=button('Recargar',true),dismiss=button('Cerrar',false);
  function update(){
    var offline=navigator.onLine===false;
    refresh.disabled=offline||retrying;
    refresh.style.opacity=offline?'0.6':'1';
    text.textContent=offline?'Vuelve a conectarte para recargar.':cover?'Recarga para ver esta página con su diseño completo. Los cambios sin guardar se perderán.':'Al recargar se perderán los cambios sin guardar.';
  }
  update();
  refresh.onclick=async function(){
    if(refresh.disabled||retrying)return;
    retrying=true;refresh.disabled=true;refresh.textContent='Recargando…';dismiss.disabled=true;
    var controller=new AbortController(),timer=setTimeout(function(){controller.abort()},3500);
    try{
      await Promise.allSettled(Array.from(files,function(url){
        return fetch(url,{cache:'reload',mode:'same-origin',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal})
          .then(function(r){if(r.ok)return r.arrayBuffer()});
      }));
    }finally{
      clearTimeout(timer);
      if(navigator.onLine!==false)location.reload();
      else{retrying=false;refresh.textContent='Recargar';dismiss.disabled=false;update()}
    }
  };
  dismiss.onclick=function(){
    window.removeEventListener('online',update);window.removeEventListener('offline',update);
    if(cover){cover.close();cover.remove()}
    card.remove();waiting=false;
  };
  window.addEventListener('online',update);window.addEventListener('offline',update);
  if(cover){
    var dark=window.matchMedia('(prefers-color-scheme: dark)').matches,mark=document.createElement('img');
    mark.src='/brand/mayami-v3/MAYAMI_Logotipo_'+(dark?'Blanco':'Violeta')+'.svg';mark.alt='MAYAMI';
    mark.style.cssText='display:block;width:120px;height:23px;margin:0 auto 18px;object-fit:contain;font-weight:800';
    cover.style.cssText='position:fixed;inset:0;margin:0;border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;overflow:auto;display:grid;place-items:center;background:'+(dark?'#111018':'#f8f7fc');
    cover.setAttribute('aria-labelledby',title.id='mayami-help-title');
    cover.oncancel=function(e){e.preventDefault();if(!retrying)dismiss.onclick()};
    card.style.cssText='font:15px/1.5 system-ui,sans-serif;display:grid;gap:12px;text-align:center;margin:20px auto;width:min(390px,calc(100% - 32px));padding:28px 20px 18px;box-sizing:border-box;border-radius:24px;background:'+(dark?'#211d30':'white')+';color:'+(dark?'white':'#211830')+';box-shadow:0 5px 35px #3017620b';
    title.style.cssText='font-size:22px;line-height:1.2;letter-spacing:-.6px;text-wrap:balance';
    text.style.cssText='opacity:.83;margin-bottom:8px';
    dismiss.textContent='Ver sin estilos';dismiss.style.cssText='background:transparent;min-height:44px;font:inherit;border:0;cursor:pointer;color:inherit';
    refresh.style.background='#622add';refresh.style.color='white';refresh.style.minHeight='48px';
    card.append(mark,title,text,refresh,dismiss);cover.append(card);document.body.append(cover);cover.showModal();
  }else{
    card.append(title,text,dismiss,refresh);
    document.body.append(card);
  }
 }
 function source(el){
  if(!el)return;
  var src=el.tagName==='SCRIPT'?el.src:el.tagName==='LINK'&&el.rel==='stylesheet'?el.href:'';
  if(!src)return;
  try{
    var url=new URL(src,location.href);
    if(url.origin!==location.origin||!/^\/_next\/static\/chunks\/[\w.-]+\.(js|css)$/.test(url.pathname))return;
    if(url.search||url.hash||url.username||url.password)return;
    return url.href;
  }catch(ignore){return}
 }
 function failed(e){
  var url=source(e.target);
  if(!url)return;
  if(files.size<32)files.add(url);
  if(waiting)return;
  waiting=true;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',notice,{once:true});
  else notice();
 }
 window.addEventListener('error',failed,true);
 window.addEventListener('load',function(){
   document.querySelectorAll('link[rel="stylesheet"]').forEach(function(el){
     if(!source(el))return;
     if(missing(el))failed({target:el});
   });
 },{once:true});
})();`;
