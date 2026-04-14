const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const gameOverBox = document.getElementById("gameOverBox");

// 🎯 RESPONSIVE SIZE
let grid = 20;

function resizeGame() {
  let size;

  if (window.innerWidth < 600) {
    size = Math.min(window.innerWidth, window.innerHeight) * 0.95;
  } else if (window.innerWidth < 1024) {
    size = Math.min(window.innerWidth, window.innerHeight) * 0.8;
  } else {
    size = 600;
  }

  size = Math.floor(size / 20) * 20;

  canvas.width = size;
  canvas.height = size;

  grid = canvas.width / 20;
}

resizeGame();
window.addEventListener("resize", resizeGame);

// 🚫 STOP SCROLL
document.body.style.margin = "0";
document.body.style.overflow = "hidden";
document.body.style.touchAction = "none";

// GAME STATE
let snake, apple, obstacles;
let count = 0;
let speed = 6;
let score = 0;
let isPaused = false;

// HIGH SCORE
let highScore = localStorage.getItem("snakeHigh") || 0;
highScoreEl.textContent = highScore;

// 🔊 SOUND EFFECT
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, duration) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.frequency.value = freq;
  osc.type = "square";

  osc.start();

  gain.gain.setValueAtTime(1, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.stop(audioCtx.currentTime + duration);
}

// 🎵 BACKGROUND MUSIC (NO MP3)
let musicOn = true;
let musicOsc, musicGain, musicCtx, musicInterval;

function startMusic() {
  if (!musicOn || musicOsc) return;

  musicCtx = new (window.AudioContext || window.webkitAudioContext)();

  musicOsc = musicCtx.createOscillator();
  musicGain = musicCtx.createGain();

  musicOsc.connect(musicGain);
  musicGain.connect(musicCtx.destination);

  musicOsc.type = "sine";
  musicGain.gain.value = 0.03;

  musicOsc.start();

  let notes = [220, 247, 262, 294];

  musicInterval = setInterval(() => {
    let note = notes[Math.floor(Math.random() * notes.length)];
    musicOsc.frequency.setValueAtTime(note, musicCtx.currentTime);
  }, 500);
}

function stopMusic() {
  if (musicOsc) {
    musicOsc.stop();
    musicOsc = null;
    clearInterval(musicInterval);
  }
}

function toggleMusic() {
  musicOn = !musicOn;
  musicOn ? startMusic() : stopMusic();
}

// START GAME
function startGame() {
  gameOverBox.classList.add("hidden");

  let level = parseInt(document.getElementById("level").value);
  speed = parseInt(document.getElementById("difficulty").value);

  snake = {
    x: grid * 8,
    y: grid * 8,
    dx: grid,
    dy: 0,
    cells: [],
    maxCells: 4
  };

  apple = randomPos();
  obstacles = generateObstacles(level);

  score = 0;
  count = 0;
  isPaused = false;

  scoreEl.textContent = score;

  startMusic();
}

// CONTROLS
function pauseGame() {
  isPaused = true;
}

function resumeGame() {
  isPaused = false;
}

function quitGame() {
  snake = null;
  stopMusic();
  gameOverBox.classList.add("hidden");
}

// RANDOM POSITION
function randomPos() {
  let cols = canvas.width / grid;
  let rows = canvas.height / grid;

  return {
    x: Math.floor(Math.random() * cols) * grid,
    y: Math.floor(Math.random() * rows) * grid
  };
}

// OBSTACLES
function generateObstacles(level) {
  let arr = [];
  for (let i = 0; i < level * 3; i++) {
    arr.push(randomPos());
  }
  return arr;
}

// GAME LOOP
function loop() {
  requestAnimationFrame(loop);

  if (!snake || isPaused) return;

  if (++count < speed) return;
  count = 0;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  snake.x += snake.dx;
  snake.y += snake.dy;

  if (snake.x < 0) snake.x = canvas.width - grid;
  if (snake.x >= canvas.width) snake.x = 0;
  if (snake.y < 0) snake.y = canvas.height - grid;
  if (snake.y >= canvas.height) snake.y = 0;

  snake.cells.unshift({ x: snake.x, y: snake.y });

  if (snake.cells.length > snake.maxCells) {
    snake.cells.pop();
  }

  // APPLE
  ctx.fillStyle = "red";
  ctx.fillRect(apple.x, apple.y, grid, grid);

  // OBSTACLES
  ctx.fillStyle = "gray";
  obstacles.forEach(o => {
    ctx.fillRect(o.x, o.y, grid, grid);
    if (snake.x === o.x && snake.y === o.y) gameOver();
  });

  // SNAKE
  ctx.fillStyle = "cyan";
  snake.cells.forEach((cell, index) => {

    ctx.fillRect(cell.x, cell.y, grid - 1, grid - 1);

    if (cell.x === apple.x && cell.y === apple.y) {
      snake.maxCells++;
      score++;
      scoreEl.textContent = score;
      playSound(600, 0.1);
      apple = randomPos();
    }

    for (let i = index + 1; i < snake.cells.length; i++) {
      let other = snake.cells[i];
      if (other && cell.x === other.x && cell.y === other.y) {
        gameOver();
      }
    }
  });

  // TEXT
  ctx.fillStyle = "white";
  ctx.font = "12px Arial";
  ctx.fillText("Created by Timmy Abbul", 10, canvas.height - 10);

  if (isPaused) {
    ctx.font = "20px Arial";
    ctx.fillText("PAUSED", canvas.width / 2 - 40, canvas.height / 2);
  }
}

// GAME OVER
function gameOver() {
  playSound(100, 0.3);
  stopMusic();

  if (score > highScore) {
    highScore = score;
    localStorage.setItem("snakeHigh", highScore);
    highScoreEl.textContent = highScore;
  }

  gameOverBox.classList.remove("hidden");
  snake = null;
}

// KEYBOARD
document.addEventListener("keydown", e => {
  if (!snake) return;

  if (e.key === "ArrowLeft" && snake.dx === 0) {
    snake.dx = -grid; snake.dy = 0;
  } else if (e.key === "ArrowUp" && snake.dy === 0) {
    snake.dy = -grid; snake.dx = 0;
  } else if (e.key === "ArrowRight" && snake.dx === 0) {
    snake.dx = grid; snake.dy = 0;
  } else if (e.key === "ArrowDown" && snake.dy === 0) {
    snake.dy = grid; snake.dx = 0;
  }

  if (e.key.toLowerCase() === "p") isPaused = !isPaused;
});

// TOUCH
let startX = 0, startY = 0;

canvas.addEventListener("touchstart", e => {
  e.preventDefault();
  startX = e.touches[0].clientX;
  startY = e.touches[0].clientY;
}, { passive: false });

canvas.addEventListener("touchend", e => {
  e.preventDefault();
  if (!snake) return;

  let dx = e.changedTouches[0].clientX - startX;
  let dy = e.changedTouches[0].clientY - startY;

  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > 0 && snake.dx === 0) {
      snake.dx = grid; snake.dy = 0;
    } else if (dx < 0 && snake.dx === 0) {
      snake.dx = -grid; snake.dy = 0;
    }
  } else {
    if (dy > 0 && snake.dy === 0) {
      snake.dy = grid; snake.dx = 0;
    } else if (dy < 0 && snake.dy === 0) {
      snake.dy = -grid; snake.dx = 0;
    }
  }
}, { passive: false });

// START LOOP
requestAnimationFrame(loop);