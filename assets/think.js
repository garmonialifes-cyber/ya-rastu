// Вопросы-ситуации, «Моя неделя» и разделы страницы
const CATS=[['new','🆕','Новые'],['safe','🛡️','Безопасность'],['net','📱','Интернет'],['friend','💗','Дружба'],['char','💪','Характер'],['home','🏡','Дом и деньги']];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const items=()=>SITUATIONS.map((s,i)=>({...s,i,...(typeof MINE!=='undefined'?MINE[i]:null)})).filter(s=>!s.from||s.from<=iso(new Date()));
const inCat=c=>{const all=items(),last=Math.max(...all.map(s=>s.b));return all.filter(s=>c==='new'?s.b===last:s.c===c)};
const entry=i=>st.quiz[i]||{};
const chosen=e=>e.a!==undefined||Boolean((e.own||'').trim());
// ответы, данные до этих изменений, уже видели подсказку
const isOpen=e=>Boolean(e.open||(!e.v&&e.a!==undefined));
const thought=e=>Boolean(e.told||(e.why||'').trim().length>2);
const put=(i,change)=>{const e=entry(i);st.quiz[i]={...e,open:isOpen(e),v:2,...change};save()};

function prepareThink(){
  st.quiz||={};st.weeks||={};st.pos||={};
  if(!CATS.some(([c])=>c===st.cat))st.cat='new';
  SITUATIONS.forEach((s,i)=>{if(st.quiz[i]?.a>=s.o.length)delete st.quiz[i].a});
}
function current(){
  const list=inCat(st.cat);
  let p=st.pos[st.cat];
  if(p===undefined){p=list.findIndex(s=>!chosen(entry(s.i)));if(p<0)p=0;st.pos[st.cat]=p}
  p=Math.min(Math.max(p,0),list.length-1);
  return {list,p,s:list[p]};
}
function drawCats(){
  $('#cats').innerHTML=CATS.map(([c,icon,name])=>{
    const list=inCat(c),done=list.filter(s=>chosen(entry(s.i))).length;
    return `<button type="button" data-cat="${c}" aria-pressed="${st.cat===c}">${icon} ${name} ${done}/${list.length}</button>`;
  }).join('');
}
const field=(i,name,label,hint)=>`<label class="step">${nb(label)}<textarea class="write" rows="1" maxlength="300" data-field="${name}" data-i="${i}" placeholder="${hint}">${esc(entry(i)[name]||'')}</textarea></label>`;
function drawQuiz(){
  drawCats();
  const {list,p,s}=current(),e=entry(s.i),ready=chosen(e)&&thought(e);
  $('#situations').innerHTML=`<div class="sit">
    <p class="score">Вопрос ${p+1} из ${list.length}</p>
    <h3 tabindex="-1">${nb(s.q)}</h3>
    <p class="step">1. Что ты сделаешь на самом деле?</p>
    <div class="opts" role="group" aria-label="Варианты ответа">${s.o.map((o,k)=>
      `<button type="button" class="opt" data-i="${s.i}" data-opt="${k}" aria-pressed="${e.a===k}">${nb(o)}</button>`).join('')}</div>
    <textarea class="write" rows="1" maxlength="300" data-field="own" data-i="${s.i}" aria-label="Свой вариант" placeholder="Или напиши свой вариант">${esc(e.own||'')}</textarea>
    ${field(s.i,'why','2. Почему?','Напиши пару слов')}
    <button type="button" class="told" data-told="${s.i}" aria-pressed="${Boolean(e.told)}">🗣️ Рассказала вслух</button>
    ${field(s.i,'later','3. Что может быть через неделю, если так сделать?','Подумай и напиши')}
    ${field(s.i,'twist','4. '+s.x,'А тогда что?')}
    ${isOpen(e)?`<div class="tip">
        <p>💡 <b>Что важно знать:</b> ${nb(s.h)}</p>
        <p><b>Задание:</b> ${nb(s.t)}</p>
        <button type="button" class="task" data-task="${s.i}" aria-pressed="${Boolean(e.done)}">${e.done?'✓ Сделала':'Отметить: сделала'}</button>
      </div>`:`<button type="button" class="open" data-open="${s.i}"${ready?'':' disabled'}>💡 Открыть подсказку</button>
      <p class="need"${ready?' hidden':''}>Сначала выбери ответ и напиши или расскажи, почему.</p>`}
    <div class="turn">
      <button type="button" data-turn="-1"${p===0?' disabled':''}>← Назад</button>
      <button type="button" data-turn="1"${p===list.length-1?' disabled':''}>Дальше →</button>
    </div>
  </div>`;
}

const monday=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const range=k=>{const a=new Date(k+'T12:00'),b=new Date(a);b.setDate(a.getDate()+6);const f=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'});return f(a)+' — '+f(b)};
const RESULTS=['🎉 Получилось','🙂 Почти','🌱 Пока нет'];
const WEEK={learn:'Чему я хочу научиться',watch:'На что буду обращать внимание',help:'Кто мне поможет',proud:'Чем я горжусь',hard:'Что было трудно'};
const weekField=(w,name,label,hint)=>`<label class="step">${label}<textarea class="write" rows="2" maxlength="300" data-week="${name}" placeholder="${hint}">${esc(w[name]||'')}</textarea></label>`;
function drawWeek(){
  const key=monday(),w=st.weeks[key]||{};
  const ideas=AREAS.flatMap(a=>a.s.map((s,i)=>({a,s,v:val(a,i)}))).filter(x=>x.v>=1&&x.v<=3).slice(0,4);
  const past=Object.keys(st.weeks).filter(k=>k<key).sort().reverse().map(k=>{
    const old=st.weeks[k];
    const lines=Object.entries(WEEK).filter(([n])=>old[n]).map(([n,t])=>`<p><b>${t}:</b> ${esc(old[n])}</p>`);
    if(old.result!==undefined)lines.unshift(`<p><b>${RESULTS[old.result]}</b></p>`);
    return lines.length?`<details class="past"><summary>${range(k)}</summary>${lines.join('')}</details>`:'';
  }).join('');
  $('#week').innerHTML=`<h2><span aria-hidden="true">📅</span> Моя неделя</h2>
    <p class="hint">${range(key)}</p>
    ${weekField(w,'learn','Чему я хочу научиться на этой неделе?','Например: заплетать косу')}
    ${ideas.length?`<div class="ideas">${ideas.map(x=>`<button type="button" class="chip-idea" data-idea="${esc(x.s)}">${x.a.ic} ${nb(x.s)}</button>`).join('')}</div>`:''}
    ${weekField(w,'watch','На что я буду обращать внимание?','Например: не перебивать')}
    ${weekField(w,'help','Кто мне поможет?','Мама, папа, подруга…')}
    <h2 class="step">В воскресенье: как прошла неделя?</h2>
    <div class="results" role="group" aria-label="Как прошла неделя">${RESULTS.map((r,k)=>
      `<button type="button" data-res="${k}" aria-pressed="${w.result===k}">${r}</button>`).join('')}</div>
    ${weekField(w,'proud','Чем я горжусь?','Хотя бы одна вещь')}
    ${weekField(w,'hard','Что было трудно?','И что попробую по-другому')}
    ${past?`<h2 class="step">Мои прошлые недели</h2>${past}`:''}`;
}
const putWeek=change=>{const k=monday();st.weeks[k]={...st.weeks[k],...change};save()};

function drawView(){
  if(!['quiz','week','wheel'].includes(st.view))st.view='quiz';
  document.body.dataset.view=st.view;
  document.querySelectorAll('[data-view]').forEach(b=>{if(b!==document.body)b.setAttribute('aria-pressed',b.dataset.view===st.view)});
  if(st.view==='quiz')drawQuiz();
  if(st.view==='week')drawWeek();
}

document.addEventListener('input',e=>{
  const d=e.target.dataset;
  if(d.week)putWeek({[d.week]:e.target.value});
  if(!d.field)return;
  put(+d.i,{[d.field]:e.target.value});
  const now=entry(+d.i),ready=chosen(now)&&thought(now),open=$('.open');
  if(open){open.disabled=!ready;$('.need').hidden=ready}
  drawCats();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  const again=sel=>{drawQuiz();$(sel)?.focus({preventScroll:true})};
  if(d.view){
    st.view=d.view;save();drawView();
    const nav=$('.views'),panel=$(`[data-panel="${d.view}"]`);
    if(panel.getBoundingClientRect().top<nav.offsetHeight)scrollTo({top:scrollY+panel.getBoundingClientRect().top-nav.offsetHeight-6});
  }
  if(d.cat){st.cat=d.cat;save();again(`[data-cat="${d.cat}"]`)}
  if(d.opt!==undefined){put(+d.i,{a:+d.opt});again(`.opt[data-i="${d.i}"][data-opt="${d.opt}"]`)}
  if(d.told!==undefined){put(+d.told,{told:!entry(+d.told).told});again('.told')}
  if(d.open!==undefined){put(+d.open,{open:true});again('.task')}
  if(d.task!==undefined){
    const done=!entry(+d.task).done;
    put(+d.task,{done});again('.task');
    if(done)celebrate($('.task'),'🎉 Задание выполнено!');
  }
  if(d.turn){
    st.pos[st.cat]=current().p+Number(d.turn);save();drawQuiz();
    $('.sit h3').focus({preventScroll:true});
    $('#quiz .cats').nextElementSibling.scrollIntoView({block:'start'});
  }
  if(d.res!==undefined){
    putWeek({result:+d.res});drawWeek();
    $(`[data-res="${d.res}"]`).focus({preventScroll:true});
    if(d.res==='0')celebrate($(`[data-res="0"]`),'🎉 Ты молодец!',true);
  }
  if(d.idea){
    const box=$('[data-week="learn"]');
    box.value=box.value?box.value+', '+d.idea:d.idea;
    putWeek({learn:box.value});
  }
});
$('#reset').addEventListener('click',()=>{prepareThink();drawView()});
prepareThink();drawView();
