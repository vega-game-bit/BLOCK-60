(() => {
"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const titleOverlay = document.getElementById("titleOverlay");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const pauseOverlay = document.getElementById("pauseOverlay");
const playerNameInput = document.getElementById("playerName");
const startButton = document.getElementById("startButton");
const retryButton = document.getElementById("retryButton");
const titleButton = document.getElementById("titleButton");
const pauseButton = document.getElementById("pauseButton");
const resumeButton = document.getElementById("resumeButton");
const finalScore = document.getElementById("finalScore");
const resultKicker = document.getElementById("resultKicker");
const resultHeading = document.getElementById("resultHeading");
const resultDetail = document.getElementById("resultDetail");
const W = 960, H = 540, GAME_SECONDS = 60;
const COLORS = ["#4da6ff","#48d6d0","#62d78b","#f3d45b","#ff9c52","#ff657d","#a982ff","#e879d8"];
let state = "title";
let blocks = [];
let active = null;
let remaining = GAME_SECONDS;
let elapsed = 0;
let lastFrame = 0;
let stackCount = 0;
let combo = 0;
let bestCombo = 0;
let cameraOffset = 0;
let analyticsSessionId = null;
let analyticsFinishSent = false;
let playerName = "PLAYER";

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener("resize", resizeCanvas);

function getAnalyticsPlayerId() {
  let id = localStorage.getItem("60series_player_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("60series_player_id", id);
  }
  return id;
}
async function sendAnalyticsEvent(eventType, durationSeconds = null, result = null) {
  if (!window.supabaseClient || !analyticsSessionId) return;
  const { error } = await window.supabaseClient.from("game_analytics_events").insert({
    game_id: "BLOCK60",
    player_id: getAnalyticsPlayerId(),
    session_id: analyticsSessionId,
    event_type: eventType,
    duration_seconds: durationSeconds,
    result
  });
  if (error) console.error("分析データ送信エラー:", error);
}
function finishAnalyticsSession(result) {
  if (analyticsFinishSent || !analyticsSessionId) return;
  analyticsFinishSent = true;
  sendAnalyticsEvent("finish", Math.floor(elapsed), result);
}

function currentSpeed() {
  // 10秒ごとに段階的に速度アップ。終盤は大きく加速する。
  const stage = Math.min(5, Math.floor(elapsed / 10));
  return 185 + stage * 62;
}
function blockHeight() { return 27; }

function resetGame() {
  remaining = GAME_SECONDS;
  elapsed = 0;
  stackCount = 0;
  combo = 0;
  bestCombo = 0;
  cameraOffset = 0;
  const baseWidth = 260;
  const baseX = (W - baseWidth) / 2;
  blocks = [{ x: baseX, y: 455, w: baseWidth, h: 30, color: "#638cff" }];
  spawnBlock();
}
function spawnBlock() {
  const previous = blocks[blocks.length - 1];
  const width = previous.w;

  // 最初のブロックだけ土台の真上からスタート
  const initialSpawn = stackCount === 0;

  active = {
    x: initialSpawn
      ? previous.x
      : (Math.random() < .5 ? 70 : W - 70 - width),
    y: previous.y - 44,
    w: width,
    h: blockHeight(),
    dir: Math.random() < .5 ? 1 : -1,
    color: COLORS[(stackCount + 1) % COLORS.length],
    speed: currentSpeed()
  };
}
function startGame() {

  if (!debug) {
    debug = document.createElement("div");
    debug.id = "canvasDebug";
    debug.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      z-index: 999999;
      background: white;
      color: black;
      padding: 12px;
      font-size: 14px;
      font-family: monospace;
    `;
    document.body.appendChild(debug);
  }

  debug.textContent = "START GAME実行確認";


  playerName = (playerNameInput.value || "PLAYER").trim().slice(0, 12) || "PLAYER";

  resetGame();
  state = "playing";

  titleOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");

  pauseButton.disabled = false;

  analyticsSessionId = crypto.randomUUID();
  analyticsFinishSent = false;

  sendAnalyticsEvent("start");

  requestAnimationFrame(() => {
    resizeCanvas();

    console.log("START診断", {
      width: canvas.width,
      height: canvas.height,
      rect: canvas.getBoundingClientRect().toJSON(),
      state: state
    });

    draw();

    console.log("START描画完了");

    lastFrame = performance.now();
    requestAnimationFrame(loop);

const pixel = ctx.getImageData(50, 50, 1, 1).data;

const debug = document.createElement("div");
debug.style.cssText = `
  position: fixed;
  top: 10px;
  left: 10px;
  z-index: 99999;
  background: white;
  color: black;
  padding: 10px;
  font-size: 13px;
`;
debug.textContent =
  `Canvas: ${canvas.width} × ${canvas.height} / ` +
  `Pixel: ${Array.from(pixel).join(",")}`;

document.body.appendChild(debug);


  });
}
function endGame(reason) {
  if (state !== "playing") return;
  state = "over";
  pauseButton.disabled = true;
  finishAnalyticsSession("gameover");
  finalScore.textContent = String(stackCount).padStart(3, "0");
  if (reason === "time_up") {
    resultKicker.textContent = "TIME UP!";
    resultHeading.innerHTML = 'TIME <span>UP</span>';
    resultDetail.textContent = `60秒完走！ BEST COMBO ${bestCombo}`;
  } else {
    resultKicker.textContent = "STACK FAILED";
    resultHeading.innerHTML = 'GAME <span>OVER</span>';
    resultDetail.textContent = `ブロックを積めた数：${stackCount}`;
  }
  gameOverOverlay.classList.remove("hidden");
  Ranking.saveScore(playerName, stackCount).then(displayRanking);
}
function pauseGame() {
  if (state !== "playing") return;
  state = "paused";
  pauseOverlay.classList.remove("hidden");
  pauseButton.textContent = "▶ RESUME";
}
function resumeGame() {
  if (state !== "paused") return;
  state = "playing";
  pauseOverlay.classList.add("hidden");
  pauseButton.textContent = "Ⅱ PAUSE";
  lastFrame = performance.now();
  requestAnimationFrame(loop);
}
function dropBlock() {
  if (state !== "playing" || !active) return;
  const previous = blocks[blocks.length - 1];
  const left = Math.max(active.x, previous.x);
  const right = Math.min(active.x + active.w, previous.x + previous.w);
  const overlap = right - left;
  if (overlap <= 0) {
    endGame("miss");
    return;
  }
  const perfectTolerance = 7;
  const isPerfect = Math.abs(active.x - previous.x) <= perfectTolerance;
  if (isPerfect) {
    active.x = previous.x;
    active.w = previous.w;
    combo++;
  } else {
    active.x = left;
    active.w = overlap;
    combo = 0;
  }
  stackCount++;
  bestCombo = Math.max(bestCombo, combo);
  blocks.push({ x: active.x, y: active.y, w: active.w, h: active.h, color: active.color });
  active = null;
  if (active === null) {
    // タワーが画面上部に近づいたらカメラを追従させる
    const top = blocks[blocks.length - 1].y;
    if (top - cameraOffset < 170) cameraOffset = top - 170;
    spawnBlock();
  }
}
function update(dt) {
  elapsed += dt;
  remaining = Math.max(0, GAME_SECONDS - elapsed);
  if (remaining <= 0) {
    endGame("time_up");
    return;
  }
  if (active) {
    active.speed = currentSpeed();
    active.x += active.dir * active.speed * dt;
    if (active.x <= 24) { active.x = 24; active.dir = 1; }
    if (active.x + active.w >= W - 24) { active.x = W - 24 - active.w; active.dir = -1; }
  }
}
function drawBackground() {
  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,"#111b2b"); grad.addColorStop(1,"#080d16");
  ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle = "rgba(112,151,198,.08)"; ctx.lineWidth = 1;
  for (let x=0; x<=W; x+=48) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
  for (let y=0; y<=H; y+=48) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
  ctx.fillStyle = "rgba(86,217,255,.06)";
  ctx.fillRect(20, H-55, W-40, 1);
}
function drawBlock(b, y) {
  ctx.fillStyle = b.color;
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 13;
  ctx.fillRect(b.x, y, b.w, b.h);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,.2)";
  ctx.fillRect(b.x+2, y+2, Math.max(0,b.w-4), 3);
  ctx.strokeStyle = "rgba(255,255,255,.32)";
  ctx.strokeRect(b.x+.5, y+.5, b.w-1, b.h-1);
}
function draw() {
  drawBackground();
  // Header HUD
  ctx.fillStyle = "#eaf3ff"; ctx.font = "800 18px Arial"; ctx.textAlign = "left";
  ctx.fillText("BLOCKS  " + String(stackCount).padStart(3,"0"), 28, 35);
  ctx.textAlign = "right";
  ctx.fillStyle = remaining <= 10 ? "#ff657d" : "#56d9ff";
  ctx.font = "900 26px Arial";
  ctx.fillText(remaining.toFixed(1), W-28, 39);
  ctx.fillStyle = "#899ab2"; ctx.font = "10px Arial";
  ctx.fillText("TIME", W-29, 54);
  const progress = remaining / GAME_SECONDS;
  ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fillRect(28, 49, 120, 4);
  ctx.fillStyle = remaining <= 10 ? "#ff657d" : "#56d9ff"; ctx.fillRect(28,49,120*progress,4);

  // stack and moving block
  blocks.forEach(b => {
    const y = b.y - cameraOffset;
    if (y > 65 && y < H+40) drawBlock(b,y);
  });
if (active) {
  drawBlock(active, active.y-cameraOffset);

  // 操作案内
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "bold 17px Arial";
  ctx.fillText("TAP TO DROP", W / 2, active.y - cameraOffset - 18);
  ctx.restore();
}
  ctx.textAlign = "center";
  if (combo >= 2) {
    ctx.fillStyle = "#ffe27a"; ctx.font = "900 18px Arial";
    ctx.fillText(`${combo} COMBO`, W/2, 84);
  }
  const stage = Math.min(6, Math.floor(elapsed/10)+1);
  ctx.fillStyle = "#8fa1ba"; ctx.font = "11px Arial";
  ctx.fillText(`SPEED LEVEL ${stage}`, W/2, H-22);
  ctx.textAlign = "left";
}
function loop(now) {
  if (state !== "playing") return;
  const dt = Math.min((now-lastFrame)/1000, .04);
  lastFrame = now;
  update(dt);
  draw();
  if (state === "playing") requestAnimationFrame(loop);
}

function showTitle() {
  state = "title";
  gameOverOverlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  titleOverlay.classList.remove("hidden");
  pauseButton.disabled = true;
  pauseButton.textContent = "Ⅱ PAUSE";
  draw();
}
function handleAction(event) {
  if (event && event.type === "keydown") {
    if (event.code !== "Space" || event.repeat) return;
    event.preventDefault();
  }
  if (state === "playing") dropBlock();
}
canvas.addEventListener("pointerdown", handleAction);
document.addEventListener("keydown", handleAction);
startButton.addEventListener("click", startGame);
retryButton.addEventListener("click", startGame);
titleButton.addEventListener("click", showTitle);
pauseButton.addEventListener("click", () => state === "paused" ? resumeGame() : pauseGame());
resumeButton.addEventListener("click", resumeGame);
document.getElementById("rankingRefreshButton").addEventListener("click", displayRanking);

resizeCanvas();
draw();
displayRanking();
})();
