// AABB и разрешение столкновений игрока с платформами
export function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function findLandingPlatform(player, platforms, prevBottom, newBottom) {
  let best = null;
  for (const p of platforms) {
    if (player.x + player.w <= p.x) continue;
    if (player.x >= p.x + p.w) continue;
    if (prevBottom <= p.y + 0.001 && newBottom >= p.y) {
      if (!best || p.y < best.y) best = p;
    }
  }
  return best;
}

function findCeilingPlatform(player, platforms, prevTop, newTop) {
  let best = null;
  for (const p of platforms) {
    if (player.x + player.w <= p.x) continue;
    if (player.x >= p.x + p.w) continue;
    if (prevTop >= p.y + p.h - 0.001 && newTop <= p.y + p.h) {
      if (!best || p.y + p.h > best.y + best.h) best = p;
    }
  }
  return best;
}

export function resolvePlayerPlatforms(player, platforms, dt) {
  // X
  const nextX = player.x + player.vx * dt;
  player.x = nextX;

  for (const p of platforms) {
    if (!aabb(player, p)) continue;
    if (player.vx > 0) player.x = p.x - player.w;
    else if (player.vx < 0) player.x = p.x + p.w;
    player.vx = 0;
  }

  // Y
  const prevY = player.y;
  const prevBottom = prevY + player.h;
  const prevTop = prevY;
  const nextY = prevY + player.vy * dt;
  const newBottom = nextY + player.h;
  const newTop = nextY;

  player.onGround = false;

  if (player.vy >= 0) {
    const lander = findLandingPlatform(player, platforms, prevBottom, newBottom);
    if (lander) {
      player.y = lander.y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else {
      player.y = nextY;
      for (const p of platforms) {
        if (!aabb(player, p)) continue;
        if (player.y + player.h <= p.y + 1) continue;
        if (prevBottom <= p.y + 4) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.onGround = true;
        }
      }
    }
  } else {
    const ceiling = findCeilingPlatform(player, platforms, prevTop, newTop);
    if (ceiling) {
      player.y = ceiling.y + ceiling.h;
      player.vy = 0;
    } else {
      player.y = nextY;
    }
  }
}