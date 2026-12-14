// Falling snow on a full-window canvas, made here so the page's HTML never holds it.
// Loaded only in winter (see winter-season.js); does nothing with reduced motion.
// Each flake has a depth: far flakes are small, slow and faint, near ones big and fast.
// All of them drift with a slow, gusty wind and sway on their own rhythm.
const FLAKES_PER_MEGAPIXEL = 70;
const MAX_FLAKES = 140;
const RADIUS = { far: 1.6, near: 6 };
const FALL_SPEED = { far: 18, near: 70 }; // px per second
const OPACITY = { far: 0.45, near: 1 };
const SWAY_SPEED = { min: 0.4, max: 1.2 }; // radians per second
const SWAY_WIDTH = { min: 8, max: 30 }; // px per second of sideways speed
const WIND_STRENGTH = 28; // px per second at the strongest gust
const OUTLINE_WIDTH = 2;
const BLUE_SHARE = 0.2; // the share of flakes that are all blue; the others are white with a blue shade
const SHADE_OFFSET = 0.3; // how far, as a share of the radius, the white part moves up and left, leaving a blue crescent

// Snow shaken off the "open to work" stamp when it hops. The cap rides up with the stamp; at the top of the hop,
// as the stamp drops back, the snow comes off its top edge. Most of it just drops, drifting a little outwards; a few
// small bits pop up first. Air slows it, so it falls like snow, not like stones. Speeds in px per second; up is
// negative, so a negative "up" falls at once. Sideways speed is more the further out on the stamp the flake starts.
const STAMP_SNOW_SHAKE = "winter-stamp-snow-shake-off"; // the cap's animation in winter.css; each round starts with a hop
const SNOW_LEAVES_AFTER = 200; // ms: the top of the hop, 2% of its 10s cycle, when the cap vanishes (winter.css)
const THROWN_FLAKES = 20;
const POPPED_SHARE = 0.2;
const DROPPED = { radius: { min: 2.5, max: 5 }, upSpeed: { min: -40, max: 50 }, sideSpeed: { min: 10, max: 70 } };
const POPPED = { radius: { min: 1.4, max: 2.4 }, upSpeed: { min: 120, max: 240 }, sideSpeed: { min: 30, max: 120 } };
const THROWN_FROM = 0.1; // the share of the stamp's height, from its top, that the flakes start in
const GRAVITY = 900; // px per second squared
const AIR_DRAG = 3.5; // per second: how fast air slows a flake; it falls at most GRAVITY / AIR_DRAG px per second
const THROWN_LIFETIME = 0.9; // seconds until a thrown flake is gone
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
  const shadowColor = rootStyle.getPropertyValue("--color-snow-shadow");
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
      blue: Math.random() < BLUE_SHARE,
      swaySpeed: between(SWAY_SPEED.min, SWAY_SPEED.max),
      swayWidth: between(SWAY_WIDTH.min, SWAY_WIDTH.max),
      phase: Math.random() * Math.PI * 2,
    };
  };

  let flakes = [];
  let thrownFlakes = [];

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

  const throwSnowOff = (stamp) => {
    const { left, top, width, height } = stamp.querySelector(".open-to-work__svg").getBoundingClientRect();
    const middle = left + width / 2;

    const thrown = Array.from({ length: THROWN_FLAKES }, () => {
      const x = between(left, left + width);
      const outwards = (x - middle) / (width / 2); // -1 at the left edge, 1 at the right
      const { radius, upSpeed, sideSpeed } = Math.random() < POPPED_SHARE ? POPPED : DROPPED;
      return {
        x,
        y: top + Math.random() * height * THROWN_FROM,
        speedX: outwards * between(sideSpeed.min, sideSpeed.max),
        speedY: -between(upSpeed.min, upSpeed.max),
        radius: between(radius.min, radius.max),
        opacity: 1,
        age: 0,
        blue: Math.random() < BLUE_SHARE,
      };
    });
    thrownFlakes.push(...thrown);
  };

  const fly = (flake, elapsed) => {
    flake.speedX -= AIR_DRAG * flake.speedX * elapsed;
    flake.speedY += (GRAVITY - AIR_DRAG * flake.speedY) * elapsed;
    flake.x += flake.speedX * elapsed;
    flake.y += flake.speedY * elapsed;
    flake.age += elapsed;

    const life = flake.age / THROWN_LIFETIME;
    flake.opacity = Math.max(0, Math.min(1, (1 - life) / (1 - THROWN_FADE_FROM)));
  };

  const circle = (x, y, radius) => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
  };

  // A blue disc, then (unless the flake is all blue) a smaller white one moved up and left inside it,
  // so a blue crescent stays at the bottom right, like the shade on the lying snow. The outline goes on last.
  const draw = ({ x, y, radius, opacity, blue }) => {
    context.globalAlpha = opacity;
    circle(x, y, radius);
    context.fillStyle = shadowColor;
    context.fill();

    if (!blue) {
      const offset = radius * SHADE_OFFSET;
      circle(x - offset, y - offset, radius - offset);
      context.fillStyle = snowColor;
      context.fill();
    }

    circle(x, y, radius);
    context.stroke();
  };

  let lastTime = performance.now();

  const frame = (time) => {
    const elapsed = Math.min((time - lastTime) / 1000, 0.1); // a hidden tab must not cause a jump
    const seconds = time / 1000;
    const wind = windAt(seconds);
    lastTime = time;

    context.clearRect(0, 0, innerWidth, innerHeight);
    context.strokeStyle = inkColor;
    context.lineWidth = OUTLINE_WIDTH;

    for (const flake of flakes) {
      move(flake, elapsed, seconds, wind);
      draw(flake);
    }

    for (const flake of thrownFlakes) {
      fly(flake, elapsed);
      draw(flake);
    }
    thrownFlakes = thrownFlakes.filter(({ age }) => age < THROWN_LIFETIME);

    requestAnimationFrame(frame);
  };

  resize();
  addEventListener("resize", resize);
  requestAnimationFrame(frame);

  return throwSnowOff;
};

// The cap's animations start when winter.css arrives, a moment after the hop, which starts with the page. When the
// cap's first shake begins, it takes the hop's start time, so from then on both move together.
const keepStampSnowInStepWithHop = (stamp) => {
  const [hop] = stamp.querySelector(".open-to-work__svg").getAnimations();
  const capAnimations = stamp.getAnimations({ subtree: true }).filter(({ effect }) => effect.pseudoElement === "::before");
  for (const animation of capAnimations) animation.startTime = hop.startTime;
};

const start = () => {
  const throwSnowOff = letItSnow();

  addEventListener("animationstart", ({ target, animationName }) => {
    if (animationName !== STAMP_SNOW_SHAKE) return;
    keepStampSnowInStepWithHop(target);
    setTimeout(throwSnowOff, SNOW_LEAVES_AFTER, target);
  });

  addEventListener("animationiteration", ({ target, animationName }) => {
    if (animationName === STAMP_SNOW_SHAKE && !document.hidden) setTimeout(throwSnowOff, SNOW_LEAVES_AFTER, target);
  });
};

if (!reducedMotion) {
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
}
