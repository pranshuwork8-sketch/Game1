const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const TILE = 32;
const GRID = 15;

const TILE_TYPES = {
  FLOOR: 0,
  WALL: 1,
  EXIT: 2
};

let map = [];
let enemies = [];
let particles = [];
let gameState = "playing"; // playing | dead | win
let exitUnlocked = false;
let frame = 0;

const player = {
  x: 1,
  y: 1,
  hp: 5,
  maxHp: 5,
  attackCooldown: 0,
  squash: 0
};

/* ======================
   INITIALIZATION
====================== */
function init() {
  gameState = "playing";
  exitUnlocked = false;
  enemies = [];
  particles = [];
  player.hp = player.maxHp;
  player.attackCooldown = 0;

  generateDungeon();
  spawnPlayer();
  spawnEnemies();
  updateUI("Clear the dungeon.");
  render();
}

/* ======================
   DUNGEON GENERATION
====================== */
function generateDungeon() {
  map = Array.from({ length: GRID }, () =>
    Array.from({ length: GRID }, () => TILE_TYPES.WALL)
  );

  const rooms = [];
  for (let i = 0; i < 4; i++) {
    const w = rand(4, 6);
    const h = rand(4, 6);
    const x = rand(1, GRID - w - 1);
    const y = rand(1, GRID - h - 1);
    carveRoom(x, y, w, h);
    rooms.push({ x, y, w, h });
  }

  for (let i = 1; i < rooms.length; i++) {
    connectRooms(rooms[i - 1], rooms[i]);
  }

  const last = rooms[rooms.length - 1];
  map[last.y + 1][last.x + 1] = TILE_TYPES.EXIT;
}

function carveRoom(x, y, w, h) {
  for (let i = y; i < y + h; i++) {
    for (let j = x; j < x + w; j++) {
      map[i][j] = TILE_TYPES.FLOOR;
    }
  }
}

function connectRooms(a, b) {
  let x = a.x + Math.floor(a.w / 2);
  let y = a.y + Math.floor(a.h / 2);
  const tx = b.x + Math.floor(b.w / 2);
  const ty = b.y + Math.floor(b.h / 2);

  while (x !== tx) {
    map[y][x] = TILE_TYPES.FLOOR;
    x += Math.sign(tx - x);
  }
  while (y !== ty) {
    map[y][x] = TILE_TYPES.FLOOR;
    y += Math.sign(ty - y);
  }
}

/* ======================
   SPAWNING
====================== */
function spawnPlayer() {
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (map[y][x] === TILE_TYPES.FLOOR) {
        player.x = x;
        player.y = y;
        return;
      }
    }
  }
}

function spawnEnemies() {
  for (let i = 0; i < 5; i++) {
    let x, y;
    do {
      x = rand(0, GRID - 1);
      y = rand(0, GRID - 1);
    } while (map[y][x] !== TILE_TYPES.FLOOR);

    enemies.push({
      x,
      y,
      hp: Math.random() < 0.5 ? 1 : 3,
      type: Math.random() < 0.5 ? "fast" : "tank",
      flash: 0
    });
  }
}

/* ======================
   GAMEPLAY
====================== */
function tryMove(dx, dy) {
  if (gameState !== "playing") return;

  const nx = player.x + dx;
  const ny = player.y + dy;

  if (map[ny][nx] === TILE_TYPES.WALL) return;

  const enemy = enemies.find(e => e.x === nx && e.y === ny);

  if (enemy && player.attackCooldown === 0) {
    enemy.hp--;
    enemy.flash = 5;
    player.attackCooldown = 8;
    player.squash = 1;
    spawnParticle(nx, ny, "-1");

    if (enemy.hp <= 0) {
      enemies = enemies.filter(e => e !== enemy);
      if (enemies.length === 0) {
        exitUnlocked = true;
        updateUI("Exit unlocked!");
      }
    }
  } else if (!enemy) {
    player.x = nx;
    player.y = ny;
  }

  enemiesTurn();
  render();
}

function enemiesTurn() {
  enemies.forEach(e => {
    if (e.type === "tank" && frame % 2 !== 0) return;

    const dx = Math.sign(player.x - e.x);
    const dy = Math.sign(player.y - e.y);

    const nx = e.x + dx;
    const ny = e.y + dy;

    if (nx === player.x && ny === player.y) {
      player.hp--;
      spawnParticle(player.x, player.y, "-1");
      if (player.hp <= 0) die();
    } else if (map[ny][nx] === TILE_TYPES.FLOOR) {
      e.x = nx;
      e.y = ny;
    }
  });
}

function die() {
  gameState = "dead";
  updateUI("You died. Press R.");
}

/* ======================
   PARTICLES
====================== */
function spawnParticle(x, y, text) {
  particles.push({
    x: x * TILE + TILE / 2,
    y: y * TILE + TILE / 2,
    text,
    life: 30
  });
}

/* ======================
   RENDERING
====================== */
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      ctx.fillStyle =
        map[y][x] === TILE_TYPES.WALL ? "#2a2a2a" :
        map[y][x] === TILE_TYPES.EXIT ? (exitUnlocked ? "#ffe066" : "#444") :
        "#161616";
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }

  enemies.forEach(e => {
    ctx.fillStyle = e.flash ? "#fff" : (e.type === "tank" ? "#933" : "#c44");
    e.flash && e.flash--;
    ctx.fillRect(e.x * TILE + 6, e.y * TILE + 6, 20, 20);
  });

  const size = player.squash ? 26 : 22;
  player.squash *= 0.6;
  ctx.fillStyle = "#6ecfff";
  ctx.beginPath();
  ctx.roundRect(
    player.x * TILE + (TILE - size) / 2,
    player.y * TILE + (TILE - size) / 2,
    size,
    size,
    6
  );
  ctx.fill();

  particles.forEach(p => {
    ctx.fillStyle = "#fff";
    ctx.fillText(p.text, p.x, p.y -= 0.5);
    p.life--;
  });
  particles = particles.filter(p => p.life > 0);

  player.attackCooldown && player.attackCooldown--;
  frame++;
}

/* ======================
   INPUT
====================== */
window.addEventListener("keydown", e => {
  if (e.key === "ArrowUp") tryMove(0, -1);
  if (e.key === "ArrowDown") tryMove(0, 1);
  if (e.key === "ArrowLeft") tryMove(-1, 0);
  if (e.key === "ArrowRight") tryMove(1, 0);
  if (e.key.toLowerCase() === "r") init();
});

/* ======================
   UI
====================== */
function updateUI(text) {
  document.getElementById("hp").textContent =
    "HP: " + "♥".repeat(player.hp);
  document.getElementById("msg").textContent = text;
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

init();
