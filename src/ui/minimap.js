// Custom High-Craft Architectural CAD Site-Plan Minimap (38' × 115' Master Plan)
// Shows color-coded zones, individual EV/Parking bays, Customer Washroom (WC), 12.5 ft Driveway,
// trees, fountain, benches, pergola rafters, stairwell hatching, live player marker & FOV cone
import { PLOT_W_FT, PLOT_D_FT, fromX, fromZ, LAYOUT } from '../scene/config.js';

export class Minimap {
  constructor(canvas, labelEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.labelEl = labelEl;
    // Render crisp high-DPI canvas
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = 196;
    this.h = 316;
    canvas.width = this.w * dpr;
    canvas.height = this.h * dpr;
    canvas.style.width = `${this.w}px`;
    canvas.style.height = `${this.h}px`;
    this.ctx.scale(dpr, dpr);
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  update(playerState) {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const padX = 24;
    const padTop = 14;
    const padBot = 30;
    const mapW = w - padX * 2;
    const mapH = h - padTop - padBot;

    const sx = (u) => padX + (u / PLOT_W_FT) * mapW;
    const sy = (v) => padTop + (1 - v / PLOT_D_FT) * mapH;
    const sw = (uLen) => (uLen / PLOT_W_FT) * mapW;
    const sh = (vLen) => (vLen / PLOT_D_FT) * mapH;

    // Blueprint slate backdrop
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0c1522';
    ctx.fillRect(0, 0, w, h);

    // Subtle CAD grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 0.7;
    for (let x = 0; x < w; x += 14) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 14) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Highway strip at bottom
    ctx.fillStyle = '#202935';
    ctx.fillRect(8, sy(0) + 2, w - 16, padBot - 6);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(10, sy(0) + 13); ctx.lineTo(w - 10, sy(0) + 13); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 7.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NH-44  HIGHWAY  FRONTAGE', w * 0.5, sy(0) + 23);

    // Side dimension ticks
    ctx.fillStyle = 'rgba(245, 185, 98, 0.75)';
    ctx.font = '600 6.5px monospace';
    ctx.textAlign = 'right';
    [0, 33.5, 61, 86, 115].forEach((vt) => {
      ctx.fillText(`${Math.round(vt)}'`, padX - 4, sy(vt) + 2.5);
    });

    if (playerState.onUpper) {
      if (this.labelEl) this.labelEl.textContent = '1F RESTAURANT PLAN';

      // Rear Pergola Terrace (72'-115')
      ctx.fillStyle = '#2e5940';
      ctx.fillRect(sx(0), sy(115), mapW, sh(43));
      ctx.strokeStyle = '#b0895e';
      ctx.lineWidth = 1.2;
      for (let v = 76; v <= 112; v += 4.5) {
        ctx.beginPath(); ctx.moveTo(sx(2), sy(v)); ctx.lineTo(sx(36), sy(v)); ctx.stroke();
      }
      // Outdoor tables dots
      ctx.fillStyle = '#e0b789';
      [[10.2, 82], [27.8, 82], [10.2, 94.5], [27.8, 94.5], [10.2, 106.5], [27.8, 106.5]].forEach(([u, v]) => {
        ctx.fillRect(sx(u) - 5, sy(v) - 3.5, 10, 7);
      });

      // Indoor Dining Hall (8'-72')
      ctx.fillStyle = '#5c4632';
      ctx.fillRect(sx(0), sy(72), mapW, sh(64));
      // Front Balcony (0'-8')
      ctx.fillStyle = '#7a5d41';
      ctx.fillRect(sx(0), sy(8), mapW, sh(8));

      // Restrooms & Kitchen
      const rr = LAYOUT.restroom;
      ctx.fillStyle = '#33526b';
      ctx.fillRect(sx(rr.u0), sy(rr.v1), sw(rr.u1 - rr.u0), sh(rr.v1 - rr.v0));
      const kt = LAYOUT.kitchen;
      ctx.fillStyle = '#4c5763';
      ctx.fillRect(sx(kt.u0), sy(kt.v1), sw(kt.u1 - kt.u0), sh(kt.v1 - kt.v0));
      // Pass-through amber accent line
      ctx.strokeStyle = '#f5b962';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx(kt.u1), sy(51.5)); ctx.lineTo(sx(kt.u1), sy(64.5)); ctx.stroke();

      // Stairwell opening
      const st = LAYOUT.stair;
      ctx.fillStyle = '#141d29';
      ctx.fillRect(sx(st.u0), sy(st.v1), sw(st.u1 - st.u0), sh(st.v1 - st.v0));
      ctx.strokeStyle = '#f5b962';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx(st.u0), sy(st.v1), sw(st.u1 - st.u0), sh(st.v1 - st.v0));

      // Dining table icons
      ctx.fillStyle = '#d97b59';
      [[33.2, 23], [33.2, 33], [33.2, 43], [33.2, 53], [33.2, 63],
       [22, 40], [22, 49.5], [22, 59], [22, 68], [7.2, 13.5], [7.2, 21.5]].forEach(([u, v]) => {
        ctx.fillRect(sx(u) - 4, sy(v) - 2.5, 8, 5);
      });

      // Reception desk L-shape
      ctx.fillStyle = '#f5d287';
      ctx.fillRect(sx(28), sy(14.5), 18, 4);
      ctx.fillRect(sx(33), sy(14.5), 4, 10);

      // Crisp room labels
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 8px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PERGOLA TERRACE', w * 0.5, sy(93.5));
      ctx.fillText('KITCHEN', sx(6.5), sy(59.5));
      ctx.fillText('WC', sx(5.9), sy(41.5));
      ctx.fillText('DINING', sx(26.5), sy(52));
      ctx.fillText('RECEPTION', sx(29.5), sy(11.2));
      ctx.fillText('FRONT BALCONY', w * 0.5, sy(4.0));
      ctx.fillStyle = '#f5b962';
      ctx.font = '700 7px sans-serif';
      ctx.fillText('ST', sx(21), sy(27.5));
    } else {
      if (this.labelEl) this.labelEl.textContent = 'MASTER GROUND PLAN';

      // 1. Open Garden Area (86'-115')
      ctx.fillStyle = '#265c36';
      ctx.fillRect(sx(0), sy(115), mapW, sh(29));
      // Tree canopy circles
      ctx.fillStyle = '#3d8b4f';
      [[3.5, 91], [3.5, 110], [34.5, 110], [34.5, 94], [19, 111.5]].forEach(([u, v]) => {
        ctx.beginPath(); ctx.arc(sx(u), sy(v), 7.2, 0, Math.PI * 2); ctx.fill();
      });
      // Fountain
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath(); ctx.arc(sx(18.5), sy(97.5), 4.5, 0, Math.PI * 2); ctx.fill();
      // Stepping stones path
      ctx.fillStyle = '#d4d0c8';
      for (let v = 88; v <= 106; v += 4) ctx.fillRect(sx(30.2), sy(v), 5.5, 3);
      for (let u = 10; u <= 28; u += 4.2) ctx.fillRect(sx(u), sy(107.2), 3, 5);

      // 2. Customer Parking & Turning Court (61'-86')
      ctx.fillStyle = '#303b4a';
      ctx.fillRect(sx(0), sy(86), mapW, sh(25));
      // 3 Customer Parking Bays (painted boxes + P badges)
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 0.8;
      [1.0, 9.2, 17.4].forEach((u, i) => {
        ctx.strokeRect(sx(u), sy(84), sw(8.0), sh(17));
        ctx.fillStyle = i < 2 ? '#e0535d' : '#ffd43b';
        if (i < 2) {
          this._roundRect(ctx, sx(u + 1.6), sy(81.5), sw(4.8), sh(12), 2);
          ctx.fill();
        } else {
          ctx.font = '700 8px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('P', sx(u + 4.0), sy(75.5) + 3);
        }
      });

      // 3. Car Wash & Detailing Bay (33.5'-61')
      ctx.fillStyle = '#154e6b';
      ctx.fillRect(sx(0), sy(61), sw(25.5), sh(27.5));
      // Detailing / Water Recycling Room
      ctx.fillStyle = '#1d6887';
      ctx.fillRect(sx(0.5), sy(60.8), sw(24.7), sh(7.8));
      // Drainage grate line
      ctx.fillStyle = '#90e0ef';
      ctx.fillRect(sx(4.5), sy(44.2), sw(16.5), 2.5);

      // 4. EV Charging Plaza (0'-33.5')
      ctx.fillStyle = '#154c3f';
      ctx.fillRect(sx(0), sy(33.5), sw(25.5), sh(33.5));
      // 3 EV bays
      ctx.strokeStyle = '#38d9a9';
      ctx.lineWidth = 0.8;
      [0.8, 8.8, 16.8].forEach((u, i) => {
        ctx.strokeRect(sx(u), sy(19), sw(7.8), sh(17.5));
        if (i < 2) {
          ctx.fillStyle = i === 0 ? '#e6eef2' : '#2587a3';
          this._roundRect(ctx, sx(u + 1.6), sy(16.5), sw(4.6), sh(12.2), 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#38d9a9';
          ctx.font = '700 8px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚡', sx(u + 3.9), sy(10.0) + 3);
        }
      });

      // Service rooms: Electrical | Customer Washroom | Stairs
      const er = LAYOUT.elecRoom;
      ctx.fillStyle = '#6b581e';
      ctx.fillRect(sx(er.u0), sy(er.v1), sw(er.u1 - er.u0), sh(er.v1 - er.v0));
      const cw = LAYOUT.custWashroom;
      ctx.fillStyle = '#256fa3';
      ctx.fillRect(sx(cw.u0), sy(cw.v1), sw(cw.u1 - cw.u0), sh(cw.v1 - cw.v0));
      const st = LAYOUT.stair;
      ctx.fillStyle = '#704f29';
      ctx.fillRect(sx(st.u0), sy(st.v1), sw(st.u1 - st.u0), sh(st.v1 - st.v0));

      // 5. WIDE 12.5 ft Driveway Lane (25.5'-38', running seamlessly into Parking!)
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx(25.5), sy(61), sw(12.5), sh(61));
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(sx(31.75), sy(2)); ctx.lineTo(sx(31.75), sy(72)); ctx.stroke();
      ctx.setLineDash([]);

      // Clean Architectural Labels
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.font = '700 7.5px "Segoe UI", sans-serif';
      ctx.fillText('OPEN GARDEN', sx(18.5), sy(102.5));
      ctx.fillStyle = '#ffd43b';
      ctx.fillText('PARKING COURT', sx(13.3), sy(63.8));
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText('CAR WASH', sx(12.8), sy(48.5));
      ctx.font = '700 6.2px "Segoe UI", sans-serif';
      ctx.fillText('DETAIL / RECYCLE', sx(12.8), sy(57));
      ctx.fillStyle = '#fff';
      ctx.fillText('EL', sx(4.4), sy(27.5));
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('WC', sx(12.6), sy(27.5));
      ctx.fillStyle = '#fde68a';
      ctx.fillText('ST', sx(21.0), sy(27.5));
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 7px "Segoe UI", sans-serif';
      ctx.fillText('EV PLAZA', sx(12.8), sy(2.8));

      // Vertical Driveway Label on clean dark pill so dashed line never crosses text
      ctx.save();
      ctx.translate(sx(31.75), sy(34));
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-46, -6, 92, 12);
      ctx.fillStyle = '#fde047';
      ctx.font = '700 6.8px "Segoe UI", sans-serif';
      ctx.fillText('12.5′ DRIVE-IN LANE →', 0, 2.5);
      ctx.restore();
    }

    // Crisp outer plot border
    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(sx(0), sy(PLOT_D_FT), mapW, mapH);

    // Live player marker + FOV facing cone
    const pu = Math.max(-5, Math.min(PLOT_W_FT + 5, fromX(playerState.x)));
    const pv = Math.max(-14, Math.min(PLOT_D_FT + 4, fromZ(playerState.z)));
    const px = sx(pu);
    const py = sy(pv);

    const dirX = -Math.sin(playerState.yaw);
    const dirY = -Math.cos(playerState.yaw);
    const angle = Math.atan2(dirY, dirX);

    ctx.fillStyle = 'rgba(56, 217, 169, 0.36)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 19, angle - 0.5, angle + 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38d9a9';
    ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke();
  }
}
