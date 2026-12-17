'use strict';
const modal=$('#modal'),pop=$('#pop');
let currentForm=null,popTarget;
const itemById=id=>S.data.find(t=>t.id===id);
const newId=()=>('p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7));
const afterToday=day=>!day||day<TODAY?TODAY:day;
const choose=(value,label,current)=>`<option value="${e(value)}"${value===current?' selected':''}>${e(label)}</option>`;
const menuOpt=(act,label,img='',value='',active=false,sub='')=>`<button data-act="${act}" data-id="${value}" class="pop-entry ${active?'chosen':''}">${img?icon(img,18):''}<span>${e(label)}${sub?`<small>${e(sub)}</small>`:''}</span>${active?icon('Check',18):''}</button>`;
const accordionLink=(act,ic,title,sub,extra='',id='')=>`<button class="report-row" data-act="${act}" data-id="${id}">${icon(ic,19)}<span><b>${e(title)}</b>${sub?`<small>${e(sub)}</small>`:''}</span>${extra}${icon('ChevronRight',16)}</button>`;
function closePop(){
 pop.hidden=true;
 if(popTarget){popTarget.classList.remove('active');popTarget.setAttribute('aria-expanded','false');popTarget=null}
}
function openPop(el,content){
 if(el===popTarget){closePop();return}
 clearTip();closePop();popTarget=el;
 el.classList.add('active');el.setAttribute('aria-expanded','true');
 pop.innerHTML=content;pop.hidden=false;
 const rect=el.getBoundingClientRect();
 pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,rect.right-pop.offsetWidth))+'px';
 pop.style.top=Math.max(6,Math.min(innerHeight-pop.offsetHeight-8,rect.bottom+pop.offsetHeight+10>innerHeight?rect.top-pop.offsetHeight-5:rect.bottom+5))+'px';
}
function showPanel(title,content,foot='',compact=false){
 clearTip();closePop();currentForm=null;
 modal.className=compact?'compact':'drawer';
 modal.innerHTML=`<div class="panel-top"><h2 id="modalHeading">${e(title)}</h2>${btn('close','X','Закрыть','',22,'autofocus')}</div>
  <div class="panel-body">${content}</div>
  ${foot?`<div class="panel-foot">${foot}</div>`:''}`;
 modal.setAttribute('aria-labelledby','modalHeading');
 if(!modal.open)modal.showModal();
 modal.querySelector('[autofocus]')?.focus({preventScroll:true});
}
function closePanel(){if(modal.open)modal.close();currentForm=null}
const panelInfo=(text,cls='')=>`<div class="callout ${cls}">${icon(cls==='warn'?'TriangleAlert':cls==='ok'?'CircleCheck':'Info',19)}<div>${text}</div></div>`;
const xbtn='<button type="button" class="secondary" data-act="close">Отмена</button>';
const primary=(a,t,attr='')=>`<button type="button" class="primary" data-act="${a}" ${attr}>${t}</button>`;
const field=(text,ctrl,extra='')=>`<label class="field ${extra}"><span>${text}</span>${ctrl}</label>`;
const amtInput=val=>`<div class="cash-input"><input inputmode="decimal" autocomplete="off" name="amt" value="${val?money(val):''}" placeholder="0" maxlength="18" required><span>₽</span></div>`;
const dayInput=(day,readonly=false)=>`<div class="date-wrap"><span>${shortDate(day)}.${day.slice(0,4)}</span>${icon('CalendarDays',18)}<input type="date" name="day" min="${TODAY}" max="${END}" value="${day}" ${readonly?'disabled':''} required></div>`;
const accountSelect=(ac,org='',name='ac',except='')=>`<select name="${name}" required>${idsFor(org).filter(k=>k!==except).map(k=>choose(k,bankName(k)+(org?'':' · '+companies[bank[k].org]),ac)).join('')}</select>`;
function readAmount(v){
 const str=v.replace(/[\s\u00a0\u202f]/g,'').replace(',','.');
 if(!/^\d{1,10}(\.\d{1,2})?$/.test(str))return NaN;
 return Math.round(Number(str)*100);
}
function formatInput(ev){
 if(ev.target.name==='amt'){
  const n=readAmount(ev.target.value);if(n>0)ev.target.value=money(n);
 }
}
function drawPreview(items,days,ac){
 const ids=idsFor(bank[ac].org);
 const one=(list,d)=>calculate(list,d,d,ids)[0];
 const compare=[...new Set(days.filter(Boolean))].sort().map(day=>{
  const before=one(S.data,day),after=one(items,day);
  return `<div class="preview-row"><b>${longDate(day)}</b><span class="${before.close<0?'red':''}">${rub(before.close)}</span><strong class="${after.close<0?'red':after.close>before.close?'green':''}">${rub(after.close)}</strong></div>`;
 }).join('');
 const start=days.filter(Boolean).sort()[0];
 const plus=shift(days.filter(Boolean).sort().at(-1),7);
 const last=[END,plus].sort()[0];
 const check=calculate(items,start,last,ids).find(r=>risk(r));
 const bankWarning=check?panelInfo(`${longDate(check.day)} на счете «${bankName(risk(check))}» не хватит <b>${rub(-check.balances[risk(check)])}</b>.`,'warn'):'';
 return `<div class="preview"><h3>Остаток на конец дня</h3><div class="preview-row label"><span>${companies[bank[ac].org]}</span><span>Сейчас</span><span>По плану</span></div>${compare}</div>${bankWarning}`;
}
function attachForm(read){
 const form=$('#editor'),preview=$('#preview'),save=$('[data-act="save"]');let valid;
 const update=()=>{
   const day=form.elements.day.value;
   form.querySelector('.date-wrap span').textContent=day?shortDate(day)+'.'+day.slice(0,4):'Выберите дату';
   const result=read(form.elements);valid=null;
   if(result.error){preview.innerHTML=result.error==='empty'?'':panelInfo(e(result.error),'warn'); save.disabled=true;return}
   valid=result;
   preview.innerHTML=(result.warning?panelInfo(e(result.warning),'warn'):'')+(result.text||'')+drawPreview(result.items,result.days,result.ac);
   save.disabled=false;
 };
 currentForm=()=>{
   update();
   if(!form.reportValidity()||!valid)return;
   confirmChange(valid.items,valid.selected,valid.msg,valid.options);
 };
 form.addEventListener('submit',ev=>{ev.preventDefault();currentForm()});
 form.addEventListener('input',update);form.addEventListener('change',update);
 form.addEventListener('focusout',formatInput);update();
}
function showReadOnly(t){
 const [ic,hue]=categoryIcon(t);
 showPanel(t.dir==='in'?'Поступление':'Расход',`
 <div class="identity"><span class="token ${hue}">${icon(ic,22)}</span><span><b>${e(t.payee)}</b><small>${e(t.doc)}</small></span></div>
 <div class="hero-amount ${t.dir==='in'?'green':''}">${t.dir==='in'?'+':'−'}${rub(t.amount)}</div>
 <dl class="facts"><dt>Статус</dt><dd class="green">${t.dir==='in'?'Получено':'Оплачено'}</dd>
 <dt>Дата операции</dt><dd>${longDate(t.day,true)}</dd><dt>Организация</dt><dd>${companies[bank[t.ac].org]}</dd><dt>Счет</dt><dd>${bankName(t.ac)}</dd><dt>Статья</dt><dd>${e(t.article)}</dd>
 <dt>Срок по документу</dt><dd>${longDate(t.due,true)}</dd></dl>
 ${panelInfo('Операция учтена в остатке по выписке. Перенести можно только плановую операцию.')}`,primary('view-day','Показать день','data-day="'+t.day+'"'));
}
function openEntry(id='',kind='out',settings={}){
 const t=id?itemById(id):null;
 if(t?.done)return showReadOnly(t);
 if(t&&paymentLocked(t))return showPaymentOrder(t);
 const dir=t?.dir||kind,transfer=dir==='transfer',incoming=dir==='in';
 if(transfer&&(S.org==='line'||S.ac==='alfa')&&!t&&!settings.from){
   return showPanel('Перевод между счетами',panelInfo('У ООО «Линия» в демо один счет. Чтобы проверить перевод между своими счетами, выберите ООО «Маяк».'),xbtn+primary('switch-mayak','Выбрать ООО «Маяк»'));
 }
 const ac=settings.from||t?.ac||scope.find(k=>!transfer||idsFor(bank[k].org).length>1)||'sber';
 const org=bank[ac].org;
 const dt=settings.day||afterToday(t?.day||S.day);
 const payee=t?.payee||'', title=t?(transfer?'Перевод':incoming?'Плановое поступление':'Плановый расход'):'Новая операция';
 const entryId=t?.id||newId(), defaultsAmt=t?.amount||settings.amount;
 const picker= !t?tabs([['new-out','Расход'],['new-in','Поступление'],['new-transfer','Перевод']],'new-'+dir,'editor-tabs'):'';
 const meta=t?`<div class="source"><span>${icon('FileText',18)} ${e(t.doc)}</span>${t.pending?'<span class="pending">На согласовании</span>':t.fixed?'<span>Обязательный расход</span>':''}</div>
 ${!transfer&&t.due?`<p class="hint">Срок по документу — ${longDate(t.due,true)}</p>`:''}`:'';
 let body;
 if(transfer){
  body=field('Со счета',accountSelect(ac,org))+field('На счет',accountSelect(t?.to||settings.to,org,'target',ac))+`<p class="hint">${companies[org]} · Перевод внутри организации не меняет общий остаток.</p>`;
 }else{
  body=field(incoming?'Плательщик или название':'Получатель или название',`<input name="payee" autocomplete="off" maxlength="80" placeholder="Можно указать позже" value="${e(payee)}">`)+field('Статья движения денег',`<select name="article">${articles[dir].map(a=>choose(a,a,t?.article)).join('')}</select>`)+field('Расчетный счет',accountSelect(ac,t?org:S.org));
 }
 const note=t?.note||'';
 showPanel(title,`${picker}${meta}<form id="editor">${body}
  <div class="two">${field('Сумма',amtInput(defaultsAmt))}${field('Плановая дата',dayInput(dt,t?.fixed))}</div>
  ${t?.fixed?'<p class="hint">Дата обязательного расхода закреплена.</p>':''}
  ${!transfer?field('Комментарий',`<textarea name="note" rows="2" maxlength="280" placeholder="Назначение платежа">${e(note)}</textarea>`):''}
  ${t&&!t.fixed&&t.day?`<button type="button" data-act="move" class="split-link" data-id="${id}">${icon('CalendarClock',19)} Перенести целиком или частично</button>`:''}
  <div id="preview"></div></form>`,
  (t?.manual?btn('delete','Trash2','Удалить операцию','delete red',19,'data-id="'+id+'"'):'')+xbtn+primary('save',t?'Сохранить':'Добавить в план'));
 if(transfer){
   $('[name="ac"]').oninput=ev=>{
      $('#editor [name="target"]').innerHTML=idsFor(org).filter(k=>k!==ev.target.value).map(k=>choose(k,bankName(k),k)).join('');
   };
 }
 attachForm(f=>{
   const amount=readAmount(f.amt.value),day=f.day.value,account=f.ac.value;
   if(!f.amt.value)return {error:'empty'};
   if(!amount||amount<=0)return {error:'Введите сумму больше нуля. Допустимо до двух знаков после запятой.'};
   if(day<TODAY||day>END)return {error:'Выберите дату с 17 декабря 2026 года по 31 марта 2027 года.'};
   const to=f.target?.value;
   if(transfer&&(!to||to===account||bank[to].org!==bank[account].org))return {error:'Для перевода нужны два разных счета одной организации.'};
   const obj={...(t||{id:entryId,manual:true,done:false,doc:'Внесено вручную',due:day}),day,ac:account,dir,amount,
    payee:transfer?bank[account].name+' · '+bank[to].name:(f.payee.value.trim()||'Без контрагента'),article:transfer?articles.transfer[0]:f.article.value,note:f.note?.value.trim()||'',to};
   const items=t?changed(S.data,t.id,obj):S.data.concat(obj);
   const options={};
   if(S.org&&bank[account].org!==S.org) options.org=bank[account].org;
   if(S.ac&&S.ac!==account)options.ac=transfer?'':account;
   const warning=t?.due&&day>t.due&&!t.manual?'Дата позже срока по документу. Исходный срок сохранится.':'';
   let text='';
   if(transfer||t&&t.ac!==account){
    const bal=calculate(items,day,day,idsFor(bank[account].org))[0].balances;
    text=`<div class="preview"><h3>Остатки по счетам на ${longDate(day)}</h3>${Object.entries(bal).map(([k,b])=>`<div class="fin-line"><span>${bankName(k)}</span><b class="${b<0?'red':''}">${rub(b)}</b></div>`).join('')}</div>`;
   }
   return {items,ac:account,days:[t?.day,day],warning,text,selected:day,options,msg:t?'План обновлен':transfer?'Перевод добавлен в план':'Операция добавлена'};
 });
 if(!t&&!defaultsAmt)setTimeout(()=>$('#editor [name="amt"]')?.focus(),50);
}
function suggestMove(t,amount){
 const org=bank[t.ac].org;
 let first=shift(t.day,1);
 for(let d=first;d<=END&&d<=shift(first,30);d=shift(d,1)){
  const proposal=changed(S.data,t.id,{day:d},amount);
  const target=calculate(proposal,d,d,idsFor(org))[0];
  if(target.balances[t.ac]>=0&&(!t.due||d<=t.due))return d;
 }
 return first>END?shift(END,-1):first;
}
function movePanel(id,part=0,target='',reason=false){
 const t=itemById(id);if(!t||t.done||t.fixed||paymentLocked(t))return;
 if(!t.day)return openEntry(t.id);
 const full=part<=0||part>=t.amount,defaultPart=full?Math.floor(t.amount/2):part;
 const when=target||suggestMove(t,full?t.amount:part),nextId=newId(),receipt=t.dir==='in';
 const bad=reason?risk(selected):'';
 const label=receipt?'поступление':t.dir==='transfer'?'перевод':'платеж';
 const issue=reason?`<div class="gap-head"><small>${longDate(selected.day)} · ${bankName(bad)}</small><b>Не хватает ${rub(-selected.balances[bad])}</b></div>`:'';
 const others=reason?selected.docs.filter(a=>a.ac===bad&&a.dir==='out'&&!a.fixed&&!a.done&&!paymentLocked(a)):[];
 const alternative=others.length>1?field('Платеж для переноса',`<select id="alternative">${others.map(a=>choose(a.id,a.payee+' · '+rub(a.amount),id)).join('')}</select>`):'';
 showPanel(reason?'Как устранить разрыв':'Перенести '+label,`${issue}${alternative}
 <div class="identity"><span class="token blue">${icon('FileText',21)}</span><span><b>${e(t.payee)}</b><small>${e(t.doc)}</small></span><b class="num">${rub(t.amount)}</b></div>
 <p class="hint">В плане на ${longDate(t.day)}${!t.manual?' · Срок по документу до '+longDate(t.due):''}</p>
 ${t.note?`<p class="purpose">${e(t.note)}</p>`:''}
 <form id="editor">
  <div class="option-box">
   <label><input type="radio" name="size" value="part" ${!full?'checked':''} ${t.amount<2?'disabled':''}>Перенести часть</label>
   <label><input type="radio" name="size" value="full" ${full?'checked':''}>Всю сумму</label>
  </div>
  <div class="two">${field('Сумма переноса',amtInput(full?t.amount:part))}${field('Новая дата',dayInput(when))}</div>
  <div id="preview"></div>
  <button type="button" class="link change-bank" data-act="open-doc" data-id="${t.id}">${icon('Wallet',17)} Изменить счет или сумму</button>
 </form>`,xbtn+primary('save','Перенести'));
 if(alternative)$('#alternative').onchange=ev=>movePanel(ev.target.value,-selected.balances[bad],'',reason);
 const form=$('#editor');
 let savedPart=defaultPart;
 form.elements.amt.disabled=full;
 form.querySelectorAll('input[type=radio]').forEach(r=>r.addEventListener('input',()=>{
   const all=r.value==='full';
   if(all)savedPart=readAmount(form.elements.amt.value)||defaultPart;
   form.elements.amt.disabled=all;
   form.elements.amt.value=money(all?t.amount:savedPart);
 }));
 attachForm(f=>{
   const day=f.day.value,entire=f.size.value==='full',amount=entire?t.amount:readAmount(f.amt.value);
   if(!amount||amount<0||(!entire&&amount>=t.amount))return {error:'Укажите часть суммы больше нуля и меньше '+rub(t.amount)+'.'};
   if(day===t.day)return {error:'Выберите другую дату.'};
   if(day<TODAY||day>END)return {error:'Выберите дату с 17 декабря 2026 года по 31 марта 2027 года.'};
   const warning=!t.manual&&t.due&&day>t.due?'Новая дата позже срока по документу. Исходный срок не изменится.':'';
   const items=changed(S.data,t.id,{day},amount,nextId);
   const txt=entire?`Вся сумма <b>${rub(amount)}</b> перейдет на <b>${longDate(day)}</b>.`:`На ${longDate(t.day)} оставим <b>${rub(t.amount-amount)}</b> из ${rub(t.amount)}, на ${longDate(day)} перенесем <b>${rub(amount)}</b>.`;
   const projected=calculate(items,t.day,t.day,idsFor(bank[t.ac].org))[0];
   const ok=reason&&!risk(projected);
   const tip=ok?`<b>Денег хватит.</b> `:'';
   return {items,ac:t.ac,days:[t.day,day],selected:t.day,warning,text:panelInfo(tip+txt,ok?'ok':''),msg:rub(amount)+' перенесено на '+longDate(day)};
 });
}
function solve(){
 const k=risk(selected);if(!k)return;
 const need=-selected.balances[k];
 const others=Object.entries(selected.balances).filter(([a,b])=>a!==k&&bank[a].org===bank[k].org&&b>=need);
 const options=selected.docs.filter(t=>t.ac===k&&t.dir==='out'&&!t.done&&!t.fixed&&!paymentLocked(t)).sort((a,b)=>b.amount-a.amount);
 if(others.length||S.ac&&idsFor(S.org||bank[k].org).length>1){
   const all=calculate(S.data,S.day,S.day,idsFor(bank[k].org))[0].balances;
   const from=Object.keys(all).find(a=>a!==k&&all[a]>=need);
   if(from){
    showPanel('Пополнить счет',panelInfo('На счете «'+bankName(k)+'» не хватает <b>'+rub(need)+'</b>. На счете «'+bankName(from)+'» есть <b>'+rub(all[from])+'</b>.')+
    accordionLink('cover','ArrowRightLeft','Запланировать перевод',bankName(from)+' · '+rub(need),'',from)+
    options.map(o=>accordionLink('short-move','CalendarClock','Перенести платеж',o.payee+' · '+rub(o.amount),'',o.id)+accordionLink('open-doc','Wallet','Выбрать другой счет',o.payee,'',o.id)).join(''));
    return;
   }
 }
 if(options.length)return movePanel(options[0].id,need,'',true);
 showPanel('Как устранить разрыв',panelInfo('На счете «'+bankName(k)+'» не хватает '+rub(need)+'. Проверьте более ранние расходы или уточните дату ожидаемого поступления.','warn')+
 accordionLink('cover-in','CalendarPlus','Запланировать поступление',longDate(S.day)+' · '+rub(need),'',k)+
 accordionLink('allDocs','Files','Проверить платежи за период',rangeText()));
}
function documentList(title,data,info='',late=false){
 const sorted=[...data].sort((a,b)=>(a.day||a.due).localeCompare(b.day||b.due));
 const draw=query=>{
   const text=query.toLowerCase().trim();
   const filtered=sorted.filter(t=>[t.payee,t.doc,t.article,bankName(t.ac),money(t.amount),String(t.amount/100),shortDate(t.day||t.due)].join(' ').toLowerCase().includes(text));
   return filtered.length?filtered.map(t=>transaction(t,late?'late':'search')).join(''):`<div class="empty">${icon('SearchX',32)}${query?'Ничего не найдено':'Здесь пока нет документов'}</div>`;
 };
 showPanel(title,`${info}${late?'':`<label class="search-bar">${icon('Search',19)}<input type="search" id="query" placeholder="Название, сумма, документ или дата"></label>`}<div id="results" class="results">${draw('')}</div>`);
 if(!late){
  $('#query').addEventListener('input',ev=>$('#results').innerHTML=draw(ev.target.value));
  if(!info) $('#query').focus();
 }
}
function bankPanel(day){
 const all=calculate(S.data,day,day,idsFor(''))[0];
 showPanel('Остатки по счетам',`<p class="panel-caption">${day===TODAY?'На сегодня':(day<TODAY?'По выписке':'По плану')}, ${longDate(day,true)}</p>`+Object.entries(companies).filter(([k])=>!S.org||k===S.org).map(([id,name])=>{
    const seq=idsFor(id);
    return `<h3 class="panel-subtitle">${name}</h3>`+seq.map(k=>accordionLink('bank-view','Landmark',bankName(k),'Посмотреть календарь',`<b class="num ${all.balances[k]<0?'red':''}">${rub(all.balances[k])}</b>`,k)).join('')+`<div class="fin-line grand">Всего <b>${rub(seq.reduce((n,k)=>n+all.balances[k],0))}</b></div>`;
 }).join('')+panelInfo('При смене счета календарь покажет только его поступления, расходы и остаток.'),S.org!=='line'?primary('new-transfer','Перевод между счетами'):'');
}
function report(){
 const sum=k=>rows.reduce((a,r)=>a+r[k],0);
 const amounts=[['Остаток на начало',rows[0].open],['Поступления',sum('incoming')],['Расходы',-sum('outgoing')],['Остаток на конец',rows.at(-1).close]];
 const risks=rows.filter(r=>risk(r));
 showPanel('Движение денег',`<div class="panel-caption">${rangeText()} · ${S.ac?bankName(S.ac):companies[S.org]||'Все организации'}</div>
 ${amounts.map(([l,v],i)=>`<div class="fin-line ${i===3?'grand':''}"><span>${l}</span><b class="${i===1?'green':i===3&&v<0?'red':''}">${rub(v)}</b></div>`).join('')}
 <h3 class="panel-subtitle">Кассовые разрывы по счетам</h3>${risks.map(r=>accordionLink('jump','TriangleAlert',longDate(r.day),bankName(risk(r)),`<b class="red">${rub(r.balances[risk(r)])}</b>`,r.day)).join('')||panelInfo('На выбранный период денег хватает.','ok')}
 <h3 class="panel-subtitle">Расходы по статьям</h3>${[...new Set(visibleItems().filter(t=>flow(t,scope)<0).map(t=>t.article))].map(a=>`<div class="fin-line"><span>${e(a)}</span><b>${rub(visibleItems().filter(t=>t.article===a&&flow(t,scope)<0).reduce((s,t)=>s+t.amount,0))}</b></div>`).join('')||'<p class="hint">Расходов за период нет.</p>'}`,primary('export','Скачать CSV'));
}
function exportFile(){
 const fields=[['Дата','День недели','На начало, ₽','Поступления, ₽','Расходы, ₽','Остаток, ₽','Организация','Счет']];
 rows.forEach(r=>fields.push([shortDate(r.day)+'.'+r.day.slice(0,4),shorts[weekday(r.day)],...[r.open,r.incoming,r.outgoing,r.close].map(v=>(v/100).toFixed(2).replace('.',',')),companies[S.org]||'Все организации',S.ac?bankName(S.ac):'Все счета']));
 const csv='\ufeff'+fields.map(row=>row.map(v=>'"'+v.replace(/"/g,'""')+'"').join(';')).join('\r\n');
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
 link.href=url;link.download='Платежный_календарь_'+rows[0].day+'_'+rows.at(-1).day+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 closePanel();toast('План выгружен в CSV');
}
function showContacts(){
 const people=[...new Set(visibleItems().filter(t=>t.dir!=='transfer'&&t.payee.includes(', ООО')).map(t=>t.payee))].sort();
 showPanel('Контакты',`<div class="panel-caption">Контрагенты за выбранный период</div>`+people.map(p=>{
 const group=visibleItems().filter(t=>t.payee===p);
 return accordionLink('contact','Building2',p,'Операций за период — '+group.length,'',group[0].id);
 }).join('')+(people.length?'':'<p class="hint">В этом периоде нет контрагентов.</p>'));
}

 // Mass payment UI uses the same obligations as the calendar.
 let batchIds=new Set(),batchMode='period',batchFrom=TODAY,batchTo=TODAY;
 function batchCandidates(){
   return S.data.filter(t=>t.dir==='out'&&!t.done&&t.day&&t.day>=batchFrom&&t.day<=batchTo&&scope.includes(t.ac))
     .sort((a,b)=>a.day.localeCompare(b.day)||a.ac.localeCompare(b.ac)||a.payee.localeCompare(b.payee));
 }
 function selectAllBatch(){batchIds=new Set(batchCandidates().filter(t=>payable(t)).map(t=>t.id))}
 function setBatchRange(mode){
   batchMode=mode;
   if(mode==='today'){batchFrom=TODAY;batchTo=TODAY}
   else if(mode==='day'){batchFrom=S.day;batchTo=S.day}
   else if(mode==='week'){batchFrom=TODAY;batchTo=shift(TODAY,6-weekday(TODAY))}
   else if(mode==='period'){batchFrom=rows[0].day;batchTo=rows.at(-1).day}
   else {batchFrom=TODAY;batchTo=shift(TODAY,6)}
   selectAllBatch();
 }
 function paymentSelection(mode='period',ids=null){
   setBatchRange(mode);if(ids)batchIds=new Set(ids);drawPaymentSelection();
 }
 function drawPaymentSelection(){
   const list=batchCandidates(),allowed=list.filter(t=>payable(t)),valid=new Set(allowed.map(t=>t.id));
   batchIds=new Set([...batchIds].filter(id=>valid.has(id)));
   const picked=allowed.filter(t=>batchIds.has(t.id)),total=picked.reduce((n,t)=>n+t.amount,0);
   const options=[['today','Сегодня'],['day','Выбранный день'],['week','До конца недели'],['period','Текущий период'],['custom','Произвольный период']];
   const select='<select id="pay-range">'+options.map(([id,label])=>choose(id,label,batchMode)).join('')+'</select>';
   const dates=batchMode==='custom'?'<div class="two">'+field('С','<input type="date" id="pay-from" min="'+TODAY+'" max="'+END+'" value="'+batchFrom+'">')+field('По','<input type="date" id="pay-to" min="'+TODAY+'" max="'+END+'" value="'+batchTo+'">')+'</div>':'';
   const renderList=list.map(t=>`<label class="pay-list-row ${payable(t)?'':'pay-disabled'}"><input class="pay-check" type="checkbox" data-pay-batch="${e(t.id)}" ${batchIds.has(t.id)?'checked':''} ${payable(t)?'':'disabled'}><span><b>${e(t.payee)}</b><small>${shortDate(t.day)} · ${e(t.doc)}</small><small>${e(companies[bank[t.ac].org])} · ${e(bankName(t.ac))}</small><small class="${t.pending?'pending':t.paymentStatus==='sent'?'green':''}">${paymentLabel(t)}</small></span><strong class="num">${rub(t.amount)}</strong></label>`).join('');
   showPanel('К оплате',field('Период',select)+dates+
     '<p class="panel-caption">'+longDate(batchFrom)+' — '+longDate(batchTo)+' · '+e(companies[S.org]||'Все организации')+(S.ac?' · '+e(bankName(S.ac)):'')+'</p>'+
     panelInfo('Выберите расходы. Заявки на согласовании и отправленные платежи недоступны для повторной оплаты.')+
     `<div class="pay-select-all"><label><input type="checkbox" class="pay-check" data-pay-all-batch ${allowed.length&&picked.length===allowed.length?'checked':''} ${allowed.length?'':'disabled'}> Выбрать все</label><b>${picked.length} из ${allowed.length}</b></div>`+
     (renderList||'<p class="hint">В этом периоде нет запланированных расходов.</p>')+
     '<div class="fin-line grand"><span>Выбрано к оплате</span><b>'+rub(total)+'</b></div>',
     xbtn+primary('pay-prepare','Подготовить платежи',picked.length?'':'disabled'));
   $('#pay-range').onchange=ev=>{setBatchRange(ev.target.value);drawPaymentSelection()};
   for(const id of ['pay-from','pay-to'])if($('#'+id))$('#'+id).onchange=ev=>{
     if(!ev.target.value||ev.target.value<TODAY||ev.target.value>END)return;
     if(id==='pay-from'){batchFrom=ev.target.value;if(batchTo<batchFrom)batchTo=batchFrom}
     else{batchTo=ev.target.value;if(batchFrom>batchTo)batchFrom=batchTo}
     selectAllBatch();drawPaymentSelection();
   };
 }
 function preparePayments(){
   const groups=paymentGroups(S.data,[...batchIds]),count=groups.reduce((n,g)=>n+g.docs.length,0),total=groups.reduce((n,g)=>n+g.amount,0);
   if(!count)return drawPaymentSelection();
   const shortage=groups.some(g=>g.shortage>0),allCreated=groups.every(g=>g.docs.every(t=>t.paymentStatus==='created'));
   const body=Object.entries(companies).map(([org,name])=>{
     const list=groups.filter(g=>bank[g.ac].org===org);if(!list.length)return '';
     return '<h3 class="panel-subtitle">'+e(name)+'</h3>'+idsFor(org).map(ac=>{
       const account=list.filter(g=>g.ac===ac);if(!account.length)return '';
       return '<div class="pay-account"><h4>'+icon('Landmark',19)+' '+e(bankName(ac))+' <b>'+rub(account.reduce((n,g)=>n+g.amount,0))+'</b></h4>'+account.map(g=>`<div class="pay-group"><div class="fin-line"><b>${longDate(g.day)}</b><b>${rub(g.amount)}</b></div><div class="fin-line"><span>${g.actual?'Доступно по выписке (демо)':'Доступно по прогнозу'}</span><b>${rub(g.available)}</b></div>${g.shortage?panelInfo('Не хватает <b>'+rub(g.shortage)+'</b>. Исключите часть документов или измените дату / счет до создания поручений.','warn'):panelInfo('Средств достаточно для выбранных платежей.','ok')}${g.otherPlanned?'<p class="hint">Другие расходы по плану: '+rub(g.otherPlanned)+'</p>':''}${g.docs.map(t=>`<div class="fin-line pay-doc"><span>${e(t.payee)}<small>${e(t.doc)} · ${t.paymentStatus==='created'?'Поручение создано':'Будет создано'}</small></span><b>${rub(t.amount)}</b></div>`).join('')}</div>`).join('')+'</div>';
     }).join('');
   }).join('');
   showPanel('Подготовка платежей',`<div class="hero-amount">${rub(total)}</div><p class="panel-caption">Выбрано документов: ${count}</p>`+
     panelInfo('Демо: поручения создаются в браузере. Отправка в банк имитируется. Для будущих дат проверяется прогноз, в реальном Saby — актуальный остаток перед исполнением.')+body+
     (shortage?panelInfo('Отправка недоступна: есть дефицит. Можно создать поручения без отправки либо изменить выбор.','warn'):''),
     '<div class="pay-foot"><button class="secondary" data-act="pay-back">Назад</button>'+(!allCreated?primary('pay-create','Создать платежные поручения'):'')+primary('pay-send',allCreated?'Отправить в банк (демо)':'Создать и отправить в банк (демо)',shortage?'disabled':'')+'</div>');
 }
 function executePayments(send){
   const count=paymentGroups(S.data,[...batchIds]).reduce((n,g)=>n+g.docs.length,0);
   if(!count)return;
   try{
     const items=applyPayments(S.data,[...batchIds],send);
     dayPaymentIds.clear();
     confirmChange(items,S.day,send?'Отправка в банк имитирована · '+count:'Платежные поручения созданы · '+count);
   }catch(err){toast(err.message)}
 }
 function showPaymentOrder(t){
   showPanel(t.paymentStatus==='sent'?'Отправлено в банк (демо)':'Платежное поручение',`<div class="identity"><span class="token blue">${icon('FileText',22)}</span><span><b>${e(t.payee)}</b><small>${e(t.doc)}</small></span></div><div class="hero-amount">−${rub(t.amount)}</div><dl class="facts"><dt>Статус</dt><dd>${paymentLabel(t)}</dd><dt>Поручение</dt><dd>${e(t.paymentNumber)}</dd><dt>Дата оплаты по плану</dt><dd>${longDate(t.day,true)}</dd><dt>Счет</dt><dd>${e(bankName(t.ac))}</dd></dl>`+
   panelInfo(t.paymentStatus==='sent'?'Отправка имитирована. Расход остается в прогнозе, пока не подтвержден выпиской. Реальный платеж не отправлялся.':'Поручение создано в демо. Для изменения даты, счета или суммы сначала отмените подготовку.'),
   t.paymentStatus==='created'?'<button class="secondary" data-act="pay-cancel" data-id="'+e(t.id)+'">Отменить подготовку</button>'+primary('pay-one','К отправке','data-id="'+e(t.id)+'"'):primary('close','Закрыть'));
 }
 document.addEventListener('change',ev=>{
   const el=ev.target;
   if(el.hasAttribute('data-pay-day')||el.hasAttribute('data-pay-all-day')){
     if(el.hasAttribute('data-pay-all-day'))dayPaymentIds=new Set(el.checked?selected.docs.filter(t=>payable(t)).map(t=>t.id):[]);
     else if(el.checked)dayPaymentIds.add(el.dataset.payDay);else dayPaymentIds.delete(el.dataset.payDay);
     const scroll=$('.doc-list')?.scrollTop||0;detailView();if($('.doc-list'))$('.doc-list').scrollTop=scroll;
   }else if(el.hasAttribute('data-pay-batch')||el.hasAttribute('data-pay-all-batch')){
     if(el.hasAttribute('data-pay-all-batch')){if(el.checked)selectAllBatch();else batchIds.clear()}
     else if(el.checked)batchIds.add(el.dataset.payBatch);else batchIds.delete(el.dataset.payBatch);
     const scroll=$('.panel-body')?.scrollTop||0;drawPaymentSelection();if($('.panel-body'))$('.panel-body').scrollTop=scroll;
   }
 });

function help(){
 showPanel('Платежный календарь',`<p class="panel-caption">Демонстрация на 17 декабря 2026 года</p>
  ${panelInfo('Данные вымышлены. Макет хранит изменения в этом браузере и не отправляет платежи в банк.')}
  <h3 class="panel-subtitle">Как проверить перенос платежа</h3>
  <ol class="guide"><li>Откройте 22 декабря в календаре ООО «Маяк». В исходном примере не хватает 180 000 ₽.</li><li>Нажмите «Что делать?». Календарь предложит оставить 240 000 ₽ на 22 декабря и перенести 180 000 ₽ на следующий день.</li><li>Сравните остатки за оба дня и нажмите «Перенести». В начальном примере разрыв исчезнет.</li></ol>
  <h3 class="panel-subtitle">Другие возможности</h3>
  <p class="purpose">Выберите день на графике или в таблице. Нажмите на документ для просмотра и редактирования. Плановый платеж можно перетащить мышью на другую дату.</p><p class="purpose">Отметьте расходы за день и нажмите «Оплатить» или откройте «К оплате» для периода. Поручения и отправка в банк имитируются, без реальных платежей.</p>
  <p class="purpose">Показаны данные с сентября 2026 по март 2027 года. Прошедшие платежи доступны для просмотра. В меню можно выгрузить план или сбросить изменения.</p>`,
  '<button class="link" data-act="reset">Сбросить демо</button>'+primary('example','Открыть 22 декабря'));
}
document.addEventListener('click',ev=>{
 const input=ev.target;
 if(input.tagName==='INPUT'&&input.type==='date'&&!input.disabled){
   try{input.showPicker?.()}catch{}
 }
});
function dispatch(a,el){
 const id=el.dataset.id||'',dt=el.dataset.day;
 const t=itemById(id);
 if(a!=='nav'&&a!=='toggleMoney'){
    document.body.classList.remove('drawer-nav');
    if(matchMedia('(min-width:880px) and (max-width:1140px)').matches) $('#shell').classList.remove('wide-nav');
  }
 if(!['more','org-menu','account-menu','docmenu','period'].includes(a))closePop();
 switch(a){
  case 'nav':
    if(matchMedia('(max-width: 879px)').matches) document.body.classList.toggle('drawer-nav');
    else{
      const narrow=matchMedia('(max-width: 1140px)').matches;
      mini=narrow?$('#shell').classList.contains('wide-nav'):!$('#shell').classList.contains('mini');
      $('#shell').classList.toggle('mini',!narrow&&mini);
      $('#shell').classList.toggle('wide-nav',narrow&&!mini);
      sidebar();requestAnimationFrame(()=>{graph();daily(true)});
    }
    break;
  case 'toggleMoney':if($('#shell').classList.contains('mini')||matchMedia('(min-width:880px) and (max-width:1140px)').matches&&!$('#shell').classList.contains('wide-nav')){dispatch('nav',el);openMoney=true}else openMoney=!openMoney;sidebar();break;
  case 'home':closePanel();openMoney=true;render();$('#workspace').scrollIntoView({block:'nearest'});break;
  case 'hide-toast':$('#toast').hidden=true;break;
  case 'close':closePanel();break;
  case 'help':help();break;
   case 'pay-period':paymentSelection('period');break;
   case 'pay-day':paymentSelection('day',[...dayPaymentIds]);break;
   case 'pay-one':if(t&&payable(t)){setBatchRange('day');batchFrom=t.day;batchTo=t.day;batchIds=new Set([t.id]);preparePayments()}break;
   case 'pay-prepare':preparePayments();break;
   case 'pay-back':drawPaymentSelection();break;
   case 'pay-create':executePayments(false);break;
   case 'pay-send':executePayments(true);break;
   case 'pay-cancel':if(t?.paymentStatus==='created'){confirmChange(S.data.map(x=>x===t?{...x,paymentStatus:undefined,paymentNumber:undefined}:x),S.day,'Подготовка платежа отменена')}break;
  case 'today':pick(TODAY);break;
  case 'jump':closePanel();pick(id);break;
  case 'example':closePanel();S.org='mayak';S.ac='';S.tab='docs';S.mode='month';pick(INITIAL);break;
  case 'view-day':closePanel();pick(dt);break;
  case 'pick':pick(dt,el.classList.contains('day-row'));break;
  case 'prevDay':case 'nextDay':pick(shift(S.day,a==='nextDay'?1:-1));break;
  case 'prev':case 'next':{
   const n=a==='next'?1:-1;
   let d;
   if(S.mode==='month'){
     const first=month(S.day,n);
     d=shift(first,Math.min(dd(S.day),dd(shift(month(first,1),-1)))-1);
   }else d=shift(S.day,n*7);
   pick(d<START?START:d>END?END:d);break
  }
  case 'week':case 'month':S.mode=a;persist();render();break;
  case 'docs':case 'groups':S.tab=a;hiddenGroups.clear();expandedGroup='';persist();detailView();break;
  case 'expand-group':expandedGroup=expandedGroup===id?'':id;detailView();break;
  case 'group':if(hiddenGroups.has(id))hiddenGroups.delete(id);else hiddenGroups.add(id);detailView();break;
  case 'more':openPop(el,menuOpt('search','Найти документ','Search')+menuOpt('export','Выгрузить в CSV','Download')+menuOpt('accounts-day','Остатки по счетам','Landmark')+menuOpt('settings','Настройки','Settings')+menuOpt('help','Как работать с демо','CircleHelp')+(undoSnapshot?menuOpt('undo','Отменить изменение','Undo2'):'')+menuOpt('reset','Сбросить демо','RotateCcw'));break;
  case 'org-menu':openPop(el,[['','Все организации'],...Object.entries(companies)].map(([k,l])=>menuOpt('org',l,'Building2',k,k===S.org)).join(''));break;
  case 'account-menu':openPop(el,menuOpt('account','Все счета','Wallet','',!S.ac)+idsFor(S.org).map(k=>menuOpt('account',bankName(k),'Landmark',k,S.ac===k,(S.org?'':companies[bank[k].org]+' · ')+rub(todayBalances[k])+' на сегодня')).join(''));break;
  case 'switch-mayak':S.org='mayak';S.ac='';persist();render();openEntry('','transfer');break;
  case 'org':closePanel();S.org=id;S.ac='';pick(S.day);break;
  case 'bank-view':case 'account':closePanel();S.ac=id;pick(S.day);break;
  case 'period':{
    let opts='';
    for(let d=START;d<=END;d=month(d,1))opts+=menuOpt('choose-month',monthNames[mn(d)]+' '+d.slice(0,4),'CalendarDays',d,month(S.day)===d);
    openPop(el,opts);break
  }
  case 'choose-month':S.mode='month';pick(shift(id,Math.min(dd(S.day),dd(shift(month(id,1),-1)))-1));break;
  case 'docmenu':if(t&&paymentLocked(t)){showPaymentOrder(t);break}if(t)openPop(el,menuOpt('open-doc',t.done?'Посмотреть документ':'Открыть операцию','FileText',id)+(!t.done&&!t.fixed?menuOpt('move','Перенести платеж','CalendarClock',id):'')+(!t.done&&idsFor(bank[t.ac].org).length>1?menuOpt('open-doc','Изменить счет','Wallet',id):'')+menuOpt('duplicate','Запланировать копию','Copy',id)+(t.manual?menuOpt('delete','Удалить из плана','Trash2',id):''));break;
  case 'open-doc':openEntry(id);break;
  case 'duplicate':{
    openEntry('',t.dir,{amount:t.amount,from:t.ac,to:t.to,day:afterToday(t.day)});
    const f=$('#editor').elements;
    if(f.payee){f.payee.value=t.payee;f.article.value=t.article;f.note.value=t.note||''}
    f.amt.dispatchEvent(new Event('input',{bubbles:true}));break;
  }
  case 'add':case 'new-in':case 'new-out':case 'new-transfer':openEntry('',a==='add'?'out':a.slice(4));break;
  case 'fix':solve();break;
  case 'move':movePanel(id);break;
  case 'short-move':movePanel(id,-selected.balances[risk(selected)],'',true);break;
  case 'cover':openEntry('','transfer',{from:id,to:risk(selected),amount:-selected.balances[risk(selected)]});break;
  case 'cover-in':openEntry('','in',{from:id,amount:-selected.balances[id]});break;
  case 'save':currentForm?.();break;
  case 'delete':if(t?.manual&&!paymentLocked(t))showPanel('Удалить из плана?',`<p>${e(t.payee)} · ${rub(t.amount)} за ${longDate(t.day)}. Остатки будут пересчитаны.</p>`,xbtn+`<button class="danger-btn" data-act="confirm-delete" data-id="${id}">Удалить</button>`,true);break;
  case 'confirm-delete':if(t?.manual&&!paymentLocked(t))confirmChange(S.data.filter(x=>x.id!==id),S.day,'Операция удалена');break;
  case 'undo':if(undoSnapshot){S=undoSnapshot;undoSnapshot=null;persist();closePanel();render();toast('Изменение отменено')}break;
  case 'reset':showPanel('Вернуть исходный пример?',`<p>Изменения в демо будут сброшены. Откроется 22 декабря с кассовым разрывом 180 000 ₽.</p>`,xbtn+primary('confirm-reset','Сбросить демо'),true);break;
  case 'confirm-reset':undoSnapshot=S;dayPaymentIds.clear();S=defaults();hiddenGroups.clear();expandedGroup='';closePanel();persist();render();toast('Исходные данные восстановлены',true);break;
  case 'search':case 'allDocs':documentList('Документы',visibleItems(),`<div class="panel-caption">${rangeText()} · ${companies[S.org]||'Все организации'}</div>`);$('#query')?.focus();break;
  case 'contacts':showContacts();break;
  case 'contact':documentList(t.payee,visibleItems().filter(x=>x.payee===t.payee));break;
  case 'requests':documentList('Заявки на оплату',visibleItems().filter(x=>x.doc.includes('Заявка на оплату')),`<div class="panel-caption">${rangeText()} · ${companies[S.org]||'Все организации'}</div>`);break;
  case 'tasks':{
    const late=overdue().length;
    const pending=visibleItems().filter(t=>t.pending);
    showPanel('Задачи по платежам',
      (firstRisk()?accordionLink('jump','TriangleAlert','Проверить нехватку денег',longDate(firstRisk().day),'',firstRisk().day):'')+
      (late?accordionLink('late','Clock3','Уточнить сроки поступлений','Просрочено документов — '+late):'')+
      pending.map(t=>accordionLink('open-doc','CalendarClock','На согласовании · '+t.payee,t.doc,'',t.id)).join('')+
      (!firstRisk()&&!late&&!pending.length?panelInfo('На выбранный период задач нет.','ok'):''));
    break
  }
  case 'late':documentList('Просроченные платежи',overdue(),panelInfo('Откройте документ и укажите ожидаемую дату. До уточнения даты просроченные поступления не увеличивают остаток. Первоначальный срок сохранится.'),true);break;
  case 'banks':bankPanel(TODAY);break;
  case 'accounts-day':bankPanel(S.day);break;
  case 'reports':report();break;
  case 'companies':showPanel('Организации',Object.entries(companies).map(([k,v])=>accordionLink('org','Building2',v,'Расчетных счетов — '+idsFor(k).length,'',k)).join('')+accordionLink('org','Layers','Все организации','Сводный план'));break;
  case 'export':exportFile();break;
  case 'settings':showPanel('Настройки календаря',`
    <p class="panel-caption">Демо-режим · Данные на 17 декабря 2026 года</p>
    <h3 class="panel-subtitle">Период</h3>${tabs([['set-week','Неделя'],['set-month','Месяц']],'set-'+S.mode,'editor-tabs')}
    <h3 class="panel-subtitle">Показывать за день</h3>${tabs([['set-docs','Документы'],['set-groups','Статьи']],'set-'+S.tab,'editor-tabs')}
    ${accordionLink('help','CircleHelp','Помощь','О демо и управлении платежами')}
    ${accordionLink('reset','RotateCcw','Сбросить демо','Вернуть исходные данные')}`,primary('close','Готово'));break;
  case 'set-week':case 'set-month':case 'set-docs':case 'set-groups':dispatch(a.slice(4),el);dispatch('settings',el);break;
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-act]');
 if(el){dispatch(el.dataset.act,el);return}
 if(!pop.contains(ev.target))closePop();
 if(!$('#sidebar').contains(ev.target))$('#shell').classList.remove('wide-nav');
 if(ev.target===modal){
  const box=modal.getBoundingClientRect();
  if(ev.clientX<box.left||ev.clientY<box.top||ev.clientY>box.bottom||ev.clientX>box.right)closePanel();
 }
});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'){clearDrag();closePop();document.body.classList.remove('drawer-nav');return}
 if(!pop.hidden&&['ArrowDown','ArrowUp'].includes(ev.key)){
  ev.preventDefault();const controls=$$('#pop button'),i=controls.indexOf(document.activeElement);
  controls[(i+(ev.key==='ArrowDown'?1:-1)+controls.length)%controls.length].focus();
 }
 if(ev.key==='Enter'&&modal.open&&ev.target.matches('#editor input:not([type=radio])')){ev.preventDefault();currentForm?.()}
 if(ev.target.classList.contains('day-row')&&['ArrowUp','ArrowDown'].includes(ev.key)){
   ev.preventDefault();pick(shift(ev.target.dataset.day,ev.key==='ArrowUp'?-1:1),true);$('.day-row[aria-pressed=true]')?.focus({preventScroll:true});
 }
});
// Pointer handling keeps the preview available until the user confirms the new date.
let gesture=null,skipClick=false;
function clearDrag(){
 if(!gesture)return;
 const el=gesture.source;
 if(el.hasPointerCapture?.(gesture.pid))el.releasePointerCapture(gesture.pid);
 gesture.ghost?.remove();
 document.body.classList.remove('moving');
 $$('.day-row.drop').forEach(el=>el.classList.remove('drop'));
 gesture=null;
}
document.addEventListener('pointerdown',ev=>{
 if(ev.button!==0||ev.pointerType==='touch'||modal.open||innerWidth<880||ev.target.closest('.doc-dots'))return;
 const source=ev.target.closest('[data-movable] .doc-main');
 if(!source)return;
 const transaction=itemById(source.dataset.id);
 if(!transaction||transaction.done||transaction.fixed||paymentLocked(transaction))return;
 clearDrag();gesture={source,transaction,pid:ev.pointerId,x:ev.clientX,y:ev.clientY};
});
function dropTarget(ev){
 const el=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.day-row');
 if(!el||el.dataset.day<TODAY||el.dataset.day===gesture?.transaction.day)return null;
 return el;
}
document.addEventListener('pointermove',ev=>{
 if(!gesture||gesture.pid!==ev.pointerId)return;
 if(!gesture.ghost){
   if(Math.hypot(ev.clientX-gesture.x,ev.clientY-gesture.y)<5)return;
   gesture.source.setPointerCapture(ev.pointerId);
   document.body.classList.add('moving');
   gesture.ghost=document.createElement('div');gesture.ghost.className='drag-ghost';
   document.body.append(gesture.ghost);
 }
 const g=gesture.ghost,dest=dropTarget(ev),t=gesture.transaction;
 g.textContent=(dest?longDate(dest.dataset.day):t.payee)+' · '+rub(t.amount);
 g.style.transform='translate('+Math.min(innerWidth-g.offsetWidth-5,ev.clientX+12)+'px,'+Math.min(innerHeight-g.offsetHeight-5,ev.clientY+12)+'px)';
 $$('.day-row.drop').forEach(el=>el.classList.remove('drop'));
 if(dest)dest.classList.add('drop');
 const scroller=$('#day-scroll'),rect=scroller.getBoundingClientRect();
 if(ev.clientX>=rect.left&&ev.clientX<=rect.right&&ev.clientY>=rect.top&&ev.clientY<=rect.bottom){
  if(ev.clientY<rect.top+16)scroller.scrollTop-=8;
  if(ev.clientY>rect.bottom-16)scroller.scrollTop+=8;
 }
});
document.addEventListener('pointerup',ev=>{
 if(!gesture||gesture.pid!==ev.pointerId)return;
 if(gesture.ghost||Math.hypot(ev.clientX-gesture.x,ev.clientY-gesture.y)>9){
  const dest=dropTarget(ev),id=gesture.transaction.id;
  skipClick=true;setTimeout(()=>skipClick=false,40);
  clearDrag();
  if(dest)movePanel(id,0,dest.dataset.day);
 }else clearDrag();
});
document.addEventListener('click',ev=>{
 if(skipClick){ev.preventDefault();ev.stopImmediatePropagation();skipClick=false}
},true);
document.addEventListener('pointercancel',clearDrag);
window.addEventListener('blur',clearDrag);
$('#chart').addEventListener('pointermove',chartTip);
$('#chart').addEventListener('pointerleave',clearTip);
$('#chart').addEventListener('click',ev=>{const p=atPoint(ev);if(p)pick(p.d.day)});
window.addEventListener('resize',()=>{clearTip();closePop()});
window.addEventListener('scroll',()=>{clearTip();closePop()},{passive:true});
render();
new ResizeObserver(()=>{graph();daily(true)}).observe($('#chart'));
document.fonts.ready.then(()=>{graph();daily(true)});
