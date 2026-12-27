// Конструктор використовує спрощені об’ємні пелюстки для композицій до 51 квітки.
const Bouquet=(()=>{
  const papers={ivory:['Молочний','#fff5de'],kraft:['Крафт','#c19667'],rose:['Пудра','#eab2b5'],sage:['Шавлія','#a0b994']};
  const ribbons={wine:['Вишня','#972c4d'],olive:['Хвоя','#246045'],cream:['Крем','#fff3ca']};
  const choices=(options,key)=>Object.entries(options).map(([k,v])=>`<option value="${k}" ${k===key?'selected':''}>${v[0]}</option>`).join('');
  let view,draft;
  go.editMix=id=>{draft=JSON.parse(productOf(id).design);closeAll();location.hash='mix';if($('#mixScene'))open($('#area'))};
  const plants=()=>bouquets.filter(p=>p.key&&p.active!==0);
  function open(area){
    if(view)view.dispose();
    const items=plants();
    if(!items.length){area.innerHTML='<p>Наразі немає сортів для композиції.</p>';return}
    const initial=items.some(p=>p.id===14)&&items.some(p=>p.id===19)?{14:5,19:4}:{[items[0].id]:5};
    const d=draft||{parts:initial,paper:'kraft',ribbon:'wine',green:true};draft=null;
    const part=d.parts;
    area.innerHTML=`<div class="mixPage"><div class="mixStage">
      <div class="eyebrow">Конструктор · 360°</div><h2>Ваш букет</h2>
      <div class="canvasWrap"><canvas id="mixScene" tabindex="0" aria-label="Букет. Обертайте перетягуванням або стрілками"></canvas>
      <canvas hidden id="flatMix"></canvas></div>
      <div class="rotateLine">↶　 Потягніть, щоб повернути　 ↷</div></div>
      <div class="mixForm"><div class="line"><h3>Квіти</h3><b id="mixCount"></b></div>
      <div class="chips sizes">${[5,7,9,11,15,21,25,51].map(n=>action(n,'size',n,'pale')).join('')}</div>
      <div id="mixPlants">${items.map(p=>`<div class="stem"><img src="images/thumbnails/${p.key}-thumb.webp" alt=""><div><b>${h(p.name)}</b>
      <div class="caption">${money(Math.ceil(p.price/p.stems))} за стебло</div></div><div class="stepper">
      ${action('−','stem',-p.id)}<output id="stem${p.id}"></output>${action('+','stem',p.id)}</div></div>`).join('')}</div>
      <div class="pair"><label>Папір<select id="wrap">${choices(papers,d.paper)}</select></label>
      <label>Стрічка<select id="ribbon">${choices(ribbons,d.ribbon)}</select></label></div>
      <label><input id="green" type="checkbox" ${d.green?'checked':''}> Зелень · +80 ₴</label>
      <label>Листівка<input id="cardText" value="${h(d.card)}" placeholder="Ваші слова" maxlength="160"></label>
      <p class="caption">У суму входять пакування й робота флориста · 150 ₴. Ескіз композиції ілюстративний.</p>
      <div class="line"><h3 id="mixAmount"></h3><div class="chips">${action('♡','keepMix','','pale')}${action('До кошика','buyMix')}</div></div>
      <p class="caption" id="mixNote"></p></div></div>`;
    const count=()=>Object.values(part).reduce((s,n)=>s+n,0);
    function update(){
      d.paper=$('#wrap').value;d.ribbon=$('#ribbon').value;d.green=$('#green').checked;
      d.card=$('#cardText').value;
      let price=d.green?230:150;
      for(const p of items){
        const n=part[p.id]||0;
        $('#stem'+p.id).textContent=n;
        price+=n*Math.ceil(p.price/p.stems);
        const [minus,plus]=$('#stem'+p.id).parentNode.querySelectorAll('button');
        minus.disabled=!n;plus.disabled=count()>=51;
        minus.setAttribute('aria-label','Зменшити '+p.name);plus.setAttribute('aria-label','Додати '+p.name);
      }
      $('#mixAmount').textContent=money(price);
      $('#mixCount').textContent=count()+' / 51';
      for(const b of document.querySelectorAll('.sizes button'))b.setAttribute('aria-pressed',+b.dataset.id===count());
      if(view)view.update(d);
    }
    go.stem=id=>{
      const key=Math.abs(+id);
      part[key]=(part[key]||0)+Math.sign(+id);
      if(!part[key])delete part[key];
      update();
    };
    go.size=id=>{
      const ids=Object.keys(part);
      if(!ids.length)ids.push(items[0].id);
      ids.forEach((k,i)=>{part[k]=Math.floor(+id/ids.length)+(i<+id%ids.length?1:0);if(!part[k])delete part[k]});
      update();
    };
    for(const key of ['#wrap','#ribbon','#green'])$(key).onchange=update;
    let busy=false;
    async function save(add){
      if(busy)return;

      if(!count()||!view)return toast('Виберіть квіти й дочекайтеся ескізу.');
      busy=true;
      try{
        d.card=$('#cardText').value;
        let p;
        if(server){
          const result=await api('mix','POST',{...d,photo:view.snapshot()});
          await Studio.refresh();
          p=productOf(result.id);
        }else{
          const price=items.reduce((sum,item)=>sum+(part[item.id]||0)*Math.ceil(item.price/item.stems),d.green?230:150);
          p={id:Date.now(),photo:view.snapshot(),name:'Мій букет',type:'Конструктор',stems:count(),price,design:JSON.stringify(d)};
          bouquets.push(p);
          try{localStorage.setItem('petal.mixes',JSON.stringify(bouquets.filter(x=>x.design).slice(-20)))}catch{}
        }
        if(!p)throw Error('Оновіть сторінку для перегляду букета.');
        if(add)change(p,1);
        else await go.heart(p.id);
      }finally{busy=false}
    }
    go.buyMix=()=>save(true);go.keepMix=()=>save(false);
    $('#area [data-go=keepMix]').setAttribute('aria-label','Зберегти в обраному');
    view=null;update();
    const canvas=$('#mixScene');
    scene(canvas).catch(()=>fallback(canvas)).then(v=>{
      if(!canvas.isConnected){v.dispose();return}
      view=v;update();
    });
  }

  function stems(d){
    const all=[];
    for(const [key,n] of Object.entries(d.parts))for(let i=0;i<n;i++)all.push({p:productOf(key),rank:(i+.5)/n});
    return all.sort((a,b)=>a.rank-b.rank).map(x=>x.p);
  }
  async function fallback(original){
    original.hidden=true;
    const canvas=$('#flatMix');canvas.hidden=false;canvas.width=canvas.height=620;
    const c=canvas.getContext('2d');
    const sprites={};
    await Promise.all(plants().map(async p=>{
      const img=new Image();img.src='images/thumbnails/'+p.key+'-thumb.webp';await img.decode();sprites[p.id]=img;
    }));
    $('#mixNote').textContent='WebGL недоступний. Показано плаский ескіз.';
    return {update(d){
      const flowers=stems(d);
      c.fillStyle='#efe7da';c.fillRect(0,0,620,620);c.fillStyle=papers[d.paper][1];
      c.beginPath();c.moveTo(85,220);c.lineTo(535,220);c.lineTo(360,590);c.lineTo(260,590);c.fill();
      c.fillStyle=ribbons[d.ribbon][1];c.fillRect(214,480,192,24);
      const size=Math.min(240,580/Math.sqrt(flowers.length));
      flowers.forEach((p,i)=>{
        const r=190*Math.sqrt(i/flowers.length),a=2.4*i;
        if(sprites[p.id])c.drawImage(sprites[p.id],310+r*Math.cos(a)-size/2,245+r*.83*Math.sin(a)-size/2,size,size);
      });
    },snapshot:()=>canvas.toDataURL('image/jpeg',.82),dispose(){}};
  }

  async function scene(canvas){
    if(location.protocol==='file:')throw Error('Local file');
    const T=await import('../../vendor/three/build/three.module.min.js');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!gl)throw Error('WebGL');
    const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    const camera=new T.OrthographicCamera(-4,4,4,-4,.1,40);
    camera.position.set(0,5.6,9);camera.lookAt(0,0,0);
    const world=new T.Scene(),bundle=new T.Group();
    const light=new T.DirectionalLight(0xfff0dd,2.05);light.position.set(-4,8,5);
    world.add(light,new T.HemisphereLight(0xfffcff,0xc6c1c1,1.9),bundle);
    const V=T.Vector3, pi=Math.PI;
    const mesh=(geo,color,parent=bundle)=>{
      const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
      parent.add(m);return m;
    };
    function clear(){
      const geo=new Set(),mat=new Set();
      bundle.traverse(o=>{if(o.isMesh){geo.add(o.geometry);mat.add(o.material);if(o.isInstancedMesh)o.dispose()}});
      geo.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());bundle.clear();
    }
    function draw(){
      if(canvas.isConnected && canvas.clientHeight)renderer.render(world,camera);
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      renderer.setSize(w,h,false);
      camera.top=Math.max(3.55,3.32*h/w);camera.bottom=-camera.top;
      camera.right=camera.top*w/h;camera.left=-camera.right;
      camera.updateProjectionMatrix();draw();
    }
    const observer=new ResizeObserver(resize);observer.observe(canvas);
    let origin=null;
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);origin=[e.clientX,bundle.rotation.y]};
    canvas.onpointermove=e=>{if(origin){bundle.rotation.y=origin[1]+(e.clientX-origin[0])*2*pi/canvas.clientWidth;draw()}};
    canvas.onlostpointercapture=()=>origin=null;
    canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();bundle.rotation.y+=e.key==='ArrowLeft'?-.2:.2;draw()}};
    // Один профіль пелюстки та інстанси для всіх рядів одного сорту.
    function headModel(p){
      const group=new T.Group();
      const single=p.photo==='anemone', thin=p.id===20,ball=[14,19].includes(p.id);
      const g=new T.PlaneGeometry(1,1,9,7),{position,uv}=g.attributes;
      const colors=[];
      for(let i=0;i<position.count;i++){
        const t=uv.getX(i),u=2*uv.getY(i)-1;
        const width=Math.sin(pi*t)**(ball?.33:single?.45:.67)*(.58+.75*t);
        const curl=ball?.39*t**4:single?.15*t*t:-.16*t**3;
        position.setXYZ(i,t,u*width,curl+width*((single?.11:.22)*u*u+.025*Math.sin(9*u)));
        const color=new T.Color(p.color).multiplyScalar(.29+.74*t);
        if(p.id===16&&t<.36)color.set('#ffe7dd');
        if(p.id===14)color.lerp(new T.Color('#c03961'),.6*(1-t));
        colors.push(color.r,color.g,color.b);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      const layers=single?2:thin?6:ball?7:5,n=single?4:thin?29:ball?18:14;
      const petals=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),layers*n);
      const part=new T.Object3D();
      for(let k=0;k<layers;k++){
        const f=k/layers;
        for(let j=0;j<n;j++){
          const a=2*pi*j/n+k*2.4;
          part.position.set(.06*Math.cos(a),.06*Math.sin(a),f*(single?.18:.47));
          part.rotation.set(.14*Math.sin(j*4+k),.08-f*(single?.25:1.1),a,'ZYX');
          part.scale.set((1-.67*f)*(1+.035*Math.cos(j*3)),(single?.57:thin?.055:ball?.17:.245)*(1-.7*f),.65);
          part.updateMatrix();petals.setMatrixAt(k*n+j,part.matrix);
        }
      }
      group.add(petals);
      const middle=mesh(new T.SphereGeometry(single?.285:.13,14,10),single?(p.id===17?0xc1bc47:0x2b1931):p.color,group);
      middle.position.z=single?.23:.58;
      return group;
    }
    function update(d){
      clear();
      const flowers=stems(d),n=flowers.length;
      const scale=Math.min(1.16,2.35/Math.sqrt(n));
      const prototypes={};
      flowers.forEach((p,i)=>{
        const a=2.4*i,r=Math.sqrt(i/n),radius=1.88*r;
        const x=radius*Math.cos(a),z=radius*Math.sin(a);
        const pos=new V(x,1.94-1.04*r*r,z);
        const model=prototypes[p.id]||(prototypes[p.id]=headModel(p));
        const flower=model.clone();
        flower.scale.setScalar(scale);
        flower.position.copy(pos);flower.lookAt(pos.clone().add(new V(x,2.1-r,z)));flower.rotateZ(a);
        bundle.add(flower);
        const path=new T.LineCurve3(new V(-x*.15,-2.85,-z*.15),pos);
        mesh(new T.TubeGeometry(path,3,.04,6),0x55713d);
      });
      if(d.green)for(let k=0;k<20;k++){
        const a=2*pi*k/20;
        const leaf=mesh(new T.SphereGeometry(1,10,7),k%2?0x66834b:0x33523b);
        leaf.position.set(1.8*Math.cos(a),.64,1.8*Math.sin(a));
        leaf.scale.set(.22,.84,.08);leaf.rotation.set(0,pi/2-a,-.9,'YXZ');
      }
      for(let k=0;k<2;k++){
        const paper=new T.CylinderGeometry(2.18+k*.04,.33,2.62,80,10,true);
        const attr=paper.attributes.position;
        for(let i=0;i<attr.count;i++){
          const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
          const a=Math.atan2(x,z),r=(y+1.31)/2.62,w=1+.055*Math.cos(10*a+2*k);
          attr.setXYZ(i,x*w,y+.41*r**2*Math.cos(5*a+pi*k)-.4*k,z*w);
        }
        paper.computeVertexNormals();mesh(paper,k?papers[d.paper][1]:'#ffedd4').position.y=-1.02;
      }
      const ribbon=ribbons[d.ribbon][1];
      mesh(new T.CylinderGeometry(.82,.66,.24,48),ribbon).position.y=-2.12;
      for(const dir of [-1,1]){
        const loop=mesh(new T.TorusGeometry(.37,.082,8,28),ribbon);
        loop.position.set(.42*dir,-2.08,.82);loop.scale.y=.56;loop.rotation.z=dir*.4;
        const tail=mesh(new T.BoxGeometry(.17,.87,.05),ribbon);tail.position.set(.25*dir,-2.48,.84);tail.rotation.z=dir*.52;
      }
      resize();
    }
    return {update,snapshot(){
      const c=document.createElement('canvas');c.width=c.height=580;
      const ctx=c.getContext('2d');ctx.fillStyle='#f5ebde';ctx.fillRect(0,0,580,580);
      const size=Math.min(canvas.width,canvas.height);
      draw();ctx.drawImage(canvas,(canvas.width-size)/2,(canvas.height-size)/2,size,size,0,0,580,580);
      return c.toDataURL('image/jpeg',.84);
    },dispose(){observer.disconnect();clear();renderer.dispose()}};
  }
  window.addEventListener('hashchange',()=>{if(location.hash!=='#mix'&&view){view.dispose();view=null}});
  return {open};
})();
