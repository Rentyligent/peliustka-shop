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
let map, marker, request, loading;
function openMap() {
  $('#location').hidden = false;
  $('#showMap').textContent = 'Сховати мапу';
  $('#showMap').setAttribute('aria-expanded','true');
  if (map) { map.invalidateSize(); return; }
  if (loading) return;
  loading = true;
  note.textContent = 'Завантажуємо мапу…';
  const script = document.createElement('script');
  script.src = 'vendor/leaflet/dist/leaflet.js';
  script.onerror = () => {
    loading = false;
    $('#map').hidden = true;
    note.textContent = 'Мапа недоступна. Введіть адресу вручну або скористайтеся пошуком.';
  };
  script.onload = () => {
    $('#map').hidden = false;
    map = L.map('map').setView([50.4501,30.5234],13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).on('tileerror', () => {
      if (!request && !results.childElementCount) note.textContent = 'Не вдалося завантажити мапу. Введіть адресу вручну.';
    }).addTo(map);
    map.on('click', e => {
      const {lat,lng} = e.latlng;
      if (!inside(lat,lng)) {note.textContent='Оберіть точку в Києві.';return;}
      pin(lat,lng);
      lookup('reverse?lat='+lat+'&lon='+lng+'&limit=5', true);
    });
    if (!request) note.textContent = 'Натисніть на мапу або введіть адресу й натисніть «Знайти».';
  };
  document.head.append(script);
}
function inside(lat,lon) {
  return lat>=50.21 && lat<=50.61 && lon>=30.22 && lon<=30.83;
}
function pin(lat,lon) {
  if (!map) return;
  if (marker) marker.remove();
  marker = L.circleMarker([lat,lon], {radius:9,color:'white',weight:3,fillColor:'#135338',fillOpacity:1}).addTo(map);
}
function cancelLookup() {
  request?.abort();
  request = null;
  results.replaceChildren();
}
async function lookup(query, reverse) {
  cancelLookup();
  const task = request = new AbortController();
  const timer = setTimeout(()=>task.abort(),10000);
  note.textContent = 'Шукаємо адресу…';
  try {
    const response = await fetch('https://photon.komoot.io/'+query,{signal:task.signal});
    if (!response.ok) throw Error();
    const data = await response.json();
    if (task !== request) return;
    const seen = new Set();
    for (const feature of data.features) {
      const [lon,lat] = feature.geometry.coordinates;
      const p = feature.properties;
      const street = p.street || p.name;
      if (!street || !inside(lat,lon)) continue;
      const label = [street,p.housenumber].filter(Boolean).join(', ');
      if (seen.has(label)) continue;
      seen.add(label);
      function choose() {
        address.value = label;
        results.replaceChildren();
        note.textContent = 'Перевірте вулицю й номер будинку. За потреби виправте адресу.';
        if (!reverse && map) { map.setView([lat,lon],17); pin(lat,lon); }
      }
      if (reverse) { choose(); return; }
      const option = button(label,choose);
      option.type='button';
      results.append(option);
    }
    note.textContent = seen.size ? 'Виберіть адресу зі списку.' : 'Адресу не знайдено. Введіть її вручну.';
  } catch {
    if (request === task) note.textContent = 'Пошук недоступний. Введіть адресу вручну.';
  } finally {
    clearTimeout(timer);
    if (request === task) request = null;
  }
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
  marker?.remove();
  note.textContent = 'Натисніть «Знайти» або продовжуйте з введеною адресою.';
};
$('#find').onclick = () => {
  openMap();
  if (!address.value.trim()) {address.focus(); return;}
  lookup('api/?bbox=30.22,50.21,30.83,50.61&limit=6&q='+encodeURIComponent('Київ '+address.value.trim()),false);
};
address.onkeydown = e => {
  if (e.key === 'Enter') { e.preventDefault(); $('#find').click(); }
};
$('#orderForm').onreset = () => {
  hideMap();
  marker?.remove();
  if (map) map.setView([50.4501,30.5234],13);
  note.textContent = 'Оберіть точку на мапі.';
};
$('#popup').onclose = hideMap;
