/* ホーム画面に追加（PWA）：サービスワーカーの登録と、追加のしかたの案内（モバイル・PC共通）*/
(function(){
  const ok=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
  if('serviceWorker' in navigator&&ok)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
  window._pwaEvt=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window._pwaEvt=e;});
  window.addEventListener('appinstalled',()=>{window._pwaEvt=null;pwaHide();});
})();
const isStandalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
function pwaHide(){document.querySelectorAll('.pwa-item').forEach(e=>e.style.display='none');}
function installApp(){
  const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let body;
  if(window._pwaEvt)body='<p style="margin-bottom:6px">ボタンを押すと、このアプリを端末に追加できます。</p><div class="btn-row"><button class="btn btn-prim" onclick="pwaPrompt()">ホーム画面に追加する</button></div>';
  else if(ios)body='<ol class="steps"><li>Safariでこのページを開きます（Chromeなどで開いている場合は、Safariで開き直します）。</li><li>画面下の共有ボタン（四角から上向きの矢印）を押します。</li><li>「ホーム画面に追加」を選びます。</li><li>右上の「追加」を押すと完了です。</li></ol>';
  else body='<ol class="steps"><li>ブラウザのメニュー（⋮）を開きます。</li><li>「ホーム画面に追加」または「アプリをインストール」を選びます。</li><li>「追加」を押すと完了です。</li></ol><p class="mute" style="margin-top:8px">項目が出ないときは、ページを開き直してからもう一度お試しください。</p>';
  const title='ホーム画面に追加';
  if(typeof dlg==='function')dlg(title,body);
  else{document.getElementById('folderModalTitle').textContent=title;document.getElementById('folderModalBody').innerHTML=body;openModal('folderModal');}
}
async function pwaPrompt(){
  const e=window._pwaEvt;if(!e)return;
  e.prompt();try{await e.userChoice;}catch(x){}
  window._pwaEvt=null;closeModal(typeof dlg==='function'?'dlg':'folderModal');
}
if(isStandalone())pwaHide();
