import { getEffectiveBrewSpecs, resolveEstateElevation } from '../utils/flushGuide.js';
import { formatFlush, formatList, formatValue, isUnverified, toRating } from '../utils/format.js';
import { getSeasonStatus, resolveSeasonDate } from './season.js';

export const APP_NAME = 'Chiya';
export const APP_SUBTITLE = 'Darjeeling Tea Atlas · Ghum Festival 2026';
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

export function loadImage(src) {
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

export function drawContainedImage(ctx, img, cx, cy, maxW, maxH) {
  if (!img || !img.width || !img.height) return false;
  const scale = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  return true;
}

export function drawFeatheredImage(
  ctx,
  img,
  dx,
  dy,
  dw,
  dh,
  { fadeLeft = 0.36, fadeTop = 0.2, fadeBottom = 0, alpha = 1 } = {}
) {
  if (!img || typeof document === 'undefined') return false;
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(dw));
  off.height = Math.max(1, Math.round(dh));
  const octx = off.getContext('2d');
  octx.drawImage(img, 0, 0, off.width, off.height);

  // Soft horizontal gradient fade from left edge into card/sky background
  if (fadeLeft > 0) {
    octx.globalCompositeOperation = 'destination-in';
    const hGrad = octx.createLinearGradient(0, 0, off.width * fadeLeft, 0);
    hGrad.addColorStop(0, 'rgba(0,0,0,0)');
    hGrad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    hGrad.addColorStop(1, 'rgba(0,0,0,1)');
    octx.fillStyle = hGrad;
    octx.fillRect(0, 0, off.width, off.height);
  }

  // Soft vertical gradient fade from top or bottom edges
  if (fadeTop > 0 || fadeBottom > 0) {
    octx.globalCompositeOperation = 'destination-in';
    const vGrad = octx.createLinearGradient(0, 0, 0, off.height);
    if (fadeTop > 0) {
      vGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vGrad.addColorStop(Math.min(0.45, fadeTop), 'rgba(0,0,0,1)');
    } else {
      vGrad.addColorStop(0, 'rgba(0,0,0,1)');
    }
    if (fadeBottom > 0) {
      vGrad.addColorStop(Math.max(0.55, 1 - fadeBottom), 'rgba(0,0,0,1)');
      vGrad.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      vGrad.addColorStop(1, 'rgba(0,0,0,1)');
    }
    octx.fillStyle = vGrad;
    octx.fillRect(0, 0, off.width, off.height);
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(off, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

export function fitSingleStringLine(ctx, rawText, maxWidth) {
  let clean = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  while (clean.length > 4 && ctx.measureText(`${clean}…`).width > maxWidth) {
    clean = clean.slice(0, -1).trimEnd();
  }
  return `${clean}…`;
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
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

function fitSingleLineText(ctx, items, maxWidth) {
  if (!Array.isArray(items) || items.length === 0) return '';
  let subset = items.slice(0, 3);
  while (subset.length > 1 && ctx.measureText(subset.join(', ')).width > maxWidth) {
    subset = subset.slice(0, -1);
  }
  let text = subset.join(', ');
  if (ctx.measureText(text).width > maxWidth) {
    while (text.length > 4 && ctx.measureText(`${text}…`).width > maxWidth) {
      text = text.slice(0, -1);
    }
    text = `${text.trim()}…`;
  }
  return text;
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

function drawFallbackShield(ctx, cx, cy, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy);
  ctx.lineTo(cx - 1, cy + 5);
  ctx.lineTo(cx + 8, cy - 5);
  ctx.stroke();
}

function drawFallbackQr(ctx, cx, cy, color) {
  const s = 38;
  const x = cx - s / 2;
  const y = cy - s / 2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x, y, s, s);
  ctx.fillStyle = color;
  ctx.fillRect(x + 6, y + 6, 8, 8);
  ctx.fillRect(x + s - 14, y + 6, 8, 8);
  ctx.fillRect(x + 6, y + s - 14, 8, 8);
  ctx.fillRect(x + 17, y + 17, 6, 6);
}

export async function waitForFontsSafe(timeoutMs = 800) {
  if (typeof document === 'undefined' || !document.fonts?.ready) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Proceed cleanly with system fallback fonts if font promise fails
  }
}

export async function canvasToPngBlob(canvas) {
  const blob = await new Promise((resolve) => {
    if (typeof canvas?.toBlob !== 'function') {
      resolve(null);
      return;
    }
    try {
      canvas.toBlob((result) => resolve(result || null), 'image/png');
    } catch {
      resolve(null);
    }
  });
  if (blob) return blob;

  if (typeof canvas?.toDataURL === 'function') {
    const dataUrl = canvas.toDataURL('image/png');
    const res = await fetch(dataUrl);
    if (res.ok) return res.blob();
  }
  throw new Error('Could not export PNG from canvas.');
}

export async function renderTeaCardPng(
  tea,
  appUrl = resolveAppUrl(),
  providedAssets = null,
  catalog = []
) {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering is only available in a browser environment.');
  }

  await waitForFontsSafe();

  const assetUrls = providedAssets || {};
  const [
    logoImg,
    peaksImg,
    hillTopImg,
    sprigImg,
    mistyTerraceImg,
    sageBrushImg,
    leafBadgeImg,
    iconTempImg,
    iconTimeImg,
    iconLeafImg,
    iconCupImg,
    iconVerifiedImg,
    iconScanImg,
  ] = await Promise.all([
    loadImage(assetUrls.logoTile),
    loadImage(assetUrls.himalayaPeaks),
    loadImage(assetUrls.teaHillTop),
    loadImage(assetUrls.teaSprig),
    loadImage(assetUrls.mistyTerrace),
    loadImage(assetUrls.sageBrush),
    loadImage(assetUrls.leafSingleA),
    loadImage(assetUrls.iconTemp),
    loadImage(assetUrls.iconTime),
    loadImage(assetUrls.iconLeaf),
    loadImage(assetUrls.iconCup),
    loadImage(assetUrls.iconVerified),
    loadImage(assetUrls.iconScan),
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

  // 1. Mid-ground Soft Cream Backdrop + Deep Tea-Green Himalayan Header & Footer Waves
  ctx.fillStyle = CREAM_OUTER;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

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

  // Subtle Himalayan ridges peeking behind the right carved card shoulder (gradient-feathered)
  if (peaksImg) {
    drawFeatheredImage(ctx, peaksImg, 355, 48, 745, 168, {
      fadeLeft: 0.34,
      fadeTop: 0.08,
      fadeBottom: 0.25,
      alpha: 0.56,
    });
  }
  if (hillTopImg) {
    drawFeatheredImage(ctx, hillTopImg, 540, 120, 548, 182, {
      fadeLeft: 0.38,
      fadeTop: 0.1,
      alpha: 0.74,
    });
  }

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

  // Top Header Brand Lockup
  if (logoImg) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, 68, 48, 84, 84, 22);
    ctx.clip();
    ctx.drawImage(logoImg, 68, 48, 84, 84);
    ctx.restore();
  } else {
    drawRoundedRect(ctx, 68, 48, 84, 84, 22);
    ctx.fillStyle = '#183C2D';
    ctx.fill();
  }

  ctx.fillStyle = '#FAF5E9';
  ctx.font = `700 48px ${serifFont}`;
  ctx.fillText(APP_NAME, 174, 91);
  ctx.fillStyle = '#C9DACE';
  ctx.font = `500 22px ${sansFont}`;
  ctx.fillText('Darjeeling Tea Atlas · Ghum Festival 2026', 174, 127);

  // 2. Elevated Cream Heritage Card (Sculpted Shoulder)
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

  ctx.save();
  traceSculptedCardPath(ctx, cardX, cardY, cardW, cardH);
  ctx.clip();

  // Subtle gradient-faded botanical contour scenery inside lower-right card corner
  if (mistyTerraceImg) {
    drawFeatheredImage(ctx, mistyTerraceImg, cardX + 355, cardY + 835, 625, 134, {
      fadeLeft: 0.44,
      fadeTop: 0.28,
      fadeBottom: 0.14,
      alpha: 0.94,
    });
  }
  if (sageBrushImg) {
    ctx.save();
    ctx.globalAlpha = 0.30;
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

  // 3. Restrained Flush & Live Season Badges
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

    if (leafBadgeImg) {
      drawContainedImage(ctx, leafBadgeImg, sPillX + 26, badgeY + 22, 22, 22);
    }
    ctx.fillStyle = season.status === 'in_season' ? DEEP_GREEN : MUTED;
    ctx.fillText(seasonLabel, sPillX + 44, badgeY + 29);
  }

  // 4. Typography-led Oversized Fraunces Estate Name + Restrained Subtitle
  const estateName = formatValue(tea?.estate);
  const maxEstateWidth = 575;
  let estateFontSize = estateName.length > 14 ? 68 : 84;
  ctx.font = `700 ${estateFontSize}px ${serifFont}`;
  while (ctx.measureText(estateName).width > maxEstateWidth && estateFontSize > 52) {
    estateFontSize -= 4;
    ctx.font = `700 ${estateFontSize}px ${serifFont}`;
  }
  const estateLines = wrapTextLines(ctx, estateName, maxEstateWidth).slice(0, 2);
  let yCursor = badgeY + 128;
  ctx.fillStyle = DEEP_FOREST;
  for (const line of estateLines) {
    ctx.fillText(line, badgeX, yCursor);
    yCursor += estateFontSize * 1.03;
  }

  const elevInfo = resolveEstateElevation(tea, catalog);
  const subtitleParts = [formatValue(tea?.tea_type)];
  if (elevInfo.elevation) {
    subtitleParts.push(`${elevInfo.isRef ? '~' : ''}${elevInfo.elevation} m`);
  }
  ctx.fillStyle = CHARCOAL;
  ctx.font = `500 28px ${sansFont}`;
  ctx.fillText(subtitleParts.join(' · '), badgeX, yCursor - 18);

  const lineY = yCursor + 12;
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(badgeX, lineY);
  ctx.lineTo(badgeX + 545, lineY);
  ctx.stroke();

  // 5. Less Clutter: Single Typographic Italic Line for Flavour Notes
  const flavorLabelY = lineY + 46;
  ctx.fillStyle = MUTED;
  ctx.font = `700 19px ${sansFont}`;
  ctx.fillText('FLAVOUR NOTES', badgeX, flavorLabelY);

  const flavors = formatList(tea?.flavor_notes);
  ctx.font = flavors.length > 0 ? `italic 500 37px ${serifFont}` : `500 26px ${sansFont}`;
  ctx.fillStyle = flavors.length > 0 ? CHARCOAL : MUTED;
  const singleFlavorLine =
    flavors.length > 0 ? fitSingleLineText(ctx, flavors, 545) : 'Not available';
  const fY = flavorLabelY + 46;
  ctx.fillText(singleFlavorLine, badgeX, fY);

  // 6. Long Horizontal Strength & Astringency Bars
  const barY = cardY + cardH - 98;
  const drawMetricSlider = (yPos, label, score, iconKind) => {
    if (iconKind === 'strength') {
      drawStrengthBarsIcon(ctx, badgeX, yPos - 16, DEEP_GREEN);
    } else {
      drawAstringencyDropIcon(ctx, badgeX, yPos - 17, DEEP_GREEN);
    }
    ctx.fillStyle = CHARCOAL;
    ctx.font = `500 24px ${sansFont}`;
    ctx.fillText(label, badgeX + 34, yPos);

    const trackX = badgeX + 196;
    const trackW = 576;
    const trackY = yPos - 15;
    const trackH = 19;

    drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 9.5);
    ctx.fillStyle = TRACK_CREAM;
    ctx.fill();

    if (score) {
      const fillW = Math.max(24, (score / 5) * trackW);
      const fillGrad = ctx.createLinearGradient(trackX, 0, trackX + fillW, 0);
      fillGrad.addColorStop(0, AMBER);
      fillGrad.addColorStop(1, '#EAA823');
      drawRoundedRect(ctx, trackX, trackY, fillW, trackH, 9.5);
      ctx.fillStyle = fillGrad;
      ctx.fill();
    }

    const numText = score ? `${score} / 5` : 'Not available';
    ctx.fillStyle = score ? CHARCOAL : MUTED;
    ctx.font = score ? `700 27px ${sansFont}` : `500 20px ${sansFont}`;
    const numW = ctx.measureText(numText).width;
    ctx.fillText(numText, cardX + cardW - 52 - numW, yPos);
  };

  const barsBaseY = Math.min(Math.max(cardY + 422, fY + 72), barY - 404);
  drawMetricSlider(barsBaseY, 'Strength', toRating(tea?.strength_1to5), 'strength');
  drawMetricSlider(barsBaseY + 52, 'Astringency', toRating(tea?.astringency_1to5), 'astringency');

  // 7. Premium Brewing Panel (3 large values + bundled line icons)
  const brewBoxY = Math.min(barsBaseY + 84, barY - 314);
  const brewBoxW = cardW - 104;
  drawRoundedRect(ctx, badgeX, brewBoxY, brewBoxW, 200, 22);
  ctx.fillStyle = SAGE_SURFACE;
  ctx.fill();
  ctx.strokeStyle = SAGE_BORDER;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const brewSpecs = getEffectiveBrewSpecs(tea);
  if (iconCupImg) {
    drawContainedImage(ctx, iconCupImg, badgeX + 41, brewBoxY + 32, 32, 32);
  }
  ctx.fillStyle = DEEP_FOREST;
  ctx.font = `700 28px ${serifFont}`;
  ctx.fillText('Brewing Guide', badgeX + 68, brewBoxY + 41);
  if (brewSpecs.hasAnyRef) {
    ctx.fillStyle = MUTED;
    ctx.font = `600 18px ${sansFont}`;
    const refLabel = `${brewSpecs.guideLabel} (Est.)`;
    const rW = ctx.measureText(refLabel).width;
    ctx.fillText(refLabel, badgeX + brewBoxW - 22 - rW, brewBoxY + 38);
  }

  const innerBrewX = badgeX + 18;
  const innerBrewY = brewBoxY + 60;
  const innerBrewW = brewBoxW - 36;
  const innerBrewH = 122;
  drawRoundedRect(ctx, innerBrewX, innerBrewY, innerBrewW, innerBrewH, 16);
  ctx.fillStyle = SAGE_INNER;
  ctx.fill();
  ctx.strokeStyle = '#DCE6D8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const brewCols = [
    {
      img: iconTempImg,
      label: brewSpecs.tempIsRef ? 'Temp (Est.)' : 'Temperature',
      val: brewSpecs.tempIsRef ? `~${brewSpecs.temp}°C` : `${brewSpecs.temp}°C`,
      isRef: brewSpecs.tempIsRef,
    },
    {
      img: iconTimeImg,
      label: brewSpecs.timeIsRef ? 'Steep (Est.)' : 'Steep Time',
      val: brewSpecs.timeIsRef ? `~${brewSpecs.time} min` : `${brewSpecs.time} min`,
      isRef: brewSpecs.timeIsRef,
    },
    {
      img: iconLeafImg,
      label: brewSpecs.gramsIsRef ? 'Leaf (Est.)' : 'Leaf / Cup',
      val: brewSpecs.gramsIsRef ? `~${brewSpecs.grams} g` : `${brewSpecs.grams} g`,
      isRef: brewSpecs.gramsIsRef,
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

    if (col.img) {
      drawContainedImage(ctx, col.img, centerX, innerBrewY + 31, 30, 30);
    }

    ctx.fillStyle = col.isRef ? DEEP_GREEN : CHARCOAL;
    ctx.font = `700 32px ${sansFont}`;
    const vw = ctx.measureText(col.val).width;
    ctx.fillText(col.val, centerX - vw / 2, innerBrewY + 84);

    ctx.fillStyle = MUTED;
    ctx.font = `500 18px ${sansFont}`;
    const lw = ctx.measureText(col.label).width;
    ctx.fillText(col.label, centerX - lw / 2, innerBrewY + 110);
  });

  // 8. Best For Row (always aligned cleanly) + Single Italic Story Tagline
  const bestItems = [];
  if (!isUnverified(tea?.best_time_of_day)) {
    bestItems.push({ kind: 'sun', label: String(tea.best_time_of_day).split(',')[0].trim() });
  }
  for (const goal of formatList(tea?.best_for).slice(0, 2)) {
    bestItems.push({ kind: 'lotus', label: goal });
  }

  const bestRowY = brewBoxY + 236;
  ctx.fillStyle = CHARCOAL;
  ctx.font = `500 22px ${sansFont}`;
  ctx.fillText('Best for:', badgeX, bestRowY + 6);

  let bx = badgeX + 106;
  ctx.font = `500 20px ${sansFont}`;
  if (bestItems.length > 0) {
    for (const item of bestItems.slice(0, 3)) {
      const capLabel = item.label.charAt(0).toUpperCase() + item.label.slice(1);
      const pw = ctx.measureText(capLabel).width + 62;
      if (bx + pw > cardX + cardW - 52) break;
      drawRoundedRect(ctx, bx, bestRowY - 21, pw, 40, 20);
      ctx.fillStyle = SAGE_SURFACE;
      ctx.fill();

      if (item.kind === 'sun') drawSunChipIcon(ctx, bx + 22, bestRowY - 1, AMBER);
      else drawLotusChipIcon(ctx, bx + 22, bestRowY - 1, DEEP_GREEN);

      ctx.fillStyle = CHARCOAL;
      ctx.fillText(capLabel, bx + 42, bestRowY + 6);
      bx += pw + 12;
    }
  } else {
    const naText = 'Not available';
    const pw = ctx.measureText(naText).width + 44;
    drawRoundedRect(ctx, bx, bestRowY - 21, pw, 40, 20);
    ctx.fillStyle = '#EFECE2';
    ctx.fill();
    ctx.fillStyle = MUTED;
    ctx.fillText(naText, bx + 22, bestRowY + 6);
  }

  if (!isUnverified(tea?.estate_story)) {
    ctx.fillStyle = CHARCOAL;
    ctx.font = `italic 400 24px ${serifFont}`;
    const singleStoryTag = fitSingleStringLine(ctx, tea.estate_story, 515);
    const storyY = Math.min(bestRowY + 58, barY - 28);
    if (singleStoryTag) {
      ctx.fillText(singleStoryTag, badgeX, storyY);
    }
  }

  // 9. Clear Non-Overlapping Footer Pill: Shield Verification + Festival Identity + QR Scan Prompt
  const barH = 68;
  drawRoundedRect(ctx, badgeX, barY, brewBoxW, barH, 34);
  ctx.fillStyle = SAGE_SURFACE;
  ctx.fill();

  const qrZoneDivX = badgeX + brewBoxW - 172;
  const qrIconX = qrZoneDivX + 34;

  if (iconVerifiedImg) {
    drawContainedImage(ctx, iconVerifiedImg, badgeX + 34, barY + barH / 2, 30, 32);
  } else {
    drawFallbackShield(ctx, badgeX + 34, barY + barH / 2, DEEP_GREEN);
  }

  const verText = 'Verified Darjeeling tea data';
  ctx.fillStyle = DEEP_FOREST;
  ctx.font = `600 19.5px ${sansFont}`;
  const verTextX = badgeX + 58;
  ctx.fillText(verText, verTextX, barY + 41);
  const verWidth = ctx.measureText(verText).width;

  const div1X = verTextX + verWidth + 16;
  ctx.strokeStyle = '#C9D6C4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(div1X, barY + 14);
  ctx.lineTo(div1X, barY + barH - 14);
  ctx.stroke();

  // Middle festival text strictly bounded between div1X and qrZoneDivX
  const festText = `${APP_NAME} · Darjeeling Tea Atlas`;
  const festStartX = div1X + 16;
  const maxFestW = Math.max(120, qrZoneDivX - 16 - festStartX);
  let festFontSize = 19;
  ctx.font = `500 ${festFontSize}px ${sansFont}`;
  while (ctx.measureText(festText).width > maxFestW && festFontSize > 14) {
    festFontSize -= 0.5;
    ctx.font = `500 ${festFontSize}px ${sansFont}`;
  }
  ctx.fillStyle = '#384D41';
  ctx.fillText(festText, festStartX, barY + 41);

  ctx.strokeStyle = '#C9D6C4';
  ctx.beginPath();
  ctx.moveTo(qrZoneDivX, barY + 14);
  ctx.lineTo(qrZoneDivX, barY + barH - 14);
  ctx.stroke();

  if (iconScanImg) {
    drawContainedImage(ctx, iconScanImg, qrIconX, barY + barH / 2, 38, 38);
  } else {
    drawFallbackQr(ctx, qrIconX, barY + barH / 2, DEEP_FOREST);
  }
  ctx.fillStyle = DEEP_FOREST;
  ctx.font = `600 16.5px ${sansFont}`;
  ctx.fillText('Scan your', qrIconX + 30, barY + 30);
  ctx.fillText('own tea', qrIconX + 30, barY + 50);

  ctx.restore();

  // 10. Clean Website Footer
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

  const blob = await canvasToPngBlob(canvas);

  return {
    blob,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  };
}
