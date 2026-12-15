(() => {
  const hero = document.querySelector(".hero");
  const runner = document.querySelector(".dog-runner");
  const intro = document.querySelector(".intro");
  const story = document.querySelector(".story");
  if (!hero || !runner) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const snakePoints = [];
  const behaviorCycle = [
    { state: "sniffing", duration: 2200 },
    { state: "sitting", duration: 3600 },
    { state: "panting", duration: 3200 },
    { state: "sleeping", duration: 6500 },
    { state: "sniffing", duration: 1800 },
    { state: "running", duration: 9500 }
  ];
  let heroVisible = false;
  let active = false;
  let initialized = false;
  let frame = 0;
  let behaviorTimer = 0;
  let behaviorIndex = -1;
  let state = "running";
  let lastFrame = 0;
  let x = -100;
  let y = 0;
  let direction = 1;

  function syncVisibility() {
    const introClosed = !intro || intro.classList.contains("is-open");
    const storyClosed = !story || !story.classList.contains("active");
    const shouldRun = heroVisible && introClosed && storyClosed;
    if (shouldRun && !active) start();
    else if (!shouldRun && active) stop();
  }

  function getBaseline(now) {
    const heroBounds = hero.getBoundingClientRect();
    const laneY = heroBounds.top + heroBounds.height * .81
      + Math.sin(now * .002) * Math.min(12, window.innerHeight * .018);
    return Math.max(
      runner.offsetHeight * .5 + 8,
      Math.min(window.innerHeight - runner.offsetHeight * .5 - 20, laneY)
    );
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
    setState("running");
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
    state = nextState;
    runner.dataset.state = nextState;
  }

  function scheduleBehavior(delay) {
    window.clearTimeout(behaviorTimer);
    behaviorTimer = window.setTimeout(advanceBehavior, delay);
  }

  function advanceBehavior() {
    behaviorTimer = 0;
    const nearest = findNearestSnakePoint();
    if (nearest && nearest.distance < 190) {
      setState("running");
      scheduleBehavior(1400);
      return;
    }

    behaviorIndex = (behaviorIndex + 1) % behaviorCycle.length;
    const behavior = behaviorCycle[behaviorIndex];
    setState(behavior.state);
    scheduleBehavior(behavior.duration);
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
    if (nearest && nearest.distance < 190 && state !== "running") {
      setState("running");
      scheduleBehavior(1400);
    }
    const speed = reducedMotion || state !== "running"
      ? 0
      : Math.max(100, Math.min(175, window.innerWidth * .22));
    const velocity = moveAwayFromSnake(nearest, speed);
    const velocityLength = Math.hypot(velocity.x, velocity.y) || 1;
    const maxSpeed = speed * 2.2;
    const velocityScale = Math.min(1, maxSpeed / velocityLength);
    const velocityX = velocity.x * velocityScale;
    const velocityY = velocity.y * velocityScale;

    if (Math.abs(velocityX) > 8) direction = Math.sign(velocityX);
    x += velocityX * elapsed;
    y += velocityY * elapsed;

    const baseline = getBaseline(now);
    y += (baseline - y) * Math.min(1, elapsed * 1.2);
    y = Math.max(45, Math.min(window.innerHeight - 48, y));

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
  window.addEventListener("portfolio:snake-leave", () => snakePoints.splice(0));
  window.addEventListener("resize", () => {
    if (!initialized) y = window.innerHeight * .74;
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

  const observer = new IntersectionObserver((entries) => {
    heroVisible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= .12);
    syncVisibility();
  }, { threshold: [.12] });
  observer.observe(hero);

  const stateObserver = new MutationObserver(syncVisibility);
  if (intro) stateObserver.observe(intro, { attributes: true, attributeFilter: ["class"] });
  if (story) stateObserver.observe(story, { attributes: true, attributeFilter: ["class"] });
})();
