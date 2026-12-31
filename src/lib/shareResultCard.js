/**
 * Generates a sharp 1080×1920 (9:16) Play Store / Strava-style PNG summary card
 * on an offscreen HTML5 Canvas, sharing natively via Web Share API when supported
 * or automatically downloading as PNG.
 */

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export async function generateShareResultCardBlob({
  eyebrow = '6-MONTH HANDSTAND',
  title = 'DAY 1 COMPLETE',
  subtitle = 'Consistency builds gravity mastery',
  displayName = 'Athlete',
  dateLabel = '',
  streak = 0,
  minutes = 15,
  exercises = 5,
  thirdMetricValue = '98',
  thirdMetricLabel = 'KCAL',
} = {}) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // 1. Clean Editorial White-to-Soft-Blue Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(0.55, '#F5F8FF');
  bgGrad.addColorStop(1, '#E8F0FE');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric editorial top accent band
  const topGrad = ctx.createLinearGradient(0, 0, W, 380);
  topGrad.addColorStop(0, '#0D5BFF');
  topGrad.addColorStop(1, '#00B4FF');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 24);

  // Soft decorative rings in background (subtle, non-glow)
  ctx.strokeStyle = 'rgba(13, 91, 255, 0.06)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W - 110, 260, 220, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(120, H - 280, 260, 0, Math.PI * 2);
  ctx.stroke();

  // 2. Winged Emblem + HANDSTAND PRO Brand Lockup
  const logoImg = await loadImageSafe('/images/app-logo.png');
  const logoSize = 156;
  const logoX = (W - logoSize) / 2;
  const logoY = 170;

  ctx.save();
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 36);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.clip();
  if (logoImg) {
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
  }
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 36);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = '800 50px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#111827';
  const hsText = 'HANDSTAND ';
  const proText = 'PRO';
  const hsW = ctx.measureText(hsText).width;
  const proW = ctx.measureText(proText).width;
  const startX = W / 2 - (hsW + proW) / 2;
  ctx.textAlign = 'left';
  ctx.fillText(hsText, startX, 400);
  ctx.fillStyle = '#0D5BFF';
  ctx.fillText(proText, startX + hsW, 400);

  // 3. Date & Eyebrow Pill
  ctx.textAlign = 'center';
  const resolvedDate =
    dateLabel ||
    new Date().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  const pillText = `${String(eyebrow).toUpperCase()}  •  ${resolvedDate.toUpperCase()}`;
  ctx.font = '700 24px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  const pillW = Math.min(860, ctx.measureText(pillText).width + 64);
  drawRoundedRect(ctx, (W - pillW) / 2, 444, pillW, 56, 28);
  ctx.fillStyle = '#EEF4FF';
  ctx.fill();
  ctx.fillStyle = '#0D5BFF';
  ctx.fillText(pillText, W / 2, 480);

  // 4. Main Pure White Editorial Summary Card
  const cardX = 88;
  const cardY = 560;
  const cardW = W - 176;
  const cardH = 910;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.strokeStyle = '#E8EDF5';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Status badge inside card
  const badgeW = 300;
  drawRoundedRect(ctx, (W - badgeW) / 2, cardY + 64, badgeW, 54, 27);
  ctx.fillStyle = '#ECFDF5';
  ctx.fill();
  ctx.font = '800 24px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#059669';
  ctx.fillText('WORKOUT COMPLETE', W / 2, cardY + 99);

  // Big Headline (DAY X COMPLETE)
  ctx.font = '800 72px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#111827';
  const cleanTitle = String(title || 'DAY 1 COMPLETE').toUpperCase();
  const displayTitle = cleanTitle.length > 22 ? `${cleanTitle.slice(0, 21)}…` : cleanTitle;
  ctx.fillText(displayTitle, W / 2, cardY + 218);

  // Subtitle
  ctx.font = '500 30px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#6B7280';
  const cleanSub = String(subtitle || '');
  const displaySub = cleanSub.length > 44 ? `${cleanSub.slice(0, 43)}…` : cleanSub;
  ctx.fillText(displaySub, W / 2, cardY + 278);

  // Hairline Divider
  ctx.strokeStyle = '#E8EDF5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 64, cardY + 340);
  ctx.lineTo(cardX + cardW - 64, cardY + 340);
  ctx.stroke();

  // 3 Bold Stat Blocks (MINUTES | EXERCISES | KCAL or TONNAGE)
  const stats = [
    { value: String(minutes ?? 15), label: 'MINUTES' },
    { value: String(exercises ?? 5), label: 'EXERCISES' },
    { value: String(thirdMetricValue ?? '98'), label: String(thirdMetricLabel || 'KCAL').toUpperCase() },
  ];

  const gap = 24;
  const innerPad = 56;
  const boxW = (cardW - innerPad * 2 - gap * 2) / 3;
  const boxH = 230;
  const boxY = cardY + 392;

  stats.forEach((st, idx) => {
    const bx = cardX + innerPad + idx * (boxW + gap);
    drawRoundedRect(ctx, bx, boxY, boxW, boxH, 32);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#E8EDF5';
    ctx.lineWidth = 2;
    ctx.stroke();

    const cx = bx + boxW / 2;
    ctx.font = st.value.length > 7
      ? '800 44px "Plus Jakarta Sans", Inter, system-ui, sans-serif'
      : '800 58px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillStyle = idx === 0 ? '#0D5BFF' : '#111827';
    ctx.fillText(st.value, cx, boxY + 122);

    ctx.font = '700 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillStyle = '#6B7280';
    ctx.fillText(st.label, cx, boxY + 178);
  });

  // Streak Pill + Athlete Name Footer inside Card
  const streakLabel = `${Math.max(1, Number(streak) || 1)} DAY STREAK`;
  const streakPillW = 340;
  drawRoundedRect(ctx, (W - streakPillW) / 2, cardY + 686, streakPillW, 74, 37);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '800 28px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#B45309';
  ctx.fillText(streakLabel, W / 2, cardY + 733);

  ctx.font = '600 28px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#4B5563';
  ctx.fillText(`Completed by ${displayName || 'Athlete'}`, W / 2, cardY + 838);

  // 5. Editorial Footer Tagline
  ctx.font = '800 26px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#0D5BFF';
  ctx.fillText('MASTER GRAVITY  •  BUILD REAL STRENGTH', W / 2, H - 180);

  ctx.font = '600 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#6B7280';
  ctx.fillText('Handstand Pro • 6-Month Handstand & 6-Level Strength', W / 2, H - 130);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export PNG blob'));
      },
      'image/png',
      0.95
    );
  });
}

export async function shareOrDownloadResultCard(options = {}) {
  const blob = await generateShareResultCardBlob(options);
  const slug = String(options.title || 'workout')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  const filename = `handstand-pro-${slug || 'result'}.png`;

  if (typeof navigator !== 'undefined' && typeof File !== 'undefined' && navigator.share) {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;
      if (canShareFiles) {
        await navigator.share({
          title: `Handstand Pro — ${options.title || 'Workout Complete'}`,
          text: `${options.title || 'Workout Complete'} • Master Gravity, Build Real Strength!`,
          files: [file],
        });
        return { method: 'share', filename };
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { method: 'cancelled', filename };
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { method: 'download', filename };
}
