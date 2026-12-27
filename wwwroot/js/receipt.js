// Допоміжні функції для демонстраційного чека та історії.
const member = null;
const states = {
  new:'Нове', confirmed:'Підтверджено', building:'Флорист збирає', ready:'Готово', shipping:'У дорозі',
  delivered:'Доставлено', cancelled:'Скасовано'
};
function element(tag,text,style) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (style) node.className = style;
  return node;
}

const eventTime = new Intl.DateTimeFormat('uk-UA', {
  timeZone:kyivZone, day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'
});
