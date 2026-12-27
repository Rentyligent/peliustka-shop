// Код країни знаходиться поза редагованим полем.
const phone = $('#phone');
function digits(value) {
  let n = value.replace(/\D/g, '');
  if (n.startsWith('380') && n.length === 12) n = n.slice(3);
  if (n.startsWith('0') && n.length === 10) n = n.slice(1);
  return n;
}
phone.oninput = () => {
  const clean = digits(phone.value);
  if (clean !== phone.value) phone.value = clean;
};
phone.onpaste = e => {
  e.preventDefault();
  const value = e.clipboardData.getData('text');
  if (value.replace(/\D/g,'').length >= 9) phone.value = digits(value);
  else phone.setRangeText(digits(value),
    phone.selectionStart,phone.selectionEnd,'end');
};

const address = $('#address'), note = $('#hint'), results = $('#results');
let map, marker, loadingMap, selectedPoint;
let directory, searchVersion = 0;

// Завантажуємо довідник з нашого сайту лише під час першого пошуку.
function getStreets() {
  if (directory) return directory;
  directory = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'data/kyiv-addresses.js';
    const timer = setTimeout(fail, 15000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      directory = null;
      reject(new Error('Довідник не завантажився'));
    }
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timer);
      if (!window.kyivStreets?.length) return fail();
      resolve(window.kyivStreets.map(([name, aliases, lat, lon, houses]) => ({
        name, lat, lon, houses, keys: [name, ...aliases].map(streetKey)
      })));
    };
    document.head.append(script);
  });
  return directory;
}

// У довіднику є українські, попередні й альтернативні назви.
function streetKey(text) {
  const types = {
    вул:'вулиця', vul:'вулиця', ул:'вулиця', vul:'вулиця', улица:'вулиця', street:'вулиця',
    пр:'проспект', просп:'проспект', avenue:'проспект',
    пров:'провулок', пер:'провулок', переулок:'провулок', lane:'провулок',
    бул:'бульвар', boulevard:'бульвар', пл:'площа', площадь:'площа'
  };
  const words = text.toLowerCase().replace(/['ʼ’`]/g, '')
    .replace(/пр[-–]т/g,'проспект').replace(/б[-–]р/g,'бульвар')
    .split(/[^\p{L}\d]+/u).filter(w => w && !['м','г','місто','город','київ','киев','kyiv','kiev','буд','будинок','дом','д'].includes(w))
    .map(w => Object.hasOwn(types,w) ? types[w] : w);
  const kind = words.find(w => ['вулиця','проспект','провулок','бульвар','площа','узвіз','шосе'].includes(w));
  return {kind, text:words.filter(w => w!==kind).join(' ')};
}

function houseKey(value) {
  const letters = {a:'а',b:'в',c:'с',e:'е',k:'к',m:'м',o:'о',p:'р',t:'т',x:'х'};
  return value.toLowerCase().replace(/[\s.‑–-]/g,'').replace(/[a-z]/g, c => letters[c] || c);
}

const flatSuffix = /,?\s+(?:кв\.?|квартира|під['’]їзд)\s*\d.*$/iu;
function searchStreets(streets, input) {
  const line = input.trim().replace(flatSuffix,'');
  const number = line.match(/(?:^|[\s,№.])(\d+(?:\s*[-–/]?\s*[а-яіїєґa-z])?(?:\s*[/-]\s*\d+[а-яіїєґa-z]?)?(?:\s*к\d+)?)$/iu);
  const query = streetKey(number ? line.slice(0,number.index) : line);
  const wanted = houseKey(number?.[1] || '');
  const matches = [];
  if (query.text.length < 2) return {matches, message:'Введіть назву вулиці, наприклад «Хрещатик, 36».'};
  const words = query.text.split(' ');
  for (const street of streets) {
    let score = Infinity;
    for (const key of street.keys) {
      if (query.kind && key.kind && key.kind !== query.kind) continue;
      if (!words.every(w => key.text.includes(w))) continue;
      score = Math.min(score, key.text===query.text ? 0 : key.text.startsWith(query.text) ? 1 : 2);
    }
    if (score === Infinity) continue;
    const house = wanted && street.houses.find(h => houseKey(h[0])===wanted);
    // Для наріжних будинків 10/40 може відповідати запиту «10».
    if (wanted && !house) {
      for (const [num,lat,lon] of street.houses) {
        if (houseKey(num).startsWith(wanted+'/')) matches.push({street:street.name,num,lat,lon,score:score+3});
      }
    }
    const [num,lat,lon] = house || ['',street.lat,street.lon];
    matches.push({street:street.name,num,lat,lon,score:score+(wanted && !house ? 5 : 0)});
  }
  matches.sort((a,b) => a.score-b.score || a.street.length-b.street.length);
  if (!matches.length) return {matches,message:'Такої вулиці в довіднику Києва немає. Перевірте назву або введіть адресу вручну.'};
  if (wanted && !matches[0].num) {
    return {matches:[],near:matches[0],message:'Вулицю знайдено, але цього номера немає в довіднику. Перевірте будинок або залиште введену адресу.'};
  }
  const choices = matches.filter(m => !wanted || m.num).slice(0,6);
  return {matches:choices, message:'Виберіть адресу зі списку.'};
}

// Наближена відстань у метрах на широті Києва. Далекі адреси не підставляємо.
function nearestHouse(streets, point) {
  let best = 130 ** 2, nearest;
  for (const street of streets) {
    for (const [num,lat,lon] of street.houses) {
      const distance = ((lat-point.lat)*111200)**2 + ((lon-point.lng)*70900)**2;
      if (distance < best) {
        best = distance;
        nearest = {street:street.name,num,lat,lon};
      }
    }
  }
  return nearest;
}

function pin(point) {
  selectedPoint = point;
  if (!map) return;
  marker?.remove();
  marker = null;
  if (!point) return;
  const coords = [point.lat,point.lon];
  if (point.zoom) map.setView(coords,point.zoom);
  marker = L.circleMarker(coords, {radius:9,color:'white',weight:3,fillColor:'#135338',fillOpacity:1}).addTo(map);
}

function openMap() {
  $('#location').hidden = false;
  $('#showMap').textContent = 'Сховати мапу';
  $('#showMap').setAttribute('aria-expanded','true');
  if (map) { map.invalidateSize(); return; }
  if (loadingMap) return;
  loadingMap = true;
  note.textContent = 'Натисніть на мапу або введіть адресу й натисніть «Знайти».';
  const script = document.createElement('script');
  script.src = 'vendor/leaflet/dist/leaflet.js';
  script.onerror = () => {
    loadingMap = false;
    $('#map').hidden = true;
    if (!results.childElementCount) note.textContent = 'Мапа недоступна. Пошук за назвою працює окремо.';
  };
  script.onload = () => {
    $('#map').hidden = false;
    map = L.map('map').setView([50.4501,30.5234],13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    map.on('click', e => lookup(e.latlng));
    if (selectedPoint) pin(selectedPoint);
  };
  document.head.append(script);
}

function cancelLookup() {
  searchVersion++;
  results.replaceChildren();
}
function labelOf(hit) {
  return [hit.street,hit.num].filter(Boolean).join(', ');
}
function choose(hit,fromMap) {
  cancelLookup();
  const extra = !fromMap && hit.num ? address.value.match(flatSuffix)?.[0] || '' : '';
  address.value = labelOf(hit) + extra;
  if (!fromMap) pin({...hit,zoom:hit.num ? 17 : 15});
  note.textContent = fromMap ? 'Найближчий будинок. Перевірте номер перед оформленням.' :
    hit.num ? 'Перевірте вулицю й номер будинку.' : 'Допишіть номер будинку.';
  if (!hit.num) {
    address.focus();
    address.setSelectionRange(address.value.length,address.value.length);
  }
}
async function lookup(point) {
  cancelLookup();
  const version = searchVersion;
  const input = address.value;
  pin(point ? {lat:point.lat,lon:point.lng} : null);
  note.textContent = 'Шукаємо адресу…';
  let streets;
  try {
    streets = await getStreets();
  } catch {
    if (version===searchVersion) note.textContent = 'Не вдалося завантажити довідник. Повторіть пошук або введіть адресу вручну.';
    return;
  }
  if (version!==searchVersion || input!==address.value) return;
  if (point) {
    const hit = nearestHouse(streets,point);
    if (hit) choose(hit,true);
    else note.textContent = 'Поруч немає адрес у довіднику. Натисніть ближче до будинку в Києві.';
    return;
  }
  const {matches,near,message} = searchStreets(streets,input);
  for (const hit of matches) results.append(button(labelOf(hit),()=>choose(hit,false)));
  if (near && map) map.setView([near.lat,near.lon],15);
  if (matches.length===1) pin({...matches[0],zoom:matches[0].num ? 17 : 15});
  note.textContent = message;
}

function hideMap() {
  cancelLookup();
  $('#location').hidden = true;
  $('#showMap').textContent = 'Обрати на мапі';
  $('#showMap').setAttribute('aria-expanded','false');
}
$('#showMap').onclick = () => $('#location').hidden ? openMap() : hideMap();
address.oninput = () => {
  cancelLookup();
  pin(null);
  note.textContent = 'Натисніть «Знайти» або продовжуйте з введеною адресою.';
};
$('#find').onclick = () => {
  openMap();
  if (!address.value.trim()) { address.focus(); note.textContent='Введіть вулицю або натисніть на мапу.'; return; }
  lookup();
};
address.onkeydown = e => {
  if (e.key === 'Enter') { e.preventDefault(); $('#find').click(); }
};
$('#orderForm').onreset = () => {
  hideMap();
  pin(null);
  if (map) map.setView([50.4501,30.5234],13);
  note.textContent = 'Оберіть точку на мапі.';
};
$('#popup').onclose = hideMap;
