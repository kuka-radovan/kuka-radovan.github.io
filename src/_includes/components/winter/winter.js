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

    requestAnimationFrame(frame);
  };

  resize();
  addEventListener("resize", resize);
  requestAnimationFrame(frame);
};

if (!reducedMotion) {
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", letItSnow);
  else letItSnow();
}
