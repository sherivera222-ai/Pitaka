const KEY='mmj1',$=s=>document.querySelector(s);
const blank=()=>({income:[],expense:[],account:['Metrobank','GoTyme','MariBank','Atome'].map((n,i)=>({id:'a'+i,name:n,opening:0})),goal:[],debt:[],recv:[],bill:[],card:[],ch:{start:'2027-01-01',saved:{}},budget:0});
let S=blank(),tab='home',sub={},month;
try{const x=localStorage.getItem(KEY);if(x)S={...blank(),...JSON.parse(x)}}catch(e){alert('Saved data could not be read. Restore a backup before adding records.')}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('Could not save. Export a backup now.')}render()};
const today=()=>new Date().toLocaleDateString('sv');month=today().slice(0,7);
const r=n=>Math.round((+n||0)*100)/100,sum=a=>r(a.reduce((t,x)=>t+ +x,0));
const P=n=>(n<0?'−':'')+'₱'+Math.abs(r(n)).toLocaleString('en-PH',{maximumFractionDigits:2});
const D=d=>d?new Date(d+'T00:00').toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}):'no date';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const find=(c,id)=>S[c].find(x=>x.id===id);
const hist=x=>x.hist||[],paid=x=>sum([x.already||0,...hist(x).map(h=>h.a)]),left=x=>r(x.amount-paid(x));
const goalBal=g=>sum(hist(g).map(h=>h.a)),cardBal=c=>r(+c.opening+sum(hist(c).map(h=>h.kind==='charge'?h.a:-h.a)));
const chTotal=()=>sum(Object.keys(S.ch.saved));
const addMonth=(d,day)=>{const[y,m]=d.split('-').map(Number),l=new Date(y,m+1,0).getDate();return new Date(y,m,Math.min(day,l)).toLocaleDateString('sv')};
const days=d=>Math.round((new Date(d)-new Date(today()))/864e5);
/* One ledger feeds balances, reports and CSV, so nothing is counted twice */
function ledger(){const L=[],add=(d,type,name,a,acct)=>L.push({d,type,name,a:r(a),acct});
S.income.forEach(x=>add(x.date,'Income',x.name,x.amount,x.acct));
S.expense.forEach(x=>add(x.date,'Expense',x.name,x.amount,x.acct));
[['bill','Bill payment'],['debt','Debt payment'],['recv','Collection'],['goal','Savings'],['card','Card payment']].forEach(([c,t])=>S[c].forEach(x=>hist(x).forEach(h=>h.kind!=='charge'&&add(h.d,t,x.name,h.a,h.acct))));
Object.entries(S.ch.saved).forEach(([n,d])=>add(d,'Challenge','Day '+n,n));return L}
function totals(p){const L=ledger().filter(x=>(x.d||'').startsWith(p)),t=k=>sum(L.filter(x=>k.includes(x.type)).map(x=>x.a));
const o={inc:t(['Income']),exp:t(['Expense','Bill payment','Card payment']),sav:t(['Savings','Challenge']),debt:t(['Debt payment']),col:t(['Collection'])};o.flow=r(o.inc+o.col-o.exp-o.debt-o.sav);return o}
const balance=a=>r(+a.opening+sum(ledger().filter(x=>x.acct===a.id).map(x=>['Income','Collection'].includes(x.type)?x.a:-x.a)));
/* forms */
function form(title,fields,vals,done){const d=$('#dlg');d.innerHTML=`<form><h2>${title}</h2>${fields.map(([k,l,t='text',o])=>{const v=vals[k]??(t==='date'?today():'');
return `<label>${l}${t==='select'?`<select name="${k}">${o.map(([a,b])=>`<option value="${a}" ${a==v?'selected':''}>${esc(b)}</option>`).join('')}</select>`:`<input name="${k}" type="${t}" value="${esc(v)}" ${t==='number'?'step="0.01" min="0" inputmode="decimal"':''} ${k==='note'?'':'required'}>`}</label>`}).join('')}<div class="acts"><button class="pri">Save</button><button type="button" data-do="close">Cancel</button></div></form>`;
d.querySelector('form').onsubmit=e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));fields.forEach(f=>f[2]==='number'&&(o[f[0]]=r(o[f[0]])));if(done(o)!==false){d.close();save()}};d.showModal()}
const acctF=()=>['acct','Bank account','select',[['','None / cash'],...S.account.map(a=>[a.id,a.name])]];
const N=['name','Name'],A=['amount','Amount (₱)','number'],opt=(a)=>a.map(x=>[x,x]);
const F={income:()=>[['name','Source (e.g. Salary)'],A,['freq','Frequency','select',opt(['Semi-monthly','Monthly','Weekly','Daily','One-time'])],['date','Date received','date'],acctF()],
expense:()=>[['name','What for'],A,['date','Date','date'],acctF()],
account:()=>[N,['opening','Starting balance (₱)','number']],
goal:()=>[['name','Goal name'],['target','Target (₱)','number']],
debt:()=>[['name','Creditor'],['note','Reason'],['amount','Amount borrowed (₱)','number'],['already','Paid before using this app (₱)','number'],['due','Due date','date']],
recv:()=>[['name','Person'],['note','Note'],['amount','Amount lent (₱)','number'],['already','Returned before using this app (₱)','number'],['date','Date borrowed','date'],['due','Expected payment date','date']],
bill:()=>[['name','Bill name'],['cat','Category (skip cards listed under Cards)','select',opt(['Electricity','Water','Internet','Phone','Insurance','Subscriptions','Credit Card','Other'])],A,['due','Due date','date'],['recur','Repeats','select',[['1','Monthly'],['','One-time']]]],
card:()=>[['name','Card / bank'],['limit','Credit limit (₱)','number'],['opening','Balance owed today (₱)','number'],['total','Total amount due (₱)','number'],['min','Minimum due (₱)','number'],['stmt','Statement date','date'],['due','Payment due date','date']]};
function edit(c,id){const x=id?find(c,id):{};form((id?'Edit ':'Add ')+({recv:'receivable',goal:'savings goal'}[c]||c),F[c](),x,o=>{if(o.due)o.day=+o.due.slice(8);if(c==='card'&&(!id||o.total!==x.total||o.due!==x.due))o.since=hist(x).length;id?Object.assign(x,o):S[c].push({id:uid(),hist:[],...o})})}
function move(c,id,kind){const x=find(c,id),max=c==='goal'&&kind==='out'?goalBal(x):c==='debt'||c==='recv'?left(x):c==='bill'?x.amount:cardBal(x);
const title={in:'Deposit',out:'Withdraw',charge:'Card purchase',pay:c==='recv'?'Record collection':'Record payment'}[kind];
form(title,[A,['d','Date','date'],...(kind==='charge'?[['note','What for']]:[acctF()])],{amount:kind==='pay'&&c!=='card'?max:''},o=>{
if(!o.amount||(!['in','charge'].includes(kind)&&o.amount>max)){alert('Enter an amount from ₱0.01 to '+P(['in','charge'].includes(kind)?1e9:max));return false}
const h={id:uid(),d:o.d,a:kind==='out'?-o.amount:o.amount,acct:o.acct,note:o.note,kind};
if(c==='bill'){h.for=x.due;if(x.recur)x.due=addMonth(x.due,x.day);else x.done=true}(x.hist=hist(x)).push(h)})}
/* views */
const bar=p=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p||0))}%"></i></div>`;
const btn=(l,d,c,id,k,cls='')=>`<button class="${cls}" data-do="${d}" data-c="${c||''}" data-id="${id||''}" data-k="${k||''}">${l}</button>`;
const stat=(l,v)=>`<div class="card"><small>${l}</small><b class="big ${v<0?'bad':''}">${P(v)}</b></div>`;
const history=(c,x)=>hist(x).length?`<details><summary>History (${hist(x).length})</summary>${hist(x).map(h=>`<div class="row"><small>${D(h.d)} ${h.kind==='charge'?'purchase: '+esc(h.note):h.kind==='out'?'withdrawal':''}</small><span>${P(Math.abs(h.a))} ${btn('✕','unpay',c,x.id,h.id)}</span></div>`).join('')}</details>`:'';
const soon=x=>{const n=days(x.due);return n<0?`<span class="bad">Overdue ${-n}d</span>`:n<=7?`<span class="bad">Due in ${n}d</span>`:'Due '+D(x.due)};
function item(c,x){let v,info,p,acts='';
if(c==='income'||c==='expense'){v=x.amount;info=D(x.date)+(x.freq?', '+x.freq:'')}
if(c==='account'){v=balance(x);info='Current balance'}
if(c==='goal'){v=goalBal(x);p=v/x.target*100;info=`${Math.floor(p||0)}% of ${P(x.target)}`;acts=btn('Deposit','move',c,x.id,'in','pri')+btn('Withdraw','move',c,x.id,'out')}
if(c==='debt'||c==='recv'){v=left(x);p=paid(x)/x.amount*100;const st=v<=0?(c==='debt'?'Fully Paid':'Fully Collected'):paid(x)?'Partially Paid':'Unpaid';info=`${st}. ${esc(x.note)}<br>${P(paid(x))} of ${P(x.amount)}. ${x.date?'Lent '+D(x.date)+'. ':''}${v>0?soon(x):''}`;if(v>0)acts=btn(c==='debt'?'Pay':'Collect','move',c,x.id,'pay','pri')}
if(c==='bill'){v=x.amount;info=`${esc(x.cat)}, ${x.done?'PAID':'UNPAID. '+soon(x)}`;if(!x.done)acts=btn('Mark paid','move',c,x.id,'pay','pri')}
if(c==='card'){v=cardBal(x);p=v/x.limit*100;const since=sum(hist(x).slice(x.since||0).filter(h=>h.kind!=='charge').map(h=>h.a)),st=since>=x.total?'Paid':since>0?'Partially Paid':'Unpaid';info=`Available ${P(x.limit-v)} of ${P(x.limit)}<br>Total due ${P(x.total)}, minimum ${P(x.min)}, ${st}<br>Statement ${D(x.stmt)}. ${st==='Paid'?'':soon(x)}`;acts=btn('Pay','move',c,x.id,'pay','pri')+btn('Add purchase','move',c,x.id,'charge')}
return `<div class="card"><div class="row"><strong>${esc(x.name)}</strong><b>${P(v)}</b></div><small>${info}</small>${p!=null?bar(p):''}${history(c,x)}<div class="acts">${acts}${btn('Edit','edit',c,x.id)}${btn('Delete','del',c,x.id)}</div></div>`}
const list=(c,label,items=S[c])=>`<div class="acts">${btn('Add '+label,'edit',c,'',' ','pri')}</div><p></p>`+(items.map(x=>item(c,x)).join('')||`<div class="card"><small>Nothing here yet. Tap “Add ${label}” to start.</small></div>`);
const seg=(k,o)=>{sub[k]||=o[0][0];return `<div class="seg">${o.map(([v,l])=>btn(l,'sub',k,'',v,sub[k]===v?'on':'')).join('')}</div>`};
const upcoming=()=>[...S.bill.filter(x=>!x.done),...S.card.filter(x=>cardBal(x)>0)].sort((a,b)=>a.due.localeCompare(b.due)).slice(0,5);
function challenge(){const t=chTotal(),n=Object.keys(S.ch.saved).length;return `<div class="card"><small>365-day challenge, started ${D(S.ch.start)}</small><b class="big">${P(t)} of ₱66,795</b>${bar(t/667.95)}<small>${(t/667.95).toFixed(1)}% saved, ${n}/365 days, ${P(66795-t)} to go</small>${n===365?'<p>🎉 Goal reached! You saved ₱66,795.</p>':''}</div>`}
const V={
home(){const m=totals(month),next=(()=>{const d=new Date(),k=d.getDate();return new Date(d.getFullYear(),d.getMonth()+(k>25?1:0),k<=10||k>25?10:25).toLocaleDateString('sv')})();
return `<h1>My Money Journal</h1><small>Next payday ${D(next)}</small><div class="two">${stat('Income this month',m.inc)}${stat('Expenses this month',m.exp)}${stat('Total savings',sum([chTotal(),...S.goal.map(goalBal)]))}${stat('I owe (incl. cards)',sum([...S.debt.map(left),...S.card.map(cardBal)]))}${stat('Owed to me',sum(S.recv.map(left)))}${stat('Budget left',S.budget?r(S.budget-m.exp):m.flow)}</div>
<div class="card"><small>Spent ${P(m.exp)} of ${S.budget?P(S.budget)+' budget':P(m.inc)+' income'}</small>${bar(m.exp/(S.budget||m.inc)*100)}${btn('Set monthly budget','budget')}</div><h2>Upcoming bills</h2>${upcoming().map(x=>`<div class="card row"><span>${esc(x.name)}<br><small>${soon(x)}</small></span><b>${P(x.cat?x.amount:cardBal(x))}</b></div>`).join('')||'<small>No unpaid bills.</small>'}<h2>Savings challenge</h2>${challenge()}<div class="acts">${btn('Reports','tab','','','reports','pri')}${btn('Backup and export','tab','','','data')}</div>`},
savings(){const s=seg('savings',[['ch','365 challenge'],['goal','My goals']]);return '<h1>Savings</h1>'+s+(sub.savings==='goal'?list('goal','goal'):challenge()+`<div class="grid">${Array.from({length:365},(_,i)=>btn(i+1,'day','','',i+1,S.ch.saved[i+1]?'on':'')).join('')}</div><p><small>Tap a day to mark ₱ equal to its number as saved. Tap again to undo or change the date.</small></p><div class="acts">${btn('Set start date','start')}${btn('Reset challenge','reset')}</div>`)},
tx(){const s=seg('tx',[['income','Income'],['expense','Expenses'],['account','Accounts']]),c=sub.tx;return '<h1>Transactions</h1>'+s+list(c,c,c==='account'?S[c]:[...S[c]].sort((a,b)=>b.date.localeCompare(a.date)))},
debts(){const s=seg('debts',[['debt','I owe'],['recv','Owed to me'],['card','Cards']]),c=sub.debts;return '<h1>Debts</h1>'+s+list(c,{debt:'debt',recv:'receivable',card:'card'}[c])},
bills(){return '<h1>Bills</h1>'+list('bill','bill',[...S.bill].sort((a,b)=>!!a.done-!!b.done||a.due.localeCompare(b.due)))},
reports(){const y=month.slice(0,4),rows=m=>[['Income',m.inc],['Expenses',m.exp],['Saved',m.sav],['Debt payments',m.debt],['Collected',m.col],['Cash flow',m.flow]].map(([a,b])=>`<div class="row"><span>${a}</span><b class="${b<0?'bad':''}">${P(b)}</b></div>`).join(''),
ms=Array.from({length:12},(_,i)=>totals(y+'-'+String(i+1).padStart(2,'0'))),max=Math.max(1,...ms.flatMap(m=>[m.inc,m.exp]));
return `<h1>Reports</h1><label>Month<input type="month" id="month" value="${month}"></label><div class="card">${rows(totals(month))}</div><h2>Year ${y}</h2><div class="card">${rows(totals(y))}</div><div class="card"><small>Income (dark) and expenses (light) by month</small><div style="display:flex;gap:4px;height:120px;align-items:flex-end">${ms.map(m=>`<div style="flex:1;display:flex;height:100%;align-items:flex-end;gap:1px">${[m.inc,m.exp].map((v,i)=>`<i style="flex:1;height:${v/max*100}%;background:${i?'#cdbba3':'#8c735a'}"></i>`).join('')}</div>`).join('')}</div><div class="row">${[...'JFMAMJJASOND'].map(a=>`<small>${a}</small>`).join('')}</div></div><h2>Outstanding today</h2><div class="two">${stat('Debts and cards',sum([...S.debt.map(left),...S.card.map(cardBal)]))}${stat('Receivables',sum(S.recv.map(left)))}</div>`},
data(){return `<h1>Backup and export</h1><div class="card"><small>Your records stay on this iPhone. Back up to Files or iCloud Drive every payday.</small><div class="acts">${btn('Save backup (JSON)','backup','','','','pri')}${btn('Export CSV','csv')}</div><label>Restore from backup<input type="file" id="restore" accept=".json,application/json"></label></div>`}};
function render(){$('#app').innerHTML=V[tab]();$('#nav').innerHTML=[['home','⌂','Home'],['savings','◎','Savings'],['tx','⇄','Transactions'],['debts','◇','Debts'],['bills','▤','Bills']].map(([k,i,l])=>btn(`<span>${i}</span>${l}`,'tab','','',k,tab===k?'on':'')).join('')}
async function give(name,text,type){const f=new File([text],name,{type});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}return}const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click()}
const act={tab:(c,i,k)=>{tab=k;render();scrollTo(0,0)},sub:(c,i,k)=>{sub[c]=k;render()},close:()=>$('#dlg').close(),edit:(c,i)=>edit(c,i),move,
del:(c,i)=>{if(confirm('Delete this record and its history?')){S[c]=S[c].filter(x=>x.id!==i);save()}},
unpay:(c,i,k)=>{if(!confirm('Remove this entry?'))return;const x=find(c,i),h=hist(x).find(h=>h.id===k);if(c==='bill'){if(x.hist.at(-1)!==h)return alert('Remove the latest payment first.');x.due=h.for;x.done=false}if(c==='card'&&x.hist.indexOf(h)<x.since)x.since--;x.hist=x.hist.filter(y=>y!==h);save()},
day:(c,i,n)=>{const d=S.ch.saved[n];form(`Day ${n}: ${P(+n)}`,[['d','Date saved','date'],...(d?[['s','Status','select',[['1','Saved'],['','Not saved (undo)']]]]:[])],{d:d||today(),s:'1'},o=>{o.s===''?delete S.ch.saved[n]:S.ch.saved[n]=o.d})},
start:()=>form('Challenge start date',[['start','Start date','date']],S.ch,o=>{S.ch.start=o.start}),
reset:()=>{if(confirm('Clear all saved days? This cannot be undone.')){S.ch.saved={};save()}},
budget:()=>form('Monthly budget',[['budget','Budget (₱)','number']],S,o=>{S.budget=o.budget}),
backup:()=>give(`money-journal-${today()}.json`,JSON.stringify(S),'application/json'),
csv:()=>give('money-journal.csv','\ufeffDate,Type,Name,Amount,Account\n'+ledger().sort((a,b)=>a.d.localeCompare(b.d)).map(x=>[x.d,x.type,x.name,x.a,S.account.find(a=>a.id===x.acct)?.name||''].map(v=>{v=String(v);if(/^[=+@]/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`}).join(',')).join('\n'),'text/csv')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)act[b.dataset.do](b.dataset.c,b.dataset.id,b.dataset.k)});
document.addEventListener('change',async e=>{if(e.target.id==='month'&&e.target.value){month=e.target.value;render()}
if(e.target.id==='restore'){try{const o=JSON.parse(await e.target.files[0].text());if(!['income','expense','account','goal','debt','recv','bill','card'].every(k=>Array.isArray(o[k]))||!o.ch?.saved)throw 0;if(confirm('Replace everything on this phone with this backup?')){S=o;save()}}catch(x){alert('That file is not a Money Journal backup.')}}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');navigator.storage?.persist?.();render();
