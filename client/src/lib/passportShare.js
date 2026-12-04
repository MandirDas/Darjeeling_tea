import QRCode from 'qrcode';
import { normalizeText } from '../utils/format.js';
import {
  formatStampDisplayDate,
  getProgress,
  getStampRotationDeg,
  getUniqueEstates,
} from './passport.js';
import {
  APP_NAME,
  CARD_HEIGHT,
  CARD_WIDTH,
  drawContainedImage,
  drawFeatheredImage,
  drawRoundedRect,
  loadImage,
  resolveAppUrl,
} from './shareCard.js';

const STAMP_SHAPES = {
  makaibari: 'circle',
  castleton: 'rect',
  'margarets hope': 'ellipse',
  jungpana: 'hex',
  thurbo: 'dome',
  goomtee: 'shield',
  'happy valley': 'flathex',
  singell: 'diamond',
  glenburn: 'scallop',
  badamtam: 'ticket',
};

export function generateQrMatrix(value) {
  const text = String(value || resolveAppUrl());
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const data = Array.from(qr.modules.data, (v) => Boolean(v));
  return { size, data };
}

export function drawQrMatrix(ctx, url, x, y, boxSize, fg = '#163B2C', bg = '#FFFFFF') {
  const { size, data } = generateQrMatrix(url);
  drawRoundedRect(ctx, x - 6, y - 6, boxSize + 12, boxSize + 12, 10);
  ctx.fillStyle = bg;
  ctx.fill();

  const cell = boxSize / size;
  ctx.fillStyle = fg;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (data[row * size + col]) {
        ctx.fillRect(
          x + col * cell,
          y + row * cell,
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }
}

export function preparePassportShareSlots(estatesInput = [], passport = {}) {
  const uniqueEstates = getUniqueEstates(estatesInput);
  const progress = getProgress(uniqueEstates, {
    storage: {
      getItem: () => JSON.stringify(passport || {}),
    },
  });

  // Ensure collected stamps appear cleanly if total > 10 while preserving natural order when <= 10
  let ordered = uniqueEstates;
  if (uniqueEstates.length > 10) {
    const collected = [];
    const uncollected = [];
    for (const name of uniqueEstates) {
      if (passport?.[normalizeText(name)]) collected.push(name);
      else uncollected.push(name);
    }
    ordered = [...collected, ...uncollected];
  }

  const visibleEstates = ordered.slice(0, 10);
  const overflowCount = Math.max(0, uniqueEstates.length - 10);

  return {
    visibleEstates,
    overflowCount,
    overflowLabel: overflowCount > 0 ? `+${overflowCount} more` : '',
    collected: progress.collected,
    total: uniqueEstates.length,
    counterLabel: `${progress.collected} of ${uniqueEstates.length}`,
  };
}

export function buildPassportShareFileName({ mode = 'passport', estate = '' } = {}) {
  if (mode === 'new_stamp' && estate) {
    const slug = String(estate)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${slug || 'darjeeling'}-tea-stamp.png`;
  }
  return 'darjeeling-tea-passport.png';
}

export function buildPassportShareCaption({
  mode = 'passport',
  estate = '',
  date = '',
  collected = 0,
  total = 0,
  appUrl = '',
} = {}) {
  const url = appUrl || resolveAppUrl();
  if (mode === 'new_stamp' && estate) {
    const datePart = date ? ` (${formatStampDisplayDate(date)})` : '';
    return [
      `New Tea Passport stamp: ${estate}${datePart}`,
      `${collected} of ${total} Darjeeling estates collected · ${APP_NAME}`,
      url,
    ]
      .filter(Boolean)
      .join('\n');
  }
  const explorerLine = collected > 0 && collected === total ? ' — Tea Explorer!' : '';
  return [
    `My Darjeeling Tea Passport: ${collected} of ${total} estates collected${explorerLine} · ${APP_NAME}`,
    url,
  ]
    .filter(Boolean)
    .join('\n');
}

function traceShape(ctx, shape, r) {
  ctx.beginPath();
  if (shape === 'rect') {
    const w = r * 1.92;
    const h = r * 1.62;
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, r * 0.22);
    return;
  }
  if (shape === 'ellipse') {
    ctx.ellipse(0, 0, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
    return;
  }
  if (shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const px = r * Math.cos(a);
      const py = r * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }
  if (shape === 'flathex') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = r * 1.04 * Math.cos(a);
      const py = r * 0.92 * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }
  if (shape === 'dome') {
    const w = r * 1.72;
    const h = r * 1.72;
    ctx.moveTo(-w / 2, h / 2);
    ctx.lineTo(-w / 2, -h * 0.1);
    ctx.arc(0, -h * 0.1, w / 2, Math.PI, 0, false);
    ctx.lineTo(w / 2, h / 2);
    ctx.closePath();
    return;
  }
  if (shape === 'shield') {
    const w = r * 1.72;
    ctx.moveTo(-w / 2, -r * 0.86);
    ctx.lineTo(w / 2, -r * 0.86);
    ctx.lineTo(w / 2, r * 0.1);
    ctx.bezierCurveTo(w / 2, r * 0.58, r * 0.3, r * 0.86, 0, r * 1.0);
    ctx.bezierCurveTo(-r * 0.3, r * 0.86, -w / 2, r * 0.58, -w / 2, r * 0.1);
    ctx.closePath();
    return;
  }
  if (shape === 'diamond') {
    ctx.moveTo(0, -r * 1.04);
    ctx.lineTo(r * 1.04, 0);
    ctx.lineTo(0, r * 1.04);
    ctx.lineTo(-r * 1.04, 0);
    ctx.closePath();
    return;
  }
  if (shape === 'scallop') {
    const lobes = 16;
    const outerR = r * 1.06;
    const innerR = r * 0.9;
    for (let i = 0; i < lobes; i++) {
      const a1 = (i * 2 * Math.PI) / lobes;
      const mid = ((i + 0.5) * 2 * Math.PI) / lobes;
      const a2 = ((i + 1) * 2 * Math.PI) / lobes;
      const x1 = innerR * Math.cos(a1);
      const y1 = innerR * Math.sin(a1);
      const xc = outerR * Math.cos(mid);
      const yc = outerR * Math.sin(mid);
      const x2 = innerR * Math.cos(a2);
      const y2 = innerR * Math.sin(a2);
      if (i === 0) ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(xc, yc, x2, y2);
    }
    ctx.closePath();
    return;
  }
  if (shape === 'ticket') {
    const w = r * 0.82;
    const h = r * 0.78;
    const n = r * 0.18;
    ctx.moveTo(-w + n, -h);
    ctx.lineTo(w - n, -h);
    ctx.quadraticCurveTo(w - n, -h + n, w, -h + n);
    ctx.lineTo(w, h - n);
    ctx.quadraticCurveTo(w - n, h - n, w - n, h);
    ctx.lineTo(-w + n, h);
    ctx.quadraticCurveTo(-w + n, h - n, -w, h - n);
    ctx.lineTo(-w, -h + n);
    ctx.quadraticCurveTo(-w + n, -h + n, -w + n, -h);
    ctx.closePath();
    return;
  }
  ctx.arc(0, 0, r, 0, Math.PI * 2);
}

function drawStampMotif(ctx, shape, r) {
  ctx.save();
  ctx.strokeStyle = '#C8372D';
  ctx.lineWidth = Math.max(1.8, r * 0.032);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const yOff = -r * 0.34;

  if (shape === 'rect') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, yOff + r * 0.02);
    ctx.lineTo(0, yOff - r * 0.14);
    ctx.lineTo(r * 0.14, yOff + r * 0.02);
    ctx.strokeRect(-r * 0.1, yOff + r * 0.02, r * 0.2, r * 0.22);
    ctx.moveTo(-r * 0.22, yOff + r * 0.24);
    ctx.lineTo(r * 0.22, yOff + r * 0.24);
    ctx.stroke();
  } else if (shape === 'shield') {
    ctx.beginPath();
    ctx.arc(0, yOff + r * 0.06, r * 0.17, 0, Math.PI, false);
    ctx.lineTo(-r * 0.17, yOff + r * 0.06);
    ctx.moveTo(-r * 0.24, yOff + r * 0.26);
    ctx.lineTo(r * 0.24, yOff + r * 0.26);
    ctx.stroke();
  } else if (shape === 'diamond' || shape === 'ellipse') {
    ctx.beginPath();
    ctx.moveTo(0, yOff + r * 0.2);
    ctx.lineTo(0, yOff - r * 0.15);
    ctx.ellipse(-r * 0.1, yOff, r * 0.1, r * 0.06, -0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.11, yOff - r * 0.04, r * 0.1, r * 0.06, 0.5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, yOff + r * 0.16);
    ctx.lineTo(-r * 0.11, yOff - r * 0.08);
    ctx.lineTo(0, yOff + r * 0.05);
    ctx.lineTo(r * 0.14, yOff - r * 0.12);
    ctx.lineTo(r * 0.32, yOff + r * 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCanvasStamp(ctx, { estate, date = '', collected = false, cx, cy, radius, rotationDeg = 0 }) {
  const shape = STAMP_SHAPES[normalizeText(estate)] || 'circle';
  const ink = collected ? '#C8372D' : '#8A918B';
  const serifFont = 'Fraunces, Georgia, serif';
  const sansFont = '"DM Sans", sans-serif';

  ctx.save();
  ctx.translate(cx, cy);
  if (collected && rotationDeg) {
    ctx.rotate((rotationDeg * Math.PI) / 180);
  }

  // Outer frame
  traceShape(ctx, shape, radius);
  ctx.fillStyle = collected ? 'rgba(200, 55, 45, 0.05)' : 'rgba(138, 145, 139, 0.03)';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = collected ? Math.max(2.6, radius * 0.042) : 2.2;
  ctx.setLineDash(collected ? [] : [7, 6]);
  ctx.stroke();

  // Inner double border
  traceShape(ctx, shape === 'scallop' ? 'circle' : shape, radius * 0.87);
  ctx.lineWidth = collected ? Math.max(1.3, radius * 0.022) : 1.3;
  ctx.strokeStyle = collected ? 'rgba(200, 55, 45, 0.78)' : 'rgba(138, 145, 139, 0.55)';
  ctx.stroke();
  ctx.setLineDash([]);

  if (collected) {
    drawStampMotif(ctx, shape, radius);
  }

  // Name split into max 2 lines cleanly
  const cleanName = String(estate || '').trim();
  const words = cleanName.split(/\s+/);
  const lines =
    cleanName.length > 11 && words.length >= 2
      ? [words[0], words.slice(1).join(' ')]
      : [cleanName];

  ctx.fillStyle = ink;
  const titleFontPx = Math.round(radius * (lines.length > 1 ? 0.19 : cleanName.length > 10 ? 0.2 : 0.24));
  ctx.font = `700 ${titleFontPx}px ${serifFont}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (lines.length === 1) {
    ctx.fillText(lines[0], 0, collected ? radius * 0.14 : 0);
  } else {
    ctx.fillText(lines[0], 0, (collected ? radius * 0.06 : -titleFontPx * 0.55));
    ctx.fillText(lines[1], 0, (collected ? radius * 0.26 : titleFontPx * 0.55));
  }

  if (collected && date) {
    ctx.font = `700 ${Math.round(radius * 0.155)}px ${sansFont}`;
    ctx.fillText(formatStampDisplayDate(date), 0, radius * 0.5);
  } else if (!collected) {
    ctx.fillStyle = '#7E857F';
    ctx.font = `600 ${Math.round(radius * 0.14)}px ${sansFont}`;
    ctx.fillText('Not yet collected', 0, radius * 0.48);
  }

  ctx.restore();
}

function drawCanvasExplorerSeal(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);

  const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#FFF1BA');
  grad.addColorStop(0.55, '#E4A622');
  grad.addColorStop(1, '#A66A04');

  ctx.beginPath();
  const teeth = 24;
  for (let i = 0; i < teeth * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.87;
    const a = (i * Math.PI) / teeth - Math.PI / 2;
    const px = rad * Math.cos(a);
    const py = rad * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#8C5802';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFF4C8';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = '#4A2E00';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(r * 0.26)}px Fraunces, Georgia, serif`;
  ctx.fillText('TEA', 0, -r * 0.12);
  ctx.font = `800 ${Math.round(r * 0.18)}px "DM Sans", sans-serif`;
  ctx.fillText('EXPLORER', 0, r * 0.16);
  ctx.restore();
}

function drawNewStampRibbon(ctx, text, cx, cy, w, h) {
  ctx.save();
  ctx.fillStyle = '#9D2820';
  // Left & right folded tabs
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 - 28, cy + 12);
  ctx.lineTo(cx - w / 2 + 12, cy + 12);
  ctx.lineTo(cx - w / 2 + 12, cy + h + 10);
  ctx.lineTo(cx - w / 2 - 28, cy + h + 10);
  ctx.lineTo(cx - w / 2 - 14, cy + h / 2 + 11);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + w / 2 + 28, cy + 12);
  ctx.lineTo(cx + w / 2 - 12, cy + 12);
  ctx.lineTo(cx + w / 2 - 12, cy + h + 10);
  ctx.lineTo(cx + w / 2 + 28, cy + h + 10);
  ctx.lineTo(cx + w / 2 + 14, cy + h / 2 + 11);
  ctx.closePath();
  ctx.fill();

  drawRoundedRect(ctx, cx - w / 2, cy, w, h, 14);
  ctx.fillStyle = '#C8372D';
  ctx.fill();

  ctx.fillStyle = '#FFF9F0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 32px Fraunces, Georgia, serif';
  ctx.fillText(text, cx, cy + h / 2 + 1);
  ctx.restore();
}

export async function renderPassportCardPng({
  mode = 'passport',
  estates = [],
  passport = {},
  newStampRecord = null,
  appUrl = resolveAppUrl(),
  providedAssets = null,
} = {}) {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering is only available in a browser environment.');
  }
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback cleanly to default font stack
    }
  }

  const assets = providedAssets || {};
  const [logoImg, peaksImg, hillTopImg, leafImg] = await Promise.all([
    loadImage(assets.logoTile),
    loadImage(assets.himalayaPeaks),
    loadImage(assets.teaHillTop),
    loadImage(assets.leafSingleA),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');

  const serifFont = 'Fraunces, Georgia, serif';
  const sansFont = '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const DEEP_GREEN = '#1F4D3A';
  const DEEP_FOREST = '#163B2C';
  const PARCHMENT = '#FAF5E9';

  // Full cream frame + Himalayan dark green top header
  ctx.fillStyle = '#EDE6D2';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const headerGrad = ctx.createLinearGradient(0, 0, 0, 265);
  headerGrad.addColorStop(0, DEEP_FOREST);
  headerGrad.addColorStop(1, DEEP_GREEN);
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, CARD_WIDTH, 240);

  if (peaksImg) {
    drawFeatheredImage(ctx, peaksImg, 360, 12, 720, 195, {
      fadeLeft: 0.4,
      fadeTop: 0.05,
      fadeBottom: 0.25,
      alpha: 0.55,
    });
  }
  if (hillTopImg) {
    drawFeatheredImage(ctx, hillTopImg, 540, 82, 540, 162, {
      fadeLeft: 0.42,
      alpha: 0.72,
    });
  }

  // Header brand lockup
  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, 58, 46, 78, 78, 20);
    ctx.clip();
    ctx.drawImage(logoImg, 58, 46, 78, 78);
    ctx.restore();
  }

  ctx.fillStyle = '#FAF5E9';
  ctx.font = `700 40px ${serifFont}`;
  ctx.fillText('Darjeeling Tea AI', 156, 86);
  ctx.fillStyle = '#F7E8C9';
  ctx.font = `500 22px ${sansFont}`;
  ctx.fillText('Tea Passport · Ghum Festival 2026', 156, 120);

  // Sculpted parchment passport body
  const cardX = 36;
  const cardY = 176;
  const cardW = CARD_WIDTH - 72;
  const cardH = CARD_HEIGHT - 210;

  ctx.save();
  ctx.shadowColor = 'rgba(20, 48, 36, 0.16)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = PARCHMENT;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.strokeStyle = 'rgba(31, 77, 58, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const summary = preparePassportShareSlots(estates, passport);

  // Card Title & Progress Badge
  ctx.fillStyle = DEEP_GREEN;
  ctx.font = `700 50px ${serifFont}`;
  ctx.fillText('My Tea Passport', 84, 266);

  const badgeCx = CARD_WIDTH - 144;
  const badgeCy = 250;
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(31, 77, 58, 0.25)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = DEEP_GREEN;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 28px ${sansFont}`;
  ctx.fillText(summary.counterLabel, badgeCx, badgeCy - 10);
  ctx.font = `500 20px ${sansFont}`;
  ctx.fillStyle = '#57625A';
  ctx.fillText('estates', badgeCx, badgeCy + 20);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  if (leafImg) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    drawContainedImage(ctx, leafImg, 118, 1140, 120, 120);
    ctx.restore();
  }

  if (mode === 'new_stamp' && newStampRecord) {
    drawNewStampRibbon(ctx, 'New stamp earned', CARD_WIDTH / 2, 340, 480, 72);

    drawCanvasStamp(ctx, {
      estate: newStampRecord.estate,
      date: newStampRecord.firstDate,
      collected: true,
      cx: CARD_WIDTH / 2,
      cy: 650,
      radius: 175,
      rotationDeg: getStampRotationDeg(newStampRecord.estate),
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = DEEP_GREEN;
    ctx.font = `700 52px ${serifFont}`;
    ctx.fillText(newStampRecord.estate, CARD_WIDTH / 2, 920);

    ctx.fillStyle = '#57625A';
    ctx.font = `600 28px ${sansFont}`;
    ctx.fillText(formatStampDisplayDate(newStampRecord.firstDate), CARD_WIDTH / 2, 972);
    ctx.textAlign = 'left';
  } else {
    const allDone = summary.total > 0 && summary.collected === summary.total;
    if (allDone) {
      drawCanvasExplorerSeal(ctx, CARD_WIDTH - 245, 250, 56);
    }

    // Draw grid of up to 10 estate slots (3 columns x up to 4 rows)
    const slots = summary.visibleEstates;
    const cols = 3;
    const gridLeft = 100;
    const gridW = CARD_WIDTH - 200;
    const cellW = gridW / cols;
    const startY = 415;
    const rowGap = 205;

    slots.forEach((estateName, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const isLastSingleRow = slots.length === 10 && idx === 9;
      const cx = isLastSingleRow ? CARD_WIDTH / 2 : gridLeft + cellW * col + cellW / 2;
      const cy = startY + row * rowGap;
      const rec = passport?.[normalizeText(estateName)] || null;

      drawCanvasStamp(ctx, {
        estate: estateName,
        date: rec?.firstDate || '',
        collected: Boolean(rec),
        cx,
        cy,
        radius: 78,
        rotationDeg: rec ? getStampRotationDeg(estateName) : 0,
      });
    });

    if (summary.overflowLabel) {
      ctx.save();
      drawRoundedRect(ctx, CARD_WIDTH / 2 - 86, 1110, 172, 42, 21);
      ctx.fillStyle = '#EBF1E8';
      ctx.fill();
      ctx.fillStyle = DEEP_GREEN;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(summary.overflowLabel, CARD_WIDTH / 2, 1131);
      ctx.restore();
    } else if (allDone) {
      ctx.save();
      ctx.strokeStyle = 'rgba(31, 77, 58, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(150, 1130);
      ctx.lineTo(355, 1130);
      ctx.moveTo(725, 1130);
      ctx.lineTo(930, 1130);
      ctx.stroke();

      ctx.fillStyle = DEEP_GREEN;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 28px ${serifFont}`;
      ctx.fillText(`All ${summary.total} estates collected`, CARD_WIDTH / 2, 1130);
      ctx.restore();
    }
  }

  // Footer band: Collect cue, VITE_APP_URL, Real QR Code
  const footerY = 1236;
  ctx.strokeStyle = 'rgba(31, 77, 58, 0.16)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(84, footerY - 54);
  ctx.lineTo(CARD_WIDTH - 84, footerY - 54);
  ctx.stroke();

  ctx.fillStyle = DEEP_GREEN;
  ctx.font = `600 24px ${sansFont}`;
  ctx.fillText(`Collect all ${summary.total} estates`, 88, footerY);

  const displayUrl = String(appUrl || resolveAppUrl()).replace(/^https?:\/\//i, '');
  ctx.fillStyle = '#4A554E';
  ctx.textAlign = 'center';
  ctx.font = `600 23px ${sansFont}`;
  ctx.fillText(displayUrl, CARD_WIDTH / 2 + 40, footerY);
  ctx.textAlign = 'left';

  drawQrMatrix(ctx, appUrl || resolveAppUrl(), CARD_WIDTH - 190, footerY - 46, 108);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Could not export passport share card PNG.'));
      },
      'image/png'
    );
  });

  return { blob, width: CARD_WIDTH, height: CARD_HEIGHT };
}
