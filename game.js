const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const TILE = 32;
const GRID = 15;

const TILES = {
  FLOOR: 0,
  WALL: 1,
  TRAP: 2,
  HEAL: 3,
  EXIT: 4,
  KEY: 5
};

let map, enemies, visible, gameOver, exitUnlocked;

const player = {
  x: 0,
  y: 0,
  hp: 5,
  maxHp: 5,
  vision: 4,
  hasKey: false
};

function init() {
  gameOver = false;
  exitUnlocked = false;
  player.hp = player.maxHp;
  player.hasKey = false;

  generateMap();
  spawnPlayer();
  spawnEnemies();
  updateVisibility();
  render();
  updateUI("Explore the dungeon.");
}

function generateMap() {
  map = [];
  visible = [];

  for (let y = 0; y < GRID; y++) {
    map[y] = [];
    visible[y] = [];
    for (let x = 0; x < GRID; x++) {
      map[y][x] = Math.random() < 0.18 ? TILES.WALL : TILES.FLOOR;
      visible[y][x] = false;
    }
  }

  placeRandom(TILES.KEY);
  placeRandom(TILES.EXIT);
  for (let i = 0; i < 5; i++) placeRandom(TILES.TRAP);
  for (let i = 0; i < 3; i++) placeRandom(TILES.HEAL);
}

function placeRandom(type) {
  let x, y;
  do {
    x = rand();
    y = rand();
  } while (map[y][x] !== TILES.FLOOR);
  map[y][x] = type;
}

function spawnPlayer() {
  do {
    player.x = rand();
    player.y = rand();
  } while (map[player.y][player.x] !== TILES.FLOOR);
}

function spawnEnemies() {
  enemies = [];
  for (let i = 0; i < 4; i++) {
    let x, y;
    do {
      x = rand();
      y = rand();
    } while (map[y][x] !== TILES.FLOOR);
    enemies.push({
      x,
      y,
      hp: 2,
      type: Math.random() < 0.5 ? "random" : "hunter"
    });
  }
}

function rand() {
  return Math.floor(Math.random() * GRID);
}

function updateVisibility() {
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const dx = x - player.x;
      const dy = y - player.y;
      if (Math.sqrt(dx * dx + dy * dy) <= player.vision) {
        visible[y][x] = true;
      }
    }
  }
}

function tryMove(dx, dy) {
  if (gameOver) return;

  const nx = player.x + dx;
  const ny = player.y + dy;

  if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) return;
  if (map[ny][nx] === TILES.WALL) return;

  const enemy = enemies.find(e => e.x === nx && e.y === ny);
  if (enemy) {
    enemy.hp--;
    updateUI("You hit an enemy.");
    if (enemy.hp <= 0) {
      enemies = enemies.filter(e => e !== enemy);
      updateUI("Enemy defeated.");
    }
  } else {
    player.x = nx;
    player.y = ny;
    handleTile();
  }

  enemiesTurn();
  updateVisibility();
  render();
}

function handleTile() {
  const tile = map[player.y][player.x];

  if (tile === TILES.TRAP) {
    player.hp--;
    map[player.y][player.x] = TILES.FLOOR;
    updateUI("You stepped on a trap.");
  }

  if (tile === TILES.HEAL) {
    player.hp = Math.min(player.maxHp, player.hp + 2);
    map[player.y][player.x] = TILES.FLOOR;
    updateUI("You feel restored.");
  }

  if (tile === TILES.KEY) {
    player.hasKey = true;
    map[player.y][player.x] = TILES.FLOOR;
    exitUnlocked = true;
    updateUI("You found the key.");
  }

  if (tile === TILES.EXIT) {
    if (exitUnlocked) {
      updateUI("You escaped the dungeon.");
      gameOver = true;
    } else {
      updateUI("The exit is locked.");
    }
  }

  if (player.hp <= 0) die();
}

function enemiesTurn() {
  enemies.forEach(e => {
    let dx = 0, dy = 0;

    if (e.type === "hunter") {
      dx = Math.sign(player.x - e.x);
      dy = Math.sign(player.y - e.y);
    } else {
      dx = Math.floor(Math.random() * 3) - 1;
      dy = Math.floor(Math.random() * 3) - 1;
    }

    const nx = e.x + dx;
    const ny = e.y + dy;

    if (nx === player.x && ny === player.y) {
      player.hp--;
      updateUI("An enemy hit you.");
      if (player.hp <= 0) die();
    } else if (
      nx >= 0 && ny >= 0 &&
      nx < GRID && ny < GRID &&
      map[ny][nx] !== TILES.WALL &&
      !enemies.some(o => o !== e && o.x === nx && o.y === ny)
    ) {
      e.x = nx;
      e.y = ny;
    }
  });
}

function die() {
  gameOver = true;
  updateUI("You died. Press R to restart.");
}

function updateUI(text) {
  document.getElementById("hp").textContent =
    "HP: " + "♥".repeat(player.hp);
  document.getElementById("info").textContent = text;
}

function drawTile(x, y, type) {
  const px = x * TILE;
  const py = y * TILE;

  const colors = {
    0: "#222",
    1: "#555",
    2: "#933",
    3: "#393",
    4: exitUnlocked ? "#ff0" : "#444",
    5: "#0ff"
  };

  ctx.fillStyle = colors[type];
  ctx.fillRect(px, py, TILE, TILE);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (!visible[y][x]) {
        ctx.fillStyle = "#000";
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      } else {
        drawTile(x, y, map[y][x]);
      }
    }
  }

  enemies.forEach(e => {
    if (visible[e.y][e.x]) {
      ctx.fillStyle = "#c33";
      ctx.fillRect(e.x * TILE, e.y * TILE, TILE, TILE);
    }
  });

  ctx.fillStyle = "#6cf";
  ctx.fillRect(player.x * TILE, player.y * TILE, TILE, TILE);
}

window.addEventListener("keydown", e => {
  if (e.key === "ArrowUp") tryMove(0, -1);
  if (e.key === "ArrowDown") tryMove(0, 1);
  if (e.key === "ArrowLeft") tryMove(-1, 0);
  if (e.key === "ArrowRight") tryMove(1, 0);

  if (e.key.toLowerCase() === "r" && gameOver) init();
});

init();
