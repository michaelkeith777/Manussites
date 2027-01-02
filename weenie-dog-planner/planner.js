const $=id=>document.getElementById(id), key='cozy-weenie-v1';
let date=new Date(), view='daily', data={version:1,days:{},weeks:{}}, blocked=false, timer;
const pad=n=>String(n).padStart(2,'0');
const stamp=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const shift=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const monday=d=>shift(d,-((d.getDay()+6)%7));
const fmt=(d,options={month:'short',day:'numeric',year:'numeric'})=>d.toLocaleDateString('en-US',options);
const blank=()=>({p1:'',p2:'',p3:'',notes:'',reminders:'',gratitude:'',mood:'',tasks:[],events:[]});
const isText=x=>typeof x==='string';
function parse(raw){
 const a=JSON.parse(raw), map=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const valid=k=>/^\d{4}-\d\d-\d\d$/.test(k)&&stamp(new Date(k+'T12:00'))===k;
 if(a?.version!==1||!map(a.days)||!map(a.weeks))throw Error();
 for(const [k,v] of Object.entries(a.weeks))if(!valid(k)||!isText(v))throw Error();
 for(const [k,d] of Object.entries(a.days)){
  if(!valid(k)||!map(d)||!Object.keys(blank()).every(f=>['tasks','events'].includes(f)?Array.isArray(d[f]):isText(d[f])))throw Error();
  if(!d.tasks.every(t=>isText(t?.text)&&typeof t.done==='boolean')||!d.events.every(e=>isText(e?.text)&&isText(e.time)&&/^$|^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)))throw Error();
 }return a;
}
try{const raw=localStorage.getItem(key);if(raw!==null)data=parse(raw)}catch{blocked=true;$('status').textContent='Cannot read saved plans. Changes are temporary — download a backup.'}
function save(){try{if(blocked)throw Error();localStorage.setItem(key,JSON.stringify(data));$('status').textContent='Saved in this browser ✓'}catch{$('status').textContent='Not saved — download a backup now.'}}
function go(d,v=view){if(d.getFullYear()<1000||d.getFullYear()>9999)return;date=d;view=v;render();window.scrollTo(0,0)}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>b.dataset.view==='today'?go(new Date(),'daily'):go(date,b.dataset.view));
$('jump').onchange=e=>{if(e.target.value)go(new Date(e.target.value+'T12:00'))};
function move(n){if(view!=='monthly')return go(shift(date,n*(view==='daily'?1:7)));const d=new Date(date.getFullYear(),date.getMonth()+n,1,12);d.setDate(Math.min(date.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));go(d)}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
function card(title,body,cls=''){return `<details open class="${cls}"><summary>${title}</summary>${body}</details>`}
function bind(el,obj,field){el.value=obj[field]||'';el.oninput=()=>{obj[field]=el.value;save()}}
function celebrate(all){clearTimeout(timer);$('cheer').innerHTML=pup('party')+(all?'Pawsome work! Time for a little treat.':'Another little win! ♥');timer=setTimeout(()=>$('cheer').replaceChildren(),2600)}
function daily(){
 const d=data.days[stamp(date)]??=blank();
 const note=(name,label,rows,cls)=>card(label,`<textarea id="${name}" aria-label="${label}" rows="${rows}"></textarea>`,cls);
 $('page').innerHTML=`<div class="daily"><div class="stack">${card('Today’s schedule','<div id="events"></div><button class="add" id="appointment">+ Add appointment</button>')}${card('Little to-dos','<small id="count"></small><progress id="progress" aria-label="Task progress"></progress><div id="tasks"></div><button class="add" id="task">+ Add task</button>')}${note('notes','Notes & Ideas',6)}<div class="nap">${pup('cozy')}</div></div><div class="stack">${card('My Top 3',[1,2,3].map(i=>`<div class="row">${i}. <input type="text" id="p${i}" aria-label="Priority ${i}"></div>`).join(''),'top')}${note('reminders','Little Reminders',3,'pink')}${card('How I’m Feeling','<select id="mood" aria-label="Mood"><option value="">Choose a mood…</option><option>🐶 Playful</option><option>🐾 Peaceful</option><option>🦴 Excited</option><option>💤 Sleepy</option><option>♡ Need a cuddle</option></select>')}${note('gratitude','A Little Gratitude',3)}</div></div>`;
 for(const field of Object.keys(blank()))if(isText(d[field]))bind($(field),d,field);
 const progress=()=>{const done=d.tasks.filter(t=>t.done).length;$('count').textContent=`${done} of ${d.tasks.length} done`;$('progress').max=d.tasks.length||1;$('progress').value=done;return done===d.tasks.length};
 function list(name){const tasks=name==='tasks',label=tasks?'task':'appointment',box=$(name);box.replaceChildren();
 d[name].forEach((item,i)=>{const row=document.createElement('div');row.className='row';row.innerHTML=`<input type="${tasks?'checkbox':'time'}" aria-label="${tasks?'Complete task':'Time for appointment'} ${i+1}"><input type="text" aria-label="${label} ${i+1}" placeholder="${tasks?'To do':'Appointment'}"><button aria-label="Remove ${label} ${i+1}">×</button>`;
 const [first,text,remove]=row.children;bind(text,item,'text');
 if(tasks){first.checked=item.done;first.onchange=()=>{item.done=first.checked;save();const all=progress();if(item.done)celebrate(all)}}else bind(first,item,'time');
 remove.onclick=()=>{if(item.text&&!confirm(`Remove this ${label}?`))return;d[name].splice(i,1);save();list(name)};box.append(row)});
 $(label).onclick=()=>{d[name].push(tasks?{text:'',done:false}:{text:'',time:''});save();list(name);box.lastChild.children[1].focus()};progress()}
 list('tasks');list('events');
}
function overview(){
 const month=view==='monthly',first=month?new Date(date.getFullYear(),date.getMonth(),1,12):monday(date),wk=stamp(first);
 $('page').innerHTML=month?'<div class="calendar" id="grid"></div><p><small>● Plans &nbsp; ✓ All tasks done &nbsp; ♡ Notes or priorities · Tap a date to open it.</small></p>':card('Weekly goals','<textarea id="goals" rows="3" aria-label="Weekly goals"></textarea>','pink')+'<div class="week" id="grid"></div>';
 const grid=$('grid');if(month){for(const day of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){const el=document.createElement('b');el.textContent=day;grid.append(el)}}else bind($('goals'),data.weeks,wk);
 const length=month?new Date(date.getFullYear(),date.getMonth()+1,0).getDate():7;
 for(let i=0;i<length;i++){
 const day=shift(first,i),k=stamp(day),d=data.days[k]||blank(),b=document.createElement('button');
 b.className=(month?'cell':'day')+(k===stamp(date)?' selected':'')+(k===stamp(new Date())?' current':'');
 if(month&&!i)b.style.gridColumnStart=(first.getDay()+6)%7+1;
 const done=d.tasks.filter(t=>t.done).length, priorities=[d.p1,d.p2,d.p3].filter(Boolean),notes=[d.reminders,d.notes,d.gratitude,d.mood].filter(Boolean);
 const lines=[...d.events.slice().sort((a,b)=>a.time.localeCompare(b.time)).map(e=>`${e.time} ${e.text}`),...priorities.map(p=>'♥ '+p),...(d.tasks.length?[`${done}/${d.tasks.length} tasks done`]:[]),...d.tasks.map(t=>(t.done?'✓ ':'○ ')+t.text),...notes];
 const marks=(d.events.length||done<d.tasks.length?'●':'')+(done&&done===d.tasks.length?'✓':'')+(priorities.length||notes.length?'♡':'');
 const label=fmt(day,{weekday:'short',month:'short',day:'numeric'});b.innerHTML='<b></b>';b.firstChild.textContent=month?day.getDate():label;
 if(month){const m=document.createElement('span');m.className='marks';m.textContent=marks;b.append(m);for(const line of lines.slice(0,2)){const el=document.createElement('small');el.textContent=line;b.append(el)}}else b.append(lines.join('\n')||'Open day →');
 b.setAttribute('aria-label',label+' '+lines.join(', '));b.onclick=()=>go(day,'daily');grid.append(b);
 }
}
function render(){
 const [title,saying]={daily:['Today’s Little Adventures','One paw at a time.'],weekly:['A Week of Little Wins','Long dog, short to-do list.'],monthly:['A Month of Possibilities','Dream big, little paws.']}[view];
 $('title').textContent=title;$('saying').textContent=saying;$('art').innerHTML=pup(view);$('jump').value=stamp(date);
 $('date').textContent=view==='monthly'?fmt(date,{month:'long',year:'numeric'}):view==='weekly'?fmt(monday(date))+' – '+fmt(shift(monday(date),6)):fmt(date,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
 if(view==='daily')daily();else overview();
}
$('backup').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download=`cozy-planner-${stamp(new Date())}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
$('restore').onclick=()=>$('file').click();$('file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;let restored;try{restored=parse(await file.text())}catch{return alert('That file is not a valid Cozy Weenie Planner backup. Nothing changed.')}
 if(!confirm('Replace all current plans with this backup? Download your current plans first if you want to keep them.'))return;
 try{localStorage.setItem(key,JSON.stringify(restored))}catch{return alert('Browser storage unavailable or full. Nothing changed.')}
 blocked=false;data=restored;render();$('status').textContent='Backup restored ✓';
};
$('logo').innerHTML=pup('logo');render();