"use strict";
const main = document.querySelector("main");
const sections = { home:"Overview", study:"Self-study", research:"Research", library:"Library", log:"Study log", quiz:"Practice" };
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const unique = values => [...new Set(values)];
const key = "physics-atlas-study-v1";
let state = { completed:[], sessions:[], attempts:[] };
function validated(data) {
  const list = (name, check) => Array.isArray(data?.[name]) && data[name].every(check);
  const dated = item => item && typeof item.id === "string" && typeof item.date === "string" && Number.isFinite(Date.parse(item.date));
  if (!list("completed", id => lessons.some(l => l.id === id)) ||
      !list("sessions", s => dated(s) && typeof s.note === "string" && typeof s.topic === "string" && Number.isInteger(s.minutes) && s.minutes > 0 && s.minutes <= 1440) ||
      !list("attempts", a => dated(a) && typeof a.topic === "string" && Number.isInteger(a.score) && Number.isInteger(a.total) && a.score >= 0 && a.total >= 1 && a.score <= a.total)) throw Error("Invalid study backup");
  return data;
}
function loadState(){try { const raw=localStorage.getItem(key); if(raw) state=validated(JSON.parse(raw)); }catch{toast("Saved progress could not be loaded in this browser.");}}
let timer;
function toast(msg){const n=document.querySelector("#notice");n.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>n.textContent="",4000);}
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{toast("Browser storage is unavailable. Export a backup to keep this session.");return false;}}
const opts = values => values.map(v=>`<option>${esc(v)}</option>`).join("");
const title = (section,heading,copy) => `<div class="intro"><div class="eyebrow">${section}</div><h1>${heading}</h1><p>${copy}</p></div>`;
const lessonLink = l => "#lesson/"+encodeURIComponent(l.id);
const lessonCard = l => `<a class="card" href="${lessonLink(l)}"><span class="pill">${esc(l.field)}</span><h3>${esc(l.title)}</h3><p>${esc(l.summary)}</p><span class="meta">${state.completed.includes(l.id)?"✓ Completed":esc(l.era)}</span></a>`;
const paths=[
  {name:"Start with the basics",desc:"Build the tools to measure, compare, and describe the physical world.",mark:"Foundations"},
  {name:"Explore the quantum world",desc:"Follow light, matter, and measurement down to the smallest scales.",mark:"Quantum physics"},
  {name:"Trace the history",desc:"Explore how experiments changed our picture of nature over the centuries.",mark:"Historical timeline"}
];
function home(){
  const next=lessons.find(l=>!state.completed.includes(l.id)) || lessons[0];
  const quantum=lessons.find(l=>/quantum/i.test(l.field))||next;
  main.innerHTML=`<section class="hero"><div class="heroCopy"><div class="eyebrow">Independent study guide</div><h1>An atlas of<br><i>physics.</i></h1><p>Start with everyday measurements. Work your way to the quantum world.</p><a class="btn lime" href="${lessonLink(next)}">${state.completed.length?"Continue studying":"Begin studying"}</a></div><figure class="chart"><canvas id="wave" aria-label="Perspective illustration of a localized wave packet"></canvas><figcaption class="caption">Localized wave packet</figcaption></figure></section>
  <div class="sectionHead"><div><div class="eyebrow">Self-study</div><h2>Learning paths</h2></div><a href="#study">View curriculum</a></div>
  <div class="grid">${paths.map((p,i)=>`<a class="card" href="${["#study",lessonLink(quantum),"#timeline"][i]}"><div class="art ${["a","b","c"][i]}"><canvas aria-hidden="true"></canvas></div><span class="pill">${p.mark}</span><h3>${p.name}</h3><p>${p.desc}</p></a>`).join("")}</div>
  <div class="sectionHead"><div><div class="eyebrow">Research notebook</div><h2>Modern discoveries</h2></div><a href="#research">Explore research</a></div><div class="grid">${[...milestones].sort((a,b)=>b.year-a.year).slice(0,3).map(discovery).join("")}</div>`;
  window.drawWave?.(); document.querySelectorAll(".art canvas").forEach(drawDiagram);
}
function drawDiagram(canvas,index){
  const w=480,h=140;canvas.width=w*2;canvas.height=h*2;const c=canvas.getContext("2d");c.scale(2,2);c.strokeStyle=["#456c4d","#446b86","#947043"][index];c.lineWidth=1.25;
  function line(points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
  if(index===0){for(let i=0;i<8;i++){const x=180+i*24,y=111-(i-2)**2*1.7;line([[218,-17],[x,y]]);c.beginPath();c.arc(x,y,6,0,2*Math.PI);c.fillStyle="#5c8063";c.fill();}}
  if(index===1){for(let j=0;j<9;j++){line(Array.from({length:240},(_,i)=>[i*2,75+Math.cos(i/10+j*.19)*Math.exp(-((i-120)**2)/2800)*(31+j*2)+j*1.5]));}}
  if(index===2){for(let i=0;i<5;i++){c.beginPath();c.ellipse(240,70,25+i*24,18+i*12,-.32,0,2*Math.PI);c.stroke();const a=i*1.82;c.beginPath();const x=(25+i*24)*Math.cos(a),y=(18+i*12)*Math.sin(a);c.arc(240+x*Math.cos(-.32)-y*Math.sin(-.32),70+x*Math.sin(-.32)+y*Math.cos(-.32),4,0,Math.PI*2);c.fillStyle="#876238";c.fill();}c.beginPath();c.arc(240,70,8,0,2*Math.PI);c.fill();}
}
function study(timeline){
 main.innerHTML=title("Self-study","The curriculum",timeline?"Follow the ideas in historical order. Dates mark landmarks in each concept’s development.":"Study in prerequisite order, or choose a field to explore.")+`<div class="tabs"><a class="tab ${!timeline?"active":""}" href="#study">Guided path</a><a class="tab ${timeline?"active":""}" href="#timeline">Historical timeline</a></div><div class="filter"><label>Field<select id="field">${opts(["All fields",...unique(lessons.map(l=>l.field))])}</select></label><label>Search lessons<input type="search" id="query" placeholder="Title or concept"></label></div><p class="meta" id="count"></p><div id="results"></div>`;
 const list=timeline?[...lessons].sort((a,b)=>a.year-b.year):lessons;
 function filter(){const f=document.querySelector("#field").value,q=document.querySelector("#query").value.toLowerCase().trim();
 const matches=list.filter(l=>(f==="All fields"||l.field===f)&&[l.title,l.summary,l.field,l.era].join(" ").toLowerCase().includes(q));document.querySelector("#count").textContent=matches.length+" lessons";
 const results=document.querySelector("#results");results.className=timeline?"":"grid";results.innerHTML=matches.length?matches.map(l=>timeline?`<div class="entry"><span class="meta">${esc(l.era)}</span><h3><a href="${lessonLink(l)}">${esc(l.title)}</a></h3><p>${esc(l.summary)}</p></div>`:lessonCard(l)).join(""):'<p class="empty">No matching lessons. Try another field or search term.</p>';}
 document.querySelector("#field").onchange=filter;document.querySelector("#query").oninput=filter;filter();
}
function lesson(id){
 const i=lessons.findIndex(l=>l.id===id);if(i<0){study(false);return;}const l=lessons[i];
 main.innerHTML=`<div class="reader"><a href="#study">All lessons</a><article class="panel"><div class="eyebrow">${esc(l.field)} · Lesson ${i+1}</div><h1>${esc(l.title)}</h1><p class="lede">${esc(l.summary)}</p><p class="details">${esc(l.body)}</p><div class="worked"><h3>Worked example</h3><p class="details">${esc(l.example)}</p></div><p class="meta">${esc(l.era)}</p><div class="actions"><button id="complete">${state.completed.includes(id)?"Mark incomplete":"Mark complete"}</button>${lessons[i+1]?`<a class="btn secondary" href="${lessonLink(lessons[i+1])}">Next lesson</a>`:'<a href="#quiz">Try a quiz</a>'}</div></article></div>`;
 document.querySelector("#complete").onclick=e=>{const done=state.completed.includes(id);state.completed=done?state.completed.filter(k=>k!==id):[...state.completed,id];if(save())toast(done?"Lesson marked incomplete.":"Lesson completed.");e.target.textContent=done?"Mark complete":"Mark incomplete";};
}
const discovery=m=>`<article class="card"><span class="pill">${esc(m.year)} · ${esc(m.field)}</span><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p><a href="${esc(m.url)}">Read source</a></article>`;
function research(feed){
 main.innerHTML=title("Emerging studies","The research notebook","Explore discoveries since 2000 and follow new papers across physics, with an emphasis on quantum research.")+`<div class="tabs"><a class="tab ${!feed?"active":""}" href="#research">Discoveries</a><a class="tab ${feed?"active":""}" href="#papers">Research feed</a></div><section id="records"></section>`;
 const box=document.querySelector("#records");
 if(!feed){filterCollection(box,[...milestones].sort((a,b)=>b.year-a.year),"field","Field",discovery);return;}
 box.innerHTML='<p>Loading the research feed…</p>';
 function show(data){box.innerHTML=`<p>arXiv preprints may change before peer review. Feed snapshot · ${esc(data.updated||"Awaiting refresh")}</p><div id="papers"></div>`;filterCollection(box.querySelector("#papers"),data.items,"field","Field",p=>`<article class="card"><span class="pill">${esc(p.field)}</span><h3>${esc(p.title)}</h3><span class="meta">${esc(p.date)}</span><a href="${esc(p.url)}">Read abstract</a></article>`);}
 if(location.protocol==="file:" && window.feedSnapshot){show(window.feedSnapshot);return;}
 fetch("./feed.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(show).catch(()=>{if(window.feedSnapshot){show(window.feedSnapshot);return;}box.innerHTML='<p class="empty">The feed could not load. <a href="https://arxiv.org/list/quant-ph/recent">Browse quantum research on arXiv</a>.</p>';});
}
function filterCollection(box,items,property,label,card){
 box.innerHTML=`<div class="filter"><label>${label}<select>${opts(["All",...unique(items.map(i=>i[property]))])}</select></label></div><div class="grid"></div>`;const select=box.querySelector("select"),grid=box.querySelector(".grid");
 function show(){grid.innerHTML=items.filter(i=>select.value==="All"||i[property]===select.value).map(card).join("")||'<p class="empty">No entries are available yet.</p>';}select.onchange=show;show();
}
function library(){
 main.innerHTML=title("Recommendations","The reading room","Find a book, video, or course for your next study session.")+'<section id="shelf"></section>';
 filterCollection(document.querySelector("#shelf"),resources,"type","Format",r=>`<article class="card"><span class="pill">${esc(r.type)} · ${esc(r.field)}</span><h3>${esc(r.title)}</h3><strong>${esc(r.author)}</strong><p>${esc(r.body)}</p><a href="${esc(r.url)}">Open resource</a></article>`);
}
function today(){const now=new Date();return new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);}
function newId(){return crypto.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);}
function log(){
 const pct=Math.round(state.completed.length/lessons.length*100);
 main.innerHTML=title("Personal notebook","Your study log","Record what clicked, what needs another look, and how long you spent studying.")+`<div class="panel"><div class="stats"><div><strong>${state.completed.length} / ${lessons.length}</strong>Lessons completed</div><div><strong>${state.sessions.reduce((sum,s)=>sum+s.minutes,0)}</strong>Minutes logged</div><div><strong>${state.attempts.length}</strong>Quizzes taken</div></div><div class="track" aria-label="${pct}% of lessons complete"><span style="width:${pct}%"></span></div></div>
 <form class="panel logform" id="session"><h2>Log a session</h2><label>Topic<input name="topic" required maxlength="160" placeholder="What did you study?"></label><div class="row"><label>Date<input name="date" type="date" value="${today()}" max="${today()}" required></label><label>Minutes<input name="minutes" type="number" min="1" max="1440" required></label></div><label>Notes<textarea name="note" rows="3" maxlength="10000" placeholder="An insight, a question, or your next step"></textarea></label><div><button>Save session</button></div></form>
 <div class="sectionHead"><h2>Study history</h2></div><div id="history"></div><div class="panel"><h3>Take your progress with you</h3><p>Progress lives in this browser. Export a backup and import it on another device to combine your records.</p><div class="actions"><button id="export">Export progress</button><button class="secondary" id="import">Import backup</button><input id="backup" hidden type="file" accept="application/json,.json"></div></div>`;
 const entries=[...state.sessions.map(s=>({...s,kind:"Study session"})),...state.attempts.map(s=>({...s,kind:"Quiz"}))].sort((a,b)=>b.date.localeCompare(a.date));
 document.querySelector("#history").innerHTML=entries.map(s=>`<div class="entry"><span class="meta">${esc(s.date.slice(0,10))} · ${s.kind}</span><h3>${esc(s.topic)}</h3><p>${s.kind==="Quiz"?s.score+" / "+s.total+" correct":s.minutes+" minutes"}</p><p class="details">${esc(s.note)}</p></div>`).join("")||'<p class="empty">Your sessions and quiz results will appear here.</p>';
 document.querySelector("#session").onsubmit=e=>{e.preventDefault();const d=new FormData(e.target),topic=d.get("topic").trim();if(!topic){toast("Enter a study topic.");return;}state.sessions.unshift({id:newId(),topic,date:d.get("date"),minutes:Number(d.get("minutes")),note:d.get("note").trim()});const ok=save();log();if(ok)toast("Study session saved.");};
 document.querySelector("#export").onclick=()=>{const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));a.href=url;a.download="physics-atlas-progress-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const backup=document.querySelector("#backup");document.querySelector("#import").onclick=()=>backup.click();
 backup.onchange=async()=>{try{const data=validated(JSON.parse(await backup.files[0].text()));state.completed=unique([...state.completed,...data.completed]);for(const k of ["sessions","attempts"]){const ids=new Set(state[k].map(x=>x.id));for(const item of data[k])if(!ids.has(item.id)){ids.add(item.id);state[k].push(item);}}const ok=save();log();if(ok)toast("Progress imported.");}catch{toast("Choose a valid Physics Atlas progress backup.");backup.value="";}};
}
function quiz(){
 main.innerHTML=title("Knowledge checks","Practice lab","Try up to five questions at a time. Each answer includes an explanation, and finished quizzes appear in your study log.")+`<div class="panel"><h2>Choose a practice set</h2><div class="filter"><label>Topic<select id="topic">${opts(["All fields","Completed lessons",...unique(lessons.map(l=>l.field))])}</select></label><button id="start">Start quiz</button></div><p class="muted" id="quizCount"></p></div>`;
 const topic=document.querySelector("#topic"),pool=()=>lessons.filter(l=>topic.value==="All fields"||l.field===topic.value||(topic.value==="Completed lessons"&&state.completed.includes(l.id)));
 function count(){const n=pool().length;document.querySelector("#quizCount").textContent=n?Math.min(n,5)+" questions in this session":"Complete a lesson to practice it here.";document.querySelector("#start").disabled=!n;}
 topic.onchange=count;count();
 document.querySelector("#start").onclick=()=>{const list=pool(),name=topic.value;for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}runQuiz(list.slice(0,5),name);};
}
function runQuiz(list,topic){
 let index=0,score=0;const missed=[];
 function finish(){state.attempts.unshift({id:newId(),topic,date:new Date().toISOString(),score,total:list.length});save();main.innerHTML=title("Practice complete","Your results",`You answered ${score} of ${list.length} questions correctly.`)+`<div class="panel"><h2>${missed.length?"Lessons to revisit":"Set complete"}</h2>${missed.length?missed.map(l=>`<p><a href="${lessonLink(l)}">${esc(l.title)}</a></p>`).join(""):"<p>Choose another field or revisit your study history.</p>"}<div class="actions"><button id="again">Practice again</button><a class="btn secondary" href="#log">Study log</a></div></div>`;document.querySelector("#again").onclick=quiz;}
 function ask(){const l=list[index];main.innerHTML=`<div class="reader"><div class="eyebrow">Practice · ${esc(topic)}</div><div class="panel"><span class="meta">Question ${index+1} of ${list.length}</span><h2>${esc(l.question)}</h2><div class="choices">${l.choices.map(c=>`<button>${esc(c)}</button>`).join("")}</div><div id="feedback" aria-live="polite"></div></div></div>`;
 const buttons=[...document.querySelectorAll(".choices button")];buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(x=>x.disabled=true);buttons[l.answer].classList.add("right");if(i===l.answer)score++;else{b.classList.add("wrong");missed.push(l);}document.querySelector("#feedback").innerHTML=`<strong>${i===l.answer?"Correct.":"Correct answer: "+esc(l.choices[l.answer])}</strong><p>${esc(l.explanation)}</p><button id="next">${index+1===list.length?"See results":"Next question"}</button>`;document.querySelector("#next").onclick=()=>{index++;if(index===list.length)finish();else ask();};});}
 ask();
}
function route(){
 const [page="home",id]=location.hash.slice(1).split("/");const active=({lesson:"study",timeline:"study",papers:"research"})[page]||page||"home";
 document.querySelector("nav").innerHTML=Object.entries(sections).map(([key,name])=>`<a href="#${key}" ${key===active?'aria-current="page"':""}>${name}</a>`).join("");
 document.title=(sections[active]||"Overview")+" · Physics Atlas";
 switch(page){case "study":case "timeline":study(page==="timeline");break;case "lesson":lesson(decodeURIComponent(id||""));break;case "research":case "papers":research(page==="papers");break;case "library":library();break;case "log":log();break;case "quiz":quiz();break;default:home();}
 window.scrollTo(0,0);
}
window.addEventListener("storage",e=>{if(e.key===key){loadState();if(location.hash==="#log")log();}});
window.addEventListener("hashchange",()=>{route();main.focus({preventScroll:true});});
loadState();route();
