import { formatFlush, formatList, formatValue, isUnverified, toRating } from '../utils/format.js';
import { getSeasonStatus, resolveSeasonDate } from './season.js';

export const APP_NAME = 'Darjeeling Tea AI';
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export function resolveAppUrl(
  env = typeof import.meta !== 'undefined' ? import.meta.env : undefined,
  loc = typeof window !== 'undefined' ? window.location : null
) {
  const configured = env?.VITE_APP_URL ? String(env.VITE_APP_URL).trim() : '';
  if (configured) return configured;
  if (loc?.origin && loc.origin !== 'null') return loc.origin;
  return 'https://darjeeling-tea-ai.vercel.app';
}

export function buildShareFileName(tea) {
  const slugify = (str) =>
    String(str || 'tea')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const estate = slugify(tea?.estate || 'darjeeling');
  const flush = slugify(tea?.flush || 'tea');
  return `${estate}-${flush}-tea-card.png`;
}

export function buildShareCaption(tea, appUrl = '') {
  if (!tea || typeof tea !== 'object') return `${APP_NAME} — Verified Darjeeling tea data`;

  const estate = formatValue(tea.estate);
  const flush = formatFlush(tea.flush);
  const flavors = formatList(tea.flavor_notes).slice(0, 3);
  const url = appUrl || resolveAppUrl();

  const lines = [];
  if (estate !== 'Not available' && flush !== 'Not available') {
    lines.push(`${estate} · ${flush}`);
  } else if (estate !== 'Not available') {
    lines.push(estate);
  }

  if (flavors.length > 0) {
    lines.push(`Flavour notes: ${flavors.join(', ')}`);
  }

  lines.push(`Verified Darjeeling tea data · ${APP_NAME}`);
  if (url) lines.push(url);

  return lines.join('\n');
}

export function buildWhatsAppShareUrl(caption) {
  return `https://wa.me/?text=${encodeURIComponent(String(caption || ''))}`;
}

export async function executeShareFlow({
  blob,
  fileName = 'darjeeling-tea-card.png',
  title = APP_NAME,
  caption = '',
  nav = typeof navigator !== 'undefined' ? navigator : null,
  createFile = null,
  downloadFn = null,
}) {
  const whatsappUrl = buildWhatsAppShareUrl(caption);

  let file = null;
  if (blob) {
    if (typeof createFile === 'function') {
      file = createFile(blob, fileName);
    } else if (typeof File !== 'undefined') {
      file = new File([blob], fileName, { type: 'image/png' });
    }
  }

  let canShareFile = false;
  if (nav && typeof nav.canShare === 'function' && typeof nav.share === 'function' && file) {
    try {
      canShareFile = Boolean(nav.canShare({ files: [file] }));
    } catch {
      canShareFile = false;
    }
  }

  if (canShareFile) {
    try {
      await nav.share({
        files: [file],
        title,
        text: caption,
      });
      return { method: 'native', whatsappUrl };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { method: 'cancelled', whatsappUrl };
      }
    }
  }

  if (typeof downloadFn === 'function' && blob) {
    downloadFn(blob, fileName);
  }
  return { method: 'fallback', whatsappUrl };
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function traceSculptedCardPath(ctx, x, y, w, h) {
  const r = 42;
  // Undulating notched right shoulder inspired by the Darjeeling ridge card silhouette
  const shoulderEndX = x + 545;
  const shoulderDropX = x + 710;
  const dropY = y + 74;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(shoulderEndX, y);
  ctx.bezierCurveTo(
    shoulderEndX + 75,
    y,
    shoulderDropX - 65,
    dropY,
    shoulderDropX + 20,
    dropY
  );
  ctx.lineTo(x + w - r, dropY);
  ctx.quadraticCurveTo(x + w, dropY, x + w, dropY + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawStrengthBarsIcon(ctx, x, y, color) {
  ctx.fillStyle = color;
  const bars = [
    { dx: 0, h: 8 },
    { dx: 7, h: 13 },
    { dx: 14, h: 18 },
  ];
  bars.forEach((b) => {
    drawRoundedRect(ctx, x + b.dx, y + (18 - b.h), 4.5, b.h, 2);
    ctx.fill();
  });
}

function drawAstringencyDropIcon(ctx, x, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 9, y + 1);
  ctx.bezierCurveTo(x + 16, y + 9, x + 17, y + 17, x + 9, y + 18);
  ctx.bezierCurveTo(x + 1, y + 17, x + 2, y + 9, x + 9, y + 1);
  ctx.stroke();
}

function drawTeacupIcon(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 9);
  ctx.lineTo(x + 26, y + 9);
  ctx.bezierCurveTo(x + 25, y + 23, x + 1, y + 23, x, y + 9);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x + 25.5, y + 14, 4.2, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  // Saucer line
  ctx.beginPath();
  ctx.moveTo(x - 1, y + 24);
  ctx.lineTo(x + 27, y + 24);
  ctx.stroke();

  // Steam curls
  ctx.lineCap = 'round';
  [x + 8, x + 14, x + 20].forEach((sx) => {
    ctx.beginPath();
    ctx.moveTo(sx, y + 6);
    ctx.quadraticCurveTo(sx - 2, y + 3, sx + 1, y);
    ctx.stroke();
  });
}

function drawThermometerIcon(ctx, cx, cy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, cx - 4.5, cy - 15, 9, 20, 4.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 9, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = '#E8EEDF';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy + 9, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawClockIcon(ctx, cx, cy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 7);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + 5, cy + 3);
  ctx.stroke();
}

function drawLeafOutlineIcon(ctx, cx, cy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 10);
  ctx.bezierCurveTo(cx - 11, cy - 8, cx + 5, cy - 11, cx + 12, cy - 10);
  ctx.bezierCurveTo(cx + 10, cy + 5, cx + 1, cy + 12, cx - 11, cy + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 10);
  ctx.lineTo(cx + 5, cy - 4);
  ctx.stroke();
}

function drawSunChipIcon(ctx, cx, cy, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7);
    ctx.lineTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
    ctx.stroke();
  }
}

function drawLotusChipIcon(ctx, cx, cy, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = 'rgba(31, 77, 58, 0.14)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 9);
  ctx.bezierCurveTo(cx + 6, cy - 3, cx + 5, cy + 6, cx, cy + 7);
  ctx.bezierCurveTo(cx - 5, cy + 6, cx - 6, cy - 3, cx, cy - 9);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy + 7);
  ctx.bezierCurveTo(cx - 10, cy + 6, cx - 12, cy - 2, cx - 7, cy - 4);
  ctx.bezierCurveTo(cx - 4, cy - 2, cx - 3, cy + 3, cx, cy + 7);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy + 7);
  ctx.bezierCurveTo(cx + 10, cy + 6, cx + 12, cy - 2, cx + 7, cy - 4);
  ctx.bezierCurveTo(cx + 4, cy - 2, cx + 3, cy + 3, cx, cy + 7);
  ctx.stroke();
}

function drawMiniQrBadge(ctx, x, y, color) {
  const size = 48;
  drawRoundedRect(ctx, x, y, size, size, 9);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  const s = 12;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(x + 7, y + 7, s, s);
  ctx.strokeRect(x + size - 7 - s, y + 7, s, s);
  ctx.strokeRect(x + 7, y + size - 7 - s, s, s);

  ctx.fillStyle = color;
  ctx.fillRect(x + 11, y + 11, 4, 4);
  ctx.fillRect(x + size - 15, y + 11, 4, 4);
  ctx.fillRect(x + 11, y + size - 15, 4, 4);
  ctx.fillRect(x + 25, y + 25, 5, 5);
  ctx.fillRect(x + 33, y + 32, 6, 6);
  ctx.fillRect(x + 24, y + 34, 5, 5);
}

export async function renderTeaCardPng(
  tea,
  appUrl = resolveAppUrl(),
  providedAssets = null
) {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering is only available in a browser environment.');
  }

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly with system fallback fonts if font promise fails
    }
  }

  const assetUrls = providedAssets || {};
  const [
    logoImg,
    peaksImg,
    hillTopImg,
    sprigImg,
    mistyTerraceImg,
    sageBrushImg,
    leafImg,
  ] = await Promise.all([
    loadImage(assetUrls.logoTile),
    loadImage(assetUrls.himalayaPeaks),
    loadImage(assetUrls.teaHillTop),
    loadImage(assetUrls.teaSprig),
    loadImage(assetUrls.mistyTerrace),
    loadImage(assetUrls.sageBrush),
    loadImage(assetUrls.leafSingleA),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');

  // Official Darjeeling Tea AI palette
  const CREAM_OUTER = '#F5EFE0';
  const CARD_CREAM = '#FAF7EE';
  const DEEP_GREEN = '#1F4D3A';
  const DEEP_FOREST = '#163B2C';
  const AMBER = '#D98E04';
  const AMBER_PILL = '#FBE2A4';
  const AMBER_TEXT = '#734800';
  const SAGE_SURFACE = '#EBF1E8';
  const SAGE_INNER = '#F6FAF3';
  const SAGE_BORDER = '#D7E2D3';
  const TRACK_CREAM = '#EFE9D7';
  const BORDER = '#DFD8C6';
  const CHARCOAL = '#1E2521';
  const MUTED = '#57625A';

  const serifFont = 'Fraunces, Georgia, serif';
  const sansFont = '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';

  // 1. Mid-ground Soft Cream Backdrop with Dark Green Top & Bottom Hills
  ctx.fillStyle = CREAM_OUTER;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Top Deep Tea Green Header Band with Soft Undulating Valley Cutout
  const headerGrad = ctx.createLinearGradient(0, 0, 0, 410);
  headerGrad.addColorStop(0, DEEP_FOREST);
  headerGrad.addColorStop(1, DEEP_GREEN);
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(CARD_WIDTH, 0);
  ctx.lineTo(CARD_WIDTH, 396);
  ctx.bezierCurveTo(790, 344, 340, 326, 0, 376);
  ctx.closePath();
  ctx.fill();

  // Layered Himalayan Peaks Asset inside Top-Right Horizon
  if (peaksImg) {
    ctx.save();
    ctx.globalAlpha = 0.56;
    ctx.drawImage(peaksImg, 340, 44, 760, 170);
    ctx.restore();
  }
  if (hillTopImg) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.drawImage(hillTopImg, 540, 118, 550, 185);
    ctx.restore();
  }

  // Bottom Deep Green Hills Sweeping Across Footer
  const footerGrad = ctx.createLinearGradient(0, 1135, 0, CARD_HEIGHT);
  footerGrad.addColorStop(0, DEEP_GREEN);
  footerGrad.addColorStop(1, DEEP_FOREST);
  ctx.fillStyle = footerGrad;
  ctx.beginPath();
  ctx.moveTo(0, 1165);
  ctx.bezierCurveTo(260, 1190, 790, 1190, CARD_WIDTH, 1152);
  ctx.lineTo(CARD_WIDTH, CARD_HEIGHT);
  ctx.lineTo(0, CARD_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Header Brand Icon & Lockup
  if (logoImg) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(logoImg, 68, 48, 86, 86);
    ctx.restore();
  } else {
    drawRoundedRect(ctx, 68, 48, 86, 86, 22);
    ctx.fillStyle = '#183C2D';
    ctx.fill();
  }

  ctx.fillStyle = '#FAF5E9';
  ctx.font = `700 45px ${serifFont}`;
  ctx.fillText(APP_NAME, 178, 92);
  ctx.fillStyle = '#C9DACE';
  ctx.font = `500 24px ${sansFont}`;
  ctx.fillText('Ghum Festival · Grounded Tasting Card', 178, 130);

  // 2. Sculpted Elevated Cream Card (x=52..1028, y=188..1242)
  const cardX = 52;
  const cardY = 188;
  const cardW = 976;
  const cardH = 1054;

  ctx.save();
  ctx.shadowColor = 'rgba(14, 38, 27, 0.28)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  traceSculptedCardPath(ctx, cardX, cardY, cardW, cardH);
  ctx.fillStyle = CARD_CREAM;
  ctx.fill();
  ctx.restore();

  traceSculptedCardPath(ctx, cardX, cardY, cardW, cardH);
  ctx.strokeStyle = 'rgba(223, 216, 198, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Clip artwork neatly inside sculpted card bounds
  ctx.save();
  traceSculptedCardPath(ctx, cardX, cardY, cardW, cardH);
  ctx.clip();

  // Bottom-right misty terrace artwork resting flush above the Verified Pill
  if (mistyTerraceImg) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.drawImage(mistyTerraceImg, cardX + 435, cardY + 860, 550, 102);
    ctx.restore();
  }

  // Right-side botanical watercolor leaf wash + 4-leaf sprig
  if (sageBrushImg) {
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.drawImage(sageBrushImg, cardX + 615, cardY + 345, 345, 95);
    ctx.restore();
  }
  if (sprigImg) {
    ctx.save();
    ctx.translate(cardX + 835, cardY + 315);
    ctx.rotate(-0.18);
    ctx.globalAlpha = 0.94;
    ctx.drawImage(sprigImg, -170, -108, 336, 206);
    ctx.restore();
  }

  // 3. Flush Badge + Live Seasonal Status Pill
  const flushText = formatFlush(tea?.flush).toUpperCase();
  ctx.font = `700 20px ${sansFont}`;
  const flushW = Math.min(430, ctx.measureText(flushText).width + 48);
  const badgeX = cardX + 52;
  const badgeY = cardY + 46;

  drawRoundedRect(ctx, badgeX, badgeY, flushW, 44, 22);
  ctx.fillStyle = AMBER_PILL;
  ctx.fill();
  ctx.fillStyle = AMBER_TEXT;
  ctx.fillText(flushText, badgeX + 24, badgeY + 29);

  const searchStr = typeof window !== 'undefined' ? window.location.search : '';
  const { date: seasonDate } = resolveSeasonDate(searchStr);
  const season = getSeasonStatus(tea?.flush, seasonDate);

  if (season) {
    const divX = badgeX + flushW + 18;
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(divX, badgeY + 6);
    ctx.lineTo(divX, badgeY + 38);
    ctx.stroke();

    let seasonLabel =
      season.status === 'off_season' ? season.monthsLabel : season.label;
    ctx.font = `600 20px ${sansFont}`;
    const sPillX = divX + 18;
    const maxPillW = Math.max(120, cardX + 545 - sPillX + 105);
    if (ctx.measureText(seasonLabel).width + 60 > maxPillW && season.status === 'off_season') {
      seasonLabel = `${season.startMonth}–${season.endMonth} harvest`;
    }
    const sPillW = Math.min(maxPillW, ctx.measureText(seasonLabel).width + 58);
    drawRoundedRect(ctx, sPillX, badgeY, sPillW, 44, 22);
    ctx.fillStyle = season.status === 'in_season' ? SAGE_SURFACE : '#EFECE2';
    ctx.fill();

    if (leafImg) {
      ctx.drawImage(leafImg, sPillX + 16, badgeY + 11, 22, 20);
    } else {
      drawLeafOutlineIcon(ctx, sPillX + 25, badgeY + 22, DEEP_GREEN);
    }
    ctx.fillStyle = season.status === 'in_season' ? DEEP_GREEN : MUTED;
    ctx.fillText(seasonLabel, sPillX + 44, badgeY + 29);
  }

  // 4. Estate Name & Tea Type · Elevation
  const estateName = formatValue(tea?.estate);
  const maxEstateWidth = 570;
  let estateFontSize = estateName.length > 15 ? 64 : 78;
  ctx.font = `700 ${estateFontSize}px ${serifFont}`;
  while (ctx.measureText(estateName).width > maxEstateWidth && estateFontSize > 48) {
    estateFontSize -= 4;
    ctx.font = `700 ${estateFontSize}px ${serifFont}`;
  }
  const estateLines = wrapTextLines(ctx, estateName, maxEstateWidth).slice(0, 2);
  let yCursor = badgeY + 124;
  ctx.fillStyle = DEEP_FOREST;
  for (const line of estateLines) {
    ctx.fillText(line, badgeX, yCursor);
    yCursor += estateFontSize * 1.05;
  }

  const subtitleParts = [formatValue(tea?.tea_type)];
  if (!isUnverified(tea?.elevation_m)) {
    subtitleParts.push(`${tea.elevation_m} m`);
  }
  ctx.fillStyle = CHARCOAL;
  ctx.font = `500 28px ${sansFont}`;
  ctx.fillText(subtitleParts.join(' · '), badgeX, yCursor - 18);

  // Subtle horizontal divider up to leaf botanical margin
  const lineY = yCursor + 12;
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(badgeX, lineY);
  ctx.lineTo(badgeX + 545, lineY);
  ctx.stroke();

  // 5. Flavour Notes (italic serif matching mockup)
  const flavorLabelY = lineY + 46;
  ctx.fillStyle = MUTED;
  ctx.font = `700 20px ${sansFont}`;
  ctx.fillText('FLAVOUR NOTES', badgeX, flavorLabelY);

  const flavors = formatList(tea?.flavor_notes).slice(0, 3);
  ctx.fillStyle = flavors.length > 0 ? CHARCOAL : MUTED;
  ctx.font = flavors.length > 0 ? `italic 500 37px ${serifFont}` : `500 27px ${sansFont}`;
  const flavorText = flavors.length > 0 ? flavors.join(', ') : 'Not available';
  const flavorLines = wrapTextLines(ctx, flavorText, 530).slice(0, 2);
  let fY = flavorLabelY + 46;
  for (const line of flavorLines) {
    ctx.fillText(line, badgeX, fY);
    fY += 42;
  }

  // 6. Strength & Astringency Bars
  const drawMetricSlider = (yPos, label, score, iconKind) => {
    if (iconKind === 'strength') {
      drawStrengthBarsIcon(ctx, badgeX, yPos - 16, DEEP_GREEN);
    } else {
      drawAstringencyDropIcon(ctx, badgeX, yPos - 17, DEEP_GREEN);
    }
    ctx.fillStyle = CHARCOAL;
    ctx.font = `500 25px ${sansFont}`;
    ctx.fillText(label, badgeX + 34, yPos);

    const trackX = badgeX + 206;
    const trackW = 555;
    const trackY = yPos - 16;
    const trackH = 20;

    drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 10);
    ctx.fillStyle = TRACK_CREAM;
    ctx.fill();

    if (score) {
      const fillW = Math.max(24, (score / 5) * trackW);
      const fillGrad = ctx.createLinearGradient(trackX, 0, trackX + fillW, 0);
      fillGrad.addColorStop(0, AMBER);
      fillGrad.addColorStop(1, '#EAA823');
      drawRoundedRect(ctx, trackX, trackY, fillW, trackH, 10);
      ctx.fillStyle = fillGrad;
      ctx.fill();
    }

    const numText = score ? `${score} / 5` : 'Not available';
    ctx.fillStyle = score ? CHARCOAL : MUTED;
    ctx.font = score ? `700 27px ${sansFont}` : `500 20px ${sansFont}`;
    const numW = ctx.measureText(numText).width;
    ctx.fillText(numText, cardX + cardW - 52 - numW, yPos);
  };

  const barsBaseY = Math.max(cardY + 422, fY + 34);
  drawMetricSlider(barsBaseY, 'Strength', toRating(tea?.strength_1to5), 'strength');
  drawMetricSlider(barsBaseY + 52, 'Astringency', toRating(tea?.astringency_1to5), 'astringency');

  // 7. Brewing Guide Box
  const barY = cardY + cardH - 98;
  const brewBoxY = Math.min(barsBaseY + 80, barY - 316);
  const brewBoxW = cardW - 104;
  drawRoundedRect(ctx, badgeX, brewBoxY, brewBoxW, 196, 22);
  ctx.fillStyle = SAGE_SURFACE;
  ctx.fill();
  ctx.strokeStyle = SAGE_BORDER;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawTeacupIcon(ctx, badgeX + 26, brewBoxY + 18, DEEP_GREEN);
  ctx.fillStyle = DEEP_FOREST;
  ctx.font = `700 28px ${serifFont}`;
  ctx.fillText('Brewing Guide', badgeX + 68, brewBoxY + 40);

  const innerBrewX = badgeX + 18;
  const innerBrewY = brewBoxY + 60;
  const innerBrewW = brewBoxW - 36;
  const innerBrewH = 118;
  drawRoundedRect(ctx, innerBrewX, innerBrewY, innerBrewW, innerBrewH, 16);
  ctx.fillStyle = SAGE_INNER;
  ctx.fill();
  ctx.strokeStyle = '#DCE6D8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const brewCols = [
    {
      kind: 'temp',
      label: 'Temperature',
      val: isUnverified(tea?.brew_temp_c) ? 'Not available' : `${tea.brew_temp_c}°C`,
    },
    {
      kind: 'time',
      label: 'Steep Time',
      val: isUnverified(tea?.brew_time_min) ? 'Not available' : `${tea.brew_time_min} min`,
    },
    {
      kind: 'leaf',
      label: 'Leaf / Cup',
      val: isUnverified(tea?.grams_per_cup) ? 'Not available' : `${tea.grams_per_cup} g`,
    },
  ];

  const colW = innerBrewW / 3;
  brewCols.forEach((col, i) => {
    const centerX = innerBrewX + colW * i + colW / 2;
    if (i > 0) {
      const divColX = innerBrewX + colW * i;
      ctx.strokeStyle = '#DCE5D7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(divColX, innerBrewY + 18);
      ctx.lineTo(divColX, innerBrewY + innerBrewH - 18);
      ctx.stroke();
    }

    if (col.kind === 'temp') drawThermometerIcon(ctx, centerX, innerBrewY + 30, DEEP_GREEN);
    if (col.kind === 'time') drawClockIcon(ctx, centerX, innerBrewY + 30, DEEP_GREEN);
    if (col.kind === 'leaf') drawLeafOutlineIcon(ctx, centerX, innerBrewY + 30, DEEP_GREEN);

    const isNA = col.val === 'Not available';
    ctx.fillStyle = isNA ? MUTED : CHARCOAL;
    ctx.font = isNA ? `600 21px ${sansFont}` : `700 32px ${sansFont}`;
    const vw = ctx.measureText(col.val).width;
    ctx.fillText(col.val, centerX - vw / 2, innerBrewY + 84);

    ctx.fillStyle = MUTED;
    ctx.font = `500 18px ${sansFont}`;
    const lw = ctx.measureText(col.label).width;
    ctx.fillText(col.label, centerX - lw / 2, innerBrewY + 111);
  });

  // 8. Best For Pills (Best Time + Best For tags when verified)
  const bestItems = [];
  if (!isUnverified(tea?.best_time_of_day)) {
    bestItems.push({ kind: 'sun', label: String(tea.best_time_of_day).split(',')[0].trim() });
  }
  for (const goal of formatList(tea?.best_for).slice(0, 2)) {
    bestItems.push({ kind: 'lotus', label: goal });
  }

  let storyStartY = brewBoxY + 236;
  if (bestItems.length > 0) {
    const bestRowY = brewBoxY + 238;
    ctx.fillStyle = CHARCOAL;
    ctx.font = `500 22px ${sansFont}`;
    ctx.fillText('Best for:', badgeX, bestRowY + 6);

    let bx = badgeX + 106;
    ctx.font = `500 21px ${sansFont}`;
    for (const item of bestItems.slice(0, 3)) {
      const capLabel = item.label.charAt(0).toUpperCase() + item.label.slice(1);
      const pw = ctx.measureText(capLabel).width + 64;
      if (bx + pw > cardX + cardW - 52) break;
      drawRoundedRect(ctx, bx, bestRowY - 22, pw, 42, 21);
      ctx.fillStyle = SAGE_SURFACE;
      ctx.fill();

      if (item.kind === 'sun') drawSunChipIcon(ctx, bx + 22, bestRowY - 1, AMBER);
      else drawLotusChipIcon(ctx, bx + 22, bestRowY - 1, DEEP_GREEN);

      ctx.fillStyle = CHARCOAL;
      ctx.fillText(capLabel, bx + 42, bestRowY + 6);
      bx += pw + 14;
    }
    storyStartY = bestRowY + 48;
  }

  // 9. Italic Estate Story Excerpt (clamped cleanly above bottom bar & left of terrace hill)
  if (!isUnverified(tea?.estate_story)) {
    ctx.fillStyle = CHARCOAL;
    ctx.font = `italic 400 23px ${serifFont}`;
    const storyLines = wrapTextLines(ctx, tea.estate_story, 515).slice(0, 2);
    if (storyLines.length === 2 && tea.estate_story.length > 90) {
      storyLines[1] = `${storyLines[1].replace(/[.,;:\s]+$/, '')}…`;
    }
    let sy = storyStartY;
    for (const line of storyLines) {
      if (sy > barY - 20) break;
      ctx.fillText(line, badgeX, sy);
      sy += 29;
    }
  }

  // 10. Bottom Verified Banner Pill + Mini QR Scan Prompt
  const barH = 68;
  drawRoundedRect(ctx, badgeX, barY, brewBoxW, barH, 34);
  ctx.fillStyle = SAGE_SURFACE;
  ctx.fill();

  // Checkmark circle
  ctx.fillStyle = DEEP_GREEN;
  ctx.beginPath();
  ctx.arc(badgeX + 34, barY + barH / 2, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(badgeX + 27, barY + barH / 2);
  ctx.lineTo(badgeX + 32, barY + barH / 2 + 5);
  ctx.lineTo(badgeX + 42, barY + barH / 2 - 5);
  ctx.stroke();

  ctx.fillStyle = DEEP_FOREST;
  ctx.font = `600 21px ${sansFont}`;
  ctx.fillText('Verified Darjeeling tea data', badgeX + 64, barY + 41);

  const midDivX = badgeX + 362;
  ctx.strokeStyle = '#C9D6C4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(midDivX, barY + 14);
  ctx.lineTo(midDivX, barY + barH - 14);
  ctx.stroke();

  ctx.fillStyle = '#384D41';
  ctx.font = `500 20px ${sansFont}`;
  ctx.fillText('Darjeeling Tea AI · Ghum Festival 2026', midDivX + 18, barY + 41);

  const qrX = badgeX + brewBoxW - 142;
  drawMiniQrBadge(ctx, qrX, barY + 10, DEEP_FOREST);
  ctx.fillStyle = DEEP_FOREST;
  ctx.font = `600 17px ${sansFont}`;
  ctx.fillText('Scan your', qrX + 58, barY + 31);
  ctx.fillText('own tea', qrX + 58, barY + 51);

  ctx.restore(); // end sculpted card clip

  // 11. Bottom Dark-Green Outer Footer with Flanked VITE_APP_URL
  const displayUrl = String(appUrl || '').replace(/^https?:\/\//i, '');
  ctx.font = `500 24px ${sansFont}`;
  ctx.fillStyle = '#E3ECE5';
  const urlW = ctx.measureText(displayUrl).width;
  const urlCenterX = CARD_WIDTH / 2;
  const footerY = 1300;
  ctx.fillText(displayUrl, urlCenterX - urlW / 2, footerY);

  ctx.strokeStyle = 'rgba(207, 224, 211, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, footerY - 8);
  ctx.lineTo(urlCenterX - urlW / 2 - 28, footerY - 8);
  ctx.moveTo(urlCenterX + urlW / 2 + 28, footerY - 8);
  ctx.lineTo(CARD_WIDTH - 64, footerY - 8);
  ctx.stroke();

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Could not export PNG from canvas.'));
      },
      'image/png'
    );
  });

  return {
    blob,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  };
}
