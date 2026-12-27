// Відтворення маршруту не надсилає запитів на зміну замовлення.
const Tracking=(()=>{
  const steps=['new','confirmed','building','ready','shipping','delivered'];
  const texts=['Майстерня отримала замовлення.','Квіти перевірено й зарезервовано.','Флорист підбирає стебла та формує композицію.',
    'Букет запаковано, стрічку зав’язано.','Кур’єр прямує до одержувача.','Букет у руках одержувача.'];
  const entries=new Map();
  const stamp=()=>new Date().toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'});
  const title=(o,key)=>o.options?.pickup&&key==='delivered'?'Видано':states[key];
  function controls(parent,o){
    entries.set(o.id,o);
    const row=element('div','','chips extras');
    row.innerHTML=action('Відстежити','track',o.id,'pale')+action('Чек · PDF','bill',o.id,'pale');
    if(o.options){
      const details=[o.options.pickup?'Самовивіз':'Доставка · '+money(o.fee||0),o.options.slot,
        o.discount?'Знижка · '+money(o.discount):'',o.options.card?'Листівка «'+o.options.card+'»':''].filter(Boolean);
      parent.append(element('p',details.join(' · '),'caption'));
    }
    parent.append(row);
  }
  go.bill=id=>{
    const o=entries.get(id);
    $('#paper').innerHTML=`<h2>Пелюстка</h2><p>Замовлення №${h(o.id)} · ${h(o.date)}</p>
      ${o.items.map(p=>`<p>${h(p.name)} · ${p.qty} × ${money(p.price)} — ${money(p.qty*p.price)}</p>`).join('')}
      <hr><p>Знижка · ${money(o.discount||0)}　 Доставка · ${money(o.fee||0)}</p>
      <h3>Разом ${money(o.total)}</h3><p>${h(title(o,o.status))} · ${o.options?.payment==='demo'?'Імітація оплати':'Оплата при отриманні'}</p>
      <p>Навчальний зразок. Не є фіскальним чеком.</p>`;
    window.print();
  };
  go.track=id=>open(entries.get(id));
  go.journey=()=>open({id:'ДЕМО',status:'new',items:[productOf(14)],history:[],options:{}},true);

  function mapSVG(){
    let streets='';
    for(let y=-60;y<=370;y+=66)for(let x=-90;x<=640;x+=98)
      streets+=`<rect x="${x}" y="${y}" width="85" height="53" rx="9" fill="${(x+y)%5===0?'#bcd7ab':'#e5dfce'}"/>`;
    return `<svg viewBox="0 0 560 300" role="img" aria-label="Умовний маршрут від майстерні до одержувача">
      <rect width="560" height="300" fill="#fffbef"/><g transform="rotate(-14 280 150)">${streets}</g>
      <path d="M420 -30Q340 80 389 160 T330 340" stroke="#abd6de" stroke-width="57" fill="none"/>
      <path d="M302 155L462 115" stroke="#fffaf0" stroke-width="16"/>
      <path id="road" d="M86 222L160 203L145 143L235 121L250 168L455 116L445 74L493 61" stroke="#14523b" stroke-width="6" fill="none" stroke-dasharray="4 8" stroke-linecap="round"/>
      <g fill="#184633" font-size="14" font-weight="bold"><text x="35" y="260">Майстерня</text><text x="409" y="34">Одержувач</text></g>
      <circle cx="493" cy="61" r="10" fill="#fc8452" stroke="white" stroke-width="4"/>
      <g id="pin"><circle r="23" fill="#193e32" stroke="white" stroke-width="3"/>
      <path fill="#fff" d="M-14 -9H3V5H-14ZM5 -5H10L15 0V5H5Z"/><circle cx="-8" cy="7" r="3" fill="#fff"/><circle cx="9" cy="7" r="3" fill="#fff"/></g>
    </svg>`;
  }
  let timer;
  function open(o,play=false){
    const keys=steps.filter(k=>!o.options?.pickup||k!=='shipping');
    const last=keys.length-1;
    const actual=keys.indexOf(o.status);
    const pic=o.items[0];
    const img=o.shot?`<img alt="Зібраний букет" src="${h(o.shot)}">`:pictureHTML(pic.photo?pic:productOf(pic.id));
    sheet('Шлях замовлення',`<div class="tracking">
      <div><div class="journeyArt"><div id="illustration">${img}</div>
      <div id="routeMap" hidden>${mapSVG()}</div>
      <div class="routeBadge" id="stageBadge"></div></div>
      <p class="caption">Ілюстрація для практики. Маршрут умовний, кур’єр не виїжджає. Перегляд не змінює замовлення.</p></div>
      <div><div class="eyebrow">№${h(o.id)} · ${o.options?.pickup?'Самовивіз':'Доставка'}</div>
      <h3 id="stageTitle"></h3><p id="story"></p>
      <ol class="journeySteps">${keys.map(k=>`<li><span>${title(o,k)}</span><time></time></li>`).join('')}</ol>
      <div class="chips"><button id="playJourney">Показати шлях</button>
      <button id="stepJourney" class="pale">Далі →</button></div>
      <p id="savedStatus" class="caption">${o.id==='ДЕМО'?'Демонстраційний приклад':'Збережений статус · '+title(o,o.status)}</p></div></div>`,true);
    let index=Math.max(0,actual), running=false, started=0, demo=play;
    const road=$('#road');
    const move=t=>{
      const pt=road.getPointAtLength(t*road.getTotalLength());
      $('#pin').setAttribute('transform',`translate(${pt.x} ${pt.y})`);
    };
    function paint(){
      const k=keys[index], cancelled=!demo&&actual<0;
      const showMap=!cancelled&&k==='shipping';
      $('#routeMap').hidden=!showMap;
      $('#illustration').hidden=showMap;
      $('#stageTitle').textContent=cancelled?'Скасовано':title(o,k);
      $('#stageBadge').textContent=cancelled?'Скасовано':(demo?'Ілюстрація':'Історія')+' · '+(index+1)+' / '+keys.length;
      $('#story').textContent=cancelled?'Резерв знято.':o.options?.pickup&&k==='ready'?'Букет чекає в майстерні.':texts[steps.indexOf(k)];
      document.querySelectorAll('.journeySteps li').forEach((li,i)=>{
        const past=o.history?.find(e=>e.status===keys[i]);
        li.className=!cancelled&&i===index?'now':demo?i<index?'complete':'':past?'complete':'';
        li.lastElementChild.textContent=demo?(i<=index?'✓':''):(past?.occurred?eventTime.format(new Date(past.occurred)):'');
      });
      $('#playJourney').textContent=running?'Пауза':demo&&index<last?'Продовжити':demo?'Ще раз':'Показати шлях';
      $('#stepJourney').textContent=index===last?'Спочатку':'Далі →';
      if(showMap)move(.48);
      if(!reduced.matches)$('#story').animate([{opacity:0},{opacity:1}],{duration:360});
    }
    function stop(){clearInterval(timer);running=false}
    function run(){
      stop();
      if(!demo||index===last)index=0;
      demo=running=true;started=performance.now();paint();
      timer=setInterval(()=>{
        if(!$('#sheet').open||!$('#road'))return stop();
        const moving=keys[index]==='shipping';
        const t=(performance.now()-started)/(moving?4700:2350);
        if(moving&&!reduced.matches)move(Math.min(1,t));
        if(t>=1){
          started=performance.now();index++;
          if(index===last)stop();
          paint();
        }
      },80);
    }
    $('#playJourney').onclick=()=>{if(running){stop();paint()}else run()};
    $('#stepJourney').onclick=()=>{stop();demo=true;index=(index+1)%keys.length;paint()};
    $('#sheet').addEventListener('close',stop,{once:true});
    stop();paint();if(play&&!reduced.matches)run();
  }
  return {controls,open};
})();
