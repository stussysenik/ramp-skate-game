<script lang="ts">
  /**
   * BasketballGame.svelte — Ramp Hoops, drawn on a 2D canvas (the right tool for
   * a flat, snappy, pocket arcade shot — no 3D budget, perfect parabolas).
   *
   * It owns: the render loop (rAF → physics → paint), the swipe-to-shoot gesture
   * with a LIVE aim arc (drag the ball, see exactly where it'll go, release to
   * fire — the preview uses the same clamp as the shot, so it never lies), and a
   * keyboard fallback for laptops. Every frame is composed as one Knicks-court
   * picture: court, hoop, ball, arc — never parts placed independently.
   */
  import { onMount } from 'svelte';
  import { hoops, ballTrail } from './store.svelte';
  import { attachGestures } from '../input/gesture';
  import { arcade } from '../shell/arcade.svelte';
  import Hud from './Hud.svelte';

  const AIM_K = 6.0; //  drag-distance → launch speed (slingshot feel)

  let host = $state<HTMLElement>();
  let canvas = $state<HTMLCanvasElement>();
  let ctx: CanvasRenderingContext2D | null = null;
  let dpr = 1;
  let reduceMotion = false;

  // Knicks badge for the backboard — drawn once loaded, skipped gracefully if not.
  let badge: HTMLImageElement | null = null;

  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { arcade.home(); return; }
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      hoops.key(e.key);
    }
  }

  onMount(() => {
    if (!canvas || !host) return;
    ctx = canvas.getContext('2d');
    dpr = Math.min(2, window.devicePixelRatio || 1);
    reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const img = new Image();
    img.onload = () => { badge = img; };
    img.src = `${import.meta.env.BASE_URL}knicks-mark.svg`;

    const ro = new ResizeObserver(() => fit());
    ro.observe(host);
    fit();

    const detach = attachGestures(host, {
      onStart: () => {
        if (hoops.phase === 'ready') { hoops.start(); return false; }
        return !hoops.ball.live; // only aim when a ball is waiting
      },
      onMove: ({ x, y, from }) => {
        if (hoops.phase !== 'playing' || hoops.ball.live) return;
        if (y - from.y < 0) hoops.setAim((x - from.x) * AIM_K, (y - from.y) * AIM_K);
        else hoops.clearAim();
      },
      onSwipe: (s) => { hoops.shoot(s.dx * AIM_K, s.dy * AIM_K); },
      onTap: () => { if (hoops.phase === 'ready') hoops.start(); },
    });

    let last = performance.now();
    let raf = 0;
    const frame = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      hoops.update(dt);
      paint();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => { cancelAnimationFrame(raf); ro.disconnect(); detach(); };
  });

  function fit() {
    if (!host || !canvas) return;
    const w = host.clientWidth;
    const h = host.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    hoops.resize(w, h);
  }

  // ── painting ──────────────────────────────────────────────────────────
  function paint() {
    if (!ctx) return;
    const { W, H } = hoops;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Backdrop is held still — a stable stage the action plays on.
    drawCourt(W, H);

    // The virtual camera moves only the action layer (hoop, ball, arc): a small
    // disciplined lead to keep ball→hoop framed, and a restrained make-cam punch
    // around the rim. No constant pan; nothing moves when nothing's happening.
    ctx.save();
    applyCamera();
    drawHoop();
    if (hoops.aiming && !hoops.ball.live) drawAim();
    drawBall();
    ctx.restore();
  }

  function applyCamera() {
    const c = ctx!;
    // gentle lead toward the midpoint of ball + hoop (capped — discipline)
    const focusX = hoops.ball.live ? (hoops.ball.x + hoops.hoop.x) / 2 : hoops.hoop.x;
    const cap = hoops.W * 0.05;
    const leadX = Math.max(-cap, Math.min(cap, (hoops.W / 2 - focusX) * 0.1));

    // restrained make-cam: a small punch-in around the rim, then it settles
    const punch = reduceMotion ? 0 : hoops.makeCam;
    const zoom = 1 + punch * 0.06;

    // landing/clank shake, real-time, on the action layer only
    let sx = 0, sy = 0;
    const sh = reduceMotion ? 0 : hoops.shake;
    if (sh > 0.001) {
      const k = sh * sh;
      sx = Math.sin(performance.now() * 0.05) * k * 5;
      sy = Math.cos(performance.now() * 0.06) * k * 5;
    }

    c.translate(leadX + sx, sy);
    c.translate(hoops.hoop.x, hoops.hoop.y);
    c.scale(zoom, zoom);
    c.translate(-hoops.hoop.x, -hoops.hoop.y);
  }

  const INK = '#14131a';
  const BLUE = '#1d8fe1';
  const ORANGE = '#f58426';

  function drawCourt(W: number, H: number) {
    const g = ctx!.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a2a4a');
    g.addColorStop(0.55, '#0e3a63');
    g.addColorStop(1, '#06203b');
    ctx!.fillStyle = g;
    ctx!.fillRect(0, 0, W, H);

    // centre-court glow behind the hoop
    const rg = ctx!.createRadialGradient(hoops.hoop.x, hoops.hoop.y, 10, hoops.hoop.x, hoops.hoop.y, H * 0.5);
    rg.addColorStop(0, 'rgba(245,132,38,0.16)');
    rg.addColorStop(1, 'rgba(245,132,38,0)');
    ctx!.fillStyle = rg;
    ctx!.fillRect(0, 0, W, H);

    // hardwood floor band
    ctx!.fillStyle = '#c8842f';
    ctx!.fillRect(0, H - H * 0.06, W, H * 0.06);
    ctx!.strokeStyle = INK;
    ctx!.lineWidth = 3;
    ctx!.beginPath();
    ctx!.moveTo(0, H - H * 0.06);
    ctx!.lineTo(W, H - H * 0.06);
    ctx!.stroke();
  }

  function drawHoop() {
    const { x, y, rimR } = hoops.hoop;
    const boardW = rimR * 2.6;
    const boardH = rimR * 1.9;
    const boardTop = y - rimR * 2.4;

    // backboard
    roundRect(x - boardW / 2, boardTop, boardW, boardH, 10);
    ctx!.fillStyle = '#fffdf7';
    ctx!.fill();
    ctx!.lineWidth = 4; ctx!.strokeStyle = INK; ctx!.stroke();

    // knicks badge or a painted target square
    if (badge) {
      const bs = boardH * 0.62;
      ctx!.drawImage(badge, x - bs / 2, boardTop + boardH * 0.12, bs, bs);
    } else {
      ctx!.strokeStyle = ORANGE; ctx!.lineWidth = 4;
      ctx!.strokeRect(x - rimR * 0.5, boardTop + boardH * 0.28, rimR, rimR * 0.7);
    }

    // net (trapezoid of strands)
    ctx!.strokeStyle = 'rgba(255,253,247,0.85)';
    ctx!.lineWidth = 2;
    const netH = rimR * 1.4;
    for (let i = 0; i <= 6; i++) {
      const tx = x - rimR + (i / 6) * rimR * 2;
      const bx = x - rimR * 0.5 + (i / 6) * rimR;
      ctx!.beginPath(); ctx!.moveTo(tx, y); ctx!.lineTo(bx, y + netH); ctx!.stroke();
    }
    for (let r = 1; r <= 3; r++) {
      const yy = y + (netH * r) / 3.2;
      const w = rimR * (1 - r * 0.16);
      ctx!.beginPath(); ctx!.moveTo(x - w, yy); ctx!.lineTo(x + w, yy); ctx!.stroke();
    }

    // rim (orange ellipse, ink outline) — drawn last so it reads in front
    ctx!.lineWidth = 6; ctx!.strokeStyle = ORANGE;
    ctx!.beginPath(); ctx!.ellipse(x, y, rimR, rimR * 0.34, 0, 0, Math.PI * 2); ctx!.stroke();
    ctx!.lineWidth = 2; ctx!.strokeStyle = INK;
    ctx!.beginPath(); ctx!.ellipse(x, y, rimR, rimR * 0.34, 0, 0, Math.PI * 2); ctx!.stroke();
  }

  function drawAim() {
    // simulate the exact arc the shot will fly and dot it out
    const { ball } = hoops;
    let px = ball.x, py = ball.y;
    let vx = hoops.aim.vx, vy = hoops.aim.vy;
    const g = hoops.g;
    const step = 1 / 60;
    ctx!.fillStyle = 'rgba(255,253,247,0.9)';
    for (let i = 0; i < 60; i++) {
      vy += g * step;
      px += vx * step;
      py += vy * step;
      if (py > hoops.H || px < 0 || px > hoops.W) break;
      if (i % 3 === 0) {
        const rr = 4 * (1 - i / 60);
        ctx!.globalAlpha = 1 - i / 70;
        ctx!.beginPath(); ctx!.arc(px, py, Math.max(1.4, rr), 0, Math.PI * 2); ctx!.fill();
      }
    }
    ctx!.globalAlpha = 1;
  }

  function drawBall() {
    const { x, y, r } = hoops.ball;

    // motion trail while in flight
    if (hoops.ball.live) {
      const tr = hoops.orderedTrail();
      for (let i = 0; i < tr.length; i++) {
        const a = (i / tr.length) * 0.28;
        if (a < 0.02) continue;
        ctx!.globalAlpha = a;
        ctx!.fillStyle = ORANGE;
        ctx!.beginPath(); ctx!.arc(tr[i].x, tr[i].y, r * (0.5 + (i / tr.length) * 0.4), 0, Math.PI * 2); ctx!.fill();
      }
      ctx!.globalAlpha = 1;
    }

    // body
    ctx!.fillStyle = ORANGE;
    ctx!.beginPath(); ctx!.arc(x, y, r, 0, Math.PI * 2); ctx!.fill();
    // highlight
    const hg = ctx!.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    hg.addColorStop(0, 'rgba(255,255,255,0.4)');
    hg.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx!.fillStyle = hg;
    ctx!.beginPath(); ctx!.arc(x, y, r, 0, Math.PI * 2); ctx!.fill();
    // ink outline
    ctx!.lineWidth = Math.max(2, r * 0.07); ctx!.strokeStyle = INK;
    ctx!.beginPath(); ctx!.arc(x, y, r, 0, Math.PI * 2); ctx!.stroke();
    // seams
    ctx!.lineWidth = Math.max(1.5, r * 0.05);
    ctx!.beginPath(); ctx!.moveTo(x, y - r); ctx!.lineTo(x, y + r); ctx!.stroke();
    ctx!.beginPath(); ctx!.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); ctx!.stroke();
    ctx!.beginPath(); ctx!.ellipse(x, y, r * 0.45, r, 0, 0, Math.PI * 2); ctx!.stroke();
  }

  function roundRect(x: number, y: number, w: number, h: number, r: number) {
    ctx!.beginPath();
    ctx!.moveTo(x + r, y);
    ctx!.arcTo(x + w, y, x + w, y + h, r);
    ctx!.arcTo(x + w, y + h, x, y + h, r);
    ctx!.arcTo(x, y + h, x, y, r);
    ctx!.arcTo(x, y, x + w, y, r);
    ctx!.closePath();
  }

  void ballTrail; // keep the import meaningful for tree-shakers
</script>

<svelte:window onkeydown={onKeydown} />

<main class="stage hoops-stage" bind:this={host}>
  <canvas bind:this={canvas}></canvas>
  <div class="overlay">
    <Hud />
    <button class="arcade-back" onclick={() => arcade.home()} aria-label="Back to arcade">‹ arcade</button>
  </div>
</main>
