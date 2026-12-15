(() => {
  const runner = document.querySelector(".dog-runner");
  const intro = document.querySelector(".intro");
  if (!runner) return;

  if (!runner.querySelector("svg")) {
    const scriptUrl = document.currentScript && document.currentScript.src;
    if (!scriptUrl) throw new Error("Dog companion script URL is unavailable.");
    const artUrl = new URL("dog-runner.svg", scriptUrl);
    fetch(artUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Dog companion artwork returned HTTP ${response.status}.`);
        return response.text();
      })
      .then((source) => {
        const svgDocument = new DOMParser().parseFromString(source, "image/svg+xml");
        const artwork = svgDocument.documentElement;
        if (
          svgDocument.querySelector("parsererror")
          || artwork.localName !== "svg"
          || artwork.namespaceURI !== "http://www.w3.org/2000/svg"
        ) {
          throw new Error("Dog companion artwork is not a valid SVG.");
        }
        runner.replaceChildren(document.importNode(artwork, true));
      })
      .catch((error) => console.error("Could not load dog companion artwork.", error));
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const snakePoints = [];
  const behaviorCycle = [
    { state: "sniffing", duration: 2200 },
    { state: "sitting", duration: 3600 },
    { state: "panting", duration: 3200 },
    { state: "barking", duration: 720 },
    { state: "sleeping", duration: 6500 },
    { state: "sniffing", duration: 1800 },
    { state: "walking", duration: 9500 }
  ];
  let active = false;
  let initialized = false;
  let frame = 0;
  let behaviorTimer = 0;
  let behaviorIndex = -1;
  let state = "walking";
  let lastFrame = 0;
  let lastBarkAt = 0;
  let barkAudioContext = null;
  let sleepTarget = null;
  let x = -100;
  let y = 0;
  let direction = 1;

  function syncVisibility() {
    const introClosed = !intro || intro.classList.contains("is-open");
    const shouldRun = introClosed;
    if (shouldRun && !active) start();
    else if (!shouldRun && active) stop();
  }

  function getBaseline(now) {
    const margin = runner.offsetHeight * .5 + 8;
    const travelHeight = Math.max(0, window.innerHeight - margin * 2);
    return margin + travelHeight * (.5 + .3 * Math.sin(now * .00032));
  }

  function start() {
    active = true;
    if (!initialized) {
      x = reducedMotion ? window.innerWidth * .5 : -runner.offsetWidth;
      y = getBaseline(performance.now());
      initialized = true;
    }
    runner.classList.add("is-running");
    behaviorIndex = -1;
    setState("walking");
    scheduleBehavior(8500);
    lastFrame = performance.now();
    if (!document.hidden) frame = window.requestAnimationFrame(tick);
  }

  function stop() {
    active = false;
    runner.classList.remove("is-running");
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    window.clearTimeout(behaviorTimer);
    behaviorTimer = 0;
  }

  function setState(nextState) {
    if (nextState === "barking" && state !== "barking") playBark();
    state = nextState;
    runner.dataset.state = nextState;
  }

  function unlockBarkAudio(event) {
    if (!event.isTrusted) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (AudioContextConstructor) {
      barkAudioContext = barkAudioContext || new AudioContextConstructor();
      if (barkAudioContext.state === "suspended") {
        barkAudioContext.resume().catch((error) => console.warn("Could not enable dog bark audio.", error));
      }
    }
    document.removeEventListener("pointerdown", unlockBarkAudio);
    document.removeEventListener("keydown", unlockBarkAudio);
  }

  function playBark() {
    if (!barkAudioContext || barkAudioContext.state !== "running" || performance.now() - lastBarkAt < 6000) return;
    lastBarkAt = performance.now();

    const context = barkAudioContext;
    const now = context.currentTime;
    const output = context.createGain();
    output.gain.setValueAtTime(.0001, now);
    output.gain.exponentialRampToValueAtTime(.045, now + .02);
    output.gain.exponentialRampToValueAtTime(.0001, now + .2);
    output.connect(context.destination);

    const voice = context.createOscillator();
    const voiceGain = context.createGain();
    voice.type = "triangle";
    voice.frequency.setValueAtTime(190, now);
    voice.frequency.exponentialRampToValueAtTime(75, now + .18);
    voiceGain.gain.setValueAtTime(.0001, now);
    voiceGain.gain.exponentialRampToValueAtTime(.5, now + .015);
    voiceGain.gain.exponentialRampToValueAtTime(.0001, now + .18);
    voice.connect(voiceGain).connect(output);
    voice.start(now);
    voice.stop(now + .19);

    const sampleCount = Math.floor(context.sampleRate * .16);
    const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length) ** 1.5;
    }
    const noise = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const noiseGain = context.createGain();
    noise.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + .15);
    noiseGain.gain.setValueAtTime(.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(.35, now + .018);
    noiseGain.gain.exponentialRampToValueAtTime(.0001, now + .16);
    noise.connect(filter).connect(noiseGain).connect(output);
    noise.start(now);
    noise.stop(now + .17);
  }

  function scheduleBehavior(delay) {
    window.clearTimeout(behaviorTimer);
    behaviorTimer = window.setTimeout(advanceBehavior, delay);
  }

  function advanceBehavior() {
    behaviorTimer = 0;
    const nearest = findNearestSnakePoint();
    if (nearest && nearest.distance < 190) {
      setState("walking");
      scheduleBehavior(1400);
      return;
    }

    behaviorIndex = (behaviorIndex + 1) % behaviorCycle.length;
    const behavior = behaviorCycle[behaviorIndex];
    if (behavior.state === "sleeping") {
      goToSleepCorner(behavior.duration);
      return;
    }
    setState(behavior.state);
    scheduleBehavior(behavior.duration);
  }

  function getSleepCorner() {
    const insetX = runner.offsetWidth * .5 + 10;
    const rightX = Math.max(insetX, window.innerWidth - insetX);
    return {
      x: Math.abs(x - insetX) < Math.abs(x - rightX) ? insetX : rightX,
      y: Math.max(runner.offsetHeight * .5 + 4, window.innerHeight - runner.offsetHeight * .5 - 10)
    };
  }

  function goToSleepCorner(duration) {
    const corner = getSleepCorner();
    if (reducedMotion) {
      x = corner.x;
      y = corner.y;
      setState("sleeping");
      scheduleBehavior(duration);
      return;
    }

    sleepTarget = { ...corner, duration };
    setState("walking");
  }

  function findNearestSnakePoint() {
    let nearest = null;
    let nearestDistance = Infinity;

    for (let index = 0; index < snakePoints.length - 1; index += 1) {
      const start = snakePoints[index];
      const end = snakePoints[index + 1];
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lengthSquared = dx * dx + dy * dy || 1;
      const projection = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
      const pointX = start.x + dx * projection;
      const pointY = start.y + dy * projection;
      const distance = Math.hypot(x - pointX, y - pointY);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = { x: pointX, y: pointY, distance };
      }
    }

    return nearest;
  }

  function moveAwayFromSnake(nearest, speed) {
    if (!nearest || nearest.distance > 190) return { x: direction * speed, y: 0 };

    let awayX = x - nearest.x;
    let awayY = y - nearest.y;
    let distance = Math.hypot(awayX, awayY);
    if (distance < 1) {
      awayX = direction * -1;
      awayY = -.5;
      distance = Math.hypot(awayX, awayY);
    }

    const strength = (190 - nearest.distance) / 190;
    const fleeSpeed = speed * 2.4 * strength;
    return {
      x: direction * speed + awayX / distance * fleeSpeed,
      y: awayY / distance * fleeSpeed
    };
  }

  function keepClearOfSnake() {
    const nearest = findNearestSnakePoint();
    const safeDistance = 88;
    if (!nearest || nearest.distance >= safeDistance) return;

    let awayX = x - nearest.x;
    let awayY = y - nearest.y;
    let distance = Math.hypot(awayX, awayY);
    if (distance < 1) {
      awayX = direction * -1;
      awayY = -.5;
      distance = Math.hypot(awayX, awayY);
    }

    x = nearest.x + awayX / distance * safeDistance;
    y = nearest.y + awayY / distance * safeDistance;
  }

  function tick(now) {
    frame = 0;
    if (!active || document.hidden) return;

    const elapsed = Math.min((now - lastFrame) / 1000, .04);
    lastFrame = now;
    const nearest = findNearestSnakePoint();
    if (nearest && nearest.distance < 190 && (state !== "walking" || sleepTarget)) {
      sleepTarget = null;
      setState("walking");
      scheduleBehavior(1400);
    }
    if (sleepTarget) {
      const deltaX = sleepTarget.x - x;
      const deltaY = sleepTarget.y - y;
      const distance = Math.hypot(deltaX, deltaY);
      const step = Math.max(120, Math.min(180, window.innerWidth * .24)) * elapsed;
      if (distance <= step + 2) {
        x = sleepTarget.x;
        y = sleepTarget.y;
        const sleepDuration = sleepTarget.duration;
        sleepTarget = null;
        setState("sleeping");
        scheduleBehavior(sleepDuration);
      } else {
        x += deltaX / distance * step;
        y += deltaY / distance * step;
        if (Math.abs(deltaX) > 2) direction = Math.sign(deltaX);
      }
    } else {
      const speed = reducedMotion || state !== "walking"
        ? 0
        : Math.max(55, Math.min(105, window.innerWidth * .14));
      const velocity = moveAwayFromSnake(nearest, speed);
      const velocityLength = Math.hypot(velocity.x, velocity.y) || 1;
      const maxSpeed = speed * 2.2;
      const velocityScale = Math.min(1, maxSpeed / velocityLength);
      const velocityX = velocity.x * velocityScale;
      const velocityY = velocity.y * velocityScale;

      if (Math.abs(velocityX) > 8) direction = Math.sign(velocityX);
      x += velocityX * elapsed;
      y += velocityY * elapsed;
    }

    const baseline = state === "walking" && !sleepTarget ? getBaseline(now) : y;
    y += (baseline - y) * Math.min(1, elapsed * 1.2);
    const minY = runner.offsetHeight * .5 + 4;
    const maxY = Math.max(minY, window.innerHeight - runner.offsetHeight * .5 - 4);
    y = Math.max(minY, Math.min(maxY, y));

    if (x > window.innerWidth + runner.offsetWidth) {
      x = window.innerWidth + runner.offsetWidth;
      direction = -1;
    } else if (x < -runner.offsetWidth) {
      x = -runner.offsetWidth;
      direction = 1;
    }

    keepClearOfSnake();
    runner.style.left = `${x}px`;
    runner.style.top = `${y}px`;
    runner.style.setProperty("--dog-direction", String(direction));
    frame = window.requestAnimationFrame(tick);
  }

  window.addEventListener("portfolio:snake-frame", (event) => {
    snakePoints.splice(0, snakePoints.length, ...event.detail.points);
  });
  document.addEventListener("pointerdown", unlockBarkAudio);
  document.addEventListener("keydown", unlockBarkAudio);
  window.addEventListener("portfolio:snake-leave", () => snakePoints.splice(0));
  window.addEventListener("resize", () => {
    if (state === "sleeping") {
      const corner = getSleepCorner();
      x = corner.x;
      y = corner.y;
    } else if (sleepTarget) {
      Object.assign(sleepTarget, getSleepCorner());
    } else if (!initialized) {
      y = window.innerHeight * .74;
    }
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    } else if (active && !frame) {
      lastFrame = performance.now();
      frame = window.requestAnimationFrame(tick);
    }
  });

  const stateObserver = new MutationObserver(syncVisibility);
  if (intro) stateObserver.observe(intro, { attributes: true, attributeFilter: ["class"] });
  syncVisibility();
})();
