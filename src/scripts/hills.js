(() => {
  const canvas = document.getElementById('art');
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const height = 176, radius = 5.5;
  const layers = [
    [62, 30, .010, .3, .20],
    [86, 26, .013, 2.1, .32],
    [112, 24, .012, 4.4, .5],
    [140, 20, .0135, 1.2, .95],
  ];
  function hill(i, x) {
    const [b, a, f, p] = layers[i];
    return b - a * (.62 * Math.sin(x*f+p) + .3 * Math.sin(x*f*2.3+p*3) + .13 * Math.sin(x*f*5.1+p*7));
  }
  const ground = x => hill(3, x) - radius;
  let x = 120, y = -10, vx = 60, vy = 0, airborne = true;
  let target = null, offset = 0, hop = 0;
  let scale = 1, width = 0, visible = true, last = 0, frame = 0;
  const clamp = value => Math.max(radius, Math.min(width - radius, value));

  function schedule() {
    if (!frame && visible && width) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const w = canvas.clientWidth;
    if (!w) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    scale = w / 640;
    if (scale < .7) scale = Math.min(1, canvas.clientHeight / height);
    width = w / scale;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
    if (target !== null) target = clamp(target);
    // Resizing clears the bitmap. Repaint immediately, even before the first frame.
    if (frame) cancelAnimationFrame(frame);
    last = 0;
    draw(performance.now());
  }

  function update(dt, now) {
    if (reduced.matches) {
      // No idle rolling or parallax. Follow input directly, with a small tap response.
      offset = 0;
      x = target ?? width * .62;
      const progress = Math.min(1, (now - hop) / 260);
      y = ground(x) - (hop ? 12 * Math.sin(Math.PI * Math.max(0, progress)) : 0);
      if (progress >= 1) hop = 0;
      vx = vy = 0;
      airborne = false;
      return;
    }

    offset += ((target === null ? 0 : target / width - .5) - offset) * Math.min(1, dt * 4);
    if (target !== null) vx += Math.max(-1, Math.min(1, (target - x) / 60)) * 230 * dt;
    else vx += Math.sin(now / 2600) * 70 * dt;
    if (!airborne) vx += (ground(x+1) - ground(x-1)) / 2 * 330 * dt;
    vx *= 1 - .55 * dt;
    x += vx * dt;
    if (x < radius || x > width - radius) {
      x = clamp(x);
      vx *= -.7;
    }
    if (airborne) {
      vy += 520 * dt;
      y += vy * dt;
      if (y >= ground(x)) {
        y = ground(x);
        if (vy > 70) vy *= -.55;
        else { vy = 0; airborne = false; }
      }
    } else y = ground(x);
  }

  function draw(now) {
    frame = 0;
    const dt = last ? Math.min(.04, (now - last) / 1000) : 0;
    last = now;
    update(dt, now);
    ctx.clearRect(0, 0, width, height + 2);
    for (let i = 0; i < layers.length; i++) {
      const shift = -offset * [4, 9, 16, 0][i];
      ctx.beginPath();
      for (let u = -4; u <= width + 4; u += 3) ctx.lineTo(u, hill(i, u + shift));
      ctx.lineTo(width + 6, height + 4);
      ctx.lineTo(-6, height + 4);
      ctx.closePath();
      ctx.fillStyle = '#0b0b0a';
      ctx.fill();
      ctx.beginPath();
      for (let u = 0; u <= width; u += 2) ctx.lineTo(u, hill(i, u + shift));
      ctx.strokeStyle = `rgba(232,230,225,${layers[i][4] * .85})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = '#c78a5c';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 7);
    ctx.fill();
    if (!reduced.matches || hop) schedule();
  }

  function aim(point) {
    target = clamp((point.clientX - canvas.getBoundingClientRect().left) / scale);
    schedule();
  }

  function bounce() {
    if (reduced.matches) hop = performance.now();
    else {
      // Even an early or repeated tap should keep the ball on screen.
      if (y < radius) y = ground(x);
      vy = -Math.min(265, Math.sqrt(2 * 520 * (y - radius)));
      airborne = true;
      if (target !== null && (target - x) * vx < 0) vx = 0;
    }
    schedule();
  }

  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'pointer';
  if ('PointerEvent' in window) {
    canvas.addEventListener('pointermove', aim);
    canvas.addEventListener('pointerleave', event => {
      // Touch and pen send pointerleave on lift. Keep their last target.
      if (event.pointerType === 'mouse' && !reduced.matches) target = null;
    });
    canvas.addEventListener('pointercancel', () => { target = null; });
  } else {
    canvas.addEventListener('mousemove', aim);
    canvas.addEventListener('mouseleave', () => { if (!reduced.matches) target = null; });
    canvas.addEventListener('touchmove', event => aim(event.touches[0]), { passive: true });
  }
  canvas.addEventListener('click', event => {
    if (event.detail || event.clientX || event.clientY) aim(event);
    bounce();
  });
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') bounce();
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      target = clamp((target ?? x) + (event.key === 'ArrowLeft' ? -1 : 1) * width / 10);
      schedule();
    } else return;
    event.preventDefault();
  });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      schedule();
    }).observe(canvas);
  }
  if (reduced.addEventListener) reduced.addEventListener('change', schedule);
  else reduced.addListener(schedule);
  resize();
})();
