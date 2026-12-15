import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import config from '../playwright.config.js';
import setup from '../tests/global-setup.mjs';
import { EDITIONS, installFontRoutes, installVirtualClock } from '../tests/e2e/helpers/garden-harness.js';

const dir = 'docs/previews/phase-6';
const titles = ['Type Garden','Sunlit Meadow','Lotus Pond','Night Bloom','Sakura Wind','Desert Bloom','Studio'];
const subjects = ['rose','meadow','lotus','luna','sakura','arid','studio'];
await mkdir(dir,{ recursive:true });
const browser = await chromium.launch(config.use.launchOptions);
const stop = await setup();
try {
  const page = await browser.newPage();
  await installFontRoutes(page);
  await installVirtualClock(page,0);
  const frames = [];
  for (const [index,ed] of EDITIONS.slice(1).entries()) {
    await page.goto(process.env.PW_BASE_URL + '/' + ed.file + '?tgtest=1&tgseed=' + ed.seed);
    const pair = await page.evaluate(async ([subject,words]) => {
      const app = window.__tg;
      await document.fonts.load('700 100px ' + app.F);
      await document.fonts.ready;
      const { generate } = await import('/src/core/generate.js');
      const { background,drawArtwork } = await import('/src/render/artwork.js');
      const { createCanvasBackend } = await import('/src/render/canvas-backend.js');
      const { measureGlyphWidth } = await import('/src/typography/layout.js');
      const { theme, F:font } = app;
      const pal = app.pal();
      function frame(genVersion,mode,liveText,width,height,time) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const g = canvas.getContext('2d');
        const c = { ...app.state, genVersion, mode, liveText, text:words, preset:'breathe' };
        const cache = {};
        const scene = generate(c,{theme,width,height,measureWidth:ch=>measureGlyphWidth(g,cache,font,ch)});
        background(g,width,height,pal,c);
        drawArtwork(createCanvasBackend(g,font),scene,c,theme,pal,time);
        return canvas.toDataURL();
      }
      return [1,2].map(v => [
        frame(v,'type',subject,1280,520,8000),
        frame(v,'poster',words,1080,1080,1500),
        frame(v,'type',words,390,844,8000)
      ]);
    },[subjects[index],ed.text]);
    if (pair[0].some((frame,j) => frame === pair[1][j])) throw Error('Unchanged frame for ' + ed.id);
    frames.push({name:titles[index],seed:ed.seed,images:pair.map(row=>row[0])});
    await save(ed.id,[{...frames.at(-1),images:pair.flat()}],index);
  }
  await save('overview',frames);
  if (process.argv.includes('--motion')) await captureMotion(page);
  async function save(name,rows,index) {
    const png = await page.evaluate(async ({rows,index}) => {
      const overview = rows.length > 1;
      const canvas = document.createElement('canvas');
      const w = canvas.width = overview ? 1320 : 1816;
      const h = canvas.height = overview ? 2176 : 1232;
      const g = canvas.getContext('2d');
      g.fillStyle = '#f6f4ed';
      g.fillRect(0,0,w,h);
      const label = (s,x,y,size,serif=false,align='left') => {
        g.textAlign = align;
        g.font = serif ? size+'px Georgia, serif' : 'bold '+size+'px Consolas, monospace';
        g.fillStyle = serif ? '#142f26' : '#35634d';
        g.fillText(s,x,y);
      };
      const image = async (src,x,y,width,height,zoom=1,cy=.5) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        g.imageSmoothingQuality = 'high';
        const w = img.width/zoom, h = img.height/zoom;
        g.drawImage(img,(img.width-w)/2,img.height*cy-h/2,w,h,x,y,width,height);
      };
      const m = overview ? 30 : 48;
      const col = overview ? 622 : 848;
      label('G A R D E N    /    B O T A N I C A L   S T U D I E S',m,40,16);
      label(overview ? 'PHASE 06' : '0'+(index+1)+'   /   07',w-m,40,17,false,'right');
      label(overview ? 'Seven gardens, two versions' : rows[0].name,m,102,52,true);
      if (!overview) label('SEED '+rows[0].seed+'    /    DEFAULT PALETTE',w-m,100,18,false,'right');
      for (const v of [0,1]) {
        const x = v ? w-m-col : m;
        label(v ? 'V2    /    PREVIEW' : 'V1    /    ORIGINAL',x,146,20);
        if (overview) {
          for (const [i,row] of rows.entries()) {
            const y = 191+i*282;
            label(row.name,x,y-8,21,true);
            // Enlarge the same region on each side. Full frames are on the edition sheets.
            const [zoom,centre] = [[1.78,.46],[1.48,.425],[1.49,.47],[1.66,.48],[1.1,.47],[2.25,.455],[1.48,.48]][i];
            await image(row.images[v],x,y,col,253,zoom,centre);
          }
        } else {
          const images = rows[0].images;
          label('TYPE    1280 × 520    /    8 s',x+col,146,17,false,'right');
          await image(images[v*3],x,165,col,345);
          label('POSTER    1080 × 1080    /    1.5 s',x,560,17);
          label('TYPE    390 × 844    /    8 s',x+col,560,17,false,'right');
          await image(images[v*3+1],x,578,568,568);
          await image(images[v*3+2],x+586,578,262,568);
        }
      }
      if (!overview) label('Each pair uses the same words, palette, seed, font, canvas and clock.',m,h-34,21,true);
      return canvas.toDataURL().split(',')[1];
    },{rows,index});
    await writeFile(dir+'/'+name+'.png',Buffer.from(png,'base64'));
    console.log('Saved '+name);
  }
} finally {
  await browser.close();
  await stop();
}

async function captureMotion(page) {
  const data = await page.evaluate(async ({editions,titles}) => {
    const { animation } = await import('/src/export/video.js');
    const { generate } = await import('/src/core/generate.js');
    const { createCanvasBackend } = await import('/src/render/canvas-backend.js');
    const { background,drawArtwork } = await import('/src/render/artwork.js');
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const g = canvas.getContext('2d');
    const scenes = [];
    // Load each edition's real font CSS and palette without reimplementing them here.
    for (const ed of editions) {
      const frame = document.createElement('iframe');
      const loaded = new Promise(resolve => frame.onload = resolve);
      frame.src = '/' + ed.file + '?tgtest=1&tgseed=' + ed.seed;
      document.body.append(frame);
      await loaded;
      const win = frame.contentWindow;
      const app = win.__tg;
      await win.document.fonts.load('700 100px ' + app.F);
      app.rebuild({force:true});
      const pair = [1,2].map(genVersion => {
        const c = {...app.state,genVersion,mode:'poster',text:ed.text,preset:'grow'};
        const scene = generate(c,{theme:app.theme,measureWidth:ch=>app.mw(ch)});
        const ctx = win.document.createElement('canvas').getContext('2d');
        ctx.canvas.width = ctx.canvas.height = 1080;
        const B = createCanvasBackend(ctx,app.F);
        const pal = app.pal();
        return ms => {
          background(ctx,1080,1080,pal,c);
          drawArtwork(B,scene,c,app.theme,pal,ms);
          return ctx.canvas;
        };
      });
      scenes.push(pair);
    }
    g.imageSmoothingQuality = 'high';
    const draw = ms => {
      const index = Math.floor(ms/6000);
      g.fillStyle = '#f6f4ed';
      g.fillRect(0,0,1280,720);
      g.fillStyle = '#142f26';
      g.font = '38px Georgia, serif';
      g.fillText(titles[index],32,50);
      g.font = 'bold 17px Consolas, monospace';
      g.fillStyle = '#35634d';
      g.fillText('V1  /  ORIGINAL',32,82);
      g.fillText('V2  /  PREVIEW',648,82);
      g.fillText('G A R D E N    /    0'+(index+1)+'   OF   07',972,50);
      for (const v of [0,1]) g.drawImage(scenes[index][v](ms%6000),32+616*v,98,600,600);
    };
    const options = {width:1280,height:720,duration:scenes.length*6,fps:24,format:'mp4',quality:73};
    const blob = await animation(canvas,draw,options,new AbortController().signal,()=>{});
    return new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(blob);
    });
  },{editions:EDITIONS.slice(1),titles});
  await writeFile(dir+'/growth.mp4',Buffer.from(data,'base64'));
}
