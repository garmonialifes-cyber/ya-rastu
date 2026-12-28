// Сохранение на сервере по личной ссылке. Имя и тексты шифруются здесь, в браузере:
// ключ есть только в ссылке после «#k=», на сервер он не уходит.
(()=>{
  if(typeof SYNC==='undefined'||!window.crypto?.subtle)return;
  const API='https://umnichka.aiustratova.ru/api';
  const STORE=KEY+'-sync';
  const MAPS=['skills','steps','hobbies','rewards','quiz','weeks'];
  const WHOLE=['name','goals'];
  const bar=$('#sync'), footnote=$('footer p'), localNote=footnote.textContent;

  const readLink=()=>{try{return JSON.parse(localStorage.getItem(STORE))}catch(e){return null}};
  let link=readLink(), busy=false, again=false, timer, status='', asking=false, waiting=false, opened=false, offer=null;

  const remember=()=>{try{link?localStorage.setItem(STORE,JSON.stringify(link)):localStorage.removeItem(STORE)}catch(e){}};
  const fragment=()=>/^#k=([\w-]{43})$/.exec(location.hash)?.[1];
  const setFragment=s=>history.replaceState(null,'',location.pathname+(s?'#k='+s:''));

  const b64=bytes=>{let t='';bytes.forEach(b=>t+=String.fromCharCode(b));return btoa(t)};
  const unb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
  const digest=async t=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));
  const authKey=async s=>[...await digest('umnichka-auth:'+s)].map(b=>b.toString(16).padStart(2,'0')).join('');
  const cipherKey=async s=>crypto.subtle.importKey('raw',await digest('umnichka-enc:'+s),'AES-GCM',false,['encrypt','decrypt']);
  async function seal(s,data){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await cipherKey(s),new TextEncoder().encode(JSON.stringify(data))));
    const all=new Uint8Array(12+body.length);all.set(iv);all.set(body,12);
    return b64(all);
  }
  async function unseal(s,blob){
    const all=unb64(blob);
    const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},await cipherKey(s),all.slice(12));
    return JSON.parse(new TextDecoder().decode(raw));
  }

  // что переносится между устройствами; открытая вкладка и номер вопроса у каждого свои
  const snapshot=()=>JSON.parse(JSON.stringify(Object.fromEntries([...MAPS,...WHOLE].filter(k=>st[k]!==undefined).map(k=>[k,st[k]]))));
  const stable=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(n=>[n,x[n]])):x);
  const same=(a,b)=>stable(a)===stable(b);
  // изменённое на этом устройстве с прошлой отправки побеждает, остальное берётся с сервера
  function merge(base,local,server){
    const out={};
    for(const k of WHOLE){
      const v=same(local[k],base[k])?server[k]:local[k];
      if(v!==undefined)out[k]=v;
    }
    for(const k of MAPS){
      const l=local[k],b=base[k]||{},s=server[k];
      if(!l&&!s)continue;
      out[k]={};
      for(const n of new Set([...Object.keys(l||{}),...Object.keys(s||{})])){
        const v=same(l?.[n],b[n])?s?.[n]:l?.[n];
        if(v!==undefined)out[k][n]=v;
      }
    }
    return out;
  }
  // присланное по ссылке могло быть составлено кем угодно: берём только знакомые поля нужного вида
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max?v:undefined;
  const text=(v,n)=>typeof v==='string'?v.slice(0,n):undefined;
  const bool=v=>typeof v==='boolean'?v:undefined;
  const skill=id=>{const m=/^([a-z]+)\.(0|[1-9]\d?)$/.exec(id);return Boolean(m&&AREAS.find(a=>a.id===m[1])?.s[+m[2]])};
  const only=(source,ok,make)=>Object.fromEntries(Object.entries(obj(source)).filter(([k])=>ok(k)).map(([k,v])=>[k,make(v)]).filter(([,v])=>v!==undefined));
  const defined=o=>only(o,()=>true,v=>v);
  // пустая после проверки запись не должна затирать ответ, который уже есть на устройстве
  const some=o=>Object.keys(o).length?o:undefined;
  const answer=v=>{const e=obj(v);return some(defined({a:int(e.a,0,9),own:text(e.own,300),why:text(e.why,300),later:text(e.later,300),twist:text(e.twist,300),
    told:bool(e.told),open:bool(e.open),done:bool(e.done),v:int(e.v,1,9)}))};
  const week=v=>{const w=obj(v);return some(defined({learn:text(w.learn,1000),watch:text(w.watch,1000),help:text(w.help,1000),
    proud:text(w.proud,1000),hard:text(w.hard,1000),result:int(w.result,0,2)}))};
  function clean(raw){
    const d=obj(raw);
    return defined({
      name:text(d.name,30),
      skills:d.skills&&only(d.skills,skill,v=>int(v,1,2)),
      steps:d.steps&&only(d.steps,skill,v=>int(v,1,5)),
      hobbies:d.hobbies&&only(d.hobbies,k=>HOBBIES.includes(k),v=>int(v,0,2)),
      rewards:d.rewards&&only(d.rewards,k=>AREAS.some(a=>a.id===k),v=>text(v,80)),
      quiz:d.quiz&&only(d.quiz,k=>/^(0|[1-9]\d{0,2})$/.test(k),answer),
      weeks:d.weeks&&only(d.weeks,k=>/^\d{4}-\d\d-\d\d$/.test(k),week),
      goals:Array.isArray(d.goals)?d.goals.filter(g=>skill(obj(g).id)).slice(0,2)
        .map(g=>({id:g.id,done:[...new Set((Array.isArray(g.done)?g.done:[]).filter(n=>int(n,1,30)))]})):undefined
    });
  }
  // без имени и текстов: только номера выбранных вариантов и ступенек
  const stats=data=>({
    q:Object.fromEntries(Object.entries(data.quiz||{}).map(([i,e])=>[i,[Number.isInteger(e.a)?e.a:-1,(e.own||'').trim()?1:0,isOpen(e)?1:0,e.done?1:0]])),
    s:data.steps||{}
  });

  async function call(method,path,secret,body){
    const stop=new AbortController(), limit=setTimeout(()=>stop.abort(),12000);
    try{
      const res=await fetch(API+path,{method,signal:stop.signal,cache:'no-store',
        headers:{Authorization:'Bearer '+await authKey(secret),...(body?{'Content-Type':'application/json'}:{})},
        body:body?JSON.stringify(body):undefined});
      return {code:res.status,data:await res.json().catch(()=>({}))};
    }finally{clearTimeout(limit)}
  }

  function typing(){return document.activeElement?.matches('textarea,input:not([type=checkbox])')}
  function repaint(){
    if(typing()){waiting=true;return}
    waiting=false;render();drawView();
  }
  function apply(data){
    const before=snapshot();
    // копия: иначе страница и «прошлая отправка» окажутся одним объектом и правки не уйдут
    data=JSON.parse(JSON.stringify(data));
    for(const k of [...MAPS,...WHOLE])if(data[k]!==undefined)st[k]=data[k];
    prepare();prepareThink();
    try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}
    if(!same(before,snapshot()))repaint();
  }

  const clock=()=>new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  function show(text){status=text;const line=$('#sync-status');if(line)line.textContent=text}

  function forget(message){
    link=null;remember();setFragment();
    status=message;draw();
  }

  async function sync(){
    if(!link)return;
    if(busy){again=true;return}
    busy=true;
    const mine=link;
    try{
      for(let tries=0;tries<3;tries++){
        const got=await call('GET','/data',mine.s);
        if(link!==mine)return;
        if(got.code===404){forget('Копия на сервере удалена. Ответы остались на этом устройстве.');return}
        if(got.code!==200)throw new Error(got.code);
        const server=clean(await unseal(mine.s,got.data.blob));
        if(link!==mine)return;
        // на новом устройстве нет «прошлой отправки»: ответы с сервера важнее здешних
        let merged;
        if(mine.base)merged=merge(mine.base,snapshot(),server);
        else{
          // здесь уже были ответы по другой ссылке: двух девочек не смешиваем
          if(mine.replace)st=initialState();
          const local=mine.replace?{}:snapshot();
          merged={...local,...server};
          if(!mine.replace)for(const k of MAPS)if(local[k]||server[k])merged[k]={...local[k],...server[k]};
          st.pos={};
        }
        apply(merged);
        mine.base=server;mine.rev=got.data.rev;delete mine.replace;remember();
        const local=snapshot();
        if(same(local,server))break;
        const put=await call('PUT','/data',mine.s,{blob:await seal(mine.s,local),stats:stats(local),rev:mine.rev});
        if(link!==mine)return;
        if(put.code===409)continue;
        if(put.code!==200)throw new Error(put.code);
        mine.base=local;mine.rev=put.data.rev;remember();
        break;
      }
      show('☁️ Всё сохранено в '+clock());
    }catch(e){
      show('📴 Пока не получилось сохранить. Ответы целы на этом устройстве, отправлю позже.');
    }finally{
      busy=false;
      if(again){again=false;later()}
    }
  }
  const later=(ms=2500)=>{clearTimeout(timer);timer=setTimeout(sync,ms)};

  async function create(){
    const secret=b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
    const data=snapshot();
    const button=$('#sync-create');
    button.disabled=true;show('Создаю твою ссылку…');
    try{
      const res=await call('POST','/new',secret,{consent:true,kid:personal?'moe':'all',blob:await seal(secret,data),stats:stats(data)});
      if(res.code!==200)throw new Error(res.code);
      link={s:secret,rev:res.data.rev,base:data};remember();setFragment(secret);
      asking=false;opened=true;status='☁️ Готово! Всё сохранено в '+clock();draw();
    }catch(e){
      button.disabled=false;show('Не получилось связаться с сервером. Попробуй ещё раз чуть позже.');
    }
  }

  async function share(url=location.href){
    try{
      if(navigator.share&&matchMedia('(pointer: coarse)').matches){await navigator.share({title:'Я умничка',url});return}
      await navigator.clipboard.writeText(url);show('🔗 Ссылка скопирована');
    }catch(e){
      if(e.name!=='AbortError')prompt('Скопируй свою ссылку:',url);
    }
  }

  async function remove(){
    if(!confirm('Удалить имя и ответы с сервера? Твоя ссылка перестанет их открывать. На этом устройстве они останутся.'))return;
    try{
      const res=await call('DELETE','/data',link.s);
      if(res.code!==200)throw new Error(res.code);
      clearTimeout(timer);forget('Удалено с сервера.');
    }catch(e){show('Не получилось удалить: нет связи с сервером. Попробуй ещё раз.')}
  }

  // чужую ссылку молча не открываем: всё написанное по ней увидит тот, кто её прислал
  const answered=()=>Object.keys(st.quiz||{}).length+Object.keys(st.weeks||{}).length+Object.keys(st.steps||{}).length>0;
  function accept(){
    link={s:offer,replace:Boolean(link)};offer=null;remember();setFragment(link.s);
    status='Загружаю ответы…';draw();sync();
  }
  function decline(){offer=null;setFragment(link?.s);status='';draw()}

  function draw(){
    window.resetText=link?'Стереть все ответы и отметки? Они сотрутся и на сервере, на всех устройствах.':'';
    footnote.textContent=link?'Ответы сохраняются на этом устройстве и на сервере в России. Имя и тексты там зашифрованы.':localNote;
    const note=`<p class="sync-status" id="sync-status" role="status">${status}</p>`;
    if(offer)bar.innerHTML=`<p class="sync-title">👨‍👩‍👧 Это личная ссылка. Открыть по ней ответы?</p>
      <p class="hint">Открывайте только свою ссылку: всё, что здесь потом напишут, увидит тот, у кого она есть.${link?' Сейчас здесь открыта другая ссылка: сначала сохраните её, иначе отсюда она пропадёт.':answered()?' Ответы, которые уже есть на этом устройстве, добавятся к ответам по ссылке.':''}</p>
      <label class="consent"><input type="checkbox" id="sync-consent"><span>Это наша ссылка. Разрешаю сохранять имя и ответы моего ребёнка на сервере в России. <a href="privacy.html" target="_blank" rel="noopener">Что сохраняется</a></span></label>
      <div class="sync-actions"><button type="button" class="act" id="sync-accept" disabled>Открыть ответы</button>
      <button type="button" class="sync-quiet" id="sync-decline">Не открывать</button>${link?'<button type="button" class="sync-quiet" id="sync-old">Сохранить прежнюю ссылку</button>':''}</div>${note}`;
    else if(link)bar.innerHTML=`<details${opened?' open':''}><summary><span id="sync-status" role="status">${status||'☁️ Ответы сохраняются'}</span><span class="sync-more">Моя ссылка</span></summary>
      <div class="sync-box"><p class="hint">Открой эту ссылку на другом телефоне или компьютере, и ответы будут там. Никому не пересылай: кто откроет, тот увидит ответы.</p>
      <div class="sync-actions"><button type="button" class="act" id="sync-share">🔗 Сохранить ссылку</button>
      <button type="button" class="sync-quiet" id="sync-remove">Удалить мои данные</button></div></div></details>`;
    else if(asking)bar.innerHTML=`<p class="sync-title">👨‍👩‍👧 Это заполняет мама или папа</p>
      <label class="consent"><input type="checkbox" id="sync-consent"><span>Разрешаю сохранить имя и ответы моего ребёнка на сервере в России. <a href="privacy.html" target="_blank" rel="noopener">Что сохраняется</a></span></label>
      <div class="sync-actions"><button type="button" class="act" id="sync-create" disabled>Создать личную ссылку</button>
      <button type="button" class="sync-quiet" id="sync-cancel">Не сейчас</button></div>${note}`;
    else bar.innerHTML=`<button type="button" class="act" id="sync-ask">☁️ Сохранить ответы для всех устройств</button>${note}`;
  }

  bar.addEventListener('click',e=>{
    const id=e.target.closest('button')?.id;
    if(id==='sync-ask'){asking=true;status='';draw();$('#sync-consent').focus()}
    if(id==='sync-cancel'){asking=false;status='';draw()}
    if(id==='sync-create')create();
    if(id==='sync-share')share();
    if(id==='sync-accept')accept();
    if(id==='sync-decline')decline();
    if(id==='sync-old')share(location.origin+location.pathname+'#k='+link.s);
    if(id==='sync-remove')remove();
  });
  bar.addEventListener('toggle',e=>{opened=e.target.open},true);
  bar.addEventListener('change',e=>{if(e.target.id==='sync-consent')($('#sync-create')||$('#sync-accept')).disabled=!e.target.checked});

  // открыли по личной ссылке
  function join(){
    const secret=fragment();
    offer=secret&&secret!==link?.s?secret:null;
    if(link&&!secret)setFragment(link.s);
  }
  const showOffer=()=>{if(offer)bar.scrollIntoView({block:'center'})};

  window.onSave=()=>{if(link?.base&&!same(snapshot(),link.base))later()};
  addEventListener('hashchange',()=>{join();draw();showOffer();sync()});
  addEventListener('online',()=>sync());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync();else if(link?.base&&!same(snapshot(),link.base))sync()});
  document.addEventListener('focusout',()=>setTimeout(()=>{if(waiting)repaint()},300));

  join();draw();showOffer();sync();
})();
