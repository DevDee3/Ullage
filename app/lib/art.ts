export type V = [number, number, number];
export const INK = "#1d1a2f";
export const GATE = 0;

// Ported from the supplied ullage-depot-slice.html renderer.
export const P = (x: number, y: number, z = 0): [number, number] => [(x - y) * 46, (x + y) * 26.5 - z * 46];
const points = (a: V[]) => a.map((p) => P(...p).map((n) => n.toFixed(1)).join(",")).join(" ");
const face = (a: V[], fill: string, width = 2.2, extra = "") => `<polygon points="${points(a)}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" ${extra}/>`;
const plane = (x: number, y: number, w: number, d: number, fill: string, extra = "") => face([[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0]], fill, 2.2, extra);
const prism = (x: number, y: number, z: number, w: number, d: number, h: number, front: string, top: string, side: string) =>
  face([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+h],[x,y+h,z+h]], front) + face([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]], side) + face([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]], top);
const path = (a: V[]) => `M${a.map((p) => P(...p).join(",")).join(" L")}`;

export const ground = () => {
  let out = face([[-5,-3,0],[7,-3,0],[7,7,0],[-5,7,0]], "#93d6b9");
  out += face([[-5,7,0],[7,7,0],[7,7,-.8],[-5,7,-.8]], "#4f9c80") + face([[7,-3,0],[7,7,0],[7,7,-.8],[7,-3,-.8]], "#3d8269", 0);
  out += face([[7,-3,0],[7,7,0],[7,7,-.8],[7,-3,-.8]], "#3d8269");
  out += `<polygon points="${points([[-5,3.65,0],[-5+12,3.65,0],[-5+12,3.65,2.1],[-5,3.65,2.1]])}" fill="#5d5a76" stroke="${INK}" stroke-width="2.2"/>`;
  out += plane(-5,3.65,12,.1,"#cfcbe0") + plane(-5,5.65,12,.1,"#cfcbe0");
  for (let x = -5; x < 7; x++) out += plane(x + .2,4.62,.5,.07,"#ffd84d");
  return out + face([[2.1,3.8,0],[4.8,3.8,0],[4.8,5.6,0],[2.1,5.6,0]], "none", 3, 'stroke="#ffd84d" stroke-dasharray="9 7"');
};

export const tree = (x: number, y: number) => { const [a,b] = P(x,y); return `<ellipse cx="${a+8}" cy="${b+3}" rx="22" ry="9" fill="${INK}" opacity=".15"/><path d="M${a},${b}v-18" stroke="${INK}" stroke-width="5"/><circle cx="${a}" cy="${b-36}" r="21" fill="#2f8f6b" stroke="${INK}" stroke-width="2.2"/><path d="M${a-12},${b-40}a13,13 0 0 1 13,-12" fill="none" stroke="#93d6b9" stroke-width="4" stroke-linecap="round"/>`; };
export const hut = (x: number, y: number, color: string) => prism(x,y,0,1.5,1.2,1,"#fff1d6","#fff1d6","#e8d4ae") + prism(x-.1,y-.1,1,1.7,1.4,.2,color,color,color) + face([[x+.25,y+1.2,0],[x+.65,y+1.2,0],[x+.65,y+1.2,.65],[x+.25,y+1.2,.65]], "#7a6ff0") + face([[x+.85,y+1.2,.35],[x+1.3,y+1.2,.35],[x+1.3,y+1.2,.7],[x+.85,y+1.2,.7]], "#bfe3ff");
export const box = (x: number, y: number, z: number, w: number, h: number, d: number, front: string, top: string, side: string) => prism(x,y,z,w,d,h,front,top,side);
export const pipe = (a: V[], width: number, color: string) => `<path d="${path(a)}" fill="none" stroke="${INK}" stroke-width="${width+4.5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${path(a)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const tankArt = (level: number) => {
  const [x,y] = P(1.4,.9,.35), r=88, a=50, h=178;
  let out = prism(-.3,-.8,0,3.4,3.4,.35,"#cfcbe0","#aaa5c2","#928da8");
  out += `<path d="M${x-r},${y-h}V${y}A${r},${a} 0 0 0 ${x+r},${y}V${y-h}Z" fill="#f6f4ff" stroke="${INK}" stroke-width="2.5"/>`;
  out += `<path d="M${x+44},${y-h+43}V${y+43}A${r},${a} 0 0 0 ${x+r},${y}V${y-h}A${r},${a} 0 0 1 ${x+44},${y-h+43}Z" fill="#d9d4ee"/>`;
  for (const q of [.33,.66]) out += `<path d="M${x-r},${y-h*q}A${r},${a} 0 0 0 ${x+r},${y-h*q}" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".45"/>`;
  const bottom=y+40, top=y+40-(h-22), fill=top+(h-22)*(1-level);
  out += `<rect x="${x-19}" y="${top}" width="38" height="${h-22}" rx="8" fill="#fff"/><rect x="${x-19}" y="${fill}" width="38" height="${bottom-fill}" rx="${level>.06?8:0}" fill="#ff5a36"/><rect x="${x-19}" y="${top}" width="38" height="${h-22}" rx="8" fill="none" stroke="${INK}" stroke-width="3"/>`;
  for(let i=1;i<10;i++) out += `<path d="M${x+19},${bottom-(h-22)*i/10}h${i===5?13:7}" stroke="${INK}" stroke-width="2"/>`;
  out += `<ellipse cx="${x}" cy="${y-h}" rx="${r}" ry="${a}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${x}" cy="${y-h}" rx="${r-14}" ry="${a-9}" fill="none" stroke="#ff5a36" stroke-width="6"/><ellipse cx="${x}" cy="${y-h-5}" rx="22" ry="12" fill="#ffd84d" stroke="${INK}" stroke-width="2.5"/>`;
  for(let i=0;i<12;i++) out += `<path d="M${x-72},${y+4-i*14}l20,10" stroke="${INK}" stroke-width="2.5"/>`;
  return out + `<path d="M${x-72},${y+8}v-168M${x-52},${y+18}v-168" stroke="${INK}" stroke-width="3" fill="none"/>`;
};

export const gate = (progress: number, lamp: string) => {
  // progress 0 is the barrier lying across the road; progress 1 raises it.
  const m=1.45, angle=Math.max(0, Math.min(1, progress))*1.35;
  const r=(s:number):V=>[m,3.65+Math.cos(angle)*s,.85+Math.sin(angle)*s];
  let out=prism(m-.18,3.25,0,.36,.36,1.05,"#ffd84d","#ffd84d","#d9b32c");
  for(let i=0;i<8;i++) out+=pipe([r(i*.27),r((i+1)*.27)],8,i%2?"#fff":"#ff5a36");
  const [x,y]=P(m,3.43,1.35);
  return out+`<circle cx="${x}" cy="${y}" r="17" fill="${lamp}" opacity=".3"/><circle cx="${x}" cy="${y}" r="9" fill="${lamp}" stroke="${INK}" stroke-width="2.5"/>`;
};
const wheel = (x:number, rot:number) => { const [a,b]=P(x,5.1,.23); return `<g transform="translate(${a},${b}) skewY(30)"><ellipse rx="10" ry="12.5" fill="${INK}"/><circle r="4.5" fill="#fff7e8"/><path d="M0,-8V8" stroke="#8d88a8" stroke-width="1.8" transform="rotate(${rot})"/></g>`; };
export const truck = (x:number, color:string, load:number, cargo:boolean) => { let out=plane(x+.05,4.35,2.4,.95,INK,'opacity=".22"'); out+=prism(x+.05,4.25,.44,1.6,.85,.8,"#fff7e8","#efe3cb","#d9c8a8"); const body=(s:number)=>[[x+.15,5.1,.58],[x+.15+s,5.1,.58],[x+.15+s,5.1,.8],[x+.15,5.1,.8]] as V[]; out+=face(body(1.4),"#fff",1.6)+(load>0?face(body(1.4*load),"#ff5a36",1.6):""); out+=prism(x+1.75,4.28,.44,.65,.8,.72,color,color,color)+face([[x+2.4,4.37,.76],[x+2.4,4.99,.76],[x+2.4,4.99,1.08],[x+2.4,4.37,1.08]],"#bfe3ff",1.8)+face([[x+1.86,5.08,.76],[x+2.3,5.08,.76],[x+2.3,5.08,1.08],[x+1.86,5.08,1.08]],"#bfe3ff",1.8); if(cargo) out+=prism(x+.55,4.5,1.24,.4,.4,.28,"#7a6ff0","#7a6ff0","#5b50cc"); const angle=x*260; return out+wheel(x+.35,angle)+wheel(x+.85,angle)+wheel(x+2.05,angle); };
