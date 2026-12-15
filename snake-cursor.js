(() => {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const autonomous = !finePointer || reducedMotion;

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
  let lastDrawTime = 0;
  let faceImage = null;
  let faceObjectUrl = "";
  let faceRequest = 0;
  const minimumFrame = coarsePointer && !reducedMotion ? 1000 / 30 : 0;

  document.body.append(canvas);

  const faceTools = document.createElement("div");
  faceTools.className = "snake-face-tools";
  faceTools.setAttribute("role", "group");
  faceTools.setAttribute("aria-label", "Snake head face controls");

  const faceFileInput = document.createElement("input");
  faceFileInput.type = "file";
  faceFileInput.accept = "image/*";
  faceFileInput.hidden = true;
  faceFileInput.setAttribute("aria-label", "Choose an image for the snake's head");

  const addFaceButton = document.createElement("button");
  addFaceButton.type = "button";
  addFaceButton.textContent = "Add face";
  addFaceButton.setAttribute("aria-label", "Add or change the snake's face");

  const removeFaceButton = document.createElement("button");
  removeFaceButton.type = "button";
  removeFaceButton.textContent = "Remove";
  removeFaceButton.hidden = true;
  removeFaceButton.setAttribute("aria-label", "Remove the custom snake face");

  const faceStatus = document.createElement("span");
  faceStatus.className = "snake-face-status";
  faceStatus.setAttribute("role", "status");
  faceStatus.setAttribute("aria-live", "polite");

  faceTools.append(faceFileInput, addFaceButton, removeFaceButton, faceStatus);
  document.body.append(faceTools);

  addFaceButton.addEventListener("click", () => {
    faceFileInput.value = "";
    faceFileInput.click();
  });

  faceFileInput.addEventListener("change", () => {
    const file = faceFileInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      faceStatus.textContent = "Choose an image file.";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      faceStatus.textContent = "Choose an image under 5 MB.";
      return;
    }

    const requestId = ++faceRequest;
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.addEventListener("load", () => {
      if (requestId !== faceRequest) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      const emojiFace = createEmojiFace(image);
      if (!emojiFace) {
        URL.revokeObjectURL(objectUrl);
        faceStatus.textContent = "Could not create an emoji-style face.";
        return;
      }
      if (faceObjectUrl) URL.revokeObjectURL(faceObjectUrl);
      faceObjectUrl = objectUrl;
      faceImage = emojiFace;
      addFaceButton.textContent = "Change face";
      removeFaceButton.hidden = false;
      faceStatus.textContent = "Emoji-style face added for this visit.";
      requestDraw();
    });
    image.addEventListener("error", () => {
      URL.revokeObjectURL(objectUrl);
      if (requestId === faceRequest) faceStatus.textContent = "That image couldn't be loaded.";
    });
    image.src = objectUrl;
  });

  removeFaceButton.addEventListener("click", () => {
    faceRequest += 1;
    if (faceObjectUrl) URL.revokeObjectURL(faceObjectUrl);
    faceObjectUrl = "";
    faceImage = null;
    faceFileInput.value = "";
    addFaceButton.textContent = "Add face";
    removeFaceButton.hidden = true;
    faceStatus.textContent = "Custom face removed.";
    requestDraw();
  });

  window.addEventListener("pagehide", () => {
    if (faceObjectUrl) URL.revokeObjectURL(faceObjectUrl);
  }, { once: true });

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.5 : 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (autonomous && reducedMotion && initialized) {
      target.x = width * .5;
      target.y = height * .52;
      initializeBody();
    }
    requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  function initializeBody() {
    points.forEach((point, index) => {
      const distance = 18 + spacing * index;
      point.x = target.x - Math.cos(angle) * distance;
      point.y = target.y - Math.sin(angle) * distance;
    });
    initialized = true;
  }

  function moveAutonomousTarget(now) {
    const time = now * .00032;
    const nextX = width * (.5 + .3 * Math.sin(time));
    const nextY = height * (.52 + .22 * Math.sin(time * .83 + 1.2));
    const dx = nextX - target.x;
    const dy = nextY - target.y;
    if (Math.hypot(dx, dy) > 1) angle = Math.atan2(dy, dx);
    target.x = nextX;
    target.y = nextY;
  }

  function followPointer(event) {
    if (autonomous || event.pointerType === "touch") return;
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

    if (!initialized) initializeBody();

    requestDraw();
  }

  function leavePage() {
    active = false;
    canvas.classList.remove("is-visible", "is-text-entry");
    root.classList.remove("snake-cursor-enabled");
    window.dispatchEvent(new CustomEvent("portfolio:snake-leave"));
    requestDraw();
  }

  function traceHeadShape() {
    context.beginPath();
    context.moveTo(-27, 0);
    context.bezierCurveTo(-24, -14, -12, -22, 1, -21);
    context.bezierCurveTo(13, -20, 22, -13, 30, -5);
    context.quadraticCurveTo(35, 0, 30, 5);
    context.bezierCurveTo(22, 13, 13, 20, 1, 21);
    context.bezierCurveTo(-12, 22, -24, 14, -27, 0);
    context.closePath();
  }

  function createEmojiFace(image) {
    const size = 128;
    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = size;
    faceCanvas.height = size;
    const faceContext = faceCanvas.getContext("2d", { willReadFrequently: true });
    if (!faceContext) return null;

    let cropSize = Math.min(image.naturalWidth, image.naturalHeight);
    let cropX = (image.naturalWidth - cropSize) / 2;
    let cropY = (image.naturalHeight - cropSize) / 2;
    if (image.naturalHeight > image.naturalWidth * 1.4) {
      cropSize = image.naturalWidth * .58;
      cropX = (image.naturalWidth - cropSize) / 2;
      cropY = Math.min(image.naturalHeight - cropSize, image.naturalHeight * .13);
    }

    faceContext.filter = "saturate(1.5) contrast(1.12)";
    faceContext.drawImage(
      image,
      cropX,
      cropY,
      cropSize,
      cropSize,
      0,
      0,
      size,
      size
    );
    faceContext.filter = "none";

    const imageData = faceContext.getImageData(0, 0, size, size);
    const sourcePixels = new Uint8ClampedArray(imageData.data);
    const luminance = (x, y) => {
      const index = (y * size + x) * 4;
      return sourcePixels[index] * .2126
        + sourcePixels[index + 1] * .7152
        + sourcePixels[index + 2] * .0722;
    };
    const colorStep = 255 / 6;

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = (y * size + x) * 4;
        const edge = x > 0 && x < size - 1 && y > 0 && y < size - 1
          ? Math.abs(luminance(x + 1, y) - luminance(x - 1, y))
            + Math.abs(luminance(x, y + 1) - luminance(x, y - 1))
          : 0;
        const outline = 1 - Math.min(1, Math.max(0, (edge - 48) / 150)) * .55;

        for (let channel = 0; channel < 3; channel += 1) {
          const shaded = imageData.data[index + channel] * outline;
          imageData.data[index + channel] = Math.round(shaded / colorStep) * colorStep;
        }
      }
    }

    faceContext.putImageData(imageData, 0, 0);
    return faceCanvas;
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
    context.scale(.62, .62);
    const headGradient = context.createLinearGradient(-23, -18, 24, 20);
    headGradient.addColorStop(0, "#fff0d6");
    headGradient.addColorStop(.28, "#ffc5a0");
    headGradient.addColorStop(.62, "#f18e92");
    headGradient.addColorStop(1, "#b84470");
    context.shadowColor = "rgba(255, 120, 151, .48)";
    context.shadowBlur = 16;
    traceHeadShape();
    context.fillStyle = headGradient;
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = "rgba(255, 231, 210, .9)";
    context.stroke();

    if (faceImage) {
      context.save();
      context.beginPath();
      traceHeadShape();
      context.clip();
      const imageScale = Math.max(62 / faceImage.width, 44 / faceImage.height);
      const imageWidth = faceImage.width * imageScale;
      const imageHeight = faceImage.height * imageScale;
      context.drawImage(
        faceImage,
        -27 + (62 - imageWidth) / 2,
        -22 + (44 - imageHeight) / 2,
        imageWidth,
        imageHeight
      );
      context.restore();
      traceHeadShape();
      context.lineWidth = 1.8;
      context.strokeStyle = "rgba(255, 238, 222, .94)";
      context.shadowColor = "rgba(255, 118, 164, .6)";
      context.shadowBlur = 4;
      context.stroke();
      context.shadowBlur = 0;
      context.beginPath();
      context.ellipse(0, -13, 15, 4, -.12, Math.PI * 1.05, Math.PI * 1.95);
      context.fillStyle = "rgba(255, 249, 235, .2)";
      context.fill();
    } else {
      const snoutGradient = context.createRadialGradient(17, -4, 1, 19, 1, 17);
      snoutGradient.addColorStop(0, "#fff0d5");
      snoutGradient.addColorStop(.58, "#ffc3a0");
      snoutGradient.addColorStop(1, "#e47788");
      context.beginPath();
      context.ellipse(18, 1, 14, 9.5, 0, 0, Math.PI * 2);
      context.fillStyle = snoutGradient;
      context.fill();
      context.strokeStyle = "rgba(255, 229, 208, .72)";
      context.lineWidth = .9;
      context.stroke();
      context.beginPath();
      context.ellipse(1, -11, 16, 5, -.12, Math.PI * 1.05, Math.PI * 1.95);
      context.fillStyle = "rgba(255, 242, 222, .32)";
      context.fill();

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
        const eyeX = 1;
        const eyeY = side * 9.5;
        context.shadowColor = "rgba(76, 30, 45, .26)";
        context.shadowBlur = 4;
        context.shadowOffsetY = 1.2;
        context.beginPath();
        context.ellipse(eyeX, eyeY, 7.3, 8.1, 0, 0, Math.PI * 2);
        context.fillStyle = "rgba(98, 42, 59, .54)";
        context.fill();
        context.shadowBlur = 0;
        context.shadowOffsetY = 0;
        context.beginPath();
        context.ellipse(eyeX + .5, eyeY, 5.7, 6.7, 0, 0, Math.PI * 2);
        context.fillStyle = "#fff6e8";
        context.fill();
        context.beginPath();
        context.ellipse(eyeX + 1.5, eyeY, 3.7, 5.3, 0, 0, Math.PI * 2);
        context.fillStyle = "#d87938";
        context.fill();
        context.beginPath();
        context.ellipse(eyeX + 2, eyeY, 1.25, 4.1, 0, 0, Math.PI * 2);
        context.fillStyle = "#24161a";
        context.fill();
        context.beginPath();
        context.ellipse(eyeX + 2.5, eyeY - 2.5, 1.25, 1.8, -.25, 0, Math.PI * 2);
        context.fillStyle = "#fffefa";
        context.fill();
        context.beginPath();
        context.moveTo(eyeX - 6, eyeY - 1);
        context.quadraticCurveTo(eyeX, eyeY - 9, eyeX + 7, eyeY - 1);
        context.strokeStyle = "rgba(130, 53, 75, .74)";
        context.lineWidth = 1.3;
        context.stroke();
        context.beginPath();
        context.arc(eyeX - 1.4, eyeY + 3, .7, 0, Math.PI * 2);
        context.fillStyle = "rgba(255,255,255,.8)";
        context.fill();
      }

      context.beginPath();
      context.ellipse(28, -3.2, 1.15, 1.8, -.25, 0, Math.PI * 2);
      context.ellipse(28, 3.2, 1.15, 1.8, .25, 0, Math.PI * 2);
      context.fillStyle = "#9d405b";
      context.fill();
      context.beginPath();
      context.moveTo(12, 11);
      context.quadraticCurveTo(20, 15, 25, 8);
      context.strokeStyle = "#914751";
      context.lineWidth = 1.2;
      context.lineCap = "round";
      context.stroke();
      context.beginPath();
      context.arc(30, 0, 1.3, 0, Math.PI * 2);
      context.fillStyle = "#fff2d6";
      context.fill();
    }

    const tonguePulse = (Math.sin(now * .0018) + 1) / 2;
    if (tonguePulse > .9) {
      const tongueLength = 3 + (tonguePulse - .9) * 55;
      context.beginPath();
      context.moveTo(30, 0);
      context.lineTo(30 + tongueLength, 0);
      context.moveTo(30 + tongueLength, 0);
      context.lineTo(34 + tongueLength, -2.8);
      context.moveTo(30 + tongueLength, 0);
      context.lineTo(34 + tongueLength, 2.8);
      context.strokeStyle = "#f05d83";
      context.lineWidth = 1.8;
      context.lineCap = "round";
      context.stroke();
    }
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
    if (minimumFrame && now - lastDrawTime < minimumFrame) {
      frame = window.requestAnimationFrame(draw);
      return;
    }
    lastDrawTime = now;
    context.clearRect(0, 0, width, height);
    if (!active || document.hidden) return;
    if (autonomous && !reducedMotion) moveAutonomousTarget(now);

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
      context.lineWidth = bodyWidth + 1.6;
      context.strokeStyle = "rgba(112, 42, 69, .72)";
      context.shadowColor = "rgba(255, 104, 165, .38)";
      context.shadowBlur = 2.5 + taper * 1.6;
      context.shadowOffsetY = 1.4;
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
      context.shadowColor = "rgba(255, 231, 207, .38)";
      context.shadowBlur = 1.6;
      context.shadowOffsetY = 0;
      context.stroke();

      context.beginPath();
      context.moveTo(start.x - normalX * bodyWidth * .3, start.y - normalY * bodyWidth * .3);
      context.lineTo(end.x - normalX * bodyWidth * .3, end.y - normalY * bodyWidth * .3);
      context.lineWidth = Math.max(.5, bodyWidth * .13);
      const shine = .62 + (Math.sin(now * .0025 - index * .55) + 1) * .1;
      context.strokeStyle = `rgba(255, 246, 230, ${shine})`;
      context.shadowColor = "rgba(255, 223, 194, .46)";
      context.shadowBlur = 1.5;
      context.stroke();
      context.shadowBlur = 0;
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
      context.moveTo(-1.4, -4.7);
      context.quadraticCurveTo(0, -6, 1.5, -4.6);
      context.strokeStyle = "rgba(255, 244, 224, .62)";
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
    if (!reducedMotion) frame = window.requestAnimationFrame(draw);
  }

  if (!autonomous) {
    document.addEventListener("pointermove", followPointer, { passive: true });
    document.addEventListener("pointerdown", () => {
      clickTime = performance.now();
      requestDraw();
    }, { passive: true });
    document.addEventListener("pointerleave", leavePage);
    window.addEventListener("blur", leavePage);
    window.addEventListener("focus", requestDraw);
  }
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && active) requestDraw();
  });
  resize();
  if (autonomous) {
    target.x = width * .5;
    target.y = height * .52;
    active = true;
    canvas.classList.add("is-visible");
    initializeBody();
    requestDraw();
  }
})();
