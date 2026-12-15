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
  const points = Array.from({ length: 24 }, () => ({ x: -100, y: -100 }));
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
    window.dispatchEvent(new CustomEvent("portfolio:snake-leave"));
    requestDraw();
  }

  function drawHead(now) {
    const forwardX = Math.cos(angle);
    const forwardY = Math.sin(angle);
    const centerX = target.x - forwardX * 22;
    const centerY = target.y - forwardY * 22;
    context.save();
    context.beginPath();
    context.translate(centerX, centerY);
    context.rotate(angle);
    const headGradient = context.createRadialGradient(-9, -11, 1, 0, 0, 30);
    headGradient.addColorStop(0, "#fff1d9");
    headGradient.addColorStop(.3, "#ffd0a1");
    headGradient.addColorStop(.66, "#f39a98");
    headGradient.addColorStop(1, "#bd4f73");
    context.shadowColor = "rgba(255, 120, 151, .48)";
    context.shadowBlur = 16;
    context.ellipse(-1, 0, 27, 22, 0, 0, Math.PI * 2);
    context.fillStyle = headGradient;
    context.fill();
    context.lineWidth = 1.4;
    context.strokeStyle = "rgba(255, 225, 203, .9)";
    context.stroke();

    const snoutGradient = context.createRadialGradient(12, -6, 1, 16, 1, 17);
    snoutGradient.addColorStop(0, "#ffe8c8");
    snoutGradient.addColorStop(.55, "#ffc2a0");
    snoutGradient.addColorStop(1, "#e67b87");
    context.beginPath();
    context.ellipse(14, 1, 15, 12, 0, 0, Math.PI * 2);
    context.fillStyle = snoutGradient;
    context.fill();
    context.strokeStyle = "rgba(255, 225, 205, .54)";
    context.lineWidth = .8;
    context.stroke();

    for (const [spotX, spotY, radius] of [
      [-17, -11, 3.1], [-9, -16, 2.5], [-5, -12, 1.8], [-17, 0, 2]
    ]) {
      const spotGradient = context.createRadialGradient(
        spotX - radius * .35,
        spotY - radius * .4,
        .2,
        spotX,
        spotY,
        radius
      );
      spotGradient.addColorStop(0, "rgba(255, 223, 201, .9)");
      spotGradient.addColorStop(1, "rgba(225, 92, 130, .76)");
      context.beginPath();
      context.arc(spotX, spotY, radius, 0, Math.PI * 2);
      context.fillStyle = spotGradient;
      context.fill();
    }

    for (const side of [-1, 1]) {
      const eyeX = 2;
      const eyeY = side * 9;
      context.shadowColor = "rgba(76, 30, 45, .26)";
      context.shadowBlur = 3;
      context.shadowOffsetY = 1;
      context.beginPath();
      context.ellipse(eyeX, eyeY, 8.8, 9.8, 0, 0, Math.PI * 2);
      context.fillStyle = "#fff8ed";
      context.fill();
      context.shadowBlur = 0;
      context.shadowOffsetY = 0;
      context.beginPath();
      context.ellipse(eyeX + .7, eyeY, 6.8, 8, 0, 0, Math.PI * 2);
      context.fillStyle = "#f39a38";
      context.fill();
      context.beginPath();
      context.ellipse(eyeX + 1, eyeY, 4.2, 6.4, 0, 0, Math.PI * 2);
      context.fillStyle = "#24161a";
      context.fill();
      context.beginPath();
      context.ellipse(eyeX + 2.3, eyeY - 2.8, 2.2, 2.7, -.25, 0, Math.PI * 2);
      context.fillStyle = "#fffefa";
      context.fill();
      context.beginPath();
      context.arc(eyeX - 1.4, eyeY + 3.5, .85, 0, Math.PI * 2);
      context.fillStyle = "rgba(255,255,255,.86)";
      context.fill();
    }

    context.beginPath();
    context.ellipse(24, -2.7, 1.15, 1.9, 0, 0, Math.PI * 2);
    context.ellipse(24, 2.7, 1.15, 1.9, 0, 0, Math.PI * 2);
    context.fillStyle = "#9e4355";
    context.fill();
    context.beginPath();
    context.moveTo(11, 9);
    context.quadraticCurveTo(17, 15, 23, 8);
    context.strokeStyle = "#914751";
    context.lineWidth = 1.4;
    context.lineCap = "round";
    context.stroke();
    context.beginPath();
    context.arc(27, 0, 1.2, 0, Math.PI * 2);
    context.fillStyle = "#fff0ce";
    context.fill();
    context.restore();

    const pulseAge = now - clickTime;
    if (pulseAge >= 0 && pulseAge < 360) {
      const progress = pulseAge / 360;
      context.beginPath();
      context.arc(target.x, target.y, 8 + progress * 18, 0, Math.PI * 2);
      context.strokeStyle = `rgba(255, 168, 151, ${.55 * (1 - progress)})`;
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
      const wave = Math.sin(now * .008 - index * .72) * (index / points.length) * 3.6;
      return {
        x: point.x - (tangentY / length) * wave,
        y: point.y + (tangentX / length) * wave
      };
    });

    window.dispatchEvent(new CustomEvent("portfolio:snake-frame", {
      detail: {
        points: [
          { x: target.x - Math.cos(angle) * 22, y: target.y - Math.sin(angle) * 22 },
          ...renderedPoints
        ]
      }
    }));

    context.lineCap = "round";
    context.lineJoin = "round";
    for (let index = 0; index < renderedPoints.length - 1; index += 1) {
      const start = renderedPoints[index];
      const end = renderedPoints[index + 1];
      const taper = 1 - index / renderedPoints.length;
      const segmentX = end.x - start.x;
      const segmentY = end.y - start.y;
      const segmentLength = Math.hypot(segmentX, segmentY) || 1;
      const normalX = -segmentY / segmentLength;
      const normalY = segmentX / segmentLength;
      const bodyWidth = 3 + taper * 16;
      const bodyGradient = context.createLinearGradient(
        start.x - normalX * bodyWidth / 2,
        start.y - normalY * bodyWidth / 2,
        start.x + normalX * bodyWidth / 2,
        start.y + normalY * bodyWidth / 2
      );
      bodyGradient.addColorStop(0, "#ffe1bf");
      bodyGradient.addColorStop(.2, "#ffbd91");
      bodyGradient.addColorStop(.48, "#ee8087");
      bodyGradient.addColorStop(.76, "#ce5377");
      bodyGradient.addColorStop(1, "#813252");

      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.lineWidth = bodyWidth + 1.2;
      context.strokeStyle = "rgba(112, 42, 69, .72)";
      context.shadowColor = "rgba(104, 35, 58, .42)";
      context.shadowBlur = 5;
      context.shadowOffsetY = 2;
      context.stroke();

      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.lineWidth = bodyWidth;
      context.strokeStyle = bodyGradient;
      context.shadowBlur = 0;
      context.shadowOffsetY = 2;
      context.stroke();

      context.beginPath();
      context.moveTo(start.x + normalX * bodyWidth * .2, start.y + normalY * bodyWidth * .2);
      context.lineTo(end.x + normalX * bodyWidth * .2, end.y + normalY * bodyWidth * .2);
      context.lineWidth = Math.max(.7, bodyWidth * .38);
      context.strokeStyle = "#f8d6b7";
      context.shadowBlur = 2;
      context.shadowOffsetY = 0;
      context.stroke();

      context.beginPath();
      context.moveTo(start.x - normalX * bodyWidth * .3, start.y - normalY * bodyWidth * .3);
      context.lineTo(end.x - normalX * bodyWidth * .3, end.y - normalY * bodyWidth * .3);
      context.lineWidth = Math.max(.5, bodyWidth * .13);
      context.strokeStyle = "rgba(255, 237, 220, .78)";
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
      context.ellipse(0, -4, 2.4, 1.3, 0, 0, Math.PI * 2);
      context.fillStyle = "rgba(255, 218, 198, .78)";
      context.fill();
      context.beginPath();
      context.ellipse(0, -4, 2.4, 1.3, 0, 0, Math.PI * 2);
      context.strokeStyle = "rgba(159, 63, 83, .48)";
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
