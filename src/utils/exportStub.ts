import { FONT_STYLES, hexToRgb, isLightColor } from '../constants/themes';
import type { SavedStub, ThemeConfig } from '../types';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export function formatStubText(stub: SavedStub): string {
  const lines: string[] = [];
  lines.push(`STUB ${stub.serial} · ${stub.moniker} · ${stub.displayDate}`);
  lines.push('--------------------------------');
  lines.push('CLAIMED:');
  if (stub.claims.length === 0) {
    lines.push('  (No claims locked)');
  } else {
    for (const c of stub.claims) {
      const status =
        c.status === 'done'
          ? '[DONE]'
          : c.status === 'missed'
            ? '[MISSED]'
            : '[OPEN]';
      const reason =
        c.status === 'missed' && c.missReason ? ` — ${c.missReason}` : '';
      lines.push(`  ${status} ${c.text}${reason}`);
    }
  }
  if (stub.sideQuests.length > 0) {
    lines.push('');
    lines.push('UNPLANNED / SIDE QUESTS:');
    for (const q of stub.sideQuests) {
      lines.push(`  + ${q.text}`);
    }
  }
  lines.push('--------------------------------');
  lines.push(`COMPLETION: ${stub.honestyRate}%`);
  lines.push(`STAMP: [${stub.stamp}]`);
  lines.push(`NOTE: ${stub.note}`);
  return lines.join('\n');
}

export async function exportStubPng(
  stub: SavedStub,
  themeOverride?: ThemeConfig
): Promise<void> {
  const theme = themeOverride ?? stub.themeSnapshot;
  const fontObj = FONT_STYLES.find((f) => f.id === theme.font) ?? FONT_STYLES[0];
  const accent = theme.accent;
  const { r: ir, g: ig, b: ib } = hexToRgb(theme.ink);
  const { r: pr, g: pg, b: pb } = hexToRgb(theme.paper);
  const inkMuted = `rgba(${ir}, ${ig}, ${ib}, 0.62)`;
  const paperBorder = isLightColor(theme.paper)
    ? `rgba(${ir}, ${ig}, ${ib}, 0.18)`
    : `rgba(${ir}, ${ig}, ${ib}, 0.22)`;

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback
    }
  }

  const width = 820;
  const paperX = 64;
  const paperW = width - paperX * 2;
  const innerX = paperX + 44;
  const innerW = paperW - 88;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return;

  mctx.font = `500 22px ${fontObj.stack}`;
  let contentHeight = 185;

  contentHeight += 42;
  if (stub.claims.length === 0) {
    contentHeight += 40;
  } else {
    for (const c of stub.claims) {
      const wrapped = wrapText(mctx, c.text, innerW - 110);
      contentHeight +=
        wrapped.length * 30 + (c.status === 'missed' && c.missReason ? 28 : 14);
    }
  }

  if (stub.sideQuests.length > 0) {
    contentHeight += 54;
    for (const q of stub.sideQuests) {
      const wrapped = wrapText(mctx, q.text, innerW - 36);
      contentHeight += wrapped.length * 28 + 12;
    }
  }

  mctx.font = `500 20px ${fontObj.stack}`;
  const noteLines = wrapText(mctx, stub.note, innerW);
  contentHeight += 64 + 104 + noteLines.length * 28 + 70;

  const paperTop = 64;
  const height = paperTop + contentHeight + 64;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);

  // Backdrop (Solid or Angled 2-color Gradient)
  if (theme.backdropType === 'gradient') {
    const rad = ((theme.backdropAngle - 90) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const len = Math.max(width, height) * 0.7;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * len,
      cy - Math.sin(rad) * len,
      cx + Math.cos(rad) * len,
      cy + Math.sin(rad) * len
    );
    grad.addColorStop(0, theme.backdropGradA);
    grad.addColorStop(1, theme.backdropGradB);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = theme.backdropSolid;
  }
  ctx.fillRect(0, 0, width, height);

  const paperBottom = paperTop + contentHeight;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.24)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = theme.glassEnabled
    ? `rgba(${pr}, ${pg}, ${pb}, ${theme.glassOpacity})`
    : theme.paper;

  ctx.beginPath();
  if (theme.edge === 'serrated') {
    const toothW = 18;
    const teeth = Math.floor(paperW / toothW);
    const actualToothW = paperW / teeth;
    ctx.moveTo(paperX, paperTop + 10);
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(paperX + (i + 0.5) * actualToothW, paperTop);
      ctx.lineTo(paperX + (i + 1) * actualToothW, paperTop + 10);
    }
    ctx.lineTo(paperX + paperW, paperBottom - 10);
    for (let i = teeth - 1; i >= 0; i--) {
      ctx.lineTo(paperX + (i + 0.5) * actualToothW, paperBottom);
      ctx.lineTo(paperX + i * actualToothW, paperBottom - 10);
    }
    ctx.closePath();
  } else if (theme.edge === 'perforated') {
    ctx.rect(paperX, paperTop, paperW, contentHeight);
  } else {
    ctx.roundRect(paperX, paperTop, paperW, contentHeight, 8);
  }
  ctx.fill();
  ctx.restore();

  if (theme.grain) {
    ctx.save();
    ctx.fillStyle = theme.ink;
    ctx.globalAlpha = 0.03;
    for (let i = 0; i < 900; i++) {
      const gx = paperX + ((i * 97) % paperW);
      const gy = paperTop + 12 + ((i * 193) % (contentHeight - 24));
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
    ctx.restore();
  }

  const baseBgForNotch =
    theme.backdropType === 'gradient'
      ? theme.backdropGradA
      : theme.backdropSolid;

  if (theme.edge === 'perforated') {
    ctx.save();
    ctx.fillStyle = baseBgForNotch;
    for (let x = paperX + 14; x < paperX + paperW - 8; x += 18) {
      ctx.beginPath();
      ctx.arc(x, paperTop, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, paperBottom, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  let y = paperTop + 56;

  // Header
  ctx.fillStyle = theme.ink;
  ctx.font = `700 34px ${fontObj.stack}`;
  ctx.fillText('STUB', innerX, y);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 17px ${fontObj.stack}`;
  const serialText = `${stub.serial} · ${stub.displayDate}`;
  const serialW = ctx.measureText(serialText).width;
  ctx.fillText(serialText, innerX + innerW - serialW, y - 4);

  y += 24;
  ctx.fillStyle = inkMuted;
  ctx.font = `600 15px ${fontObj.stack}`;
  ctx.fillText(`ISSUED TO: ${stub.moniker.toUpperCase()}`, innerX, y);

  y += 26;
  ctx.strokeStyle = paperBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, y);
  ctx.lineTo(innerX + innerW, y);
  ctx.stroke();

  // Claims
  y += 38;
  ctx.fillStyle = inkMuted;
  ctx.font = `700 14px ${fontObj.stack}`;
  ctx.fillText('CLAIMED FOR TODAY', innerX, y);

  y += 32;
  if (stub.claims.length === 0) {
    ctx.fillStyle = inkMuted;
    ctx.font = `400 20px ${fontObj.stack}`;
    ctx.fillText('No claims locked.', innerX, y);
    y += 38;
  } else {
    for (const claim of stub.claims) {
      const badge =
        claim.status === 'done'
          ? '[DONE]'
          : claim.status === 'missed'
            ? '[MISSED]'
            : '[OPEN]';
      ctx.fillStyle =
        claim.status === 'done' ? accent : inkMuted;
      ctx.font = `700 13px ${fontObj.stack}`;
      ctx.fillText(badge, innerX, y - 2);

      ctx.fillStyle = claim.status === 'missed' ? inkMuted : theme.ink;
      ctx.font = `500 21px ${fontObj.stack}`;
      const lines = wrapText(ctx, claim.text, innerW - 108);
      for (const line of lines) {
        ctx.fillText(line, innerX + 96, y);
        if (claim.status === 'missed') {
          const lw = ctx.measureText(line).width;
          ctx.strokeStyle = inkMuted;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(innerX + 96, y - 7);
          ctx.lineTo(innerX + 96 + lw, y - 7);
          ctx.stroke();
        }
        y += 30;
      }
      if (claim.status === 'missed' && claim.missReason) {
        ctx.fillStyle = accent;
        ctx.font = `500 15px ${fontObj.stack}`;
        ctx.fillText(`Reason: ${claim.missReason}`, innerX + 96, y - 4);
        y += 22;
      }
      y += 10;
    }
  }

  if (stub.sideQuests.length > 0) {
    y += 12;
    ctx.fillStyle = inkMuted;
    ctx.font = `700 14px ${fontObj.stack}`;
    ctx.fillText('UNPLANNED / SIDE QUESTS', innerX, y);
    y += 30;
    for (const q of stub.sideQuests) {
      ctx.fillStyle = accent;
      ctx.font = `700 20px ${fontObj.stack}`;
      ctx.fillText('+', innerX, y);

      ctx.fillStyle = theme.ink;
      ctx.font = `500 20px ${fontObj.stack}`;
      const lines = wrapText(ctx, q.text, innerW - 36);
      for (const line of lines) {
        ctx.fillText(line, innerX + 28, y);
        y += 28;
      }
      y += 8;
    }
  }

  // Tear line
  y += 24;
  ctx.save();
  ctx.strokeStyle = paperBorder;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(paperX + 12, y);
  ctx.lineTo(paperX + paperW - 12, y);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = baseBgForNotch;
  ctx.beginPath();
  ctx.arc(paperX, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(paperX + paperW, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Completion rate + Stamp
  y += 58;
  ctx.fillStyle = inkMuted;
  ctx.font = `700 14px ${fontObj.stack}`;
  ctx.fillText('COMPLETION', innerX, y);

  y += 46;
  ctx.fillStyle = theme.ink;
  ctx.font = `700 52px ${fontObj.stack}`;
  ctx.fillText(`${stub.honestyRate}%`, innerX, y);

  ctx.save();
  ctx.translate(innerX + innerW - 128, y - 22);
  ctx.rotate(-0.08);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.font = `700 19px ${fontObj.stack}`;
  const stampTextW = ctx.measureText(stub.stamp).width;
  const boxW = Math.max(146, stampTextW + 34);
  ctx.strokeRect(-boxW / 2, -24, boxW, 48);
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stub.stamp, 0, 1);
  ctx.restore();

  y += 42;
  ctx.fillStyle = theme.ink;
  ctx.font = `500 19px ${fontObj.stack}`;
  for (const nLine of noteLines) {
    ctx.fillText(nLine, innerX, y);
    y += 28;
  }

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `stub-${stub.dateISO}-${stub.serial.replace('#', '')}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
