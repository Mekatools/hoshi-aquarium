export function createSkyEngine(canvas) {
  const ctx = canvas.getContext('2d');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let isDestroyed = false;
  let lastTime = 0;

  // Interactive atmosphere controls
  let windX = -0.22;
  let windY = 1.0;
  let primaryHex = '#5CE1E6';
  let secondaryHex = '#FF6B9D';

  const stars = [];
  const rainDrops = [];
  const lanterns = [];
  const bursts = [];

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function seedAtmosphere() {
    stars.length = 0;
    rainDrops.length = 0;
    lanterns.length = 0;

    const starCount = width < 700 ? 55 : 95;
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.85,
        radius: 0.7 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.4,
        tint: i % 5 === 0 ? 'primary' : i % 7 === 0 ? 'secondary' : 'pearl'
      });
    }

    const dropCount = width < 700 ? 70 : 120;
    for (let i = 0; i < dropCount; i++) {
      const depth = 0.35 + Math.random() * 0.95;
      rainDrops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 14 + depth * 28,
        speed: 380 + depth * 460,
        alpha: 0.14 + depth * 0.34,
        width: 0.7 + depth * 0.9,
        tint: i % 3 === 0 ? 'secondary' : 'primary'
      });
    }

    const lanternCount = width < 700 ? 5 : 8;
    for (let i = 0; i < lanternCount; i++) {
      lanterns.push({
        x: (width / lanternCount) * i + Math.random() * 80,
        y: Math.random() * height,
        radius: 12 + Math.random() * 14,
        riseSpeed: 12 + Math.random() * 16,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 12 + Math.random() * 18,
        tint: i % 2 === 0 ? 'primary' : 'secondary'
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedAtmosphere();

    if (motionQuery.matches) {
      drawFrame(0, 0);
    }
  }

  function drawBackgroundGlow() {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#070B18');
    bgGrad.addColorStop(0.55, '#0D1326');
    bgGrad.addColorStop(1, '#131A36');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const glowA = ctx.createRadialGradient(
      width * 0.24,
      height * 0.22,
      10,
      width * 0.24,
      height * 0.22,
      width * 0.55
    );
    glowA.addColorStop(0, hexToRgba(primaryHex, 0.16));
    glowA.addColorStop(1, 'rgba(13, 19, 38, 0)');
    ctx.fillStyle = glowA;
    ctx.fillRect(0, 0, width, height);

    const glowB = ctx.createRadialGradient(
      width * 0.78,
      height * 0.75,
      10,
      width * 0.78,
      height * 0.75,
      width * 0.55
    );
    glowB.addColorStop(0, hexToRgba(secondaryHex, 0.18));
    glowB.addColorStop(1, 'rgba(13, 19, 38, 0)');
    ctx.fillStyle = glowB;
    ctx.fillRect(0, 0, width, height);
  }

  function drawStars(timeSec) {
    for (const star of stars) {
      const pulse = 0.45 + 0.55 * Math.sin(timeSec * star.speed + star.phase);
      const color =
        star.tint === 'primary'
          ? hexToRgba(primaryHex, pulse)
          : star.tint === 'secondary'
            ? hexToRgba(secondaryHex, pulse)
            : `rgba(242, 245, 255, ${pulse * 0.9})`;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLanterns(dt, timeSec) {
    for (const l of lanterns) {
      if (dt > 0) {
        l.y -= l.riseSpeed * dt;
        l.x += windX * 10 * dt;
        if (l.y < -l.radius * 4) {
          l.y = height + l.radius * 3;
          l.x = Math.random() * width;
        }
      }

      const drawX = l.x + Math.sin(timeSec * 0.9 + l.swayPhase) * l.swayAmp;
      const colorHex = l.tint === 'primary' ? primaryHex : secondaryHex;

      const halo = ctx.createRadialGradient(drawX, l.y, 2, drawX, l.y, l.radius * 2.4);
      halo.addColorStop(0, hexToRgba(colorHex, 0.42));
      halo.addColorStop(0.55, hexToRgba(colorHex, 0.12));
      halo.addColorStop(1, 'rgba(13, 19, 38, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(drawX, l.y, l.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Jellyfish bell dome
      ctx.fillStyle = hexToRgba(colorHex, 0.48);
      ctx.beginPath();
      ctx.arc(drawX, l.y, l.radius * 0.72, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Luminous ribbons
      ctx.strokeStyle = hexToRgba(colorHex, 0.35);
      ctx.lineWidth = 1.1;
      for (let t = -1; t <= 1; t++) {
        ctx.beginPath();
        ctx.moveTo(drawX + t * (l.radius * 0.28), l.y);
        ctx.quadraticCurveTo(
          drawX + t * 8 + Math.sin(timeSec * 2 + l.swayPhase) * 6,
          l.y + l.radius * 0.9,
          drawX + t * 5,
          l.y + l.radius * 1.7
        );
        ctx.stroke();
      }
    }
  }

  function drawRain(dt) {
    const angleSlope = windX * 0.55;
    for (const drop of rainDrops) {
      if (dt > 0) {
        const vy = drop.speed * windY;
        const vx = drop.speed * angleSlope;
        drop.x += vx * dt;
        drop.y += vy * dt;

        if (drop.y > height + drop.len) {
          drop.y = -drop.len;
          drop.x = Math.random() * width;
        }
        if (drop.x < -40) drop.x = width + 20;
        if (drop.x > width + 40) drop.x = -20;
      }

      const colorHex = drop.tint === 'primary' ? primaryHex : secondaryHex;
      const dx = drop.len * angleSlope * 0.65;
      const dy = drop.len;

      const grad = ctx.createLinearGradient(drop.x - dx, drop.y - dy, drop.x, drop.y);
      grad.addColorStop(0, hexToRgba(colorHex, 0));
      grad.addColorStop(1, hexToRgba(colorHex, drop.alpha));

      ctx.strokeStyle = grad;
      ctx.lineWidth = drop.width;
      ctx.beginPath();
      ctx.moveTo(drop.x - dx, drop.y - dy);
      ctx.lineTo(drop.x, drop.y);
      ctx.stroke();
    }
  }

  function drawBursts(dt) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life += dt;
      const progress = b.life / b.duration;
      if (progress >= 1) {
        bursts.splice(i, 1);
        continue;
      }
      const radius = 16 + progress * b.maxRadius;
      const alpha = (1 - progress) * 0.55;
      ctx.strokeStyle = hexToRgba(b.color, alpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawFrame(dt, timeSec) {
    drawBackgroundGlow();
    drawStars(timeSec);
    drawLanterns(dt, timeSec);
    drawRain(dt);
    drawBursts(dt);
  }

  function tick(now) {
    if (isDestroyed || document.hidden || motionQuery.matches) {
      rafId = null;
      return;
    }

    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    drawFrame(dt, now / 1000);
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (isDestroyed || rafId !== null || document.hidden || motionQuery.matches) return;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function handleVisibility() {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  }

  function handlePageHide() {
    stopLoop();
  }

  function handlePageShow() {
    startLoop();
  }

  function handleMotionChange() {
    if (motionQuery.matches) {
      stopLoop();
      drawFrame(0, 0);
    } else {
      startLoop();
    }
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', handlePageHide);
  window.addEventListener('pageshow', handlePageShow);
  motionQuery.addEventListener('change', handleMotionChange);

  resize();
  startLoop();

  return {
    setWind(nx, ny) {
      windX = Math.max(-1.2, Math.min(1.2, nx));
      windY = Math.max(0.45, Math.min(1.75, ny));
      if (motionQuery.matches) drawFrame(0, 0);
    },
    setPalette(primary, secondary) {
      primaryHex = primary || '#5CE1E6';
      secondaryHex = secondary || '#FF6B9D';
      if (motionQuery.matches) drawFrame(0, 0);
    },
    triggerStarburst(x, y, color = primaryHex) {
      if (motionQuery.matches) return;
      bursts.push({
        x: x ?? width * 0.5,
        y: y ?? height * 0.45,
        life: 0,
        duration: 0.85,
        maxRadius: 140,
        color
      });
    },
    destroy() {
      isDestroyed = true;
      stopLoop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      motionQuery.removeEventListener('change', handleMotionChange);
    }
  };
}
