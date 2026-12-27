// Застосовуємо вибір до першого відображення сторінки.
const Appearance = (() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const colors = {
    peach:['Персик','#ff8753','#fff5df'], light:['Світла','#f1e6d6','#40331e'],
    night:['Темна','#192c29','#f0cf93'], mint:['М’ята','#abd6bb','#153e32'],
    lilac:['Лаванда','#cfbdf4','#443166'], sky:['Небо','#a3d3ed','#153853'],
    rose:['Пелюстки','#efafbd','#67263c'], auto:['Як у системі','#fff8e6','#192c29']
  };
  let current;
  try {current = localStorage.getItem('petal.theme')}catch{}
  function apply(name,save=false) {
    current = Object.hasOwn(colors,name)?name:'peach';
    const key=current==='auto' ? (system.matches?'night':'light') : current;
    document.documentElement.dataset.theme=key;
    document.querySelector('meta[name=theme-color]').content=colors[key][1];
    if(save)try {localStorage.setItem('petal.theme',current)}catch{}
  }
  apply(current);
  system.addEventListener('change',()=>apply(current));
  return {apply,colors,get current(){return current}};
})();
