import {
  GARAGE_THEMES,
  type CurrencyCode,
  type DiecastItem,
  type GarageThemeId,
} from '../types/diecast';
import {
  formatCurrencyFromInr,
  getTodayIsoDate,
  inferBodyStyle,
  isSafeImageSrc,
} from './utils';

interface ShowcaseCardOptions {
  diecasts: DiecastItem[];
  currency: CurrencyCode;
  themePreset: GarageThemeId;
  showroomMode: boolean;
  collectorName?: string | null;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (!isSafeImageSrc(src)) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  muted: string
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2 + 4;
  ctx.translate(cx - 60, cy - 32);
  ctx.strokeStyle = muted;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(14, 42);
  ctx.lineTo(24, 25);
  ctx.lineTo(43, 16);
  ctx.lineTo(73, 16);
  ctx.lineTo(93, 26);
  ctx.lineTo(106, 33);
  ctx.lineTo(112, 43);
  ctx.lineTo(112, 47);
  ctx.lineTo(100, 51);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(42, 51);
  ctx.lineTo(78, 51);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.arc(33, 50, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(88, 50, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export async function exportShowcaseCardPng({
  diecasts,
  currency,
  themePreset,
  showroomMode,
  collectorName,
}: ShowcaseCardOptions): Promise<void> {
  const owned = diecasts.filter((d) => !d.isWishlist);
  const styles = getComputedStyle(document.documentElement);
  const isDark = document.documentElement.classList.contains('dark');

  const canvasBg = styles.getPropertyValue('--canvas').trim() || (isDark ? '#0B0D10' : '#F5F6F8');
  const surfaceBg = styles.getPropertyValue('--surface').trim() || (isDark ? '#14171D' : '#FFFFFF');
  const elevatedBg = styles.getPropertyValue('--elevated').trim() || (isDark ? '#1B1F27' : '#F8FAFC');
  const hairline = styles.getPropertyValue('--hairline').trim() || (isDark ? '#262B36' : '#E2E8F0');
  const accent = styles.getPropertyValue('--accent').trim() || '#F59E0B';
  const accentText = styles.getPropertyValue('--accent-text').trim() || accent;

  const textPrimary = isDark ? '#F3F4F6' : '#0F172A';
  const textMuted = isDark ? '#9CA3AF' : '#64748B';

  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Background
  ctx.fillStyle = canvasBg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top spotlight glow
  const glow = ctx.createRadialGradient(W * 0.5, -40, 20, W * 0.5, 40, 560);
  glow.addColorStop(0, `${accent}26`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 320);

  // Top Header
  const themeLabel = GARAGE_THEMES.find((t) => t.id === themePreset)?.label || 'Collector Garage';
  ctx.fillStyle = accentText;
  ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`DIECASTSENPAI · ${themeLabel.toUpperCase()}`, 48, 54);

  ctx.fillStyle = textPrimary;
  ctx.font = '700 32px "Outfit", system-ui, sans-serif';
  const ownerTitle = collectorName ? `${collectorName}'s 1:64 Showcase` : '1:64 Collector Garage Showcase';
  ctx.fillText(ownerTitle, 48, 92);

  // Right date stamp
  ctx.fillStyle = textMuted;
  ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
  const dateText = getTodayIsoDate();
  const dateW = ctx.measureText(dateText).width;
  ctx.fillText(dateText, W - 48 - dateW, 54);

  // Compute Stats
  const totalMarket = owned.reduce((s, i) => s + (Number(i.marketValueInr) || 0), 0);
  const totalPurchase = owned.reduce((s, i) => s + (Number(i.purchasePriceInr) || 0), 0);
  const netGain = totalMarket - totalPurchase;

  const brandCounts = new Map<string, number>();
  for (const item of owned) {
    brandCounts.set(item.brand, (brandCounts.get(item.brand) || 0) + 1);
  }
  const sortedBrands = Array.from(brandCounts.entries()).sort((a, b) => b[1] - a[1]);
  const chaseCount = owned.filter(
    (d) =>
      d.editionTier &&
      d.editionTier !== 'Standard'
  ).length;

  // KPI Strip (4 boxes)
  const kpiY = 118;
  const kpiW = (W - 96 - 48) / 4;
  const kpiH = 82;
  const kpis = showroomMode
    ? [
        { label: 'OWNED CASTINGS', value: `${owned.length}`, sub: `${sortedBrands.length} active makers` },
        { label: 'SPECIAL / CHASE', value: `${chaseCount}`, sub: 'Premium & limited runs' },
        { label: 'TOP MAKER', value: sortedBrands[0]?.[0] || '—', sub: `${sortedBrands[0]?.[1] || 0} models` },
        { label: 'SHOWROOM MODE', value: 'PRICES HIDDEN', sub: 'Collector display card' },
      ]
    : [
        { label: 'OWNED CASTINGS', value: `${owned.length}`, sub: `${sortedBrands.length} active makers` },
        { label: `PORTFOLIO VALUE (${currency})`, value: formatCurrencyFromInr(totalMarket, currency), sub: 'Estimated market total' },
        {
          label: 'UNREALIZED GAIN',
          value: `${netGain >= 0 ? '+' : ''}${formatCurrencyFromInr(netGain, currency)}`,
          sub: `${totalPurchase > 0 ? ((netGain / totalPurchase) * 100).toFixed(1) : '0.0'}% vs cost`,
        },
        { label: 'TOP MAKER', value: sortedBrands[0]?.[0] || '—', sub: `${sortedBrands[0]?.[1] || 0} models` },
      ];

  kpis.forEach((k, idx) => {
    const x = 48 + idx * (kpiW + 16);
    drawRoundedRect(ctx, x, kpiY, kpiW, kpiH, 12);
    ctx.fillStyle = surfaceBg;
    ctx.fill();
    ctx.strokeStyle = hairline;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = textMuted;
    ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(k.label, x + 16, kpiY + 24);

    ctx.fillStyle = idx === 1 && !showroomMode ? accentText : textPrimary;
    ctx.font = '700 21px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(k.value.slice(0, 18), x + 16, kpiY + 52);

    ctx.fillStyle = textMuted;
    ctx.font = '400 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(k.sub, x + 16, kpiY + 70);
  });

  // Top 4 Showcase Castings
  const top4 = [...owned]
    .sort((a, b) => {
      const aPhoto = isSafeImageSrc(a.thumbnailUrl) ? 1 : 0;
      const bPhoto = isSafeImageSrc(b.thumbnailUrl) ? 1 : 0;
      if (aPhoto !== bPhoto) return bPhoto - aPhoto;
      return b.marketValueInr - a.marketValueInr;
    })
    .slice(0, 4);

  const loadedImgs = await Promise.all(top4.map((item) => loadCanvasImage(item.thumbnailUrl)));

  const cardY = 224;
  const cardW = (W - 96 - 48) / 4;
  const cardH = 330;

  top4.forEach((item, idx) => {
    const x = 48 + idx * (cardW + 16);
    drawRoundedRect(ctx, x, cardY, cardW, cardH, 14);
    ctx.fillStyle = surfaceBg;
    ctx.fill();
    ctx.strokeStyle = hairline;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Image / Silhouette viewport
    const imgH = 192;
    ctx.save();
    drawRoundedRect(ctx, x + 1, cardY + 1, cardW - 2, imgH, 13);
    ctx.clip();
    ctx.fillStyle = elevatedBg;
    ctx.fillRect(x, cardY, cardW, imgH);

    const img = loadedImgs[idx];
    if (img) {
      const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const boxAspect = cardW / imgH;
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / boxAspect;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, x, cardY, cardW, imgH);
    } else {
      drawSilhouette(ctx, x, cardY, cardW, imgH, accent, textMuted);
    }
    ctx.restore();

    // Bottom shelf hairline
    ctx.strokeStyle = hairline;
    ctx.beginPath();
    ctx.moveTo(x, cardY + imgH);
    ctx.lineTo(x + cardW, cardY + imgH);
    ctx.stroke();

    // Paint Color Swatch + Make/Model
    const textX = x + 16;
    let titleOffset = 0;
    if (item.colorHex) {
      ctx.beginPath();
      ctx.arc(textX + 6, cardY + imgH + 24, 6, 0, Math.PI * 2);
      ctx.fillStyle = item.colorHex;
      ctx.fill();
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 1;
      ctx.stroke();
      titleOffset = 18;
    }

    ctx.fillStyle = textPrimary;
    ctx.font = '700 15px "Outfit", system-ui, sans-serif';
    const titleStr = `${item.make} ${item.model}`;
    const trimmedTitle = titleStr.length > 22 ? `${titleStr.slice(0, 21)}…` : titleStr;
    ctx.fillText(trimmedTitle, textX + titleOffset, cardY + imgH + 29);

    ctx.fillStyle = textMuted;
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `${item.brand} · ${item.scale} · ${item.year}`,
      textX,
      cardY + imgH + 52
    );

    const editionLabel =
      item.editionTier && item.editionTier !== 'Standard'
        ? `${item.editionTier}${item.serialNumber ? ` · ${item.serialNumber}` : ''}`
        : item.bodyStyle || inferBodyStyle(item.make, item.model);
    ctx.fillStyle = item.editionTier && item.editionTier !== 'Standard' ? accentText : textMuted;
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(editionLabel.slice(0, 28), textX, cardY + imgH + 76);

    if (!showroomMode) {
      ctx.fillStyle = textPrimary;
      ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(
        formatCurrencyFromInr(item.marketValueInr, currency),
        textX,
        cardY + cardH - 20
      );
    } else if (item.storageLocation) {
      ctx.fillStyle = textMuted;
      ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(item.storageLocation.slice(0, 28), textX, cardY + cardH - 20);
    }
  });

  // Footer Brand Mix + Branding
  const footerY = 586;
  drawRoundedRect(ctx, 48, footerY, W - 96, 52, 12);
  ctx.fillStyle = surfaceBg;
  ctx.fill();
  ctx.strokeStyle = hairline;
  ctx.stroke();

  ctx.fillStyle = textMuted;
  ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
  const brandSummary = sortedBrands
    .slice(0, 5)
    .map(([b, c]) => `${b} (${c})`)
    .join('  ·  ');
  ctx.fillText(brandSummary || '1:64 Collector Ledger', 68, footerY + 31);

  ctx.fillStyle = accentText;
  ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
  const sig = 'DiecastSenpai.app';
  const sigW = ctx.measureText(sig).width;
  ctx.fillText(sig, W - 68 - sigW, footerY + 31);

  // Trigger Download
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = url;
  link.download = `diecastsenpai_showcase_${getTodayIsoDate()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
