/* ═══════════════════════════════════════════════════════════════
   Calendar module: Day / 3 Day / Month / List views, overlapping
   event layout, event + task sheets, reminders and push simulation.
   Loaded BEFORE app.js; everything here runs only when called, so it
   can freely use app.js globals (ic, esc, uid, TODAY, SPLIT, A, toast…).
   ═══════════════════════════════════════════════════════════════ */
const HOUR=52;                      // px per hour in the time grid
const TINTS={sage:'#E3EBD9',stone:'#ECEBE4',sand:'#F2EAD8',mist:'#E1E8EA'};
const REMINDER_OPTS=[[0,'At start'],[5,'5 min'],[10,'10 min'],[30,'30 min'],[60,'1 hr'],[1440,'1 day']];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const CAL_OVERLAYS=['event','detail','permission'];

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
// Reminders are Phase 8B: hidden until the prototype's switch turns them on.
const remOn=s=>!!s.remUI;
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
  {id:uid(),title:'Rent due',day:4,allDay:true,color:'sand',reminders:[1440],repeat:'none',notes:''},
  {id:uid(),title:"Mum's birthday",day:9,allDay:true,color:'sage',reminders:[1440],repeat:'none',notes:''},
]}
// Due dates/times for the seeded todos (by title).
const TODO_DUE={'Pay water bill':{day:0,time:1020,reminders:[30]},'Call Mum':{day:0,time:1155,reminders:[10]},'Draft Q4 goals':{day:2,time:null,reminders:[]},'30-min reading block':{day:0,time:null,reminders:[]}};

/* ── Collect everything that lands on a day ── */
const occurs=(e,off)=>e.repeat==='daily'?off>=e.day:e.repeat==='weekly'?off>=e.day&&(off-e.day)%7===0:e.day===off;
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
  for(const t of s.todos) if(t.day===off){
    const it={kind:'task',id:t.id,day:off,title:t.title,done:t.done,start:t.time??null,end:t.time!=null?t.time+30:null,reminders:t.reminders||[]};
    (t.time==null?all:timed).push(it);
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
function boxHTML(it){
  const top=it.start/60*HOUR, h=Math.max(22,(it._e-it.start)/60*HOUR-2);
  const l=it.col/it.cols*100, w=it.span/it.cols*100;
  const cls=it.kind==='work'?'work':it.kind==='task'?`task${it.done?' done':''}`:`t-${it.color}`;
  const time=it.kind==='task'?`Due ${hm(it.start)}`:`${hm(it.start)}–${hm(it.end)}`;
  return `<div class="evb ${cls} ${it.live?'live':''} ${it.past&&it.kind!=='work'?'past':''}" style="top:${top}px;height:${h}px;left:calc(${l}% + 2px);width:calc(${w}% - 4px)" data-a="evOpen" data-x="${evKey(it)}">
    ${it.kind==='task'?`<span class="evb-cb" data-a="calTask" data-x="${it.id}">${it.done?ic('check',3.4):''}</span>`:''}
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
      if(it.kind==='task') return `<button class="adc task ${it.done?'done':''}" data-a="evOpen" data-x="${evKey(it)}"><span class="evb-cb" data-a="calTask" data-x="${it.id}">${it.done?ic('check',3.4):''}</span><span>${esc(it.title)}</span></button>`;
      return `<button class="adc t-${it.color}" data-a="evOpen" data-x="${evKey(it)}"><span>${esc(it.title)}</span></button>`;
    }).join('')}</div>`;
  }).join('');
  return `<div class="ad"><span class="ad-l">all-day</span><div class="ad-cols" style="grid-template-columns:repeat(${days.length},1fr)">${cols}</div></div>`;
}
function weekStrip(s){
  const sel=s.cal.day, mon=sel-wdOf(sel);
  return `<div class="wk">${Array.from({length:7},(_,i)=>{
    const off=mon+i, d=dateOf(off), has=itemsForDay(s,off).timed.length;
    const on=s.cal.view==='3day'?off>=sel&&off<sel+3:off===sel;
    return `<button class="wk-d ${on?'sel':''}" data-a="calDay" data-x="${off}"><span>${'MTWTFSS'[i]}</span><b>${d.getDate()}</b><i class="${off===0?'lime':has?'':'none'}"></i></button>`;
  }).join('')}</div>`;
}
function agRow(s,it){
  const t=it.kind==='split'?'':it.start==null?'All day':hm(it.start);
  const bar=it.kind==='event'?`t-${it.color}`:it.kind==='split'?`wo${it.done?' done':''}`:it.kind;
  let sub='';
  if(it.kind==='event') sub=(it.start==null?'All day':`${hm(it.start)}–${hm(it.end)}`)+(remOn(s)&&it.reminders.length?` · ${ic('bell',2)}${shortRem(it.reminders[0])}`:'')+(it.repeat!=='none'?` · ${ic('repeat',2)}${it.repeat}`:'');
  else if(it.kind==='task') sub=`Task${remOn(s)&&it.reminders.length?` · ${ic('bell',2)}${shortRem(it.reminders[0])}`:''}`;
  else if(it.kind==='split') sub=it.done?'Workout done':'Scheduled workout';
  else sub=it.sub;
  return `<div class="ag-r ${it.past?'past':''} ${it.kind==='task'&&it.done?'done':''}" data-a="evOpen" data-x="${evKey(it)}"><span class="ag-t">${t}</span><span class="ag-bar ${bar}"></span><div class="ag-m"><b>${esc(it.title)}</b><span>${sub}</span></div>${it.kind==='task'?`<span class="cb" data-a="calTask" data-x="${it.id}">${it.done?ic('check',3):''}</span>`:''}</div>`;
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
    const bars=list.slice(0,2).map(x=>`<span class="mb ${x.kind==='event'?'t-'+x.color:x.kind}">${esc(x.title)}</span>`).join('');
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
  // An event on now, else the next to start, else the oldest task still open.
  const m=s.nowMin, open=timed.filter(it=>it.kind!=='work'&&!it.done);
  const nx=open.find(it=>it.kind==='event'&&it.start<=m&&it.end>m)||open.find(it=>it.start>=m)||open.find(it=>it.kind==='task'); if(!nx) return '';
  const over=nx.kind==='task'&&nx.start<m, live=!over&&nx.start<=m, mins=nx.start-m;
  const when=over?'Overdue':live?'Now':mins<60?`in ${mins} min`:`in ${Math.floor(mins/60)} h${mins%60?` ${mins%60} min`:''}`;
  return `<button class="card upnext" data-a="calJump" data-x="0"><span class="un-bar ${nx.kind==='task'?'task':'t-'+nx.color} ${live?'live':''}"></span><div><span class="eyebrow">Up next · ${hm(nx.start)}</span><b>${esc(nx.title)}</b></div><span class="un-when ${over?'over':live?'live':''}">${when}</span></button>`;
}

/* ── Sheets ── */
function newEventForm(s,o={}){
  let day=o.day??(s.screen==='calendar'?s.cal.day:0), start=o.start??540;
  // Today with no time picked: the next half hour, which after 23:30 is tomorrow.
  if(o.start==null&&day===0){start=(Math.floor(s.nowMin/30)+1)*30; if(start===1440){day=1;start=0}}
  return {id:null,editing:false,kind:o.kind||'event',title:'',day,start,end:Math.min(1439,start+60),allDay:false,
    reminders:remOn(s)&&s.notif.default>=0?[s.notif.default]:[],repeat:'none',color:'sage',notes:'',showNotes:false};
}
function eventSheetHTML(s){
  const f=s.ev, isEv=f.kind==='event', custom=f.day!==0&&f.day!==1, bad=isEv&&!f.allDay&&f.end<=f.start;
  return `<div class="grab"></div>
    <div class="rb"><span class="eyebrow">${f.editing?'Edit':'New'} ${isEv?'event':'task'}</span><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
    <input class="big-input js-evtitle" data-in="ev.title" placeholder="${isEv?'Add title':'What needs doing?'}" value="${esc(f.title)}" autocomplete="off">
    ${f.editing?'':`<div class="seg white" style="margin-top:18px"><button class="${isEv?'on':''}" data-a="evKind" data-x="event">Event</button><button class="${isEv?'':'on'}" data-a="evKind" data-x="task">Task</button></div>`}
    <div class="eyebrow" style="margin-top:22px">Date</div>
    <div class="chips"><button class="chip ${f.day===0?'on':''}" data-a="evDay" data-x="0">Today</button><button class="chip ${f.day===1?'on':''}" data-a="evDay" data-x="1">Tomorrow</button><input type="date" class="chip date-in ${custom?'on':''}" data-in="ev.date" value="${isoOf(f.day)}" aria-label="Pick a date"></div>
    <button class="toggle" data-a="evAllDay"><span>${isEv?'All day':'No specific time'}</span><span class="sw-t ${f.allDay?'on':''}"></span></button>
    ${f.allDay?'':`<div class="fields ${isEv?'two':''}"><label><span class="eyebrow">${isEv?'Starts':'Due at'}</span><div class="input"><input type="time" data-in="ev.start" value="${toHHMM(f.start)}"></div></label>${isEv?`<label><span class="eyebrow">Ends</span><div class="input"><input type="time" data-in="ev.end" value="${toHHMM(f.end)}"></div></label>`:''}</div><p class="f-err js-everr" role="alert" ${bad?'':'hidden'}>The end has to be after the start.</p>`}
    ${remOn(s)?`<div class="eyebrow" style="margin-top:22px">Reminders${s.notif.enabled?'':' · push is off'}</div>
    <div class="chips">${REMINDER_OPTS.map(([m,l])=>`<button class="chip ${f.reminders.includes(m)?'on':''}" data-a="evRem" data-x="${m}">${l}</button>`).join('')}</div>`:''}
    ${isEv?`<div class="eyebrow" style="margin:22px 0 10px">Repeat</div><div class="seg white sm">${['none','daily','weekly'].map(r=>`<button class="${f.repeat===r?'on':''}" data-a="evRepeat" data-x="${r}">${r[0].toUpperCase()+r.slice(1)}</button>`).join('')}</div>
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
    return head(e.repeat!=='none'?`Event · repeats ${e.repeat}`:'Event',`<i class="dt-sw t-${e.color}"></i>`,e.title)+
      `<div class="dt-rows">${row('clock',`${relDay(d.day)} · ${e.allDay?'All day':`${hm(e.start)} – ${hm(e.end)}`}`)}
      ${remOn(s)?row('bell',e.reminders.length?e.reminders.map(remLabel).join(', '):'No reminders'):''}
      ${e.repeat!=='none'?row('repeat',`Repeats ${e.repeat}. Edits apply to every occurrence`):''}
      ${e.notes?row('notes',esc(e.notes)):''}</div>
      <div class="dt-foot"><button class="te-del ${d.confirm?'armed':''}" data-a="evDelete" aria-label="${d.confirm?'Tap again to delete':'Delete event'}">${ic('trash',2.2)}${d.confirm?(e.repeat!=='none'?'Delete every occurrence?':'Delete?'):''}</button>${d.confirm&&e.repeat!=='none'?'':'<button class="btn primary" data-a="evEdit">Edit</button>'}</div>`;
  }
  if(d.kind==='task'){
    const t=s.todos.find(x=>x.id===d.id); if(!t) return head('Task','','Deleted');
    return head(`Task · ${t.cat}`,'',t.title)+
      `<div class="dt-rows">${row('clock',`${relDay(t.day)} · ${t.time==null?'Any time':`Due ${hm(t.time)}`}`)}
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
  if(s.overlay==='permission') return `<div class="${inst.anim?'anim':''}"><div class="backdrop" style="background:rgba(0,0,0,.3)"></div>
    <div class="alert"><b>“Daily” Would Like to Send You Notifications</b><p>Notifications may include alerts, sounds and icon badges. These can be configured in Settings.</p>
    <div class="al-b"><button data-a="permDeny">Don’t Allow</button><button data-a="permAllow">Allow</button></div></div></div>`;
  return `<div class="${inst.anim?'anim':''}"><div class="backdrop" data-a="close"></div><div class="sheet">${s.overlay==='event'?eventSheetHTML(s):detailHTML(inst)}</div></div>`;
}
function notifPrefsHTML(s){
  const n=s.notif;
  if(!remOn(s)) return '';
  return `<div><div class="pref-l"><b>Notifications</b><span>${n.enabled?'Push on':n.denied?'Blocked':'Off'}</span></div>
    <button class="toggle" style="margin-top:0" data-a="notifToggle"><span>Push reminders</span><span class="sw-t ${n.enabled?'on':''}"></span></button>
    <div class="eyebrow" style="margin:14px 0 8px">Default reminder for new events</div>
    <div class="seg white sm">${[[-1,'None'],[5,'5 min'],[10,'10 min'],[30,'30 min']].map(([m,l])=>`<button class="${n.default===m?'on':''}" data-a="notifDefault" data-x="${m}">${l}</button>`).join('')}</div>
    <button class="arrow-row" data-a="testNotif"><span>Send test notification</span>${ic('right')}</button></div>`;
}
function notifHTML(inst){
  const n=inst.notif;
  const acts=n.kind==='test'?`<button data-a="nfClose">Dismiss</button><button class="nf-pri" data-a="nfClose">OK</button>`
    :`<button data-a="nfSnooze">Snooze 10 min</button>${n.kind==='task'?'<button class="nf-pri" data-a="nfDone">Mark done</button>':'<button class="nf-pri" data-a="nfOpen">Open</button>'}`;
  return `<div class="notif ${n.anim?'anim':''}" role="alert"><div class="nf-top"><span class="nf-ic">${ic('check',3)}</span>Daily<em>now</em></div><div class="nf-t">${esc(n.title)}</div><div class="nf-b">${esc(n.body)}</div><div class="nf-a">${acts}</div></div>`;
}
function showNotif(i,it,r,body){
  const st=it.start??540;
  const time=it.start==null?'All day':it.kind==='task'?`due ${hm(st)}`:`${hm(st)}–${hm(it.end)}`;
  body=body||(r==null?`Snoozed · ${time}`:r===0?`Starting now · ${time}`:r>=1440?`Tomorrow · ${time}`:`In ${r>=60?r/60+' hr':r+' min'} · ${time}`);
  i.notif={kind:it.kind,id:it.id,day:it.day,title:it.title,body,anim:true,it:{kind:it.kind,id:it.id,day:it.day,title:it.title,start:it.start,end:it.end}};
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
  evOpen(i,x){const [kind,id,day]=x.split(':');const s=i.state;if(kind==='task'){A.taskOpen(i,+id);return}s.detail={kind,id:+id,day:+day};s.overlay='detail';i.anim=true},
  calTask(i,x){A.toggleTodo(i,x)},
  calTaskDone(i){A.toggleTodo(i,i.state.detail.id)},
  evKind(i,x){i.state.ev.kind=x},
  evDay(i,x){i.state.ev.day=+x},
  evAllDay(i){const f=i.state.ev;f.allDay=!f.allDay},
  evRem(i,x){const f=i.state.ev,m=+x;f.reminders=f.reminders.includes(m)?f.reminders.filter(r=>r!==m):[...f.reminders,m].sort((a,b)=>a-b)},
  evRepeat(i,x){i.state.ev.repeat=x},
  evColor(i,x){i.state.ev.color=x},
  evNotes(i){const f=i.state.ev;f.showNotes=!f.showNotes;if(f.showNotes)i.focus='[data-in="ev.notes"]'},
  evSave(i){
    const s=i.state,f=s.ev;if(!f.title.trim())return;
    if(!f.allDay&&f.kind==='event'&&f.end<=f.start)return;
    if(i.saveFails){f.err="Couldn't save. Check your connection and try again.";return}
    if(f.kind==='event'){
      const data={title:f.title.trim(),day:f.day,start:f.allDay?null:f.start,end:f.allDay?null:f.end,allDay:f.allDay,color:f.color,reminders:[...f.reminders],repeat:f.repeat,notes:f.notes};
      if(f.id) Object.assign(s.events.find(e=>e.id===f.id),data); else s.events.push({id:uid(),...data});
      toast(i,f.id?'Event updated':'Event added',`${f.id?'updateEvent':'createEvent'}() → events + event_reminders (${f.reminders.length})`);
    } else {
      const data={title:f.title.trim(),day:f.day,time:f.allDay?null:f.start,reminders:[...f.reminders],notes:f.notes};
      if(f.id) Object.assign(s.todos.find(t=>t.id===f.id),data); else s.todos.push({id:uid(),cat:'Personal',pri:'Medium',done:false,...data});
      toast(i,f.id?'Task updated':'Task added',`${f.id?'updateTodo':'createTodo'}() → todos.due_date${f.allDay?'':' + due_time'}`);
    }
    s.overlay=null;s.cal.day=f.day;
    if(remOn(s)&&f.reminders.length&&!s.notif.asked){s.overlay='permission';i.anim=true}
  },
  evEdit(i){
    const s=i.state,d=s.detail;
    if(d.kind==='event'){const e=s.events.find(x=>x.id===d.id);s.ev={id:e.id,editing:true,kind:'event',title:e.title,day:e.day,start:e.start??540,end:e.end??600,allDay:!!e.allDay,reminders:[...e.reminders],repeat:e.repeat,color:e.color,notes:e.notes||'',showNotes:false}}
    else {const t=s.todos.find(x=>x.id===d.id);s.ev={id:t.id,editing:true,kind:'task',title:t.title,day:t.day??0,start:t.time??540,end:(t.time??540)+30,allDay:t.time==null,reminders:[...(t.reminders||[])],repeat:'none',color:'sage',notes:t.notes||'',showNotes:false}}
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
    if(d.kind==='event'){const e=s.events.find(x=>x.id===d.id);s.events=s.events.filter(x=>x.id!==d.id);toast(i,e&&e.repeat!=='none'?'All occurrences deleted':'Event deleted','deleteEvent() → events (cascades event_reminders)')}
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
      }
    }
    for(const sn of s.snoozes) if(sn.at>s.nowMin) c.push({f:sn.at,it:sn.it,r:null});
    c.sort((a,b)=>a.f-b.f);
    if(!c.length){toast(i,'No more reminders today','cron /api/reminders → nothing due');return}
    const n=c[0];s.nowMin=n.f;s.snoozes=s.snoozes.filter(x=>x.at>n.f);
    if(!s.notif.enabled){toast(i,`“${n.it.title}” reminder not delivered`,'Push is off: no push_subscriptions row');return}
    showNotif(i,n.it,n.r);
    logOnly(i,`Reminder sent · ${n.it.title}`,'cron /api/reminders → web-push → event_reminders.sent_at');
  },
  nfClose(i){i.notif=null;i.sticky=false},
  nfSnooze(i){const s=i.state;s.snoozes.push({at:Math.min(1439,s.nowMin+10),it:i.notif.it});i.notif=null;i.sticky=false;toast(i,'Snoozed for 10 min','snoozeReminder() → event_reminders (+10 min)')},
  nfOpen(i){const s=i.state,n=i.notif;s.screen='calendar';s.cal.view='day';s.cal.day=n.day;s.detail={kind:n.kind,id:n.id,day:n.day};s.overlay='detail';i.notif=null;i.sticky=false;i.anim=true;i.calAnchor=true;i.keepScroll=false},
  nfDone(i){const n=i.notif,t=i.state.todos.find(x=>x.id===n.id);i.notif=null;i.sticky=false;if(t&&!t.done)A.toggleTodo(i,t.id)},
  permAllow(i){const n=i.state.notif;Object.assign(n,{enabled:true,asked:true,denied:false});i.state.overlay=null;toast(i,'Notifications on','subscribePush() → push_subscriptions (1 row)')},
  permDeny(i){const n=i.state.notif;Object.assign(n,{enabled:false,asked:true,denied:true});i.state.overlay=null;toast(i,'Notifications blocked','Re-enable in iOS Settings › Daily')},
  notifToggle(i){
    const s=i.state,n=s.notif;
    if(n.enabled){n.enabled=false;toast(i,'Push reminders off','unsubscribePush() → delete push_subscriptions')}
    else if(n.denied) toast(i,'Blocked by the system','iOS Settings › Daily › Allow Notifications');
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
