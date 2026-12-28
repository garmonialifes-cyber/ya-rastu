let st=initialState();
const personal=Boolean(st.goals);
try{Object.assign(st,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const fromLink=new URLSearchParams(location.search).get('imya');
if(fromLink&&!st.name){st.name=fromLink.slice(0,30);save()}
const $=s=>document.querySelector(s);
const nb=s=>s.replace(/(^|[\s(«])(а|в|и|к|о|с|у|я|во|да|до|же|за|из|на|не|ни|но|об|от|по|со|то|без|для|над|под|при|что|как)\s+/gi,'$1$2\u00a0').replace(/(^|[\s(«\u00a0])(а|в|и|к|о|с|у|я|во|до|за|из|на|не|по|со|то|что|как)\s+/gi,'$1$2\u00a0');
const esc=t=>String(t).replace(/[&<>"']/g,ch=>'&#'+ch.charCodeAt(0)+';');
const skillText=id=>{const[k,i]=id.split('.'),a=AREAS.find(x=>x.id===k);return a.ic+' '+nb(a.s[i])};
const val=(a,i)=>st.skills[a.id+'.'+i]||0;
const count=a=>{let l=0,c=0;a.s.forEach((_,i)=>{const v=val(a,i);if(v===1)l++;if(v===2)c++});return{l,c,n:a.s.length}};

const smallScreen=matchMedia('(max-width: 939px)');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const sticker=a=>`<img src="assets/${a.id}.webp" alt="">`;
const point=(r,d)=>[r*Math.cos(d*Math.PI/180),r*Math.sin(d*Math.PI/180)];
const pt=(r,d)=>point(r,d).map(x=>x.toFixed(2)).join(' ');
function slice(inner,outer,start,end){
  return `M${pt(inner,start)} L${pt(outer,start)}
    A${outer} ${outer} 0 0 1 ${pt(outer,end)} L${pt(inner,end)}
    A${inner} ${inner} 0 0 0 ${pt(inner,start)}Z`;
}

function drawWheel(){
  const step=360/AREAS.length, hub=50, edge=129;
  let total=0;
  const pieces=AREAS.map((a,i)=>{
    const {l,c,n}=count(a);
    total+=c;
    const start=-90+i*step,end=start+step,active=st.tab===a.id;
    if(active)$('.key').style.setProperty('--sector',a.c);
    const arc=(r1,r2)=>slice(r1,r2,start,end);
    const radius=k=>hub+(edge-hub)*k/n;
    const [x,y]=point(159,start+step/2);
    return `<g class="sector" tabindex="0" role="button" data-a="${a.id}" aria-pressed="${active}"
       aria-label="${a.t}, умею ${c} из ${n}, учусь ${l}" fill="${a.c}">
      <path d="${arc(hub,edge)}" opacity=".21"/>
      ${l?`<path d="${arc(radius(c),radius(c+l))}" opacity=".56"/>`:''}
      ${c?`<path d="${arc(hub,radius(c))}"/>`:''}
      <path class="rim" d="${arc(edge,194)}" fill-opacity=".83"/>
      <path class="frame" d="${arc(hub,194)}" fill="transparent" stroke="white" stroke-width="3" stroke-linejoin="round"/>
      ${active?`<path d="${arc(197,202)}" stroke="${a.c}" stroke-linejoin="round"/>`:''}
      <image x="${x-26}" y="${y-26}" width="52" height="52" href="assets/${a.id}.webp"/>
    </g>`;
  });
  const rings=[.2,.4,.6,.8,1].map(k=>`<circle r="${hub+(edge-hub)*k}" stroke="white" stroke-width="1.6" fill="none" opacity=".9"/>`);
  $('#wheel').innerHTML=pieces.join('')+`<g pointer-events="none" text-anchor="middle">
    ${rings.join('')}<circle r="52" fill="#fff"/>
    <text y="7" font-size="42" font-weight="1000" fill="#5823ac">${total}</text>
    <text y="28" font-size="17" font-weight="900" fill="#655084">умею</text>
  </g>`;
}

function drawLegend(){
  $('#legend').innerHTML=AREAS.map(a=>{
    const {c,n}=count(a);
    return `<button type="button" class="tab" style="--c:${a.c}" data-a="${a.id}" aria-pressed="${st.tab===a.id}">
      ${sticker(a)}<span>${a.t}<small>${c===n?'🏆 ':''}умею ${c} из ${n}</small></span></button>`;
  }).join('');
}

function winText(a){
  if(!personal)return '🎉 Сфера закрашена! Все умения твои!';
  return '🎉 Сфера закрашена! '+(st.rewards[a.id]?'Моя награда — '+st.rewards[a.id]:'Пора выбрать награду.');
}
function skillRow(a,s,i){
  const id=a.id+'.'+i, v=val(a,i);
  return `<li class="skill">
    <span class="number" aria-hidden="true">${i+1}</span><span>${nb(s)}</span>
    <div class="marks">
      <button type="button" class="mark learn" data-id="${id}" data-v="1" aria-pressed="${v===1}" aria-label="Учусь: ${s}">🌱 Учусь</button>
      <button type="button" class="mark can" data-id="${id}" data-v="2" aria-pressed="${v===2}" aria-label="Умею: ${s}">✓ Умею</button>
    </div></li>`;
}
function drawAreas(){
  $('#areas').innerHTML=AREAS.map(a=>{
    const {c,n}=count(a);
    return `<div class="area${st.tab===a.id?' on':''}" style="--c:${a.c}">
      <div class="area-head">
        ${sticker(a)}
        <div class="progress">
          <div class="row"><h2 tabindex="-1">${a.t}</h2><strong>${c} из ${n}</strong></div>
          <div class="track"><div style="width:${100*c/n}%"></div></div>
        </div>
      </div>
      <p class="hint">Нажми «Учусь» или «Умею». Ещё раз — чтобы убрать.</p>
      <ol>${a.s.map((s,i)=>skillRow(a,s,i)).join('')}</ol>
      ${c===n?`<p class="win">${esc(winText(a))}</p>`:''}
      ${personal?`<label class="reward">🎁 Моя награда за эту сферу<input data-reward="${a.id}" maxlength="80" autocomplete="off" placeholder="Придумайте вместе с мамой" value="${esc(st.rewards[a.id]||'')}"></label>`:''}
    </div>`;
  }).join('')+'<a class="back" href="#chart">↑ К колесу</a>';
}

function drawSummary(){
  if(personal)drawGoals();
  const now=[];
  AREAS.forEach(a=>a.s.forEach((s,i)=>{
    if(val(a,i)!==1)return;
    const id=a.id+'.'+i,on=personal&&st.goals.some(g=>g.id===id);
    const choose=personal?`<button type="button" class="pickg" data-goal="${id}" aria-pressed="${on}"${!on&&st.goals.length>1?' disabled':''}>${on?'✓ цель':'в цели'}</button>`:'';
    now.push(`<li><span>${a.ic}</span><span>${nb(s)}</span>${choose}</li>`);
  }));
  $('#now').innerHTML=now.join('')||`<li>${nb('Пока пусто. Нажми «учусь» у того, что хочешь освоить.')}</li>`;
  if(!Object.keys(st.skills).length){
    $('#weak').innerHTML=`<p>${nb('Сначала отметь, что уже умеешь, и здесь появится подсказка.')}</p>`;
    return;
  }
  const low=AREAS.map(a=>{
    const {l,c,n}=count(a);
    return {a,p:(c+l/2)/n,left:n-c};
  }).filter(x=>x.left).sort((x,y)=>x.p-y.p).slice(0,2);
  $('#weak').innerHTML=low.map(({a})=>`<button type="button" style="--c:${a.c}" data-a="${a.id}">${sticker(a)} ${a.t}</button>`).join('')||'<p>🌟 Всё колесо закрашено. Ты умница!</p>';
}

function drawGoals(){
  $('#goals').innerHTML=st.goals.map(g=>`<div class="goal">
    <div class="row"><span>${skillText(g.id)}<br><small>${g.done.length===30?'🏆 ':''}отмечено ${g.done.length} из 30</small></span>
      <button type="button" class="del" data-del="${g.id}">убрать</button></div>
    <div class="days">${Array.from({length:30},(_,i)=>`<button type="button" class="day" data-g="${g.id}" data-d="${i+1}" aria-label="День ${i+1}, ${skillText(g.id)}" aria-pressed="${g.done.includes(i+1)}">${i+1}</button>`).join('')}</div>
  </div>`).join('')||`<p>${nb('Отметь умение словом «учусь», а потом нажми «в цели» в списке ниже.')}</p>`;
}

const hobbyIcons=['💃','🏊‍♀️','🏐','🎭','🎤','🎹','🎨','🏺','🧵','🧁','♟️','💻','🤖','🎬','📚','📔','🌿','🐾'];
if(personal)hobbyIcons.unshift('🤸‍♀️','⛸️','✂️');
else hobbyIcons.splice(1,0,'🤸‍♀️');
function drawHobbies(){
  $('#hobbies').innerHTML=HOBBIES.map((h,i)=>{
    const v=st.hobbies[h]||0;
    return `<button type="button" class="chip" data-h="${h}" data-v="${v}" aria-label="${h}: ${['не отмечено','хочу попробовать','люблю'][v]}">${v===2?'♥':v===1?'★':hobbyIcons[i]} ${h}</button>`;
  }).join('');
}

function title(){
  const name=st.name.trim();
  $('#title').textContent=name?`${name}, ты умничка!`:'Я умничка';
  $('.hero').classList.toggle('named',Boolean(name));
}
function render(){
  drawWheel();drawLegend();drawAreas();drawSummary();drawHobbies();title();
  $('#name').value=st.name;
}
function pick(id,go){
  st.tab=id;save();drawWheel();drawLegend();drawAreas();
  $('.area.on h2').focus({preventScroll:true});
  if(go||smallScreen.matches||$('#areas').getBoundingClientRect().top<0)
    $('#areas').scrollIntoView({block:'start'});
}

let dismiss;
function celebrate(target,message,grand=false){
  clearTimeout(dismiss);
  const note=$('#cheer');
  note.textContent=message;
  dismiss=setTimeout(()=>note.textContent='',grand?3400:1600);
  if(reduce.matches||!target.animate)return;
  target.animate([{transform:'scale(.94)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],360);
  const box=target.getBoundingClientRect();
  const party=document.createElement('div');
  party.className='confetti';
  party.setAttribute('aria-hidden','true');
  document.body.append(party);
  const colors=['#ffa113','#ff3890','#7947ff','#13d2ad','#40a9ff','#ffd340'];
  for(let i=0;i<(grand?88:23);i++){
    const p=document.createElement('i');
    party.append(p);
    p.style.left=(grand?Math.random()*innerWidth:box.left+box.width/2)+'px';
    p.style.top=(grand?-20:box.top+box.height/2)+'px';
    p.style.background=colors[i%colors.length];
    const dx=(Math.random()-.5)*(grand?330:230);
    const dy=grand?innerHeight+50:75+Math.random()*95;
    const peak=grand?dy*.32:-40-Math.random()*100;
    p.animate([
      {transform:'translate(0,0)'},
      {transform:`translate(${dx*.6}px,${peak}px) rotate(175deg)`,offset:.39,opacity:1},
      {transform:`translate(${dx}px,${dy}px) rotate(440deg)`,opacity:0}
    ],{duration:(grand?1400:730)+Math.random()*350,delay:Math.random()*(grand?600:100),fill:'both'});
  }
  setTimeout(()=>party.remove(),grand?2500:1250);
}

function markSkill(button){
  const {id,v}=button.dataset;
  const remove=st.skills[id]===+v;
  if(remove)delete st.skills[id];else st.skills[id]=+v;
  save();drawWheel();drawLegend();drawAreas();drawSummary();
  const next=$(`.mark[data-id="${id}"][data-v="${v}"]`);
  next.focus({preventScroll:true});
  if(!remove&&v==='2'){
    const area=AREAS.find(a=>a.id===st.tab);
    const {c,n}=count(area);
    const full=c===n;
    celebrate(next,full?'🏆 '+area.t+' — '+c+' из '+n+'!':'⭐ Ещё одно умение!',full);
  }
}

function toggleGoal(id){
  const i=st.goals.findIndex(g=>g.id===id);
  if(i>=0){
    if(st.goals[i].done.length&&!confirm('Убрать цель и её кружки?'))return;
    st.goals.splice(i,1);
  }else if(st.goals.length<2)st.goals.push({id,done:[]});
  save();drawSummary();
  $(`.pickg[data-goal="${id}"]`).focus();
}
function toggleDay(day){
  const {g,d}=day.dataset,goal=st.goals.find(x=>x.id===g),n=+d;
  const add=!goal.done.includes(n);
  goal.done=add?[...goal.done,n]:goal.done.filter(x=>x!==n);
  save();drawGoals();
  const next=$(`.day[data-g="${g}"][data-d="${d}"]`);
  next.focus({preventScroll:true});
  if(add){
    const full=goal.done.length===30;
    celebrate(next,full?'🏆 Все 30 кружков закрашены!':`🎉 Уже ${goal.done.length} из 30!`,full);
  }
}

document.addEventListener('input',e=>{
  const r=e.target.dataset.reward;
  if(!r)return;
  st.rewards[r]=e.target.value;
  save();
  const win=$('.area.on .win');
  if(win)win.textContent=winText(AREAS.find(a=>a.id===r));
});
document.addEventListener('click',e=>{
  const target=e.target.closest('button,[data-a]');
  if(!target)return;
  const data=target.dataset;
  if(data.a)pick(data.a,target.closest('#weak'));
  if(data.id)markSkill(target);
  if(data.goal)toggleGoal(data.goal);
  if(data.del&&confirm('Убрать цель и её кружки?')){
    st.goals=st.goals.filter(g=>g.id!==data.del);
    save();drawSummary();
    ($('#goals .del')||$(`.pickg[data-goal="${data.del}"]`)||$('#chart-heading')).focus();
  }
  if(data.g)toggleDay(target);
  if(data.h){
    st.hobbies[data.h]=((st.hobbies[data.h]||0)+1)%3;
    save();drawHobbies();
    $(`.chip[data-h="${data.h}"]`).focus({preventScroll:true});
  }
});
$('#wheel').addEventListener('keydown',e=>{
  const s=e.target.closest('.sector');
  if(s&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(s.dataset.a)}
});
$('#show-all').onclick=e=>{
  const b=e.currentTarget;
  b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true');
};
$('#areas').addEventListener('click',e=>{
  if(e.target.closest('.back'))$('#chart-heading').focus({preventScroll:true});
});
$('#name').addEventListener('input',e=>{st.name=e.target.value;save();title()});
$('#print').onclick=()=>print();
$('#reset').onclick=()=>{
  if(!confirm('Стереть все отметки на этом устройстве?'))return;
  st=initialState();
  save();render();
  $('#cheer').textContent='';
};
$('#phrases').innerHTML=PHRASES.map(([q,a])=>`<details><summary>${nb(q)}</summary><p>${nb(a)}</p></details>`).join('');
render();
