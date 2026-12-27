const {bouquets, flowers, maxLines} = catalog;
const $ = selector => document.querySelector(selector);
const cart = new Map();
const cartKey = 'peliustka.cart.v1';
function saveCart() {
  $('#basketCount').textContent = [...cart.values()].reduce((a,b) => a+b, 0);
  try {
    localStorage.setItem(cartKey, JSON.stringify([...cart].map(([p,qty]) => [p.id,qty])));
  } catch { /* У приватному режимі кошик лишається в пам’яті. */ }
}
function restoreCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey) || '[]');
    for (const [id,qty] of saved.slice(0,maxLines)) {
      const product = bouquets.find(p => p.id === id);
      if (product && Number.isInteger(qty) && qty >= 1 && qty <= 99) cart.set(product,qty);
    }
  } catch { cart.clear(); }
  saveCart();
}
let filter = 'Усі';
const money = value => value.toLocaleString('uk-UA') + ' ₴';

function button(text, action, label = text) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = text;
  el.setAttribute('aria-label', label);
  el.onclick = action;
  return el;
}

// Усі піктограми мають спільний центр (12, 12) незалежно від шрифту.
const iconPaths = {
  close:'M6 6L18 18M6 18L18 6', plus:'M5 12H19M12 5V19', minus:'M5 12H19',
  refresh:'M20 5V10H15M20 10a8.3 8.3 0 1 0-.8 6',
  chevron:'M5 9l7 7 7-7',
  calendar:'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
  repeat:'M3 5v6h6M3.6 10a8.5 8.5 0 1 1 1.2 7',
  photo:'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5M15 9h.1'
};
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('icon');
  const path = document.createElementNS(ns,'path');
  path.setAttribute('d',iconPaths[name]);
  svg.append(path);
  return svg;
}
function iconButton(name, action, label) {
  const el = button('',action,label);
  el.className = 'roundIcon';
  el.append(icon(name));
  return el;
}
$('#close').append(icon('close'));

function bouquetInfo(p) {
  const quantity = p.stems ? ' · ' + p.stems + ' квітів' : '';
  return p.type + quantity + ' · ' + money(p.price);
}

// Локальне фото має пріоритет перед онлайн-версією.
function photo(product) {
  const img = new Image();
  img.alt = product.type + ' — ' + product.name;
  if (product.photo?.startsWith('api/image/') || product.photo?.startsWith('data:image/jpeg;base64,')) {
    img.src = product.photo;
    return img;
  }
  if (product.tile != null) {
    // На спільній ілюстрації три квадратні зображення поруч.
    img.src = 'images/bouquets/' + product.photo + '.webp';
    img.className = 'variety-photo';
    img.style.objectPosition = (product.tile*50) + '% center';
    return img;
  }
  img.onerror = () => {
    img.onerror = () => {
      img.onerror = null;
      img.alt = product.name + ' · Фото недоступне';
    };
    img.src = 'https://images.unsplash.com/' + product.photo + '?w=1200&q=84&fit=crop&fm=jpg';
  };
  img.src = 'images/catalog/' + product.photo + '.webp';
  return img;
}

function openPanel(title) {
  $('#orderForm').hidden = true;
  $('#popup').classList.remove('ordering');
  $('#orderPhotos').hidden = true;
  $('#orderPhotos').replaceChildren();
  $('#title').textContent = title;
  $('#body').replaceChildren();
  if (!$('#popup').open) $('#popup').showModal();
  $('#popup').scrollTop = 0;
  return $('#body');
}

function preview(product) {
  const panel = openPanel(product.name);
  const text = document.createElement('p');
  text.textContent = bouquetInfo(product);
  panel.append(photo(product),text);
  Studio.preview(panel,product);
}

function picture(product) {
  const el = button('', () => preview(product), 'Розглянути букет ' + product.name);
  el.className = 'photo';
  el.append(photo(product));
  return el;
}

function render() {
  $('#filters').replaceChildren();
  const visible = bouquets.filter(p => !p.design && p.active!==0);
  for (const category of new Set(['Усі', ...visible.map(p => p.type)])) {
    const option = button(category, () => { filter = category; render(); });
    option.setAttribute('aria-pressed', String(category === filter));
    $('#filters').append(option);
  }
  const products = visible.filter(p => (filter === 'Усі' || p.type === filter) && Studio.matches(p));
  products.sort((a,b) => (a.price - b.price) * Number($('#sort').value));
  $('#grid').replaceChildren();
  for (const p of products) {
    const card = document.createElement('article');
    const line = document.createElement('div');
    line.className = 'line';
    const description = document.createElement('div');
    description.innerHTML = '<h3></h3><p></p>';
    description.querySelector('h3').textContent = p.name;
    description.querySelector('p').textContent = bouquetInfo(p);
    const add = iconButton('plus', () => change(p,1), 'Додати ' + p.name);
    line.append(description, add);
    card.append(picture(p), line);
    Studio.enrich(card,p,add);
    $('#grid').append(card);
  }
  if (!products.length) $('#grid').textContent='Немає збігів. Спробуйте змінити фільтри.';
}

function change(p, delta) {
  if (delta>0 && ((cart.get(p)||0) >= p.available || p.active===0)) return Studio.toast('Недостатньо квітів на складі.');
  if (delta>0) $('#basketCount').animate([{transform:'scale(1.36)'},{transform:'scale(1)'}],{duration:280});
  if (!cart.has(p) && cart.size >= maxLines) {
    showCart();
    const error = document.createElement('p');
    error.setAttribute('role','alert');
    error.textContent = 'В одному замовленні може бути до ' + maxLines + ' різних букетів. Щоб додати інший, вилучіть один із кошика.';
    $('#body').prepend(error);
    return;
  }
  const editing = $('#popup').open && !$('#orderForm').hidden;
  const previousScroll = $('#popup').scrollTop;
  const focusLabel = document.activeElement.closest('.item button')?.getAttribute('aria-label');
  const count = Math.min(99, (cart.get(p) || 0) + delta);
  if (count > 0) cart.set(p, count);
  else cart.delete(p);
  saveCart();
  showCart(editing);
  if (focusLabel) {
    const controls = [...document.querySelectorAll('.item button')];
    const follow = controls.find(b => b.getAttribute('aria-label') === focusLabel && !b.disabled);
    (follow || $('#close')).focus({preventScroll:true});
  }
  if (editing || focusLabel) $('#popup').scrollTop = previousScroll;
}

function total() {
  return [...cart].reduce((sum,[p,n]) => sum + p.price*n, 0);
}

function showCart(editing = false) {
  const panel = openPanel('Кошик');
  if (!cart.size) {
    panel.textContent = 'Кошик поки порожній.';
    return;
  }
  for (const [p,n] of cart) {
    const row = document.createElement('div');
    row.className = 'item';
    const name = document.createElement('div');
    name.className = 'itemName';
    const label = document.createElement('strong');
    label.textContent = p.name;
    const cost = document.createElement('span');
    cost.textContent = (p.stems ? p.stems + ' квітів · ' : '') + money(p.price*n);
    name.append(label,cost);
    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    const count = document.createElement('output');
    count.textContent = n;
    count.setAttribute('aria-label','Кількість: ' + p.name);
    const more = iconButton('plus',()=>change(p,1),'Збільшити: '+p.name);
    more.disabled = n >= 99;
    stepper.append(iconButton('minus',()=>change(p,-1),'Зменшити: '+p.name),count,more);
    if (!editing) row.append(photo(p));
    row.append(name,stepper);
    panel.append(row);
  }
  const sum = document.createElement('p');
  sum.className = 'cartTotal';
  const amount = document.createElement('strong');
  amount.textContent = money(total());
  sum.append('Разом',amount);
  panel.append(sum);
  if (editing) checkout(false);
  else panel.append(button('Оформити', event => {
    event.currentTarget.remove();
    checkout(true);
  }));
}

function checkout(firstOpen) {
  $('#date').min = kyivTomorrow();
  $('#mode').textContent = !server ? 'Демонстрація без сервера. Замовлення не зберігається, використовуйте тестові дані.' :
    (member ? 'Замовлення з’явиться у вашому кабінеті.' : 'Гостьове замовлення. Для історії замовлень увійдіть перед оформленням.') +
    ' Навчальний магазин. Введіть лише вигадані дані або скористайтеся прикладом. Заявку бачитиме майстерня.';
  $('#submit').disabled = false;
  Studio.prepare(firstOpen);
  // По одному зображенню на кожний рядок кошика.
  $('#orderPhotos').replaceChildren(...Array.from(cart.keys(), photo));
  $('#orderPhotos').hidden = false;
  $('#popup').classList.add('ordering');
  $('#orderForm').hidden = false;
  $('#error').textContent = '';
  if (typeof map !== 'undefined' && map) map.invalidateSize();
  if (firstOpen && matchMedia('(min-width: 721px)').matches) $('#customer').focus();
  if (firstOpen && matchMedia('(max-width: 720px)').matches) {
    $('#orderPhotos').scrollIntoView({block:'nearest'});
  }
}


const kyivZone = (() => {
  try { new Intl.DateTimeFormat('uk-UA',{timeZone:'Europe/Kyiv'}); return 'Europe/Kyiv'; }
  catch { return 'Europe/Kiev'; }
})();
function kyivTomorrow() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: kyivZone, year:'numeric', month:'numeric', day:'numeric'
  }).formatToParts(new Date());
  const part = name => Number(parts.find(p => p.type === name).value);
  return new Date(Date.UTC(part('year'), part('month')-1, part('day')+1)).toISOString().slice(0,10);
}

async function api(path, method = 'GET', data) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('/api/' + path, {
      method, cache:'no-store', signal:controller.signal,
      headers: data ? {'Content-Type':'application/json'} : {},
      body: data ? JSON.stringify(data) : undefined
    });
    if (response.status === 204) return null;
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      const errors = {
        400:'Перевірте введені дані.', 401: path === 'auth' ? 'Перевірте логін та пароль.' : 'Увійдіть знову.',
        403:'Недостатньо прав.', 429:'Забагато запитів. Спробуйте за хвилину.'
      };
      const error = new Error(result?.error || errors[response.status] || 'Сервіс тимчасово недоступний. Спробуйте ще раз.');
      error.status = response.status;
      throw error;
    }
    return result;
  } catch (error) {
    if (error.status) throw error;
    throw new Error('Немає відповіді сервера. Перевірте з’єднання та спробуйте ще раз.');
  } finally { clearTimeout(timeout); }
}

function requestKey() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('')
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
}
let pending = null, saving = false;
$('#orderForm').onsubmit = async event => {
  event.preventDefault();
  if (!cart.size || saving) return;
  const summary = [...cart].map(([p,n]) => p.name+' × '+n).join(', ');
  const payload = {
    name: $('#customer').value.trim(), phone: '+380'+$('#phone').value,
    address: $('#method').value==='pickup'?'Самовивіз':$('#address').value.trim(), date: $('#date').value,
    options: Studio.options(),
    items: [...cart].map(([p,qty]) => ({id:p.id, qty})), expectedTotal:Studio.quote(), expectedAccount:member || ''
  };
  // При повторі тієї самої форми використовуємо той самий ключ.
  const contents = JSON.stringify(payload);
  if (pending?.contents !== contents) pending = {contents, id:requestKey()};
  saving = true;
  $('#error').textContent = '';
  $('#submit').textContent = 'Зберігаємо…';
  $('#popup').inert = true;
  $('#popup').oncancel = e => e.preventDefault();
  try {
    const result = server ? await api('orders','POST',{...payload,requestId:pending.id}) :
      {id:'ДЕМО-'+Date.now().toString().slice(-5),total:payload.expectedTotal};
    if (!result?.id || !Number.isSafeInteger(result.total)) throw new Error('Не отримано підтвердження сервера.');
    const panel = openPanel('Замовлення №' + result.id);
    panel.textContent = summary + '. Разом: ' + money(result.total) + '. Доставка: ' +
      payload.date.split('-').reverse().join('.') + '.';
    const hint = document.createElement('p');
    hint.textContent = !server ? 'Ілюстрація. Дані форми не надіслано й не збережено.' : member ? 'Збережено. Статус доступний у кабінеті.' : 'Збережено. Запишіть номер гостьового замовлення.';
    panel.append(hint);
    Studio.confirmed(panel,payload,result,summary);
    pending = null;
    cart.clear();
    saveCart();
    $('#orderForm').reset();
  } catch (error) {
    $('#error').textContent = error.message;
    $('#date').min = kyivTomorrow();
  } finally {
    saving = false;
    $('#submit').textContent = 'Підтвердити';
    $('#popup').inert = false;
    $('#popup').oncancel = null;
  }
};
$('#popup').addEventListener('close',()=>{
  if(location.hash.startsWith('#item-'))history.replaceState(null,'','#catalog');
});
$('#close').onclick = () => $('#popup').close();
$('#basket').onclick = () => showCart();
$('#sort').onchange = render;

// Вітрина та сітка використовують ті самі об’єкти з каталогу.
const varieties = flowers.map(f => bouquets.filter(p => p.photo === f.key));
let flowerIndex = 0, selected, updateModel;
const canvas = $('#flower3d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

for (const [index, flower] of flowers.entries()) {
  const word = document.createElement('span');
  word.textContent = flower.name;
  $('#words').append(word);

  const option = button('', () => chooseFlower(index), flower.name);
  option.title = flower.name;
  const image = new Image();
  image.alt = '';
  image.src = 'images/thumbnails/' + varieties[index][0].key + '-thumb.webp';
  option.append(image);
  $('#flowers').append(option);
}

// Назви мають різну довжину, але завжди займають ширину вітрини.
function fitWords() {
  const width = $('#words').clientWidth;
  for (const word of $('#words').children) {
    word.style.setProperty('--fit',width/word.offsetWidth);
  }
}
window.addEventListener('resize',fitWords);
fitWords();

function showStill() {
  $('#still').src = 'images/showcase/' + selected.key + '.webp';
  $('#still').alt = flowers[flowerIndex].name + ' ' + selected.name;
}

function chooseVariety(product,initial = false) {
  selected = product;
  $('#details h1').textContent = product.name;
  $('#details p').textContent = product.description;
  $('#price').textContent = money(product.price);
  $('#buy').disabled = product.active===0 || product.available===0;
  $('#stems').textContent = 'Букет · ' + product.stems + ' квітів';
  document.querySelectorAll('#varieties button').forEach((el,i) => {
    el.setAttribute('aria-pressed',varieties[flowerIndex][i] === product);
  });
  if (!initial && !reduced.matches) $('#details').animate([{opacity:0},{opacity:1}],{duration:420});
  if (updateModel) updateModel(product.key);
  if (!canvas.parentElement.classList.contains('ready') && (!initial || reduced.matches)) showStill();
}

function chooseFlower(index,initial = false) {
  flowerIndex = (index+flowers.length)%flowers.length;
  $('#counter').textContent = String(flowerIndex+1).padStart(2,'0') + ' / ' + String(flowers.length).padStart(2,'0');
  document.querySelectorAll('#words span').forEach((word,i) => {
    word.classList.toggle('active',i === flowerIndex);
  });
  document.querySelectorAll('#flowers button').forEach((el,i) => {
    el.setAttribute('aria-pressed',i === flowerIndex);
  });
  $('#varieties').replaceChildren();
  for (const p of varieties[flowerIndex]) {
    const option = button(p.name, () => chooseVariety(p));
    option.style.setProperty('--petal', p.color);
    option.title = p.name;
    $('#varieties').append(option);
  }
  chooseVariety(varieties[flowerIndex][0],initial);
}

$('#previous').onclick = () => chooseFlower(flowerIndex-1);
$('#next').onclick = () => chooseFlower(flowerIndex+1);
$('#buy').onclick = () => change(selected,1);
chooseFlower(0,true);

async function startShowcase() {
  try {
    if(location.protocol!=='file:') updateModel = await createFlower(canvas);
    if (updateModel) {
      updateModel(selected.key);
      return;
    }
  } catch {
    // Якщо 3D не запускається, показуємо локальну ілюстрацію.
  }
  showStill();
}
canvas.addEventListener('webglcontextlost',showStill);
startShowcase();
