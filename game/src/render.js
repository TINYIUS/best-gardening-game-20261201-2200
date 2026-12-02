// Everything the player sees: sky, fence, beds, plants, the HUD with the
// score, hearts, season calendar and seed belt, the watering can in hand,
// and the title, pause and game-over screens. All art is drawn, nothing
// is loaded from a file.
import {
  DAY_SECONDS, GRID_COLS, GRID_ROWS, GRID_X, GRID_Y, PLOT_GAP, PLOT_SIZE,
  TOOL_SEED, TOOL_TROWEL, TOOL_WATER, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { CROPS, CROP_ORDER, STAGES, stageOf } from './crops.js';
import { SEASONS, dayInSeason, seasonIndexOf } from './seasons.js';
import { cropIsGolden, cropIsReady, plotCenter } from './garden.js';
import { drawAmbientLife, drawRainfall } from './ambient.js';
import { weatherLabel } from './weather.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GRID_WIDTH = GRID_COLS * PLOT_SIZE + (GRID_COLS - 1) * PLOT_GAP;
const GRID_HEIGHT = GRID_ROWS * PLOT_SIZE + (GRID_ROWS - 1) * PLOT_GAP;
const BELT_Y = 622;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, time: 0 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The sky, sun, clouds, hills and fence behind the beds. */
function drawBackdrop(renderer, season) {
  const { ctx } = renderer;
  const sky = SEASONS[season].sky;
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, sky[0]);
  gradient.addColorStop(0.55, sky[1]);
  gradient.addColorStop(1, SEASONS[season].hill);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Sun with a soft halo.
  const sunX = 1120;
  const sunY = 96;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 90);
  halo.addColorStop(0, 'rgba(255, 236, 150, 0.9)');
  halo.addColorStop(1, 'rgba(255, 236, 150, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
  ctx.fillStyle = '#ffdf5e';
  circle(ctx, sunX, sunY, 34);

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((renderer.time * 6 + i * 430) % 1500) - 110;
    const cy = 66 + i * 34;
    circle(ctx, cx, cy, 26);
    circle(ctx, cx + 28, cy - 8, 22);
    circle(ctx, cx + 56, cy, 24);
  }

  // Rolling hills and the lawn, in the season's own colours.
  ctx.fillStyle = SEASONS[season].hill;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(320, 420, 640, 462);
  ctx.quadraticCurveTo(960, 500, VIEW_WIDTH, 448);
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.lineTo(0, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = SEASONS[season].lawn;
  ctx.fillRect(0, 560, VIEW_WIDTH, VIEW_HEIGHT - 560);

  // Wooden fence behind the beds.
  ctx.fillStyle = '#b98a5a';
  ctx.fillRect(GRID_X - 34, GRID_Y - 34, GRID_WIDTH + 68, 10);
  ctx.fillRect(GRID_X - 34, GRID_Y - 16, GRID_WIDTH + 68, 8);
  for (let i = 0; i <= GRID_COLS; i += 1) {
    const x = GRID_X - 34 + i * ((GRID_WIDTH + 68) / GRID_COLS);
    ctx.fillRect(x - 5, GRID_Y - 44, 10, 44);
  }
}

/** One soil bed, its dampness, weed, pest and the crop growing in it. */
function drawPlot(renderer, garden, index, hovered) {
  const { ctx } = renderer;
  const plot = garden.plots[index];
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const x = GRID_X + col * (PLOT_SIZE + PLOT_GAP);
  const y = GRID_Y + row * (PLOT_SIZE + PLOT_GAP);
  const cx = x + PLOT_SIZE / 2;
  const cy = y + PLOT_SIZE / 2;

  const damp = plot.moisture / 100;
  const soilTop = damp > 0.55 ? '#6b4a2f' : damp > 0.3 ? '#7d5a38' : '#8f6b42';
  ctx.fillStyle = '#5d3f24';
  roundRect(ctx, x + 2, y + 4, PLOT_SIZE, PLOT_SIZE, 14);
  ctx.fill();
  ctx.fillStyle = soilTop;
  roundRect(ctx, x, y, PLOT_SIZE, PLOT_SIZE, 14);
  ctx.fill();
  // Soil ridges.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + (PLOT_SIZE / 3) * i);
    ctx.lineTo(x + PLOT_SIZE - 10, y + (PLOT_SIZE / 3) * i);
    ctx.stroke();
  }
  if (plot.sparkle > 0) {
    ctx.fillStyle = `rgba(120, 200, 255, ${plot.sparkle * 0.5})`;
    circle(ctx, cx - 18, cy + 12, 5);
    circle(ctx, cx + 14, cy - 6, 4);
    circle(ctx, cx + 22, cy + 18, 3);
  }

  if (plot.weed) drawWeed(ctx, cx, cy);
  if (plot.crop) drawCrop(ctx, plot.crop, cx, cy, renderer.time);
  if (plot.crop && plot.crop.pest) drawPest(ctx, cx + 26, cy - 26, renderer.time);

  if (hovered) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, x - 2, y - 2, PLOT_SIZE + 4, PLOT_SIZE + 4, 16);
    ctx.stroke();
  }
  if (plot.crop && cropIsReady(plot)) {
    const pulse = 0.5 + Math.sin(renderer.time * 4) * 0.25;
    ctx.strokeStyle = `rgba(255, 215, 60, ${pulse})`;
    ctx.lineWidth = 4;
    roundRect(ctx, x - 3, y - 3, PLOT_SIZE + 6, PLOT_SIZE + 6, 17);
    ctx.stroke();
  }
}

/** The tooltip over the hovered bed: what grows there and what it needs. */
function drawPlotTooltip(renderer, garden, index) {
  const { ctx } = renderer;
  const plot = garden.plots[index];
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const x = GRID_X + col * (PLOT_SIZE + PLOT_GAP);
  const y = GRID_Y + row * (PLOT_SIZE + PLOT_GAP);
  const cx = x + PLOT_SIZE / 2;
  const w = 196;
  const h = 46;
  const bx = Math.max(8, Math.min(VIEW_WIDTH - w - 8, cx - w / 2));
  const by = y - h - 6;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.97)';
  roundRect(ctx, bx, by, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = '#4a7c2f';
  ctx.lineWidth = 1.5;
  roundRect(ctx, bx, by, w, h, 9);
  ctx.stroke();
  ctx.textAlign = 'left';
  if (plot.weed) {
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Weed', bx + 10, by + 18);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '12px sans-serif';
    ctx.fillText('Clear it with the trowel [2]', bx + 10, by + 36);
    return;
  }
  if (!plot.crop) {
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Empty bed', bx + 10, by + 18);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '12px sans-serif';
    ctx.fillText('Pick a seed below and plant it', bx + 10, by + 36);
    return;
  }
  const crop = plot.crop;
  const def = CROPS[crop.type];
  const stage = stageOf(crop.growth);
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`${def.name} — ${STAGES[stage]}`, bx + 10, by + 18);
  ctx.fillStyle = crop.dead ? '#c0392b' : '#8a7a5a';
  ctx.font = '12px sans-serif';
  let hint;
  if (crop.dead) hint = 'Withered — dig it out [2]';
  else if (crop.pest) hint = 'Aphids! Clear them fast [2]';
  else if (crop.growth >= 1) hint = cropIsGolden(crop) ? 'Golden ★ — click to harvest!' : 'Ready — click to harvest!';
  else if (crop.watered) hint = `Watered ✓ — grows in ${Math.max(1, Math.ceil((1 - crop.growth) * def.growDays))} day(s)`;
  else hint = 'Thirsty — water it today [1]';
  ctx.fillText(hint, bx + 10, by + 36);
}

function drawWeed(ctx, cx, cy) {
  ctx.strokeStyle = '#4e7a2e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const [dx, lean, len] of [[-16, -0.5, 26], [-6, -0.15, 32], [4, 0.2, 30], [15, 0.5, 24]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 22);
    ctx.quadraticCurveTo(cx + dx + lean * 20, cy + 22 - len * 0.6, cx + dx + lean * 30, cy + 22 - len);
    ctx.stroke();
  }
  ctx.fillStyle = '#6a9a3a';
  circle(ctx, cx, cy + 8, 7);
}

function drawPest(ctx, x, y, time) {
  const bob = Math.sin(time * 6 + x) * 2;
  ctx.fillStyle = '#3a2b22';
  circle(ctx, x, y + bob, 6);
  circle(ctx, x - 5, y + 3 + bob, 4);
  circle(ctx, x + 5, y + 3 + bob, 4);
  ctx.strokeStyle = '#3a2b22';
  ctx.lineWidth = 1.5;
  for (const leg of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - 4, y + bob);
    ctx.lineTo(x - 9, y + 6 + leg * 3 + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 4, y + bob);
    ctx.lineTo(x + 9, y + 6 + leg * 3 + bob);
    ctx.stroke();
  }
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', x, y - 12 + bob);
}

/** A crop at its growth stage: seed, sprout, growing, almost, ready. */
function drawCrop(ctx, crop, cx, cy, time) {
  const def = CROPS[crop.type];
  const stage = stageOf(crop.growth);
  const base = cy + 30;
  if (crop.dead) {
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 14, base - 18, cx - 22, base - 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + 12, base - 14, cx + 18, base - 20);
    ctx.stroke();
    ctx.fillStyle = '#8a7a5a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('withered', cx, cy - 34);
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#e8d8a8';
    circle(ctx, cx - 8, base - 4, 3);
    circle(ctx, cx + 6, base - 2, 3);
    circle(ctx, cx, base - 8, 3);
    return;
  }
  const height = stage === 1 ? 16 : stage === 2 ? 30 : stage === 3 ? 44 : 56;
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 2;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = stage >= 3 ? 6 : 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - height * 0.6, cx + sway * 1.4, base - height);
  ctx.stroke();
  leaf(ctx, cx - 10, base - height * 0.45, 13, -0.7, def.leaf);
  leaf(ctx, cx + 10, base - height * 0.6, 13, 0.7, def.leaf);
  if (stage >= 2) leaf(ctx, cx - 8, base - height * 0.75, 11, -0.9, def.leaf);
  if (stage >= 3) leaf(ctx, cx + 9, base - height * 0.85, 10, 0.9, def.leaf);
  if (stage >= 3) {
    // Buds.
    ctx.fillStyle = def.fruit;
    circle(ctx, cx + sway, base - height - 4, 5);
    circle(ctx, cx - 12, base - height + 6, 4);
  }
  if (stage === 4) {
    drawFruit(ctx, crop.type, cx + sway, base - height, def);
    if (cropIsGolden(crop)) {
      // A Golden crop wears its star: watered every day of its life.
      drawStar(ctx, cx + sway, base - height - 24, 8, '#ffd94d');
    }
  }
}

/** A small five-point star. */
function drawStar(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFruit(ctx, type, x, y, def) {
  ctx.fillStyle = def.fruit;
  if (type === 'sunpetal') {
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(angle) * 13, y + Math.sin(angle) * 13, 8, 4, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a2b';
    circle(ctx, x, y, 9);
  } else if (type === 'moonPumpkin') {
    circle(ctx, x - 8, y + 4, 13);
    circle(ctx, x + 8, y + 4, 13);
    circle(ctx, x, y + 2, 14);
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.quadraticCurveTo(x + 4, y - 18, x + 8, y - 16);
    ctx.stroke();
  } else if (type === 'goldenCarrot') {
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 2);
    ctx.lineTo(x + 8, y + 2);
    ctx.lineTo(x, y + 20);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'frostberry') {
    // Frostberry: pale blue berries dusted with snow.
    ctx.fillStyle = '#bfe8ff';
    circle(ctx, x - 9, y + 2, 6);
    circle(ctx, x + 9, y + 2, 6);
    circle(ctx, x, y - 6, 6.5);
    ctx.fillStyle = '#ffffff';
    circle(ctx, x - 10, y, 2.5);
    circle(ctx, x - 1, y - 8, 2.5);
    circle(ctx, x + 8, y + 1, 2);
  } else if (type === 'rubyTomato') {
    circle(ctx, x - 10, y + 2, 8);
    circle(ctx, x + 10, y + 2, 8);
    circle(ctx, x, y - 6, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    circle(ctx, x - 12, y - 1, 2.5);
  } else {
    // Starberry: a cluster of pink berries.
    circle(ctx, x - 9, y + 2, 6);
    circle(ctx, x + 9, y + 2, 6);
    circle(ctx, x, y - 6, 6.5);
    ctx.fillStyle = '#ffd1e0';
    circle(ctx, x - 10, y, 2);
    circle(ctx, x - 1, y - 8, 2);
  }
}

/** The top bar: coins (score), hearts, title and the season calendar. */
function drawTopBar(renderer, garden) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.96)';
  roundRect(ctx, 0, 0, VIEW_WIDTH, 62, 0);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 62, VIEW_WIDTH, 3);

  // Coins = score, top left.
  ctx.fillStyle = '#f5b301';
  circle(ctx, 40, 31, 15);
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('C', 40, 36);
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(garden.coins), 62, 40);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#8a7a5a';
  ctx.fillText('coins', 62, 56);

  // Hearts = lives, in the corner beside the coins.
  for (let i = 0; i < 3; i += 1) {
    drawHeart(ctx, 168 + i * 30, 31, 11, i < garden.hearts ? '#e74c3c' : '#d8cbb8');
  }
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '12px sans-serif';
  ctx.fillText('garden hearts', 158, 56);

  // Title in the middle.
  ctx.fillStyle = '#4a7c2f';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sunpatch Garden', 600, 40);

  // Season calendar, top right: four seasons, six day dots each.
  const seasonNow = seasonIndexOf(garden.day);
  let cx = VIEW_WIDTH - 424;
  ctx.textAlign = 'left';
  for (let s = 0; s < SEASONS.length; s += 1) {
    const active = s === seasonNow;
    ctx.fillStyle = active ? '#4a7c2f' : '#f0e8d5';
    roundRect(ctx, cx, 10, 96, 42, 9);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#2f5d1f';
      ctx.lineWidth = 2;
      roundRect(ctx, cx, 10, 96, 42, 9);
      ctx.stroke();
    }
    ctx.fillStyle = active ? '#ffffff' : '#7a6a4f';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(SEASONS[s].name, cx + 8, 26);
    for (let d = 0; d < 6; d += 1) {
      const done = s < seasonNow || (s === seasonNow && d < dayInSeason(garden.day));
      ctx.fillStyle = done ? (active ? '#ffe27a' : '#c9b98f') : 'rgba(255,255,255,0.75)';
      circle(ctx, cx + 10 + d * 14, 40, 4.5);
    }
    cx += 104;
  }
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${garden.day} of 24`, VIEW_WIDTH - 436, 40);
}

/** The thin day timer under the top bar. */
function drawDayTimer(renderer, garden) {
  const { ctx } = renderer;
  const fraction = Math.max(0, garden.dayTimeLeft / DAY_SECONDS);
  ctx.fillStyle = 'rgba(90, 70, 50, 0.25)';
  roundRect(ctx, GRID_X, 70, GRID_WIDTH, 8, 4);
  ctx.fill();
  ctx.fillStyle = fraction > 0.3 ? '#ffb830' : '#e74c3c';
  roundRect(ctx, GRID_X, 70, GRID_WIDTH * fraction, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ends when the bar runs out — press Space to end the day now · ${weatherLabel(garden.weather)}`, GRID_X, 92);
}

/** The left panel: how to play. The right panel: the season bonus and the order. */
function drawSidePanels(renderer, garden) {
  const { ctx } = renderer;
  const seasonNow = seasonIndexOf(garden.day);
  const inSeason = CROP_ORDER.filter((type) => CROPS[type].season === seasonNow);

  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  roundRect(ctx, 16, 100, 252, 380, 14);
  ctx.fill();
  ctx.fillStyle = '#4a7c2f';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('How to play', 32, 130);
  ctx.fillStyle = '#5a4632';
  ctx.font = '14px sans-serif';
  const lines = [
    'Click a bed with the tool',
    'in hand — or hold & drag',
    'across beds to paint fast:',
    '',
    '1  Watering can — water',
    '    a bed so its crop grows',
    '2  Trowel — clear weeds,',
    '    aphids and dead plants',
    '3–8  Plant a seed',
    '',
    'Click a glowing crop to',
    'harvest it. Water every',
    'day or crops wither.',
    'Watered daily? Golden ★',
    'crops pay ×1.5. Rain',
    'waters free. Space ends',
    'the day.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 32, 156 + i * 19));

  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  roundRect(ctx, VIEW_WIDTH - 268, 100, 252, 330, 14);
  ctx.fill();
  ctx.fillStyle = '#4a7c2f';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`${SEASONS[seasonNow].name} bonus`, VIEW_WIDTH - 252, 130);
  ctx.fillStyle = '#5a4632';
  ctx.font = '14px sans-serif';
  ctx.fillText('These pay double now:', VIEW_WIDTH - 252, 156);
  inSeason.forEach((type, i) => {
    const def = CROPS[type];
    ctx.fillStyle = def.fruit;
    circle(ctx, VIEW_WIDTH - 244, 178 + i * 30, 8);
    ctx.fillStyle = '#5a4632';
    ctx.fillText(`${def.name} — ${def.sellValue * 2} coins`, VIEW_WIDTH - 228, 183 + i * 30);
  });
  // Today's market order: a small target with a bonus for filling it.
  const order = garden.order;
  ctx.fillStyle = '#4a7c2f';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Market order', VIEW_WIDTH - 252, 246);
  ctx.fillStyle = '#5a4632';
  ctx.font = '14px sans-serif';
  if (order) {
    const def = CROPS[order.type];
    if (order.have >= order.need) {
      ctx.fillText(`Filled! +${order.reward} coins`, VIEW_WIDTH - 252, 270);
      ctx.fillStyle = '#8a7a5a';
      ctx.font = '13px sans-serif';
      ctx.fillText('A new order comes tomorrow.', VIEW_WIDTH - 252, 292);
    } else {
      ctx.fillText(`${order.need}× ${def.name} — ${order.have}/${order.need}`, VIEW_WIDTH - 252, 270);
      ctx.fillText(`Reward: ${order.reward} coins`, VIEW_WIDTH - 252, 292);
    }
  }
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '13px sans-serif';
  ctx.fillText('Harvest Festival ends', VIEW_WIDTH - 252, 326);
  ctx.fillText('the year on Day 24.', VIEW_WIDTH - 252, 344);
  ctx.fillText('Keep all 3 hearts to', VIEW_WIDTH - 252, 368);
  ctx.fillText('reach it with a full', VIEW_WIDTH - 252, 386);
  ctx.fillText('garden.', VIEW_WIDTH - 252, 404);
}

/** The bottom belt: tools, seed cards and the harvest basket. */
function drawBelt(renderer, garden, mouse) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.96)';
  roundRect(ctx, 0, BELT_Y, VIEW_WIDTH, VIEW_HEIGHT - BELT_Y, 0);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, BELT_Y, VIEW_WIDTH, 3);

  const cardW = 118;
  const cardH = 76;
  const y = BELT_Y + 12;

  function toolCard(x, label, key, selected, tool, drawIcon) {
    const hovered = mouse.x >= x && mouse.x <= x + cardW && mouse.y >= y && mouse.y <= y + cardH;
    ctx.fillStyle = selected ? '#dcefc4' : hovered ? '#f4ecd6' : '#fffdf4';
    roundRect(ctx, x, y, cardW, cardH, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4a7c2f' : '#d8cbb0';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, x, y, cardW, cardH, 10);
    ctx.stroke();
    drawIcon(x + cardW / 2, y + 26);
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + cardW / 2, y + 56);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '11px sans-serif';
    ctx.fillText(`[${key}]`, x + cardW / 2, y + 70);
    return { x, y, w: cardW, h: cardH, tool };
  }

  const cards = [];
  cards.push(toolCard(16, 'Watering can', '1', garden.tool === TOOL_WATER, TOOL_WATER, (cx, cy) => drawWateringCan(ctx, cx, cy, 1)));
  cards.push(toolCard(142, 'Trowel', '2', garden.tool === TOOL_TROWEL, TOOL_TROWEL, (cx, cy) => {
    ctx.strokeStyle = '#8a8a8a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 10);
    ctx.lineTo(cx + 6, cy - 8);
    ctx.stroke();
    ctx.fillStyle = '#b0b0b0';
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 12);
    ctx.lineTo(cx + 16, cy - 2);
    ctx.lineTo(cx + 8, cy + 6);
    ctx.closePath();
    ctx.fill();
  }));

  let x = 274;
  const seedCardW = 106;
  CROP_ORDER.forEach((type, i) => {
    const def = CROPS[type];
    const selected = garden.tool === TOOL_SEED && garden.seedChoice === type;
    const hovered = mouse.x >= x && mouse.x <= x + seedCardW && mouse.y >= y && mouse.y <= y + cardH;
    ctx.fillStyle = selected ? '#dcefc4' : hovered ? '#f4ecd6' : '#fffdf4';
    roundRect(ctx, x, y, seedCardW, cardH, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4a7c2f' : '#d8cbb0';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, x, y, seedCardW, cardH, 10);
    ctx.stroke();
    ctx.fillStyle = def.fruit;
    circle(ctx, x + 16, y + 17, 8);
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(def.name, x + 28, y + 21);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${def.seedCost} coins · ${def.growDays}d`, x + 12, y + 38);
    ctx.fillText(`Seeds: ${garden.seeds[type]}`, x + 12, y + 54);
    if (def.season === seasonIndexOf(garden.day)) {
      ctx.fillStyle = '#b8860b';
      ctx.fillText('★ in season ×2', x + 12, y + 69);
    } else {
      ctx.fillText(`[${3 + i}]`, x + 12, y + 69);
    }
    cards.push({ x, y, w: seedCardW, h: cardH, seed: type });
    x += seedCardW + 6;
  });

  // Harvest basket, far right: two rows of three crops.
  const basketX = x + 4;
  ctx.fillStyle = '#fffdf4';
  roundRect(ctx, basketX, y, VIEW_WIDTH - basketX - 16, cardH, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8cbb0';
  ctx.lineWidth = 1.5;
  roundRect(ctx, basketX, y, VIEW_WIDTH - basketX - 16, cardH, 10);
  ctx.stroke();
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Harvest basket', basketX + 12, y + 20);
  CROP_ORDER.forEach((type, i) => {
    const bx = basketX + 12 + (i % 3) * 102;
    const by = y + 40 + Math.floor(i / 3) * 24;
    ctx.fillStyle = CROPS[type].fruit;
    circle(ctx, bx + 8, by + 4, 7);
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`×${garden.basket[type]}`, bx + 18, by + 9);
  });
  return cards;
}

/** A heart shape. */
function drawHeart(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.9);
  ctx.bezierCurveTo(x - size * 1.2, y, x - size * 0.6, y - size, x, y - size * 0.3);
  ctx.bezierCurveTo(x + size * 0.6, y - size, x + size * 1.2, y, x, y + size * 0.9);
  ctx.fill();
}

/** The watering can, drawn at `cx, cy` at scale `s`. */
function drawWateringCan(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#5b9bd5';
  roundRect(ctx, -14, -8, 26, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#4a86c2';
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(26, -12);
  ctx.lineTo(28, -6);
  ctx.lineTo(13, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fb3e0';
  circle(ctx, 28, -12, 4);
  ctx.strokeStyle = '#4a86c2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-14, 2, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

/** The tool in hand, following the mouse over the garden. */
function drawCursorTool(renderer, garden, mouse) {
  const { ctx } = renderer;
  const overGarden = mouse.x >= GRID_X - 10 && mouse.x <= GRID_X + GRID_WIDTH + 10
    && mouse.y >= GRID_Y - 10 && mouse.y <= GRID_Y + GRID_HEIGHT + 10;
  if (!overGarden) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (garden.tool === TOOL_WATER) {
    drawWateringCan(ctx, mouse.x + 16, mouse.y - 6, 1.1);
    if (mouse.down) {
      ctx.fillStyle = 'rgba(93, 185, 255, 0.8)';
      for (let i = 0; i < 3; i += 1) circle(ctx, mouse.x + 34 + i * 4, mouse.y + 14 + i * 5, 2.5);
    }
  } else if (garden.tool === TOOL_TROWEL) {
    ctx.strokeStyle = '#7a7a7a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mouse.x + 6, mouse.y + 16);
    ctx.lineTo(mouse.x + 18, mouse.y - 2);
    ctx.stroke();
    ctx.fillStyle = '#b0b0b0';
    ctx.beginPath();
    ctx.moveTo(mouse.x + 18, mouse.y - 6);
    ctx.lineTo(mouse.x + 28, mouse.y + 4);
    ctx.lineTo(mouse.x + 20, mouse.y + 12);
    ctx.closePath();
    ctx.fill();
  } else if (garden.tool === TOOL_SEED) {
    const def = CROPS[garden.seedChoice];
    ctx.fillStyle = '#f7ead0';
    roundRect(ctx, mouse.x + 4, mouse.y - 16, 26, 30, 4);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 1.5;
    roundRect(ctx, mouse.x + 4, mouse.y - 16, 26, 30, 4);
    ctx.stroke();
    ctx.fillStyle = def.fruit;
    circle(ctx, mouse.x + 17, mouse.y - 1, 6);
  }
  ctx.restore();
}

/** Floating "+N coins" texts, water sparkles and rain over the garden. */
function drawEffects(renderer, garden) {
  const { ctx } = renderer;
  for (const particle of garden.particles) {
    ctx.globalAlpha = Math.max(0, particle.life * 1.4);
    ctx.fillStyle = particle.color;
    circle(ctx, particle.x, particle.y, particle.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const floater of garden.floaters) {
    ctx.globalAlpha = Math.min(1, floater.life);
    ctx.fillStyle = floater.color;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
  // Toasts under the top bar.
  ctx.textAlign = 'center';
  garden.toasts.forEach((toastItem, i) => {
    const y = 104 + i * 26;
    ctx.globalAlpha = Math.min(1, toastItem.life);
    ctx.fillStyle = toastItem.kind === 'bad' ? '#c0392b' : toastItem.kind === 'warn' ? '#b8860b' : '#2f7d32';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(toastItem.text, VIEW_WIDTH / 2, y);
  });
  ctx.globalAlpha = 1;
  if (garden.weather === 'rain') drawRainfall(renderer, renderer.time);
}

/** A dim overlay panel with centred lines of text. */
function drawPanel(renderer, title, lines, footer) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(40, 50, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const w = 620;
  const h = 130 + lines.length * 30;
  const x = (VIEW_WIDTH - w) / 2;
  const y = (VIEW_HEIGHT - h) / 2;
  ctx.fillStyle = '#fffbe9';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#4a7c2f';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.fillStyle = '#4a7c2f';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_WIDTH / 2, y + 56);
  ctx.fillStyle = '#5a4632';
  ctx.font = '17px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, y + 96 + i * 30));
  if (footer) {
    ctx.fillStyle = '#8a7a5a';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(footer, VIEW_WIDTH / 2, y + h - 24);
  }
}

function drawTitleScreen(renderer, garden, best) {
  drawPanel(renderer, 'Sunpatch Garden', [
    'Grow a garden from seed to harvest across four seasons.',
    'Water every day, chase the aphids away, and sell your',
    'crops — in-season crops pay double, Golden ones ×1.5.',
    'Rain waters free. Fill the daily market order for a bonus.',
    '',
    `Best harvest so far: ${best} coins`,
  ], 'Press Enter or click to start');
}

function drawPausedScreen(renderer) {
  drawPanel(renderer, 'Paused', ['Take a breath. The garden waits.'], 'Press P or Enter to keep gardening');
}

function drawOverScreen(renderer, garden, best) {
  const title = garden.festival ? 'Harvest Festival!' : 'The garden faded…';
  const lines = garden.festival
    ? [
      'You made it through all four seasons!',
      `Final score: ${garden.coins} coins`,
      `Crops harvested: ${garden.stats.harvested}   ·   Golden crops: ${garden.stats.golden}`,
      `Market orders filled: ${garden.stats.ordersDone}   ·   Aphids cleared: ${garden.stats.pestsCleared}`,
      `Seeds planted: ${garden.stats.planted}   ·   Coins earned: ${garden.stats.earned}`,
      '',
      `Best harvest so far: ${best} coins`,
    ]
    : [
      'All three garden hearts are gone.',
      `Final score: ${garden.coins} coins`,
      `You reached Day ${garden.day} of 24   ·   Crops harvested: ${garden.stats.harvested}`,
      `Golden crops: ${garden.stats.golden}   ·   Market orders filled: ${garden.stats.ordersDone}`,
      `Coins earned: ${garden.stats.earned}   ·   Seeds planted: ${garden.stats.planted}`,
      '',
      `Best harvest so far: ${best} coins`,
    ];
  drawPanel(renderer, title, lines, 'Press Enter to play again');
}

/** Paint one frame. `screen` is one of the SCREEN_* constants. */
export function draw(renderer, garden, screen, best, mouse) {
  const { ctx } = renderer;
  renderer.time += 1 / 60;
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawBackdrop(renderer, seasonIndexOf(garden.day));
  drawAmbientLife(renderer, seasonIndexOf(garden.day), garden.weather, renderer.time);
  const hovered = screen === SCREEN_PLAY ? hoverPlotIndex(mouse) : -1;
  for (let i = 0; i < garden.plots.length; i += 1) drawPlot(renderer, garden, i, i === hovered);
  if (hovered >= 0) drawPlotTooltip(renderer, garden, hovered);
  drawSidePanels(renderer, garden);
  drawTopBar(renderer, garden);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawDayTimer(renderer, garden);
  const beltCards = drawBelt(renderer, garden, mouse);
  drawEffects(renderer, garden);
  if (screen === SCREEN_PLAY) drawCursorTool(renderer, garden, mouse);
  if (screen === SCREEN_TITLE) drawTitleScreen(renderer, garden, best);
  else if (screen === SCREEN_PAUSED) drawPausedScreen(renderer);
  else if (screen === SCREEN_OVER) drawOverScreen(renderer, garden, best);
  return beltCards;
}

/** Which plot the mouse is over, or -1. */
export function hoverPlotIndex(mouse) {
  const col = Math.floor((mouse.x - GRID_X) / (PLOT_SIZE + PLOT_GAP));
  const row = Math.floor((mouse.y - GRID_Y) / (PLOT_SIZE + PLOT_GAP));
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
  const withinX = mouse.x - (GRID_X + col * (PLOT_SIZE + PLOT_GAP)) <= PLOT_SIZE;
  const withinY = mouse.y - (GRID_Y + row * (PLOT_SIZE + PLOT_GAP)) <= PLOT_SIZE;
  if (!withinX || !withinY) return -1;
  return row * GRID_COLS + col;
}
