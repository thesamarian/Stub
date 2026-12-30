import {
  FONT_STYLES,
  getVerdictLine,
  hexToRgb,
  isLightColor,
  resolveStampInk,
} from '../constants/themes';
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
  contentHeight += 64 + 104 + 30 + noteLines.length * 28 + 70;

  const paperTop = 64;
  const height = paperTop + contentHeight + 64;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);

  // The paper is drawn on its own layer so wear only affects the receipt.
  const paperLayer = document.createElement('canvas');
  paperLayer.width = canvas.width;
  paperLayer.height = canvas.height;
  const paper = paperLayer.getContext('2d');
  if (!paper) return;
  paper.scale(scale, scale);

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

  const stampInk = resolveStampInk(theme);
  const paperBottom = paperTop + contentHeight;

  paper.save();
  paper.shadowColor = 'rgba(0,0,0,0.24)';
  paper.shadowBlur = 28;
  paper.shadowOffsetY = 12;
  paper.fillStyle = theme.glassEnabled
    ? `rgba(${pr}, ${pg}, ${pb}, ${theme.glassOpacity})`
    : theme.paper;

  paper.beginPath();
  if (theme.edge === 'serrated') {
    const toothW = 18;
    const teeth = Math.floor(paperW / toothW);
    const actualToothW = paperW / teeth;
    paper.moveTo(paperX, paperTop + 10);
    for (let i = 0; i < teeth; i++) {
      paper.lineTo(paperX + (i + 0.5) * actualToothW, paperTop);
      paper.lineTo(paperX + (i + 1) * actualToothW, paperTop + 10);
    }
    paper.lineTo(paperX + paperW, paperBottom - 10);
    for (let i = teeth - 1; i >= 0; i--) {
      paper.lineTo(paperX + (i + 0.5) * actualToothW, paperBottom);
      paper.lineTo(paperX + i * actualToothW, paperBottom - 10);
    }
    paper.closePath();
  } else if (theme.edge === 'perforated') {
    paper.rect(paperX, paperTop, paperW, contentHeight);
  } else {
    paper.roundRect(paperX, paperTop, paperW, contentHeight, 8);
  }
  paper.fill();
  paper.restore();

  if (theme.grain) {
    paper.save();
    paper.fillStyle = theme.ink;
    paper.globalAlpha = 0.03;
    for (let i = 0; i < 900; i++) {
      const gx = paperX + ((i * 97) % paperW);
      const gy = paperTop + 12 + ((i * 193) % (contentHeight - 24));
      paper.fillRect(gx, gy, 1.5, 1.5);
    }
    paper.restore();
  }

  const baseBgForNotch =
    theme.backdropType === 'gradient'
      ? theme.backdropGradA
      : theme.backdropSolid;

  if (theme.edge === 'perforated') {
    paper.save();
    paper.fillStyle = baseBgForNotch;
    for (let x = paperX + 14; x < paperX + paperW - 8; x += 18) {
      paper.beginPath();
      paper.arc(x, paperTop, 4.5, 0, Math.PI * 2);
      paper.fill();
      paper.beginPath();
      paper.arc(x, paperBottom, 4.5, 0, Math.PI * 2);
      paper.fill();
    }
    paper.restore();
  }

  let y = paperTop + 56;

  // Header
  paper.fillStyle = theme.ink;
  paper.font = `700 34px ${fontObj.stack}`;
  paper.fillText('STUB', innerX, y);

  paper.fillStyle = inkMuted;
  paper.font = `500 17px ${fontObj.stack}`;
  const serialText = `${stub.serial} · ${stub.displayDate}`;
  const serialW = paper.measureText(serialText).width;
  paper.fillText(serialText, innerX + innerW - serialW, y - 4);

  y += 24;
  paper.fillStyle = inkMuted;
  paper.font = `600 15px ${fontObj.stack}`;
  paper.fillText(`ISSUED TO: ${stub.moniker.toUpperCase()}`, innerX, y);

  y += 26;
  paper.strokeStyle = paperBorder;
  paper.lineWidth = 1.5;
  paper.beginPath();
  paper.moveTo(innerX, y);
  paper.lineTo(innerX + innerW, y);
  paper.stroke();

  // Claims
  y += 38;
  paper.fillStyle = inkMuted;
  paper.font = `700 14px ${fontObj.stack}`;
  paper.fillText('CLAIMED FOR TODAY', innerX, y);

  y += 32;
  if (stub.claims.length === 0) {
    paper.fillStyle = inkMuted;
    paper.font = `400 20px ${fontObj.stack}`;
    paper.fillText('No claims locked.', innerX, y);
    y += 38;
  } else {
    for (const claim of stub.claims) {
      const badge =
        claim.status === 'done'
          ? '[DONE]'
          : claim.status === 'missed'
            ? '[MISSED]'
            : '[OPEN]';
      paper.fillStyle =
        claim.status === 'done' ? accent : inkMuted;
      paper.font = `700 13px ${fontObj.stack}`;
      paper.fillText(badge, innerX, y - 2);

      paper.fillStyle = claim.status === 'missed' ? inkMuted : theme.ink;
      paper.font = `500 21px ${fontObj.stack}`;
      const lines = wrapText(paper, claim.text, innerW - 108);
      for (const line of lines) {
        paper.fillText(line, innerX + 96, y);
        if (claim.status === 'missed') {
          const lw = paper.measureText(line).width;
          paper.strokeStyle = inkMuted;
          paper.lineWidth = 1.5;
          paper.beginPath();
          paper.moveTo(innerX + 96, y - 7);
          paper.lineTo(innerX + 96 + lw, y - 7);
          paper.stroke();
        }
        y += 30;
      }
      if (claim.status === 'missed' && claim.missReason) {
        paper.fillStyle = accent;
        paper.font = `500 15px ${fontObj.stack}`;
        paper.fillText(`Reason: ${claim.missReason}`, innerX + 96, y - 4);
        y += 22;
      }
      y += 10;
    }
  }

  if (stub.sideQuests.length > 0) {
    y += 12;
    paper.fillStyle = inkMuted;
    paper.font = `700 14px ${fontObj.stack}`;
    paper.fillText('UNPLANNED / SIDE QUESTS', innerX, y);
    y += 30;
    for (const q of stub.sideQuests) {
      paper.fillStyle = accent;
      paper.font = `700 20px ${fontObj.stack}`;
      paper.fillText('+', innerX, y);

      paper.fillStyle = theme.ink;
      paper.font = `500 20px ${fontObj.stack}`;
      const lines = wrapText(paper, q.text, innerW - 36);
      for (const line of lines) {
        paper.fillText(line, innerX + 28, y);
        y += 28;
      }
      y += 8;
    }
  }

  // Tear line
  y += 24;
  paper.save();
  paper.strokeStyle = paperBorder;
  paper.lineWidth = 2;
  paper.setLineDash([8, 8]);
  paper.beginPath();
  paper.moveTo(paperX + 12, y);
  paper.lineTo(paperX + paperW - 12, y);
  paper.stroke();
  paper.restore();

  paper.save();
  paper.fillStyle = baseBgForNotch;
  paper.beginPath();
  paper.arc(paperX, y, 10, 0, Math.PI * 2);
  paper.fill();
  paper.beginPath();
  paper.arc(paperX + paperW, y, 10, 0, Math.PI * 2);
  paper.fill();
  paper.restore();

  // Completion rate + Stamp
  y += 58;
  paper.fillStyle = inkMuted;
  paper.font = `700 14px ${fontObj.stack}`;
  paper.fillText('COMPLETION', innerX, y);

  y += 46;
  paper.fillStyle = theme.ink;
  paper.font = `700 52px ${fontObj.stack}`;
  paper.fillText(`${stub.honestyRate}%`, innerX, y);

  paper.save();
  paper.translate(innerX + innerW - 128, y - 22);
  paper.rotate(-0.08);
  paper.strokeStyle = stampInk;
  paper.lineWidth = 4;
  paper.font = `700 19px ${fontObj.stack}`;
  const stampTextW = paper.measureText(stub.stamp).width;
  const boxW = Math.max(146, stampTextW + 34);
  paper.strokeRect(-boxW / 2, -24, boxW, 48);
  paper.fillStyle = stampInk;
  paper.textAlign = 'center';
  paper.textBaseline = 'middle';
  paper.fillText(stub.stamp, 0, 1);
  paper.restore();

  y += 42;
  paper.fillStyle = accent;
  paper.font = `700 14px ${fontObj.stack}`;
  paper.fillText(
    getVerdictLine(stub.claims, stub.sideQuests.length).toUpperCase(),
    innerX,
    y
  );

  y += 30;
  paper.fillStyle = theme.ink;
  paper.font = `500 19px ${fontObj.stack}`;
  for (const nLine of noteLines) {
    paper.fillText(nLine, innerX, y);
    y += 28;
  }

  // Match the on-screen paper wear.
  ctx.save();
  if (theme.paperWear === 'faded') {
    ctx.globalAlpha = 0.94;
    ctx.filter = 'contrast(0.95) saturate(0.88)';
  } else if (theme.paperWear === 'aged') {
    ctx.globalAlpha = 0.96;
    ctx.filter = 'sepia(0.18) contrast(0.97)';
  }
  ctx.drawImage(paperLayer, 0, 0, width, height);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `stub-${stub.dateISO}-${stub.serial.replace('#', '')}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
