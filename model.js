/* All money in the demo is held in kopecks, all dates are local calendar dates. */
const CalendarModel = (() => {
  const TODAY = '2026-12-17', START = '2026-09-01', END = '2027-03-31', INITIAL='2026-12-22';
  const date = s => new Date(s+'T12:00:00Z');
  const iso = dt => dt.toISOString().slice(0,10);
  const shift = (s,n) => {const d = date(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
  const month = (s,n=0) => {const d=date(s.slice(0,8)+'01');d.setUTCMonth(d.getUTCMonth()+n);return iso(d)};
  const weekday = s => (date(s).getUTCDay()+6)%7;
  const span = (day,mode) => {
    let first=mode==='week'?shift(day,-weekday(day)):month(day);
    let last=mode==='week'?shift(first,6):shift(month(first,1),-1);
    return [first<START?START:first,last>END?END:last];
  };
  const companies = { mayak: 'ООО «Маяк»', line: 'ООО «Линия»' };
  const bank = {
    sber:{name:'Сбербанк',num:'4821',org:'mayak',opening:78000000},
    tbank:{name:'Т-Банк',num:'0374',org:'mayak',opening:12000000},
    alfa:{name:'Альфа-Банк',num:'9602',org:'line',opening:31000000}
  };
  const idsFor = (org,account='')=>Object.keys(bank).filter(k=>(!org||bank[k].org===org)&&(!account||k===account));
  const articles={
    in:['Оплата от покупателя','Розничная выручка','Возврат от поставщика','Прочие поступления'],
    out:['Оплата поставщику','Заработная плата','Аренда','Налоги и взносы','Транспорт','Услуги','Кредит','Прочие расходы'],
    transfer:['Перевод между счетами']
  };
  function seed(){
    const items=[];
    // The sample corporations and document identifiers are fictional.
    const customers=['Альтаир, ООО','Горизонт, ООО','Студия Март','Сфера, ООО','Меридиан, ООО','Орион, ООО','Новый город, ООО','Спектр, ООО'];
    const suppliers=['Техноснаб, ООО','Импульс, ООО','Вектор, ООО','Север, ООО','Мастерская Лес','Модуль, ООО','Альянс, ООО','Промдеталь, ООО'];
    function add(day, rub, payee, article, ac='sber', extra={}){
      let dir=rub>0?'in':'out', isWage=article==='Заработная плата',num=items.length+103;
      const orig=day||extra.due;
      const issue=shift(orig,-(num%5+3));
      const doc=(isWage?'Ведомость':dir==='out'&&num%3===0?'Заявка на оплату':'Счет')+' № '+num+' от '+issue.slice(8)+'.'+issue.slice(5,7)+'.'+issue.slice(2,4);
      items.push({id:'i'+num, day, dir, amount:Math.round(Math.abs(rub)*100),payee, article, ac, doc, due:orig, done:!!day&&day<=TODAY, ...extra});
    }
    function pair(d,i,o,n,ac='sber'){
      if(i) add(d,i,customers[n%customers.length],articles.in[0],ac);
      if(o) add(d,-o,suppliers[(n+3)%suppliers.length],articles.out[0],ac,{due:shift(d,2)});
    }
    // Neighbouring periods have their own documents. Monthly net is zero before December.
    for(let d=START;d<=END;d=shift(d,1)){
      if(d.slice(0,7)==='2026-12') continue;
      const k=+d.slice(8), n=+d.slice(5,7);
      if(k<=28){
        const amt=[215,90,-70,-140,120,-100,-115][(k-1)%7]*1000;
        const gross=((n*47+k*17)%90+30)*1000;
        pair(d,gross+Math.max(amt,0),gross+Math.max(-amt,0),n+k);
        pair(d,Math.max(0,amt/4),Math.max(0,-amt/4),n+k+3,'alfa');
      }
    }
    const dec=n=>'2026-12-'+String(n).padStart(2,'0');
    // Daily receipts and disbursements, in thousands of rubles.
    [[380,200],[360,130],[185,345],[230,200],[100,460],[85,110],[150,331],
     [512,96],[620,330],[167,307],[165,475],[145,95],[90,110],[190,470],
     [370,240],[510,210],[425,265],[185,480],[92,72],[145,60],[130,610]]
      .forEach(([a,b],i)=>pair(dec(i+1),a*1000,b*1000,i));
    add(dec(22),180000,'Горизонт, ООО',articles.in[0],'sber',{doc:'Счет № 284 от 14.12.26'});
    add(dec(22),-420000,'Техноснаб, ООО',articles.out[0],'sber',{id:'supplier',doc:'Заявка на оплату № 152',due:dec(25),note:'Поставка оборудования. Возможна оплата частями до 25 декабря.'});
    add(dec(22),-360000,'Заработная плата',articles.out[1],'sber',{id:'salary',doc:'Ведомость № 48 от 16.12.26',fixed:true});
    add(dec(22),-120000,'Аренда офиса',articles.out[2],'tbank',{id:'rent',doc:'Договор аренды № 12',fixed:true});
    add(dec(23),850000,'Меридиан, ООО',articles.in[0],'sber',{doc:'Реализация № 193 от 15.12.26'});
    add(dec(23),100000,'Прайм, ООО',articles.in[0],'tbank',{doc:'Счет № 306 от 16.12.26'});
    add(dec(23),-190000,'ТрансЛогистик',articles.out[4],'sber',{due:dec(25),doc:'Заявка на оплату № 153'});
    pair(dec(24),380000,140000,2);
    add(dec(25),185000,'Студия Март',articles.in[0]);
    add(dec(25),-355000,'Единый налоговый платеж',articles.out[3],'sber',{fixed:true,doc:'Уведомление от 15.12.26',due:dec(28)});
    [[145,55],[90,175],[755,220],[390,240],[98,475],[135,218]].forEach(([a,b],i)=>pair(dec(i+26),a*1000,b*1000,i+3));
    for(let i=1;i<=31;i++){
      const n=(i*17)%35;
      pair(dec(i),1000*(65+n+(i%3===0?90:0)),1000*(50+n+(i%3===1?90:0)),i+2,'alfa');
    }
    const approval=items.find(i=>i.day===dec(24)&&i.ac==='sber'&&i.dir==='out');
    Object.assign(approval,{pending:true,doc:'Заявка на оплату № 156',note:'Пока заявка согласуется, учитываем обязательство по счету.'});
    add('',85000,'Гранит, ООО',articles.in[0],'sber',{due:dec(11),doc:'Реализация № 109 от 04.12.26'});
    add('',45000,'Энергия, ООО',articles.in[0],'tbank',{due:dec(14),doc:'Счет № 273 от 07.12.26'});
    add('',120000,'Формат, ООО',articles.in[0],'sber',{due:dec(16),doc:'Счет № 298 от 10.12.26'});
    add('',72000,'Терра, ООО',articles.in[0],'alfa',{due:dec(10),doc:'Счет № 85 от 05.12.26'});
    return items;
  }
  // An internal transfer changes only the two bank balances. Its legs cancel in company totals.
  function flow(item,ids) {
    if(item.dir==='transfer')return item.amount*(Number(ids.includes(item.to))-Number(ids.includes(item.ac)));
    return ids.includes(item.ac)?item.amount*(item.dir==='in'?1:-1):0;
  }
  function calculate(items,first,last,ids){
    const balances=Object.fromEntries(ids.map(a=>[a,bank[a].opening]));
    const move=(t)=>{if(t.ac in balances) balances[t.ac]+=t.dir==='in'?t.amount:-t.amount;if(t.dir==='transfer' && t.to in balances)balances[t.to]+=t.amount;};
    const byDay=new Map();
    for(const t of items){
      if(!t.day||t.day>last||!(ids.includes(t.ac)||ids.includes(t.to))) continue;
      if(t.day<first) move(t);
      else {if(!byDay.has(t.day)) byDay.set(t.day,[]);byDay.get(t.day).push(t)}
    }
    const total=()=>Object.values(balances).reduce((a,v)=>a+v,0);
    const rows=[];
    for(let day=first;day<=last;day=shift(day,1)){
      const docs=byDay.get(day)||[], open=total();
      let incoming=0,outgoing=0;
      for(const doc of docs) {
        const f=flow(doc,ids);
        if(f>0)incoming+=f;else outgoing-=f;
        move(doc);
      }
      rows.push({day,open,incoming,outgoing,close:total(),docs,balances:{...balances}});
    }
    return rows;
  }
  const changed=(items,id,fields,part=0,partId='part') => {
    const src=items.find(t=>t.id===id);
    if(!src) throw new Error('Платеж не найден');
    if(part>0&&part<src.amount){
      return items.map(t=>t===src?{...t,amount:t.amount-part,split:true}:t)
        .concat({...src,...fields,id:partId,amount:part,split:true});
    }
    return items.map(t=>t===src?{...t,...fields}:t);
  };

  // Orders update existing obligations, rather than adding new cash-flow items.
  const payable=(t,today=TODAY)=>t.dir==='out'&&!t.done&&!t.pending&&!!t.day&&t.day>=today&&t.paymentStatus!=='sent';
  const paymentLocked=t=>['created','sent'].includes(t.paymentStatus);
  function paymentGroups(items,chosen,today=TODAY){
    const ids=new Set(chosen),groups=new Map();
    for(const t of items.filter(t=>ids.has(t.id)&&payable(t,today))){
      const key=t.ac+'|'+t.day;
      if(!groups.has(key))groups.set(key,{ac:t.ac,day:t.day,docs:[],amount:0});
      const g=groups.get(key);g.docs.push(t);g.amount+=t.amount;
    }
    return [...groups.values()].sort((a,b)=>a.day.localeCompare(b.day)||a.ac.localeCompare(b.ac)).map(g=>{
      const actual=g.day===today;
      const data=actual?items.filter(t=>t.done&&t.day&&t.day<=today):items;
      const row=calculate(data,g.day,g.day,[g.ac])[0];
      const sent=items.filter(t=>!t.done&&t.paymentStatus==='sent'&&t.ac===g.ac&&t.day===g.day).reduce((s,t)=>s+t.amount,0);
      const available=actual?row.close-sent:row.open+row.incoming-sent;
      return {...g,actual,available,shortage:Math.max(0,g.amount-available),otherPlanned:actual?0:Math.max(0,row.outgoing-g.amount-sent)};
    });
  }
  function applyPayments(items,chosen,send=false,today=TODAY){
    const ids=new Set(chosen),groups=paymentGroups(items,chosen,today);
    const valid=new Set(groups.flatMap(g=>g.docs.map(t=>t.id)));
    if(!valid.size||valid.size!==ids.size)throw new Error('В выборке есть недоступные для оплаты документы.');
    if(send&&groups.some(g=>g.shortage>0))throw new Error('Недостаточно средств на одном или нескольких счетах.');
    return items.map(t=>valid.has(t.id)?{...t,paymentStatus:send?'sent':'created',paymentNumber:t.paymentNumber||('ПП-'+t.id)}:t);
  }
  return {TODAY,START,END,INITIAL,companies,bank,idsFor,articles,date,shift,weekday,month,span,seed,calculate,changed,flow,payable,paymentLocked,paymentGroups,applyPayments};
})();
if(typeof module!=='undefined') module.exports=CalendarModel;
