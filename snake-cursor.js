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
        point.x = target.x - Math.cos(angle) * spacing * index;
        point.y = target.y - Math.sin(angle) * spacing * index;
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
    const sideX = -forwardY;
    const sideY = forwardX;
    const baseX = target.x - forwardX * 13;
    const baseY = target.y - forwardY * 13;

    const headGradient = context.createRadialGradient(
      baseX - sideX * 3,
      baseY - sideY * 3,
      1,
      baseX,
      baseY,
      15
    );
    headGradient.addColorStop(0, "#c8ffd9");
    headGradient.addColorStop(.28, "#45ef8e");
    headGradient.addColorStop(.7, "#0b8548");
    headGradient.addColorStop(1, "#063820");

    context.save();
    context.shadowColor = "rgba(25, 255, 145, .55)";
    context.shadowBlur = 12;
    context.beginPath();
    context.moveTo(target.x, target.y);
    context.quadraticCurveTo(
      baseX + forwardX * 3 + sideX * 7,
      baseY + forwardY * 3 + sideY * 7,
      baseX - forwardX * 6 + sideX * 5,
      baseY - forwardY * 6 + sideY * 5
    );
    context.lineTo(baseX - forwardX * 8, baseY - forwardY * 8);
    context.quadraticCurveTo(
      baseX + forwardX * 3 - sideX * 7,
      baseY + forwardY * 3 - sideY * 7,
      target.x,
      target.y
    );
    context.fillStyle = headGradient;
    context.fill();
    context.lineWidth = 1;
    context.strokeStyle = "rgba(210, 255, 226, .8)";
    context.stroke();
    context.restore();

    for (const side of [-1, 1]) {
      const eyeX = target.x - forwardX * 7 + sideX * side * 4.2;
      const eyeY = target.y - forwardY * 7 + sideY * side * 4.2;
      context.beginPath();
      context.arc(eyeX, eyeY, 1.7, 0, Math.PI * 2);
      context.fillStyle = "#06170e";
      context.fill();
      context.beginPath();
      context.arc(eyeX - .45, eyeY - .55, .55, 0, Math.PI * 2);
      context.fillStyle = "#f4fff8";
      context.fill();
    }

    const pulseAge = now - clickTime;
    if (pulseAge >= 0 && pulseAge < 360) {
      const progress = pulseAge / 360;
      context.beginPath();
      context.arc(target.x, target.y, 7 + progress * 18, 0, Math.PI * 2);
      context.strokeStyle = `rgba(70, 255, 170, ${.55 * (1 - progress)})`;
      context.lineWidth = 1.5;
      context.stroke();
    }
  }

  function draw(now) {
    frame = 0;
    context.clearRect(0, 0, width, height);
    if (!active || document.hidden) return;

    points[0].x = target.x;
    points[0].y = target.y;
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
    bodyGradient.addColorStop(0, "#caffdc");
    bodyGradient.addColorStop(.2, "#55ee91");
    bodyGradient.addColorStop(.55, "#138a50");
    bodyGradient.addColorStop(1, "#032e20");

    context.lineCap = "round";
    context.lineJoin = "round";
    for (let index = 1; index < renderedPoints.length - 1; index += 1) {
      const start = renderedPoints[index];
      const end = renderedPoints[index + 1];
      const taper = 1 - index / renderedPoints.length;
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.lineWidth = 2 + taper * 9;
      context.strokeStyle = bodyGradient;
      context.shadowColor = "rgba(0, 0, 0, .48)";
      context.shadowBlur = 5;
      context.shadowOffsetY = 2;
      context.stroke();

      context.beginPath();
      context.moveTo(start.x - 1.3, start.y - 1.3);
      context.lineTo(end.x - 1.3, end.y - 1.3);
      context.lineWidth = Math.max(.7, taper * 1.7);
      context.strokeStyle = "rgba(220, 255, 230, .7)";
      context.shadowBlur = 2;
      context.shadowOffsetY = 0;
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
      context.ellipse(0, 0, 3.3, 1.1, 0, 0, Math.PI * 2);
      context.fillStyle = "rgba(220, 255, 230, .45)";
      context.fill();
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
