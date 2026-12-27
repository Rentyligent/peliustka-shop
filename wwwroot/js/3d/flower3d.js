// Сцена не залежить від кошика. Без WebGL залишається статичне зображення.
async function createFlower(canvas) {
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:true});
  if (!gl) return;
  const THREE = await import('../../vendor/three/build/three.module.min.js');
  const renderer = new THREE.WebGLRenderer({canvas, context:gl, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 30);
  camera.position.z = 10;

  // Матова поверхня в розсіяному денному світлі.
  const key = new THREE.DirectionalLight(0xfff8ef, 2.35);
  key.position.set(-3,5,4);
  const rim = new THREE.DirectionalLight(0xfff2e8, 1.4);
  rim.position.set(3,1,-3);
  scene.add(key, rim, new THREE.HemisphereLight(0xfffbff,0xe4e1e1,1.55));
  const matte = color => new THREE.MeshLambertMaterial({color, side:THREE.DoubleSide});
  const tissue = matte(0xffffff);
  tissue.vertexColors = true;
  const plant = new THREE.Group();
  const head = new THREE.Group();
  scene.add(plant);
  plant.add(head);
  const {sin, cos, PI} = Math;
  const tau = PI * 2;
  const ease = t => THREE.MathUtils.smootherstep(t,0,1);

  // t — від основи до кінчика, u — від лівого краю до правого.
  function surface(shape,paint,steps=22,across=16) {
    const geo = new THREE.PlaneGeometry(1,1,steps,across);
    const {position,uv} = geo.attributes;
    const colors = [];
    for (let i=0; i<position.count; i++) {
      const t = uv.getX(i), u = 2*uv.getY(i)-1;
      position.setXYZ(i,...shape(t,u));
      const color = paint(t,u);
      colors.push(color.r,color.g,color.b);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    return geo;
  }

  const stemPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,0,-0.12), new THREE.Vector3(0.26,-1.55,-0.24),
    new THREE.Vector3(-0.05,-3.5,-0.08), new THREE.Vector3(-0.14,-6,0)
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemPath,48,0.058,16),matte(0x567b31));
  plant.add(stem);

  // Зубці по краях, світла центральна жилка й тонкі бічні прожилки.
  function leafShape(lobes) {
    return surface((t,u) => {
      const w = sin(t*PI)**0.84 * (1+0.055*sin(34*PI*t)+lobes*sin(8*PI*t));
      const vein = cos(PI*(t*14-Math.abs(u)*2));
      return [t,u*w,0.52*sin(t*PI)+w*(0.42*Math.abs(u)+0.03*vein+0.4*t*u)];
    },(t,u) => {
      const vein = cos(PI*(t*14-Math.abs(u)*2));
      const green = new THREE.Color(0x1c4722).lerp(new THREE.Color(0x719436),0.28+0.42*t);
      if (u===0) return new THREE.Color(0x97ad56);
      return green.multiplyScalar(0.8+0.18*vein+0.14*u);
    },48,16);
  }
  const leaf = leafShape(0);
  const foliage = {};
  function leaves(kind,geo,width) {
    const group = new THREE.Group();
    function add(x,y,z,angle,roll,length,w) {
      const blade = new THREE.Mesh(geo,tissue);
      blade.scale.set(length,w,w*1.15);
      blade.position.set(x,y,z);
      blade.rotation.set(roll,0,angle,'ZXY');
      group.add(blade);
    }
    for (const side of [1,-1]) {
      const right = side===1;
      const x = right ? 0.048 : -0.065, y = right ? -3.12 : -3.74;
      const angle = right ? 0.36 : 2.55;
      add(x,y,-0.1,angle,-side*0.42,right ? 2.02 : 1.84,width);
      if (kind==='anemone') {
        for (const direction of [-1,1]) {
          add(x,y,-0.1,angle+direction*0.42,0.2*direction,1.37,width*0.81);
        }
      }
    }
    foliage[kind] = group;
    plant.add(group);
  }
  leaves('dahlia',leaf,0.45);
  leaves('anemone',leafShape(0.62),0.155);
  leaves('chrysanthemum',leafShape(0.34),0.38);

  // Форма пелюстки залежить від сорту.
  function decorative(t,u) {
    const w = sin(PI*t)**0.49 * (0.47+1.1*t);
    return [t-0.018*u*u*w*w, u*w, w*(0.39*u*u+0.21*u**6+0.035*cos(3*PI*u)) + 0.26*sin(PI*t)-0.23*t**4];
  }
  function ballPetal(t,u) {
    const w = sin(PI*t*0.71)**0.64 * (0.54+0.51*t);
    return [t-0.12*t*u*u, w*sin(2.26*u), w*(0.64-0.86*cos(u*2.26))+0.82*t**4];
  }
  function pointed(t,u) {
    const w = sin(PI*t)**0.84 * (0.65+0.87*t);
    return [t-0.07*w*u*u, u*w+0.24*t*t, w*(0.4*u*u+0.08*cos(3*PI*u))+0.38*sin(PI*t)+0.26*t*u*w];
  }
  function cup(bend) {
    return (t,u) => {
      const w = sin(PI*t)**0.42 * (0.4+1.27*t);
      const wave = 0.048*sin(11*u+3*t)+0.019*cos(21*u);
      return [t-0.14*u*u*w*w+0.011*sin(13*u)*w*t, u*w, 0.245*w*u*u + bend*t*t + wave*t*w+0.015*w*cos(u*17)];
    };
  }
  function spider(t,u) {
    const w = sin(PI*t)**0.3*(0.62+0.44*t);
    const curl = Math.max(0,(t-0.83)/0.17)*2.15;
    return [Math.min(t,0.83)+0.08*sin(curl), u*w+1.48*t*t,
      0.98*w*u*u+1.23*sin(PI*t)+1.96*(1-cos(curl))];
  }
  function incurved(t,u) {
    const w = sin(PI*t)**0.52*(0.52+0.9*t);
    const curl = Math.max(0,(t-0.7)/0.3)*1.89;
    return [Math.min(t,0.7)+0.16*sin(curl)-0.05*u*u*w, u*w+0.47*t*t,
      0.7*w*u*u + 0.35*sin(PI*t) + 1.31*(1-cos(curl))];
  }
  function spoon(t,u) {
    const w = sin(PI*t)**0.43*(0.31+1.16*t);
    return [t-0.12*w*w*u*u, u*w, 0.52*w*u*u+1.05*t**3-0.25*sin(PI*t)];
  }

  // Кольори основи й кінчика для зовнішнього та внутрішнього рядів.
  const models = new Map();
  function model(id,kind,shape,palette,offset=2.4) {
    const [base,tip,innerBase,innerTip] = palette.map(value=>new THREE.Color(value));
    const group = new THREE.Group(), center = new THREE.Group();
    const rows = [];
    head.add(group);
    group.add(center);
    function row(count,radius,height,length,width,tilt,depth) {
      const start = base.clone().lerp(innerBase,depth);
      const end = tip.clone().lerp(innerTip,depth);
      const single = kind==='anemone';
      const geo = surface(shape,(t,u) => {
        const grain = 0.028*cos(22*u+t)+0.02*sin(36*u-t*2);
        const edge = Math.abs(u)**8;
        const f = shape===ballPetal ? ease(6*t-4.84+0.5*u*u) : single ? ease((t-0.22+grain)*5) : ease(1.58*t-0.58+0.23*edge);
        const color = start.clone().lerp(end,f);
        const light = single ? 0.66+0.34*t : 0.16+0.84*ease(1.4*t-0.34+0.18*edge);
        return color.multiplyScalar(light*(1+grain+0.13*edge));
      },single ? 32 : 22, single ? 40 : 16);
      const mesh = new THREE.InstancedMesh(geo,tissue,count);
      mesh.frustumCulled = false;
      mesh.renderOrder = -rows.length;
      for (let j=0;j<count;j++) {
        mesh.setColorAt(j,new THREE.Color().setScalar(0.93+0.1*sin(5*j+rows.length)));
      }
      group.add(mesh);
      rows.push({mesh,radius,height,length,width,tilt});
    }
    models.set(id,{group,rows,center,offset,kind});
    return {row,center};
  }

  const ball = new THREE.SphereGeometry(1,16,12);
  function dome(parent,radius,depth,z,material) {
    const part = new THREE.Mesh(ball,material);
    part.scale.set(radius,radius,depth);
    part.position.z = z;
    parent.add(part);
  }
  dome(head,0.37,0.2,-0.04,matte(0x406326));
  const part = new THREE.Object3D();
  const sepals = new THREE.InstancedMesh(leaf,tissue,7);
  head.add(sepals);

  // Зернятка ростуть по спіралі від центра до краю.
  function seeds(parent,count,radius,height,size,material) {
    part.rotation.set(0,0,0);
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(size,8,6),material,count);
    for (let i=0; i<count; i++) {
      const d = Math.sqrt(i/count);
      const a = 2.4*i;
      part.position.set(radius*d*cos(a),radius*d*sin(a),height*Math.sqrt(1-d*d));
      part.scale.set(1,1,1.35);
      part.updateMatrix();
      dots.setMatrixAt(i,part.matrix);
    }
    parent.add(dots);
  }

  // У густих суцвіть до центра пелюстки коротшають і підіймаються.
  function layered(flower,layers,count,length,width,tilt,rise,core) {
    for (let i=0;i<layers;i++) {
      const d = i/(layers-1);
      flower.row(Math.round(count-(count-6)*d),0.27-0.25*d,rise*d,
        length-(length-0.32)*d, width-(width-0.084)*d, tilt-(tilt+1.26)*d,d**1.5);
    }
    flower.center.position.z = rise+0.22;
    seeds(flower.center,26,0.115,0.085,0.032,matte(core));
  }
  const arabian = model('arabian-night','dahlia',decorative,[0x290519,0x9f0b2a,0x150610,0x410a21]);
  layered(arabian,8,16,2.07,0.54,0.36,0.94,0x440c24);
  const winnie = model('jowey-winnie','dahlia',ballPetal,[0xea8528,0xffad99,0x892354,0xb54172]);
  layered(winnie,11,24,2.04,0.352,0.89,1.23,0x8c2e52);
  const white = model('white-perfection','dahlia',pointed,[0xb29a78,0xfffefb,0xc69d56,0xffdf9f]);
  layered(white,7,15,2.13,0.53,0.32,0.82,0xd9a550);

  // Анемони мають два ряди пелюсток та кільце тичинок.
  function anemone(id,outer,inner,width,bend,base,tip,heart,pollen) {
    const flower = model(id,'anemone',cup(bend),[base,tip,base,tip],PI/outer);
    flower.row(outer,0.17,0,2.12,width,0.13,0);
    flower.row(inner,0.14,0.16,1.96,width*0.96,-0.08,1);
    const center = flower.center;
    center.position.z = 0.38;
    const dark = matte(heart);
    dome(center,0.39,0.31,0,dark);
    seeds(center,140,0.39,0.31,0.04,dark);
    const anther = matte(pollen);
    const stalks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012,0.018,1,6),anther,72);
    const tips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.046,8,6),anther,72);
    for (let i=0; i<72; i++) {
      const a = tau*i/72;
      const r = 0.555 + 0.078*sin(i*2.4);
      const tip = new THREE.Vector3(r*cos(a),r*sin(a),0.31+0.06*sin(i*42));
      const root = new THREE.Vector3(0.32*cos(a),0.32*sin(a),-0.09);
      part.position.lerpVectors(root,tip,0.5);
      part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tip.clone().sub(root).normalize());
      part.scale.set(1,tip.distanceTo(root),1);
      part.updateMatrix();
      stalks.setMatrixAt(i,part.matrix);
      part.position.copy(tip);
      part.scale.set(0.84,1.45,0.84);
      part.updateMatrix();
      tips.setMatrixAt(i,part.matrix);
    }
    center.add(stalks,tips);
  }
  anemone('hollandia',4,4,1.04,0.08,0xfff1df,0xf21026,0x221225,0x362337);
  anemone('the-bride',4,3,1.24,0.31,0xffeba2,0xfffef9,0xa0af34,0xd7b73b);
  anemone('mr-fokker',3,3,1.405,0.19,0x34216e,0x7562d7,0x151331,0x211f46);

  const antonov = model('antonov','chrysanthemum',incurved,[0xb5ab86,0xfffefb,0x9ba74f,0xe6e7a2]);
  layered(antonov,10,27,2.23,0.34,0.63,1.04,0xb3b953);
  const yellow = model('anastasia-yellow','chrysanthemum',spider,[0xe38a06,0xffdf20,0xaf6502,0xffbf00]);
  layered(yellow,9,38,2.19,0.119,0.43,0.94,0xcb850a);
  const rossano = model('rossano','chrysanthemum',spoon,[0xad4658,0xffb2c8,0x98a532,0xf4e797]);
  layered(rossano,8,20,2.08,0.445,0.68,1.02,0x9dad54);

  const duration = 2.5;
  let current;
  function select(id) {
    current = models.get(id);
    for (const entry of models.values()) entry.group.visible = entry === current;
    for (const kind in foliage) foliage[kind].visible = kind === current.kind;
    stem.material.color.set(current.kind==='dahlia' ? 0x496627 : 0x739444);
  }

  const petal = new THREE.Object3D();
  function bloom(time) {
    head.rotation.x = -1.18 + 0.84*ease(time/duration);
    head.rotation.y = -0.24;
    const spread = ease(time/1.35);
    for (let k=0; k<sepals.count; k++) {
      part.rotation.set(PI,-1.35 + 1.93*spread, tau*k/sepals.count, 'ZYX');
      part.position.set(0,0,-0.2);
      part.scale.set(1.53-0.33*spread,0.29,0.42);
      part.updateMatrix();
      sepals.setMatrixAt(k,part.matrix);
    }
    sepals.instanceMatrix.needsUpdate = true;
    const {rows,center,offset} = current;
    center.scale.setScalar(0.34 + 0.66*ease((time-0.88)/1.2));
    rows.forEach(({mesh,radius,height,length,width,tilt},i) => {
      // Зовнішній ряд стартує одразу, внутрішній — через 1,1 с.
      const delay = 1.1*i/(rows.length-1);
      const open = ease((time-delay)/(duration-1.1));
      for (let j=0; j<mesh.count; j++) {
        const a = tau*j/mesh.count + i*offset + 0.043*sin(j*12+i);
        const variation = sin(73*j+17*i);
        const r = radius + 0.024*(1-open);
        petal.position.set(r*cos(a),r*sin(a),height);
        petal.rotation.set(0.19*cos(12*j+i), THREE.MathUtils.lerp(-1.68,tilt,open)+0.078*variation, a,'ZYX');
        petal.scale.set(length*(0.78+0.22*open)*(1+0.04*variation),width*(0.66+0.34*open),width*(0.6+0.4*open));
        petal.updateMatrix();
        mesh.setMatrixAt(j,petal.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    const size = Math.max(7.25,5.2*h/w);
    camera.left = -size*w/h/2;
    camera.right = -camera.left;
    camera.top = size*0.365;
    camera.bottom = camera.top-size;
    camera.updateProjectionMatrix();
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = canvas.parentElement;
  let visible = false, frame = 0, last = null, elapsed = 0;
  let angle = 0, drag = null, lost = false;

  function schedule() {
    if (!frame && visible && !document.hidden && !lost) frame = requestAnimationFrame(draw);
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
  }
  function draw(now) {
    frame = 0;
    const dt = last === null ? 0 : (now-last)/1000;
    last = now;
    const opening = elapsed < duration;
    elapsed = motion.matches ? duration : elapsed+dt;
    if (opening) bloom(Math.min(elapsed,duration));
    const turn = Math.max(0,elapsed-duration);
    head.rotation.z = turn*0.065;
    plant.rotation.y = angle + 0.21*sin(turn*0.31);
    renderer.render(scene,camera);
    stage.classList.add('ready');
    if (!motion.matches) schedule();
  }

  // Коли вітрини не видно, час розкриття теж зупиняється.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else pause();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : schedule());
  new ResizeObserver(() => { resize(); schedule(); }).observe(canvas);
  motion.addEventListener('change', () => {
    elapsed = duration;
    bloom(duration);
    last = null;
    schedule();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    pause();
    stage.classList.remove('ready');
  });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; schedule(); });

  // Горизонтальний жест обертає стебло. Вертикальний прокручує сторінку.
  canvas.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {x:event.clientX, angle, id:event.pointerId};
  };
  canvas.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    angle = drag.angle + (event.clientX-drag.x)*tau/canvas.clientWidth;
    schedule();
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onkeydown = event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    angle += event.key === 'ArrowRight' ? 0.25 : -0.25;
    schedule();
  };

  return function update(id) {
    if (models.get(id) !== current) {
      select(id);
      elapsed = 0;
      last = null;
      angle = 0;
      drag = null;
    }
    schedule();
  };
}
