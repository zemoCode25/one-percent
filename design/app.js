/* ───────── Icons ───────── */
const P={
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  up:'<path d="M6 15l6-6 6 6"/>',
  right:'<path d="M9 6l6 6-6 6"/>',
  gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  repeat:'<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  notes:'<path d="M3 6h18M3 12h18M3 18h12"/>',
  today:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
  train:'<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  progress:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h2M14 14h2M8 18h2"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  left:'<path d="M15 6l-6 6 6 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flag:'<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>',
  tag:'<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
  undo:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
};
const ic=(n,sw=2)=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ───────── Seed data (mirrors the exercises table) ───────── */
// Every exercise is a machine/cable movement: weight tracked, target = sets × reps · kg,
// step = weight_step_kg (placeholder 2.5 until the real stack increments are known).
const T=(sets,reps,kg)=>({sets,reps,kg});
const EX=[
  {id:'pec-dec',name:'Pec Dec',group:'upper',section:'push',target:T(2,8,105)},
  {id:'shoulder-press',name:'Shoulder Press',group:'upper',section:'push',target:T(2,7,32)},
  {id:'incline-chest-press',name:'Incline Chest Press',group:'upper',section:'push',target:T(2,6,22.5)},
  {id:'lateral-raises',name:'Lateral Raises',group:'upper',section:'push',target:T(2,7,34.5)},
  {id:'ab-crunches',name:'Ab Crunches',group:'upper',section:'push',target:T(2,6,25)},
  {id:'incline-curls',name:'Incline Curls',group:'upper',section:'push',target:T(2,7,32)},
  {id:'lat-pulldown',name:'Lat Pulldown',group:'upper',section:'pull',target:T(2,6,54)},
  {id:'wide-grip-row',name:'Wide Grip Row',group:'upper',section:'pull',target:T(2,8,32.5)},
  {id:'close-grip-row',name:'Close Grip Row',group:'upper',section:'pull',target:T(2,6,32.5)},
  {id:'leg-press',name:'Leg Press',group:'lower',target:T(2,8,40)},
  {id:'leg-curls',name:'Leg Curls',group:'lower',target:T(2,6,45)},
  {id:'adduction',name:'Adduction',group:'lower',target:T(2,6,65)},
  {id:'calf-raises',name:'Calf Raises',group:'lower',target:T(2,7,87.5)},
  {id:'leg-extension',name:'Leg Extension',group:'lower',target:T(2,7,49.5)},
  {id:'tricep-pushdowns',name:'Tricep Pushdowns',group:'lower',target:T(2,7,21.5)},
  {id:'overhead-triceps',name:'Overhead Triceps',group:'lower',target:T(2,7,12.5)},
].map(e=>({weight:true,step:2.5,section:null,...e}));
const EXM=Object.fromEntries(EX.map(e=>[e.id,e]));
const SPLIT={upper:'Upper',lower:'Lower'};
const SECTION={push:'Push',pull:'Pull',other:'Other',added:'Added'};
const defaultProgram=()=>Object.fromEntries(Object.keys({upper:1,lower:1}).map(k=>[k,EX.filter(e=>e.group===k).map(e=>e.id)]));
// Heading for an exercise in a split's list: its Push/Pull section, "Other" if it comes
// from the other split's library, "Added" if it was added for today only.
const secOf=(id,split,todayAdded)=>todayAdded?'added':EXM[id].group!==split?'other':EXM[id].section;
const REST_MIN=2; // default_rest_seconds placeholder: 120 s
const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const TODAY=5; // Saturday 6 September
const BASE_STREAK=11;

let uidN=Date.now(); const uid=()=>++uidN;
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,7);
const fmtTime=ms=>{const t=Math.max(0,Math.floor(ms/1000));return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`};
const fmtW=(kg,u)=>u==='kg'?`${+kg.toFixed(1)} kg`:`${Math.round(kg*2.20462)} lb`;
const tgtTxt=(ex,u)=>`${ex.target.sets} × ${ex.target.reps} · ${fmtW(ex.target.kg,u)}`;

// Draft pre-fill: last logged set for this exercise, else the exercise's target.
function draftFrom(ex,last){
  const base={side:ex.unilateral?'L':null,reps:ex.target.reps,weight:ex.target.kg,rest:REST_MIN,distance:ex.distance==='steps'?10:35,feeling:3,failure:false};
  if(!last) return base;
  return {...base,...last,side:ex.unilateral?(last.side==='L'?'R':'L'):null};
}
function buildSet(ex,d){
  const s={key:uid(),reps:d.reps,rest:d.rest};
  if(ex.unilateral) s.side=d.side;
  if(ex.weight) s.weight=d.weight;
  if(ex.distance) s.distance=d.distance;
  if(ex.feeling) s.feeling=d.feeling;
  if(d.failure) s.failure=true;
  return s;
}
// Today's plan: the split's exercises, reordered / skipped / added for today only.
function planFor(s){
  const sp=s.schedule[TODAY]; if(!sp) return null;
  if(!s.plan||s.plan.split!==sp) s.plan={split:sp,ids:[...s.program[sp]],skipped:[],added:[],edit:false,dirty:false};
  return s.plan;
}
const planActive=p=>p.ids.filter(id=>!p.skipped.includes(id));

function makeSession(split,elapsed=0,preset={},open=null,ids=null){
  const list=(ids||defaultProgram()[split]).map(id=>EXM[id]);
  const items=list.map(e=>{
    const sets=(preset[e.id]||[]).map(x=>buildSet(e,{...draftFrom(e),...x}));
    return {id:e.id,sets,draft:draftFrom(e,sets.at(-1))};
  });
  return {split,startedAt:Date.now()-elapsed*1000,items,open};
}

/* ───────── Frame configs ───────── */
const UPPER_PRESET={'pec-dec':[{reps:8,weight:105,rest:2},{reps:8,weight:105,rest:2}],'shoulder-press':[{reps:7,weight:32,rest:2}]};
const LOWER_PRESET={'leg-press':[{reps:8,weight:40,rest:2},{reps:8,weight:40,rest:2}],'leg-curls':[{reps:6,weight:45,rest:2}]};
const DEFAULT_SCHEDULE=['upper','lower','upper',null,'upper','lower',null]; // Mon → Sun
const FRAMES={
  today:{screen:'today',sessionDone:true},
  train:{screen:'train'},
  upper:{screen:'train',session:()=>makeSession('upper',1495,UPPER_PRESET,'shoulder-press')},
  lower:{screen:'train',session:()=>makeSession('lower',1495,LOWER_PRESET,'leg-curls')},
  progress:{screen:'progress'},
  settings:{screen:'train',overlay:'settings'},
  addTodo:{screen:'today',sessionDone:true,overlay:'addTodo'},
  logset:{screen:'train',session:()=>makeSession('upper',1498,UPPER_PRESET,'lateral-raises')},
  calDay:{screen:'calendar'},
  calMonth:{screen:'calendar',cal:{view:'month',day:0}},
  newEvent:{screen:'calendar',overlay:'event'},
  taskDetail:{screen:'today',sessionDone:true,boot:i=>{A.taskOpen(i,i.state.todos[2].id);i.anim=false}},
  notify:{screen:'today',boot:i=>{i.state.nowMin=540;i.sticky=true;A.nextReminder(i)}},
  proto:{screen:'today',fresh:true},
};
function initState(key){
  const c=FRAMES[key];
  const s={
    screen:c.screen,overlay:null,
    todos:[
      {id:uid(),title:'Email lease renewal',cat:'Admin',pri:'Medium',done:true},
      {id:uid(),title:'30-min reading block',cat:'Health',pri:'Low',done:false},
      {id:uid(),title:'Pay water bill',cat:'Admin',pri:'High',done:false},
      {id:uid(),title:'Draft Q4 goals',cat:'Work',pri:'Medium',done:false},
      {id:uid(),title:'Call Mum',cat:'Personal',pri:'Low',done:false},
    ],
    schedule:[...DEFAULT_SCHEDULE],
    program:defaultProgram(),          // program_exercises: each split's permanent list + order
    doneDays:[0,1,2,4],
    sessionDone:!!c.sessionDone,
    session:c.session?c.session():null,
    unit:'kg',theme:'light',
    goals:{workouts:5,tasks:35},
    progEx:'pec-dec',
    lastDuration:42,
    events:seedEvents(),
    cal:{view:'day',day:0,...(c.cal||{})},
    nowMin:581,                       // simulated clock: 9:41
    notif:{enabled:!c.fresh,asked:!c.fresh,denied:false,default:10},
    snoozes:[],
  };
  s.todos.forEach(t=>Object.assign(t,JSON.parse(JSON.stringify(TODO_DUE[t.title]||{}))));
  s.todos.forEach((t,k)=>t.added=[-3,-1,-2,-5,0][k]??0);       // created_at, as a day offset
  if(c.fresh) s.todos.forEach(t=>t.done=false);
  if(s.sessionDone) s.doneDays.push(TODAY);
  if(c.overlay) openOverlay(s,c.overlay);
  return s;
}
function openOverlay(s,x,o){
  s.overlay=x;
  if(x==='event') s.ev=newEventForm(s,o);
  if(x==='settings') s.draft=[...s.schedule];
  if(x==='addTodo') s.nt={title:'',cat:'Work',pri:'Medium',due:'',notes:'',showDue:false,showNotes:false};
}

/* ───────── Derived ───────── */
const doneCount=s=>s.todos.filter(t=>t.done).length;
const isActive=s=>doneCount(s)>0||s.sessionDone||(s.session&&s.session.items.some(i=>i.sets.length));
const streakOf=s=>BASE_STREAK+(isActive(s)?1:0);
const todayIntensity=s=>Math.min(4,doneCount(s)+(s.sessionDone?2:0));

/* ───────── Screens ───────── */
function todayScreen(inst){
  const s=inst.state, done=doneCount(s), active=isActive(s), split=s.schedule[TODAY];
  let ring,title,sub;
  if(!split){ring='on';title='Rest day';sub='Counts as complete for your streak'}
  else if(s.session){ring='live';title=`${SPLIT[s.session.split]} day`;sub=`In progress · <span class="js-timer">${fmtTime(Date.now()-s.session.startedAt)}</span>`}
  else if(s.sessionDone){ring='on';title=`${SPLIT[split]} day`;sub='Done · logged today'}
  else {ring='';title=`${SPLIT[split]} day`;sub=`Scheduled · ${planActive(planFor(s)).length} exercises`}
  const dots=DAYS.map((d,i)=>`<i class="${i<TODAY||(i===TODAY&&active)?'':'off'}"></i>`).join('')+DAYS.map(d=>`<span>${d[0]}</span>`).join('');
  return `<div class="pad" style="padding-top:14px">
    <button class="eyebrow" data-a="calJump" data-x="0" title="Open calendar">Saturday 6 September</button>
    <h1 class="title" style="margin-top:8px">Today</h1>
    <div class="streak">
      <div><div class="num ${inst.flash==='streak'?'pulse':''}">${streakOf(s)}<span class="live ${active?'':'off'}"></span></div><div class="lbl">day streak</div></div>
      <div class="wdots">${dots}</div>
    </div>
    <button class="card split" data-a="tab" data-x="train"><span class="ring ${ring}">${ring==='on'?ic('check',3):''}</span><div><b>${title}</b><span>${sub}</span></div></button>
    ${upNextHTML(s)}
    <div class="rb" style="margin:34px 0 14px"><h2 class="h-sec">Tasks</h2><span class="count ${inst.flash==='tasks'||inst.flash==='streak'?'tick':''}"><span>${done} of ${s.todos.length}</span></span></div>
    ${s.todos.length?s.todos.map(t=>`<div class="todo ${t.done?'done':''}">
      <button class="todo-hit" data-a="toggleTodo" data-x="${t.id}" role="checkbox" aria-checked="${t.done}">
      <span class="cb">${t.done?ic('check',3):''}</span>
      <span class="tt">${esc(t.title)}</span>
      ${t.pri==='High'&&!t.done?'<span class="pri" title="High priority"></span>':''}
      ${t.cat?`<span class="tag">${esc(t.cat)}</span>`:''}</button>
      <button class="todo-more" data-a="taskOpen" data-x="${t.id}" aria-label="Details for ${esc(t.title)}">${ic('right',2.2)}</button></div>`).join(''):'<div class="empty">Nothing on the list. Tap + to add a task.</div>'}
  </div>`;
}

function weekChips(s){
  return DAYS.map((d,i)=>{
    const sp=s.schedule[i]; let cls='', txt=sp?SPLIT[sp]:'—';
    if(i===TODAY) cls='today';
    else if(!sp) cls='';
    else if(s.doneDays.includes(i)) cls='done';
    else if(i<TODAY) cls='missed';
    if(i===TODAY&&s.doneDays.includes(i)) txt=sp?SPLIT[sp]:'—';
    return `<div><div class="d">${d[0]}</div><div class="w ${cls}">${txt}</div></div>`;
  }).join('');
}
// One list for both Today's plan (mode 'plan': skip = today only) and the
// program editor in Settings (mode 'program': remove = permanent).
function exListHTML(u,{ids,split,edit,mode,skipped=[],added=[]}){
  let last=null; const pre=mode==='plan'?'plan':'prog';
  if(!ids.length) return `<div class="card plan"><div class="prow"><div class="sub">No exercises. Add one below.</div></div></div>`;
  return `<div class="card plan">${ids.map((id,i)=>{
    const ex=EXM[id], sk=skipped.includes(id), ad=added.includes(id);
    const sec=secOf(id,split,ad);
    const head=sec&&sec!==last?`<div class="eyebrow plan-sec">${SECTION[sec]}</div>`:''; last=sec;
    const sub=sk?'Skipped today':`Target ${tgtTxt(ex,u)}${ad?' · today only':''}`;
    const body=`<div><div class="nm">${ex.name}</div><div class="sub">${sub}</div></div>`;
    if(!edit) return `${head}<button class="prow ${sk?'skip':''}" data-a="tgOpen" data-x="${id}">${body}<span class="chev-r">${ic('right',2.2)}</span></button>`;
    const third=mode==='plan'
      ?`<button data-a="planSkip" data-x="${id}" aria-label="${sk?'Restore':'Skip today'}">${ic(sk?'plus':'minus',2.4)}</button>`
      :`<button data-a="progRemove" data-x="${id}" aria-label="Remove from program">${ic('x',2.4)}</button>`;
    return `${head}<div class="prow ${sk?'skip':''}">${body}<span class="ctl">
      <button data-a="${pre}Move" data-x="${id}" data-d="-1" ${i===0?'disabled':''} aria-label="Move up">${ic('up',2.4)}</button>
      <button data-a="${pre}Move" data-x="${id}" data-d="1" ${i===ids.length-1?'disabled':''} aria-label="Move down">${ic('down',2.4)}</button>
      ${third}</span></div>`;
  }).join('')}</div>`;
}
function planHTML(inst,p){
  return `<div class="rb plan-h"><span class="eyebrow">Today's plan</span><button class="txt-btn" data-a="planEdit">${p.edit?'Done':'Edit'}</button></div>
    ${exListHTML(inst.state.unit,{...p,mode:'plan'})}
    <button class="add-ex" data-a="open" data-x="addExercise">${ic('plus',2.2)}Add exercise</button>`;
}
function trainScreen(inst){
  const s=inst.state, split=s.schedule[TODAY], p=planFor(s);
  const scheduled=s.schedule.slice(0,TODAY+1).filter(Boolean).length;
  const done=s.doneDays.filter(i=>i<=TODAY&&s.schedule[i]).length;
  const mins=n=>`${n} minute${n===1?'':'s'}`;
  let hero;
  if(!split){
    hero=`<div class="display">Rest</div><p class="lede">Rest day. It counts toward your streak. Finish a task to keep the day active.</p>
      <button class="btn ghost block" style="margin-top:36px" data-a="open" data-x="trainElse">Train anyway</button>`;
  } else if(s.sessionDone){
    hero=`<div class="display">${SPLIT[split]}</div><p class="lede">Done for today. ${mins(s.lastDuration)} logged. Rest well.</p>
      <button class="btn ghost block" style="margin-top:36px" data-a="start" data-x="${split}">Train again</button>${planHTML(inst,p)}`;
  } else {
    const n=planActive(p).length, sk=p.skipped.length;
    hero=`<div class="display">${SPLIT[split]}</div><p class="lede">${n} exercise${n===1?'':'s'} queued${sk?` · ${sk} skipped`:''}. Last session ran ${mins(s.lastDuration)}.</p>
      <button class="btn primary block" style="margin-top:36px" data-a="start" data-x="${split}" ${n?'':'disabled'}>Start Session</button>
      <button class="link" data-a="open" data-x="trainElse">Train something else instead</button>${planHTML(inst,p)}`;
  }
  return `<div class="pad" style="padding-top:14px">
    <div class="rb"><h1 class="title">Train</h1><button class="icon-btn" data-a="open" data-x="settings" aria-label="Settings">${ic('gear',1.8)}</button></div>
    <div class="eyebrow" style="margin-top:52px">Today</div>
    ${hero}
    <hr class="hair">
    <div class="rb"><span class="eyebrow">This week</span><span style="font-size:15px;font-weight:700">${done} of ${scheduled} done</span></div>
    <div class="week">${weekChips(s)}</div>
  </div>`;
}

function setRow(inst,st,i,ex){
  const u=inst.state.unit;
  const main=(st.side?`${st.side} · `:'')+`${st.reps} reps`+(st.weight!=null?` · ${fmtW(st.weight,u)}`:'');
  const meta=[st.distance!=null&&`${st.distance} ${ex.distance}`,st.feeling!=null&&`feel ${st.feeling}`,st.failure&&'to failure',`${st.rest} min rest`].filter(Boolean).join(' · ');
  return `<div class="set ${st.key===inst.lastSet?'slide':''}"><span class="n">${i+1}</span><span class="main">${main}</span><span class="meta">${meta}</span></div>`;
}
function logger(inst,item,ex){
  const d=item.draft, u=inst.state.unit;
  const wDisp=u==='kg'?+d.weight.toFixed(1):Math.round(d.weight*2.20462);
  return `<div class="logger">
    ${item.sets.length?`<div class="sets">${item.sets.map((st,i)=>setRow(inst,st,i,ex)).join('')}</div>`:'<div class="sets" style="border-top:1px solid var(--hair);margin-bottom:18px"></div>'}
    ${ex.unilateral?`<div class="seg" style="margin-bottom:18px"><button class="${d.side==='L'?'on':''}" data-a="side" data-x="L">Left</button><button class="${d.side==='R'?'on':''}" data-a="side" data-x="R">Right</button></div>`:''}
    <div class="rb"><span class="eyebrow">Set ${item.sets.length+1}</span><span class="eyebrow" style="color:var(--green-soft)">Target ${tgtTxt(ex,u)}</span></div>
    <div class="stepper"><span class="lab">Reps</span><button data-a="step" data-x="reps" data-d="-1" aria-label="Fewer reps">${ic('minus',2.4)}</button><b>${d.reps}</b><button data-a="step" data-x="reps" data-d="1" aria-label="More reps">${ic('plus',2.4)}</button></div>
    ${ex.weight?`<div class="stepper"><span class="lab">Weight</span><button data-a="step" data-x="weight" data-d="-1">${ic('minus',2.4)}</button><b>${wDisp}<small>${u}</small></b><button data-a="step" data-x="weight" data-d="1">${ic('plus',2.4)}</button></div>`:''}
    <div class="fields ${ex.distance?'two':''}">
      <label><span class="eyebrow">Rest (min)</span><div class="input"><input inputmode="decimal" data-in="rest" value="${d.rest}"><span>min</span></div></label>
      ${ex.distance?`<label><span class="eyebrow">Distance</span><div class="input"><input inputmode="decimal" data-in="distance" value="${d.distance}"><span>${ex.distance}</span></div></label>`:''}
    </div>
    ${ex.feeling?`<div class="lab-row"><span class="eyebrow">Feeling</span><div class="feel"><span class="hint">1 hardest · 5 easiest</span><div class="dots5">${[1,2,3,4,5].map(n=>`<button class="${d.feeling===n?'on':''}" data-a="feel" data-x="${n}">${n}</button>`).join('')}</div></div></div>`:''}
    <button class="toggle" data-a="fail"><span>To failure</span><span class="sw-t ${d.failure?'on':''}"></span></button>
    <div class="actions">
      <button class="btn tint" data-a="repeat" ${item.sets.length?'':'disabled'}>${ic('repeat',2)}Repeat Last Set</button>
      <button class="btn primary" data-a="log">Log Set</button>
    </div>
  </div>`;
}
function sessionScreen(inst){
  const s=inst.state, se=s.session;
  let lastSec=null;
  const cards=se.items.map(item=>{
    const ex=EXM[item.id], open=se.open===item.id, n=item.sets.length;
    // Upper sessions group under Push / Pull; exercises added from the other split go under "Added".
    const sec=secOf(item.id,se.split,!s.program[se.split].includes(item.id));
    const head=sec&&sec!==lastSec?`<div class="eyebrow grp-h">${SECTION[sec]}</div>`:'';
    lastSec=sec;
    return `${head}<div class="ex ${open?'open':''}">
      <button class="ex-head" data-a="toggleEx" data-x="${item.id}"><div><div class="ex-name">${ex.name}</div><div class="ex-sub">${n?`${n} of ${ex.target.sets} sets logged`:`Target ${tgtTxt(ex,s.unit)}`}</div></div><span class="chev">${ic(open?'up':'down',2.4)}</span></button>
      ${open?logger(inst,item,ex):''}
    </div>`;
  }).join('');
  return `<div class="s-head">
      <div class="rb"><button class="hbtn" data-a="minimize" aria-label="Minimise session">${ic('down',2.4)}</button><span class="timer"><i></i><span class="js-timer">${fmtTime(Date.now()-se.startedAt)}</span></span></div>
      <h1>${SPLIT[se.split]}</h1><p>Session in progress · ${se.items.length} exercises</p>
    </div>
    <div class="pad">
      ${cards}
      <button class="add-ex" data-a="open" data-x="addExercise">${ic('plus',2.2)}Add exercise</button>
      <button class="btn dark block" style="margin-top:22px" data-a="finish">Finish Session</button>
    </div>`;
}

function smooth(pts){
  let d=`M${pts[0][0]},${pts[0][1]}`;
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    d+=` C${(p1[0]+(p2[0]-p0[0])/6).toFixed(1)},${(p1[1]+(p2[1]-p0[1])/6).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])/6).toFixed(1)},${(p2[1]-(p3[1]-p1[1])/6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
function gridHTML(s){
  const r=rng(42); let cells='';
  for(let c=0;c<52;c++) for(let row=0;row<7;row++){
    const ago=(51-c)*7+(TODAY-row);
    const v=r();
    if(ago<0){cells+='<i class="c f"></i>';continue}
    const rest=!s.schedule[row];
    let lvl;
    if(ago===0) lvl=todayIntensity(s);
    else if(ago<=11) lvl=rest?1+Math.floor(v*2):2+Math.floor(v*3);
    else if(ago===12) lvl=0;
    else lvl=rest?(v<.55?0:1):(v<.18?0:1+Math.floor(v*3.99));
    lvl=Math.min(4,lvl);
    const cls=lvl?`l${lvl}`:(rest?'rest':'');
    cells+=`<i class="c ${cls} ${ago===0?'now':''}" title="${ago===0?'Today':ago+' days ago'}${rest?' · rest day':''}"></i>`;
  }
  return cells;
}
// Best weight per week for 10 weeks, climbing in weight_step_kg jumps to today's target.
function progValues(id){
  const ex=EXM[id], r=rng(hash(id)), v=[ex.target.kg];
  for(let i=0;i<9;i++) v.unshift(Math.max(ex.step,v[0]-(r()<.55?ex.step:0)));
  return v;
}
function progressScreen(inst){
  const s=inst.state;
  // trend
  const W=300,H=110, vals=Array.from({length:30},(_,i)=>.7+.13*Math.sin(i*.62-.9)+i*.004);
  const pts=vals.map((v,i)=>[2+i*(W-4)/29, H-8-(v-.5)*H*1.9]);
  const line=smooth(pts), area=line+` L${pts.at(-1)[0]},${H} L${pts[0][0]},${H} Z`;
  // progression
  const pv=progValues(s.progEx), ex=EXM[s.progEx];
  const mn=Math.min(...pv)-1, mx=Math.max(...pv)+1;
  const pp=pv.map((v,i)=>[8+i*(W-16)/9, 110-((v-mn)/(mx-mn))*90]);
  const best=Math.max(...pv);
  const bestDisp=ex.weight?(s.unit==='kg'?best:Math.round(best*2.20462)):best;
  const workouts=s.doneDays.length, tasksWeek=27+doneCount(s), streak=streakOf(s);
  const goal=(label,a,b)=>`<div class="card pcard"><div class="goal-h"><span>${label}</span><b>${a}/${b}</b></div><div class="bar"><i style="width:${Math.min(100,a/b*100)}%"></i></div></div>`;
  return `<div class="pad" style="padding-top:14px">
    <h1 class="title">Progress</h1>
    <div class="card pcard" style="margin-top:22px">
      <div class="rb"><h3>Activity</h3><span class="r">Last 12 months</span></div>
      <div class="grid-wrap js-grid"><div class="grid">${gridHTML(s)}</div></div>
      <div class="legend">Less <i style="background:var(--i0)"></i><i style="background:var(--i1)"></i><i style="background:var(--i2)"></i><i style="background:var(--i3)"></i><i style="background:var(--i4)"></i> More<span class="gap"></span><i style="box-shadow:inset 0 0 0 1px #DEE0D7"></i> Rest</div>
    </div>
    <div class="card pcard">
      <div class="rb"><h3>Tasks completed</h3><span class="r">30 days</span></div>
      <div class="stat"><b>84%</b><span class="delta">+9 pts</span></div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin-top:14px;overflow:visible">
        <path d="${area}" fill="var(--lime-tint)"/><path d="${line}" fill="none" stroke="var(--lime)" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="4.5" fill="var(--green)" stroke="#fff" stroke-width="2"/>
      </svg>
      <div class="axis"><span>8 Aug</span><span>22 Aug</span><span>6 Sep</span></div>
    </div>
    ${goal('Workouts this week',workouts,s.goals.workouts)}
    ${goal('Tasks done this week',tasksWeek,s.goals.tasks)}
    ${goal('Streak to record',streak,21)}
    <div class="card pcard">
      <h3>Exercise progression</h3>
      <div class="pchips">${EX.map(e=>`<button class="chip ${e.id===s.progEx?'on':''}" data-a="progEx" data-x="${e.id}">${e.name}</button>`).join('')}</div>
      <div class="prog-stat"><b>${bestDisp}</b><span>best set · ${ex.weight?s.unit:'reps'}</span></div>
      <svg viewBox="0 0 ${W} 120" width="100%" style="display:block;margin-top:8px;overflow:visible">
        ${[20,65,110].map(y=>`<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--hair)" stroke-dasharray="3 4"/>`).join('')}
        <path d="${smooth(pp)}" fill="none" stroke="var(--lime)" stroke-width="2.6" stroke-linecap="round"/>
        ${pp.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i===9?5:3}" fill="${i===9?'var(--green)':'#fff'}" stroke="${i===9?'#fff':'var(--lime)'}" stroke-width="2"/>`).join('')}
      </svg>
      <div class="axis"><span>10 wks ago</span><span>Now</span></div>
    </div>
  </div>`;
}

/* ───────── Overlays ───────── */
function overlayHTML(inst){
  const s=inst.state; let body='';
  if(CAL_OVERLAYS.includes(s.overlay)) return calOverlayHTML(inst);
  if(s.overlay==='settings'){
    const rows=DAYS.map((d,i)=>`<div class="srow ${i===TODAY?'today':''}"><b>${d}</b><div class="seg sm">${['upper','lower',null].map(o=>`<button class="${s.draft[i]===o?'on':''}" data-a="sched" data-x="${i}" data-d="${o||'rest'}">${o?SPLIT[o]:'Rest'}</button>`).join('')}</div></div>`).join('');
    const changed=s.draft.some((v,i)=>v!==s.schedule[i]);
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">Weekly Schedule</h2><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:18px">Set the split for each day. Rest counts as complete.</p>
      ${rows}
      <button class="btn primary block" style="margin-top:22px" data-a="saveSched" ${changed?'':'disabled'}>${changed?'Save schedule':'Schedule saved'}</button>
      <h2 class="sheet-t" style="margin-top:36px">Program</h2>
      <p class="sheet-sub" style="margin-bottom:8px">The exercises each split runs. Changes apply to every future session.</p>
      ${['upper','lower'].map(k=>{const l=s.program[k], n=l.length;return `<button class="pick" data-a="pushOv" data-x="program" data-d="${k}"><div><b>${SPLIT[k]}</b><br><span>${n} exercise${n===1?'':'s'}${s.schedule[TODAY]===k?' · today':''}</span></div>${ic('right')}</button>`}).join('')}
      <div class="prefs">
        <div><div class="pref-l"><b>Weight unit</b><span>Stored in kg</span></div><div class="seg sm">${['kg','lb'].map(u=>`<button class="${s.unit===u?'on':''}" data-a="unit" data-x="${u}">${u}</button>`).join('')}</div></div>
        <div><div class="pref-l"><b>Goals</b><span>Weekly targets</span></div>
          <div class="goal-row"><span>Workouts per week</span><div class="mini-step"><button data-a="goal" data-x="workouts" data-d="-1">${ic('minus',2.4)}</button><b>${s.goals.workouts}</b><button data-a="goal" data-x="workouts" data-d="1">${ic('plus',2.4)}</button></div></div>
          <div class="goal-row"><span>Tasks per week</span><div class="mini-step"><button data-a="goal" data-x="tasks" data-d="-5">${ic('minus',2.4)}</button><b>${s.goals.tasks}</b><button data-a="goal" data-x="tasks" data-d="5">${ic('plus',2.4)}</button></div></div>
        </div>
        ${notifPrefsHTML(s)}
        <div><div class="pref-l"><b>Theme</b></div><div class="seg sm">${['light','system','dark'].map(t=>`<button class="${s.theme===t?'on':''}" data-a="theme" data-x="${t}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div></div>
        <button class="arrow-row" data-a="toast" data-x="Password is set via APP_PASSWORD env var|proxy.ts"><span>App password</span>${ic('right')}</button>
      </div>`;
  }
  if(s.overlay==='addTodo'){
    const n=s.nt;
    body=`<div class="grab"></div>
      <div class="rb"><span class="eyebrow">New task</span><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <input class="big-input js-title" data-in="title" placeholder="What needs doing?" value="${esc(n.title)}" autocomplete="off">
      <div class="eyebrow" style="margin-top:22px">Category</div>
      <div class="chips">${['Work','Personal','Health','Admin'].map(c=>`<button class="chip ${n.cat===c?'on':''}" data-a="cat" data-x="${c}">${c}</button>`).join('')}<button class="chip add" data-a="toast" data-x="Custom categories: free-text on todos.category|todos.category" aria-label="New category">${ic('plus',2.2)}</button></div>
      <div class="eyebrow" style="margin-top:22px;margin-bottom:10px">Priority</div>
      <div class="seg white">${['Low','Medium','High'].map(p=>`<button class="${n.pri===p?'on':''}" data-a="pri" data-x="${p}">${p}</button>`).join('')}</div>
      <div style="margin-top:18px">
        <button class="rowlink" data-a="showDue">${ic('cal',2)}${n.due?`Due ${esc(n.due)}`:'Add due date'}</button>
        ${n.showDue?`<input type="date" class="soft-in" data-in="due" value="${esc(n.due)}">`:''}
        <button class="rowlink" data-a="showNotes">${ic('notes',2)}Add notes</button>
        ${n.showNotes?`<textarea class="soft-in" data-in="notes" placeholder="Notes">${esc(n.notes)}</textarea>`:''}
      </div>
      <button class="btn primary block js-add" style="margin-top:22px" data-a="addTodo" ${n.title.trim()?'':'disabled'}>Add Task</button>`;
  }
  if(s.overlay==='task') body=taskSheetHTML(s);
  if(s.overlay==='trainElse'){
    const today=s.schedule[TODAY];
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">Train something else</h2><button class="x-btn" data-a="close">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:10px">The session is saved under the split you pick.</p>
      ${['upper','lower'].map(k=>`<button class="pick ${k===today?'sched':''}" data-a="start" data-x="${k}"><div><b>${SPLIT[k]}</b><br><span>${s.program[k].length} exercises${k===today?' · scheduled today':''}</span></div>${ic('right')}</button>`).join('')}`;
  }
  if(s.overlay==='target'){
    const t=s.tg, ex=EXM[t.id], o=ex.target, changed=t.sets!==o.sets||t.reps!==o.reps||t.kg!==o.kg;
    const row=(label,k,val,cls='')=>`<div class="goal-row"><span>${label}</span><div class="mini-step"><button data-a="tg" data-x="${k}" data-d="-1" aria-label="Less">${ic('minus',2.4)}</button><b class="${cls}">${val}</b><button data-a="tg" data-x="${k}" data-d="1" aria-label="More">${ic('plus',2.4)}</button></div></div>`;
    body=`<div class="grab"></div>
      <div class="rb"><span class="eyebrow">Target</span><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <h2 class="sheet-t" style="margin-top:10px">${ex.name}</h2>
      <p class="sheet-sub" style="margin-bottom:10px">Changes the target for every future session. Weight steps by ${fmtW(ex.step,'kg')}.</p>
      ${row('Sets','sets',t.sets)}${row('Reps','reps',t.reps)}${row('Weight','kg',fmtW(t.kg,s.unit),'tg-val')}
      <button class="btn primary block" style="margin-top:22px" data-a="tgSave" ${changed?'':'disabled'}>${changed?'Save target':'Target saved'}</button>`;
  }
  if(s.overlay==='program'){
    const k=s.progSplit, l=s.program[k], other=k==='upper'?'lower':'upper';
    body=`<div class="grab"></div>
      <div class="rb"><span class="eyebrow">Program</span><button class="x-btn" data-a="close" aria-label="Back">${ic('x',2.4)}</button></div>
      <div class="rb" style="margin-top:10px;align-items:flex-end"><h2 class="sheet-t">${SPLIT[k]}</h2><button class="txt-btn" data-a="progSplit" data-x="${other}">Edit ${SPLIT[other]} ${ic('right',2.2).replace('class="ic"','class="ic" style="width:14px;height:14px;vertical-align:-2px"')}</button></div>
      <p class="sheet-sub">Every future ${SPLIT[k]} day uses this list. To change just today, use Today's plan on Train.</p>
      <div class="rb plan-h" style="margin-top:22px"><span class="eyebrow">${l.length} exercise${l.length===1?'':'s'}</span><button class="txt-btn" data-a="progEdit">${s.progEdit?'Done':'Edit'}</button></div>
      ${exListHTML(s.unit,{ids:l,split:k,edit:s.progEdit,mode:'program'})}
      <button class="add-ex" data-a="pushOv" data-x="addExercise" data-d="program">${ic('plus',2.2)}Add to ${SPLIT[k]}</button>`;
  }
  if(s.overlay==='addExercise'){
    const forProg=s.addFor==='program';
    const have=new Set(forProg?s.program[s.progSplit]:s.session?s.session.items.map(i=>i.id):(s.plan?s.plan.ids:[]));
    const rest=EX.filter(e=>!have.has(e.id));
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">${forProg?`Add to ${SPLIT[s.progSplit]}`:'Add exercise'}</h2><button class="x-btn" data-a="close">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:6px">${forProg?`Added to every future ${SPLIT[s.progSplit]} day.`:s.session?'Added to this session.':'Added for today only.'}</p>
      ${rest.length?['upper','lower'].map(g=>{const l=rest.filter(e=>e.group===g);return l.length?`<div class="eyebrow grp-h">${SPLIT[g]}</div>`+l.map(e=>`<button class="ex-pick" data-a="addEx" data-x="${e.id}"><div>${e.name}<br><span>Target ${tgtTxt(e,s.unit)}</span></div>${ic('plus',2.2)}</button>`).join(''):''}).join(''):'<p class="sheet-sub">Every exercise is already in this session.</p>'}`;
  }
  return `<div class="${inst.anim?'anim':''}"><div class="backdrop" data-a="close"></div><div class="sheet">${body}</div></div>`;
}

/* Task details sheet (todos): view and edit every field in place. Mirrors
   src/app/(tabs)/task-sheet.tsx. "Save changes" stays off until a field
   differs; Mark done works without saving; delete takes a second tap. */
const TE_CATS=['Work','Personal','Health','Admin'];
const dueTxt=(day,done)=>day==null?null:day<0&&!done?{t:`Overdue · ${dayLabel(day)}`,k:'over'}:day===0?{t:'Today',k:'soon'}:day===1?{t:'Tomorrow',k:'soon'}:{t:dayLabel(day),k:'later'};
const addedTxt=off=>off===0?'Added today':off===-1?'Added yesterday':`Added ${dayLabel(off)}`;
const nextMonday=()=>TODAY===0?7:7-TODAY;     // TODAY is Mon-based
function teDirty(s){
  const e=s.te,t=s.todos.find(x=>x.id===e.id);if(!t)return false;
  return e.title.trim()!==t.title||(e.cat||null)!==(t.cat||null)||e.pri!==t.pri||e.day!==(t.day??null)||e.notes.trim()!==(t.notes||'');
}
function teSync(el,s){
  const b=el.querySelector('.js-tesave');if(!b)return;
  const d=teDirty(s);b.disabled=!(d&&s.te.title.trim());b.textContent=d?'Save changes':'No changes';
}
const grow=ta=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'};
function taskSheetHTML(s){
  const e=s.te,t=s.todos.find(x=>x.id===e.id);if(!t)return '';
  const due=dueTxt(e.day,t.done),dirty=teDirty(s),custom=e.cat&&!TE_CATS.includes(e.cat);
  const picks=[['Today',0],['Tomorrow',1],['Next week',nextMonday()]];
  return `<div class="grab"></div>
    <div class="rb"><div class="te-meta"><span class="te-status ${t.done?'done':''}">${t.done?ic('check',3)+'Done today':'Open'}</span><span>${addedTxt(t.added??-1)}</span></div><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
    <textarea class="te-title ${t.done?'done':''}" data-in="te.title" rows="1" maxlength="200" aria-label="Task title" enterkeyhint="done">${esc(e.title)}</textarea>
    <button class="btn ${t.done?'ghost':'tint'} block te-done" data-a="teDone">${t.done?ic('undo',2.2)+'Mark as not done':ic('check',2.6)+'Mark done'}</button>
    <div class="te-card">
      <div class="te-f"><div class="te-h"><span>${ic('flag')}Priority</span></div>
        <div class="seg white sm">${['Low','Medium','High'].map(p=>`<button class="${e.pri===p?'on':''}" data-a="tePri" data-x="${p}">${p}</button>`).join('')}</div></div>
      <div class="te-f"><div class="te-h"><span>${ic('cal')}Due date</span>${due?`<em class="te-due ${due.k}">${due.t}</em>`:'<em class="te-none">None</em>'}</div>
        <div class="te-row">${picks.map(([l,o])=>`<button class="chip sm ${e.day===o?'on':''}" data-a="teDue" data-x="${o}">${l}</button>`).join('')}
          <input type="date" class="te-date" data-in="te.due" value="${e.day==null?'':isoOf(e.day)}" aria-label="Pick a due date">
          ${e.day!=null?'<button class="te-clear" data-a="teDue" data-x="">Clear</button>':''}</div></div>
      <div class="te-f"><div class="te-h"><span>${ic('tag')}Category</span></div>
        <div class="chips" style="margin-top:0">${TE_CATS.map(c=>`<button class="chip sm ${e.cat===c?'on':''}" data-a="teCat" data-x="${c}">${c}</button>`).join('')}${custom?`<button class="chip sm on" data-a="teCat" data-x="${esc(e.cat)}">${esc(e.cat)}</button>`:''}<button class="chip sm add" data-a="teCustom" aria-label="New category">${ic('plus',2.2)}</button></div>
        ${e.customOpen?'<input class="soft-in" data-in="te.cat" placeholder="New category" maxlength="40" style="margin:10px 0 0">':''}</div>
      <div class="te-f"><div class="te-h"><span>${ic('notes')}Notes</span></div><textarea class="soft-in" data-in="te.notes" placeholder="Add notes" maxlength="2000" style="margin:0">${esc(e.notes)}</textarea></div>
    </div>
    <div class="te-foot"><button class="te-del ${e.confirm?'armed':''}" data-a="teDel" aria-label="${e.confirm?'Tap again to delete this task':'Delete task'}">${ic('trash',2.2)}${e.confirm?'Delete?':''}</button><button class="btn primary js-tesave" data-a="teSave" ${dirty&&e.title.trim()?'':'disabled'}>${dirty?'Save changes':'No changes'}</button></div>`;
}

function tabbar(s){
  return `<nav class="tabbar">${['today','calendar','train','progress'].map(t=>`<button class="tab ${s.screen===t?'on':''}" data-a="tab" data-x="${t}">${ic(t,1.9)}${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}<span class="home"></span></nav>`;
}

/* ───────── Instance + render ───────── */
const INST=[];
function render(inst){
  const s=inst.state, el=inst.el;
  const sc=el.querySelector('.scroll'), sh=el.querySelector('.sheet'), gw=el.querySelector('.js-grid'), cb=el.querySelector('.js-calbody');
  const keep={sc:sc&&inst.keepScroll?sc.scrollTop:0, sh:sh&&s.overlay&&!inst.anim?sh.scrollTop:0, gw:gw?gw.scrollLeft:null, cb:cb?cb.scrollTop:0};
  const inSession=s.screen==='train'&&s.session;
  const showMini=s.session&&!inSession;
  const screen=s.screen==='today'?todayScreen(inst):s.screen==='calendar'?calendarScreen(inst):s.screen==='train'?(s.session?sessionScreen(inst):trainScreen(inst)):progressScreen(inst);
  const fab=s.screen==='today'?['addTodo','Add task']:s.screen==='calendar'?['event','New event']:null;
  el.innerHTML=`
    <div class="status"><span>${hm(s.nowMin)}</span><span class="sb"><i></i><i></i><b><em></em></b></span></div>
    <div class="scroll ${s.screen==='calendar'?'cal-mode':''}">${screen}</div>
    ${fab?`<button class="fab ${showMini?'raised':''}" data-a="open" data-x="${fab[0]}" aria-label="${fab[1]}">${ic('plus',2.6)}</button>`:''}
    ${showMini?`<button class="mini" data-a="tab" data-x="train"><span class="dot"></span>${SPLIT[s.session.split]} <span class="t js-timer">${fmtTime(Date.now()-s.session.startedAt)}</span><span class="go">Resume${ic('right',2.4)}</span></button>`:''}
    ${tabbar(s)}
    ${s.overlay?overlayHTML(inst):''}
    ${inst.notif?notifHTML(inst):''}
    <div class="toast ${inst.toast?'show':''}">${inst.toast||''}</div>`;
  const ncb=el.querySelector('.js-calbody');
  if(ncb){
    const a=ncb.querySelector('.js-anchor');
    const st=ncb.querySelector('.cal-sticky');
    ncb.scrollTop=inst.calAnchor?(a?a.offsetTop+a.offsetParent.offsetTop-(st?st.offsetHeight:0)-8:0):keep.cb;
  }
  inst.calAnchor=false;
  if(inst.notif) inst.notif.anim=false;
  const nsc=el.querySelector('.scroll'); if(nsc) nsc.scrollTop=keep.sc;
  const nsh=el.querySelector('.sheet'); if(nsh&&keep.sh) nsh.scrollTop=keep.sh;
  const ngw=el.querySelector('.js-grid'); if(ngw) ngw.scrollLeft=keep.gw??ngw.scrollWidth;
  el.querySelectorAll('.te-title').forEach(grow);
  if(inst.focus){const f=el.querySelector(inst.focus); f&&f.focus({preventScroll:true}); inst.focus=null}
  inst.flash=null; inst.anim=false; inst.lastSet=null; inst.keepScroll=true;
  if(window.onAppRender) window.onAppRender(inst);
}
function toast(inst,msg,code){
  inst.toast=`${esc(msg)}${code?`<span class="mono">${esc(code)}</span>`:''}`;
  if(window.onAppToast) window.onAppToast(inst,msg,code);
  clearTimeout(inst.tt);
  inst.tt=setTimeout(()=>{inst.toast=null;const t=inst.el.querySelector('.toast');t&&t.classList.remove('show')},2600);
}

const A={
  tab(i,x){const s=i.state;s.screen=x;s.overlay=null;i.keepScroll=false;if(x==='calendar')i.calAnchor=true},
  open(i,x){const s=i.state;s.backs=[];s.addFor=null;openOverlay(s,x);i.anim=true},
  // Open a sheet on top of the current one; close returns to it.
  pushOv(i,x,d){
    const s=i.state;(s.backs||(s.backs=[])).push(s.overlay);
    if(x==='program'){s.progSplit=d;s.progEdit=false}
    if(x==='addExercise') s.addFor=d||null;
    s.overlay=x;i.anim=true;
  },
  close(i){const s=i.state;const b=(s.backs||[]).pop();s.overlay=b||null;if(!b){s.backs=[];s.addFor=null}else if(b!=='addExercise')s.addFor=null},
  toast(i,x){const [m,c]=x.split('|');toast(i,m,c)},
  toggleTodo(i,x){
    const s=i.state,t=s.todos.find(t=>t.id==x),before=streakOf(s);
    t.done=!t.done;
    i.flash=streakOf(s)>before?'streak':'tasks';
    toast(i,t.done?'Task completed':'Task reopened',`${t.done?'completeTodo':'uncompleteTodo'}() → daily_activity.todos_completed ${t.done?'+1':'−1'}`);
  },
  start(i,x){
    const s=i.state, p=s.plan&&s.plan.split===x?s.plan:null, ids=p?planActive(p):[...s.program[x]];
    if(p) p.edit=false;
    if(!ids.length){toast(i,`${SPLIT[x]} has no exercises`,'Add some in Settings → Program');return}
    s.session=makeSession(x,0,{},ids[0],ids);s.screen='train';s.overlay=null;i.keepScroll=false;toast(i,`${SPLIT[x]} session started`,'startSession() → workout_sessions')},
  toggleEx(i,x){const se=i.state.session;se.open=se.open===x?null:x},
  step(i,x,d){
    const s=i.state,it=cur(s);if(!it)return;d=+d;
    if(x==='reps') it.draft.reps=Math.max(0,it.draft.reps+d);
    if(x==='weight'){ if(s.unit==='kg') it.draft.weight=Math.max(0,+(it.draft.weight+EXM[it.id].step*d).toFixed(2)); else it.draft.weight=Math.max(0,(Math.round(it.draft.weight*2.20462)+5*d)/2.20462); }
  },
  side(i,x){cur(i.state).draft.side=x},
  feel(i,x){cur(i.state).draft.feeling=+x},
  fail(i){const d=cur(i.state).draft;d.failure=!d.failure},
  log(i){
    const it=cur(i.state),ex=EXM[it.id],st=buildSet(ex,it.draft);
    it.sets.push(st);i.lastSet=st.key;
    if(ex.unilateral) it.draft.side=it.draft.side==='L'?'R':'L';
    toast(i,`Set ${it.sets.length} logged`,'logSet() → workout_sets');
  },
  repeat(i){
    const it=cur(i.state),ex=EXM[it.id],last=it.sets.at(-1);if(!last)return;
    const st={...last,key:uid()}; if(ex.unilateral) st.side=last.side==='L'?'R':'L';
    it.sets.push(st);i.lastSet=st.key;it.draft=draftFrom(ex,st);
    toast(i,`Set ${it.sets.length} repeated`,'logSet() · one tap, same values');
  },
  minimize(i){i.state.screen='today';i.keepScroll=false},
  finish(i){
    const s=i.state,se=s.session,n=se.items.reduce((a,b)=>a+b.sets.length,0);
    s.lastDuration=Math.max(1,Math.round((Date.now()-se.startedAt)/60000));
    s.session=null;
    if(n) s.sessionEndMin=s.nowMin;
    if(n){s.sessionDone=true;if(!s.doneDays.includes(TODAY))s.doneDays.push(TODAY);}
    i.keepScroll=false;
    toast(i,n?`Session saved · ${n} sets · ${s.lastDuration} min`:'Empty session discarded',n?'closeSession() → daily_activity.session_count +1':'');
  },
  addEx(i,x){
    const s=i.state,se=s.session,ex=EXM[x];
    if(s.addFor==='program'){
      const k=s.progSplit;s.program[k].push(x);progChanged(s,k);A.close(i);
      toast(i,`${ex.name} added to ${SPLIT[k]}`,'program_exercises (every future session)');return;
    }
    A.close(i);
    if(se){se.items.push({id:x,sets:[],draft:draftFrom(ex)});se.open=x;return}
    const p=s.plan;p.ids.push(x);p.added.push(x);p.dirty=true;
    toast(i,`${ex.name} added for today`,'session_exercises (today only)');
  },
  planEdit(i){const p=i.state.plan;p.edit=!p.edit},
  planMove(i,x,d){const p=i.state.plan,a=p.ids,k=a.indexOf(x),j=k+ +d;if(j<0||j>=a.length)return;[a[k],a[j]]=[a[j],a[k]];p.dirty=true},
  planSkip(i,x){
    const p=i.state.plan,was=p.skipped.includes(x);
    p.skipped=was?p.skipped.filter(y=>y!==x):[...p.skipped,x];p.dirty=true;
    toast(i,was?`${EXM[x].name} back in today's plan`:`${EXM[x].name} skipped today`,'session_exercises.skipped (today only)');
  },
  progSplit(i,x){const s=i.state;s.progSplit=x;s.progEdit=false},
  progEdit(i){const s=i.state;s.progEdit=!s.progEdit},
  progMove(i,x,d){const s=i.state,k=s.progSplit,a=s.program[k],p=a.indexOf(x),j=p+ +d;if(j<0||j>=a.length)return;[a[p],a[j]]=[a[j],a[p]];progChanged(s,k)},
  progRemove(i,x){
    const s=i.state,k=s.progSplit;s.program[k]=s.program[k].filter(y=>y!==x);progChanged(s,k);
    toast(i,`${EXM[x].name} removed from ${SPLIT[k]}`,'program_exercises (every future session)');
  },
  tgOpen(i,x){const s=i.state;if(s.overlay)(s.backs||(s.backs=[])).push(s.overlay);s.tg={id:x,...EXM[x].target};s.overlay='target';i.anim=true},
  tg(i,x,d){const t=i.state.tg;d=+d;if(x==='kg')t.kg=Math.max(0,+(t.kg+EXM[t.id].step*d).toFixed(2));else t[x]=Math.max(1,t[x]+d)},
  tgSave(i){
    const s=i.state,t=s.tg,ex=EXM[t.id];
    ex.target={sets:t.sets,reps:t.reps,kg:t.kg};
    (s.targets||(s.targets={}))[t.id]=ex.target;
    A.close(i);
    toast(i,`${ex.name} target saved`,'updateExerciseTarget() → exercises.target_*');
  },
  sched(i,x,d){i.state.draft[+x]=d==='rest'?null:d},
  saveSched(i){const s=i.state;s.schedule=[...s.draft];s.overlay=null;toast(i,'Schedule saved','upsertSchedule() → workout_schedule (7 rows)')},
  unit(i,x){i.state.unit=x;toast(i,`Showing weights in ${x}`,'settings.unit (kg stays canonical)')},
  theme(i,x){i.state.theme=x},
  goal(i,x,d){const g=i.state.goals;g[x]=Math.max(1,g[x]+ +d);},
  cat(i,x){i.state.nt.cat=x},
  pri(i,x){i.state.nt.pri=x},
  showDue(i){i.state.nt.showDue=!i.state.nt.showDue;if(i.state.nt.showDue)i.focus='[data-in=due]'},
  showNotes(i){i.state.nt.showNotes=!i.state.nt.showNotes;if(i.state.nt.showNotes)i.focus='[data-in=notes]'},
  addTodo(i){
    const s=i.state,n=s.nt;if(!n.title.trim())return;
    s.todos.push({id:uid(),title:n.title.trim(),cat:n.cat,pri:n.pri,done:false,day:n.due?offOf(n.due):undefined,time:null,reminders:[]});
    s.overlay=null;i.flash='tasks';
    toast(i,'Task added','createTodo() → todos');
  },
  progEx(i,x){i.state.progEx=x},
  // Task details sheet
  taskOpen(i,x){
    const s=i.state,t=s.todos.find(t=>t.id==x);if(!t)return;
    s.backs=[];s.te={id:t.id,title:t.title,cat:t.cat||null,pri:t.pri,day:t.day??null,notes:t.notes||'',confirm:false,customOpen:false};
    s.overlay='task';i.anim=true;
  },
  teDone(i){A.toggleTodo(i,i.state.te.id)},
  tePri(i,x){i.state.te.pri=x},
  teCat(i,x){const e=i.state.te;e.cat=e.cat===x?null:x;e.customOpen=false},
  teCustom(i){const e=i.state.te;e.customOpen=!e.customOpen;if(e.customOpen)i.focus='[data-in="te.cat"]'},
  teDue(i,x){const e=i.state.te;if(x===''){e.day=null;return}const o=+x;e.day=e.day===o?null:o},
  teDel(i){
    const s=i.state,e=s.te;
    if(!e.confirm){
      e.confirm=true;clearTimeout(i.teT);
      i.teT=setTimeout(()=>{if(s.overlay==='task'&&s.te===e&&e.confirm){e.confirm=false;render(i)}},3000);
      return;
    }
    clearTimeout(i.teT);s.todos=s.todos.filter(t=>t.id!==e.id);s.overlay=null;i.flash='tasks';
    toast(i,'Task deleted','deleteTodo() → todos');
  },
  teSave(i){
    const s=i.state,e=s.te,t=s.todos.find(t=>t.id===e.id);if(!t||!e.title.trim()||!teDirty(s))return;
    Object.assign(t,{title:e.title.trim(),cat:e.cat,pri:e.pri,day:e.day??undefined,notes:e.notes.trim()});
    if(e.day==null)t.time=null;
    s.overlay=null;
    toast(i,'Task updated','updateTodo() → todos (completed_at untouched)');
  },
};
Object.assign(A,CAL_ACTIONS);
const cur=s=>s.session&&s.session.items.find(it=>it.id===s.session.open);
// A program edit flows into today's plan unless today's plan was already changed by hand.
function progChanged(s,k){if(s.plan&&s.plan.split===k&&!s.plan.dirty)s.plan=null}

function mount(el){
  const key=el.dataset.frame;
  const restored=window.restoreAppState&&window.restoreAppState(key);
  const inst={el,key,state:restored||initState(key),keepScroll:false,calAnchor:true};
  if(!inst.state.program) inst.state.program=defaultProgram(); // states saved before programs existed
  if(inst.state.targets) for(const [id,t] of Object.entries(inst.state.targets)) if(EXM[id]) EXM[id].target=t; // saved target edits
  INST.push(inst);
  if(!restored&&FRAMES[key]&&FRAMES[key].boot) FRAMES[key].boot(inst);
  let lpT=null,lpFired=false;
  const lpStop=()=>clearTimeout(lpT);
  el.addEventListener('pointerdown',e=>{
    const b=e.target.closest('.todo-hit');if(!b)return;
    lpFired=false;lpStop();
    lpT=setTimeout(()=>{lpFired=true;A.taskOpen(inst,b.dataset.x);render(inst)},550);
  });
  ['pointerup','pointercancel','pointerleave'].forEach(t=>el.addEventListener(t,lpStop));
  el.addEventListener('contextmenu',e=>{
    const b=e.target.closest('.todo-hit');if(!b)return;
    e.preventDefault();lpStop();lpFired=true;
    if(inst.state.overlay!=='task'){A.taskOpen(inst,b.dataset.x);render(inst)}
  });
  el.addEventListener('click',e=>{
    // The click that ends a long press is swallowed (it must not also toggle the row);
    // the flag clears on any click, so it never eats a later tap.
    if(lpFired){lpFired=false;if(e.target.closest('.todo-hit'))return}
    const b=e.target.closest('[data-a]'); if(!b||b.disabled) return;
    const fn=A[b.dataset.a]; if(!fn) return;
    if(b.dataset.a==='slot'){ // tap an empty slot → new event at that time (snapped to 30 min)
      const r=b.getBoundingClientRect(), m=Math.floor(((e.clientY-r.top)/r.height*1440)/30)*30;
      A.slot(inst,b.dataset.x,m); render(inst); return;
    }
    if(b.dataset.a==='open'&&b.dataset.x==='addTodo') inst.focus='.js-title';
    if(b.dataset.a==='open'&&b.dataset.x==='event') inst.focus='.js-evtitle';
    fn(inst,b.dataset.x,b.dataset.d); render(inst);
  });
  el.addEventListener('input',e=>{
    const k=e.target.dataset.in; if(!k) return;
    const s=inst.state, v=e.target.value;
    if(k.startsWith('ev.')){
      const f=s.ev, p=k.slice(3);
      if(p==='title'){f.title=v;const b=el.querySelector('.js-evsave');if(b)b.disabled=!v.trim();return}
      if(p==='start'||p==='end'){
        const m=parseHM(v); if(m==null) return; f[p]=m;
        if(p==='start'&&f.end<=m){f.end=Math.min(1439,m+60);const e2=el.querySelector('[data-in="ev.end"]');if(e2)e2.value=toHHMM(f.end)}
        return;
      }
      if(p==='date'){if(v)f.day=offOf(v);return}
      if(p==='notes'){f.notes=v;return}
      return;
    }
    if(k.startsWith('te.')){
      const t=s.te,p=k.slice(3);
      if(p==='title'){t.title=v.replace(/\n/g,' ');if(t.title!==v)e.target.value=t.title;grow(e.target)}
      if(p==='notes') t.notes=v;
      if(p==='cat') t.cat=v.trim()||null;
      if(p!=='due') teSync(el,s);
      return;
    }
    if(k==='title'){s.nt.title=v;const btn=el.querySelector('.js-add');if(btn)btn.disabled=!v.trim();return}
    if(k==='due'){s.nt.due=v;return}
    if(k==='notes'){s.nt.notes=v;return}
    const it=cur(s); if(!it) return;
    const n=parseFloat(v); if(!isNaN(n)) it.draft[k]=n;
  });
  el.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.dataset.in==='title'){A.addTodo(inst);render(inst)}
    if(e.key==='Enter'&&e.target.dataset.in==='ev.title'){A.evSave(inst);render(inst)}
    if(e.key==='Enter'&&e.target.dataset.in==='te.title'){e.preventDefault();e.target.blur()}
    if(e.key==='Enter'&&e.target.dataset.in==='te.cat'){e.preventDefault();inst.state.te.customOpen=false;render(inst)}
    if(e.key==='Escape'&&inst.state.overlay&&inst.state.overlay!=='permission'){inst.state.overlay=null;render(inst)}
  });
  el.addEventListener('change',e=>{
    if(e.target.dataset.in==='ev.date') render(inst);
    if(e.target.dataset.in==='te.due'){const v=e.target.value;inst.state.te.day=v?offOf(v):null;render(inst)}
  });
  render(inst);
}
document.querySelectorAll('[data-frame]').forEach(mount);
document.querySelectorAll('[data-reset]').forEach(b=>b.addEventListener('click',()=>{
  const inst=INST.find(i=>i.key===b.dataset.reset); inst.state=initState(inst.key); inst.keepScroll=false; inst.toast=null; inst.notif=null; inst.calAnchor=true;
  if(FRAMES[inst.key].boot) FRAMES[inst.key].boot(inst);
  render(inst);
}));
setInterval(()=>{for(const inst of INST){const s=inst.state;if(!s.session)continue;const t=fmtTime(Date.now()-s.session.startedAt);inst.el.querySelectorAll('.js-timer').forEach(n=>n.textContent=t)}},1000);
