// Спільні елементи інтерфейсу та синхронізація з майстернею.
const escapeText = value => String(value??'').replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const h = escapeText;
const action = (label,name,id='',cls='') => `<button type="button" class="${cls}" data-go="${name}" data-id="${h(id)}">${h(label)}</button>`;
const productOf = id => bouquets.find(p=>p.id===Number(id));
const pictureHTML = p => p ? photo(p).outerHTML : '';
const go = {};
const data = {role:'guest',settings:{fee:0},reviews:[],promos:[],discount:0,paid:0,profile:{}};
const closeAll = () => document.querySelectorAll('dialog[open]').forEach(d=>d.close());
function sheet(title,body,wide=false) {
  $('#sheetTitle').textContent=title;
  $('#sheetBody').innerHTML=body;
  $('#sheet').classList.toggle('wide',wide);
  if(!$('#sheet').open) $('#sheet').showModal();
  $('#sheet').scrollTop=0;
  return $('#sheetBody');
}
$('#xSheet').append(icon('close'));
$('#xSheet').onclick=()=>$('#sheet').close();

let toastTimer;
function toast(message) {
  const node=$('#toast');
  const open=[...document.querySelectorAll('dialog[open]')];
  (open.find(d=>d.contains(document.activeElement))||open.at(-1)||document.body).append(node);
  node.hidden=false;node.textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{node.hidden=true;document.body.append(node)},3500);
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-go]');
  if(!b||!go[b.dataset.go])return;
  try {await go[b.dataset.go](b.dataset.id,b)} catch(err){toast(err.message)}
});

async function scaledImage(file) {
  if(!file?.size)return null;
  if(file.size>9000000 || !['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Виберіть JPG, PNG або WebP до 9 МБ.');
  const img=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const size=Math.min(img.width,img.height);
  canvas.width=canvas.height=Math.min(640,size);
  canvas.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,canvas.width,canvas.height);
  img.close();return canvas.toDataURL('image/jpeg',.82);
}

const Studio=window.Studio=(()=>{
  const defaults=bouquets.slice();
  let restored=false,serial=0;
  const palette=['Білий','Різнобарвний','Рожевий','Рожевий','Жовтий','Жовтий','Рожевий','Фіолетовий','Білий','Рожевий','Різнобарвний','Різнобарвний','Бордовий','Персиковий','Білий','Червоний','Білий','Фіолетовий','Білий','Жовтий','Рожевий'];
  const color=p=>palette[p.id-1]||'Різнобарвний';
  for(const name of new Set(palette)) $('#colorFilter').add(new Option(name,name));
  const occasions={'День народження':()=>true,'Побачення':p=>/Рожевий|Червоний|Бордовий|Персиковий/.test(color(p)),
    'Весілля':p=>/Білий|Рожевий/.test(color(p)),'Річниця':p=>p.price>1000};
  const fields=[...document.querySelectorAll('#searches input,#searches select')];
  fields.forEach(f=>f.oninput=()=>render());
  go.clear=()=>{fields.forEach(f=>f.value='');filter='Усі';render()};
  function matches(p){
    const [q,min,max,c,size,event]=fields.map(f=>f.value.trim());
    return (p.name+' '+p.type).toLowerCase().includes(q.toLowerCase()) && (!c||c===color(p))
      && (!min||p.price>=+min) && (!max||p.price<=+max) && (!event||occasions[event](p))
      && (!size || p.stems && (size==='1'?p.stems<=10:size==='2'?p.stems>10&&p.stems<=20:p.stems>20));
  }

  async function refresh(){
    const current=++serial;
    if(!server){
      $('#account').textContent='Обране';
      $('#account').onclick=()=>go.favorites();
      $('#myOrders').textContent='Шлях замовлення';
      $('#myOrders').onclick=()=>go.journey();
      $('#myOrders').parentElement.nextElementSibling.textContent='Ілюстрація доставки';
      $('#delivery details:last-child p').textContent='Спробуйте оформити букет і натисніть «Відстежити». Це демонстрація без реальної оплати й доставки.';
      data.promos=[{code:'KVITY10',percent:10}];
      for(const p of read('petal.mixes'))if(!productOf(p.id)&&p.design)bouquets.push(p);
      $('#fillSample').hidden=false;
    }
    if(!restored){restoreCart();restored=true}
    render();showRecent();
  }
  function read(key){
    try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}
  }
  function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
  const favs=()=>member ? data.profile.favorites||[] : read('petal.fav');
  const favorite=p=>action(favs().includes(p.id)?'♥':'♡','heart',p.id,'heart');
  const available=p=>p.active!==0&&p.available!==0;
  go.heart=async id=>{
    id=+id;
    const list=favs(),has=list.includes(id);
    const next=has?list.filter(x=>x!==id):[id,...list].slice(0,200);
    if(member){
      const profile={...data.profile,favorites:next};
      await api('profile','POST',profile);
      data.profile=profile;
    }else save('petal.fav',next);
    render();
    document.querySelectorAll('.heart[data-id="'+id+'"]').forEach(b=>b.textContent=has?'♡':'♥');
    toast(has?'Вилучено з обраного':'Збережено в обраному');
  };
  const productList=list=>list.map(p=>`<div class="minirow">${pictureHTML(p)}<div><b>${h(p.name)}</b><div>${money(p.price)}</div></div>${action('Відкрити','inspect',p.id,'pale')}</div>`).join('');
  go.favorites=()=>{
    const items=favs().map(productOf).filter(Boolean);
    sheet('Обране',productList(items)||'<p>Тут з’являться букети, які ви позначите сердечком.</p>');
  };
  go.inspect=id=>{closeAll();preview(productOf(id))};
  go.put=id=>{closeAll();change(productOf(id),1)};
  const recent=()=>read('petal.recent').map(productOf).filter(p=>p&&p.active!==0&&!p.design);
  function showRecent(){
    const list=recent();
    $('#recent').innerHTML=list.length?`<h3>Ви переглядали</h3><div class="chips">${list.map(p=>action(p.name,'inspect',p.id,'pale')).join('')}</div>`:'';
  }
  const comments=p=>data.reviews.filter(r=>r.product===p.id);
  function enrich(card,p,add){
    const reviews=comments(p);
    const label=!available(p)?'Немає в наявності':reviews.length?'★ '+(reviews.reduce((s,r)=>s+r.stars,0)/reviews.length).toFixed(1):
      p.id>21?'Новинка':data.hot===p.id?'Хіт продажів':data.discount?'−'+data.discount+'% у кошику':'';
    card.insertAdjacentHTML('beforeend',favorite(p)+(label?`<span class="tag">${label}</span>`:''));
    card.querySelector('.heart').setAttribute('aria-label','Обране · '+p.name);
    add.disabled=!available(p);
  }
  function previewCard(panel,p){
    if(!p.design){save('petal.recent',[p.id,...recent().filter(x=>x!==p).map(x=>x.id)].slice(0,5));showRecent()}
    const related=bouquets.filter(x=>x!==p&&x.type===p.type&&available(x)&&!x.design).slice(0,2);
    panel.insertAdjacentHTML('beforeend',`<p>${h(p.description)}</p><div class="chips">
      ${available(p)?action('До кошика','put',p.id):'Немає в наявності'}${favorite(p)}
      ${p.design?action('Змінити склад','editMix',p.id,'pale'):(server?action('Залишити відгук','review',p.id,'pale'):'')+action('Посилання','link',p.id,'pale')}</div>
      ${comments(p).map(r=>`<blockquote>${'★'.repeat(r.stars)} · ${h(r.text)}${r.photo?`<img class="attached" src="${h(r.photo)}" alt="Фото до відгуку">`:''}</blockquote>`).join('')}
      ${related.length?'<h3 class="also">Схожі букети</h3>'+productList(related):''}`);
  }
  go.link=async id=>{
    const link=new URL('#item-'+id,location.href).href;
    try{await navigator.clipboard.writeText(link);toast('Посилання скопійовано')}
    catch{sheet('Посилання на букет','<input readonly aria-label="Адреса" value="'+h(link)+'">');$('#sheetBody input').select()}
  };
  go.review=id=>{
    if(!member)return toast('Увійдіть, щоб залишити відгук.');
    sheet('Ваш відгук',`<form id="review"><label>Оцінка<select name="stars">${[5,4,3,2,1].map(n=>`<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></label><label>Враження<textarea maxlength="500" required name="text"></textarea></label><label>Фото за бажанням<input type="file" name="pic" accept="image/jpeg,image/webp,image/png"></label><button>На модерацію</button></form>`);
    bindForm('#review',async f=>{
      await api('review','POST',{product:+id,stars:+f.stars,text:f.text,photo:await scaledImage(f.pic)});
      $('#sheet').close();toast('Відгук надіслано на перевірку.');
    });
  };

  function options(){
    return {payment:$('#payment').value,slot:$('#slot').value,pickup:$('#method').value==='pickup',
      promo:$('#promo').value.trim().toUpperCase(),note:$('#courierNote').value,anonymous:$('#anonymous').checked,card:$('#giftCard').value};
  }
  function quote(){
    const o=options();
    const promo=data.promos.find(p=>p.code===o.promo);
    const percent=Math.max(promo?.percent||0,data.discount);
    const fee=o.pickup?0:data.settings.fee;
    const sum=total()-Math.floor(total()*percent/100)+fee;
    $('#quote').innerHTML=`<p class="caption">${o.promo&&!promo?'Промокод не діє. ':''}Доставка ${money(fee)} · Знижка ${percent}%</p><div class="line"><b>До сплати</b><strong>${money(sum)}</strong></div>`;
    $('#payDemo').hidden=o.payment!=='demo';
    $('#shippingBlock').hidden=o.pickup;
    $('#address').required=!o.pickup;
    if(o.pickup)hideMap();
    return sum;
  }
  $('#method').onchange=$('#payment').onchange=$('#promo').oninput=quote;
  function fillProfile(){
    const p=data.profile;
    $('#customer').value=p.name||'';
    $('#phone').value=p.phone?digits(p.phone):'';
    $('#address').value=p.addresses?.split('\n')[0]||'';
  }
  $('#recipient').onchange=()=>{
    if($('#recipient').value==='self')fillProfile();
    else for(const s of ['#customer','#phone','#address'])$(s).value='';
  };
  go.sample=()=>{
    $('#customer').value='Марія';$('#phone').value='000000000';
    $('#address').value='Навчальна вулиця, 5';$('#date').value=kyivTomorrow();
    $('#payment').value='demo';quote();
  };
  function prepare(first){
    $('#addresses').replaceChildren(...(data.profile.addresses||'').split('\n').filter(Boolean).map(a=>new Option(a,a)));
    if(first&&!$('#customer').value&&$('#recipient').value==='self')fillProfile();
    if(!server||data.promos.some(p=>p.code==='KVITY10'))$('#promo').placeholder='Приклад · KVITY10';
    quote();
  }
  function confirmed(panel,payload,result,summary){
    const o={...payload,id:result.id,status:'new',total:result.total,created:new Date().toISOString(),
      history:[{status:'new',occurred:new Date().toISOString()}],
      items:[...cart].map(([p,qty])=>({...p,qty})),discount:total()+(payload.options.pickup?0:data.settings.fee)-result.total,
      fee:payload.options.pickup?0:data.settings.fee};
    Tracking.controls(panel,o);
    if(payload.options.payment==='demo')panel.insertAdjacentHTML('beforeend','<p class="caption">Імітація оплати завершена. Кошти не списано.</p>');
    refresh();
  }
  return {refresh,toast,matches,enrich,preview:previewCard,prepare,options,quote,confirmed,productList,
    receipt:(card,o)=>Tracking.controls(card,o),color,available,occasions};
})();

function bindForm(selector,save){
  $(selector).onsubmit=async e=>{
    e.preventDefault();
    const f=e.currentTarget;
    if(f.inert)return;
    f.inert=true;
    try{await save(Object.fromEntries(new FormData(f)))}catch(error){toast(error.message)}
    finally{f.inert=false}
  };
}
go.theme=()=>{
  function choose(){
    sheet('Оформлення',`<p>Виберіть палітру для вітрини, кошика та кабінету.</p>
      <div class="palette">${Object.entries(Appearance.colors).map(([k,[name,bg,ink]])=>
        `<button data-go="tint" data-id="${k}" aria-pressed="${Appearance.current===k}"><span style="--bg:${bg};--fg:${ink}">✿</span>${name}</button>`).join('')}</div>
      <p class="caption">Вибір збережеться в цьому браузері. «Як у системі» враховує режим пристрою.</p>
      <div class="line">${action('Початкова тема','tint','peach','pale')}${action('Готово','done')}</div>`);
  }
  go.tint=k=>{Appearance.apply(k,true);choose()};
  choose();
};
go.done=()=>$('#sheet').close();
go.menu=()=>{
  sheet('Пелюстка',`<div class="menulist">
    <a href="#catalog">Колекція букетів</a><a href="#mix">Конструктор 3D</a>
    ${action('Обране','favorites')+action('Підібрати букет','helper')}
    ${action('Шлях замовлення','journey')+action('Оформлення','theme')}
    <a href="#delivery">Доставка, оплата та догляд</a><a href="#contacts">Майстерня</a>
    </div>`).querySelectorAll('a').forEach(l=>l.onclick=closeAll);
};
go.helper=()=>{
  sheet('Підібрати букет',`<div class="balance">Я підберу квіти за кольором, приводом та бюджетом. Який букет шукаєте?</div>
   <form id="helper"><label>Побажання<input name="wish" placeholder="Рожеві на день народження до 2000 грн" required></label><button>Підібрати</button></form>
   <p class="caption">Локальний помічник шукає ключові слова в каталозі.</p><div id="answers"></div>`);
  bindForm('#helper',f=>{
    const t=f.wish.toLowerCase().replace(/(\d)\s+(?=\d{3})/g,'$1');
    const budget=+(t.match(/\d{3,6}/)?.[0]||1000000);
    const c=['біл','рожев','червон','бордов','жовт','персик','фіолет'].find(s=>t.includes(s));
    const kind=['троянд','анемон','жоржин','хризантем','півон','соняш','тюльпан','бузок'].find(s=>t.includes(s));
    const occasion= t.includes('весіл')?'Весілля':t.includes('побач')?'Побачення':t.includes('річниц')?'Річниця':'День народження';
    const list=bouquets.filter(p=>Studio.available(p)&&!p.design&&p.price<=budget&&(!c||Studio.color(p).toLowerCase().startsWith(c))&&
      (!kind||p.type.toLowerCase().includes(kind))&&Studio.occasions[occasion](p)).sort((a,b)=>a.price-b.price);
    $('#answers').innerHTML=Studio.productList(list.slice(0,4))||'Не знайшлося точних збігів. Спробуйте змінити колір або бюджет.';
  });
};
function navigate(){
  const key=location.hash.slice(1);
  const area=$('#area');
  const custom=key==='mix';
  $('#area').hidden=!custom;$('main').hidden=custom;
  area.replaceChildren();
  closeAll();
  if(custom){
    scrollTo(0,0);
    Bouquet.open(area);
  }else{
    fitWords();
    const product=key.startsWith('item-')&&productOf(key.slice(5));
    if(product&&!product.design&&product.active!==0){
      $('#catalog').scrollIntoView();
      preview(product);
    }else (document.getElementById(key)||document.body).scrollIntoView();
  }
}
window.addEventListener('hashchange',navigate);
render();
window.addEventListener('DOMContentLoaded',async()=>{
  await Studio.refresh();
  if(location.hash)navigate();
  if(location.protocol!=='file:'&&'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
});
