import { LightSource } from './types';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
}

// HD-2D Dynamic Atmospheric Lighting & Post-FX Engine (Eastward / Yuppie Psycho mood!)
export class LightingEngine {
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private motes: DustMote[] = [];

  constructor(worldW: number, worldH: number) {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = worldW;
    this.lightCanvas.height = worldH;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    for (let i = 0; i < 42; i++) {
      this.motes.push({
        x: Math.random() * worldW,
        y: Math.random() * worldH,
        vx: (Math.random() - 0.5) * 4,
        vy: -1.5 - Math.random() * 3,
        alpha: 0.15 + Math.random() * 0.35,
        size: Math.random() > 0.7 ? 1.5 : 1,
      });
    }
  }

  public updateMotes(dt: number, worldW: number, worldH: number): void {
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 16) {
        m.y = worldH - 16;
        m.x = Math.random() * worldW;
      }
      if (m.x < 8) m.x = worldW - 8;
      if (m.x > worldW - 8) m.x = 8;
    }
  }

  public renderLighting(
    targetCtx: CanvasRenderingContext2D,
    lights: LightSource[],
    playerX: number,
    playerY: number,
    time: number,
    sanity: number,
    crashoutActive: boolean,
    hidingInStall: boolean
  ): void {
    const w = this.lightCanvas.width;
    const h = this.lightCanvas.height;
    const lctx = this.lightCtx;

    // 1. Base ambient shadow tint (cool moody corporate dusk, shifts reddish during Crashout!)
    lctx.globalCompositeOperation = 'source-over';
    if (crashoutActive) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 9);
      lctx.fillStyle = `rgb(${Math.round(90 + pulse * 55)}, 28, 38)`;
    } else if (hidingInStall) {
      lctx.fillStyle = 'rgb(28, 36, 52)';
    } else if (sanity < 30) {
      lctx.fillStyle = 'rgb(62, 48, 66)';
    } else {
      lctx.fillStyle = 'rgb(74, 86, 108)';
    }
    lctx.fillRect(0, 0, w, h);

    // 2. Carve out warm/cool light pools using 'lighter' additive blending on the lightmap
    lctx.globalCompositeOperation = 'lighter';

    const drawPool = (x: number, y: number, radius: number, color: string, alpha: number) => {
      const grad = lctx.createRadialGradient(x, y, 2, x, y, radius);
      grad.addColorStop(0, this.hexToRgba(color, alpha));
      grad.addColorStop(0.55, this.hexToRgba(color, alpha * 0.42));
      grad.addColorStop(1, this.hexToRgba(color, 0));
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(x, y, radius, 0, Math.PI * 2);
      lctx.fill();
    };

    for (const light of lights) {
      let mult = 1;
      if (light.flicker) {
        const wave = Math.sin(time * 19) * Math.sin(time * 7.3);
        mult = wave > 0.78 ? 0.55 : 0.96 + 0.04 * Math.sin(time * 31);
      }
      if (light.blinkSpeed) {
        mult = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * light.blinkSpeed + (light.blinkOffset ?? 0)));
      }
      drawPool(light.x, light.y, light.radius, light.color, light.intensity * mult);
    }

    // Soft player readability halo (like phone glow when hiding in stall or soft ambient fill)
    drawPool(
      playerX,
      playerY - 8,
      hidingInStall ? 46 : 64,
      hidingInStall ? '#72f0ff' : '#d6ebff',
      hidingInStall ? 0.65 : 0.36
    );

    // 3. Multiply lightmap onto the rendered pixel scene for gorgeous HD-2D contrast!
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'multiply';
    targetCtx.drawImage(this.lightCanvas, 0, 0);

    // 4. Subtle additive bloom glow over bright monitors/vending/lamps
    targetCtx.globalCompositeOperation = 'screen';
    for (const light of lights) {
      let mult = 0.22;
      if (light.blinkSpeed) {
        mult = 0.1 + 0.22 * (0.5 + 0.5 * Math.sin(time * light.blinkSpeed + (light.blinkOffset ?? 0)));
      }
      const grad = targetCtx.createRadialGradient(light.x, light.y, 1, light.x, light.y, light.radius * 0.55);
      grad.addColorStop(0, this.hexToRgba(light.color, light.intensity * mult));
      grad.addColorStop(1, this.hexToRgba(light.color, 0));
      targetCtx.fillStyle = grad;
      targetCtx.beginPath();
      targetCtx.arc(light.x, light.y, light.radius * 0.55, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // 5. Floating atmospheric dust motes
    targetCtx.globalCompositeOperation = 'source-over';
    for (const m of this.motes) {
      targetCtx.fillStyle = `rgba(255, 244, 214, ${m.alpha})`;
      targetCtx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
    }

    targetCtx.restore();
  }

  private hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
  }
}
