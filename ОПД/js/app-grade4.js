(function(){
'use strict';
const $=s=>document.querySelector(s),L=window.LESSON;
let index=0,model=null,state={},paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let quiz={index:0,score:0,responses:{}};
const timers={};
try{if(window.Lab3D)model=new Lab3D($('#viewport'),$('#model-labels'));}catch(e){console.error('3D:',e);}
if(!model)$('#webgl-error').hidden=false;
const button=(id,text,selected=false)=>`<button id="${id}"${selected?' class="selected"':''}>${text}</button>`;
const bind=(id,fn)=>{const b=$('#'+id);if(b)b.onclick=fn;};
function status(text){const el=$('#interaction .interaction-status');if(el)el.textContent=text;}
function selected(prefix,value){document.querySelectorAll(`[id^="${prefix}"]`).forEach(b=>{const yes=b.id===prefix+value;b.classList.toggle('selected',yes);b.setAttribute('aria-pressed',yes);});}
function defaults(s){return {staticOn:false,charge:'neutral',showRod:!['build-scope','home'].includes(s.id),assembly:s.id!=='build-scope',solution:s.id==='ions'?2:0,circuitOn:s.id==='ions',balloonMode:'ready',rubAt:0,testItem:'clip',magnetNear:s.id==='magnet-field',magnetMoving:false,showCardboard:s.id==='magnet-field',waterOn:['water-force','water-reverse'].includes(s.id),current:1,field:1,magnetOn:true,waterAssembly:s.id!=='water-build'};}
function show(n,hash=true){
  document.querySelectorAll('#visual video').forEach(v=>v.pause());
  document.querySelectorAll('#visual .lesson-media').forEach(v=>v.remove());
  index=Math.max(0,Math.min(L.slides.length-1,n));const s=L.slides[index];state=defaults(s);
  $('#stage').className=s.special==='video'?'video-slide':s.layout==='safety'?'safety-slide':s.special==='quiz'?'quiz-slide':'';
  const diagram=s.special==='charge',video=s.special==='video';
  $('#viewport').hidden=diagram||video;$('#model-labels').hidden=diagram||video;
  $('#visual').setAttribute('aria-label',video?'Видео к уроку':diagram?'Схема электрических зарядов':'Интерактивная трёхмерная модель');
  if(hash)history.replaceState(null,'','#'+s.id);
  document.title=s.title.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')+' · Опыты для 4 класса';
  $('#copy').className='';
  $('#copy').innerHTML=`<span class="eyebrow">${s.tag}</span><h1>${s.title}</h1><p class="lead">${s.lead}</p>${s.steps?'<ol class="steps">'+s.steps.map((x,i)=>`<li><span class="n">0${i+1}</span><span>${x}</span></li>`).join('')+'</ol>':''}${s.question?`<div class="question"><small>${s.answer?'Как ты думаешь?':'Обсудим вместе'}</small>${s.question}</div>`:''}${s.answer?'<button class="reveal-toggle" id="answer-toggle" aria-expanded="false">Почему так?</button><p class="reveal" id="answer" hidden>'+s.answer+'</p>':''}`;
  requestAnimationFrame(()=>$('#copy').classList.add('slide-enter'));$('#copy').scrollTop=0;
  bind('answer-toggle',()=>{const a=$('#answer'),b=$('#answer-toggle');a.hidden=!a.hidden;b.textContent=a.hidden?'Почему так?':'Скрыть объяснение';b.setAttribute('aria-expanded',!a.hidden);$('#copy').classList.toggle('answer-shown',!a.hidden);});
  $('#count').textContent=`${String(index+1).padStart(2,'0')} / ${L.slides.length}`;$('#prev').disabled=index===0;$('#next').disabled=index===L.slides.length-1;
  $('#progress-fill').style.width=((index+1)/L.slides.length*100)+'%';
  if(model){model.show(s.model,state);model.running=!paused&&!diagram&&!video;}
  special(s);controls(s);notes(s);map();
}
function special(s){
  if(s.special==='route')$('#copy').innerHTML+='<div class="route">'+[['Шарик и заряд','День 1 · Соберём электроскоп'],['Вода и лампочка','День 1 · Проверим растворы'],['Знакомый магнит','День 2 · Подвигаем скрепку'],['Водяной мотор','День 2 · Закрутим воду']].map(([a,b],i)=>`<div><b>0${i+1}</b><span>${a}<small>${b}</small></span></div>`).join('')+'</div>';
  if(s.special==='video'){
    const v=document.createElement('video');v.className='lesson-media lesson-video';v.controls=true;v.preload='metadata';v.playsInline=true;v.src=s.video;v.poster=s.poster;v.setAttribute('aria-label',s.title.replace(/<[^>]+>/g,' '));
    v.addEventListener('play',()=>{$('#play').textContent='Ⅱ';$('#play').setAttribute('aria-label','Пауза видео');});
    v.addEventListener('pause',()=>{$('#play').textContent='▷';$('#play').setAttribute('aria-label','Продолжить видео');});
    $('#visual').append(v);$('#play').textContent='▷';$('#play').setAttribute('aria-label','Смотреть видео');
  }else{$('#play').textContent=paused?'▷':'Ⅱ';$('#play').setAttribute('aria-label',paused?'Продолжить анимацию':'Пауза анимации');}
  if(s.special==='charge'){
    const box=document.createElement('div');box.className='lesson-media charge-diagram';box.dataset.pair='different';
    box.innerHTML='<div class="charge-dots"><span class="charge-dot plus">+</span><span class="charge-arrow" aria-hidden="true">→ ←</span><span id="charge-second" class="charge-dot minus">−</span></div><p class="charge-explanation">'+(s.id==='charge'?'Два вида электрического заряда':'Разные заряды притягиваются')+'</p>';
    $('#visual').append(box);
  }
  if(s.special==='break'){if(!timers[s.id])timers[s.id]={remaining:s.minutes*60000,end:0,running:false};$('#copy').innerHTML+='<div class="timer" id="timer" role="timer" aria-label="Осталось до конца перерыва"></div>';renderTimer();}
  if(s.special==='quiz')renderQuiz();
}
function controls(s){
  const host=$('#interaction');host.innerHTML='';const message='<span class="interaction-status" role="status"></span>';
  switch(s.control){
    case 'charge-pair':host.innerHTML=button('pair-different','Разные знаки',true)+button('pair-same','Одинаковые знаки');
      ['different','same'].forEach(pair=>bind('pair-'+pair,()=>{const same=pair==='same',d=$('.charge-diagram');d.dataset.pair=pair;$('#charge-second').textContent=same?'+':'−';$('#charge-second').className='charge-dot '+(same?'plus':'minus');$('.charge-arrow').textContent=same?'← →':'→ ←';$('.charge-explanation').textContent=same?'Одинаковые заряды отталкиваются':'Разные заряды притягиваются';selected('pair-',pair);}));break;
    case 'start':host.innerHTML=button('start','Начнём! →',true);bind('start',()=>show(1));break;
    case 'balloon':host.innerHTML=button('balloon-rub','Потереть о волосы',true)+button('balloon-away','Отвести шарик')+button('balloon-reset','Сначала')+message;
      bind('balloon-rub',()=>{state.balloonMode='rub';state.rubAt=model?model.t:0;status('Трём шарик о волосы');});
      bind('balloon-away',()=>{if(state.balloonMode==='ready'){status('Сначала потрём шарик');return;}state.balloonMode='away';status('Волосы тянутся к шарику даже без касания');});
      bind('balloon-reset',()=>{state.balloonMode='ready';status('Сравним с шариком до трения');});break;
    case 'static':host.innerHTML=button('static-on','Потереть трубочку',true)+button('static-off','Убрать заряд')+message;bind('static-on',()=>{state.staticOn=true;status('Вода отклоняется к трубочке');});bind('static-off',()=>{state.staticOn=false;status('Без заряда струйка снова прямая');});break;
    case 'assembly':host.innerHTML=button('assembly-off','Детали отдельно',true)+button('assembly-on','Собрать');bind('assembly-off',()=>{state.assembly=false;selected('assembly-','off');});bind('assembly-on',()=>{state.assembly=true;selected('assembly-','on');});break;
    case 'scope':host.innerHTML=button('charge-on','Коснуться трубочкой',true)+button('charge-off','Коснуться рукой')+message;bind('charge-on',()=>{state.charge='charged';status('Одинаковые заряды отталкиваются');});bind('charge-off',()=>{state.charge='neutral';status('Заряд ушёл — полоски опускаются');});break;
    case 'induction':host.innerHTML=button('near-on','Поднести трубочку',true)+button('near-off','Убрать трубочку');bind('near-on',()=>state.charge='near');bind('near-off',()=>state.charge='neutral');break;
    case 'circuit':host.innerHTML=button('circuit','Включить батарейку',true)+button('salt','Добавить соль')+message;bind('circuit',()=>{state.circuitOn=!state.circuitOn;$('#circuit').textContent=state.circuitOn?'Отключить батарейку':'Включить батарейку';status(state.circuitOn?(state.solution===2?'С солью лампочка светится ярче':'Очень чистая вода проводит ток плохо'):'Батарейка отключена');});bind('salt',()=>{state.solution=2;status(state.circuitOn?'С солью лампочка светится ярче':'Теперь проверим воду с солью');});break;
    case 'solutions':{
      const names=['Очень чистая вода','Вода из крана','Соль','Сахар','Сода'];host.innerHTML='<div class="controls-group">'+names.map((x,i)=>button('sol-'+i,x,i===0)).join('')+'</div>'+button('test-solution','Проверить',true)+message;
      names.forEach((_,i)=>bind('sol-'+i,()=>{state.solution=i;state.circuitOn=false;selected('sol-',i);status('Сначала угадаем: загорится ли лампочка?');}));bind('test-solution',()=>{state.circuitOn=true;status(['Ток очень слабый. Света почти нет','Из-за примесей вода может проводить ток','Соль помогает току проходить','Сахар почти не помогает току','Сода тоже помогает току проходить'][state.solution]);});break;}
    case 'magnet-test':host.innerHTML=button('item-clip','Скрепка',true)+button('item-wood','Дерево')+button('item-plastic','Пластик')+button('magnet-near','Поднести магнит',true)+message;
      ['clip','wood','plastic'].forEach(item=>bind('item-'+item,()=>{state.testItem=item;state.magnetNear=false;selected('item-',item);$('#magnet-near').textContent='Поднести магнит';status('Как думаешь: притянется?');}));bind('magnet-near',()=>{state.magnetNear=!state.magnetNear;$('#magnet-near').textContent=state.magnetNear?'Отвести магнит':'Поднести магнит';status(state.magnetNear?(state.testItem==='clip'?'Стальная скрепка притягивается':'Этот предмет магнит не притянул'):'Магнит далеко от предмета');});break;
    case 'magnet-distance':host.innerHTML=button('magnet-move','Подвигать магнит',true)+button('magnet-far','Отодвинуть магнит')+message;bind('magnet-move',()=>{state.magnetNear=true;state.magnetMoving=!state.magnetMoving;$('#magnet-move').textContent=state.magnetMoving?'Остановить магнит':'Подвигать магнит';status('Магнит снизу — скрепка сверху едет следом');});bind('magnet-far',()=>{state.magnetNear=!state.magnetNear;state.magnetMoving=false;$('#magnet-move').textContent='Подвигать магнит';$('#magnet-far').textContent=state.magnetNear?'Отодвинуть магнит':'Приблизить магнит';status(state.magnetNear?'Магнит снова рядом со скрепкой':'Далеко от магнита действие слабее');});break;
    case 'water-predict':host.innerHTML=button('water-toggle','Подключить батарейку',true)+button('magnet-toggle','Убрать магнит')+message;bind('water-toggle',()=>{state.waterOn=!state.waterOn;$('#water-toggle').textContent=state.waterOn?'Отключить батарейку':'Подключить батарейку';waterStatus();});bind('magnet-toggle',()=>{state.magnetOn=!state.magnetOn;$('#magnet-toggle').textContent=state.magnetOn?'Убрать магнит':'Вернуть магнит';waterStatus();});break;
    case 'water-assembly':host.innerHTML=button('water-disassemble','Детали отдельно',true)+button('water-assemble','Собрать');bind('water-disassemble',()=>{state.waterAssembly=false;selected('water-','disassemble');});bind('water-assemble',()=>{state.waterAssembly=true;selected('water-','assemble');});break;
    case 'water':case 'reverse':host.innerHTML=button('water-toggle','Отключить батарейку')+button('reverse-current','Поменять провода',true)+button('reverse-field','Перевернуть магнит')+message;bind('water-toggle',()=>{state.waterOn=!state.waterOn;$('#water-toggle').textContent=state.waterOn?'Отключить батарейку':'Подключить батарейку';waterStatus();});bind('reverse-current',()=>{state.current*=-1;waterStatus();});bind('reverse-field',()=>{state.field*=-1;waterStatus();});break;
    case 'home':host.innerHTML=button('home-charge','Проверить прибор',true)+message;state.showRod=false;bind('home-charge',()=>{state.charge=state.charge==='charged'?'neutral':'charged';status(state.charge==='charged'?'Заряд есть — полоски разошлись':'Полоски снова вместе');});break;
    case 'final':host.innerHTML=button('again','К началу')+button('quiz-again','К вопросам',true);bind('again',()=>show(0));bind('quiz-again',()=>{quiz={index:0,score:0,responses:{}};show(L.slides.findIndex(x=>x.id==='quiz'));});break;
  }
  if(s.special==='quiz')host.innerHTML='<a class="print-link" href="output/pdf/Опрос-для-класса.pdf" target="_blank" rel="noopener">Открыть опрос для печати ↗</a>';
  if(s.special==='break'){host.innerHTML=button('timer-toggle',timers[s.id].running?'Пауза':'Начать перерыв',true)+button('timer-reset','Заново')+message;bind('timer-toggle',()=>{const a=timers[s.id];if(a.running){a.remaining=Math.max(0,a.end-Date.now());a.running=false;}else{if(a.remaining<=0)a.remaining=s.minutes*60000;a.end=Date.now()+a.remaining;a.running=true;}$('#timer-toggle').textContent=a.running?'Пауза':'Продолжить';renderTimer();});bind('timer-reset',()=>{timers[s.id]={remaining:s.minutes*60000,end:0,running:false};$('#timer-toggle').textContent='Начать перерыв';renderTimer();});}
}
function waterStatus(){status(!state.waterOn?'Батарейка отключена — вода постепенно останавливается':!state.magnetOn?'Без магнита вода перестаёт раскручиваться':state.current*state.field===1?'Перец плывёт по кругу':'Вода разворачивается в другую сторону');}
function renderTimer(){const s=L.slides[index],a=timers[s.id],el=$('#timer');if(!a||!el)return;const ms=a.running?Math.max(0,a.end-Date.now()):a.remaining;if(a.running&&ms===0){a.running=false;a.remaining=0;status('Возвращаемся к опытам');$('#timer-toggle').textContent='Начать снова';}const n=Math.ceil(ms/1000);el.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function renderQuiz(){
  const copy=$('#copy');copy.innerHTML='<span class="eyebrow">Вспомним наши опыты</span>';
  if(quiz.index>=L.quiz.length){copy.innerHTML+=`<h1>Наши<br>открытия</h1><p class="lead">Верных ответов: ${quiz.score} из ${L.quiz.length}.</p><div class="question">Расскажи, какой опыт запомнился больше всего.</div><button class="reveal-toggle" id="quiz-reset">Ещё раз</button>`;bind('quiz-reset',()=>{quiz={index:0,score:0,responses:{}};renderQuiz();});return;}
  const q=L.quiz[quiz.index];copy.innerHTML+=`<p class="quiz-progress">ВОПРОС ${quiz.index+1} ИЗ ${L.quiz.length}</p><h1 class="quiz-title">${q.q}</h1><div class="quiz-options">${q.answers.map((a,i)=>`<button data-answer="${i}">${a}</button>`).join('')}</div><div class="quiz-feedback" role="status"></div>`;
  function answer(n,record=true){if(record&&Object.prototype.hasOwnProperty.call(quiz.responses,quiz.index))return;const correct=n===q.correct;if(record){quiz.responses[quiz.index]=n;if(correct)quiz.score++;}document.querySelectorAll('[data-answer]').forEach(b=>{b.disabled=true;if(+b.dataset.answer===q.correct)b.classList.add('correct');if(+b.dataset.answer===n&&!correct)b.classList.add('wrong');});$('.quiz-feedback').innerHTML=(correct?'Да! ':'Давай вспомним. ')+q.why+'<button id="quiz-next">'+(quiz.index===L.quiz.length-1?'Результат':'Следующий вопрос →')+'</button>';bind('quiz-next',()=>{quiz.index++;renderQuiz();});}
  document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answer(+b.dataset.answer));if(Object.prototype.hasOwnProperty.call(quiz.responses,quiz.index))answer(quiz.responses[quiz.index],false);
}
function notes(s){
  const label=s.source==='safety'?'RSC Education: безопасность':s.source==='homeSafety'?'UK Power Networks: электричество дома':'OpenStax: физическое объяснение';
  $('#notes-content').innerHTML=`<h3>${String(index+1).padStart(2,'0')} · ${s.title.replace(/<[^>]+>/g,' ')}</h3><p>${s.notes||''}</p>${s.materials?'<h3>Подготовка</h3><p>'+s.materials+'</p>':''}<h3>Основа</h3><p><a href="source/Научпоп-урок электричество и магнетизм.docx" target="_blank" rel="noopener">Исходный план Word</a> (сценарий адаптирован под 4 класс)</p>${s.source?'<p><a href="'+L.sources[s.source]+'" target="_blank" rel="noopener">'+label+'</a></p>':''}<h3>Управление</h3><p>← / → — слайды. Пробел — пауза модели или видео. R — сначала. F — полный экран. M — план. N — заметки. Esc — закрыть панель. Модель можно поворачивать мышью, колесом менять масштаб.</p>`;
}
function map(){$('#map-content').innerHTML=L.slides.map((s,i)=>`<button class="map-row ${i===index?'active':''}" data-slide="${i}"><span class="map-n">${String(i+1).padStart(2,'0')}</span><span>${s.title.replace(/<[^>]+>/g,' ')}</span></button>`).join('');document.querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>{show(+b.dataset.slide);$('#map-dialog').close();});}
function pause(){const video=$('#visual video');if(video){if(video.paused)video.play().catch(()=>status('Запустите видео кнопкой в плеере'));else video.pause();return;}paused=!paused;if(model)model.running=!paused;$('#play').textContent=paused?'▷':'Ⅱ';$('#play').setAttribute('aria-label',paused?'Продолжить анимацию':'Пауза анимации');$('#play').setAttribute('aria-pressed',paused);}
function modal(id){const d=$('#'+id);if(d.open)d.close();else{document.querySelectorAll('dialog[open]').forEach(x=>x.close());d.showModal();}}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(_){status('Можно нажать F11 в браузере');}}
$('#prev').onclick=()=>show(index-1);$('#next').onclick=()=>show(index+1);$('#reset').onclick=()=>show(index);$('#play').onclick=pause;$('#fullscreen').onclick=fullscreen;$('#map-open').onclick=()=>modal('map-dialog');$('#notes-open').onclick=()=>modal('notes-dialog');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select,video')||e.target.isContentEditable||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();if(!['arrowright','pagedown','arrowleft','pageup',' ','r','f','m','n','home','end'].includes(k))return;if(k===' '&&e.target.closest('button'))return;e.preventDefault();if(k==='arrowright'||k==='pagedown')show(index+1);if(k==='arrowleft'||k==='pageup')show(index-1);if(k===' ')pause();if(k==='r')show(index);if(k==='f')fullscreen();if(k==='m')modal('map-dialog');if(k==='n')modal('notes-dialog');if(k==='home')show(0);if(k==='end')show(L.slides.length-1);});
const aliases={compass:'magnet',coil:'magnet-field',measure:'two-forces'};
function fromHash(){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch(_){id='intro';}id=aliases[id]||id;const n=L.slides.findIndex(s=>s.id===id);show(n<0?0:n,false);}
window.addEventListener('hashchange',fromHash);setInterval(renderTimer,200);if(new URLSearchParams(location.search).has('paused'))paused=true;$('#play').textContent=paused?'▷':'Ⅱ';$('#play').setAttribute('aria-pressed',paused);fromHash();
window.ElectricityLesson={goTo:id=>{const n=L.slides.findIndex(s=>s.id===(aliases[id]||id));if(n>=0)show(n);},get index(){return index;},get state(){return {...state};},get paused(){return paused;},get model(){return model;}};
})();
