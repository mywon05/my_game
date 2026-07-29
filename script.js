"use strict";

const GRAVITY = 1050;
const JUMP_SPEED = -390;
const HORIZONTAL_PUSH = 230;
const HORIZONTAL_DRAG = 0.985;
const MAX_HORIZONTAL_SPEED = 340;
const DOT_RADIUS = 10;

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const scoreElement = document.querySelector("#score");
const bestScoreElement = document.querySelector("#best-score");
const messageElement = document.querySelector("#game-message");
const messageTextElement = document.querySelector("#message-text");
const gameOverElement = document.querySelector("#game-over");
const jumpButton = document.querySelector("#jump-button");
const leftButton = document.querySelector("#left-button");
const rightButton = document.querySelector("#right-button");

let status = "ready";
let score = 0;
let bestScore = Number.parseInt(
  localStorage.getItem("keep-it-up-best") || "0",
  10,
);
let width = 0;
let height = 0;
let previousTime = performance.now();
let physics = {
  x: 0,
  y: 0,
  velocity: 0,
  horizontalVelocity: 0,
  startedAt: 0,
};

if (!Number.isFinite(bestScore)) {
  bestScore = 0;
}

bestScoreElement.textContent = formatScore(bestScore);

function formatScore(value) {
  return String(value).padStart(3, "0");
}

function updateStatus(nextStatus) {
  status = nextStatus;
  messageElement.className = `game-message ${status}`;

  if (status === "ready") {
    gameOverElement.hidden = true;
    messageTextElement.textContent = "PRESS ENTER TO BEGIN";
  } else if (status === "playing") {
    gameOverElement.hidden = true;
    messageTextElement.textContent = "KEEP IT UP";
  } else {
    gameOverElement.hidden = false;
    messageTextElement.textContent = "LINE TOUCHED — PRESS ENTER TO RETRY";
  }
}

function jump() {
  if (status !== "playing") {
    const lineY = height - 58;

    physics = {
      x: width / 2,
      y: lineY - 92,
      velocity: JUMP_SPEED,
      horizontalVelocity: 0,
      startedAt: performance.now(),
    };

    score = 0;
    scoreElement.textContent = formatScore(score);
    updateStatus("playing");
    return;
  }

  physics.velocity = JUMP_SPEED;
}

function moveLeft() {
  moveHorizontally(-1);
}

function moveRight() {
  moveHorizontally(1);
}

function moveHorizontally(direction) {
  if (status !== "playing") {
    startWithoutJump();
  }

  physics.horizontalVelocity = Math.max(
    -MAX_HORIZONTAL_SPEED,
    Math.min(
      MAX_HORIZONTAL_SPEED,
      physics.horizontalVelocity + HORIZONTAL_PUSH * direction,
    ),
  );
}

function startWithoutJump() {
  const lineY = height - 58;

  physics = {
    x: width / 2,
    y: lineY - 92,
    velocity: 0,
    horizontalVelocity: 0,
    startedAt: performance.now(),
  };

  score = 0;
  scoreElement.textContent = formatScore(score);
  updateStatus("playing");
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  if (status !== "playing") {
    physics.x = width / 2;
    physics.y = height - 150;
  }
}

function endGame(lineY) {
  physics.y = lineY - DOT_RADIUS;
  updateStatus("dead");

  if (score > bestScore) {
    bestScore = score;
    bestScoreElement.textContent = formatScore(bestScore);
    localStorage.setItem("keep-it-up-best", String(bestScore));
  }
}

function updateGame(currentTime, deltaTime, lineY) {
  if (status !== "playing") {
    return;
  }

  physics.velocity += GRAVITY * deltaTime;
  physics.y += physics.velocity * deltaTime;
  physics.x += physics.horizontalVelocity * deltaTime;
  physics.horizontalVelocity *= Math.pow(HORIZONTAL_DRAG, deltaTime * 60);

  if (physics.x - DOT_RADIUS < 0) {
    physics.x = DOT_RADIUS;
    physics.horizontalVelocity = Math.abs(physics.horizontalVelocity) * 0.45;
  } else if (physics.x + DOT_RADIUS > width) {
    physics.x = width - DOT_RADIUS;
    physics.horizontalVelocity =
      -Math.abs(physics.horizontalVelocity) * 0.45;
  }

  if (physics.y - DOT_RADIUS < 14) {
    physics.y = 14 + DOT_RADIUS;
    physics.velocity = Math.max(physics.velocity, 90);
  }

  const nextScore = Math.floor((currentTime - physics.startedAt) / 100);

  if (nextScore !== score) {
    score = nextScore;
    scoreElement.textContent = formatScore(score);
  }

  if (physics.y + DOT_RADIUS >= lineY) {
    endGame(lineY);
  }
}

function drawGame(lineY) {
  context.clearRect(0, 0, width, height);

  const glow = context.createRadialGradient(
    physics.x,
    physics.y,
    0,
    physics.x,
    physics.y,
    150,
  );

  glow.addColorStop(0, "rgba(255, 106, 74, 0.13)");
  glow.addColorStop(1, "rgba(255, 106, 74, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  context.beginPath();
  context.moveTo(0, lineY);
  context.lineTo(width, lineY);
  context.strokeStyle =
    status === "dead" ? "#ff5c4d" : "rgba(244, 239, 229, 0.74)";
  context.lineWidth = status === "dead" ? 3 : 2;
  context.stroke();

  context.beginPath();
  context.arc(physics.x, physics.y, DOT_RADIUS, 0, Math.PI * 2);
  context.fillStyle = "#ff6a4a";
  context.shadowColor = "rgba(255, 106, 74, 0.8)";
  context.shadowBlur = status === "playing" ? 22 : 12;
  context.fill();
  context.shadowBlur = 0;
}

function gameLoop(currentTime) {
  const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.032);
  const lineY = height - 58;

  previousTime = currentTime;
  updateGame(currentTime, deltaTime, lineY);
  drawGame(lineY);
  requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.repeat) {
    event.preventDefault();
    jump();
  } else if (
    (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") &&
    !event.repeat
  ) {
    event.preventDefault();
    moveLeft();
  } else if (
    (event.key === "ArrowRight" || event.key.toLowerCase() === "d") &&
    !event.repeat
  ) {
    event.preventDefault();
    moveRight();
  }
});

jumpButton.addEventListener("click", jump);
leftButton.addEventListener("click", moveLeft);
rightButton.addEventListener("click", moveRight);

const resizeObserver = new ResizeObserver(resizeCanvas);
resizeObserver.observe(canvas);
resizeCanvas();
requestAnimationFrame(gameLoop);
