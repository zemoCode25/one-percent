/* ═══════════════════════════════════════════════════════════════
   Calendar module: Day / 3 Day / Month / List views, overlapping
   event layout, event + task sheets, reminders and push simulation.
   Loaded BEFORE app.js; everything here runs only when called, so it
   can freely use app.js globals (ic, esc, uid, TODAY, SPLIT, A, toast…).
   ═══════════════════════════════════════════════════════════════ */
const HOUR=52;                      // px per hour in the time grid
const TINTS={sage:'var(--event-sage)',stone:'var(--event-stone)',sand:'var(--event-sand)',mist:'var(--event-mist)'};
const REMINDER_OPTS=[[0,'At start'],[5,'5 min'],[10,'10 min'],[30,'30 min'],[60,'1 hr'],[1440,'1 day']];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const CAL_OVERLAYS=['event','detail','permission','askPush'];

/* ── Date + time helpers (day offsets are relative to Sat 6 Sep 2025) ── */
const dateOf=off=>new Date(2025,8,6+off);
const offOfDate=d=>Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-dateOf(0))/864e5);
const isoOf=off=>{const d=dateOf(off);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const offOf=iso=>{const [y,m,d]=iso.split('-').map(Number);return offOfDate(new Date(y,m-1,d))};
const wdOf=off=>(((TODAY+off)%7)+7)%7;          // Mon-based weekday index
const hm=m=>`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;
const toHHMM=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const parseHM=v=>{if(!v)return null;const [h,m]=v.split(':').map(Number);return isNaN(h)?null:h*60+(m||0)};
const dayLabel=off=>{const d=dateOf(off);return `${DOW[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`};
const relDay=off=>off===0?'Today':off===1?'Tomorrow':off===-1?'Yesterday':dayLabel(off);
const remLabel=m=>m===0?'At start':m>=1440?`${m/1440} day before`:m>=60?`${m/60} hr before`:`${m} min before`;
const shortRem=m=>m===0?'at start':m>=1440?`${m/1440}d`:m>=60?`${m/60}h`:`${m}m`;
// The prototype's switch can hide reminders, to compare.
const remOn=s=>!!s.remUI;
// Without a time there is nothing to count back from, so it counts from 9:00 and only whole days make sense.
const UNTIMED_OPTS=[[0,'On the day, 9:00'],[1440,'Day before, 9:00']];
const remOpts=timed=>timed?REMINDER_OPTS:UNTIMED_OPTS;
const keepRems=(list,timed)=>(list||[]).filter(m=>remOpts(timed).some(([o])=>o===m));
const remText=(list,timed)=>timed?list.map(remLabel).join(', '):list.map(m=>UNTIMED_OPTS.find(([o])=>o===m)?.[1]).filter(Boolean).join(', ');
// Chips that can be combined. `a` is the action a tap runs.
const remChips=(list,timed,a,sm)=>`<div class="chips" role="group" aria-label="Reminders" ${sm?'style="margin-top:0"':''}>${remOpts(timed).map(([m,l])=>`<button class="chip ${sm?'sm ':''}${list.includes(m)?'on':''}" role="checkbox" aria-checked="${list.includes(m)}" data-a="${a}" data-x="${m}">${l}</button>`).join('')}</div>`;
const toggleRem=(list,x)=>{const m=+x;return list.includes(m)?list.filter(r=>r!==m):[...list,m].sort((a,b)=>a-b)};
const evTimed=f=>f.kind==='event'?!f.allDay:f.dueOn||f.frameOn;
// The first save with a reminder asks once; after that Profile has the switch.
function askForPush(i,list){
  const s=i.state;
  if(!remOn(s)||!list.length||s.notif.enabled||s.notif.asked) return;
  s.overlay='askPush';i.anim=true;
}
const REPEAT_LABEL={none:'None',daily:'Daily',weekly:'Weekly',biweekly:'Bi-weekly',monthly:'Monthly',yearly:'Yearly'};
const REPEAT_TEXT={daily:'every day',weekly:'every week',biweekly:'every 2 weeks',monthly:'every month',yearly:'every year'};
const REPEATS=['none','daily','weekly','biweekly','monthly','yearly'];
const CURRENCY='₱';
const money=n=>CURRENCY+n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const evKey=it=>`${it.kind}:${it.id??0}:${it.day}`;

/* ── Seed data ── */
function seedEvents(){return [
  {id:uid(),title:'Standup',day:0,start:540,end:570,color:'mist',reminders:[10],repeat:'none',notes:''},
  {id:uid(),title:'Design review',day:0,start:555,end:630,color:'sage',reminders:[10],repeat:'none',notes:'Walk through the Daily prototype'},
  {id:uid(),title:'Dentist',day:0,start:600,end:660,color:'sand',reminders:[30,60],repeat:'none',notes:''},
  {id:uid(),title:'Lunch with Sam',day:0,start:750,end:810,color:'stone',reminders:[30],repeat:'none',notes:''},
  {id:uid(),title:'Deep work',day:0,start:840,end:960,color:'sage',reminders:[0],repeat:'none',notes:''},
  {id:uid(),title:'Grocery run',day:0,start:990,end:1035,color:'stone',reminders:[10],repeat:'none',notes:''},
  {id:uid(),title:'Evening walk',day:-10,start:1170,end:1200,color:'sage',reminders:[0],repeat:'daily',notes:''},
  {id:uid(),title:'Team sync',day:-5,start:600,end:645,color:'mist',reminders:[10],repeat:'weekly',notes:''},
  {id:uid(),title:'Haircut',day:-2,start:720,end:765,color:'stone',reminders:[60],repeat:'none',notes:''},
  {id:uid(),title:'Brunch',day:1,start:660,end:750,color:'sand',reminders:[60],repeat:'none',notes:''},
  {id:uid(),title:'Meal prep',day:1,start:900,end:960,color:'stone',reminders:[],repeat:'none',notes:''},
  {id:uid(),title:'Physio',day:3,start:1020,end:1080,color:'mist',reminders:[30],repeat:'none',notes:''},
  {id:uid(),title:"Mum's birthday",day:9,allDay:true,color:'sage',reminders:[1440],repeat:'none',notes:''},
]}
// Due dates/times for the seeded todos (by title).
const TODO_DUE={'Renew passport':{day:0,time:1020,reminders:[30]},'Call Mum':{day:0,time:1155,reminders:[10]},'Draft Q4 goals':{day:0,time:1080,from:690,to:735,reminders:[]},'30-min reading block':{day:0,time:null,from:1260,to:1290,repeat:'daily',anchor:-5,log:{'-5':1,'-3':1,'-2':1,'-1':1},reminders:[]}};
// Bills are tasks in the Bills category, with an optional amount.
// `log` holds the turns already done; a paid bill keeps what it cost, so later edits never touch it.
const billTask=b=>({id:uid(),cat:'Bills',pri:'Medium',done:false,added:0,time:null,reminders:[],notes:'',log:{},repeat:'monthly',...b,anchor:b.day,added:Math.min(0,b.day)});
const seedBills=()=>[
  billTask({title:'Internet',amount:1699,day:-33,pri:'High',log:{'-33':{on:-34,amount:1699}}}),
  billTask({title:'Water',amount:640,day:0}),
  billTask({title:'Phone plan',amount:999,day:2}),
  billTask({title:'Rent',amount:15000,day:4,notes:'Transfer to the landlord'}),
  billTask({title:'Electricity',amount:null,day:9,notes:'Amount changes every month'}),
].map(t=>{t.day=nextUnpaid(t);return t});

/* ── Collect everything that lands on a day ── */
// Monthly and yearly keep the first date's day number; shorter months use their last day.
function occurs(e,off){
  if(off<=e.day||e.repeat==='none') return off===e.day;
  if(e.repeat==='daily') return true;
  if(e.repeat==='weekly'||e.repeat==='biweekly') return (off-e.day)%(e.repeat==='weekly'?7:14)===0;
  const a=dateOf(e.day), d=dateOf(off), last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  return d.getDate()===Math.min(a.getDate(),last)&&(e.repeat==='monthly'||d.getMonth()===a.getMonth());
}
/* ── Bills ── */
const isBill=t=>t.cat==='Bills';
const billRuns=t=>isBill(t)&&repeats(t);   // a repeating bill
const BILL_EARLY=3;                 // days before the due date a repeating bill shows on Today
function nextUnpaid(t){let off=t.anchor;while(!occurs({day:t.anchor,repeat:t.repeat},off)||t.log[off])off++;return off}
const parseAmount=v=>{const n=parseFloat(String(v??'').replace(/,/g,''));return n>0?Math.round(n*100)/100:null};
// Whether a task's turn on a day is done, and what it cost.
const turnDone=(t,off)=>billRuns(t)?!!t.log[off]:t.done;
const turnAmount=(t,off)=>!isBill(t)?null:billRuns(t)&&t.log[off]?t.log[off].amount??null:t.amount??null;
const amountField=(v,key)=>`<label class="amt"><span class="eyebrow">Amount · optional</span><div class="input"><span style="margin-right:8px">${CURRENCY}</span><input type="text" inputmode="decimal" data-in="${key}" value="${esc(v)}" placeholder="Leave empty if it varies" aria-label="Amount"></div></label>`;
// Today's rows. A task is one row; a repeating bill has a row for every unpaid due
// date up to 3 days ahead (two missed months are two rows), plus what was paid today.
function todayRows(s){
  const out=[], row=(t,day,done)=>out.push({...t,day,done,amount:turnAmount(t,day)});
  for(const t of s.todos){
    if(t.ended) continue;
    if(!billRuns(t)){row(t,t.day,t.done);continue}
    for(let off=t.anchor;off<=BILL_EARLY;off++) if(occurs({day:t.anchor,repeat:t.repeat},off)&&!t.log[off]) row(t,off,false);
    for(const k in t.log) if(t.log[k].on===0) row(t,+k,true);
  }
  return out;
}
/* ── Repeating tasks ── */
// `anchor` is the first day; `day` and `done` are the current turn: the latest
// one up to today, so a missed turn is replaced by the next instead of piling up.
function setTaskRepeat(t,day,repeat){
  if(repeats(t)&&t.done) t.log[t.day]={on:0,amount:t.amount??null};
  if(day==null||!repeat||repeat==='none'){t.day=day??undefined;t.repeat='none';delete t.anchor;return}
  t.repeat=repeat;t.anchor=day;t.log=t.log||{};t.day=day;
  for(let off=0;off>day;off--) if(occurs({day,repeat},off)){t.day=off;break}
  if(isBill(t)){t.day=nextUnpaid(t);t.done=false} else t.done=!!t.log[t.day];
}
const repeats=t=>!!t.repeat&&t.repeat!=='none'&&t.day!=null;
/* ── Task times: a due time, a timeframe, both or neither ── */
const taskTime=(due,from,to)=>[from!=null?`${hm(from)}–${hm(to)}`:'',due!=null?`${from!=null?'due':'Due'} ${hm(due)}`:''].filter(Boolean).join(' · ');
const taskTimeErr=(due,from,to)=>from!=null&&to<=from?'The end has to be after the start.':from!=null&&due!=null&&due<to?'It’s due before the timeframe ends.':'';
// Turning one on fills it in from the other: due when the timeframe ends, or a timeframe that ends when it's due.
const frameFor=due=>{const from=Math.max(0,due-60);return [from,Math.max(from+15,due)]};
const formTimes=f=>[f.dueOn?f.due:null,f.frameOn?f.start:null,f.frameOn?f.end:null];
const formErr=f=>f.kind==='event'?(!f.allDay&&f.end<=f.start?'The end has to be after the start.':''):f.kind==='task'?taskTimeErr(...formTimes(f)):'';
const timeChips=(due,frame,act,sm)=>`<div class="chips" role="group" aria-label="Time">${[['due','Due at',due],['frame','Timeframe',frame]].map(([k,l,on])=>`<button class="chip ic-chip ${sm?'sm':''} ${on?'on':''}" role="checkbox" aria-checked="${!!on}" data-a="${act}" data-x="${k}">${ic(on?'check':'plus',2.6)}${l}</button>`).join('')}</div>`;
function itemsForDay(s,off){
  const all=[],timed=[],now=s.nowMin;
  const sp=s.schedule[wdOf(off)];
  const wdone=off===0?s.sessionDone:(off<0&&off>=-TODAY&&s.doneDays.includes(wdOf(off)));
  // The schedule shows on today and later only. A past day shows what was logged, never "missed".
  if(off>=0) all.push({key:'split'+off,kind:'split',day:off,title:sp?`${SPLIT[sp]} day`:'Rest day',rest:!sp,done:!!(wdone&&sp)});
  for(const e of s.events) if(occurs(e,off)){
    const it={kind:'event',id:e.id,day:off,title:e.title,start:e.allDay?null:e.start,end:e.allDay?null:e.end,color:e.color,reminders:e.reminders,repeat:e.repeat};
    if(e.allDay) all.push(it);
    else {it.live=off===0&&e.start<=now&&now<e.end;it.past=off<0||(off===0&&e.end<=now);timed.push(it)}
  }
  for(const t of s.todos){
    // A repeating task: past days show the turns that were done, later days the turns to come.
    // Every due date of a repeating bill shows, paid or not, and can be paid early.
    const rep=repeats(t), bill=billRuns(t), turn=rep&&!t.ended&&occurs({day:t.anchor,repeat:t.repeat},off);
    const past=rep&&!bill&&off<t.day&&!!t.log[off], future=rep&&!bill&&off>t.day&&turn;
    if(bill?!turn&&!t.log[off]:t.ended?!past:t.day!==off&&!past&&!future) continue;
    const it={kind:'task',id:t.id,day:off,title:t.title,done:past||(!future&&turnDone(t,off)),bill:isBill(t),amount:turnAmount(t,off),over:isBill(t)&&off<0&&!turnDone(t,off),fixed:past||future,repeat:rep?t.repeat:'none',due:t.time??null,framed:t.from!=null,start:t.from??t.time??null,end:t.to??(t.time!=null?t.time+30:null),reminders:t.reminders||[]};
    (it.start==null?all:timed).push(it);
  }
  if(wdone&&sp){
    const dur=off===0?s.lastDuration:36+((off*-7)%9);
    const end=off===0?(s.sessionEndMin??462):420+dur;
    timed.push({kind:'work',day:off,title:`${SPLIT[sp]} session`,start:Math.max(0,end-dur),end,sub:`${dur} min`,past:true});
  }
  if(off===0&&s.session){
    const el=Math.max(1,Math.round((Date.now()-s.session.startedAt)/60000)),st=Math.max(0,now-el);
    timed.push({kind:'work',day:0,title:`${SPLIT[s.session.split]} session`,start:st,end:Math.max(st+20,now),live:true,sub:'In progress'});
  }
  timed.sort((a,b)=>a.start-b.start||b.end-a.end);
  return {all,timed};
}

/* ── Overlap layout: cluster → greedy columns → expand into free columns ── */
function layout(items){
  let cluster=[],colsEnd=[],clusterEnd=-1;
  const flush=()=>{
    const n=colsEnd.length;
    for(const it of cluster){
      it.cols=n;let span=1;
      for(let c=it.col+1;c<n;c++){if(cluster.some(o=>o.col===c&&o.start<it._e&&o._e>it.start))break;span++}
      it.span=span;
    }
    cluster=[];colsEnd=[];clusterEnd=-1;
  };
  for(const it of items){
    it._e=Math.max(it.end,it.start+25);
    if(cluster.length&&it.start>=clusterEnd) flush();
    let c=colsEnd.findIndex(e=>e<=it.start);
    if(c<0){c=colsEnd.length;colsEnd.push(0)}
    colsEnd[c]=it._e;it.col=c;cluster.push(it);clusterEnd=Math.max(clusterEnd,it._e);
  }
  if(cluster.length) flush();
  return items;
}

/* ── Rendering ── */
// Only the current turn can be ticked; later ones show the repeat icon instead.
const taskBox=it=>it.fixed?`<span class="evb-cb ${it.done?'':'rep'}">${ic(it.done?'check':'repeat',it.done?3.4:2.4)}</span>`:`<span class="evb-cb" data-a="calTask" data-x="${it.id}:${it.day}">${it.done?ic('check',3.4):''}</span>`;
function boxHTML(it){
  const top=it.start/60*HOUR, h=Math.max(22,(it._e-it.start)/60*HOUR-2);
  const l=it.col/it.cols*100, w=it.span/it.cols*100;
  const cls=it.kind==='work'?'work':it.kind==='task'?`task${it.done?' done':''}`:`t-${it.color}`;
  const time=it.kind==='task'?taskTime(it.due,it.framed?it.start:null,it.end):`${hm(it.start)}–${hm(it.end)}`;
  return `<div class="evb ${cls} ${it.live?'live':''} ${it.past&&it.kind!=='work'?'past':''}" style="top:${top}px;height:${h}px;left:calc(${l}% + 2px);width:calc(${w}% - 4px)" data-a="evOpen" data-x="${evKey(it)}">
    ${it.kind==='task'?taskBox(it):''}
    <b>${esc(it.title)}</b>${h>=36?`<span>${it.sub||time}</span>`:''}</div>`;
}
function timeGrid(s,days){
  const cols=days.map(off=>{
    const {timed}=itemsForDay(s,off);layout(timed);
    const now=off===0?`<div class="now" style="top:${s.nowMin/60*HOUR}px"></div>`:'';
    return `<div class="tg-col" data-a="slot" data-x="${off}">${timed.map(boxHTML).join('')}${now}</div>`;
  }).join('');
  const hours=Array.from({length:23},(_,i)=>`<span style="top:${(i+1)*HOUR}px">${i+1}:00</span>`).join('');
  const anchor=days.includes(0)?Math.max(0,s.nowMin-90):450;
  const none=days.every(off=>{const {all,timed}=itemsForDay(s,off);return !timed.length&&all.every(x=>x.kind==='split')});
  return `<div class="tg" style="height:${24*HOUR}px">${none?`<p class="tg-none" style="top:${(anchor+150)/60*HOUR}px">Nothing planned.<br>Tap a time to add something.</p>`:''}<div class="tg-hours">${hours}</div><div class="tg-cols" style="grid-template-columns:repeat(${days.length},1fr)">${cols}</div><i class="js-anchor" style="position:absolute;top:${anchor/60*HOUR}px"></i></div>`;
}
function allDayRow(s,days){
  const cols=days.map(off=>{
    const {all}=itemsForDay(s,off);
    return `<div class="ad-col">${all.map(it=>{
      if(it.kind==='split') return `<button class="adc wo ${it.done?'done':''} ${it.rest?'rest':''}" data-a="evOpen" data-x="${evKey(it)}">${it.rest?'':ic('train',2)}<span>${it.rest?'Rest':days.length>1?SPLIT[s.schedule[wdOf(off)]]:it.title}${it.done&&days.length===1?' · done':''}</span></button>`;
      if(it.kind==='task') return `<button class="adc task ${it.done?'done':''} ${it.over?'over':''}" data-a="evOpen" data-x="${evKey(it)}">${taskBox(it)}<span>${esc(it.title)}</span>${days.length===1&&it.amount!=null?`<em>${money(it.amount)}</em>`:''}</button>`;
      return `<button class="adc t-${it.color}" data-a="evOpen" data-x="${evKey(it)}"><span>${esc(it.title)}</span></button>`;
    }).join('')}</div>`;
  }).join('');
  return `<div class="ad"><span class="ad-l">all-day</span><div class="ad-cols" style="grid-template-columns:repeat(${days.length},1fr)">${cols}</div></div>`;
}
function weekStrip(s){
  const sel=s.cal.day, mon=sel-wdOf(sel);
  return `<div class="wk">${Array.from({length:7},(_,i)=>{
    const off=mon+i, d=dateOf(off), day=itemsForDay(s,off), has=day.timed.length||day.all.some(x=>x.bill);
    const on=s.cal.view==='3day'?off>=sel&&off<sel+3:off===sel;
    return `<button class="wk-d ${on?'sel':''}" data-a="calDay" data-x="${off}"><span>${'MTWTFSS'[i]}</span><b>${d.getDate()}</b><i class="${off===0?'lime':has?'':'none'}"></i></button>`;
  }).join('')}</div>`;
}
function agRow(s,it){
  const t=it.kind==='split'?'':it.start==null?'All day':hm(it.start);
  const bar=it.kind==='event'?`t-${it.color}`:it.kind==='split'?`wo${it.done?' done':''}`:it.kind;
  let sub='';
  if(it.kind==='event') sub=(it.start==null?'All day':`${hm(it.start)}–${hm(it.end)}`)+(remOn(s)&&it.reminders.length?` · ${ic('bell',2)}${shortRem(it.reminders[0])}`:'')+(it.repeat!=='none'?` · ${ic('repeat',2)}${REPEAT_LABEL[it.repeat]}`:'');
  else if(it.kind==='task') sub=`${it.bill?`${ic('receipt',2)}${it.done?'Paid':it.over?'Overdue':'Bill'}${it.amount!=null?` · ${money(it.amount)}`:''}`:'Task'}${it.start!=null?` · ${taskTime(it.due,it.framed?it.start:null,it.end)}`:''}${it.repeat!=='none'?` · ${ic('repeat',2)}${REPEAT_LABEL[it.repeat]}`:''}${remOn(s)&&it.reminders.length?` · ${ic('bell',2)}${shortRem(it.reminders[0])}`:''}`;
  else if(it.kind==='split') sub=it.done?'Workout done':'Scheduled workout';
  else sub=it.sub;
  return `<div class="ag-r ${it.past?'past':''} ${it.done&&it.kind!=='split'?'done':''} ${it.over?'over':''}" data-a="evOpen" data-x="${evKey(it)}"><span class="ag-t">${t}</span><span class="ag-bar ${bar}"></span><div class="ag-m"><b>${esc(it.title)}</b><span>${sub}</span></div>${it.kind==='task'&&it.fixed&&!it.done?'':it.kind==='task'&&it.fixed?`<span class="cb">${ic('check',3)}</span>`:it.kind==='task'?`<span class="cb" data-a="calTask" data-x="${it.id}:${it.day}">${it.done?ic('check',3):''}</span>`:''}</div>`;
}
function dayAgenda(s,off){
  const {all,timed}=itemsForDay(s,off);
  return [...all.filter(it=>!(it.kind==='split'&&it.rest)),...timed].map(it=>agRow(s,it)).join('');
}
function listView(s){
  let out='';
  for(let off=s.cal.day;off<s.cal.day+14;off++){
    const rows=dayAgenda(s,off); if(!rows) continue;
    out+=`<div class="ag-day"><b>${dayLabel(off)}</b>${off===0?'<span class="today">Today</span>':off===1?'<span>Tomorrow</span>':''}</div>${rows}`;
  }
  return `<div class="ag">${out||'<div class="empty" style="margin-top:20px">Nothing in these two weeks. Tap + to add something.</div>'}</div>`;
}
function monthView(s){
  const d=dateOf(s.cal.day), y=d.getFullYear(), m=d.getMonth();
  const first=offOfDate(new Date(y,m,1)), start=first-wdOf(first);
  const weeks=Math.ceil((wdOf(first)+new Date(y,m+1,0).getDate())/7);
  let cells='';
  for(let i=0;i<weeks*7;i++){
    const off=start+i, dd=dateOf(off), inM=dd.getMonth()===m;
    const {all,timed}=itemsForDay(s,off);
    const split=all.find(x=>x.kind==='split');
    const list=[...all.filter(x=>x.kind!=='split'),...timed.filter(x=>x.kind!=='work')]; // workouts are the dot, not a bar
    const marker=timed.some(x=>x.kind==='work')?'done':split&&!split.rest&&!split.done?'sched':'';
    const bars=list.slice(0,2).map(x=>`<span class="mb ${x.kind==='event'?'t-'+x.color:x.kind} ${x.over?'over':''}">${x.bill?ic('receipt',2.2):''}${esc(x.title)}</span>`).join('');
    cells+=`<button class="mc ${inM?'':'out'} ${off===s.cal.day?'sel':''}" data-a="calDay" data-x="${off}"><div class="mc-h"><b class="${off===0?'today':''}">${dd.getDate()}</b>${marker?`<i class="mc-w ${marker}"></i>`:''}</div>${bars}${list.length>2?`<span class="more">+${list.length-2}</span>`:''}</button>`;
  }
  return `<div class="mh">${'MTWTFSS'.split('').map(x=>`<span>${x}</span>`).join('')}</div><div class="mg">${cells}</div>
    <div class="ag"><div class="ag-day"><b>${dayLabel(s.cal.day)}</b>${s.cal.day===0?'<span class="today">Today</span>':''}</div>${dayAgenda(s,s.cal.day)||'<p class="sheet-sub" style="padding:12px 0">Nothing planned.</p>'}</div>`;
}
function calendarScreen(inst){
  const s=inst.state, c=s.cal, v=c.view, d=dateOf(c.day);
  const mon=`${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  let eyebrow,title;
  if(v==='day'){eyebrow=c.day===0?`Today · ${mon}`:mon;title=`${DOW[d.getDay()]} ${d.getDate()}`}
  else if(v==='3day'){const e=dateOf(c.day+2);eyebrow=mon;title=`${d.getDate()}–${e.getDate()} ${MONTHS[e.getMonth()].slice(0,3)}`}
  else if(v==='month'){eyebrow=String(d.getFullYear());title=MONTHS[d.getMonth()]}
  else {eyebrow=`From ${relDay(c.day).toLowerCase()}`;title='Schedule'}
  const days=v==='3day'?[c.day,c.day+1,c.day+2]:[c.day];
  let body;
  if(inst.calState==='loading') body=calSkeleton(v);
  else if(v==='day') body=`<div class="cal-sticky">${allDayRow(s,days)}</div>`+timeGrid(s,days);
  else if(v==='3day') body=`<div class="cal-sticky"><div class="dh">${days.map(off=>{const x=dateOf(off);return `<button class="dh-d ${off===0?'today':''}" data-a="calOpenDay" data-x="${off}"><span>${DOW[x.getDay()]}</span><b>${x.getDate()}</b></button>`}).join('')}</div>`+allDayRow(s,days)+'</div>'+timeGrid(s,days);
  else if(v==='month') body=monthView(s);
  else body=listView(s);
  return `<div class="cal-head pad">
      <div class="rb" style="align-items:flex-end">
        <div style="min-width:0"><div class="eyebrow">${eyebrow}</div><h1 class="title" style="margin-top:6px;white-space:nowrap">${title}</h1></div>
        <div class="cal-nav">${c.day!==0?'<button class="pill-s" data-a="calToday">Today</button>':''}<button class="nav-c" data-a="calStep" data-x="-1" aria-label="Previous">${ic('left',2.4)}</button><button class="nav-c" data-a="calStep" data-x="1" aria-label="Next">${ic('right',2.4)}</button></div>
      </div>
      <div class="seg white sm" style="margin-top:16px">${[['day','Day'],['3day','3 Day'],['month','Month'],['list','List']].map(([k,l])=>`<button class="${v===k?'on':''}" data-a="calView" data-x="${k}">${l}</button>`).join('')}</div>
      ${v==='day'||v==='3day'?weekStrip(s):''}
    </div>
    <div class="cal-body js-calbody">${body}</div>`;
}
// Shown while a view's data is on its way; the header stays usable.
function calSkeleton(v){
  if(v==='month') return `<div class="mg sk-m">${'<div class="mc"><i class="sk" style="width:24px;height:24px;border-radius:50%"></i><i class="sk" style="height:14px"></i></div>'.repeat(35)}</div>`;
  if(v==='list') return `<div class="ag" style="padding-top:24px">${'<div class="ag-r"><i class="sk" style="width:46px;height:14px"></i><i class="sk" style="flex:1;height:36px"></i></div>'.repeat(7)}</div>`;
  return `<div class="ad"><span class="ad-l">all-day</span><div class="ad-cols"><i class="sk" style="height:32px"></i></div></div><div class="sk-t">${[[8,52],[84,78],[196,52],[280,104]].map(([t,h])=>`<i class="sk" style="top:${t}px;height:${h}px"></i>`).join('')}</div>`;
}
function upNextHTML(s){
  const {timed}=itemsForDay(s,0);
  // An event on now, else a task inside its timeframe, else whatever comes next, else the oldest overdue task.
  // After its timeframe a task waits for its due time; it's overdue only once both have passed.
  const m=s.nowMin, c=[];
  for(const it of timed){
    if(it.kind==='work'||it.done) continue;
    const task=it.kind==='task', inside=(!task||it.framed)&&it.start<=m&&it.end>m;
    if(inside) c.push({it,rank:task?1:0,at:it.start});
    else if(it.start>=m) c.push({it,rank:2,at:it.start,due:task&&!it.framed});
    else if(task&&it.due!=null&&it.due>=m) c.push({it,rank:2,at:it.due,due:true});
    else if(task) c.push({it,rank:3,at:it.due??it.start,due:it.due!=null});
  }
  c.sort((a,b)=>a.rank-b.rank||a.at-b.at); if(!c.length) return '';
  const {it:nx,rank,at,due}=c[0], over=rank===3, mins=at-m, live=rank<2||(!over&&mins===0);
  const when=over?'Overdue':live?'Now':mins<60?`in ${mins} min`:`in ${Math.floor(mins/60)} h${mins%60?` ${mins%60} min`:''}`;
  return `<button class="card upnext" data-a="calJump" data-x="0"><span class="un-bar ${nx.kind==='task'?'task':'t-'+nx.color} ${live?'live':''}"></span><div><span class="eyebrow">Up next · ${due?'Due ':''}${hm(at)}</span><b>${esc(nx.title)}</b></div><span class="un-when ${over?'over':live?'live':''}">${when}</span></button>`;
}

/* ── Sheets ── */
function newEventForm(s,o={}){
  let day=o.day??(s.screen==='calendar'?s.cal.day:0), start=o.start??540;
  // Today with no time picked: the next half hour, which after 23:30 is tomorrow.
  if(o.start==null&&day===0){start=(Math.floor(s.nowMin/30)+1)*30; if(start===1440){day=1;start=0}}
  return {id:null,editing:false,kind:o.kind||'event',title:'',day,start,end:Math.min(1439,start+60),allDay:false,
    dueOn:true,due:start,dueTouched:false,timeTouched:false,repeatTouched:false,frameOn:false,cat:'Personal',amount:'',
    reminders:remOn(s)&&s.notif.default>=0?[s.notif.default]:[],repeat:'none',color:'sage',notes:'',showNotes:false};
}
// Picking Bills suggests a monthly repeat and no set time, unless either was already chosen.
function billDefaults(f){
  const bill=f.kind==='task'&&f.cat==='Bills';
  if(!f.repeatTouched) f.repeat=bill?'monthly':'none';
  if(!f.timeTouched&&!f.dueTouched) f.dueOn=!bill;
}
function eventSheetHTML(s){
  const f=s.ev, isEv=f.kind==='event', bill=!isEv&&f.cat==='Bills', custom=f.day!==0&&f.day!==1, err=formErr(f), bad=!!err;
  const timeIn=(label,k,v)=>`<label><span class="eyebrow">${label}</span><div class="input"><input type="time" data-in="ev.${k}" value="${toHHMM(v)}"></div></label>`;
  const errHTML=`<p class="f-err js-everr" role="alert" ${bad?'':'hidden'}>${err}</p>`;
  const times=isEv?`<button class="toggle" data-a="evAllDay"><span>All day</span><span class="sw-t ${f.allDay?'on':''}"></span></button>
    ${f.allDay?'':`<div class="fields two">${timeIn('Starts','start',f.start)}${timeIn('Ends','end',f.end)}</div>${errHTML}`}`
    :`<div class="eyebrow" style="margin-top:22px">Time</div>${timeChips(f.dueOn,f.frameOn,'evTime')}
    ${f.frameOn?`<div class="fields two">${timeIn('From','start',f.start)}${timeIn('To','end',f.end)}</div>`:''}
    ${f.dueOn?`<div class="fields">${timeIn('Due at','due',f.due)}</div>`:''}
    ${f.dueOn||f.frameOn?errHTML:'<p class="f-hint">Any time that day.</p>'}`;
  const repeatChips=(list,on)=>`<div class="eyebrow" style="margin-top:22px">Repeat</div><div class="chips" role="radiogroup" aria-label="Repeat">${list.map(r=>`<button class="chip ${on===r?'on':''}" role="radio" aria-checked="${on===r}" data-a="evRepeat" data-x="${r}">${REPEAT_LABEL[r]}</button>`).join('')}</div>${(on==='monthly'||on==='yearly')&&dateOf(f.day).getDate()>28?'<p class="f-hint">Shorter months use their last day.</p>':''}`;
  return `<div class="grab"></div>
    <div class="rb"><span class="eyebrow">${f.editing?'Edit':'New'} ${f.kind}</span><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
    <input class="big-input js-evtitle" data-in="ev.title" placeholder="${isEv?'Add title':'What needs doing?'}" value="${esc(f.title)}" autocomplete="off">
    ${f.editing?'':`<div class="seg white" style="margin-top:18px"><button class="${isEv?'on':''}" data-a="evKind" data-x="event">Event</button><button class="${f.kind==='task'?'on':''}" data-a="evKind" data-x="task">Task</button></div>`}
    ${isEv?'':`<div class="eyebrow" style="margin-top:22px">Category</div><div class="chips">${catChips(f.cat,'evCat')}</div>${bill?amountField(f.amount,'ev.amount'):''}`}
    <div class="eyebrow" style="margin-top:22px">${f.repeat==='none'?'Date':bill?'First due':'First day'}</div>
    <div class="chips"><button class="chip ${f.day===0?'on':''}" data-a="evDay" data-x="0">Today</button><button class="chip ${f.day===1?'on':''}" data-a="evDay" data-x="1">Tomorrow</button><input type="date" class="chip date-in ${custom?'on':''}" data-in="ev.date" value="${isoOf(f.day)}" aria-label="Pick a date"></div>
    ${times}
    ${remOn(s)?`<div class="eyebrow" style="margin-top:22px">Reminders</div>${remChips(f.reminders,evTimed(f),'evRem')}`:''}
    ${repeatChips(REPEATS,f.repeat)}
    ${isEv?`
    <div class="eyebrow" style="margin-top:22px">Color</div><div class="swatches">${Object.keys(TINTS).map(k=>`<button class="t-${k} ${f.color===k?'on':''}" data-a="evColor" data-x="${k}" aria-label="${k}" title="${k}"></button>`).join('')}</div>`:''}
    <div style="margin-top:16px"><button class="rowlink" data-a="evNotes">${ic('notes',2)}${f.notes||f.showNotes?'Notes':'Add notes'}</button>${f.showNotes||f.notes?`<textarea class="soft-in" data-in="ev.notes" placeholder="Notes">${esc(f.notes)}</textarea>`:''}</div>
    <div class="te-foot ev-foot">${f.err?`<p class="f-err" role="alert">${f.err}</p>`:''}<button class="btn primary block js-evsave" data-a="evSave" ${f.title.trim()&&!bad?'':'disabled'}>${f.editing?'Save changes':isEv?'Add Event':'Add Task'}</button></div>`;
}
function detailHTML(inst){
  const s=inst.state, d=s.detail;
  const head=(k,sw,t)=>`<div class="grab"></div><div class="rb"><span class="dt-k">${sw}<span class="eyebrow">${k}</span></span><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div><h2 class="sheet-t" style="margin-top:10px">${esc(t)}</h2>`;
  const row=(icn,txt)=>`<div class="dt-r">${ic(icn,2)}<span>${txt}</span></div>`;
  if(d.kind==='event'){
    const e=s.events.find(x=>x.id===d.id); if(!e) return head('Event','','Deleted');
    return head(e.repeat!=='none'?`Event · ${REPEAT_LABEL[e.repeat]}`:'Event',`<i class="dt-sw t-${e.color}"></i>`,e.title)+
      `<div class="dt-rows">${row('clock',`${relDay(d.day)} · ${e.allDay?'All day':`${hm(e.start)} – ${hm(e.end)}`}`)}
      ${remOn(s)?row('bell',remText(e.reminders,!e.allDay)||'No reminders'):''}
      ${e.repeat!=='none'?row('repeat',`Repeats ${REPEAT_TEXT[e.repeat]}. Edits apply to every occurrence`):''}
      ${e.notes?row('notes',esc(e.notes)):''}</div>
      ${snoozeHTML(s,'event',e.id)}
      <div class="dt-foot"><button class="te-del ${d.confirm?'armed':''}" data-a="evDelete" aria-label="${d.confirm?'Tap again to delete':'Delete event'}">${ic('trash',2.2)}${d.confirm?(e.repeat!=='none'?'Delete every occurrence?':'Delete?'):''}</button>${d.confirm&&e.repeat!=='none'?'':'<button class="btn primary" data-a="evEdit">Edit</button>'}</div>`;
  }
  if(d.kind==='task'){
    const t=s.todos.find(x=>x.id===d.id); if(!t) return head('Task','','Deleted');
    return head(`Task · ${t.cat}`,'',t.title)+
      `<div class="dt-rows">${row('clock',`${relDay(t.day)} · ${taskTime(t.time,t.from,t.to)||'Any time'}`)}
      ${remOn(s)?row('bell',(t.reminders||[]).length?t.reminders.map(remLabel).join(', '):'No reminders'):''}
      ${row('notes',`${t.pri} priority`)}</div>
      <button class="btn ${t.done?'ghost':'primary'} block" style="margin-top:20px" data-a="calTaskDone">${t.done?'Mark not done':'Mark done'}</button>
      <div class="actions" style="margin-top:10px"><button class="btn ghost" data-a="evDelete">Delete</button><button class="btn ghost" data-a="evEdit">Edit</button></div>`;
  }
  // split / work
  const sp=s.schedule[wdOf(d.day)], live=d.kind==='work'&&d.day===0&&s.session;
  const title=live?'Session in progress':d.kind==='work'?`${SPLIT[sp]} session`:sp?`${SPLIT[sp]} day`:'Rest day';
  const done=d.day===0?s.sessionDone:s.doneDays.includes(wdOf(d.day))&&d.day<0;
  const status=live?'Running now':!sp?'Rest counts as complete for your streak':done?'Workout done':'Scheduled workout';
  const btn=live?`<button class="btn primary block" data-a="tab" data-x="train">Resume session</button>`
    :d.day===0&&sp&&!s.sessionDone?`<button class="btn primary block" data-a="start" data-x="${sp}">Start Session</button>`
    :`<button class="btn ghost block" data-a="tab" data-x="train">Open Train</button>`;
  return head('Workout','',title)+`<div class="dt-rows">${row('clock',relDay(d.day))}${row('train',status)}</div><div style="margin-top:20px">${btn}</div>`;
}
function calOverlayHTML(inst){
  const s=inst.state;
  if(s.overlay==='askPush') return `<div class="${inst.anim?'anim':''}"><div class="backdrop" data-a="close"></div><div class="sheet">${askPushHTML(s)}</div></div>`;
  if(s.overlay==='permission') return `<div class="${inst.anim?'anim':''}"><div class="backdrop" style="background:rgba(0,0,0,.3)"></div>
    <div class="alert"><b>“Daily” Would Like to Send You Notifications</b><p>Notifications may include alerts, sounds and icon badges. These can be configured in Settings.</p>
    <div class="al-b"><button data-a="permDeny">Don’t Allow</button><button data-a="permAllow">Allow</button></div></div></div>`;
  return `<div class="${inst.anim?'anim':''}"><div class="backdrop" data-a="close"></div><div class="sheet">${s.overlay==='event'?eventSheetHTML(s):detailHTML(inst)}</div></div>`;
}
// What this phone can do: 'ok' (can be turned on), 'install' (iPhone, still in Safari) or 'blocked'.
const pushWhy=s=>s.notif.denied?'blocked':s.notif.phone||'ok';
const PUSH_HELP={
  install:['Add the app to your Home Screen','iPhones only allow notifications from an installed app. In Safari, tap Share, then Add to Home Screen, and open it from there.'],
  blocked:['Notifications are blocked','Your phone is blocking notifications from this app. Allow them in the phone\u2019s settings, then come back.'],
  ok:['Get reminders on this phone?','Your reminder is saved. Turn on notifications so it can reach you when the app is closed.'],
};
function askPushHTML(s){
  const why=pushWhy(s),[t,b]=PUSH_HELP[why];
  return `<div class="grab"></div><div class="rb"><h2 class="sheet-t">${t}</h2><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
    <p class="sheet-sub" style="margin-bottom:20px">${b}</p>
    ${why==='ok'?`<button class="btn primary block" data-a="pushAsk">Turn on notifications</button><button class="btn ghost block" style="margin-top:12px" data-a="close">Not now</button>`:`<button class="btn ghost block" data-a="close">Got it</button>`}`;
}
/* Workout notification: what the phone shows from the moment a rest starts, and
   for the whole session while the app isn't on screen. The title counts down each
   second; the small time in the header is kept up to date by Android. */
function workoutNotif(s){
  if(!s.session) return null;
  const at=t=>{const d=new Date(t);return hm(d.getHours()*60+d.getMinutes())}, name=SPLIT[s.session.split];
  const left=s.rest?restLeft(s.rest):null;
  if(left!=null&&left<=0) return {title:'Rest done',body:`${name} · time for your next set`,head:'now'};
  if(left!=null) return {title:`Rest ${fmtTime(left*1000)}`,body:`${name} · next set at ${at(s.rest.endsAt)}`,head:left>=60?`in ${Math.round(left/60)}m`:'now'};
  const m=Math.floor((Date.now()-s.session.startedAt)/60000);
  return {title:`${name} session`,body:`Started ${at(s.session.startedAt)}`,head:m?`${m}m`:'now'};
}
function lockHTML(s){
  const n=s.notif.enabled&&s.notif.timer!==false?workoutNotif(s):null, d=new Date();
  return `<div class="lock" data-a="unlock"><div class="lock-t">${hm(d.getHours()*60+d.getMinutes())}</div><div class="lock-d">${DOW[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}</div>
    ${n?`<button class="notif" data-a="unlock"><span class="nf-top"><span class="nf-ic">${ic('check',3)}</span>Daily<em>${n.head}</em></span><span class="nf-t">${n.title}</span><span class="nf-b">${n.body}</span></button>`
      :`<p class="lock-none">${!s.session?'No workout running':'Workout notifications are off'}</p>`}
    <p class="lock-hint">Tap to open the app</p></div>`;
}
function notifPrefsHTML(s){
  const n=s.notif;
  if(!remOn(s)) return '';
  const why=pushWhy(s);
  if(why!=='ok') return `<div><div class="pref-l"><b>Notifications</b><span>${why==='blocked'?'Blocked':'Off'}</span></div><p class="sheet-sub" style="margin:0">${PUSH_HELP[why][1]}</p></div>`;
  const sw=(a,l,on,hint)=>`<button class="toggle" role="switch" aria-checked="${on}" data-a="${a}"><span>${l}${hint?`<small>${hint}</small>`:''}</span><span class="sw-t ${on?'on':''}"></span></button>`;
  return `<div><div class="pref-l"><b>Notifications</b><span>This phone</span></div>
    ${sw('notifToggle','Reminders and rest alerts',n.enabled)}
    ${n.enabled?`${sw('timerToggle','Timer while training',n.timer!==false)}
    <div class="eyebrow" style="margin:18px 0 0">Automatic, on all your phones</div>
    ${sw('billsToggle','Bills due',n.bills!==false,'9:00 the day before and on the day, until paid')}
    ${sw('streakToggle','Streak at risk',n.streak!==false,'20:00 if you have no task or workout done yet')}
    <div class="eyebrow" style="margin:18px 0 8px">Default reminder for new events</div>
    <div class="seg white sm">${[[-1,'None'],[5,'5 min'],[10,'10 min'],[30,'30 min']].map(([m,l])=>`<button class="${n.default===m?'on':''}" data-a="notifDefault" data-x="${m}">${l}</button>`).join('')}</div>
    <button class="arrow-row" data-a="testNotif"><span>Send test notification</span>${ic('right')}</button>`:''}</div>`;
}
const billBody=(it,off)=>`Due ${off?'tomorrow':'today'}`;
const STREAK_BODY='Finish a task or a workout before midnight.';
const streakItem=s=>({kind:'streak',id:0,day:0,title:`Keep your ${streakOf(s)}-day streak`,start:null});
// Only in a sheet opened from a notification.
function snoozeHTML(s,kind,id){
  const r=s.reminded;if(!r||r.kind!==kind||r.id!==id) return '';
  return `<button class="btn ghost block te-done" style="margin-top:12px" data-a="sheetSnooze" ${r.until?'disabled':''}>${ic('clock',2.2)}${r.until?`Snoozed until ${hm(r.until)}`:'Snooze 10 min'}</button>`;
}
function notifHTML(inst){
  const n=inst.notif;
  const acts=n.kind==='test'?`<button data-a="nfClose">Dismiss</button><button class="nf-pri" data-a="nfClose">OK</button>`
    :n.kind==='streak'?''
    :`<button data-a="nfSnooze">Snooze 10 min</button>${n.kind==='task'?`<button class="nf-pri" data-a="nfDone">${n.bill?'Mark as paid':'Mark done'}</button>`:'<button class="nf-pri" data-a="nfOpen">Open</button>'}`;
  return `<div class="notif ${n.anim?'anim':''}" role="alert"><div class="nf-top"><span class="nf-ic">${ic('check',3)}</span>Daily<em>now</em></div><button class="nf-tap" data-a="${n.kind==='test'?'nfClose':'nfOpen'}"><span class="nf-t">${esc(n.title)}</span><span class="nf-b">${esc(n.body)}</span></button>${acts&&!n.iphone?`<div class="nf-a">${acts}</div>`:''}</div>`;
}
function showNotif(i,it,r,body){
  const st=it.start??540;
  const time=it.start==null?'All day':it.kind==='task'?`due ${hm(st)}`:`${hm(st)}–${hm(it.end)}`;
  body=body||(r==null?`Snoozed · ${time}`:r===0?`Starting now · ${time}`:r>=1440?`Tomorrow · ${time}`:`In ${r>=60?r/60+' hr':r+' min'} · ${time}`);
  i.notif={kind:it.kind,id:it.id,day:it.day,bill:!!it.bill,title:it.title,body,anim:true,it:{kind:it.kind,id:it.id,day:it.day,title:it.title,start:it.start,end:it.end}};
  clearTimeout(i.nfT);
  if(!i.sticky) i.nfT=setTimeout(()=>{i.notif=null;const e=i.el.querySelector('.notif');if(e)e.classList.add('hide')},9000);
}
function logOnly(i,msg,code){if(window.onAppToast) window.onAppToast(i,msg,code)}

/* ── Actions (merged into A by app.js) ── */
const CAL_ACTIONS={
  calJump(i,x){const s=i.state;s.screen='calendar';s.cal.view='day';s.cal.day=+x;s.overlay=null;i.calAnchor=true;i.keepScroll=false},
  calView(i,x){i.state.cal.view=x;i.calAnchor=true},
  calDay(i,x){const c=i.state.cal;c.day=+x},
  calOpenDay(i,x){const c=i.state.cal;c.day=+x;c.view='day';i.calAnchor=true},
  calToday(i){i.state.cal.day=0;i.calAnchor=true},
  calStep(i,x){
    const c=i.state.cal,dir=+x;
    if(c.view==='month'){const d=dateOf(c.day);c.day=offOfDate(new Date(d.getFullYear(),d.getMonth()+dir,1))}
    else c.day+=dir*(c.view==='3day'?3:c.view==='list'?7:1);
  },
  slot(i,x,d){openOverlay(i.state,'event',{day:+x,start:+d});i.anim=true;i.focus='.js-evtitle'},
  evOpen(i,x){const [kind,id,day]=x.split(':');const s=i.state;if(kind==='task'){A.taskOpen(i,`${id}:${day}`);return}s.detail={kind,id:+id,day:+day};s.overlay='detail';i.anim=true},
  calTask(i,x){A.toggleTodo(i,x)},
  calTaskDone(i){A.toggleTodo(i,i.state.detail.id)},
  evKind(i,x){const f=i.state.ev;f.kind=x;if(!f.dueTouched&&!f.frameOn)f.due=f.start;billDefaults(f)},
  evCat(i,x){i.state.ev.cat=x;billDefaults(i.state.ev);if(x==='Bills')i.focus='[data-in="ev.amount"]'},
  evDay(i,x){i.state.ev.day=+x},
  evAllDay(i){const f=i.state.ev;f.allDay=!f.allDay},
  evRem(i,x){const f=i.state.ev;f.reminders=toggleRem(f.reminders,x)},
  pushAsk(i){i.state.overlay='permission';i.anim=true},
  timerToggle(i){const n=i.state.notif;n.timer=n.timer===false},
  billsToggle(i){const n=i.state.notif;n.bills=n.bills===false},
  streakToggle(i){const n=i.state.notif;n.streak=n.streak===false},
  lock(i){i.locked=true},
  unlock(i){i.locked=false;if(i.state.session){i.state.screen='train';i.state.overlay=null}},
  evRepeat(i,x){const f=i.state.ev;f.repeat=x;f.repeatTouched=true},
  // Due at and Timeframe are independent: either, both or neither.
  evTime(i,x){
    const f=i.state.ev;f.timeTouched=true;
    if(x==='due'){f.dueOn=!f.dueOn;if(f.dueOn&&f.frameOn&&!f.dueTouched)f.due=f.end;return}
    f.frameOn=!f.frameOn;
    if(!f.frameOn||!f.dueOn) return;
    if(f.dueTouched) [f.start,f.end]=frameFor(f.due); else f.due=f.end;
    f.due=Math.max(f.due,f.end);
  },
  evColor(i,x){i.state.ev.color=x},
  evNotes(i){const f=i.state.ev;f.showNotes=!f.showNotes;if(f.showNotes)i.focus='[data-in="ev.notes"]'},
  evSave(i){
    const s=i.state,f=s.ev;if(!f.title.trim())return;
    if(formErr(f))return;
    f.reminders=keepRems(f.reminders,evTimed(f));
    if(i.saveFails){f.err="Couldn't save. Check your connection and try again.";return}
    if(f.kind==='event'){
      const data={title:f.title.trim(),day:f.day,start:f.allDay?null:f.start,end:f.allDay?null:f.end,allDay:f.allDay,color:f.color,reminders:[...f.reminders],repeat:f.repeat,notes:f.notes};
      if(f.id) Object.assign(s.events.find(e=>e.id===f.id),data); else s.events.push({id:uid(),...data});
      toast(i,f.id?'Event updated':'Event added',`${f.id?'updateEvent':'createEvent'}() → events${f.reminders.length?' · reminders planned':''}`);
    } else {
      const [due,from,to]=formTimes(f);
      const data={title:f.title.trim(),cat:f.cat,amount:f.cat==='Bills'?parseAmount(f.amount):null,day:f.day,time:due,from,to,reminders:[...f.reminders],notes:f.notes};
      if(f.id) Object.assign(s.todos.find(t=>t.id===f.id),data); else {const t={id:uid(),pri:'Medium',done:false,added:0,...data};setTaskRepeat(t,f.day,f.repeat);s.todos.push(t)}
      toast(i,f.id?'Task updated':'Task added',`${f.id?'updateTodo':'createTodo'}() → todos.due_date${due==null?'':' + due_time'}${from==null?'':' + start_time, end_time'}${f.repeat==='none'?'':` · repeats ${f.repeat}`}`);
    }
    s.overlay=null;if(s.screen==='calendar')s.cal.day=f.day;
    askForPush(i,f.reminders);
  },
  evEdit(i){
    const s=i.state,d=s.detail;
    if(d.kind==='event'){const e=s.events.find(x=>x.id===d.id);s.ev={id:e.id,editing:true,kind:'event',title:e.title,day:e.day,start:e.start??540,end:e.end??600,allDay:!!e.allDay,reminders:[...e.reminders],repeat:e.repeat,color:e.color,notes:e.notes||'',showNotes:false}}
    else {const t=s.todos.find(x=>x.id===d.id);s.ev={id:t.id,editing:true,kind:'task',title:t.title,day:t.day??0,start:t.from??540,end:t.to??600,dueOn:t.time!=null,due:t.time??600,dueTouched:t.time!=null,frameOn:t.from!=null,reminders:[...(t.reminders||[])],repeat:'none',color:'sage',notes:t.notes||'',showNotes:false}}
    s.overlay='event';
  },
  evDelete(i){
    const s=i.state,d=s.detail;
    if(!d.confirm){ // first tap arms for 3 s, second tap deletes
      d.confirm=true;clearTimeout(i.teT);
      i.teT=setTimeout(()=>{if(s.overlay==='detail'&&s.detail===d&&d.confirm){d.confirm=false;render(i)}},3000);
      return;
    }
    clearTimeout(i.teT);
    if(d.kind==='event'){const e=s.events.find(x=>x.id===d.id);s.events=s.events.filter(x=>x.id!==d.id);toast(i,e&&e.repeat!=='none'?'All occurrences deleted':'Event deleted','deleteEvent() → events')}
    else {s.todos=s.todos.filter(x=>x.id!==d.id);toast(i,'Task deleted','deleteTodo() → todos')}
    s.overlay=null;
  },
  nextReminder(i){
    const s=i.state,c=[];
    for(const off of [0,1]){
      const {all,timed}=itemsForDay(s,off);
      for(const it of [...all,...timed]){
        if(it.kind==='work'||it.kind==='split'||it.done) continue;
        const st=it.start??540;
        for(const r of it.reminders||[]){const f=off*1440+st-r;if(f>s.nowMin&&f<1440)c.push({f,it,r})}
        // Bills also remind by themselves, at 9:00 the day before and on the day.
        if(it.bill&&off>=0&&s.notif.bills!==false&&540>s.nowMin&&!c.some(x=>x.it.id===it.id&&x.f===540)) c.push({f:540,it,r:off?1440:null,body:billBody(it,off)});
      }
    }
    if(s.notif.streak!==false&&s.nowMin<1200&&!isActive(s)&&!s.session&&s.schedule[TODAY]) c.push({f:1200,it:streakItem(s),r:null,body:STREAK_BODY});
    for(const sn of s.snoozes) if(sn.at>s.nowMin) c.push({f:sn.at,it:sn.it,r:null});
    c.sort((a,b)=>a.f-b.f);
    if(!c.length){toast(i,'No more reminders today','nothing planned');return}
    const n=c[0];s.nowMin=n.f;s.snoozes=s.snoozes.filter(x=>x.at>n.f);
    if(!s.notif.enabled){toast(i,`“${n.it.title}” reminder not delivered`,'Push is off: no push_subscriptions row');return}
    showNotif(i,n.it,n.r,n.body);
    logOnly(i,`Reminder sent · ${n.it.title}`,'QStash → /api/reminders/send → reminder_deliveries.sent_at');
  },
  nfClose(i){i.notif=null;i.sticky=false},
  nfSnooze(i){const s=i.state;s.snoozes.push({at:Math.min(1439,s.nowMin+10),it:i.notif.it});i.notif=null;i.sticky=false;toast(i,'Snoozed for 10 min','POST /api/push/action → reminder_deliveries (+10 min)')},
  nfOpen(i){const s=i.state,n=i.notif;
    if(n.kind==='streak'){i.notif=null;i.sticky=false;s.overlay=null;A.tab(i,'today');return}
    s.reminded={kind:n.kind,id:n.id,it:n.it};
    if(n.kind==='task'){i.notif=null;i.sticky=false;s.screen='calendar';s.cal.view='day';s.cal.day=n.day;A.taskOpen(i,`${n.id}:${n.day}`);return}
    s.screen='calendar';s.cal.view='day';s.cal.day=n.day;s.detail={kind:n.kind,id:n.id,day:n.day};s.overlay='detail';i.notif=null;i.sticky=false;i.anim=true;i.calAnchor=true;i.keepScroll=false},
  // Same as the notification's button, for iPhones, whose notifications have none.
  sheetSnooze(i){const s=i.state,r=s.reminded;r.until=Math.min(1439,s.nowMin+10);s.snoozes.push({at:r.until,it:r.it});logOnly(i,'Snoozed for 10 min','snoozeItem() → reminder_deliveries (+10 min)')},
  nfDone(i){const n=i.notif,t=i.state.todos.find(x=>x.id===n.id);i.notif=null;i.sticky=false;if(t&&!t.done)A.toggleTodo(i,t.id)},
  permAllow(i){const n=i.state.notif;Object.assign(n,{enabled:true,asked:true,denied:false});i.state.overlay=null;toast(i,'Notifications on','subscribePush() → push_subscriptions (one row per device)')},
  permDeny(i){const n=i.state.notif;Object.assign(n,{enabled:false,asked:true,denied:true});i.state.overlay=null;toast(i,'Notifications blocked','Allow them again in the phone’s settings')},
  notifToggle(i){
    const s=i.state,n=s.notif;
    if(n.enabled){n.enabled=false;toast(i,'Push reminders off','unsubscribePush() → delete push_subscriptions')}
    else {s.overlay='permission';i.anim=true}
  },
  notifDefault(i,x){i.state.notif.default=+x},
  testNotif(i){
    const s=i.state;
    if(!s.notif.enabled){toast(i,'Turn on push reminders first','');return}
    s.overlay=null;showNotif(i,{kind:'test',title:'Test notification',start:null,day:0},null,'Push is working on this device');
    logOnly(i,'Test push sent','sendTestPush() → web-push');
  },
};
