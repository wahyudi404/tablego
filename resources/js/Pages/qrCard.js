import QRCode from 'qrcode';

export const tableUrl = (code) => window.location.origin + '/?meja=' + code;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function drawCard(ctx, ox, oy, w, h, restaurantName, table) {
  const s = w / 1240;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  const W = 1240, H = 1754;
  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#cfc4f5';
  ctx.beginPath(); ctx.arc(W + 40, -60, 330, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8f169';
  ctx.beginPath(); ctx.arc(-70, H + 40, 300, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.lineWidth = 3;
  roundRect(ctx, 48, 48, W - 96, H - 96, 56); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  const name = (restaurantName || 'TableGo').toUpperCase();
  const pillW = ctx.measureText(name).width + 96;
  ctx.fillStyle = '#c8f169';
  roundRect(ctx, (W - pillW) / 2, 120, pillW, 84, 42); ctx.fill();
  ctx.fillStyle = '#14161a';
  ctx.fillText(name, W / 2, 176);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 118px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Order Here', W / 2, 370);
  ctx.fillStyle = 'rgba(255,255,255,.72)';
  ctx.font = '500 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Scan the QR to see the menu & order', W / 2, 448);

  const qrData = await QRCode.toDataURL(tableUrl(table.code), { width: 760, margin: 1, color: { dark: '#14161a', light: '#ffffff' } });
  const img = new Image();
  await new Promise((resolve) => { img.onload = resolve; img.src = qrData; });
  ctx.fillStyle = '#cfc4f5';
  roundRect(ctx, 252, 540, 760, 760, 64); ctx.fill();
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 240, 528, 760, 760, 64); ctx.fill();
  ctx.drawImage(img, 292, 580, 656, 656);

  ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
  const tName = table.name.toUpperCase();
  const tW = ctx.measureText(tName).width + 110;
  ctx.fillStyle = '#c8f169';
  roundRect(ctx, (W - tW) / 2, 1360, tW, 96, 48); ctx.fill();
  ctx.fillStyle = '#14161a';
  ctx.fillText(tName, W / 2, 1426);

  const steps = [['1', 'Scan the QR', '#c8f169'], ['2', 'Pick your menu', '#cfc4f5'], ['3', 'Food is served', '#ffffff']];
  steps.forEach(([n, label, color], i) => {
    const cx = 280 + i * 340;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx, 1560, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14161a';
    ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(n, cx, 1576);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, cx, 1662);
  });
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = '500 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Pay at the cashier · TableGo', W / 2, 1718);
  ctx.restore();
}

function download(canvas, filename) {
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = filename;
  a.click();
}

export async function downloadTableCard(restaurantName, table) {
  const canvas = document.createElement('canvas');
  canvas.width = 1240; canvas.height = 1754;
  await drawCard(canvas.getContext('2d'), 0, 0, 1240, 1754, restaurantName, table);
  download(canvas, 'tablego-' + table.code + '.png');
}

export async function downloadA4Sheet(restaurantName, tables) {
  const canvas = document.createElement('canvas');
  canvas.width = 2480; canvas.height = 3508; // A4 at 300dpi
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const cw = canvas.width / 2, ch = canvas.height / 2;
  for (let i = 0; i < Math.min(4, tables.length); i++) {
    await drawCard(ctx, (i % 2) * cw, Math.floor(i / 2) * ch, cw, ch, restaurantName, tables[i]);
  }
  ctx.strokeStyle = '#9ca3af';
  ctx.setLineDash([18, 14]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cw, 0); ctx.lineTo(cw, canvas.height);
  ctx.moveTo(0, ch); ctx.lineTo(canvas.width, ch);
  ctx.stroke();
  download(canvas, 'tablego-table-cards-a4.png');
}
