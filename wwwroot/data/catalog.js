// Дані для браузера й сервера. Після знака = записано один об’єкт JSON.
// Поле id є сталим номером букета. Ціни у гривнях за весь букет.
// stems — кількість стебел, tile — частина ілюстрації (0, 1 або 2).
const catalog = {
  "bouquets": [
    {"id":1,"name":"Біла тиша","type":"Троянди","price":1190,"photo":"photo-1719736321482-1d70cceba67e"},
    {"id":2,"name":"Барви весни","type":"Тюльпани","price":890,"photo":"photo-1458122989516-8ef176c56d91"},
    {"id":3,"name":"Ранкова роса","type":"Тюльпани","price":950,"photo":"photo-1741439432848-ae1301dca116"},
    {"id":4,"name":"Пудра","type":"Півонії","price":1480,"photo":"photo-1593011951456-39c49f019ce9"},
    {"id":5,"name":"Сонячний лист","type":"Соняшники","price":780,"photo":"photo-1757904257403-be898c4fbc2f"},
    {"id":6,"name":"Полудень","type":"Соняшники","price":990,"photo":"photo-1543409777-30250849aa3e"},
    {"id":7,"name":"Ніжність","type":"Троянди","price":1290,"photo":"photo-1644248423203-80e317d78aee"},
    {"id":8,"name":"Сутінки","type":"Бузок","price":1250,"photo":"photo-1591090222528-94b00518861b"},
    {"id":9,"name":"Травневий сад","type":"Бузок","price":860,"photo":"photo-1525154461510-4d884c59ad5c"},
    {"id":10,"name":"Пастель","type":"Мікси","price":1120,"photo":"photo-1644248422980-8e0eb75a1557"},
    {"id":11,"name":"Світанок","type":"Мікси","price":1090,"photo":"photo-1660549071381-d1e8e9b5cc42"},
    {"id":12,"name":"Міський романс","type":"Мікси","price":1390,"photo":"photo-1657841961004-a38dd008b840"},
    {"id":13,"name":"Arabian Night","type":"Жоржини","price":2967,"stems":11,"photo":"dahlia","tile":0,"key":"arabian-night","color":"#710c2a","description":"Оксамитові пелюстки змінюють колір від майже чорного в серединці до винно-червоного по краях."},
    {"id":14,"name":"Jowey Winnie","type":"Жоржини","price":2265,"stems":15,"photo":"dahlia","tile":1,"key":"jowey-winnie","color":"#ffb7a1","description":"Абрикосові пелюстки з рожевим рум’янцем згортаються в крихітні трубочки й утворюють щільну кулю."},
    {"id":15,"name":"White Perfection","type":"Жоржини","price":1301,"stems":9,"photo":"dahlia","tile":2,"key":"white-perfection","color":"#fffbec","description":"Великі білі жоржини з теплим вершковим центром. Зовнішні пелюстки м’яко відгинаються назад."},
    {"id":16,"name":"Hollandia","type":"Анемони","price":3168,"stems":15,"photo":"anemone","tile":0,"key":"hollandia","color":"#db1625","description":"На тлі яскраво-червоних пелюсток вирізняється темна серцевина з тонким білим кільцем."},
    {"id":17,"name":"The Bride","type":"Анемони","price":1650,"stems":15,"photo":"anemone","tile":1,"key":"the-bride","color":"#fffefa","description":"Напівпрозорі білі пелюстки утворюють чашу довкола світло-зеленої серединки й золотистих тичинок."},
    {"id":18,"name":"Mr Fokker","type":"Анемони","price":2650,"stems":25,"photo":"anemone","tile":2,"key":"mr-fokker","color":"#6654b4","description":"Широкі фіолетово-сині пелюстки зі складчастим краєм темнішають до майже чорної серцевини."},
    {"id":19,"name":"Antonov","type":"Хризантеми","price":1539,"stems":9,"photo":"chrysanthemum","tile":0,"key":"antonov","color":"#fffef4","description":"Великі білі суцвіття з ледь помітною зеленню в глибині. Довгі пелюстки загинаються всередину."},
    {"id":20,"name":"Anastasia Yellow","type":"Хризантеми","price":2450,"stems":15,"photo":"chrysanthemum","tile":1,"key":"anastasia-yellow","color":"#ffd72f","description":"Від золотистого центру розходяться вузькі лимонно-жовті пелюстки з вигнутими кінчиками."},
    {"id":21,"name":"Rossano","type":"Хризантеми","price":1790,"stems":9,"photo":"chrysanthemum","tile":2,"key":"rossano","color":"#f19eb7","description":"Округлі рожеві пелюстки вкладаються в щільні ряди. Між ними проглядає салатова серединка."}
  ],
  "flowers": [
    {"key":"dahlia","name":"Жоржина"},
    {"key":"anemone","name":"Анемона"},
    {"key":"chrysanthemum","name":"Хризантема"}
  ],
  "maxLines":12
};
