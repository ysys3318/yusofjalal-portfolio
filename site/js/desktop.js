// Two little desktops, drawn at the resolution of the existing Mac texture.
// No screenshots, API calls, user files or live activity counts.
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => x * x * (3 - 2 * x);
function box(g, color, x, y, w, h, r = 0) {
  g.fillStyle = color;
  if (!r) return g.fillRect(x,y,w,h);
  g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
}
function label(g, text, x, y, size, color, weight = 600, align = 'left') {
  g.font = weight + ' ' + size + 'px -apple-system, system-ui, sans-serif';
  g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y);
}
function gradient(g, top, bottom, ...colors) {
  const fill = g.createLinearGradient(0, top, 0, bottom);
  colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
  return fill;
}

// A signature in contribution squares rather than an invented commit history.
const initials = [
  '#...#..#####',
  '#...#.....#.',
  '.#.#......#.',
  '..#.......#.',
  '..#....#..#.',
  '..#....#..#.',
  '..#.....##..',
];
function github(g, handle, progress) {
  box(g, '#0d1117', 0, 0, 832, 540);
  box(g, '#171e27', 0, 0, 832, 125);
  box(g, '#303b48', 0, 123, 832, 3);
  // Branch glyph.
  g.strokeStyle = '#f4f8ff'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(60,58); g.lineTo(60,91);
  g.bezierCurveTo(60,70,105,90,105,56); g.stroke();
  for (const [x,y] of [[60,46],[60,95],[105,46]]) {
    g.beginPath(); g.arc(x,y,11,0,2*Math.PI); g.fillStyle = '#171e27'; g.fill(); g.stroke();
  }
  label(g,'GitHub',144,89,58,'#fff',760);
  label(g,handle,783,86,47,'#b9cadb',540,'right');
  const leaves = ['#18222e','#103622','#165336','#218249','#39d353','#85fa99'];
  for (let y=0; y<9; y++) for (let x=0; x<20; x++) {
    const lit = initials[y-1]?.[x-4] === '#';
    const n = (x * 17 + y * 31 + x * y * 11) % 23;
    const pulse = 25 * progress - x - y * .32;
    const level = lit ? (pulse > 0 && pulse < 2 ? 5 : 4) : (n < 4 ? 2 : n < 10 ? 1 : 0);
    box(g,leaves[lit && pulse < 0 ? 2 : level],47+x*37,153+y*37,31,31,5);
  }
  box(g,'#ff946b',48,119,283,7,3);
}

// An original miniature voxel valley. Paint it once, then move the window cursor over it.
function valley() {
  const c = Object.assign(document.createElement('canvas'),{width:208,height:135});
  const g = c.getContext('2d');
  const rand = (x,y) => ((x*353 + y*113 + x*y*13) % 97)/97;
  box(g, gradient(g,0,80,'#368ddd','#84d8ff','#fff0bc'),0,0,208,135);
  box(g,'#fffbd6',159,19,17,17);
  for (const [x,y,w] of [[9,29,35],[23,26,11],[58,14,28],[137,36,28],[176,39,17],[95,23,16]]) {
    box(g,'#deefff',x,y,w,4); box(g,'#fffcf3',x,y,w,2);
  }
  for (let l=0;l<3;l++) for(let i=0;i<53;i++) {
    const h = Math.round(5+4*Math.sin((i+7*l)*.23)+1.6*Math.cos(i*.5)+rand(i,l));
    const y = 68 + 10*l - h*3;
    box(g,['#79b2c5','#45849a','#216374'][l],4*i,y,4,93-y);
    if (y<46) box(g,'#effcff',4*i,y,4,4);
  }
  box(g,gradient(g,81,135,'#4dbacf','#165192'),0,81,208,54);
  for(let i=0;i<85;i++) box(g,'#c7fbff70',Math.floor(rand(i,2)*205),82+i%47,2+i%7,1);
  function ledge(x,y,w,h) {
    box(g,'#583f33',x,y,w,h);
    for(let j=0;j<h;j+=3) for(let i=0;i<w;i+=3)
      box(g,rand(i+x,j)>.5?'#89593d':'#704733',x+i,y+j,3,3);
    box(g,'#558432',x,y,w,6); box(g,'#9cc944',x,y,w,3);
    for(let i=0;i<w;i+=3) if(rand(x+i,y)>.5) box(g,'#48722d',x+i,y+6,3,2);
  }
  function tree(x,y,k) {
    box(g,'#4f3925',x,y-14*k,4*k,14*k); box(g,'#905c32',x,y-14*k,2*k,14*k);
    for(let i=-4;i<=4;i++)for(let j=0;j<7;j++) {
      if (Math.abs(i)>2 && (j===0 || j===1 || j===6)) continue;
      const a=rand(33+i,j+17);
      box(g,['#143e36','#206240','#408738','#7eaf35','#add248'][Math.min(4,Math.floor(a*2+(6-j)*.45))],x+2*i*k,y+(j*2-23)*k,2*k,2*k);
    }
  }
  ledge(0,77,40,16);tree(11,77,2);
  ledge(171,83,39,15);ledge(184,74,24,12);tree(185,75,2);
  ledge(0,107,64,37);ledge(0,97,41,19);
  ledge(146,118,62,18);ledge(164,104,44,20);ledge(188,97,20,17);
  for(const [x,y] of [[25,96],[30,96],[173,103],[196,96],[155,117]]) {
    box(g,'#3d6b2b',x,y-4,1,5);box(g,'#ff6443',x-1,y-6,3,3);box(g,'#ffdd76',x,y-6,1,1);
  }
  return c;
}
const steps = [
  ['Library', ['Caches','Application Support','Fonts'], 1],
  ['Application Support', ['minecraft','Dock','Maps'], 0],
  ['minecraft', ['saves','versions','mods'], 2],
];
const dest = i => [260 + steps[i][2]*171, 263];
function archive(g,x,y) {
  box(g,'#31405977',x-30,y-36,64,79,5);
  box(g,'#fff',x-32,y-40,64,79,5);
  label(g,'{ }',x,y+11,31,'#c95018',800,'center');
}
function finder(g, background, step, phase) {
  // The 16:9 glass has a physical bezel outside the texture.
  g.scale(832/792, 540/488);
  g.translate(-20,-23);
  g.imageSmoothingEnabled=false;
  g.drawImage(background,20,23,792,488);
  box(g,'#ffffffdc',20,23,792,32);
  label(g,'Finder',45,47,23,'#1d2633',720);
  label(g,'File     Edit     View     Go     Window',140,47,21,'#1d2633',520);
  label(g,'9:41',750,47,21,'#1d2633',600);
  const [title, names, chosen] = steps[step];
  const drop = step === 2;
  if (!drop || phase < .29) {
    archive(g,752,174);
    box(g,'#15324bad',709,218,86,29,6);
    label(g,'mod.jar',752,240,21,'white',600,'center');
  }
  g.shadowColor='#12223b70';g.shadowOffsetY=13;g.shadowBlur=26;
  box(g,'#fdfcfa',92,132,620,241,15);g.shadowColor='transparent';
  box(g,gradient(g,132,194,'#f4f3f3','#c5c5c5'),92,132,620,62,[15,15,0,0]);
  box(g,'#a5a4a4',92,193,620,2);
  ['#ff5a4d','#ffb929','#28c644'].forEach((color,i)=>box(g,color,112+i*32,153,21,21,11));
  label(g,title,437,175,33,'#293041',660,'center');
  box(g,'#dde5ee',92,195,70,178,[0,0,0,15]);
  for(let j=0;j<4;j++)box(g,'#7797b7',113,216+j*36,27,21,5);
  names.forEach((n,i)=>{
    const x=245+i*171, selected=i===chosen && phase>.76;
    if(selected)box(g,'#d5dce5',x-61,207,122,100,12);
    box(g,'#378fd0',x-47,222,44,25,6);
    box(g,'#277bb9',x-47,230,94,62,6);
    box(g,gradient(g,232,290,'#83deff','#36a5f2'),x-48,236,96,54,5);
    box(g,'#b5ebff',x-45,235,90,3);
    const size = n.length > 12 ? 15 : 27;
    if(selected)box(g,'#2066d4',x-81,312,162,40,9);
    label(g,n,x,340,size,selected?'white':'#202937',600,'center');
  });
  const [ax,ay]=step ? dest(step-1) : [661,409], [bx,by]=dest(step);
  const reach = drop ? ease(clamp(phase/.26)) : 0;
  const k = ease(clamp(drop ? (phase-.32)/.46 : (phase-.20)/.53));
  const x = ax + (752-ax)*reach, y = ay + (174-ay)*reach;
  g.translate(x+(bx-x)*k, y+(by-y)*k-31*Math.sin(Math.PI*k));
  if (drop && phase>=.29 && phase<.82) {
    g.save(); g.globalAlpha=.78; g.scale(.8,.8); archive(g,0,0); g.restore();
  }
  if (drop && phase>.82) g.translate(45*ease(clamp((phase-.82)/.15)),0);
  if(phase>.76 && phase<.86)g.scale(.84,.84);
  g.beginPath();g.moveTo(0,0);g.lineTo(0,58);g.lineTo(14,45);g.lineTo(25,67);
  g.lineTo(37,61);g.lineTo(26,40);g.lineTo(46,40);g.closePath();
  g.lineWidth=4;g.strokeStyle='white';g.stroke();g.fillStyle='#151923';g.fill();
}

export function desktop(canvas, screen) {
  const g = canvas.getContext('2d'), git = screen.dataset.display === 'github';
  const wallpaper = git ? null : valley();
  const handle = git ? new URL(screen.href).pathname.slice(1) : '';
  const end = git ? 1 : 2.98;
  let start, previous, manual = 2;
  return {
    playing: true,
    browse(now, calm) {
      if (calm) manual = (manual + 1) % steps.length;
      else start = now;
      previous = undefined;
      return calm ? 'Folder: ' + steps[manual][0] : 'Browsing Library and Application Support, then dropping a mod into the minecraft mods folder.';
    },
    draw(now, calm, visible) {
      // Don't spend the animation waiting for the 3D model on a slow connection.
      if (visible) start ??= now;
      const elapsed = Math.max(0, now - (start ?? now));
      const frame = calm ? (git ? 1 : manual + .98) : Math.min(elapsed / 2200, end);
      this.playing = !calm && frame < end;
      if (previous === frame) return false;
      previous = frame;
      g.save();
      g.resetTransform();
      if (git) github(g, handle, frame);
      else finder(g, wallpaper, Math.floor(frame), frame % 1);
      g.restore();
      return true;
    }
  };
}
