/* TODO・メモ・Claude進捗・トークン／API使用量 */
// ===== TODO =====
function renderTodoPage(){
  const n=new Date();
  const from=new Date(n);from.setDate(from.getDate()-1);
  const to=new Date(n);to.setDate(to.getDate()+30);
  const evs=expand(from,to).sort((a,b)=>pD(a.start)-pD(b.start));
  let curr=null,nxt=null;
  for(const e of evs){const s=pD(e.start),en=pD(e.end);if(s<=n&&en>=n){curr=e;break;}}
  for(const e of evs){if(pD(e.start)>n){nxt=e;break;}}
  window._curr=curr;window._nxt=nxt;
  function evMini(ev){
    if(!ev)return'<div class="sec-empty">予定なし</div>';
    const f=ev.folder&&FOLDERS[ev.folder]?FOLDERS[ev.folder]:null;
    return`<div class="ev-title" style="font-size:12px;color:var(--t1)">${ev.title}</div><div class="ev-time" style="font-size:10px;color:var(--t3);font-family:var(--mono);margin-top:2px">${fmtT(pD(ev.start))} – ${fmtT(pD(ev.end))}</div>`;
  }
  document.getElementById('todo-now-body').innerHTML=evMini(curr);
  document.getElementById('todo-next-body').innerHTML=evMini(nxt);
}
function renderTodoList(){
  const el=document.getElementById('todoList');
  el.innerHTML=S.todos.length?sortTodos(S.todos).map(t=>{const d=dueInfo(t);return `<div class="todo-item">
    <div class="todo-chk${t.done?' chk':''}" onclick="toggleTodo('${t.id}')">${t.done?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20,6 9,17 4,12"/></svg>`:''}</div>
    <div class="todo-tw"><div class="todo-txt${t.done?' done':''}">${esc(t.text)}</div>${t.note?`<div class="todo-note">${esc(t.note)}</div>`:''}</div>
    <label class="due ${d.cls}">${d.label}<input type="date" value="${t.due||''}" onchange="setDue('${t.id}',this.value)"></label>
    <button class="todo-del-btn" onclick="deleteTodo('${t.id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
  </div>`;}).join(''):'<div class="empty">TODOはありません</div>';
  const cl=document.getElementById('claude-todo-body');
  if(cl){
    const active=sortTodos(S.todos).filter(t=>!t.done).slice(0,3);
    cl.innerHTML=active.length?active.map(t=>`<div class="todo-mini-row"><div class="todo-mini-chk"></div><div class="todo-mini-txt">${esc(t.text)}</div></div>`).join(''):'<div class="sec-empty">タスクなし</div>';
  }
}
function addTodo(){
  const txt=document.getElementById('todoInput').value.trim();if(!txt)return;
  S.todos.push({id:gid(),text:txt,note:'',done:false,due:document.getElementById('todoDue').value||''});
  document.getElementById('todoInput').value='';document.getElementById('todoDue').value='';
  save();renderTodoList();
}
function setDue(id,v){const t=S.todos.find(x=>x.id===id);if(t){t.due=v||'';save();renderTodoList();if(curPage==='home')renderHome();}}
function toggleTodo(id){const t=S.todos.find(t=>t.id===id);if(t){t.done=!t.done;save();renderTodoList();}}
function deleteTodo(id){S.todos=S.todos.filter(t=>t.id!==id);save();renderTodoList();}

// ===== MEMO =====
function saveMemo(e){S.memo=document.getElementById('memoText').value;save();const btn=e.target;btn.textContent='✓ 保存済み';setTimeout(()=>btn.textContent='保存',1500);}

// ===== CLAUDE PROGRESS =====
function renderCPList(){
  const el=document.getElementById('claude-cp-list');
  if(!S.cps.length){el.innerHTML='<div class="empty" style="margin-bottom:8px">プロジェクトなし</div>';return;}
  el.innerHTML=S.cps.map(p=>{const its=p.items||[];return `<div class="cp-item">
    <div class="cp-top"><div class="cp-name">${esc(p.name)}${p.pct>=100?'<span class="cp-done">完了</span>':''}</div><div class="cp-pct-lbl">${p.pct}%</div></div>
    <div class="cp-track"><div class="cp-fill" style="width:${p.pct}%"></div></div>
    ${p.note?`<div class="cp-note">${esc(p.note)}</div>`:''}
    ${its.length?`<ul class="cp-items">${its.map(i=>`<li class="${i.done?'done':''}"><i class="cb${i.done?' on':''}" onclick="cpToggle('${p.id}','${i.id}')">${i.done?'<svg class="i"><use href="#ck"/></svg>':''}</i><span>${esc(i.text)}</span><button class="x" onclick="cpItemDel('${p.id}','${i.id}')" aria-label="削除">×</button></li>`).join('')}</ul>`:''}
    <div class="cp-add"><input class="finput" id="cpi-${p.id}" placeholder="${its.length?'項目を追加':'項目を追加すると進捗が自動計算に'}" onkeydown="if(event.key==='Enter')cpItemAdd('${p.id}')"><button onclick="cpItemAdd('${p.id}')" aria-label="追加">＋</button></div>
    <div class="cp-meta"><span>${its.length?`${its.filter(i=>i.done).length} / ${its.length} 完了（自動計算）`:'手入力の進捗'}</span><span>${cpUpdLabel(p)}</span></div>
    <div class="cp-btns"><button class="cp-btn cp-edit" onclick="openEditCP('${p.id}')">編集</button><button class="cp-btn cp-del" onclick="deleteCP('${p.id}')">削除</button></div>
  </div>`;}).join('');
}
function cpAfter(){save();renderCPList();if(curPage==='home')renderHome();}
function cpToggle(id,iid){cpToggleItem(id,iid);cpAfter();}
function cpItemDel(id,iid){cpDelItem(id,iid);cpAfter();}
function cpItemAdd(id){const el=document.getElementById('cpi-'+id);if(el&&cpAddItem(id,el.value)){cpAfter();const n=document.getElementById('cpi-'+id);if(n)n.focus();}}
function cpFormReset(){
  editCPId=null;
  document.getElementById('cpName').value='';document.getElementById('cpPct').value=0;document.getElementById('cpPctLbl').textContent='0';document.getElementById('cpNote').value='';
  document.getElementById('cpPct').disabled=false;document.getElementById('cpAutoNote').style.display='none';
  document.getElementById('cpModalTitle').textContent='プロジェクトを追加';
}
function openNewCP(){cpFormReset();openModal('cpAddModal');}
function saveCP(){
  const name=document.getElementById('cpName').value.trim();if(!name){alert('名前を入力してください');return;}
  const pct=Math.max(0,Math.min(100,parseInt(document.getElementById('cpPct').value)||0));
  const note=document.getElementById('cpNote').value.trim();
  if(editCPId){const p=S.cps.find(p=>p.id===editCPId);if(p){p.name=name;p.note=note;if(!cpAuto(p))p.pct=pct;cpTouch(p);}}
  else S.cps.push({id:gid(),name,pct,note,items:[],updated:new Date().toISOString()});
  cpFormReset();
  save();closeModal('cpAddModal');renderCPList();if(curPage==='home')renderHome();
}
function openEditCP(id){
  const p=S.cps.find(p=>p.id===id);if(!p)return;
  cpFormReset();editCPId=id;
  document.getElementById('cpModalTitle').textContent='プロジェクトを編集';
  document.getElementById('cpName').value=p.name;
  document.getElementById('cpPct').value=p.pct;
  document.getElementById('cpPctLbl').textContent=p.pct;
  document.getElementById('cpNote').value=p.note||'';
  const auto=cpAuto(p);document.getElementById('cpPct').disabled=auto;document.getElementById('cpAutoNote').style.display=auto?'block':'none';
  openModal('cpAddModal');
}
function deleteCP(id){S.cps=S.cps.filter(p=>p.id!==id);save();renderCPList();if(curPage==='home')renderHome();}

// ===== TOKENS =====
function renderTokens(){
  const t=S.tokens;
  document.getElementById('token-val').innerHTML=`${(t.used||0).toLocaleString()}<span>/ ${(t.max||0).toLocaleString()}</span>`;
  document.getElementById('api-val').innerHTML=`${(t.apiUsed||0).toLocaleString()}<span>/ ${(t.apiMax||0).toLocaleString()}</span>`;
  document.getElementById('token-bar').style.width=t.max?Math.min(100,t.used/t.max*100)+'%':'0%';
  document.getElementById('api-bar').style.width=t.apiMax?Math.min(100,t.apiUsed/t.apiMax*100)+'%':'0%';
  const tr=document.getElementById('usageTrend');if(tr)tr.innerHTML=usageTrendHTML();
  // tap to edit
  document.querySelectorAll('.token-card').forEach(c=>c.onclick=()=>{
    document.getElementById('tokenInput').value=t.used||'';
    document.getElementById('apiInput').value=t.apiUsed||'';
    document.getElementById('tokenMax').value=t.max||'';
    document.getElementById('apiMax').value=t.apiMax||'';
    openModal('tokenModal');
  });
}
function saveToken(){
  S.tokens.used=parseInt(document.getElementById('tokenInput').value)||0;
  S.tokens.apiUsed=parseInt(document.getElementById('apiInput').value)||0;
  S.tokens.max=parseInt(document.getElementById('tokenMax').value)||500000;
  S.tokens.apiMax=parseInt(document.getElementById('apiMax').value)||1000;
  recordUsage();save();closeModal('tokenModal');renderTokens();
}
