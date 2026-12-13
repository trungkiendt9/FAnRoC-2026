import * as THREE from 'three';

export function createArenaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Base competition mat dark slate
  ctx.fillStyle = '#111927';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle turf/mat grid weave
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let x = 0; x <= canvas.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Red zone tint (Left half: x < 1024)
  const redGrad = ctx.createLinearGradient(0, 0, 1024, 0);
  redGrad.addColorStop(0, 'rgba(220, 38, 38, 0.22)');
  redGrad.addColorStop(1, 'rgba(220, 38, 38, 0.05)');
  ctx.fillStyle = redGrad;
  ctx.fillRect(48, 48, 976, 928);

  // Blue zone tint (Right half: x > 1024)
  const blueGrad = ctx.createLinearGradient(1024, 0, 2048, 0);
  blueGrad.addColorStop(0, 'rgba(37, 99, 235, 0.05)');
  blueGrad.addColorStop(1, 'rgba(37, 99, 235, 0.22)');
  ctx.fillStyle = blueGrad;
  ctx.fillRect(1024, 48, 976, 928);

  // Outer boundary lines
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 10;
  ctx.strokeRect(48, 48, 1952, 928);

  // Center line (Offside line - Điều 22)
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(1024, 48);
  ctx.lineTo(1024, 976);
  ctx.stroke();

  // Center circle
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(1024, 512, 165, 0, Math.PI * 2);
  ctx.stroke();

  // Center emblem text
  ctx.save();
  ctx.translate(1024, 512);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
  ctx.beginPath();
  ctx.arc(0, 0, 148, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FANROC 2026', 0, -18);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('DRONE SOCCER', 0, 26);
  ctx.restore();

  // Goal penalty zones (Red left, Blue right)
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
  ctx.lineWidth = 7;
  ctx.strokeRect(48, 262, 260, 500);

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.75)';
  ctx.strokeRect(1740, 262, 260, 500);

  // Zone Labels
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(248, 113, 113, 0.7)';
  ctx.fillText('RED ZONE', 520, 110);
  ctx.fillStyle = 'rgba(96, 165, 250, 0.7)';
  ctx.fillText('BLUE ZONE', 1528, 110);

  // Start markers (Striker, Keeper, Sweeper) matching Hình 1
  const drawStartPad = (x: number, y: number, label: string, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 58);
  };

  drawStartPad(790, 512, 'STRIKER', '#f87171');
  drawStartPad(420, 280, 'SWEEPER', '#fca5a5');
  drawStartPad(220, 512, 'KEEPER', '#ef4444');

  drawStartPad(1258, 512, 'STRIKER', '#60a5fa');
  drawStartPad(1628, 744, 'SWEEPER', '#93c5fd');
  drawStartPad(1828, 512, 'KEEPER', '#3b82f6');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoleBadgeTexture(roleLabel: string, teamHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 96);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(12, 16, 232, 64, 14);
  ctx.fill();

  ctx.strokeStyle = teamHex;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roleLabel, 128, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGoalSignTexture(text: string, sub: string, colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = colorHex;
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 72);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(sub, 256, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
