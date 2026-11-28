// Rescued turkeys follow the player in a line, trailing the path it walked.
// Each one is a little smaller and a different colour from the hero turkey.
import { HUD_H, TILE } from './config.js';

export const FOLLOWER_COLORS = [
  { body: '#f2ede4', dark: '#cfc8b8', name: 'Snowball' },
  { body: '#3a3230', dark: '#241f1d', name: 'Midnight' },
  { body: '#b98a4a', dark: '#96682f', name: 'Honey' },
];

export function createFollowers() {
  return {
    trail: [], // {x, y, room} positions the player has passed through
    list: [], // {color, name, x, y, room, stepPhase}
  };
}

export function addFollower(followers, player, room) {
  const index = followers.list.length;
  const color = FOLLOWER_COLORS[index % FOLLOWER_COLORS.length];
  followers.list.push({
    color,
    name: color.name,
    x: player.x,
    y: player.y,
    room,
    stepPhase: 0,
  });
}

export function updateFollowers(followers, player, room, dt) {
  followers.trail.push({ x: player.x, y: player.y, room });
  if (followers.trail.length > 400) followers.trail.shift();
  followers.list.forEach((follower, i) => {
    const back = Math.min(followers.trail.length - 1, (i + 1) * 20);
    const spot = followers.trail[followers.trail.length - 1 - back];
    if (!spot) return;
    if (spot.room !== follower.room) {
      // The player changed rooms: the line hurries through the door behind it.
      follower.x = player.x;
      follower.y = player.y;
      follower.room = spot.room;
      return;
    }
    const dx = spot.x - follower.x;
    const dy = spot.y - follower.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const speed = Math.min(dist, 260 * dt);
      follower.x += (dx / dist) * speed;
      follower.y += (dy / dist) * speed;
      follower.stepPhase += dt * 10;
    }
    follower.room = spot.room;
  });
}

export function snapFollowersToPlayer(followers, player, room) {
  followers.trail = [];
  followers.list.forEach((follower, i) => {
    follower.x = Math.max(24, Math.min(936, player.x - (i + 1) * (TILE - 6)));
    follower.y = Math.max(HUD_H + 24, Math.min(HUD_H + 456, player.y));
    follower.room = room;
  });
}
