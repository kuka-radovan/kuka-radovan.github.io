// Falling snow on a full-window canvas, made here so the page's HTML never holds it.
// Loaded only in winter (see winter-season.js); does nothing with reduced motion.
// Each flake is a white dot without an outline, so it reads as snow and not as a bubble. A faint shadow
// of ink under it, down and to the right, lets it stand out on the pale page.
// Each flake has a depth: far flakes are small, slow and faint, near ones big and fast.
// All of them drift with a slow, gusty wind and sway on their own rhythm.
const FLAKES_PER_MEGAPIXEL = 60;
const MAX_FLAKES = 120;
const RADIUS = { far: 2.2, near: 6 };
const FALL_SPEED = { far: 18, near: 70 }; // px per second
const OPACITY = { far: 0.8, near: 1 };
const SHADOW_OFFSET = 0.4; // as a share of the radius
const SHADOW_OPACITY = 0.4; // of the ink, on top of the flake's own opacity
const SWAY_SPEED = { min: 0.4, max: 1.2 }; // radians per second
const SWAY_WIDTH = { min: 8, max: 30 }; // px per second of sideways speed
const WIND_STRENGTH = 28; // px per second at the strongest gust

// Snow shaken off the "open to work" stamp when it hops. The cap rides up with the stamp; at the top of the hop,
// as the stamp drops back, it breaks into clumps. They start packed along the whole cap, in its white and blue, so
// for a moment they still look like the cap, which fades out under them. Then they fall apart: most just drop,
// drifting a little outwards; a few small bits pop up first. Air slows them, so they fall like snow, not like stones.
// Speeds in px per second; up is negative, so a negative "up" falls at once. Sideways speed is more the further out
// on the stamp the clump starts.
const STAMP_SNOW_SHAKE = "winter-stamp-snow-shake-off"; // the cap's animation in winter.css; each round starts with a hop
const SNOW_BREAKS_AT = 0.018; // the share of the hop's cycle when the cap starts to fade (winter.css)
const CAP_BAND = { top: 6, bottom: 29 }; // where the snow lies in the snow SVGs, in their px, before --snow-scale
const CLUMP_SPACING = 0.5; // the gap between clumps along the cap, as a share of its thickness
const POPPED_SHARE = 0.2;
const DROPPED = { size: { min: 0.35, max: 0.55 }, upSpeed: { min: -40, max: 50 }, sideSpeed: { min: 10, max: 70 } };
const POPPED = { size: { min: 0.15, max: 0.25 }, upSpeed: { min: 120, max: 240 }, sideSpeed: { min: 30, max: 120 } };
const CLUMP_SHADE_OFFSET = 0.3; // how far, as a share of the radius, the white moves up and left, leaving a blue crescent
const CLUMP_END_SIZE = 0.5; // a clump crumbles to this share of its radius by the end of its life
const GRAVITY = 900; // px per second squared
const AIR_DRAG = 3.5; // per second: how fast air slows a clump; it falls at most GRAVITY / AIR_DRAG px per second
const THROWN_LIFETIME = 0.9; // seconds until a clump is gone
const THROWN_FADE_FROM = 0.4; // the share of its lifetime after which it starts to fade

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const between = (min, max) => min + Math.random() * (max - min);
const mix = ({ far, near }, depth) => far + (near - far) * depth;

// Two slow waves that drift in and out of step, so the wind comes in uneven gusts.
const windAt = (seconds) => WIND_STRENGTH * (0.6 * Math.sin(seconds * 0.13) + 0.4 * Math.sin(seconds * 0.31 + 1.7));

const letItSnow = () => {
  const canvas = document.createElement("canvas");
  canvas.className = "winter__snow";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  const context = canvas.getContext("2d");
  const rootStyle = getComputedStyle(document.documentElement);
  const snowColor = rootStyle.getPropertyValue("--color-snow");
  const snowShadowColor = rootStyle.getPropertyValue("--color-snow-shadow");
  const inkColor = rootStyle.getPropertyValue("--color-ink");

  const newFlake = (y) => {
    const depth = Math.random() ** 1.5; // more far flakes than near ones
    return {
      x: Math.random() * innerWidth,
      y,
      depth,
      radius: mix(RADIUS, depth),
      speed: mix(FALL_SPEED, depth) * between(0.85, 1.15),
      opacity: mix(OPACITY, depth),
      swaySpeed: between(SWAY_SPEED.min, SWAY_SPEED.max),
      swayWidth: between(SWAY_WIDTH.min, SWAY_WIDTH.max),
      phase: Math.random() * Math.PI * 2,
    };
  };

  let flakes = [];
  let clumps = [];

  const resize = () => {
    const scale = devicePixelRatio;
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const count = Math.min(MAX_FLAKES, Math.round((innerWidth * innerHeight * FLAKES_PER_MEGAPIXEL) / 1e6));
    flakes = Array.from({ length: count }, () => newFlake(Math.random() * innerHeight));
  };

  const move = (flake, elapsed, seconds, wind) => {
    const sway = Math.cos(seconds * flake.swaySpeed + flake.phase) * flake.swayWidth;
    flake.x += (sway + wind * (0.4 + flake.depth)) * elapsed;
    flake.y += flake.speed * elapsed;

    const margin = flake.radius * 2;
    if (flake.x < -margin) flake.x += innerWidth + margin * 2;
    if (flake.x > innerWidth + margin) flake.x -= innerWidth + margin * 2;
    if (flake.y - margin > innerHeight) Object.assign(flake, newFlake(-margin));
  };

  // Where a point on the cap is on screen right now. The cap lies on the stamp's SVG, which is tilted both by the
  // stamp's own slant and by the hop, so its screen matrix places the point exactly.
  const capPlacement = (stamp) => {
    const svg = stamp.querySelector(".open-to-work__svg");
    const svgToScreen = svg.getScreenCTM();
    const unitsPerPixel = svg.viewBox.baseVal.width / svg.clientWidth;
    const capTop = parseFloat(getComputedStyle(stamp, "::before").top);
    const toScreen = (x, y) => new DOMPoint(x * unitsPerPixel, (y + capTop) * unitsPerPixel).matrixTransform(svgToScreen);
    return { width: svg.clientWidth, toScreen, scale: parseFloat(getComputedStyle(stamp).getPropertyValue("--snow-scale")) };
  };

  // On phones the open menu lies over the stamp, so its snow would land on the menu.
  const breakCap = (stamp) => {
    if (document.querySelector(".site-menu[open]")) return;

    const { width, toScreen, scale } = capPlacement(stamp);
    const bandTop = CAP_BAND.top * scale;
    const thickness = (CAP_BAND.bottom - CAP_BAND.top) * scale;
    const count = Math.round(width / (thickness * CLUMP_SPACING));

    const pieces = Array.from({ length: count }, (_, index) => {
      const along = (index + Math.random()) / count; // spread evenly, so no gap shows in the cap
      const outwards = along * 2 - 1; // -1 at the left edge, 1 at the right
      const { size, upSpeed, sideSpeed } = Math.random() < POPPED_SHARE ? POPPED : DROPPED;
      const radius = thickness * between(size.min, size.max);
      const { x, y } = toScreen(along * width, bandTop + between(radius, thickness - radius));
      return {
        x,
        y,
        speedX: outwards * between(sideSpeed.min, sideSpeed.max),
        speedY: -between(upSpeed.min, upSpeed.max),
        startRadius: radius,
        radius,
        opacity: 1,
        age: 0,
      };
    });
    clumps.push(...pieces);
  };

  const fly = (clump, elapsed) => {
    clump.speedX -= AIR_DRAG * clump.speedX * elapsed;
    clump.speedY += (GRAVITY - AIR_DRAG * clump.speedY) * elapsed;
    clump.x += clump.speedX * elapsed;
    clump.y += clump.speedY * elapsed;
    clump.age += elapsed;

    const life = Math.min(1, clump.age / THROWN_LIFETIME);
    clump.radius = clump.startRadius * (1 - (1 - CLUMP_END_SIZE) * life);
    clump.opacity = Math.max(0, Math.min(1, (1 - life) / (1 - THROWN_FADE_FROM)));
  };

  const circle = (x, y, radius) => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
  };

  const drawFlake = ({ x, y, radius, opacity }) => {
    const offset = radius * SHADOW_OFFSET;
    context.globalAlpha = opacity * SHADOW_OPACITY;
    circle(x + offset, y + offset, radius);
    context.fillStyle = inkColor;
    context.fill();

    context.globalAlpha = opacity;
    circle(x, y, radius);
    context.fillStyle = snowColor;
    context.fill();
  };

  // Like the lying snow: a blue disc with a smaller white one moved up and left inside it, so a blue crescent stays
  // at the bottom right.
  const drawClump = ({ x, y, radius, opacity }) => {
    const offset = radius * CLUMP_SHADE_OFFSET;
    context.globalAlpha = opacity;
    circle(x, y, radius);
    context.fillStyle = snowShadowColor;
    context.fill();

    circle(x - offset, y - offset, radius - offset);
    context.fillStyle = snowColor;
    context.fill();
  };

  // Each cap breaks once a round, when its animation passes SNOW_BREAKS_AT. Checked every frame, so the clumps come
  // in the same frame the cap starts to fade, never a frame late.
  const brokenInRound = new Map();
  const breakCapsInTime = () => {
    for (const animation of document.getAnimations()) {
      if (animation.animationName !== STAMP_SNOW_SHAKE) continue;
      const { currentIteration, progress } = animation.effect.getComputedTiming();
      const stamp = animation.effect.target;
      if (currentIteration === null || progress < SNOW_BREAKS_AT || brokenInRound.get(stamp) === currentIteration) continue;
      brokenInRound.set(stamp, currentIteration);
      breakCap(stamp);
    }
  };

  let lastTime = performance.now();

  const frame = (time) => {
    const elapsed = Math.min((time - lastTime) / 1000, 0.1); // a hidden tab must not cause a jump
    const seconds = time / 1000;
    const wind = windAt(seconds);
    lastTime = time;

    context.clearRect(0, 0, innerWidth, innerHeight);

    for (const flake of flakes) {
      move(flake, elapsed, seconds, wind);
      drawFlake(flake);
    }

    breakCapsInTime();
    for (const clump of clumps) {
      fly(clump, elapsed);
      drawClump(clump);
    }
    clumps = clumps.filter(({ age }) => age < THROWN_LIFETIME);

    requestAnimationFrame(frame);
  };

  resize();
  addEventListener("resize", resize);
  requestAnimationFrame(frame);
};

// The cap's animations start when winter.css arrives, a moment after the hop, which starts with the page. When the
// cap's first shake begins, it takes the hop's start time, so from then on both move together.
const keepStampSnowInStepWithHop = (stamp) => {
  const [hop] = stamp.querySelector(".open-to-work__svg").getAnimations();
  const capAnimations = stamp.getAnimations({ subtree: true }).filter(({ effect }) => effect.pseudoElement === "::before");
  for (const animation of capAnimations) animation.startTime = hop.startTime;
};

const start = () => {
  letItSnow();

  addEventListener("animationstart", ({ target, animationName }) => {
    if (animationName === STAMP_SNOW_SHAKE) keepStampSnowInStepWithHop(target);
  });
};

if (!reducedMotion) {
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
}
