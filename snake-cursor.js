(() => {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reducedMotion) return;

  const canvas = document.createElement("canvas");
  canvas.className = "snake-cursor-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) return;

  const root = document.documentElement;
  const spacing = 7.5;
  const points = Array.from({ length: 19 }, () => ({ x: -100, y: -100 }));
  const target = { x: -100, y: -100 };
  let angle = -Math.PI / 2;
  let initialized = false;
  let active = false;
  let frame = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let clickTime = -Infinity;

  document.body.append(canvas);

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  function followPointer(event) {
    if (event.pointerType === "touch") return;
    const pointerTarget = event.target instanceof Element ? event.target : null;
    const dx = event.clientX - target.x;
    const dy = event.clientY - target.y;
    if (Math.hypot(dx, dy) > 1) angle = Math.atan2(dy, dx);

    target.x = event.clientX;
    target.y = event.clientY;
    active = true;
    canvas.classList.add("is-visible");
    canvas.classList.toggle(
      "is-text-entry",
      Boolean(pointerTarget?.closest("input, textarea, [contenteditable='true']"))
    );
    root.classList.add("snake-cursor-enabled");

    if (!initialized) {
      points.forEach((point, index) => {
        const distance = 18 + spacing * index;
        point.x = target.x - Math.cos(angle) * distance;
        point.y = target.y - Math.sin(angle) * distance;
      });
      initialized = true;
    }

    requestDraw();
  }

  function leavePage() {
    active = false;
    canvas.classList.remove("is-visible", "is-text-entry");
    root.classList.remove("snake-cursor-enabled");
    requestDraw();
  }

  function drawHead(now) {
    const forwardX = Math.cos(angle);
    const forwardY = Math.sin(angle);
    const centerX = target.x - forwardX * 20;
    const centerY = target.y - forwardY * 20;
    context.save();
    context.beginPath();
    context.translate(centerX, centerY);
    context.rotate(angle);
    const headGradient = context.createRadialGradient(-7, -9, 1, 0, 0, 25);
    headGradient.addColorStop(0, "#fff3d8");
    headGradient.addColorStop(.32, "#ffc995");
    headGradient.addColorStop(.72, "#f18c91");
    headGradient.addColorStop(1, "#c95076");
    context.shadowColor = "rgba(255, 120, 151, .48)";
    context.shadowBlur = 13;
    context.ellipse(0, 0, 23, 19, 0, 0, Math.PI * 2);
    context.fillStyle = headGradient;
    context.fill();
    context.lineWidth = 1.2;
    context.strokeStyle = "rgba(255, 226, 205, .88)";
    context.stroke();

    context.beginPath();
    context.ellipse(-11, -2, 3.2, 2.3, -.35, 0, Math.PI * 2);
    context.ellipse(-8, -11, 2.2, 1.6, .25, 0, Math.PI * 2);
    context.fillStyle = "rgba(232, 99, 130, .72)";
    context.fill();
    context.beginPath();
    context.ellipse(-12, -3, 1.1, .7, -.35, 0, Math.PI * 2);
    context.fillStyle = "rgba(255, 232, 215, .72)";
    context.fill();

    for (const side of [-1, 1]) {
      const eyeX = 1.5;
      const eyeY = side * 8;
      context.beginPath();
      context.ellipse(eyeX, eyeY, 7.4, 8.3, 0, 0, Math.PI * 2);
      context.fillStyle = "#fff4e8";
      context.fill();
      context.beginPath();
      context.ellipse(eyeX + 1, eyeY, 5.2, 6.3, 0, 0, Math.PI * 2);
      context.fillStyle = "#f4a443";
      context.fill();
      context.beginPath();
      context.ellipse(eyeX + 1.5, eyeY, 3.5, 5.2, 0, 0, Math.PI * 2);
      context.fillStyle = "#26191b";
      context.fill();
      context.beginPath();
      context.ellipse(eyeX + 2.6, eyeY - 2.1, 1.7, 2.1, -.25, 0, Math.PI * 2);
      context.fillStyle = "#fffdf8";
      context.fill();
      context.beginPath();
      context.arc(eyeX - 1, eyeY + 2.8, .7, 0, Math.PI * 2);
      context.fillStyle = "rgba(255,255,255,.75)";
      context.fill();
    }

    context.beginPath();
    context.ellipse(18, -2, 1.2, 2, 0, 0, Math.PI * 2);
    context.ellipse(18, 3, 1.2, 2, 0, 0, Math.PI * 2);
    context.fillStyle = "#9e4154";
    context.fill();
    context.beginPath();
    context.moveTo(9, 9);
    context.quadraticCurveTo(14, 14, 19, 8);
    context.strokeStyle = "#8d4551";
    context.lineWidth = 1.2;
    context.lineCap = "round";
    context.stroke();
    context.beginPath();
    context.arc(20, 0, 1.5, 0, Math.PI * 2);
    context.fillStyle = "#fff0ce";
    context.fill();
    context.restore();

    const pulseAge = now - clickTime;
    if (pulseAge >= 0 && pulseAge < 360) {
      const progress = pulseAge / 360;
      context.beginPath();
      context.arc(target.x, target.y, 8 + progress * 18, 0, Math.PI * 2);
      context.strokeStyle = `rgba(255, 168, 130, ${.55 * (1 - progress)})`;
      context.lineWidth = 1.5;
      context.stroke();
    }
  }

  function draw(now) {
    frame = 0;
    context.clearRect(0, 0, width, height);
    if (!active || document.hidden) return;

    points[0].x = target.x - Math.cos(angle) * 18;
    points[0].y = target.y - Math.sin(angle) * 18;
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const point = points[index];
      const dx = previous.x - point.x;
      const dy = previous.y - point.y;
      const distance = Math.hypot(dx, dy) || 1;
      const correction = (distance - spacing) * .42;
      point.x += (dx / distance) * correction;
      point.y += (dy / distance) * correction;
    }

    const renderedPoints = points.map((point, index) => {
      if (index === 0) return point;
      const previous = points[Math.max(0, index - 1)];
      const next = points[Math.min(points.length - 1, index + 1)];
      const tangentX = previous.x - next.x;
      const tangentY = previous.y - next.y;
      const length = Math.hypot(tangentX, tangentY) || 1;
      const wave = Math.sin(now * .008 - index * .72) * (index / points.length) * 2.2;
      return {
        x: point.x - (tangentY / length) * wave,
        y: point.y + (tangentX / length) * wave
      };
    });

    const bodyGradient = context.createLinearGradient(
      target.x - 8,
      target.y - 8,
      target.x + 8,
      target.y + 8
    );
    bodyGradient.addColorStop(0, "#ffe4c1");
    bodyGradient.addColorStop(.2, "#ffad80");
    bodyGradient.addColorStop(.5, "#f47782");
    bodyGradient.addColorStop(.78, "#ca4d73");
    bodyGradient.addColorStop(1, "#753354");
    const bellyGradient = context.createLinearGradient(
      target.x - 5,
      target.y - 5,
      target.x + 5,
      target.y + 5
    );
    bellyGradient.addColorStop(0, "#fff6df");
    bellyGradient.addColorStop(.55, "#f8d9bd");
    bellyGradient.addColorStop(1, "#d99b88");

    context.lineCap = "round";
    context.lineJoin = "round";
    for (let index = 0; index < renderedPoints.length - 1; index += 1) {
      const start = renderedPoints[index];
      const end = renderedPoints[index + 1];
      const taper = 1 - index / renderedPoints.length;
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.lineWidth = 3 + taper * 13;
      context.strokeStyle = bodyGradient;
      context.shadowColor = "rgba(104, 35, 58, .42)";
      context.shadowBlur = 5;
      context.shadowOffsetY = 2;
      context.stroke();

      context.beginPath();
      const segmentX = end.x - start.x;
      const segmentY = end.y - start.y;
      const segmentLength = Math.hypot(segmentX, segmentY) || 1;
      const normalX = -segmentY / segmentLength;
      const normalY = segmentX / segmentLength;
      context.moveTo(start.x + normalX * 3.1, start.y + normalY * 3.1);
      context.lineTo(end.x + normalX * 3.1, end.y + normalY * 3.1);
      context.lineWidth = Math.max(.8, taper * 4.8);
      context.strokeStyle = bellyGradient;
      context.shadowBlur = 2;
      context.shadowOffsetY = 0;
      context.stroke();

      context.beginPath();
      context.moveTo(start.x - normalX * 4.6, start.y - normalY * 4.6);
      context.lineTo(end.x - normalX * 4.6, end.y - normalY * 4.6);
      context.lineWidth = Math.max(.6, taper * 2);
      context.strokeStyle = "rgba(255, 227, 216, .62)";
      context.stroke();
    }

    for (let index = 3; index < renderedPoints.length - 2; index += 4) {
      const point = renderedPoints[index];
      const next = renderedPoints[index + 1];
      const segmentAngle = Math.atan2(next.y - point.y, next.x - point.x);
      context.save();
      context.translate(point.x, point.y);
      context.rotate(segmentAngle);
      context.beginPath();
      context.ellipse(0, -2.7, 2.2, 1.35, 0, 0, Math.PI * 2);
      context.fillStyle = "rgba(255, 214, 193, .72)";
      context.fill();
      context.beginPath();
      context.ellipse(0, -2.7, 2.2, 1.35, 0, 0, Math.PI * 2);
      context.strokeStyle = "rgba(159, 63, 83, .4)";
      context.lineWidth = .55;
      context.stroke();
      context.beginPath();
      context.moveTo(0, 2);
      context.lineTo(0, 5.4);
      context.strokeStyle = "rgba(169, 96, 91, .52)";
      context.lineWidth = .7;
      context.stroke();
      context.restore();
    }

    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
    drawHead(now);
    frame = window.requestAnimationFrame(draw);
  }

  document.addEventListener("pointermove", followPointer, { passive: true });
  document.addEventListener("pointerdown", () => {
    clickTime = performance.now();
    requestDraw();
  }, { passive: true });
  document.addEventListener("pointerleave", leavePage);
  window.addEventListener("blur", leavePage);
  window.addEventListener("focus", requestDraw);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && active) requestDraw();
  });
  resize();
})();
