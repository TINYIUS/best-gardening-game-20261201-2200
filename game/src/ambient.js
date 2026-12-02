// The living air above the beds: butterflies in spring and summer, falling
// leaves in autumn, snowflakes in winter, and rain streaks on a rainy day.
// Everything here is drawn from the clock, so it costs no game state and
// never changes what the player can do — it only makes the garden feel alive.
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

/** A butterfly: two flapping wings on a drifting path. */
function drawButterfly(ctx, x, y, flap, color) {
  const wing = 6 + Math.sin(flap) * 4;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x - wing * 0.6, y, wing, 4.5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + wing * 0.6, y, wing, 4.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(x - 1, y - 4, 2, 8);
}

/** Butterflies, leaves and snow, by season — drawn behind the beds. */
export function drawAmbientLife(renderer, season, weather, time) {
  const { ctx } = renderer;
  if (season === 0 || season === 1) {
    // Spring and summer butterflies over the lawn.
    const colors = ['#ff9ecf', '#ffb84d', '#c9a7ff'];
    for (let i = 0; i < 3; i += 1) {
      const x = 180 + ((time * (14 + i * 5) + i * 430) % 950);
      const y = 110 + Math.sin(time * 0.9 + i * 2.1) * 26 + i * 30;
      drawButterfly(ctx, x, y, time * 9 + i * 2, colors[i]);
    }
  } else if (season === 2) {
    // Autumn leaves drifting down past the fence.
    ctx.fillStyle = '#d97b2f';
    for (let i = 0; i < 8; i += 1) {
      const fall = (time * (22 + i * 3) + i * 173) % 640;
      const x = 120 + ((i * 157 + Math.sin(time * 0.7 + i) * 40 + 1280) % 1080);
      ctx.save();
      ctx.translate(x, 90 + fall);
      ctx.rotate(Math.sin(time + i * 1.7) * 0.8);
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Winter snowflakes, always, and thicker when it snows.
    const count = weather === 'snow' ? 60 : 26;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < count; i += 1) {
      const fall = (time * (16 + (i % 5) * 4) + i * 97) % 660;
      const x = (i * 211 + Math.sin(time * 0.5 + i) * 24 + 1280) % VIEW_WIDTH;
      ctx.beginPath();
      ctx.arc(x, 60 + fall, 2 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Rain streaks over the garden, drawn after the beds and the HUD. */
export function drawRainfall(renderer, time) {
  const { ctx } = renderer;
  ctx.strokeStyle = 'rgba(160, 200, 240, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i += 1) {
    const fall = (time * 320 + i * 89) % 760;
    const x = (i * 173 + fall * 0.25) % (VIEW_WIDTH + 40);
    ctx.beginPath();
    ctx.moveTo(x, fall - 40);
    ctx.lineTo(x - 9, fall - 22);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(90, 110, 140, 0.10)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}
