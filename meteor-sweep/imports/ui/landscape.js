// A low-resolution night sky. Draw only on resize, not on every game tick.
export function paintLandscape(canvas) {
  const scale = Math.max(2, Math.round(innerHeight / 310));
  const w = canvas.width = Math.ceil(innerWidth / scale);
  const h = canvas.height = Math.ceil(innerHeight / scale);
  const ctx = canvas.getContext('2d');
  let seed = 1265;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function pixel(x, y, color, width = 1, height = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), width, height);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  for (const [stop, color] of [
    [0, '#090d26'], [0.36, '#191e4c'], [0.61, '#37347e'],
    [0.78, '#8655b4'], [0.86, '#ef839b'], [0.96, '#ffb570'],
  ]) sky.addColorStop(stop, color);
  pixel(0, 0, sky, w, h);
  for (let i = 0; i < w * h / 145; i++) {
    const x = random() * w;
    const y = random() * h * 0.8;
    const size = random();
    pixel(x, y, ['#55517d', '#9387c4', '#bdd3ff', '#fdf1c4'][i % 4]);
    if (size > 0.967) {
      pixel(x - 1, y, '#a693e1', 3);
      pixel(x, y - 1, '#a693e1', 1, 3);
      pixel(x, y, '#fffede');
    }
  }
  for (const [x, y, length] of [[0.81, 0.28, 33], [0.91, 0.22, 14], [0.22, 0.51, 17], [0.32, 0.1, 8]]) {
    for (let i = 0; i < length; i++) {
      pixel(w * x + i, h * y - i * 0.54, `rgba(255,195,171,${1 - i / length})`);
    }
    pixel(w * x, h * y, '#fffcca', 2, 2);
  }

  // Banded gas giant, with the front half of its rings crossing the surface.
  function planet(cx, cy, r, rings) {
    const palette = rings
      ? ['#ffda91', '#ffa569', '#ed696b', '#a94672', '#6c3571', '#3c2860']
      : ['#b2ebff', '#75bff4', '#5789df', '#5254b0', '#3d3582', '#2c2864'];
    for (let i = -2 * r; i <= 2 * r; i++) {
      for (let j = -r; j <= r; j++) {
        const x = i / r;
        const y = j / r;
        const radius = x * x + y * y;
        const ring = Math.hypot(x - 0.35 * y, (y + 0.35 * x) * 5);
        const front = y + 0.35 * x > 0;
        const draw = color => pixel(cx + i, cy + j, color);
        if (radius <= 1) {
          const light = Math.sqrt(1 - radius);
          const stripe = Math.sin((y + 0.35 * x + 0.14 * light) * 23);
          const tone = 2.5 + 2.9 * y - 1.65 * x + (stripe > 0.35 ? 1 : 0);
          draw(palette[Math.min(5, Math.max(0, Math.floor(tone)))]);
          if (light < 0.32 && y - x < 0) draw(palette[0]);
        }
        if (!rings || (radius <= 1 && !front)) continue;
        if (ring > 1.24 && ring < 1.79) draw(front ? '#ff9d87' : '#874679');
        if (ring > 1.55 && ring < 1.7) draw('#ffdb98');
        if (ring > 1.92 && ring < 2) draw('#ea8091');
      }
    }
  }
  const portrait = w < h * 0.74;
  planet(w * (portrait ? 0.23 : 0.14), h * (portrait ? 0.125 : 0.29), Math.round(Math.min(w * 0.059, h * 0.087)), true);
  planet(w * 0.9, h * 0.54, Math.round(Math.min(w * 0.026, h * 0.033)), false);

  for (let i = 0; i < 80; i++) {
    const y = h * (0.66 + random() * 0.19);
    const x = w * random();
    const size = Math.floor(random() * 25);
    pixel(x, y, '#f188bf33', size, 1);
    pixel(x + 6, y + 1, '#f188bf22', size, 2);
  }
  // Receding ridgelines, with highlights on the sun-facing slopes.
  function ridge(base, height, face, edge, shade, detail) {
    let noise = 0;
    let last = h;
    for (let x = 0; x < w; x++) {
      noise = noise * 0.88 + random() * 2 - 1;
      const peak = Math.abs(Math.sin(x * 0.046 + base * 29)) + 0.32 * Math.sin(x * 0.12);
      const y = Math.floor(h * (base - height * (peak + Math.abs(2 * x / w - 1))) + noise);
      pixel(x, y, face, 1, h - y);
      const lit = x < w / 2 ? y > last : y < last;
      pixel(x, y, lit ? edge : shade, 1, lit ? 2 + Math.floor(random() * detail) : 1);
      if (random() > 0.56) pixel(x, y + 3 + random() * detail, shade, 2);
      last = y;
    }
  }
  ridge(0.9, 0.081, '#8352a2', '#e286a8', '#b76aa9', 7);
  ridge(0.95, 0.087, '#4d3784', '#a467b2', '#71499b', 8);
  ridge(1.02, 0.093, '#282456', '#73519b', '#493878', 6);
  ridge(1.06, 0.094, '#131436', '#483474', '#2b2555', 5);

  function outcrop(side, top) {
    for (let i = 0; i < w * 0.29; i++) {
      const x = side === 1 ? i : w - i - 1;
      const depth = Math.max(0, i / w - 0.155);
      const y = Math.floor(h * (top + 1.6 * depth) + Math.sin(i / 7) + random() * 2);
      pixel(x, y, '#0b0c23', 1, h - y);
      pixel(x, y, '#664781', 1, 2);
      pixel(x, y + 2, '#30204e', 1, 2 + Math.floor(random() * 4));
      if (random() > 0.73) pixel(x, y + 8 + random() * 9, '#211943', 3, 2);
    }
  }
  const groundLevel = portrait ? 0.94 : 0.865;
  outcrop(1, groundLevel);
  outcrop(-1, groundLevel - 0.02);
  // Radio mast and its tiny beacon.
  const mast = Math.floor(w * 0.89);
  const ground = Math.floor(h * (groundLevel - 0.015));
  for (let i = 0; i < 37; i++) {
    const spread = Math.floor(i / 7);
    pixel(mast - spread, ground - 37 + i, '#130f32', 2);
    pixel(mast + spread, ground - 37 + i, '#130f32', 2);
    if (i % 7 === 0) pixel(mast - spread, ground - 37 + i, '#130f32', 2 * spread + 2);
    pixel(mast + (i % 2 ? 1 : 0), ground - 37 + i, '#130f32');
  }
  pixel(mast, ground - 39, '#ff756b', 2, 2);
  pixel(mast - 7, ground - 24, '#130f32', 15, 2);
  pixel(mast - 5, ground - 26, '#130f32', 3, 6);
  pixel(mast + 4, ground - 26, '#130f32', 3, 6);
  pixel(mast - 19, ground - 7, '#130f32', 14, 8);
  pixel(mast - 16, ground - 5, '#ffa375', 3, 2);
  pixel(mast - 11, ground - 5, '#ffa375', 3, 2);

  // A tiny surveyor planted the flag above the landing zone.
  const x = Math.floor(w * 0.095);
  const y = Math.floor(h * groundLevel);
  pixel(x + 9, y - 24, '#22163f', 1, 25);
  pixel(x + 9, y - 24, '#fff1c6', 1, 14);
  pixel(x + 10, y - 24, '#ff684d', 7, 5);
  pixel(x + 17, y - 23, '#fa4b50', 5, 5);
  pixel(x + 10, y - 24, '#ffd07d', 6);
  pixel(x - 5, y - 11, '#b8a6da', 8, 8);
  pixel(x - 7, y - 10, '#564977', 3, 7);
  pixel(x + 3, y - 10, '#fff3de', 6, 2);
  pixel(x - 3, y - 4, '#a492bc', 2, 5);
  pixel(x + 1, y - 4, '#fff3de', 2, 5);
  pixel(x - 5, y - 18, '#e3dcff', 10, 7);
  pixel(x - 3, y - 20, '#fff4cf', 6, 10);
  pixel(x - 1, y - 17, '#2b2851', 7, 5);
  pixel(x, y - 17, '#77dbec', 5, 2);
}
