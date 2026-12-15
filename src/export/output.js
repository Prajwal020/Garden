import { creation, validPage } from '../state/creative.js';
import { generate } from '../core/generate.js';
import { measureGlyphWidth } from '../typography/layout.js';
import { createCanvasBackend } from '../render/canvas-backend.js';
import { background, drawArtwork } from '../render/artwork.js';
import { imageBlob, animation } from './video.js';
import { vectorImage } from './svg.js';

export const motionFormats = ['webm','mp4','zip'];
export const projectFile = config => new Blob([JSON.stringify(config,null,2)],{type:'application/json'});

export function checkOptions({format,width,height,fps,duration,quality}) {
  if (!['png','alpha','jpeg','svg',...motionFormats].includes(format)) throw Error('Unsupported format.');
  if (!validPage(width,height)) {
    throw Error('Use 16–4096 pixels per side and up to 12 megapixels.');
  }
  if (!Number.isInteger(quality) || quality < 1 || quality > 100) throw Error('Choose a quality between 1 and 100.');
  if (motionFormats.includes(format)) {
    if (![12,24,30,60].includes(fps) || !(duration >= .5 && duration <= 30 && Number.isInteger(duration*2))) {
      throw Error('Choose 0.5–30 seconds in half-second steps and a listed frame rate.');
    }
    if (width * height * fps * duration > 2200000000) throw Error('Use a shorter animation, smaller size or fewer frames per second.');
  }
}

// Freeze a single config, palette and set of font metrics for the entire job.
export async function renderFile(app, options, signal, progress = () => {}) {
  const config = app.state;
  const { width,height,format,quality } = options;
  if (format === 'json') return projectFile(config);
  checkOptions(options);
  const theme = app.theme, font = app.currentFont(), pal = app.pal();
  const poster = config.mode === 'poster';
  const time = poster ? (app.now() - app.pt0)
    : creation(config) !== 'garden' ? config.design.duration * 1000 : (app.timeline?.ms ?? 10000);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  const cache = {};
  await document.fonts.load('700 100px ' + font.css).catch(() => {});
  signal.throwIfAborted();
  const scene = generate(config,{theme,width,height,measureWidth: ch => measureGlyphWidth(g,cache,font.css,ch)});
  const scale = poster ? Math.min(width,height)/1080 : 1;
  const dx = (width-scene.width*scale)/2, dy = (height-scene.height*scale)/2;
  const transform = 'translate(' + dx + ' ' + dy + ') scale(' + scale + ')';
  const paint = (backend, t = time) => drawArtwork(backend, scene, config, theme, pal, t);
  const backdrop = () => {
    g.resetTransform();
    if (format === 'alpha') g.clearRect(0,0,width,height);
    else background(g,width,height,pal,config);
  };
  if (format === 'svg') return vectorImage({
    width,height,font,config,pal,transform,paint,
    backdrop: () => { backdrop(); return canvas.toDataURL(); }
  },signal);
  const backend = createCanvasBackend(g,font.css,config.design?.weight);
  function draw(t) {
    backdrop();
    g.setTransform(scale,0,0,scale,dx,dy);
    paint(backend,t);
  }
  if (motionFormats.includes(format)) {
    const d = config.design;
    const rate = poster ? 1 : (d?.playback ?? 100)/100;
    return animation(canvas,ms => {
      let t = ms*rate;
      if (!poster && d) t = d.loop ? t % (d.duration*1000) : Math.min(t,d.duration*1000);
      draw(t);
    },options,signal,progress);
  }
  draw(time);
  return imageBlob(canvas,format === 'jpeg' ? 'image/jpeg' : 'image/png',quality);
}
