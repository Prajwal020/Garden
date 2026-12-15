// Paths are shared by raster, motion and SVG output. Work in units of the
// shorter edge to retain the weight of a hairline on either orientation.
export function drawCard(B, {width:w, height:h}, {frame}, C) {
  const u = Math.min(w,h) / 1000;
  const border = (inset,weight) => {
    const a = inset*u;
    for (const y of [a,h-a]) B.stroke([[a,y],[w-a,y]],C.blue,weight*u);
    for (const x of [a,w-a]) B.stroke([[x,a],[x,h-a]],C.blue,weight*u);
  };
  const ellipse = (x,y,length,radius,angle,col) => {
    const points = [];
    for (let i=0; i<24; i++) {
      const t = Math.PI*i/12;
      const dx = length*Math.cos(t)*u, dy = radius*Math.sin(t)*u;
      points.push([x + dx*Math.cos(angle)-dy*Math.sin(angle), y + dx*Math.sin(angle)+dy*Math.cos(angle)]);
    }
    B.fill(points,col);
  };
  const flower = (x,y,size) => {
    for (let i=0; i<7; i++) {
      const a = i*Math.PI*2/7;
      ellipse(x+Math.cos(a)*size*u*.54,y+Math.sin(a)*size*u*.54,size*.54,size*.26,a,C.red);
    }
    ellipse(x,y,size*.27,size*.27,0,C.accent);
  };
  if (frame === 'line') {
    border(36,2.2);
    border(48,1);
    for (const y of [42*u,h-42*u]) {
      for (const k of [-1,0,1]) {
        const x = w/2 + k*26*u;
        const r = k ? 5 : 10;
        B.fill([[x-r*u,y],[x,y-r*u],[x+r*u,y],[x,y+r*u]],C.red);
      }
    }
    return;
  }
  if (frame === 'arch') {
    const r = Math.min(w*.41,h*.34);
    const top = h*.065;
    for (const pad of [0,10*u]) {
      const left = w*.075 + pad, right = w-left, base = h-top-pad;
      const points = [[left,base],[left,top+r]];
      for (let i=0; i<=80; i++) {
        const a = i*Math.PI/80;
        points.push([w/2-(w/2-left)*Math.cos(a), top+r-(r-pad)*Math.sin(a)]);
      }
      points.push([right,top+r],[right,base]);
      B.stroke(points,C.blue,pad ? u : 2.4*u);
      B.stroke([[left,base],[right,base]],C.blue,pad ? u : 2.4*u);
    }
    for (const y of [top+5*u,h-top-5*u]) flower(w/2,y,39);
    return;
  }
  border(47,1.7);
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    const point = (x,y) => [sx === 1 ? x*u : w-x*u, sy === 1 ? y*u : h-y*u];
    for (const vertical of [false,true]) {
      const at = (x,y) => vertical ? point(y,x) : point(x,y);
      B.stroke([at(86,86),at(140,60),at(225,100),at(320,65)],C.blue,2.7*u);
      for (let i=0; i<7; i++) {
        const x = 120+i*28, y = 75 + Math.sin(i*.4)*5;
        const sign = i%2 ? -1 : 1;
        const tip = at(x+31,y+sign*(i%2 ? 19 : 35));
        const base = at(x,y);
        B.fill([base,base,at(x+5,y+sign*22),tip,tip,at(x+26,y+sign*4)],C.blue);
      }
      flower(...at(320,65),12);
      flower(...at(183,119),15);
    }
    flower(...point(81,81),44);
  }
}
