import { formatFlush, formatList, formatValue, isUnverified, toRating } from '../utils/format.js';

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
      // Fall through to PNG download + WhatsApp link on unexpected Web Share failures
    }
  }

  if (typeof downloadFn === 'function' && blob) {
    downloadFn(blob, fileName);
  }
  return { method: 'fallback', whatsappUrl };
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

export async function renderTeaCardPng(tea, appUrl = resolveAppUrl()) {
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

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');

  // Palette constants matching the Darjeeling Tea AI design system
  const CREAM = '#FAF5E9';
  const DEEP_GREEN = '#1F4D3A';
  const GREEN_SOFT = '#2B664D';
  const AMBER = '#D98E04';
  const AMBER_SOFT = '#F7E8C9';
  const AMBER_TEXT = '#7A4C00';
  const SAGE = '#EDF3EE';
  const SAGE_BORDER = '#C7D8CB';
  const BORDER = '#DDD5C4';
  const CHARCOAL = '#222222';
  const MUTED = '#5A625B';

  const serifFont = 'Fraunces, Georgia, serif';
  const sansFont = '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';

  // Background fill
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Header Himalayan backdrop banner
  ctx.fillStyle = DEEP_GREEN;
  ctx.fillRect(0, 0, CARD_WIDTH, 340);

  // Layered Himalayan mountain silhouettes inside header
  ctx.fillStyle = '#265B45';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.lineTo(130, 175);
  ctx.lineTo(255, 225);
  ctx.lineTo(410, 128);
  ctx.lineTo(575, 210);
  ctx.lineTo(750, 145);
  ctx.lineTo(930, 225);
  ctx.lineTo(1080, 168);
  ctx.lineTo(1080, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();

  // Foreground tea ridge contour
  ctx.fillStyle = '#183E2E';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(280, 232, 560, 272);
  ctx.quadraticCurveTo(840, 240, 1080, 285);
  ctx.lineTo(1080, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();

  // Subtle heritage track rail line across header
  ctx.strokeStyle = 'rgba(217, 142, 4, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(72, 236);
  ctx.lineTo(1008, 236);
  ctx.stroke();
  ctx.setLineDash([]);

  // App Brand Badge (Bundled vector leaf)
  drawRoundedRect(ctx, 72, 62, 74, 74, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(96, 114);
  ctx.bezierCurveTo(96, 86, 122, 80, 128, 82);
  ctx.bezierCurveTo(126, 104, 114, 116, 96, 114);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(96, 114);
  ctx.lineTo(121, 91);
  ctx.stroke();

  ctx.fillStyle = CREAM;
  ctx.font = `700 42px ${serifFont}`;
  ctx.fillText(APP_NAME, 166, 104);
  ctx.fillStyle = '#CFE0D3';
  ctx.font = `600 24px ${sansFont}`;
  ctx.fillText('Ghum Festival · Grounded Tasting Card', 166, 140);

  // Main White-Cream Surface Card
  drawRoundedRect(ctx, 64, 254, 952, 966, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner soft amber top hairline accent inside card
  drawRoundedRect(ctx, 64, 254, 952, 16, 8);
  ctx.fillStyle = AMBER;
  ctx.fill();

  // Flush Badge Pill
  const flushText = formatFlush(tea?.flush).toUpperCase();
  ctx.font = `700 22px ${sansFont}`;
  const flushBadgeWidth = Math.min(820, ctx.measureText(flushText).width + 54);
  drawRoundedRect(ctx, 112, 314, flushBadgeWidth, 48, 24);
  ctx.fillStyle = AMBER_SOFT;
  ctx.fill();
  ctx.fillStyle = AMBER_TEXT;
  ctx.fillText(flushText, 139, 346);

  // Estate Name
  const estateName = formatValue(tea?.estate);
  ctx.fillStyle = DEEP_GREEN;
  ctx.font = `700 66px ${serifFont}`;
  const estateLines = wrapTextLines(ctx, estateName, 856).slice(0, 2);
  let cursorY = 432;
  for (const line of estateLines) {
    ctx.fillText(line, 112, cursorY);
    cursorY += 74;
  }

  // Tea Type + Optional Elevation
  const subtitleParts = [formatValue(tea?.tea_type)];
  if (!isUnverified(tea?.elevation_m)) {
    subtitleParts.push(`${tea.elevation_m} m`);
  }
  ctx.fillStyle = MUTED;
  ctx.font = `500 28px ${sansFont}`;
  ctx.fillText(subtitleParts.join(' · '), 112, cursorY - 12);

  // Ornamental divider
  const dividerY = cursorY + 20;
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(112, dividerY);
  ctx.lineTo(968, dividerY);
  ctx.stroke();

  // Flavour Notes (2-3 pills)
  let sectionY = dividerY + 48;
  ctx.fillStyle = MUTED;
  ctx.font = `700 22px ${sansFont}`;
  ctx.fillText('FLAVOUR NOTES', 112, sectionY);

  const flavors = formatList(tea?.flavor_notes).slice(0, 3);
  let chipX = 112;
  const chipY = sectionY + 24;
  if (flavors.length > 0) {
    ctx.font = `600 27px ${sansFont}`;
    for (const note of flavors) {
      const chipW = ctx.measureText(note).width + 62;
      if (chipX + chipW > 968) break;
      drawRoundedRect(ctx, chipX, chipY, chipW, 56, 28);
      ctx.fillStyle = CREAM;
      ctx.fill();
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Tiny green leaf dot inside chip
      ctx.fillStyle = GREEN_SOFT;
      ctx.beginPath();
      ctx.arc(chipX + 26, chipY + 28, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CHARCOAL;
      ctx.fillText(note, chipX + 44, chipY + 37);
      chipX += chipW + 16;
    }
  } else {
    ctx.fillStyle = MUTED;
    ctx.font = `500 26px ${sansFont}`;
    ctx.fillText('Not available', 112, chipY + 36);
  }

  // Strength Bar Section
  sectionY = chipY + 118;
  const strength = toRating(tea?.strength_1to5);
  ctx.fillStyle = MUTED;
  ctx.font = `700 22px ${sansFont}`;
  ctx.fillText('STRENGTH', 112, sectionY);

  ctx.fillStyle = DEEP_GREEN;
  ctx.font = `700 28px ${sansFont}`;
  const strengthText = strength ? `${strength} / 5` : 'Not available';
  const strengthW = ctx.measureText(strengthText).width;
  ctx.fillText(strengthText, 968 - strengthW, sectionY);

  const barY = sectionY + 20;
  const segCount = 5;
  const segGap = 14;
  const totalBarW = 856;
  const segW = (totalBarW - segGap * (segCount - 1)) / segCount;
  for (let i = 1; i <= segCount; i++) {
    const sx = 112 + (i - 1) * (segW + segGap);
    drawRoundedRect(ctx, sx, barY, segW, 24, 12);
    ctx.fillStyle = strength && i <= strength ? AMBER : '#E7E0D0';
    ctx.fill();
  }

  // Brewing Parameters Box (Temp / Time / Grams)
  const brewBoxY = barY + 62;
  drawRoundedRect(ctx, 112, brewBoxY, 856, 224, 24);
  ctx.fillStyle = SAGE;
  ctx.fill();
  ctx.strokeStyle = SAGE_BORDER;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = DEEP_GREEN;
  ctx.font = `700 28px ${serifFont}`;
  ctx.fillText('Brewing Guide', 142, brewBoxY + 46);

  const metrics = [
    {
      label: 'TEMPERATURE',
      value: isUnverified(tea?.brew_temp_c) ? 'Not available' : `${tea.brew_temp_c}°C`,
    },
    {
      label: 'STEEP TIME',
      value: isUnverified(tea?.brew_time_min) ? 'Not available' : `${tea.brew_time_min} min`,
    },
    {
      label: 'LEAF / CUP',
      value: isUnverified(tea?.grams_per_cup) ? 'Not available' : `${tea.grams_per_cup} g`,
    },
  ];

  const tileGap = 18;
  const tileW = (796 - tileGap * 2) / 3;
  const tileY = brewBoxY + 70;
  metrics.forEach((m, idx) => {
    const tx = 142 + idx * (tileW + tileGap);
    drawRoundedRect(ctx, tx, tileY, tileW, 124, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = SAGE_BORDER;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = MUTED;
    ctx.font = `700 18px ${sansFont}`;
    ctx.fillText(m.label, tx + 22, tileY + 40);

    const isNA = m.value === 'Not available';
    ctx.fillStyle = isNA ? MUTED : CHARCOAL;
    ctx.font = isNA ? `600 24px ${sansFont}` : `700 34px ${serifFont}`;
    ctx.fillText(m.value, tx + 22, tileY + 90);
  });

  // Verified Darjeeling Tea Data Banner Line inside card bottom
  const verifiedY = brewBoxY + 278;
  drawRoundedRect(ctx, 112, verifiedY - 34, 856, 56, 28);
  ctx.fillStyle = '#E6F2EA';
  ctx.fill();

  // Checkmark circle vector
  ctx.fillStyle = DEEP_GREEN;
  ctx.beginPath();
  ctx.arc(146, verifiedY - 6, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, verifiedY - 6);
  ctx.lineTo(144.5, verifiedY - 1.5);
  ctx.lineTo(153, verifiedY - 10.5);
  ctx.stroke();

  ctx.fillStyle = DEEP_GREEN;
  ctx.font = `700 24px ${sansFont}`;
  ctx.fillText('Verified Darjeeling tea data', 174, verifiedY + 2);

  // Outer Footer (App Name + VITE_APP_URL)
  ctx.fillStyle = DEEP_GREEN;
  ctx.font = `700 28px ${serifFont}`;
  ctx.fillText(APP_NAME, 72, 1284);

  const displayUrl = String(appUrl || '').replace(/^https?:\/\//i, '');
  ctx.fillStyle = MUTED;
  ctx.font = `600 24px ${sansFont}`;
  const urlW = ctx.measureText(displayUrl).width;
  ctx.fillText(displayUrl, CARD_WIDTH - 72 - urlW, 1284);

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
