'use strict';
const {TODAY,START,END,INITIAL,companies,bank,idsFor,articles,date,shift,weekday,month,span,seed,calculate,changed,flow,payable,paymentLocked,paymentGroups,applyPayments}=CalendarModel;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const names=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const monthNames='Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ');
const days='понедельник вторник среда четверг пятница суббота воскресенье'.split(' ');
const shorts='Пн Вт Ср Чт Пт Сб Вс'.split(' ');
const numeric=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}),decimal=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=(n,unit=false)=> (n<0?'−':'')+ (n%100?decimal:numeric).format(Math.abs(n)/100).replace(/(\d)(?=(\d{3})+(?!\d))/g,'$1\u00a0')+(unit?' ₽':'');
const rub=n=>money(n,true);
const dd=s=>Number(s.slice(8)),mn=s=>Number(s.slice(5,7))-1;
const longDate=(s,incYear=false)=>dd(s)+' '+names[mn(s)]+(incYear?' '+s.slice(0,4):'');
const shortDate=s=>s.slice(8)+'.'+s.slice(5,7);
const bankName=(k)=>bank[k].name+' • '+bank[k].num;
const htmlEncode=s=>String(s??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const e=htmlEncode;
const icon=(n,size=20)=>'<svg class="icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">'+symbols[n]+'</svg>';
const btn=(a,ic,title,cls='',size=19,more='')=>`<button type="button" class="icon-btn ${cls}" data-act="${a}" title="${e(title)}" aria-label="${e(title)}" ${more}>${icon(ic,size)}</button>`;
const tabs=(items,key,extra='')=>`<div class="tabs ${extra}">${items.map(([a,t])=>`<button type="button" data-act="${a}" aria-pressed="${key===a}">${t}</button>`).join('')}</div>`;
const defaults=()=>({org:'mayak',ac:'',day:INITIAL,mode:'month',tab:'docs',data:seed()});
const STORAGE='saby-bu-cashflow-sample-4';
let dayPaymentIds=new Set();
const paymentLabel=t=>t.done?(t.dir==='in'?'Получено':'Оплачено'):t.pending?'На согласовании':t.paymentStatus==='sent'?'Отправлено в банк':t.paymentStatus==='created'?'Платеж создан':t.dir==='out'?'К оплате':'';
let S=defaults();
try{
 const stored=JSON.parse(localStorage.getItem(STORAGE));
 if(stored&&Array.isArray(stored.data)&&stored.day>=START&&stored.day<=END&&idsFor(stored.org,stored.ac).length) S={...S,...stored,data:stored.data.map(t=>t.article==='Прочие выплаты'?{...t,article:'Прочие расходы'}:t)};
}catch{}
let rows=[],selected,scope=[],todayBalances={},hiddenGroups=new Set(),openMoney=true,mini=false,expandedGroup='',toastTimeout,undoSnapshot=null;
const navEntries=[['contacts','ContactRound','Контакты'],['tasks','ListChecks','Задачи'],['allDocs','Files','Документы']];
const moneyLinks=[['banks','Банк'],['requests','Заявки на оплату'],['home','Платежный календарь'],['late','Долги']];
const moreEntries=[['reports','ChartNoAxesCombined','Отчеты'],['companies','Building2','Компании']];
function persist(){
 try {localStorage.setItem(STORAGE,JSON.stringify(S));}catch{}
}
const toast=(text,undo=false)=>{
  clearTimeout(toastTimeout);
  $('#toast').innerHTML=icon('CircleCheck',20)+`<span>${e(text)}</span>`+(undo?'<button data-act="undo">Отменить</button>':'')+btn("hide-toast","X","Закрыть","",17);
  $('#toast').hidden=false;
  toastTimeout=setTimeout(()=>$('#toast').hidden=true,undo?7200:4200);
};
function confirmChange(data,day,text,options={}) {
  undoSnapshot=S;
  S={...S,...options,data,day};persist();closePanel();hiddenGroups.clear();expandedGroup='';render();toast(text,true);
}
const overdue=()=>S.data.filter(t=>!t.done&&scope.includes(t.ac)&&t.due<TODAY).sort((a,b)=>a.due.localeCompare(b.due));
const visibleItems=()=>rows.flatMap(r=>r.docs);
const risk=(r)=>Object.keys(r.balances).filter(k=>r.balances[k]<0).sort((a,b)=>r.balances[a]-r.balances[b])[0];
const firstRisk=()=>rows.find(r=>risk(r)&&r.day>=TODAY);
function sidebar(){
  const collapsed=$('#shell').classList.contains('mini')||matchMedia('(min-width:880px) and (max-width:1140px)').matches&&!$('#shell').classList.contains('wide-nav');
  const navItem=([id,ic,title])=>`<button class="nav-link" data-act="${id}" title="${title}">${icon(ic,21)}<span>${title}</span></button>`;
  $('#sidebar').innerHTML=`
    <div class="brand-row">
      <button class="brand" data-act="home" aria-label="Saby Bu. Календарь"><img src="assets/brand.svg" alt="" width="34" height="38"><strong>saby</strong></button>
      ${btn('nav',collapsed?'ChevronsRight':'ChevronsLeft',collapsed?'Развернуть меню':'Свернуть меню','collapse',19)}
    </div>
    <nav>
      ${navEntries.map(navItem).join('')}
      <button class="nav-link money" title="Деньги" data-act="toggleMoney" aria-expanded="${openMoney}">${icon('RussianRuble',22)}<span>Деньги</span>${icon(openMoney?'ChevronDown':'ChevronRight',16)}</button>
      <div class="nav-sub" ${openMoney?'':'hidden'}>${moneyLinks.map(([id,name])=>`<button data-act="${id}"${id==='home'?' aria-current="page"':''}>${name}</button>`).join('')}</div>
      ${moreEntries.map(navItem).join('')}
    </nav>
    <div class="aside-end">
      ${navItem(['reset','RotateCcw','Сбросить демо'])}
      ${navItem(['help','CircleHelp','Помощь'])}
      <button class="profile" data-act="settings" title="Настройки демонстрации"><span class="avatar">ИК</span><span class="profile-name">Ирина К.</span>${icon('Settings',19)}</button>
    </div>`;
}
function topbar(){
  $('#top').innerHTML=`
    ${btn('nav','Menu','Открыть меню','mobile-toggle',22)}
    <div class="page-title"><h1>Платежный календарь</h1><button data-act="help" class="demo-label" title="О демонстрации">Демо</button></div>
    <div class="filters">
      <button class="top-filter" data-act="org-menu" aria-haspopup="true">${icon('Building2',18)}<span>${companies[S.org]||'Все организации'}</span>${icon('ChevronDown',15)}</button>
      <button class="top-filter" data-act="account-menu" aria-haspopup="true">${icon('Wallet',18)}<span>${S.ac?bankName(S.ac):'Все счета'}</span>${icon('ChevronDown',15)}</button>
    </div>
    <div class="actions">
      <button class="secondary pay-top" data-act="pay-period" title="Массовая оплата за период">К оплате</button>
       <button class="primary add-btn" data-act="add" title="Добавить операцию" aria-label="Добавить операцию">${icon('Plus',21)}<span>Добавить</span></button>
      ${btn('more','EllipsisVertical','Другие действия','',21,'aria-haspopup="true"')}
    </div>`;
}
function rangeText(){
 const a=rows[0].day,b=rows.at(-1).day;
 if(S.mode==='month')return monthNames[mn(S.day)]+' '+S.day.slice(0,4);
 return (mn(a)===mn(b)?dd(a):longDate(a))+'–'+longDate(b);
}
function forecastHead(){
 $('#chart-head').innerHTML=`
   <div class="graph-title"><h2>Прогноз остатка<span class="unit">, ₽</span></h2>
    <div class="legend"><span>Факт</span><span>План</span></div>
   </div>
   <div class="range-tools">
     <button class="today-btn" data-act="today">Сегодня</button>
     <div class="period">
       ${btn('prev','ChevronLeft','Предыдущий период','',19,rows[0].day===START?'disabled':'')}
       <button class="range-btn" data-act="period" aria-haspopup="true">${rangeText()}</button>
       ${btn('next','ChevronRight','Следующий период','',19,rows.at(-1).day===END?'disabled':'')}
     </div>
     ${tabs([['week','Неделя'],['month','Месяц']],S.mode,'range-toggle')}
   </div>`;
}
// Interpolating with monotone tangents keeps the curve within the daily min and max.
function curve(points){
 if(!points.length) return '';
 const slopes=points.slice(1).map((p,i)=>(p.y-points[i].y)/(p.x-points[i].x));
 const tangents=points.map((p,i)=>{
   if(i===0)return slopes[0]||0;
   if(i===points.length-1)return slopes.at(-1)||0;
   const a=slopes[i-1],b=slopes[i];
   return a*b<=0?0:2*a*b/(a+b);
 });
 let path='M'+points[0].x+','+points[0].y;
 for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i],w=(q.x-p.x)/3;
   path+=' C'+(p.x+w)+','+(p.y+w*tangents[i-1])+' '+(q.x-w)+','+(q.y-w*tangents[i])+' '+q.x+','+q.y;
 }
 return path;
}
function axisTitle(n) {
 if(!n)return '0';
 const v=Math.abs(n);
 const mult=v>=1000000000?1e9:v>=1e6?1e6:v>=1000?1000:1;
 return (n<0?'−':'')+numeric.format(v/mult)+(mult===1e9?' млрд':mult===1e6?' млн':mult===1000?' тыс.':'');
}
let chartLayout;
function graph(){
 const wrap=$('#chart'),W=wrap.clientWidth,H=wrap.clientHeight;
 if(!W||!H||!rows.length)return;
 const small=W<600,week=S.mode==='week';
 const l=small?62:76,r=W-(small?15:week?37:23),bot=H-(small?34:38),top=17;
 const values=rows.map(d=>d.close/100);
 let max=Math.max(0,...values),min=Math.min(0,...values);
 if(!min&&!max) max=3000;
 const raw=(max-min)/(H>216?3.9:3.2);
 const pow=10**Math.floor(Math.log10(Math.max(.001,raw)));
 const step=([1,1.5,2,2.5,3,5,6,8,10].find(a=>a*pow>=raw)||10)*pow;
 const hi=Math.max(Math.ceil(max/step)*step,min<0?step*.14:step);
 const lo=min<0?Math.min(min*1.25,-step*.31):0;
 const y=v=>bot-(v-lo)/(hi-lo)*(bot-top);
 const y0=y(0),gap=(r-l)/Math.max(1,rows.length-1);
 const pts=rows.map((d,i)=>({x:l+i*gap,y:y(d.close/100),d}));
 const p=pts.find(a=>a.d.day===S.day)||pts[0];
 const today=pts.find(a=>a.d.day===TODAY);
 const cutoff=today?today.x:rows[0].day>TODAY?0:W;
 const blue='#2587ef',red='#ed5752',ink=p.d.close<0?red:blue;
 const label=rub(p.d.close);
 const lw=Math.max(72,label.length*(small?7:8.2)+25);
 const lx=Math.max(l+1,Math.min(p.x-lw/2,r-lw));
 const gapFlag=p.d.close<0&&p.y>top+(bot-top)*.52;
 const ly=gapFlag?small?1:Math.round(top+(bot-top)*.16):p.y>=40?p.y-39:p.y+13;
 const path=curve(pts);
 let grid='';
 for(let i=Math.ceil(lo/step);i<=Math.floor(hi/step+.00001);i++){
   const value=i*step,Y=y(value);
   grid+=`<line x1="${l}" y1="${Y}" x2="${r}" y2="${Y}" stroke="${i===0?'#c5d0dc':'#e7edf3'}" stroke-width="1"/>
   <text x="${l-13}" y="${Y+4}" text-anchor="end" class="tick y">${axisTitle(value)}</text>`;
 }
 const posCurve=(cut,clip,col,dash=false)=>`<g clip-path="url(#${cut})"><path d="${path}" clip-path="url(#${clip})" stroke="${col}" stroke-width="2.65" fill="none" stroke-linecap="round" ${dash?'stroke-dasharray="6.5 6"':''}/></g>`;
 wrap.innerHTML=`
 <svg class="plot" width="100%" height="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Остаток на конец дня. ${longDate(S.day)} — ${label}">
  <defs>
   <linearGradient id="pos" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#409cff" stop-opacity=".26"/><stop offset="100%" stop-color="#60acff" stop-opacity=".025"/></linearGradient>
   <linearGradient id="neg" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#ff6565" stop-opacity=".09"/><stop offset="100%" stop-color="#ff6969" stop-opacity=".34"/></linearGradient>
   <clipPath id="before"><rect width="${cutoff}" height="${H}"/></clipPath>
   <clipPath id="after"><rect x="${cutoff}" width="${W-cutoff}" height="${H}"/></clipPath>
   <clipPath id="positive"><rect width="${W}" height="${min===0?y0+2:y0}"/></clipPath>
   <clipPath id="negative"><rect y="${min===0?y0+2:y0}" width="${W}" height="${H-y0}"/></clipPath>
  </defs>
  ${grid}
  <path d="${path} L${pts.at(-1).x},${y0} L${l},${y0} Z" clip-path="url(#positive)" fill="url(#pos)"/>
  <path d="${path} L${pts.at(-1).x},${y0} L${l},${y0} Z" clip-path="url(#negative)" fill="url(#neg)"/>
  ${today&&p!==today?`<line x1="${today.x}" x2="${today.x}" y1="${top}" y2="${bot+3}" stroke="#88baff" stroke-dasharray="3 4"/>`:''}
  <line x1="${p.x}" x2="${p.x}" y1="${gapFlag?ly+25:top}" y2="${bot+3}" stroke="${ink}" stroke-opacity=".78" stroke-dasharray="3 4"/>
  ${posCurve('before','positive',blue)}${posCurve('before','negative',red)}
  ${posCurve('after','positive',blue,true)}${posCurve('after','negative',red)}
  ${pts.map((q,i)=>{
    const d=q.d.day,on=p===q,w=weekday(d),isNow=d===TODAY;
    const label=week&&!small?shorts[w]+', '+dd(d):dd(d);
    const skip=!week&&gap<22&&!on&&((isNow&&Math.abs(q.x-p.x)<21)||(!isNow&&(i%Math.ceil(23/gap)!==0||Math.abs(q.x-p.x)<23||(today&&Math.abs(q.x-today.x)<22))));
    const fill=on?(q.d.close<0?'#dd4844':'#147ed9'):isNow?'#0878d7':w>=5?'#a0a9b5':'#687685';
    const width=week&&!small?64:Math.min(gap-2,28);
    return `
    ${on||isNow||week||q.d.close<0?`<circle cx="${q.x}" cy="${q.y}" r="${on?5.7:isNow?4.7:3.7}" stroke="${q.d.close<0?red:blue}" stroke-width="${on?3:2}" fill="${on?'white':(isNow?blue:'white')}"/>`:''}
    ${!skip?`${(on||isNow)&&width>=20?`<rect x="${q.x-width/2}" y="${H-28}" rx="7" width="${width}" height="24" fill="${on?(q.d.close<0?'#ffebea':'#e2f1ff'):'#eaf5ff'}"/>`:''}<text x="${q.x}" y="${H-11}" text-anchor="middle" fill="${fill}" class="tick date" font-weight="${isNow||on?'700':'400'}">${label}</text>`:''}`;
  }).join('')}
  <g class="value-flag"><rect x="${lx}" y="${ly}" width="${lw}" height="28" rx="7" fill="${ink}"/>
   ${p.x>lx+6&&p.x<lx+lw-6?`<path fill="${ink}" d="M${p.x-5},${ly+(ly<p.y?27:1)}h10l-5,${ly<p.y?5:-5}Z"/>`:''}
   <text x="${lx+lw/2}" y="${ly+18.6}" text-anchor="middle" fill="white" class="flag">${label}</text>
  </g>
  <g id="crosshair" visibility="hidden"><line y1="${top}" y2="${bot}" stroke="#98b0c5" stroke-dasharray="3 3"/><circle r="4.5" stroke="#fff" stroke-width="2"/></g>
 </svg>`;
 chartLayout={l,gap,pts};
}
function atPoint(ev){
 const dx=ev.clientX-$('#chart').getBoundingClientRect().left;
 if(dx<chartLayout.l-Math.min(24,chartLayout.gap/2))return null;
 const n=Math.max(0,Math.min(rows.length-1,Math.round((dx-chartLayout.l)/chartLayout.gap)));
 return chartLayout.pts[n];
}
function clearTip(){
 $('#tooltip').hidden=true;$('#crosshair')?.setAttribute('visibility','hidden');
}
function chartTip(ev){
 if(ev.pointerType==='touch'||!chartLayout)return;
 const p=atPoint(ev);
 if(!p||p.d.day===S.day)return clearTip();
 const hair=$('#crosshair'),tip=$('#tooltip'),d=p.d;
 hair.setAttribute('transform','translate('+p.x+' 0)');
 hair.setAttribute('visibility','visible');
 hair.lastElementChild.setAttribute('cy',p.y);hair.lastElementChild.setAttribute('fill',d.close<0?'#ec5a52':'#218cf1');
 tip.innerHTML=`<b>${longDate(d.day)}, ${shorts[weekday(d.day)].toLowerCase()}</b>
 <dl><dt>На начало</dt><dd>${rub(d.open)}</dd><dt>Поступления</dt><dd class="green">${rub(d.incoming)}</dd><dt>Расходы</dt><dd>${rub(d.outgoing)}</dd><dt>Остаток</dt><dd class="${d.close<0?'red':''}">${rub(d.close)}</dd></dl>`;
 tip.hidden=false;
 const rect=$('#chart').getBoundingClientRect(),x=rect.left+p.x;
 tip.style.left=(x+tip.offsetWidth+20>rect.right?x-tip.offsetWidth-15:x+15)+'px';
 tip.style.top=Math.max(4,rect.top+rect.height/2-tip.offsetHeight/2-7)+'px';
}
function daily(keep=false){
 const saved=$('#day-scroll')?.scrollTop||0,n=overdue().length;
 const val=(v,cls='')=>`<span class="num ${cls} ${!v?'dash':''} ${money(v).length>10?'long':''}">${v?money(v):'—'}</span>`;
 
 $('#calendar').innerHTML=`
 <div class="section-head days-title"><h2>Платежи по дням<span class="unit">, ₽</span></h2>
   ${n?`<button data-act="late" class="late">${icon('Clock3',16)} Просрочено <b>${n}</b></button>`:`<button data-act="export" class="link">${icon('Download',16)} Выгрузить</button>`}</div>
 <div class="day-grid cols"><span>Дата</span><span>Поступления</span><span>Расходы</span><span>Остаток</span></div>
 <div id="day-scroll">${rows.map((r,i)=>{
  const w=weekday(r.day),deficit=risk(r),isNow=r.day===TODAY;
  return `<button class="day-grid day-row ${w>=5?'rest':''} ${isNow?'now':''} ${deficit?'risk':''}" data-act="pick" data-day="${r.day}" aria-label="${longDate(r.day)}. Остаток ${rub(r.close)}${deficit?'. Кассовый разрыв':''}" aria-pressed="${S.day===r.day}">
   <span class="date-cell"><span class="short-day">${shortDate(r.day)}</span> <small>${shorts[w].toLowerCase()}</small>${deficit?icon('CircleAlert',16):''}</span>
   ${val(r.incoming,'green')}${val(r.outgoing)}
   <span class="num balance ${r.close<0?'red':''} ${money(r.close).length>10?'long':''}">${money(r.close)}</span>
  </button>`;
 }).join('')}</div>
 <div class="totals day-grid"><span>${S.mode==='week'?'За неделю':'За месяц'}</span><span class="num green">${money(rows.reduce((n,r)=>n+r.incoming,0))}</span><span class="num">${money(rows.reduce((n,r)=>n+r.outgoing,0))}</span><span class="num ${rows.at(-1).close<0?'red':''}">${money(rows.at(-1).close)}</span></div>`;
 const area=$('#day-scroll'),active=$('.day-row[aria-pressed=true]');
 if(!active)return;
 const preferred=active.offsetHeight;
 const visible=Math.max(1,Math.round(area.clientHeight/preferred));
 if(rows.length>=visible)area.style.setProperty('--row',(area.clientHeight/visible)+'px');
 const height=active.getBoundingClientRect().height,offset=rows.indexOf(selected)*height;
 const previous= Math.min(saved,Math.max(0,area.scrollHeight-area.clientHeight));
 if(keep && offset>=previous && offset+height<=previous+area.clientHeight) area.scrollTop=previous;
 else area.scrollTop=Math.max(0,offset-height*Math.floor(visible/2));
}
const categoryIcon=t=>{
 if(t.dir==='transfer')return ['ArrowRightLeft','blue'];
 if(t.dir==='in')return ['FileCheck2','mint'];
 if(t.article===articles.out[1])return ['UsersRound','violet'];
 if(t.article===articles.out[2])return ['Building2','amber'];
 if(t.article===articles.out[3])return ['Landmark','violet'];
 if(t.article===articles.out[4])return ['Truck','amber'];
 return ['FileText','blue'];
};
function transaction(t,mode='main'){
 const incoming=t.dir==='in', internal=t.dir==='transfer'&&!S.ac;
 const [sym,hue]=categoryIcon(t);
 const amt=internal?t.amount:flow(t,scope)||flow(t,[t.ac]);
 const more=mode==='main',draggable=more&&!t.done&&!t.fixed&&!paymentLocked(t)&&!!t.day;
 const sign=internal?'':amt>0?'+':'−';
 const sub=mode==='late'?'Срок '+longDate(t.due)+' · '+t.doc:mode==='search'?(t.day?shortDate(t.day):'Без даты')+' · '+t.doc:t.doc;
 return `<div class="doc-row ${t.done?'done':''}" data-doc="${t.id}" ${draggable?'data-movable="true"':''}>
 ${more&&t.dir==='out'&&!t.done?`<input type="checkbox" class="pay-check" data-pay-day="${e(t.id)}" aria-label="Выбрать ${e(t.payee)}" ${dayPaymentIds.has(t.id)&&payable(t)?'checked':''} ${payable(t)?'':'disabled'}>`:''}
  <button class="doc-main" data-act="open-doc" data-id="${t.id}" title="${e(t.payee)} · ${e(sub)}">
 <span class="token ${hue}">${icon(sym,19)}</span>
 <span class="doc-lines"><span class="doc-title">${e(t.payee||'Без контрагента')}${t.done?icon('CheckCheck',15):''}</span>
 <span class="doc-sub">${e(sub)}${t.split?' · Часть':''}${!t.done&&paymentLabel(t)?` · <span class="pay-status ${t.pending?'pending':t.paymentStatus==='sent'?'green':''}">${paymentLabel(t)}</span>`:''}</span></span>
 <span class="doc-amt num ${amt>0&&!internal?'green':''}">${sign}${money(Math.abs(amt),true)}</span></button>
 ${more?btn('docmenu','Ellipsis','Действия с платежом','doc-dots',19,'data-id="'+t.id+'" aria-haspopup="true"'):''}</div>`;
}
function groupBlock(list,id,label,cls=''){
 if(!list.length)return '';
 const sum=list.reduce((v,t)=>v+t.amount,0),closed=hiddenGroups.has(id);
 const body=()=>{
  if(S.tab==='docs')return list.map(t=>transaction(t)).join('');
  const groups=new Map();
  list.forEach(t=>{if(!groups.has(t.article))groups.set(t.article,[]);groups.get(t.article).push(t)});
  return [...groups].map(([cat,docs])=>{
    const ref=docs[0].id,expanded=expandedGroup===ref;
    return `<button class="article-item" data-act="expand-group" data-id="${ref}" aria-expanded="${expanded}">${icon(expanded?'ChevronDown':'ChevronRight',16)} <span>${e(cat)}</span><b class="${cls}">${rub(docs.reduce((a,t)=>a+t.amount,0))}</b></button>
    ${expanded?docs.map(t=>transaction(t)).join(''):''}`;
  }).join('');
 };
 return `<section class="docs-section"><button class="group" data-act="group" data-id="${id}" aria-expanded="${!closed}">
 ${icon(closed?'ChevronRight':'ChevronDown',17)}<span>${label}</span><small>${list.length}</small><b class="group-sum num ${cls}">${id==='in'?'+':id==='out'?'−':''}${rub(sum)}</b></button>
 ${closed?'':body()}</section>`;
}
function detailView(){
 const r=selected,bad=risk(r),problem=firstRisk(),docs=r.docs;
 const eligible=docs.filter(t=>payable(t)),picked=eligible.filter(t=>dayPaymentIds.has(t.id));
 dayPaymentIds=new Set(picked.map(t=>t.id));
 const sum=picked.reduce((n,t)=>n+t.amount,0);
 const toolbar=eligible.length?`<div class="pay-day-bar"><label><input type="checkbox" class="pay-check" data-pay-all-day aria-label="Выбрать все расходы дня" ${picked.length===eligible.length?'checked':''}> Все к оплате</label><span class="pay-day-total">${picked.length?picked.length+' · '+rub(sum):eligible.length+' доступно'}</span><button class="primary" data-act="pay-day" ${picked.length?'':'disabled'}>Оплатить</button></div>`:'';
 let alert='';
 if(bad){
   alert=`<div class="warning">${icon('TriangleAlert',19)}<span>${r.close<0?'Кассовый разрыв':'Дефицит · '+bank[bad].name} <b>${rub(r.close<0?-r.close:-r.balances[bad])}</b></span><button data-act="fix">Что делать?</button></div>`;
 }else if(problem){
   alert=`<div class="warning other">${icon('TriangleAlert',18)}<span>${longDate(problem.day)} не хватит <b>${rub(-problem.balances[risk(problem)])}</b></span><button data-act="pick" data-day="${problem.day}">Показать</button></div>`;
 }
 const start=`<div class="section-head"><div class="day-heading"><h2>${longDate(r.day)}<span>, ${shorts[weekday(r.day)].toLowerCase()}</span></h2>
 ${btn('prevDay','ChevronLeft','Предыдущий день','',18,r.day===START?'disabled':'')}${btn('nextDay','ChevronRight','Следующий день','',18,r.day===END?'disabled':'')}</div>
 ${tabs([['docs','Документы'],['groups','Статьи']],S.tab,'doc-toggle')}
 ${btn('search','Search','Поиск по документам','search',19)}</div>`;
 let body=groupBlock(docs.filter(t=>flow(t,scope)>0),'in','Поступления','green')+
   groupBlock(docs.filter(t=>flow(t,scope)<0),'out','Расходы')+
   groupBlock(docs.filter(t=>flow(t,scope)===0),'internal','Между счетами');
 if(!body)body=`<div class="empty">${icon('CalendarDays',36)}<b>Нет операций за этот день</b>${r.day>=TODAY?'<button class="link" data-act="add">Добавить операцию</button>':''}</div>`;
 $('#details').innerHTML=start+alert+toolbar+'<div class="doc-list">'+body+'</div>'+
  `<button class="day-foot" data-act="accounts-day" title="Остатки по счетам"><span>На начало <strong class="num ${r.open<0?'red':''}">${rub(r.open)}</strong></span><span>На конец <strong class="num ${r.close<0?'red':''}">${rub(r.close)}</strong></span>${icon('ChevronRight',17)}</button>`;
}
function render(keep=false){
 clearTip();closePop();
 scope=idsFor(S.org,S.ac);
 const [first,last]=span(S.day,S.mode);
 rows=calculate(S.data,first,last,scope);selected=rows.find(r=>r.day===S.day);
 todayBalances=calculate(S.data,TODAY,TODAY,idsFor(''))[0].balances;
 sidebar();topbar();forecastHead();graph();daily(keep);detailView();
}
function pick(day,fromList=false){
 if(!day||day<START||day>END)return;
 if(S.day!==day)dayPaymentIds.clear();S.day=day;hiddenGroups.clear();expandedGroup='';persist();render(fromList);
 if(fromList&&matchMedia('(max-width: 879px)').matches)$('#details').scrollIntoView({behavior:'smooth',block:'start'});
}
