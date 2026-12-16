import { filename } from '../tests/e2e/helpers/golden-cases.js';

// Use the same browser as the capture to lay out labelled full-frame thumbnails.
export async function contactSheet(browser, cases, frames) {
  const page = await browser.newPage();
  try {
    const rows = [];
    for (const item of cases) {
      let row = item.season && rows.at(-1)?.seasons ? rows.at(-1) : null;
      if (!row) {
        const title = item.ed.id + (item.season ? '   /   Seasons' : '') + '   /   ' + item.vp.name;
        row = {title, seasons:Boolean(item.season), cells:[]};
        rows.push(row);
      }
      for (const ms of item.times) {
        const png = frames.get(filename(item,ms));
        row.cells.push({label:(item.season ? item.season+'   ' : '')+ms/1000+' s',png:png.toString('base64')});
      }
    }
    const image = await page.evaluate(async ({rows,version})=>{
      const sheet = document.createElement('canvas');
      sheet.width = 1350;
      sheet.height = 105+rows.length*315;
      const g = sheet.getContext('2d');
      g.fillStyle = '#f3f1e9';
      g.fillRect(0,0,sheet.width,sheet.height);
      g.fillStyle = '#133c30';
      g.font = 'bold 36px Georgia, serif';
      g.fillText('Garden    /    V'+version+'    /    High',32,58);
      for (const [n,row] of rows.entries()) {
        const y = n*315+98, w = 1290/row.cells.length;
        g.fillStyle = '#174839';
        g.font = 'bold 18px monospace';
        g.fillText(row.title,32,y);
        for (const [i,cell] of row.cells.entries()) {
          const img = new Image();
          img.src = 'data:image/png;base64,'+cell.png;
          await img.decode();
          const scale = Math.min((w-14)/img.width,235/img.height);
          const cx = 30+w*(i+.5);
          g.drawImage(img,cx-img.width*scale/2,y+13,img.width*scale,img.height*scale);
          g.font = '16px monospace';
          g.fillText(cell.label,cx-g.measureText(cell.label).width/2,y+271);
        }
      }
      return sheet.toDataURL().split(',')[1];
    },{rows,version:cases[0].version});
    return Buffer.from(image,'base64');
  } finally { await page.close(); }
}
