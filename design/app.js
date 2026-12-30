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
  receipt:'<path d="M5 3v18l2.3-1.5L9.7 21l2.3-1.5 2.3 1.5 2.4-1.5L19 21V3l-2.3 1.5L14.3 3 12 4.5 9.7 3 7.3 4.5z"/><path d="M9 9.5h6M9 13.5h6"/>',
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
  bars:'<path d="M3 3v18h18"/><path d="M8 17v-4M13 17V7M18 17v-7"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 5M17 6h3a3 3 0 0 1-3 5"/>',
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  play:'<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  trending:'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  sliders:'<line x1="4" x2="20" y1="7" y2="7"/><circle cx="9" cy="7" r="2" fill="var(--card)"/><line x1="4" x2="20" y1="17" y2="17"/><circle cx="15" cy="17" r="2" fill="var(--card)"/>',
  zap:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  heart:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  home:'<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22V12h6v10"/>',
  dollar:'<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  cart:'<circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M2 3h3l2.4 12.2a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L22 7H6"/>',
  star:'<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>',
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L9.1 10.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
};
const CAT_ICON={Work:'briefcase',Personal:'user',Health:'heart',Admin:'folder',Bills:'receipt'};
const CAT_TONE={Work:'blue',Personal:'plum',Health:'teal',Admin:'amber',Bills:'stone'};
const ICON_TONE={briefcase:'blue',user:'plum',heart:'teal',folder:'amber',book:'blue',home:'amber',dollar:'teal',cart:'coral',star:'plum',phone:'plum'};
const PRI_CLS={High:'p-high',Medium:'p-med',Low:'p-low'};
const PRI_SHORT={High:'High',Medium:'Med',Low:'Low'};
const PRI_ORDER=['High','Medium','Low'];
const TASK_ICONS=[
  ['briefcase','Work'],['user','Personal'],['heart','Health'],['folder','Admin'],
  ['book','Reading'],['home','Home'],['dollar','Finance'],['cart','Errands'],
  ['star','Focus'],['phone','Calls'],['receipt','Bills'],
];
const CATS=['Work','Personal','Health','Admin','Bills'];
const catChips=(on,act,sm='')=>CATS.map(c=>`<button class="chip ${sm} ic-chip tone-${CAT_TONE[c]} ${on===c?'on':''}" data-a="${act}" data-x="${c}">${ic(CAT_ICON[c],2.1)}${c}</button>`).join('')+(sm?'':`<button class="chip add" data-a="toast" data-x="Custom categories: free-text on todos.category|todos.category" aria-label="New category">${ic('plus',2.2)}</button>`);
const taskIconOf=t=>t.icon||(t.cat&&CAT_ICON[t.cat])||null;
const taskToneOf=t=>(t.cat&&CAT_TONE[t.cat])||(t.icon&&ICON_TONE[t.icon])||'stone';
const ageShort=off=>off===0?'Today':off===-1?'1d ago':off<0?`${-off}d ago`:'Today';
const dueInline=(day,done)=>{
  if(day==null) return null;
  if(day<0&&!done) return {t:`Overdue`,k:'over'};
  if(day===0) return {t:'Due today',k:'soon'};
  if(day===1) return {t:'Due tomorrow',k:'soon'};
  return {t:`Due ${dayLabel(day)}`,k:'later'};
};
const ic=(n,sw=2)=>`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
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
const SEED_KG=Object.fromEntries(EX.map(e=>[e.id,e.target.kg]));
const ME={name:'Alex Rivera',email:'alex@example.com'};   // the signed-in Google account
const SPLIT={upper:'Upper',lower:'Lower'};
const SECTION={push:'Push',pull:'Pull',other:'Other',added:'Added'};
const defaultProgram=()=>Object.fromEntries(Object.keys({upper:1,lower:1}).map(k=>[k,EX.filter(e=>e.group===k&&!e.custom).map(e=>e.id)]));
// Exercises the user created. Kept in the state (s.custom) and registered again on load.
const slugOf=n=>n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
function registerEx(e){if(!EXM[e.id]){EX.push(e);EXM[e.id]=e}}
const WEIGHT_STEPS=[0.5,1,1.25,2,2.5,5];
const newExErr=n=>{const id=slugOf(n.name);return id&&EXM[id]?`You already have ${EXM[id].name}.`:''};
// Heading for an exercise in a split's list: its Push/Pull section, "Other" if it comes
// from the other split's library, "Added" if it was added for today only.
const secOf=(id,split,todayAdded)=>todayAdded?'added':EXM[id].group!==split?'other':EXM[id].section;
const REST_MIN=2; // default_rest_seconds placeholder: 120 s
const restOf=ex=>ex.rest??REST_MIN;              // minutes; edited in Settings → Rest times
const REST_STEP=15, REST_RANGE=[15,600];         // seconds
const clampRest=v=>Math.min(REST_RANGE[1],Math.max(REST_RANGE[0],v));
const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const TODAY=5; // Saturday 6 September
const BASE_STREAK=11;

let uidN=Date.now(); const uid=()=>++uidN;
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,7);
const fmtTime=ms=>{const t=Math.max(0,Math.floor(ms/1000));return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`};
const fmtW=(kg,u)=>u==='kg'?`${+kg.toFixed(1)} kg`:`${Math.round(kg*2.20462)} lb`;
// A new user's targets have no weight yet (target_weight_kg is null; 0 here).
const tgtTxt=(ex,u)=>`${ex.target.sets} × ${ex.target.reps} · ${ex.target.kg?fmtW(ex.target.kg,u):'no weight yet'}`;

// Draft pre-fill: last logged set for this exercise, else the exercise's target.
function draftFrom(ex,last){
  const base={side:ex.unilateral?'L':null,reps:ex.target.reps,weight:ex.target.kg,rest:restOf(ex),distance:ex.distance==='steps'?10:35,feeling:3,failure:false};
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
// Rest timer: starts when a set is logged, counts down that set's rest.
const REST_SHOWN_AFTER=60e3; // how long "Rest done" stays up
const restLeft=r=>Math.ceil((r.endsAt-Date.now())/1000);
const restLive=s=>s.session&&s.rest&&Date.now()<s.rest.endsAt+REST_SHOWN_AFTER;
function startRest(s,min){const ms=(parseFloat(min)||0)*60000;s.rest=ms>0?{endsAt:Date.now()+ms,total:ms}:null}
function restBar(s){
  if(!restLive(s)) return '';
  const left=restLeft(s.rest);
  if(left<=0) return `<div class="rest-bar done" role="status">${ic('check',2.8)}<b>Rest done</b><button class="rest-x" data-a="restSkip" aria-label="Dismiss">${ic('x',2.4)}</button></div>`;
  return `<div class="rest-bar" role="timer" aria-label="Rest"><i class="rest-fill js-restfill" style="width:${Math.min(100,(s.rest.endsAt-Date.now())/s.rest.total*100)}%"></i><span>Rest</span><b class="js-rest">${fmtTime(left*1000)}</b><button data-a="restAdd" data-x="-15" aria-label="15 seconds less">−15</button><button data-a="restAdd" data-x="15" aria-label="15 seconds more">+15</button><button class="go" data-a="restSkip">Skip</button></div>`;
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
  taskProgress:{screen:'taskProgress',sessionDone:true},
  trainProgress:{screen:'trainProgress'},
  profile:{screen:'profile'},
  settings:{screen:'train',overlay:'settings'},
  addTodo:{screen:'today',sessionDone:true,overlay:'addTodo'},
  logset:{screen:'train',session:()=>makeSession('upper',1498,UPPER_PRESET,'lateral-raises')},
  calDay:{screen:'calendar'},
  calMonth:{screen:'calendar',cal:{view:'month',day:0}},
  newEvent:{screen:'calendar',overlay:'event'},
  taskDetail:{screen:'today',sessionDone:true,boot:i=>{A.taskOpen(i,i.state.todos[2].id);i.anim=false}},
  notify:{screen:'today',boot:i=>{i.state.nowMin=540;i.sticky=true;A.nextReminder(i)}},
  login:{screen:'login'},
  proto:{screen:'today',fresh:true},
};
function initState(key){
  const c=FRAMES[key];
  const s={
    screen:c.screen,overlay:null,
    todos:[
      {id:uid(),title:'Email lease renewal',cat:'Admin',pri:'Medium',done:true},
      {id:uid(),title:'30-min reading block',cat:'Health',pri:'Low',done:false},
      {id:uid(),title:'Renew passport',cat:'Admin',pri:'High',done:false},
      {id:uid(),title:'Draft Q4 goals',cat:'Work',pri:'Medium',done:false},
      {id:uid(),title:'Call Mum',cat:'Personal',pri:'Low',done:false},
    ],
    schedule:[...DEFAULT_SCHEDULE],
    program:defaultProgram(),          // program_exercises: each split's permanent list + order
    doneDays:[0,1,2,4],
    taskSort:'priority',
    sessionDone:!!c.sessionDone,
    session:c.session?c.session():null,
    unit:'kg',theme:'light',color:'green',
    goals:{workouts:5,tasks:35},
    progEx:'pec-dec',
    lastDuration:42,
    events:seedEvents(),
    cal:{view:'day',day:0,...(c.cal||{})},
    nowMin:581,                       // simulated clock: 9:41
    notif:{enabled:!c.fresh,asked:!c.fresh,denied:false,default:10},
    snoozes:[],
    remUI:true,
  };
  s.todos.forEach(t=>Object.assign(t,JSON.parse(JSON.stringify(TODO_DUE[t.title]||{}))));
  s.todos.forEach((t,k)=>t.added=[-3,-1,-2,-5,0][k]??0);       // created_at, as a day offset
  if(c.fresh) s.todos.forEach(t=>t.done=false);
  s.todos.push(...seedBills());
  if(s.sessionDone) s.doneDays.push(TODAY);
  if(c.overlay) openOverlay(s,c.overlay);
  return s;
}
function openOverlay(s,x,o){
  s.overlay=x;
  if(x==='event') s.ev=newEventForm(s,o);
  if(x==='settings') s.draft=[...s.schedule];
  if(x==='addTodo') s.nt={title:'',cat:'Work',icon:CAT_ICON.Work,pri:'Medium',due:'',notes:'',reminders:[],showDue:false,showNotes:false,amount:'',time:null,from:null,to:null,repeat:'none',repeatTouched:false,dueTouched:false};
}

/* ───────── Derived ───────── */
const doneCount=s=>todayRows(s).filter(t=>t.done).length;   // paying a bill counts too
const isActive=s=>doneCount(s)>0||s.sessionDone||(s.session&&s.session.items.some(i=>i.sets.length));
const streakOf=s=>BASE_STREAK+(isActive(s)?1:0);
const WEEK_PAST=[3,2,4,1,3];   // Mon–Fri intensity this week (Thu is a rest day that still had a task)

/* ───────── Screens ───────── */
function todayScreen(inst){
  const s=inst.state, done=doneCount(s), active=isActive(s), split=s.schedule[TODAY];
  let ring,title,sub;
  if(!split){ring='on';title='Rest day';sub='Streak protected'}
  else if(s.session){ring='live';title=`${SPLIT[s.session.split]} day`;sub=`Live · <span class="js-timer">${fmtTime(Date.now()-s.session.startedAt)}</span>`}
  else if(s.sessionDone){ring='on';title=`${SPLIT[split]} day`;sub='Done today'}
  else {ring='';title=`${SPLIT[split]} day`;sub=`${planActive(planFor(s)).length} exercises`}
  // This week as small squares, shaded like the activity grid (Mon → Sun).
  const rows=todayRows(s), total=rows.filter(t=>t.done||!billRuns(t)||t.day<=0).length, pct=total?Math.round(done/total*100):null;
  const todayLvl=Math.min(4,done+(s.sessionDone?2:0));
  const week=DAYS.map((d,i)=>{
    const rest=!s.schedule[i], lvl=i<TODAY?WEEK_PAST[i]:i===TODAY?todayLvl:0;
    const cls=i>TODAY?'fut':lvl?'l'+lvl:rest?'rest':'';
    const what=i>TODAY?'not yet':lvl?['','light','some','busy','very busy'][lvl]+' day':rest?'rest day':'no activity';
    return `<i class="${cls} ${i===TODAY?'today':''}" title="${d}: ${what}"></i>`;
  }).join('')+DAYS.map(d=>`<span>${d.slice(0,2)}</span>`).join('');
  const sort=s.taskSort||'priority';
  const byCreated=(a,b)=>((b.added??0)-(a.added??0))||(b.id-a.id);
  const todoRow=(t,withBorder)=>{
    const ti=taskIconOf(t), tone=taskToneOf(t), pc=PRI_CLS[t.pri]||'p-med';
    const catTag=(t.cat||ti)?`<span class="tag tone-${tone}">${ti?ic(ti,2.2):''}${t.cat?esc(t.cat):''}</span>`:'';
    const priTag=!t.done?`<span class="pri-ic ${pc}" title="${t.pri} priority">${ic('flag',2.2)}${PRI_SHORT[t.pri]||t.pri}</span>`:'';
    const rep=repeats(t), age=rep?REPEAT_LABEL[t.repeat]:ageShort(t.added??0);
    const due=dueInline(t.day,t.done), bill=isBill(t), late=bill&&due&&due.k==='over', key=`${t.id}:${t.day}`;
    if(late) due.t=`Overdue · ${dayLabel(t.day)}`;
    if(bill&&t.done&&due) due.t='Paid';
    const both=due&&t.time!=null&&t.from!=null, noAge=both||late;
    if(due&&(t.time!=null||t.from!=null)&&due.k!=='over'&&!(bill&&t.done)){const at=taskTime(t.time,t.from,t.to);due.t=t.day===0?at:`${t.day===1?'Tomorrow':dayLabel(t.day)} ${at.replace('Due ','')}`}
    const bCls=withBorder&&!t.done?`pri-b ${pc}`:'';
    return `<div class="todo ${bCls} ${t.done?'done':''} ${inst.popTodo===key?'pop':''}">
      <button class="todo-check" data-a="toggleTodo" data-x="${key}" role="checkbox" aria-checked="${t.done}" aria-label="Mark ${esc(t.title)} as ${t.done?'not ':''}${bill?'paid':'done'}"><span class="cb">${t.done?ic('check',3):''}</span></button>
      <button class="todo-open" data-a="taskOpen" data-x="${key}" aria-label="Edit ${esc(t.title)}">
        <span class="todo-body"><span class="tt-r"><span class="tt">${esc(t.title)}</span>${t.amount!=null?`<span class="bill-amt">${money(t.amount)}</span>`:''}</span><span class="todo-sub"><span class="todo-dates">${noAge?'':`<span>${age}</span>`}${due?`${noAge?'':'<span class="dot-sep" aria-hidden="true">·</span>'}<span class="todo-due ${due.k}">${ic(rep?'repeat':'cal',2.1)}${due.t}</span>`:''}</span>${(catTag||priTag)?`<span class="todo-tags">${catTag}${priTag}</span>`:''}</span></span>
      </button></div>`;
  };
  let tasksHTML='<div class="empty">No tasks yet. Tap + to add one.</div>';
  if(rows.length){
    if(sort==='priority'){
      const open=rows.filter(t=>!t.done), doneList=rows.filter(t=>t.done).sort(byCreated);
      const groups=PRI_ORDER.map(p=>{
        const list=open.filter(t=>t.pri===p).sort(byCreated);
        if(!list.length) return '';
        return `<div class="pri-group"><div class="pri-gh ${PRI_CLS[p]}"><i></i><span>${p}</span><em>${list.length}</em></div>${list.map(t=>todoRow(t,true)).join('')}</div>`;
      }).join('');
      const doneGroup=doneList.length?`<div class="pri-group"><div class="pri-gh p-done"><i></i><span>Done</span><em>${doneList.length}</em></div>${doneList.map(t=>todoRow(t,false)).join('')}</div>`:'';
      tasksHTML=groups+doneGroup;
    }else{
      tasksHTML=rows.sort(byCreated).map(t=>todoRow(t,false)).join('');
    }
  }
  return `<div class="pad" style="padding-top:14px">
    <div class="rb today-h"><div>
      <button class="eyebrow" data-a="calJump" data-x="0" title="Open calendar">${ic('cal',2.1)}Saturday 6 September</button>
      <h1 class="title" style="margin-top:8px">Today</h1>
    </div><button class="av-btn" data-a="go" data-x="profile" aria-label="Open profile">${avatar(s)}</button></div>
    <button class="streak" data-a="go" data-x="taskProgress" aria-label="${pct===null?'No tasks today':pct+'% of today\'s tasks done'}, ${streakOf(s)} day streak. Open task progress">
      <span class="s-more" aria-hidden="true">Progress${ic('right',2.4)}</span>
      <div class="s-left">
        <div class="num">${pct===null?'–':pct}${pct===null?'':'<small>%</small>'}</div>
        <div class="lbl">${total?`${done} of ${total} tasks done`:'No tasks today'}</div>
      </div>
      <div class="s-right">
        <span class="s-streak ${active?'':'off'} ${inst.flash==='streak'?'pulse':''}" title="${streakOf(s)}-day streak">${ic('flame',2.2)}${streakOf(s)}</span>
        <div class="wgrid" aria-hidden="true">${week}</div>
      </div>
    </button>
    <button class="card split" data-a="tab" data-x="train"><span class="ring ${ring}">${ring==='on'?ic('check',3):''}</span><div style="flex:1;min-width:0"><b>${title}</b><span>${sub}</span></div><span class="split-chev">${ic('right',2.2)}</span></button>
    ${upNextHTML(s)}
    <div class="rb tasks-h" style="margin:34px 0 14px"><div class="tasks-hl"><h2 class="h-sec">Tasks</h2></div><div class="sort-dd"><button class="sort-btn ${inst.sortMenu?'open':''}" data-a="toggleSortMenu" aria-haspopup="menu" aria-expanded="${Boolean(inst.sortMenu)}" aria-label="Sort tasks">${ic(sort==='priority'?'flag':'clock',2.1)}<span>${sort==='priority'?'Priority':'Created'}</span>${ic('down',2.2)}</button>${inst.sortMenu?`<div class="sort-menu" role="menu"><button role="menuitemradio" aria-checked="${sort==='priority'}" class="${sort==='priority'?'on':''}" data-a="taskSort" data-x="priority">${ic('flag',2)}<span class="sm-l"><b>Priority</b><small>High to low</small></span>${sort==='priority'?ic('check',2.6):''}</button><button role="menuitemradio" aria-checked="${sort==='created'}" class="${sort==='created'?'on':''}" data-a="taskSort" data-x="created">${ic('clock',2)}<span class="sm-l"><b>Created</b><small>Newest first</small></span>${sort==='created'?ic('check',2.6):''}</button></div>`:''}</div></div>
    ${tasksHTML}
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
    const sub=sk?'Skipped':`${tgtTxt(ex,u)}${ad?'<span class="mini-tag">Today</span>':''}`;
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
  let hero;
  if(!split){
    hero=`<div class="train-hero-row"><div class="display">Rest</div></div>
      <div class="meta-pills"><span class="mpill">${ic('moon',2)}Rest day</span><span class="mpill ok">${ic('flame',2)}Streak safe</span></div>
      <button class="btn ghost block train-cta" data-a="open" data-x="trainElse">${ic('train',2)}Train anyway</button>`;
  } else if(s.sessionDone){
    hero=`<div class="train-hero-row"><div class="display">${SPLIT[split]}</div><button class="switch-pill" data-a="open" data-x="trainElse">${ic('repeat',2.1)}Switch</button></div>
      <div class="meta-pills"><span class="mpill ok">${ic('check',2.6)}Done</span><span class="mpill">${ic('clock',2)}${s.lastDuration}m logged</span></div>
      <button class="btn ghost block train-cta" data-a="start" data-x="${split}">${ic('repeat',2)}Train again</button>${planHTML(inst,p)}`;
  } else {
    const n=planActive(p).length, sk=p.skipped.length;
    hero=`<div class="train-hero-row"><div class="display">${SPLIT[split]}</div><button class="switch-pill" data-a="open" data-x="trainElse">${ic('repeat',2.1)}Switch</button></div>
      <div class="meta-pills"><span class="mpill">${ic('train',2)}${n} exercise${n===1?'':'s'}</span><span class="mpill">${ic('clock',2)}Last ${s.lastDuration}m</span>${sk?`<span class="mpill">${sk} skipped</span>`:''}</div>
      <button class="btn primary block train-cta" data-a="start" data-x="${split}" ${n?'':'disabled'}>${ic('play',2)}Start Session</button>${planHTML(inst,p)}`;
  }
  return `<div class="pad" style="padding-top:14px">
    <div class="rb"><h1 class="title">Train</h1><button class="icon-btn" data-a="open" data-x="settings" aria-label="Training settings">${ic('gear',1.8)}</button></div>
    ${trainGridCard(s)}
    ${hero}
    <hr class="hair">
    <div class="rb"><span class="eyebrow">This week</span><span class="count-pill">${done}/${scheduled}</span></div>
    <div class="week">${weekChips(s)}</div>
  </div>`;
}

function setRow(inst,st,i,ex){
  const u=inst.state.unit;
  const main=(st.side?`${st.side} · `:'')+`${st.reps} × `+(st.weight!=null?fmtW(st.weight,u):'reps');
  const meta=[
    st.distance!=null&&`${st.distance} ${ex.distance}`,
    st.feeling!=null&&`feel ${st.feeling}`,
    st.failure&&`<span class="ic-meta fail">${ic('zap',2.2)}Failure</span>`,
    `<span class="ic-meta">${ic('clock',2)}${st.rest}m</span>`,
  ].filter(Boolean).join('');
  return `<div class="set ${st.key===inst.lastSet?'slide':''}"><span class="n">${i+1}</span><span class="main">${main}</span>${inst.delKey===st.key?'':`<span class="meta">${meta}</span>`}<button class="set-del ${inst.delKey===st.key?'armed':''}" data-a="delSet" data-x="${st.key}" aria-label="${inst.delKey===st.key?'Tap again to delete':'Delete'} set ${i+1}">${ic('trash',2)}${inst.delKey===st.key?'Delete?':''}</button></div>`;
}
function logger(inst,item,ex){
  const d=item.draft, u=inst.state.unit;
  const wDisp=u==='kg'?+d.weight.toFixed(1):Math.round(d.weight*2.20462);
  return `<div class="logger">
    ${item.sets.length?`<div class="sets">${item.sets.map((st,i)=>setRow(inst,st,i,ex)).join('')}</div>`:'<div class="sets" style="border-top:1px solid var(--hair);margin-bottom:14px"></div>'}
    ${ex.unilateral?`<div class="seg" style="margin-bottom:14px"><button class="${d.side==='L'?'on':''}" data-a="side" data-x="L">Left</button><button class="${d.side==='R'?'on':''}" data-a="side" data-x="R">Right</button></div>`:''}
    <div class="rb"><span class="eyebrow">Set ${item.sets.length+1}</span><span class="eyebrow" style="color:var(--green-soft)">Target ${tgtTxt(ex,u)}</span></div>
    <div class="stepper"><span class="lab">${ic('repeat',2)}Reps</span><button data-a="step" data-x="reps" data-d="-1" aria-label="Fewer reps">${ic('minus',2.4)}</button><b>${d.reps}</b><button data-a="step" data-x="reps" data-d="1" aria-label="More reps">${ic('plus',2.4)}</button></div>
    ${ex.weight?`<div class="stepper"><span class="lab">${ic('train',2)}Weight</span><button data-a="step" data-x="weight" data-d="-1" aria-label="Less weight">${ic('minus',2.4)}</button><b>${wDisp}<small>${u}</small></b><button data-a="step" data-x="weight" data-d="1" aria-label="More weight">${ic('plus',2.4)}</button></div>`:''}
    <div class="logger-meta-row">
      <label class="meta-box"><span class="meta-lab">${ic('clock',2)}Rest</span><div class="meta-in"><input inputmode="decimal" data-in="rest" value="${d.rest}"><span>m</span></div></label>
      <button class="meta-box toggle-box" role="switch" aria-checked="${d.failure}" data-a="fail"><span class="meta-lab">${ic('zap',2)}Failure</span><span class="sw-t ${d.failure?'on':''}"></span></button>
    </div>
    ${ex.distance?`<div class="fields"><label><span class="eyebrow">Distance</span><div class="input"><input inputmode="decimal" data-in="distance" value="${d.distance}"><span>${ex.distance}</span></div></label></div>`:''}
    ${ex.feeling?`<div class="lab-row"><span class="eyebrow">Feeling</span><div class="feel"><span class="hint">1 hardest · 5 easiest</span><div class="dots5">${[1,2,3,4,5].map(n=>`<button class="${d.feeling===n?'on':''}" data-a="feel" data-x="${n}">${n}</button>`).join('')}</div></div></div>`:''}
    <div class="actions">
      <button class="btn tint" data-a="repeat" ${item.sets.length?'':'disabled'}>${ic('repeat',2)}Repeat</button>
      <button class="btn primary" data-a="log">${ic('check',2.6)}Log Set</button>
    </div>
  </div>`;
}
function sessionScreen(inst){
  const s=inst.state, se=s.session;
  const totalSets=se.items.reduce((a,b)=>a+b.sets.length,0);
  let lastSec=null;
  const cards=se.items.map(item=>{
    const ex=EXM[item.id], open=se.open===item.id, n=item.sets.length, doneEx=n>=ex.target.sets;
    // Upper sessions group under Push / Pull; exercises added from the other split go under "Added".
    const sec=secOf(item.id,se.split,!s.program[se.split].includes(item.id));
    const head=sec&&sec!==lastSec?`<div class="eyebrow grp-h">${SECTION[sec]}</div>`:'';
    lastSec=sec;
    return `${head}<div class="ex ${open?'open':''}" data-ex="${item.id}">
      <button class="ex-head" data-a="toggleEx" data-x="${item.id}" aria-expanded="${open}"><div><div class="ex-name">${doneEx?`<span class="ex-done-ic" aria-hidden="true">${ic('check',3)}</span>`:''}${ex.name}</div><div class="ex-sub">${n?`${n}/${ex.target.sets} sets`:tgtTxt(ex,s.unit)}</div></div><span class="chev">${ic('down',2.4)}</span></button>
      <div class="ex-body"${open?'':' inert'}><div class="ex-body-in">${logger(inst,item,ex)}</div></div>
    </div>`;
  }).join('');
  return `<div class="s-head">
      <div class="rb"><button class="hbtn" data-a="minimize" aria-label="Minimise session">${ic('down',2.4)}</button><div style="display:flex;align-items:center;gap:8px"><span class="timer"><i></i><span class="js-timer">${fmtTime(Date.now()-se.startedAt)}</span></span>${totalSets?`<button class="h-finish" data-a="finish">${ic('check',2.6)}Finish</button>`:`<button class="h-cancel" data-a="open" data-x="cancelSession">Cancel</button>`}</div></div>
      <h1>${SPLIT[se.split]}</h1><p>${se.items.length} exercises${totalSets?` · ${totalSets} ${totalSets===1?'set':'sets'}`:''}</p>
    </div>
    <div class="pad">
      ${cards}
      <button class="add-ex" data-a="open" data-x="addExercise">${ic('plus',2.2)}Add exercise</button>
      <button class="btn dark block" style="margin-top:22px" data-a="finish">${ic('check',2.6)}Finish Session</button>
      <button class="cancel-link" data-a="open" data-x="cancelSession">Cancel session</button>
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
/* Activity grid. mode 'train': shaded by workout volume (sets logged); rest days are
   outlined; a missed training day stays empty. Weeks run left → right, Mon at the top. */
function gridCells(s,weeks){
  const r=rng(42), out=[];
  for(let c=0;c<weeks;c++) for(let row=0;row<7;row++){
    const ago=(weeks-1-c)*7+(TODAY-row), v=r();
    if(ago<0){out.push({f:true});continue}
    const rest=!s.schedule[row];
    let lvl=0;
    if(ago===0) lvl=s.sessionDone?3:(s.session&&s.session.items.some(i=>i.sets.length)?2:0);
    else if(ago<=TODAY) lvl=!rest&&s.doneDays.includes(row)?2+Math.floor(v*3):0;
    else if(!rest) lvl=v<.16?0:Math.min(4,1+Math.floor(v*3.99));
    else lvl=v<.06?2:0;                      // the odd extra session on a rest day
    out.push({lvl,rest,ago});
  }
  return out;
}
function gridHTML(s,weeks=52){
  return gridCells(s,weeks).map(x=>x.f?'<i class="c f"></i>':
    `<i class="c ${x.lvl?'l'+x.lvl:(x.rest?'rest':'')} ${x.ago===0?'is-today':''}" title="${x.ago===0?'Today':x.ago+' days ago'}${x.rest?' · rest day':''}"></i>`).join('');
}
const sessionsIn=(s,weeks)=>gridCells(s,weeks).filter(x=>!x.f&&x.lvl).length;
const legendHTML=`<div class="legend">Less <i style="background:var(--i0)"></i><i style="background:var(--i1)"></i><i style="background:var(--i2)"></i><i style="background:var(--i3)"></i><i style="background:var(--i4)"></i> More<span class="gap"></span><i style="box-shadow:inset 0 0 0 1px var(--border-strong)"></i> Rest</div>`;
// Month names over the 12-month grids: one per four or five weeks, ending at September.
const monthsHTML=`<div class="gmonths" aria-hidden="true">${['Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep'].map((m,i)=>`<span style="left:${Math.round((4+i*4.29))*13}px">${m}</span>`).join('')}</div>`;
// Train screen: compact grid under the header; the whole card opens Training progress.
const TGRID_WEEKS=17;
function trainGridCard(s){
  const n=sessionsIn(s,TGRID_WEEKS);
  return `<button class="card tgrid" data-a="go" data-x="trainProgress" aria-label="Training progress: ${n} sessions in the last 4 months">
    <div class="rb"><span class="ic-h tg-h">${ic('cal',2)}Activity</span><span class="tg-r">${n} sessions · 4 mo${ic('right',2.2)}</span></div>
    <div class="grid fit" style="--w:${TGRID_WEEKS}">${gridHTML(s,TGRID_WEEKS)}</div>
  </button>`;
}
// Best weight per week for 10 weeks, climbing in weight_step_kg jumps to today's target.
function progValues(id){
  const ex=EXM[id], r=rng(hash(id)), v=[ex.target.kg];
  for(let i=0;i<9;i++) v.unshift(Math.max(ex.step,v[0]-(r()<.55?ex.step:0)));
  return v;
}
const goalRow=(icon,label,a,b)=>`<div class="g-item"><div class="goal-h"><span class="ic-inline">${ic(icon,2)}${label}</span><b>${a}/${b}</b></div><div class="bar"><i style="width:${Math.min(100,a/b*100)}%"></i></div></div>`;
const pageHead=(back,label,title)=>`<button class="back-link" data-a="tab" data-x="${back}">${ic('left',2.4)}${label}</button><h1 class="title">${title}</h1>`;
const statsRow=items=>`<div class="card pstats">${items.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
// Which view each progress card shows. Kept in the state; the first option is the default.
const pv=(s,k,d)=>(s.pview||{})[k]??d;
const viewSwitch=(s,k,d,opts,label)=>`<div class="seg white sm pv-seg" role="group" aria-label="${label}">${opts.map(([v,l])=>`<button class="${pv(s,k,d)===v?'on':''}" aria-pressed="${pv(s,k,d)===v}" data-a="pview" data-x="${k}:${v}">${l}</button>`).join('')}</div>`;
const num=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const vol=(s,kg)=>num(Math.round(s.unit==='kg'?kg:kg*2.20462));
const deltaPill=(n,txt)=>`<span class="delta ${n>0?'':'flat'}">${n>0?'+':n<0?'−':''}${num(Math.abs(n))} ${txt}</span>`;
const showMore=(a,label)=>`<button class="more-btn" data-a="pview" data-x="${a}">${label}</button>`;
const TREND={week:['7 days',7,'31 Aug',4],month:['30 days',30,'8 Aug',9],quarter:['3 mo',13,'8 Jun',-12],year:['1 year',52,'8 Sep',null]};
function tasksTrendCard(s){
  const k=pv(s,'trend','month'), [name,n,from,delta]=TREND[k], r=rng(hash(k)), weekly=n===13||n===52;
  const W=300,H=110, vals=Array.from({length:n},()=>weekly?20+Math.round(r()*16):Math.round(r()*7)), mx=Math.max(...vals)+1;
  const pts=vals.map((v,i)=>[2+i*(W-4)/(n-1), H-v/mx*(H-8)]);
  const line=smooth(pts), area=line+` L${pts.at(-1)[0]},${H} L${pts[0][0]},${H} Z`;
  return `<div class="card pcard">
      <h2 class="ic-h">${ic('check',2.4)}Tasks completed</h2>
      ${viewSwitch(s,'trend','month',Object.entries(TREND).map(([v,t])=>[v,t[0]]),'Time range')}
      <div class="stat"><b>${num(vals.reduce((a,b)=>a+b,0))}</b>${delta===null?'':deltaPill(delta,'vs previous '+name.replace('mo','months'))}</div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin-top:12px;overflow:visible">
        <path d="${area}" fill="var(--lime-tint)"/><path d="${line}" fill="none" stroke="var(--lime)" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="4.5" fill="var(--green)" stroke="var(--card)" stroke-width="2"/>
      </svg>
      <div class="axis"><span>${from}</span><span>Today</span></div>
    </div>`;
}
function weekdaysCard(){
  const v=[3.1,4.2,2.7,2.3,3.4,1.8,1.2], top=Math.max(...v);
  return `<div class="card pcard">
      <div class="rb"><h2 class="ic-h">${ic('cal',2)}Best days</h2><span class="r">Last 12 weeks</span></div>
      <p class="p-note">You finish the most on Tuesdays.</p>
      <div class="wd">${v.map((n,i)=>`<div class="${n===top?'top':''}"><span class="wd-p"><b>${n}</b><i style="height:${n/top*80}%"></i></span><span class="wd-l">${DAYS[i]}</span></div>`).join('')}</div>
    </div>`;
}
function breakdownCard(){
  const c=[['Work',31],['Personal',22],['Health',17],['Admin',9],['Bills',5]], total=c.reduce((a,x)=>a+x[1],0);
  return `<div class="card pcard">
      <div class="rb"><h2 class="ic-h">${ic('tag',2)}By category</h2><span class="r">30 days</span></div>
      ${c.map(([n,k])=>`<div class="bd"><div class="rb"><span>${n}</span><span class="bd-n"><b>${k}</b> · ${Math.round(k/total*100)}%</span></div><div class="bar"><i style="width:${k/total*100}%"></i></div></div>`).join('')}
      <div class="rb bd-f"><span>Done on time<small>41 of 48 with a due date</small></span><b>85%</b></div>
    </div>`;
}
const exGroups=()=>[
  ['Upper · Push',EX.filter(e=>e.group==='upper'&&e.section==='push')],
  ['Upper · Pull',EX.filter(e=>e.group==='upper'&&e.section==='pull')],
  ['Lower',EX.filter(e=>e.group==='lower')],
];
const PM={weight:'Weight',orm:'Est. 1RM',volume:'Volume'};
function progressionCard(s){
  const W=300, m=pv(s,'pm','weight'), year=pv(s,'pr','recent')==='year', ex=EXM[s.progEx], reps=ex.target.reps;
  let kg=progValues(s.progEx).slice(-12);
  if(year){const r=rng(hash(s.progEx+'y'));while(kg.length<44) kg.unshift(Math.max(ex.step,kg[0]-(r()<.3?ex.step:0)))}
  const vals=kg.map(v=>(m==='weight'?v:m==='orm'?v*(1+reps/30):v*reps*ex.target.sets)*(s.unit==='kg'?1:2.20462)), n=vals.length;
  const mn=Math.min(...vals), mx=Math.max(...vals), pad=Math.max(1,(mx-mn)*.1), delta=Math.round((vals.at(-1)-vals[0])*10)/10;
  const pp=vals.map((v,i)=>[8+i*(W-16)/(n-1), 110-((v-mn+pad)/(mx-mn+2*pad))*90]);
  return `<div class="card pcard">
      <h2 class="ic-h">${ic('trending',2)}Progression</h2>
      <label class="ex-select"><select data-in="progEx" aria-label="Exercise">${exGroups().map(([label,list])=>`<optgroup label="${label}">${list.map(e=>`<option value="${e.id}" ${e.id===s.progEx?'selected':''}>${e.name}</option>`).join('')}</optgroup>`).join('')}</select>${ic('down',2.2)}</label>
      ${viewSwitch(s,'pm','weight',Object.entries(PM),'Measure')}
      <div class="prog-stat"><b>${num(Math.round(mx*10)/10)}</b><span>${s.unit}${m==='weight'?` · ${reps} reps`:' · best'}</span>${deltaPill(delta,s.unit)}</div>
      <svg viewBox="0 0 ${W} 120" width="100%" style="display:block;margin-top:8px;overflow:visible">
        ${[20,65,110].map(y=>`<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--hair)" stroke-dasharray="3 4"/>`).join('')}
        <path d="${smooth(pp)}" fill="none" stroke="var(--lime)" stroke-width="2.6" stroke-linecap="round"/>
        ${pp.map((p,i)=>i<n-1&&year?'':`<circle cx="${p[0]}" cy="${p[1]}" r="${i===n-1?5:3}" fill="${i===n-1?'var(--green)':'var(--card)'}" stroke="${i===n-1?'var(--card)':'var(--lime)'}" stroke-width="2"/>`).join('')}
      </svg>
      <div class="axis"><span>${year?'8 Sep':'4 Jul'}</span><span>${n} sessions · 5 Sep</span></div>
      ${m==='orm'?'<p class="p-note">The most you could lift once, estimated from your sets.</p>':''}
      ${viewSwitch(s,'pr','recent',[['recent','12 sessions'],['year','1 year']],'Time range')}
    </div>`;
}
const WM={volume:'Volume',sets:'Sets',workouts:'Workouts'};
function weeksCard(s){
  const m=pv(s,'wm','volume'), r=rng(11), wk=Array.from({length:12},(_,i)=>i===11?4:3+Math.floor(r()*3));
  const vals=wk.map(w=>m==='workouts'?w:m==='sets'?w*16:w*(5200+Math.round(r()*900))), mx=Math.max(...vals), now=vals.at(-1);
  const u=m==='volume'?s.unit:m, d=m==='workouts'?1:m==='sets'?14:4310, f=n=>m==='volume'?vol(s,n):num(n);
  return `<div class="card pcard">
      <div class="rb"><h2 class="ic-h">${ic('bars',2)}Weekly training</h2><span class="r">12 weeks</span></div>
      ${viewSwitch(s,'wm','volume',Object.entries(WM),'Measure')}
      <div class="prog-stat"><b>${f(now)}</b><span>${u} this week</span><span class="delta">+${f(d)} vs last week by now</span></div>
      <div class="wk">${vals.map((v,i)=>`<i class="${i===11?'cur':''}" style="height:${v/mx*100}%" title="${f(v)} ${u}"></i>`).join('')}</div>
      <div class="axis"><span>16 Jun</span><span>This week</span></div>
    </div>`;
}
function recordsCard(s){
  const all=pv(s,'rec','')==='all', days=['Fri 5 Sep','Wed 3 Sep','Tue 2 Sep','30 Aug','27 Aug','22 Aug','19 Aug','15 Aug'];
  const list=['pec-dec','lat-pulldown','leg-press','calf-raises','shoulder-press','lateral-raises','leg-curls','wide-grip-row'].map(id=>EXM[id]);
  return `<div class="card pcard">
      <h2 class="ic-h">${ic('trophy',2)}Personal records</h2>
      <div class="plist">${list.slice(0,all?8:5).map((e,i)=>`<div class="prow"><span><b>${e.name}${i<4?'<em class="new">New</em>':''}</b><small>${days[i]} · ${i%3===1?'+1 rep':'+'+fmtW(e.step,s.unit)}</small></span><strong>${fmtW(e.target.kg,s.unit)} <i>× ${e.target.reps}</i></strong></div>`).join('')}</div>
      ${all?'':showMore('rec:all','Show all 8')}
    </div>`;
}
const HIST=[['Fri 5 Sep','upper',42,2],['Wed 3 Sep','upper',45,1],['Tue 2 Sep','lower',38,1],['Mon 1 Sep','upper',44,0],['Sat 30 Aug','lower',36,1],['Fri 29 Aug','upper',47,0],['Wed 27 Aug','upper',41,0],['Tue 26 Aug','lower',39,0]];
function historyCard(s){
  const n=+pv(s,'hist',5), open=pv(s,'histOpen','');
  return `<div class="card pcard">
      <h2 class="ic-h">${ic('clock',2)}Recent workouts</h2>
      <div class="plist">${HIST.slice(0,n).map(([d,sp,min,rec],i)=>{
        const list=EX.filter(e=>e.group===sp&&!e.custom), on=open===String(i), kg=list.reduce((a,e)=>a+e.target.sets*e.target.reps*e.target.kg,0);
        return `<div><button class="prow" data-a="pview" data-x="histOpen:${on?'':i}" aria-expanded="${on}"><span><b>${d} · ${SPLIT[sp]}${rec?`<em>${rec} record${rec>1?'s':''}</em>`:''}</b><small>${min} min · ${list.length*2} sets · ${vol(s,kg)} ${s.unit}</small></span><span class="chev-s ${on?'up':''}">${ic('down',2.2)}</span></button>
          ${on?`<div class="hsets">${list.map(e=>`<div><b>${e.name}</b><span>${Array(e.target.sets).fill(`${fmtW(e.target.kg,s.unit)} × ${e.target.reps}`).join('<br>')}</span></div>`).join('')}</div>`:''}</div>`}).join('')}</div>
      ${n<HIST.length?showMore('hist:8','Show more'):''}
    </div>`;
}
// Task progress: opened from the streak card on Today.
const BEST_STREAK=21;
function taskProgressScreen(inst){
  const s=inst.state, streak=streakOf(s), tasksWeek=27+doneCount(s);
  return `<div class="pad" style="padding-top:6px">
    ${pageHead('today','Today','Task progress')}
    ${statsRow([[streak,'day streak'],[BEST_STREAK,'best streak'],['26/30','active days']])}
    ${tasksTrendCard(s)}
    <div class="card pcard">
      <div class="rb" style="margin-bottom:4px"><h2 class="ic-h">${ic('target',2)}Goals</h2><span class="r">This week</span></div>
      ${goalRow('today','Tasks',tasksWeek,s.goals.tasks)}
      ${goalRow('flame','Streak to record',streak,BEST_STREAK)}
    </div>
    <div class="card pcard">
      <div class="rb"><h2 class="ic-h">${ic('cal',2)}Activity</h2><span class="r">12 months</span></div>
      <div class="grid-wrap js-grid">${monthsHTML}<div class="grid">${gridHTML(s,52)}</div></div>
      ${legendHTML}
    </div>
    ${weekdaysCard()}
    ${breakdownCard()}
  </div>`;
}
// Training progress: opened from the activity grid on Train.
function trainProgressScreen(inst){
  const s=inst.state;
  const scheduled=s.schedule.filter(Boolean).length, doneWeek=s.doneDays.filter(i=>s.schedule[i]).length;
  return `<div class="pad" style="padding-top:6px">
    ${pageHead('train','Train','Training progress')}
    ${statsRow([[sessionsIn(s,52),'sessions'],[`${doneWeek}/${scheduled}`,'this week'],[`${s.lastDuration}m`,'last session']])}
    <div class="card pcard">
      <div class="rb"><h2 class="ic-h">${ic('cal',2)}Activity</h2><span class="r">12 months</span></div>
      <div class="grid-wrap js-grid">${monthsHTML}<div class="grid">${gridHTML(s,52)}</div></div>
      ${legendHTML}
    </div>
    <div class="card pcard">
      <div class="rb" style="margin-bottom:4px"><h2 class="ic-h">${ic('target',2)}Goals</h2><span class="r">This week</span></div>
      ${goalRow('train','Workouts',doneWeek,s.goals.workouts)}
    </div>
    ${weeksCard(s)}
    ${progressionCard(s)}
    ${recordsCard(s)}
    ${historyCard(s)}
  </div>`;
}

/* ───────── Overlays ───────── */
/* Sign in with Google (src/app/login). Sign-up is the same button: the first
   sign-in creates the account. authErr: 'denied' (email not on the list) or
   'failed' (cancelled, offline, Google error). */
const G_LOGO='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
function loginScreen(inst){
  const s=inst.state,e=s.authErr,busy=inst.authBusy;
  const err=e==='denied'?`<b>${esc(ME.email)} isn't invited yet.</b> Try another Google account, or ask the owner to add you.`
    :e==='failed'?`<b>Sign-in didn't finish.</b> Check your connection and try again.`:'';
  return `<div class="login">
    <div class="login-brand"><div class="login-name"><span class="login-mark">${ic('check',3)}</span><h1 class="title">onepercent</h1></div><p>Tasks, calendar and training in one place.</p></div>
    <div class="login-act">
      ${err?`<p class="login-err" role="alert">${err}</p>`:''}
      <button class="btn ghost block g-btn" data-a="signIn" ${busy?'disabled aria-busy="true"':''}>${busy?'Opening Google…':`${G_LOGO}${e==='denied'?'Use another account':'Continue with Google'}`}</button>
      <p class="login-note">Invite only for now.</p>
    </div>
  </div>`;
}
// The signed-in person's Google photo, or their initial without one.
const PHOTO='<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" fill="#CFE3D4"/><path d="M6 48c1-10 8-15 18-15s17 5 18 15z" fill="#3E6B52"/><path d="M20 28h8v7a4 4 0 0 1-8 0z" fill="#D9A47E"/><circle cx="24" cy="21" r="9" fill="#E8B892"/><path d="M14 21c-1-9 4-13 10-13s11 4 10 13c-2-1-3-4-4-6-4 2-9 2-12 1-1 2-2 4-4 5z" fill="#3B2A20"/></svg>'; // sample
const avatar=(s,big)=>`<span class="av${big?' big':''}" aria-hidden="true">${s.noPhoto?esc(ME.name[0]):PHOTO}</span>`;
// Profile: opened from the photo on Today. Everything about the person; the gear on Train keeps schedule and program.
const cap=x=>x[0].toUpperCase()+x.slice(1);
const THEME_COLORS=['green','purple','yellow','red'];
const themeColor=s=>s.color||'green';      // states saved before colors existed
const DARK=matchMedia('(prefers-color-scheme: dark)');
const isDark=s=>s.theme==='dark'||(s.theme==='system'&&DARK.matches);
function profileScreen(inst){
  const s=inst.state;
  return `<div class="pad" style="padding-top:6px">
    ${pageHead('today','Today','Profile')}
    <div class="prof-id">${avatar(s,true)}<div class="acct-id"><b>${esc(ME.name)}</b><span>${esc(ME.email)}</span></div></div>
    <div class="card pcard prof">
        <div><div class="pref-l"><b>Goals</b><span>Weekly targets</span></div>
          <div class="goal-row"><span>Workouts per week</span><div class="mini-step"><button data-a="goal" data-x="workouts" data-d="-1" aria-label="Fewer workouts per week">${ic('minus',2.4)}</button><b>${s.goals.workouts}</b><button data-a="goal" data-x="workouts" data-d="1" aria-label="More workouts per week">${ic('plus',2.4)}</button></div></div>
          <div class="goal-row"><span>Tasks per week</span><div class="mini-step"><button data-a="goal" data-x="tasks" data-d="-5" aria-label="Fewer tasks per week">${ic('minus',2.4)}</button><b>${s.goals.tasks}</b><button data-a="goal" data-x="tasks" data-d="5" aria-label="More tasks per week">${ic('plus',2.4)}</button></div></div>
        </div>
    </div>
    <div class="card pcard prof">
        <div class="pref-l pref-h"><b>Customization</b></div>
        <div><div class="pref-l sub"><b>Weight unit</b><span>Stored in kg</span></div><div class="seg sm">${['kg','lb'].map(u=>`<button class="${s.unit===u?'on':''}" data-a="unit" data-x="${u}">${u}</button>`).join('')}</div></div>
        <div><div class="pref-l sub"><b>Color scheme</b><span>On this phone</span></div><div class="seg sm">${['light','system','dark'].map(t=>`<button class="${s.theme===t?'on':''}" data-a="theme" data-x="${t}">${cap(t)}</button>`).join('')}</div>
          <div class="th-colors">${THEME_COLORS.map(c=>`<button class="th-c ${themeColor(s)===c?'on':''}" data-a="color" data-x="${c}"><i data-color="${c}"></i>${cap(c)}</button>`).join('')}</div></div>
    </div>
    ${remOn(s)?`<div class="card pcard prof">${notifPrefsHTML(s)}</div>`:''}
    <button class="btn ghost block prof-out" data-a="signOut">Sign out</button>
  </div>`;
}
const restSummary=()=>{const v=[...new Set(EX.map(e=>restOf(e)*60))].sort((a,b)=>a-b);return v.length===1?`${fmtTime(v[0]*1000)} for every exercise`:`${fmtTime(v[0]*1000)} to ${fmtTime(v.at(-1)*1000)}`};
function overlayHTML(inst){
  const s=inst.state; let body='';
  if(CAL_OVERLAYS.includes(s.overlay)) return calOverlayHTML(inst);
  if(s.overlay==='settings'){
    const rows=DAYS.map((d,i)=>`<div class="srow ${i===TODAY?'today':''}"><b>${d}</b><div class="seg sm">${['upper','lower',null].map(o=>`<button class="${s.draft[i]===o?'on':''}" data-a="sched" data-x="${i}" data-d="${o||'rest'}">${o?SPLIT[o]:'Rest'}</button>`).join('')}</div></div>`).join('');
    const changed=s.draft.some((v,i)=>v!==s.schedule[i]);
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t ic-h">${ic('cal',2.2)}Schedule</h2><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:16px">Split per day. Rest keeps your streak.</p>
      ${rows}
      <button class="btn primary block" style="margin-top:20px" data-a="saveSched" ${changed?'':'disabled'}>${changed?'Save schedule':'Saved'}</button>
      <h2 class="sheet-t ic-h" style="margin-top:32px">${ic('train',2.2)}Program</h2>
      <p class="sheet-sub" style="margin-bottom:8px">Default exercises for each split.</p>
      ${['upper','lower'].map(k=>{const l=s.program[k], n=l.length;return `<button class="pick" data-a="pushOv" data-x="program" data-d="${k}"><div><b>${SPLIT[k]}</b><br><span>${n} exercise${n===1?'':'s'}${s.schedule[TODAY]===k?' · today':''}</span></div>${ic('right')}</button>`}).join('')}
      <h2 class="sheet-t ic-h" style="margin-top:32px">${ic('clock',2.2)}Rest</h2>
      <p class="sheet-sub" style="margin-bottom:8px">The timer that starts when you log a set.</p>
      <button class="pick" data-a="pushOv" data-x="rest"><div><b>Rest times</b><br><span>${restSummary()}</span></div>${ic('right')}</button>`;
  }
  if(s.overlay==='rest'){
    const vals=Object.values(s.restDraft), same=vals.every(v=>v===vals[0]), changed=EX.some(e=>s.restDraft[e.id]!==restOf(e)*60);
    const row=(label,x,val)=>`<div class="goal-row"><span>${label}</span><div class="mini-step"><button data-a="restStep" data-x="${x}" data-d="-1" aria-label="Less rest, ${label}">${ic('minus',2.4)}</button><b class="rest-val">${val}</b><button data-a="restStep" data-x="${x}" data-d="1" aria-label="More rest, ${label}">${ic('plus',2.4)}</button></div></div>`;
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">Rest times</h2><button class="x-btn" data-a="close" aria-label="Back">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:12px">Rest after each set, in minutes and seconds.</p>
      ${row('All exercises','all',same?fmtTime(vals[0]*1000):'Mixed')}
      ${['upper','lower'].map(g=>`<div class="eyebrow grp-h">${SPLIT[g]}</div>`+EX.filter(e=>e.group===g).map(e=>row(e.name,e.id,fmtTime(s.restDraft[e.id]*1000))).join('')).join('')}
      <button class="btn primary block" style="margin-top:20px" data-a="restSave" ${changed?'':'disabled'}>${changed?'Save rest times':'Saved'}</button>`;
  }
  if(s.overlay==='cancelSession'&&s.session){
    const n=s.session.items.reduce((a,b)=>a+b.sets.length,0);
    body=`<div class="grab"></div>
      <h2 class="sheet-t">Cancel this session?</h2>
      <p class="sheet-sub" style="margin-bottom:20px">${n?`${n} logged ${n===1?'set':'sets'} will be deleted. This can't be undone.`:'Nothing is logged yet, so nothing is lost.'}</p>
      <button class="btn danger block" data-a="cancelSession">Cancel session</button>
      <button class="btn ghost block" style="margin-top:12px" data-a="close">Keep training</button>`;
  }
  if(s.overlay==='addTodo'){
    const n=s.nt;
    body=`<div class="grab"></div>
      <div class="rb" style="align-items:flex-start"><input class="big-input js-title" style="flex:1;padding-top:4px" data-in="title" aria-label="Task title" placeholder="What needs doing?" value="${esc(n.title)}" autocomplete="off"><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <div class="eyebrow" style="margin-top:20px">Category</div>
      <div class="chips">${catChips(n.cat,'cat')}</div>${n.cat==='Bills'?amountField(n.amount,'nt.amount'):''}
      <div class="eyebrow" style="margin-top:18px">Task icon</div>
      <div class="icon-picks">${TASK_ICONS.map(([k,lbl])=>`<button class="icon-opt tone-${ICON_TONE[k]||'stone'} ${n.icon===k?'on':''}" data-a="ntIcon" data-x="${k}" aria-label="${lbl} icon" title="${lbl}">${ic(k,2)}</button>`).join('')}</div>
      <div class="eyebrow" style="margin-top:22px;margin-bottom:10px">Priority</div>
      <div class="seg white pri-seg">${['Low','Medium','High'].map(p=>`<button class="${PRI_CLS[p]} ${n.pri===p?'on':''}" data-a="pri" data-x="${p}"><i class="pri-dot"></i>${p}</button>`).join('')}</div>
      <div style="margin-top:18px">
        <button class="rowlink" data-a="showDue">${ic('cal',2)}${n.due?`Due ${[0,1].includes(offOf(n.due))?relDay(offOf(n.due)).toLowerCase():relDay(offOf(n.due))}`:'Add due date'}</button>
        ${n.showDue?`<input type="date" class="soft-in" data-in="due" value="${esc(n.due)}" aria-label="Due date">`:''}
        ${n.showDue&&n.due?`${timeChips(n.time!=null,n.from!=null,'ntTime',true)}${timeFields(n,'nt')}
          <div class="eyebrow" style="margin-top:18px">Repeat</div><div class="chips" role="radiogroup" aria-label="Repeat" style="margin-bottom:10px">${REPEATS.map(r=>`<button class="chip sm ${n.repeat===r?'on':''}" role="radio" aria-checked="${n.repeat===r}" data-a="ntRepeat" data-x="${r}">${REPEAT_LABEL[r]}</button>`).join('')}</div>${remOn(s)?`<div class="eyebrow" style="margin:18px 0 8px">Reminders</div><div style="margin-bottom:10px">${remChips(n.reminders,n.time!=null||n.from!=null,'ntRem',true)}</div>`:''}`:''}
        <button class="rowlink" data-a="showNotes">${ic('notes',2)}Add notes</button>
        ${n.showNotes?`<textarea class="soft-in" data-in="notes" placeholder="Notes">${esc(n.notes)}</textarea>`:''}
      </div>
      <button class="btn primary block js-add" style="margin-top:22px" data-a="addTodo" ${n.title.trim()&&!taskTimeErr(n.time,n.from,n.to)?'':'disabled'}>Add Task</button>`;
  }
  if(s.overlay==='task') body=taskSheetHTML(s);
  if(s.overlay==='trainElse'){
    const today=s.schedule[TODAY];
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">Train something else</h2><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:10px">The session is saved under the split you pick.</p>
      ${['upper','lower'].map(k=>`<button class="pick ${k===today?'sched':''}" data-a="start" data-x="${k}"><div><b>${SPLIT[k]}</b><br><span>${s.program[k].length} exercises${k===today?' · scheduled today':''}</span></div>${ic('right')}</button>`).join('')}`;
  }
  if(s.overlay==='target'){
    const t=s.tg, ex=EXM[t.id], o=ex.target, changed=t.sets!==o.sets||t.reps!==o.reps||t.kg!==o.kg;
    const row=(label,k,val,cls='')=>`<div class="goal-row"><span>${label}</span><div class="mini-step"><button data-a="tg" data-x="${k}" data-d="-1" aria-label="Less">${ic('minus',2.4)}</button><b class="${cls}">${val}</b><button data-a="tg" data-x="${k}" data-d="1" aria-label="More">${ic('plus',2.4)}</button></div></div>`;
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">${ex.name}</h2><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:12px">Target for every future session. Weight steps by ${fmtW(ex.step,'kg')}.</p>
      ${row('Sets','sets',t.sets)}${row('Reps','reps',t.reps)}${row('Weight','kg',fmtW(t.kg,s.unit),'tg-val')}
      <button class="btn primary block" style="margin-top:20px" data-a="tgSave" ${changed?'':'disabled'}>${changed?'Save target':'Target saved'}</button>`;
  }
  if(s.overlay==='program'){
    const k=s.progSplit, l=s.program[k], other=k==='upper'?'lower':'upper';
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">${SPLIT[k]} program</h2><button class="x-btn" data-a="close" aria-label="Back">${ic('x',2.4)}</button></div>
      <div class="rb" style="margin-top:8px"><p class="sheet-sub" style="margin:0">Used for every future ${SPLIT[k]} day.</p><button class="txt-btn" style="flex:none" data-a="progSplit" data-x="${other}">${SPLIT[other]} ${ic('right',2.2).replace('class="ic"','class="ic" style="width:14px;height:14px;vertical-align:-2px"')}</button></div>
      <div class="rb plan-h" style="margin-top:20px"><span class="eyebrow">${l.length} exercise${l.length===1?'':'s'}</span><button class="txt-btn" data-a="progEdit">${s.progEdit?'Done':'Edit'}</button></div>
      ${exListHTML(s.unit,{ids:l,split:k,edit:s.progEdit,mode:'program'})}
      <button class="add-ex" data-a="pushOv" data-x="addExercise" data-d="program">${ic('plus',2.2)}Add to ${SPLIT[k]}</button>`;
  }
  if(s.overlay==='addExercise'){
    const forProg=s.addFor==='program';
    const have=new Set(forProg?s.program[s.progSplit]:s.session?s.session.items.map(i=>i.id):(s.plan?s.plan.ids:[]));
    const rest=EX.filter(e=>!have.has(e.id));
    const make=`<button class="add-ex" data-a="newEx">${ic('plus',2.2)}Create new exercise</button>`;
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">${forProg?`Add to ${SPLIT[s.progSplit]}`:'Add exercise'}</h2><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:6px">${forProg?`Added to every future ${SPLIT[s.progSplit]} day.`:s.session?'Added to this session.':'Added for today only.'}</p>
      ${make}
      ${rest.length?['upper','lower'].map(g=>{const l=rest.filter(e=>e.group===g);return l.length?`<div class="eyebrow grp-h">${SPLIT[g]}</div>`+l.map(e=>`<button class="ex-pick" data-a="addEx" data-x="${e.id}"><div>${e.name}<br><span>Target ${tgtTxt(e,s.unit)}</span></div>${ic('plus',2.2)}</button>`).join(''):''}).join(''):'<p class="sheet-sub">Every exercise is already in this session.</p>'}`;
  }
  if(s.overlay==='newExercise'){
    const n=s.nx, forProg=s.addFor==='program', err=newExErr(n);
    const row=(label,k,val,cls='')=>`<div class="goal-row"><span>${label}</span><div class="mini-step"><button data-a="nx" data-x="${k}" data-d="-1" aria-label="Less ${label.toLowerCase()}">${ic('minus',2.4)}</button><b class="${cls}">${val}</b><button data-a="nx" data-x="${k}" data-d="1" aria-label="More ${label.toLowerCase()}">${ic('plus',2.4)}</button></div></div>`;
    const seg=(label,k,opts,v)=>`<div class="eyebrow" style="margin:20px 0 8px">${label}</div><div class="seg sm" role="radiogroup" aria-label="${label}">${opts.map(([x,t])=>`<button class="${v===x?'on':''}" role="radio" aria-checked="${v===x}" data-a="nxSet" data-x="${k}" data-d="${x}">${t}</button>`).join('')}</div>`;
    body=`<div class="grab"></div>
      <div class="rb"><h2 class="sheet-t">New exercise</h2><button class="x-btn" data-a="close" aria-label="Back">${ic('x',2.4)}</button></div>
      <p class="sheet-sub" style="margin-bottom:12px">Saved to your exercises and added to ${forProg?`every future ${SPLIT[s.progSplit]} day`:s.session?'this session':"today's plan"}.</p>
      <input class="soft-in" data-in="nx.name" aria-label="Exercise name" placeholder="Exercise name" maxlength="40" autocomplete="off" value="${esc(n.name)}">
      <p class="f-err js-nxerr" role="alert" ${err?'':'hidden'}>${esc(err)}</p>
      ${seg('Split','group',Object.entries(SPLIT),n.group)}
      ${n.group==='upper'?seg('Section','section',[['push','Push'],['pull','Pull']],n.section):''}
      <div class="eyebrow" style="margin:20px 0 0">Target</div>
      ${row('Sets','sets',n.sets)}${row('Reps','reps',n.reps)}${row('Weight','kg',n.kg?fmtW(n.kg,s.unit):'Not set','tg-val')}${row('Rest','rest',fmtTime(n.rest*1000),'rest-val')}
      ${seg('Weight step (kg)','step',WEIGHT_STEPS.map(v=>[v,v]),n.step)}
      <button class="btn primary block js-nxsave" style="margin-top:20px" data-a="nxSave" ${slugOf(n.name)&&!err?'':'disabled'}>Create and add</button>`;
  }
  return `<div class="ov-wrap ${inst.anim?'anim':''}"><div class="backdrop" data-a="close"></div><div class="sheet" role="dialog" aria-modal="true">${body}</div></div>`;
}

/* Task details sheet (todos): view and edit every field in place. Mirrors
   src/app/(tabs)/task-sheet.tsx. "Save changes" stays off until a field
   differs; Mark done works without saving; delete takes a second tap. */
const TE_CATS=CATS;
// From/To/Due at inputs shared by the add and edit sheets.
function timeFields(e,k){
  const err=taskTimeErr(e.time,e.from,e.to), f=(l,p,v)=>`<label><span>${l}</span><input type="time" class="te-date" data-in="${k}.${p}" value="${toHHMM(v)}"></label>`;
  return (e.from!=null||e.time!=null?`<div class="te-times">${e.from!=null?f('From','from',e.from)+f('To','to',e.to):''}${e.time!=null?f('Due at','time',e.time):''}</div>`:'')+(err?`<p class="f-err" role="alert">${err}</p>`:'');
}
function toggleTime(e,x){
  if(x==='due') e.time=e.time!=null?null:e.to??540;
  else if(e.from!=null) e.from=e.to=null;
  else {[e.from,e.to]=e.time!=null?frameFor(e.time):[540,600];if(e.time!=null)e.time=Math.max(e.time,e.to)}
}
const dueTxt=(day,done)=>day==null?null:day<0&&!done?{t:`Overdue · ${dayLabel(day)}`,k:'over'}:day===0?{t:'Today',k:'soon'}:day===1?{t:'Tomorrow',k:'soon'}:{t:dayLabel(day),k:'later'};
const addedTxt=off=>off===0?'Added today':off===-1?'Added yesterday':`Added ${dayLabel(off)}`;
const nextMonday=()=>TODAY===0?7:7-TODAY;     // TODAY is Mon-based
const teRems=e=>e.day==null?[]:keepRems(e.reminders,e.time!=null||e.from!=null);
function teDirty(s){
  const e=s.te,t=s.todos.find(x=>x.id===e.id);if(!t)return false;
  return e.title.trim()!==t.title||(e.cat||null)!==(t.cat||null)||(e.icon||null)!==(taskIconOf(t)||null)||e.pri!==t.pri||e.day!==(t.day??null)||(e.day!=null&&e.repeat!==(t.repeat||'none'))||(e.time??null)!==(t.time??null)||(e.from??null)!==(t.from??null)||(e.to??null)!==(t.to??null)||teRems(e).join()!==(t.reminders||[]).join()||e.notes.trim()!==(t.notes||'')||(e.cat==='Bills'&&parseAmount(e.amount)!==(t.amount??null));
}
function teSync(el,s){
  const b=el.querySelector('.js-tesave');if(!b)return;
  const d=teDirty(s);b.disabled=!(d&&s.te.title.trim()&&!taskTimeErr(s.te.time,s.te.from,s.te.to));b.textContent=d?'Save changes':'No changes';
}
const grow=ta=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'};
function taskSheetHTML(s){
  const e=s.te,t=s.todos.find(x=>x.id===e.id);if(!t)return '';
  const done=turnDone(t,e.turn), bill=e.cat==='Bills', amt=done?turnAmount(t,e.turn):parseAmount(e.amount);
  const last=billRuns(t)?Object.keys(t.log).map(Number).filter(k=>k<e.turn).sort((a,b)=>b-a)[0]:null;
  const due=dueTxt(e.day,t.done),dirty=teDirty(s),custom=e.cat&&!TE_CATS.includes(e.cat), timeErr=e.day==null?'':taskTimeErr(e.time,e.from,e.to);
  const picks=[['Today',0],['Tomorrow',1],['Next week',nextMonday()]];
  return `<div class="grab"></div>
    <div class="rb"><div class="te-meta"><span class="te-status ${done?'done':''}">${done?ic('check',3)+(bill?'Paid':'Done today'):'Open'}</span><span>${addedTxt(t.added??-1)}</span></div><button class="x-btn" data-a="close" aria-label="Close">${ic('x',2.4)}</button></div>
    <textarea class="te-title ${done?'done':''}" data-in="te.title" rows="1" maxlength="200" aria-label="Task title" enterkeyhint="done">${esc(e.title)}</textarea>
    ${bill&&amt!=null?`<div class="bill-big js-amt ${done?'done':''}">${money(amt)}</div>`:''}
    ${bill&&billRuns(t)?`<p class="te-bill ${!done&&e.turn<0?'over':''}">${!done&&e.turn<0?'Overdue, was due':'Due'} ${dayLabel(e.turn)}${last!=null?`<span> · Last paid ${t.log[last].amount!=null?money(t.log[last].amount)+' for ':''}${dayLabel(last)}</span>`:''}</p>`:''}
    <button class="btn ${done?'ghost':'tint'} block te-done" data-a="teDone">${done?ic('undo',2.2)+(bill?'Mark as not paid':'Mark as not done'):ic('check',2.6)+(bill?'Mark as paid':'Mark done')}</button>
    ${done?'':snoozeHTML(s,'task',e.id)}
    <div class="te-card">
      <div class="te-f"><div class="te-h"><span>${ic('flag')}Priority</span></div>
        <div class="seg white sm pri-seg">${['Low','Medium','High'].map(p=>`<button class="${PRI_CLS[p]} ${e.pri===p?'on':''}" data-a="tePri" data-x="${p}"><i class="pri-dot"></i>${p}</button>`).join('')}</div></div>
      <div class="te-f"><div class="te-h"><span>${ic('cal')}${billRuns(t)?'Next due':'Due date'}</span>${due?`<em class="te-due ${due.k}">${due.t}${e.from!=null||e.time!=null?` · ${taskTime(e.from!=null?null:e.time,e.from,e.to).replace('Due ','')}`:''}</em>`:'<em class="te-none">None</em>'}</div>
        <div class="te-row">${picks.map(([l,o])=>`<button class="chip sm ${e.day===o?'on':''}" data-a="teDue" data-x="${o}">${l}</button>`).join('')}
          <input type="date" class="te-date" data-in="te.due" value="${e.day==null?'':isoOf(e.day)}" aria-label="Pick a due date">
          ${e.day!=null?'<button class="te-clear" data-a="teDue" data-x="">Clear</button>':''}</div>
        ${e.day==null?'':`${timeChips(e.time!=null,e.from!=null,'teTime',true)}${timeFields(e,'te')}`}</div>
      ${e.day==null?'':`<div class="te-f"><div class="te-h"><span>${ic('repeat')}Repeat</span></div>
        <div class="chips" style="margin-top:0" role="radiogroup" aria-label="Repeat">${REPEATS.map(r=>`<button class="chip sm ${e.repeat===r?'on':''}" role="radio" aria-checked="${e.repeat===r}" data-a="teRepeat" data-x="${r}">${REPEAT_LABEL[r]}</button>`).join('')}</div></div>
      ${remOn(s)?`<div class="te-f"><div class="te-h"><span>${ic('bell')}Reminders</span></div>${remChips(e.reminders,e.time!=null||e.from!=null,'teRem',true)}</div>`:''}`}
      <div class="te-f"><div class="te-h"><span>${ic('tag')}Category &amp; icon</span></div>
        <div class="chips" style="margin-top:0">${catChips(e.cat,'teCat','sm')}${custom?`<button class="chip sm on" data-a="teCat" data-x="${esc(e.cat)}">${esc(e.cat)}</button>`:''}<button class="chip sm add" data-a="teCustom" aria-label="New category">${ic('plus',2.2)}</button></div>
        ${e.customOpen?'<input class="soft-in" data-in="te.cat" aria-label="Custom category" placeholder="New category" maxlength="40" style="margin:10px 0 0">':''}
        ${bill?amountField(e.amount,'te.amount'):''}
        <div class="icon-picks sm">${TASK_ICONS.map(([k,lbl])=>`<button class="icon-opt tone-${ICON_TONE[k]||'stone'} ${e.icon===k?'on':''}" data-a="teIcon" data-x="${k}" aria-label="${lbl} icon" title="${lbl}">${ic(k,2)}</button>`).join('')}</div></div>
      <div class="te-f"><div class="te-h"><span>${ic('notes')}Notes</span></div><textarea class="soft-in" data-in="te.notes" aria-label="Notes" placeholder="Add notes" maxlength="2000" style="margin:0">${esc(e.notes)}</textarea></div>
    </div>
    <div class="te-foot"><button class="te-del ${e.confirm?'armed':''}" data-a="teDel" aria-label="${e.confirm?'Tap again to delete this task':'Delete task'}">${ic('trash',2.2)}${e.confirm?(repeats(t)?'Delete all?':'Delete?'):''}</button><button class="btn primary js-tesave" data-a="teSave" ${dirty&&e.title.trim()&&!timeErr?'':'disabled'}>${dirty?'Save changes':'No changes'}</button></div>`;
}

const TAB_OF={taskProgress:'today',profile:'today',trainProgress:'train'};   // these pages sit under a tab
function tabbar(s){
  const on=TAB_OF[s.screen]||s.screen;
  return `<nav class="tabbar">${['today','calendar','train'].map(t=>`<button class="tab ${on===t?'on':''}" data-a="tab" data-x="${t}">${ic(t,1.9)}${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}<span class="home"></span></nav>`;
}

/* ───────── Instance + render ───────── */
const INST=[];
function render(inst){
  const s=inst.state, el=inst.el;
  el.dataset.color=themeColor(s); el.dataset.mode=isDark(s)?'dark':'light';
  const sc=el.querySelector('.scroll'), sh=el.querySelector('.sheet'), gw=el.querySelector('.js-grid'), cb=el.querySelector('.js-calbody');
  const keep={sc:sc&&inst.keepScroll?sc.scrollTop:0, sh:sh&&s.overlay&&!inst.anim?sh.scrollTop:0, gw:gw?gw.scrollLeft:null, cb:cb?cb.scrollTop:0};
  const inSession=s.screen==='train'&&s.session;
  const showMini=s.session&&!inSession&&s.screen!=='login';
  const SCREENS={login:loginScreen,today:todayScreen,calendar:calendarScreen,taskProgress:taskProgressScreen,profile:profileScreen,trainProgress:trainProgressScreen,train:i=>s.session?sessionScreen(i):trainScreen(i)};
  const screen=(SCREENS[s.screen]||todayScreen)(inst);
  const fab=s.screen==='today'?['addTodo','Add task']:s.screen==='calendar'?['event','New event']:null;
  el.innerHTML=`
    <div class="status"><span>${hm(s.nowMin)}</span><span class="sb"><i></i><i></i><b><em></em></b></span></div>
    <div class="scroll ${s.screen==='calendar'?'cal-mode':''} ${s.screen==='login'?'login-mode':''} ${fab?'has-fab':''} ${showMini||(inSession&&restLive(s))?'has-mini':''}">${screen}</div>
    ${fab?`<button class="fab ${showMini?'raised':''}" data-a="open" data-x="${fab[0]}" aria-label="${fab[1]}">${ic('plus',2.6)}</button>`:''}
    ${showMini?`<button class="mini" data-a="tab" data-x="train"><span class="dot"></span>${SPLIT[s.session.split]} ${restLive(s)?(restLeft(s.rest)>0?`<span class="t">Rest <span class="js-rest">${fmtTime(restLeft(s.rest)*1000)}</span></span>`:'<span class="t">Rest done</span>'):`<span class="t js-timer">${fmtTime(Date.now()-s.session.startedAt)}</span>`}<span class="go">Resume${ic('right',2.4)}</span></button>`:''}
    ${inSession?restBar(s):''}
    ${s.screen==='login'?'':tabbar(s)}
    ${s.overlay?overlayHTML(inst):''}
    ${inst.notif?notifHTML(inst):''}
    ${inst.locked?lockHTML(s):''}
    <div class="toast ${showMini?'raised':''} ${inst.toast?'show':''}" role="status">${inst.toast||''}</div>`;
  const ncb=el.querySelector('.js-calbody');
  if(ncb){
    const a=ncb.querySelector('.js-anchor');
    const st=ncb.querySelector('.cal-sticky');
    ncb.scrollTop=inst.calAnchor?(a?a.offsetTop+a.offsetParent.offsetTop-(st?st.offsetHeight:0)-8:0):keep.cb;
  }
  inst.calAnchor=false;
  if(inst.notif) inst.notif.anim=false;
  const nsc=el.querySelector('.scroll'); if(nsc) nsc.scrollTop=keep.sc;
  // A new set, or another exercise opened: keep Log Set clear of the rest bar.
  const act=inst.showLog&&el.querySelector('.logger .actions'), bar=el.querySelector('.rest-bar');
  if(act){const low=(bar||el.querySelector('.tabbar')).getBoundingClientRect().top-12, d=act.getBoundingClientRect().bottom-low; if(d>0) nsc.scrollTo({top:nsc.scrollTop+d,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  inst.showLog=false;
  const nsh=el.querySelector('.sheet'); if(nsh&&keep.sh) nsh.scrollTop=keep.sh;
  const ngw=el.querySelector('.js-grid'); if(ngw) ngw.scrollLeft=keep.gw??ngw.scrollWidth;
  el.querySelectorAll('.te-title').forEach(grow);
  if(inst.focus){const f=el.querySelector(inst.focus); f&&f.focus({preventScroll:true}); inst.focus=null}
  inst.flash=null; inst.anim=false; inst.lastSet=null; inst.popTodo=null; inst.keepScroll=true;
  if(window.onAppRender) window.onAppRender(inst);
}
function toast(inst,msg,code){
  inst.toast=`${esc(msg)}${code?`<span class="mono">${esc(code)}</span>`:''}`;
  if(window.onAppToast) window.onAppToast(inst,msg,code);
  clearTimeout(inst.tt);
  inst.tt=setTimeout(()=>{inst.toast=null;const t=inst.el.querySelector('.toast');t&&t.classList.remove('show')},2600);
}

const A={
  tab(i,x){const s=i.state;s.screen=x;s.overlay=null;i.sortMenu=false;i.keepScroll=false;if(x==='calendar')i.calAnchor=true},
  go(i,x){const s=i.state;s.screen=x;s.overlay=null;i.sortMenu=false;i.keepScroll=false},   // open a page under a tab
  open(i,x){const s=i.state;s.backs=[];s.addFor=null;i.sortMenu=false;openOverlay(s,x);i.anim=true},
  // Open a sheet on top of the current one; close returns to it.
  pushOv(i,x,d){
    const s=i.state;(s.backs||(s.backs=[])).push(s.overlay);
    if(x==='program'){s.progSplit=d;s.progEdit=false}
    if(x==='addExercise') s.addFor=d||null;
    if(x==='rest') s.restDraft=Object.fromEntries(EX.map(e=>[e.id,restOf(e)*60]));
    s.overlay=x;i.anim=true;
  },
  close(i){const s=i.state;s.reminded=null;const b=(s.backs||[]).pop();s.overlay=b||null;if(!b){s.backs=[];s.addFor=null}else if(b!=='addExercise')s.addFor=null},
  toast(i,x){const [m,c]=x.split('|');toast(i,m,c)},
  // Google's account picker is simulated by a short wait. inst.authNext picks the outcome.
  signIn(i){
    i.authBusy=true;clearTimeout(i.authT);
    i.authT=setTimeout(()=>{
      i.authBusy=false;
      if(i.state.screen!=='login') return;
      const bad=i.authNext;
      i.state.authErr=bad||null;
      if(!bad){A.tab(i,'today');toast(i,'Signed in','signIn() → users, auth_sessions')}
      render(i);
    },800);
  },
  signOut(i){const s=i.state;s.authErr=null;s.backs=[];A.tab(i,'login');toast(i,'Signed out','signOut() → auth_sessions row deleted')},
  // A first sign-in gets the starter program with no weights.
  newUser(i,on){
    EX.forEach(e=>{e.target={...e.target,kg:on?0:SEED_KG[e.id]??e.target.kg}});
    i.state.targets=on?Object.fromEntries(EX.map(e=>[e.id,e.target])):null;
    i.state.newUser=on;
  },
  toggleTodo(i,x){
    // x is "id:day": a repeating bill can have several due dates open at once.
    const s=i.state,[id,d]=String(x).split(':'),t=s.todos.find(t=>t.id==id),before=streakOf(s),day=d==null||d==='undefined'?t.day:+d;
    if(billRuns(t)){if(t.log[day])delete t.log[day];else t.log[day]={on:0,amount:t.amount??null};t.day=nextUnpaid(t)}
    else {t.done=!t.done;if(repeats(t))delete t.log[t.day]}
    const now=turnDone(t,day);
    i.popTodo=`${t.id}:${day}`;
    i.flash=streakOf(s)>before?'streak':'tasks';
    toast(i,isBill(t)?`${t.title} ${now?'paid':'not paid'}`:now?'Task completed':'Task reopened',`${now?'completeTodo':'uncompleteTodo'}() → daily_activity.todos_completed ${now?'+1':'−1'}`);
  },
  start(i,x){
    const s=i.state, p=s.plan&&s.plan.split===x?s.plan:null, ids=p?planActive(p):[...s.program[x]];
    if(p) p.edit=false;
    if(!ids.length){toast(i,`${SPLIT[x]} has no exercises`,'Add some in Settings → Program');return}
    s.session=makeSession(x,0,{},ids[0],ids);s.screen='train';s.overlay=null;i.keepScroll=false;toast(i,`${SPLIT[x]} session started`,'startSession() → workout_sessions')},
  toggleEx(i,x){const se=i.state.session;se.open=se.open===x?null:x;i.showLog=true},
  step(i,x,d){
    const s=i.state,it=cur(s);if(!it)return;d=+d;
    if(x==='reps') it.draft.reps=Math.max(0,it.draft.reps+d);
    if(x==='weight'){ if(s.unit==='kg') it.draft.weight=Math.max(0,+(it.draft.weight+EXM[it.id].step*d).toFixed(2)); else it.draft.weight=Math.max(0,(Math.round(it.draft.weight*2.20462)+5*d)/2.20462); }
  },
  side(i,x){cur(i.state).draft.side=x},
  feel(i,x){cur(i.state).draft.feeling=+x},
  fail(i){const d=cur(i.state).draft;d.failure=!d.failure},
  log(i){
    const it=cur(i.state),ex=EXM[it.id],st=buildSet(ex,it.draft);startRest(i.state,st.rest);
    it.sets.push(st);i.lastSet=st.key;i.showLog=true;
    if(ex.unilateral) it.draft.side=it.draft.side==='L'?'R':'L';
    toast(i,`Set ${it.sets.length} logged`,'logSet() → workout_sets');
  },
  repeat(i){
    const it=cur(i.state),ex=EXM[it.id],last=it.sets.at(-1);if(!last)return;
    const st={...last,key:uid()}; if(ex.unilateral) st.side=last.side==='L'?'R':'L';
    it.sets.push(st);i.lastSet=st.key;i.showLog=true;it.draft=draftFrom(ex,st);startRest(i.state,st.rest);
    toast(i,`Set ${it.sets.length} repeated`,'logSet() · one tap, same values');
  },
  // First tap arms the button for 3 seconds, the second deletes.
  delSet(i,x){
    const s=i.state,it=cur(s),key=+x;clearTimeout(i.delT);
    if(i.delKey!==key){i.delKey=key;i.delT=setTimeout(()=>{i.delKey=null;render(i)},3000);return}
    i.delKey=null;
    if(Math.max(...s.session.items.flatMap(e=>e.sets.map(y=>y.key)))===key) s.rest=null; // its rest goes with it
    it.sets=it.sets.filter(y=>y.key!==key);
    toast(i,'Set deleted','deleteSet() → workout_sets');
  },
  minimize(i){i.state.screen='today';i.keepScroll=false},
  finish(i){
    const s=i.state,se=s.session,n=se.items.reduce((a,b)=>a+b.sets.length,0);
    s.lastDuration=Math.max(1,Math.round((Date.now()-se.startedAt)/60000));
    s.session=null;s.rest=null;
    if(n) s.sessionEndMin=s.nowMin;
    if(n){s.sessionDone=true;if(!s.doneDays.includes(TODAY))s.doneDays.push(TODAY);}
    i.keepScroll=false;
    toast(i,n?`Session saved · ${n} sets · ${s.lastDuration} min`:'Empty session discarded',n?'closeSession() → daily_activity.session_count +1':'');
  },
  cancelSession(i){
    const s=i.state,n=s.session.items.reduce((a,b)=>a+b.sets.length,0);
    s.session=null;s.rest=null;s.overlay=null;s.backs=[];i.keepScroll=false;
    toast(i,'Session cancelled',`cancelSession() → workout_sessions row deleted${n?` with ${n} ${n===1?'set':'sets'}`:''}`);
  },
  restAdd(i,x){const r=i.state.rest;if(!r)return;r.endsAt=Math.max(Date.now(),r.endsAt+x*1000);r.total=Math.max(r.total,r.endsAt-Date.now())},
  restSkip(i){i.state.rest=null},
  restStep(i,x,d){
    const D=i.state.restDraft, ids=x==='all'?Object.keys(D):[x];
    if(x==='all'){const v=clampRest(Math.max(...Object.values(D))+d*REST_STEP);ids.forEach(k=>D[k]=v)}else D[x]=clampRest(D[x]+d*REST_STEP);
  },
  restSave(i){
    const s=i.state;s.rests={...s.restDraft};
    for(const e of EX) e.rest=s.restDraft[e.id]/60;
    A.close(i);toast(i,'Rest times saved','updateRestTimes() → exercises.default_rest_seconds');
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
  newEx(i){
    const s=i.state, group=s.addFor==='program'?s.progSplit:s.session?s.session.split:s.plan.split;
    s.nx={name:'',group,section:'push',sets:2,reps:8,kg:0,step:2.5,rest:REST_MIN*60};
    A.pushOv(i,'newExercise');
  },
  nx(i,x,d){
    const n=i.state.nx;d=+d;
    if(x==='kg') n.kg=Math.min(500,Math.max(0,+(n.kg+n.step*d).toFixed(2)));
    else if(x==='rest') n.rest=clampRest(n.rest+d*REST_STEP);
    else n[x]=Math.min(x==='sets'?10:50,Math.max(1,n[x]+d));
  },
  nxSet(i,x,d){i.state.nx[x]=x==='step'?+d:d},
  nxSave(i){
    const s=i.state,n=s.nx,id=slugOf(n.name);if(!id||newExErr(n))return;
    // The prototype prints names straight into its HTML.
    const e={id,name:n.name.trim().replace(/[<>&"]/g,''),group:n.group,section:n.group==='upper'?n.section:null,target:T(n.sets,n.reps,n.kg),step:n.step,rest:n.rest/60,weight:true,custom:true};
    registerEx(e);(s.custom||(s.custom=[])).push(e);
    A.close(i);A.addEx(i,id);           // back to the picker, then add it like any other
    toast(i,`${e.name} created and added`,'createExercise() → exercises');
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
  color(i,x){i.state.color=x},
  goal(i,x,d){const g=i.state.goals;g[x]=Math.max(1,g[x]+ +d);},
  cat(i,x){
    const n=i.state.nt;n.cat=x;if(CAT_ICON[x])n.icon=CAT_ICON[x];
    // A bill suggests a due date and a monthly repeat; both go again if left alone and another category is picked.
    const bill=x==='Bills';
    if(!n.repeatTouched)n.repeat=bill?'monthly':'none';
    if(!n.dueTouched){n.due=bill?isoOf(0):'';n.showDue=bill}
    if(bill)i.focus='[data-in="nt.amount"]';
  },
  ntTime(i,x){toggleTime(i.state.nt,x)},
  ntRepeat(i,x){const n=i.state.nt;n.repeat=x;n.repeatTouched=true},
  ntIcon(i,x){const n=i.state.nt;n.icon=n.icon===x?null:x},
  toggleSortMenu(i){i.sortMenu=!i.sortMenu},
  taskSort(i,x){i.state.taskSort=x;i.sortMenu=false},
  pri(i,x){i.state.nt.pri=x},
  showDue(i){const n=i.state.nt;n.showDue=!n.showDue;n.dueTouched=true;if(n.showDue&&!n.due)n.due=isoOf(0)},
  showNotes(i){i.state.nt.showNotes=!i.state.nt.showNotes;if(i.state.nt.showNotes)i.focus='[data-in=notes]'},
  addTodo(i){
    const s=i.state,n=s.nt;if(!n.title.trim())return;
    if(taskTimeErr(n.time,n.from,n.to))return;
    const day=n.due?offOf(n.due):undefined, timed=day!=null;
    const t={id:uid(),title:n.title.trim(),cat:n.cat,icon:n.icon||null,pri:n.pri,done:false,added:0,day,time:timed?n.time:null,from:timed?n.from:null,to:timed?n.to:null,amount:n.cat==='Bills'?parseAmount(n.amount):null,notes:n.notes.trim(),reminders:timed?keepRems(n.reminders,n.time!=null||n.from!=null):[]};
    setTaskRepeat(t,day,n.repeat);s.todos.push(t);
    s.overlay=null;i.flash='tasks';
    toast(i,'Task added','createTodo() → todos');
    askForPush(i,t.reminders);
  },
  pview(i,x){const c=x.indexOf(':');i.state.pview={...i.state.pview,[x.slice(0,c)]:x.slice(c+1)}},
  progEx(i,x){i.state.progEx=x},
  // Task details sheet
  taskOpen(i,x){
    const s=i.state,[id,d]=String(x).split(':'),t=s.todos.find(t=>t.id==id);if(!t)return;
    s.backs=[];s.te={id:t.id,turn:d==null||d==='undefined'?t.day:+d,amount:t.amount==null?'':String(t.amount),title:t.title,cat:t.cat||null,icon:taskIconOf(t),pri:t.pri,day:t.day??null,time:t.time??null,from:t.from??null,to:t.to??null,repeat:t.repeat||'none',reminders:[...(t.reminders||[])],notes:t.notes||'',confirm:false,customOpen:false};
    s.overlay='task';i.anim=true;
  },
  teDone(i){const s=i.state,e=s.te,t=s.todos.find(t=>t.id===e.id),same=e.day===t.day;A.toggleTodo(i,`${e.id}:${e.turn}`);if(same)e.day=t.day??null},
  tePri(i,x){i.state.te.pri=x},
  teCat(i,x){const e=i.state.te;e.cat=e.cat===x?null:x;if(e.cat&&CAT_ICON[e.cat])e.icon=CAT_ICON[e.cat];e.customOpen=false;if(e.cat==='Bills')i.focus='[data-in="te.amount"]'},
  teIcon(i,x){const e=i.state.te;e.icon=e.icon===x?null:x},
  teCustom(i){const e=i.state.te;e.customOpen=!e.customOpen;if(e.customOpen)i.focus='[data-in="te.cat"]'},
  teDue(i,x){const e=i.state.te;const o=x===''?null:+x;e.day=e.day===o?null:o;if(e.day==null)e.time=e.from=e.to=null},
  teRepeat(i,x){i.state.te.repeat=x},
  teRem(i,x){const e=i.state.te;e.reminders=toggleRem(e.reminders,x)},
  ntRem(i,x){const n=i.state.nt;n.reminders=toggleRem(n.reminders,x)},
  teTime(i,x){toggleTime(i.state.te,x)},
  teDel(i){
    const s=i.state,e=s.te;
    if(!e.confirm){
      e.confirm=true;clearTimeout(i.teT);
      i.teT=setTimeout(()=>{if(s.overlay==='task'&&s.te===e&&e.confirm){e.confirm=false;render(i)}},3000);
      return;
    }
    clearTimeout(i.teT);
    // Turns done on earlier days stay on the calendar.
    const gone=s.todos.find(t=>t.id===e.id);
    if(repeats(gone)&&Object.keys(gone.log).length)gone.ended=true;else s.todos=s.todos.filter(t=>t.id!==e.id);
    s.overlay=null;i.flash='tasks';
    toast(i,'Task deleted','deleteTodo() → todos');
  },
  teSave(i){
    const s=i.state,e=s.te,t=s.todos.find(t=>t.id===e.id);if(!t||!e.title.trim()||!teDirty(s)||taskTimeErr(e.time,e.from,e.to))return;
    const moved=e.day!==(t.day??null)||(e.day!=null&&e.repeat!==(t.repeat||'none'))||(repeats(t)&&(e.cat==='Bills')!==isBill(t));
    Object.assign(t,{amount:e.cat==='Bills'?parseAmount(e.amount):null,title:e.title.trim(),cat:e.cat,icon:e.icon||null,pri:e.pri,time:e.time??null,from:e.from??null,to:e.to??null,reminders:teRems(e),notes:e.notes.trim()});
    if(moved) setTaskRepeat(t,e.day,e.repeat);
    s.overlay=null;askForPush(i,t.reminders);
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
  (inst.state.custom||[]).forEach(registerEx);
  if(!inst.state.program) inst.state.program=defaultProgram(); // states saved before programs existed
  if(inst.state.screen==='progress') inst.state.screen='trainProgress'; // the Progress tab was removed
  { // states saved before bills were tasks
    const s=inst.state;
    if(s.bills) s.todos.push(...s.bills.filter(b=>!b.ended).map(({paid,...b})=>billTask({...b,log:paid||{}})));
    else if(!s.todos.some(isBill)&&!s.billsSeen) s.todos.push(...seedBills());
    s.todos.forEach(t=>{if(billRuns(t))t.day=nextUnpaid(t)});
    delete s.bills;s.billsSeen=true;s.events=s.events.filter(e=>e.title!=='Rent due');
  }
  if(inst.state.targets) for(const [id,t] of Object.entries(inst.state.targets)) if(EXM[id]) EXM[id].target=t; // saved target edits
  if(inst.state.rests) for(const [id,v] of Object.entries(inst.state.rests)) if(EXM[id]) EXM[id].rest=v/60; // saved rest times
  INST.push(inst);
  if(!restored&&FRAMES[key]&&FRAMES[key].boot) FRAMES[key].boot(inst);
  const motionMs=ms=>{
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    const sc=parseFloat(getComputedStyle(document.body).getPropertyValue('--motion-scale'))||1;
    return Math.round(ms*sc);
  };
  const closeAnimated=()=>{
    const wrap=el.querySelector('.ov-wrap');
    const dur=motionMs(150);
    if(wrap&&dur>0&&!(inst.state.backs&&inst.state.backs.length)){
      wrap.classList.remove('anim');
      wrap.classList.add('ov-exit');
      clearTimeout(inst.closeT);
      inst.closeT=setTimeout(()=>{A.close(inst);render(inst)},dur);
      return;
    }
    A.close(inst);render(inst);
  };
  el.addEventListener('click',e=>{
    if(inst.sortMenu&&!e.target.closest('.sort-dd')){inst.sortMenu=false;if(!e.target.closest('[data-a]')){render(inst);return}}
    const b=e.target.closest('[data-a]'); if(!b||b.disabled) return;
    const act=b.dataset.a, fn=A[act]; if(!fn) return;
    if(act==='slot'){ // tap an empty slot → new event at that time (snapped to 30 min)
      const r=b.getBoundingClientRect(), m=Math.floor(((e.clientY-r.top)/r.height*1440)/30)*30;
      A.slot(inst,b.dataset.x,m); render(inst); return;
    }
    // Keep accordion and switch DOM nodes alive so CSS transitions play smoothly.
    if(act==='toggleEx'&&inst.state.session){
      fn(inst,b.dataset.x,b.dataset.d);
      const openId=inst.state.session.open;
      el.querySelectorAll('.ex[data-ex]').forEach(card=>{
        const isOpen=card.dataset.ex===openId;
        card.classList.toggle('open',isOpen);
        const head=card.querySelector('.ex-head');
        if(head) head.setAttribute('aria-expanded',String(isOpen));
        const body=card.querySelector('.ex-body');
        if(body) body.inert=!isOpen;
      });
      if(window.onAppRender) window.onAppRender(inst);
      return;
    }
    if(act==='fail'&&inst.state.session){
      fn(inst,b.dataset.x,b.dataset.d);
      const on=Boolean(cur(inst.state)?.draft.failure);
      b.setAttribute('aria-checked',String(on));
      const sw=b.querySelector('.sw-t');
      if(sw) sw.classList.toggle('on',on);
      if(window.onAppRender) window.onAppRender(inst);
      return;
    }
    if(act==='close'){closeAnimated();return}
    if(act==='open'&&b.dataset.x==='addTodo') inst.focus='.js-title';
    if(act==='open'&&b.dataset.x==='event') inst.focus='.js-evtitle';
    fn(inst,b.dataset.x,b.dataset.d); render(inst);
  });
  el.addEventListener('input',e=>{
    const k=e.target.dataset.in; if(!k) return;
    const s=inst.state, v=e.target.value;
    if(k==='progEx'){if(EXM[v]){s.progEx=v;render(inst)}return}
    if(k.startsWith('ev.')){
      const f=s.ev, p=k.slice(3);
      const sync=()=>{const err=formErr(f),bad=!!err,b=el.querySelector('.js-evsave'),x=el.querySelector('.js-everr');if(b)b.disabled=!f.title.trim()||bad;if(x){x.hidden=!bad;x.textContent=err}};
      if(p==='title'){f.title=v;sync();return}
      if(p==='due'){const m=parseHM(v);if(m!=null){f.due=m;f.dueTouched=true;sync()}return}
      if(p==='amount'){f.amount=v;return}
      if(p==='start'||p==='end'){
        const m=parseHM(v); if(m==null) return;
        const len=Math.max(15,f.end-f.start); f[p]=m; // moving the start keeps the length
        if(p==='start'){f.end=Math.min(1439,m+len);const e2=el.querySelector('[data-in="ev.end"]');if(e2)e2.value=toHHMM(f.end)}
        sync();
        return;
      }
      if(p==='date'){if(v)f.day=offOf(v);return}
      if(p==='notes'){f.notes=v;return}
      return;
    }
    if(k==='nt.amount'){s.nt.amount=v;return}
    if(k.startsWith('nt.')) return;
    if(k.startsWith('te.')){
      const t=s.te,p=k.slice(3);
      if(p==='title'){t.title=v.replace(/\n/g,' ');if(t.title!==v)e.target.value=t.title;grow(e.target)}
      if(p==='notes') t.notes=v;
      if(p==='amount'){t.amount=v;const n=parseAmount(v),b=el.querySelector('.js-amt');if(b&&n!=null&&!turnDone(s.todos.find(x=>x.id===t.id),t.turn))b.textContent=money(n)}
      if(p==='cat') t.cat=v.trim()||null;
      if(!['due','time','from','to'].includes(p)) teSync(el,s);
      return;
    }
    if(k==='nx.name'){
      s.nx.name=v;const err=newExErr(s.nx),b=el.querySelector('.js-nxsave'),x=el.querySelector('.js-nxerr');
      if(b)b.disabled=!slugOf(v)||!!err;if(x){x.hidden=!err;x.textContent=err}
      return;
    }
    if(k==='title'){s.nt.title=v;const btn=el.querySelector('.js-add');if(btn)btn.disabled=!v.trim();return}
    if(k==='due'){s.nt.due=v;s.nt.dueTouched=true;return}
    if(k==='notes'){s.nt.notes=v;return}
    const it=cur(s); if(!it) return;
    const n=parseFloat(v); if(!isNaN(n)) it.draft[k]=n;
  });
  el.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.dataset.in==='title'){A.addTodo(inst);render(inst)}
    if(e.key==='Enter'&&e.target.dataset.in==='nx.name') e.target.blur();
    if(e.key==='Enter'&&e.target.dataset.in==='ev.title'){A.evSave(inst);render(inst)}
    if(e.key==='Enter'&&e.target.dataset.in==='te.title'){e.preventDefault();e.target.blur()}
    if(e.key==='Enter'&&e.target.dataset.in==='te.cat'){e.preventDefault();inst.state.te.customOpen=false;render(inst)}
    if(e.key==='Escape'&&inst.state.overlay&&inst.state.overlay!=='permission'){closeAnimated()}
  });
  el.addEventListener('change',e=>{
    if(e.target.dataset.in==='ev.date'||e.target.dataset.in==='due') render(inst);
    if(e.target.dataset.in==='te.due'){const v=e.target.value;inst.state.te.day=v?offOf(v):null;if(!v)inst.state.te.time=inst.state.te.from=inst.state.te.to=null;render(inst)}
    const tk=/^([tn][et])\.(time|from|to)$/.exec(e.target.dataset.in||'');
    if(tk){
      const t=inst.state[tk[1]],m=parseHM(e.target.value);
      if(m!=null){if(tk[2]==='from')t.to=Math.min(1439,m+Math.max(15,t.to-t.from));t[tk[2]]=m} // moving the start keeps the length
      render(inst);
    }
  });
  render(inst);
}
document.querySelectorAll('[data-frame]').forEach(mount);
DARK.addEventListener('change',()=>INST.forEach(render));
document.querySelectorAll('[data-reset]').forEach(b=>b.addEventListener('click',()=>{
  const inst=INST.find(i=>i.key===b.dataset.reset); inst.state=initState(inst.key); inst.keepScroll=false; inst.toast=null; inst.notif=null; inst.calAnchor=true;
  if(FRAMES[inst.key].boot) FRAMES[inst.key].boot(inst);
  render(inst);
}));
setInterval(()=>{for(const inst of INST){const s=inst.state;if(!s.session)continue;const t=fmtTime(Date.now()-s.session.startedAt);inst.el.querySelectorAll('.js-timer').forEach(n=>n.textContent=t)}},1000);
// Rest countdown: update in place, and redraw once when it ends or its "Rest done" note expires.
setInterval(()=>{for(const inst of INST){
  const s=inst.state;if(!s.rest||!s.session)continue;
  const left=restLeft(s.rest), phase=!restLive(s)?'gone':left<=0?'done':'on';
  if(phase==='on'){
    inst.el.querySelectorAll('.js-rest').forEach(n=>n.textContent=fmtTime(left*1000));
    inst.el.querySelectorAll('.js-restfill').forEach(n=>n.style.width=Math.min(100,(s.rest.endsAt-Date.now())/s.rest.total*100)+'%');
  }else if(inst.restPhase!==phase){
    if(phase==='done'&&inst.restPhase==='on'&&navigator.vibrate) navigator.vibrate([200,100,200]);
    if(phase==='gone') s.rest=null;
    if(!inst.el.contains(document.activeElement)||!/INPUT|TEXTAREA/.test(document.activeElement.tagName)) render(inst);
    else {inst.el.querySelectorAll('.js-rest').forEach(n=>n.textContent='0:00');continue}
  }
  inst.restPhase=phase;
}},250);
// The lock screen has no live parts, so redraw it.
setInterval(()=>{for(const inst of INST){const k=inst.locked&&lockHTML(inst.state);if(k&&k!==inst.lockKey){inst.lockKey=k;render(inst)}}},1000);
