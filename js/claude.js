/* Claude進捗：チェックリストからの進捗計算・使用量の日別の推移・月末の見込み（モバイル・PC共通）*/
const cpAuto=p=>!!(p&&p.items&&p.items.length);
function cpSync(p){if(cpAuto(p))p.pct=Math.round(p.items.filter(i=>i.done).length/p.items.length*100);return p;}
function cpSyncAll(){(S.cps||[]).forEach(cpSync);}
const cpTouch=p=>{p.updated=new Date().toISOString();};
const cpActive=()=>S.cps.filter(p=>p.pct<100);
function cpTitle(){
  const n=S.cps.length,a=cpActive().length;
  if(!n)return '進行中の作業は<br>ありません';
  return a?`${a}つの作業が<br>進んでいます`:'すべての作業が<br>完了しました';
}
function cpAddItem(id,text){const p=S.cps.find(x=>x.id===id);if(!p||!text.trim())return false;(p.items=p.items||[]).push({id:gid(),text:text.trim(),done:false});cpSync(p);cpTouch(p);return true;}
function cpToggleItem(id,iid){const p=S.cps.find(x=>x.id===id),i=p&&(p.items||[]).find(x=>x.id===iid);if(!i)return;i.done=!i.done;cpSync(p);cpTouch(p);}
function cpDelItem(id,iid){const p=S.cps.find(x=>x.id===id);if(!p)return;p.items=(p.items||[]).filter(x=>x.id!==iid);cpSync(p);cpTouch(p);}
const cpUpdLabel=p=>{if(!p.updated)return '';const d=new Date(p.updated);return `${d.getMonth()+1}/${d.getDate()} 更新`;};

/* 使用量：保存のたびに今日の分として記録する（今月の累計を日ごとに残す） */
function recordUsage(){
  S.usage=S.usage||[];const d=dayStr(new Date()),t=S.tokens||{};
  const e=S.usage.find(x=>x.d===d);
  if(e){e.used=t.used||0;e.api=t.apiUsed||0;}else S.usage.push({d,used:t.used||0,api:t.apiUsed||0});
  S.usage.sort((a,b)=>a.d<b.d?-1:1);
  if(S.usage.length>120)S.usage=S.usage.slice(-120);
}
/* 直近days日の「その日に増えた分」。月が変わったら累計は0から数え直す */
function usageDaily(days=14){
  const u=(S.usage||[]).slice().sort((a,b)=>a.d<b.d?-1:1),inc={};
  u.forEach((e,i)=>{
    const p=u[i-1];if(!p){inc[e.d]={t:0,a:0};return;}
    const same=p.d.slice(0,7)===e.d.slice(0,7);
    let t=same?e.used-p.used:e.used,a=same?e.api-p.api:e.api;
    if(t<0)t=e.used;if(a<0)a=e.api;inc[e.d]={t,a};
  });
  const out=[],now=new Date();
  for(let i=days-1;i>=0;i--){const d=new Date(now);d.setDate(now.getDate()-i);const k=dayStr(d),v=inc[k]||{t:0,a:0};out.push({d:k,date:d,t:v.t,a:v.a});}
  return out;
}
function trendSVG(key){
  const d=usageDaily(14),max=Math.max(1,...d.map(x=>x[key])),W=280,H=56,bw=W/14;
  return `<svg viewBox="0 0 ${W} ${H+14}" class="trend-svg" role="img" aria-label="日別の推移">`+d.map((x,i)=>{
    const h=x[key]?Math.max(3,Math.round(x[key]/max*H)):2;
    return `<rect x="${(i*bw+2).toFixed(1)}" y="${H-h}" width="${(bw-4).toFixed(1)}" height="${h}" rx="2" fill="${i===13&&x[key]?'#ffb703':x[key]?'#0077b6':'#caf0f8'}"><title>${x.d}　${x[key].toLocaleString()}</title></rect>`;
  }).join('')+`<text x="0" y="${H+12}" font-size="10" fill="#52627a">${d[0].date.getMonth()+1}/${d[0].date.getDate()}</text><text x="${W}" y="${H+12}" font-size="10" text-anchor="end" fill="#52627a">今日</text></svg>`;
}
/* 今月のペースが続いた場合の、月末の使用量（上限に対する％） */
function usageForecast(){
  const t=S.tokens||{},n=new Date(),dim=new Date(n.getFullYear(),n.getMonth()+1,0).getDate(),day=n.getDate();
  const f=(used,max,label)=>{if(!max||!used)return '';const proj=used/day*dim,over=proj>max;return `<p class="fc">${label}：このペースだと月末に約 <b class="${over?'over':''}">${Math.round(proj/max*100)}%</b>${over?'（上限を超える見込み）':''}</p>`;};
  return f(t.used,t.max,'トークン')+f(t.apiUsed,t.apiMax,'API');
}
function usageTrendHTML(){
  if((S.usage||[]).length<2)return '<p class="mute">使用量を2日以上記録すると、1日ごとの増え方がここに出ます。</p>'+usageForecast();
  const d=usageDaily(14),sum=k=>d.reduce((a,x)=>a+x[k],0),last=S.usage[S.usage.length-1].d.slice(5).replace('-','/');
  return `<div class="trend"><div><small>トークン　1日の増加分（14日間）</small><b>${sum('t').toLocaleString()}</b>${trendSVG('t')}</div><div><small>API　1日の増加分（14日間）</small><b>${sum('a').toLocaleString()}</b>${trendSVG('a')}</div></div>${usageForecast()}<p class="mute">最終記録：${last}</p>`;
}
cpSyncAll();
