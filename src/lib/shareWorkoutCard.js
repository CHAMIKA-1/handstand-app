/**
 * 1-Tap Shareable Story Workout Card Generator (1080x1920 vertical PNG via HTML5 Canvas).
 * Supports Web Share API (Instagram Story / WhatsApp Status) & direct PNG Download.
 * Handles remote avatar CORS gracefully with monogram fallback if canvas tainting occurs.
 */

function loadImageSafe(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateWorkoutCardBlob({
  eyebrow = 'WORKOUT COMPLETE',
  title = 'Day 1 Complete',
  subtitle = '6 Month Handstand & Strength',
  statLabel = 'ACTIVE STREAK',
  statValue = '1 DAY',
  secondaryStat = '',
  displayName = 'Athlete',
  avatarUrl = null,
  accentPrimary = '#39FF14',
  accentSecondary = '#06B6D4',
  dateLabel = new Date().toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }),
}) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');

  // Deep obsidian background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#070B13');
  bgGrad.addColorStop(0.5, '#0B1220');
  bgGrad.addColorStop(1, '#060A10');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Vibrant ambient radial orbs
  const orb1 = ctx.createRadialGradient(220, 320, 40, 220, 320, 520);
  orb1.addColorStop(0, `${accentPrimary}38`);
  orb1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(880, 1480, 40, 880, 1480, 560);
  orb2.addColorStop(0, `${accentSecondary}36`);
  orb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 90; x < W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 90; y < H; y += 90) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Outer neon frame
  const frameGrad = ctx.createLinearGradient(80, 120, W - 80, H - 120);
  frameGrad.addColorStop(0, accentPrimary);
  frameGrad.addColorStop(0.5, accentSecondary);
  frameGrad.addColorStop(1, '#EC4899');
  drawRoundedRect(ctx, 64, 96, W - 128, H - 192, 56);
  ctx.fillStyle = 'rgba(10, 16, 28, 0.82)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = frameGrad;
  ctx.stroke();

  // Top Custom Logo Badge (v2 Gold/Cyan Emblem)
  const logoImg =
    (await loadImageSafe('/custom-logo.png?v=2')) ||
    (await loadImageSafe('/custom-logo.png'));
  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, W / 2 - 92, 170, 184, 184, 38);
    ctx.clip();
    ctx.drawImage(logoImg, W / 2 - 92, 170, 184, 184);
    ctx.restore();
    drawRoundedRect(ctx, W / 2 - 92, 170, 184, 184, 38);
    ctx.lineWidth = 4;
    ctx.strokeStyle = frameGrad;
    ctx.stroke();
  }

  // Eyebrow Pill
  ctx.font = 'bold 30px monospace';
  const eyebrowText = String(eyebrow).toUpperCase();
  const pillW = Math.min(760, ctx.measureText(eyebrowText).width + 88);
  drawRoundedRect(ctx, (W - pillW) / 2, 415, pillW, 64, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accentPrimary;
  ctx.stroke();
  ctx.fillStyle = accentPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(eyebrowText, W / 2, 448);

  // Main Headline
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 76px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const titleLines = wrapText(ctx, title, W - 220).slice(0, 3);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 595 + i * 94);
  });

  // Subtitle
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 36px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const subY = 595 + titleLines.length * 94 + 28;
  wrapText(ctx, subtitle, W - 240)
    .slice(0, 2)
    .forEach((line, i) => {
      ctx.fillText(line, W / 2, subY + i * 48);
    });

  // Highlight Stat Glass Card
  const cardY = 980;
  drawRoundedRect(ctx, 132, cardY, W - 264, 310, 40);
  ctx.fillStyle = 'rgba(7, 12, 22, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(String(statLabel).toUpperCase(), W / 2, cardY + 72);

  const statGrad = ctx.createLinearGradient(240, cardY + 110, 840, cardY + 230);
  statGrad.addColorStop(0, accentPrimary);
  statGrad.addColorStop(1, accentSecondary);
  ctx.fillStyle = statGrad;
  ctx.font = '900 108px monospace';
  ctx.fillText(String(statValue), W / 2, cardY + 178);

  if (secondaryStat) {
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 32px monospace';
    ctx.fillText(secondaryStat, W / 2, cardY + 258);
  }

  // Athlete Identity Row (Avatar + Name + Date)
  const idY = 1440;
  const avatarR = 54;
  const avatarImg = await loadImageSafe(avatarUrl);

  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, idY, avatarR, 0, Math.PI * 2);
  ctx.closePath();
  if (avatarImg) {
    ctx.clip();
    ctx.drawImage(avatarImg, W / 2 - avatarR, idY - avatarR, avatarR * 2, avatarR * 2);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.fillStyle = accentPrimary;
    ctx.font = '900 44px -apple-system, sans-serif';
    const initial = String(displayName || 'A').trim().charAt(0).toUpperCase() || 'A';
    ctx.fillText(initial, W / 2, idY + 2);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(W / 2, idY, avatarR + 3, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = frameGrad;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 42px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(String(displayName || 'Athlete'), W / 2, idY + 102);

  ctx.fillStyle = '#64748B';
  ctx.font = '600 28px monospace';
  ctx.fillText(dateLabel, W / 2, idY + 150);

  // Subtle App Footer Branding
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 26px monospace';
  ctx.fillText('HANDSTAND PRO • 6-MONTH HANDSTAND & STRENGTH', W / 2, H - 155);

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export workout card image.'));
      }, 'image/png');
    } catch {
      // Fallback retry without remote avatar if tainted
      if (avatarUrl) {
        generateWorkoutCardBlob({
          eyebrow,
          title,
          subtitle,
          statLabel,
          statValue,
          secondaryStat,
          displayName,
          avatarUrl: null,
          accentPrimary,
          accentSecondary,
          dateLabel,
        })
          .then(resolve)
          .catch(reject);
      } else {
        reject(new Error('Could not export workout card PNG.'));
      }
    }
  });
}

export async function shareOrDownloadWorkoutCard(options) {
  const blob = await generateWorkoutCardBlob(options);
  const fileName = `handstand-strength-${Date.now()}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: options.title || 'Workout Complete',
        text: `${options.title} — 6 Month Handstand & Strength`,
        files: [file],
      });
      return { method: 'share' };
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { method: 'cancelled' };
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { method: 'download' };
}
