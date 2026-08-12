/* ==========================================
   LÓGICA DO JOGO (JAVASCRIPT)
   ========================================== */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const finalScoreEl = document.getElementById('final-score');
const highScoreEl = document.getElementById('high-score');

// Redimensionamento Dinâmico do Canvas
function resizeCanvas() {
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Sistema de Som Sintetizado (Sfx via Web Audio API)
class SoundEffects {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playLaser() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playExplosion() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }

  playPowerup() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(900, this.ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }
}

const sfx = new SoundEffects();

// Estado Geral do Jogo
let gameActive = false;
let score = 0;
let highScore = localStorage.getItem('space_shooter_highscore') || 0;
let animationFrameId;
let shakeDuration = 0;

// Controles por Teclado
const keys = {
  left: false,
  right: false,
  up: false,
  down: false,
  shoot: false
};

// --- NAVE DO JOGADOR ---
const player = {
  x: 0,
  y: 0,
  width: 36,
  height: 42,
  speed: 6,
  lives: 3,
  maxLives: 5,
  weaponType: 'single', // 'single', 'double', 'triple'
  weaponTimer: 0,
  shield: false,
  shieldTimer: 0,
  lastShot: 0,
  shootDelay: 160,

  reset() {
    this.x = canvas.width / 2 - this.width / 2;
    this.y = canvas.height - 80;
    this.lives = 3;
    this.weaponType = 'single';
    this.weaponTimer = 0;
    this.shield = false;
    this.shieldTimer = 0;
  },

  draw() {
    ctx.save();

    // Escudo Ativo
    if (this.shield) {
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, 30, 0, Math.PI * 2);
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00ffff';
      ctx.stroke();
    }

    // Fogo do Motor (Rastro Animado)
    ctx.fillStyle = Math.random() > 0.5 ? '#ffaa00' : '#ff0055';
    ctx.beginPath();
    ctx.moveTo(this.x + 10, this.y + this.height);
    ctx.lineTo(this.x + this.width / 2, this.y + this.height + 12 + Math.random() * 6);
    ctx.lineTo(this.x + this.width - 10, this.y + this.height);
    ctx.closePath();
    ctx.fill();

    // Corpo da Nave Neon
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#00f3ff';
    ctx.fillStyle = '#00f3ff';

    ctx.beginPath();
    ctx.moveTo(this.x + this.width / 2, this.y);
    ctx.lineTo(this.x, this.y + this.height);
    ctx.lineTo(this.x + this.width / 2, this.y + this.height - 8);
    ctx.lineTo(this.x + this.width, this.y + this.height);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  },

  update() {
    if (keys.left && this.x > 0) this.x -= this.speed;
    if (keys.right && this.x + this.width < canvas.width) this.x += this.speed;
    if (keys.up && this.y > 50) this.y -= this.speed;
    if (keys.down && this.y + this.height < canvas.height - 10) this.y += this.speed;

    // Gerenciamento de Timers das Armas e Escudo
    const now = Date.now();
    if (this.weaponType !== 'single' && now > this.weaponTimer) {
      this.weaponType = 'single';
    }
    if (this.shield && now > this.shieldTimer) {
      this.shield = false;
    }

    // Atirar
    if (keys.shoot && now - this.lastShot > this.shootDelay) {
      this.shoot();
      this.lastShot = now;
    }
  },

  shoot() {
    sfx.playLaser();
    const px = this.x + this.width / 2;
    const py = this.y;

    if (this.weaponType === 'single') {
      bullets.push(new Bullet(px, py, 0, -10));
    } else if (this.weaponType === 'double') {
      bullets.push(new Bullet(this.x + 6, py, 0, -10));
      bullets.push(new Bullet(this.x + this.width - 6, py, 0, -10));
    } else if (this.weaponType === 'triple') {
      bullets.push(new Bullet(px, py, 0, -10));
      bullets.push(new Bullet(px, py, -2.5, -9.5));
      bullets.push(new Bullet(px, py, 2.5, -9.5));
    }
  }
};

// --- PROJÉTEIS ---
class Bullet {
  constructor(x, y, vx, vy, isEnemy = false) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = isEnemy ? 4 : 3;
    this.isEnemy = isEnemy;
  }

  draw() {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.isEnemy ? '#ff0000' : '#ff00ff';
    ctx.fillStyle = this.isEnemy ? '#ff0055' : '#00ffff';

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
  }
}

// --- INIMIGOS ---
class Enemy {
  constructor(type = 'normal') {
    this.type = type;

    if (type === 'boss') {
      this.width = 100;
      this.height = 70;
      this.x = canvas.width / 2 - 50;
      this.y = -80;
      this.hp = 50;
      this.maxHp = 50;
      this.vx = 2;
      this.vy = 0.8;
      this.color = '#ff0055';
      this.scoreValue = 1000;
    } else if (type === 'tank') {
      this.width = 45;
      this.height = 45;
      this.x = Math.random() * (canvas.width - this.width);
      this.y = -this.height;
      this.hp = 4;
      this.maxHp = 4;
      this.vx = (Math.random() - 0.5) * 1.5;
      this.vy = 1.5;
      this.color = '#aa00ff';
      this.scoreValue = 250;
    } else if (type === 'fast') {
      this.width = 24;
      this.height = 24;
      this.x = Math.random() * (canvas.width - this.width);
      this.y = -this.height;
      this.hp = 1;
      this.maxHp = 1;
      this.vx = (Math.random() - 0.5) * 3;
      this.vy = 4.5;
      this.color = '#ffff00';
      this.scoreValue = 150;
    } else {
      this.width = 32;
      this.height = 32;
      this.x = Math.random() * (canvas.width - this.width);
      this.y = -this.height;
      this.hp = 2;
      this.maxHp = 2;
      this.vx = 0;
      this.vy = 2.2;
      this.color = '#ff0055';
      this.scoreValue = 100;
    }

    this.lastShot = 0;
  }

  draw() {
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;

    if (this.type === 'boss') {
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.fillStyle = '#333';
      ctx.fillRect(this.x, this.y - 12, this.width, 6);
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(this.x, this.y - 12, (this.hp / this.maxHp) * this.width, 6);
    } else {
      ctx.beginPath();
      ctx.moveTo(this.x + this.width / 2, this.y);
      ctx.lineTo(this.x + this.width, this.y + this.height / 2);
      ctx.lineTo(this.x + this.width / 2, this.y + this.height);
      ctx.lineTo(this.x, this.y + this.height / 2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    if (this.type === 'boss') {
      if (this.y > 60) this.vy = 0;
      if (this.x <= 10 || this.x + this.width >= canvas.width - 10) {
        this.vx *= -1;
      }

      if (Date.now() - this.lastShot > 1000) {
        bullets.push(new Bullet(this.x + 20, this.y + this.height, 0, 5, true));
        bullets.push(new Bullet(this.x + this.width - 20, this.y + this.height, 0, 5, true));
        this.lastShot = Date.now();
      }
    }
  }
}

// --- POWER-UPS ---
class PowerUp {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 12;
    this.vy = 1.8;

    const types = ['heal', 'double', 'triple', 'shield'];
    this.type = types[Math.floor(Math.random() * types.length)];
  }

  draw() {
    ctx.save();
    ctx.shadowBlur = 10;
    let color = '#ffffff';
    let label = 'P';

    if (this.type === 'heal') { color = '#00ff66'; label = '+HP'; }
    if (this.type === 'double') { color = '#00ffff'; label = '2X'; }
    if (this.type === 'triple') { color = '#ff00ff'; label = '3X'; }
    if (this.type === 'shield') { color = '#ffff00'; label = 'DEF'; }

    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, this.x, this.y);
    ctx.restore();
  }

  update() {
    this.y += this.vy;
  }
}

// --- SISTEMA DE PARTÍCULAS ---
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.radius = Math.random() * 3 + 1;
    this.vx = (Math.random() - 0.5) * 7;
    this.vy = (Math.random() - 0.5) * 7;
    this.alpha = 1;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 0.025;
  }
}

// --- FUNDO ESTRELADO ---
const stars = Array.from({ length: 70 }, () => ({
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  size: Math.random() * 2 + 0.5,
  speed: Math.random() * 2.5 + 0.5
}));

function updateAndDrawStars() {
  ctx.fillStyle = '#ffffff';
  stars.forEach(star => {
    star.y += star.speed;
    if (star.y > canvas.height) {
      star.y = 0;
      star.x = Math.random() * canvas.width;
    }
    ctx.globalAlpha = Math.random() * 0.5 + 0.5;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  });
  ctx.globalAlpha = 1.0;
}

// --- LISTAS DE ENTIDADES ---
let bullets = [];
let enemies = [];
let powerUps = [];
let particles = [];
let enemySpawnTimer = 0;
let bossSpawned = false;

function createExplosion(x, y, color, count = 20) {
  sfx.playExplosion();
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, color));
  }
}

function triggerScreenShake(duration = 10) {
  shakeDuration = duration;
}

// HUD
function drawHUD() {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';

  ctx.fillText(`SCORE: ${score}`, 15, 30);

  ctx.fillStyle = '#ff0055';
  let hearts = '♥ '.repeat(Math.max(0, player.lives));
  ctx.fillText(`VIDAS: ${hearts}`, canvas.width - 130, 30);

  if (player.weaponType !== 'single') {
    ctx.fillStyle = '#00ffff';
    const timeLeft = Math.ceil((player.weaponTimer - Date.now()) / 1000);
    ctx.fillText(`POWER-UP: ${player.weaponType.toUpperCase()} (${timeLeft}s)`, 15, 55);
  }

  ctx.restore();
}

// --- LOOP PRINCIPAL DO JOGO ---
function gameLoop() {
  if (!gameActive) return;

  ctx.save();
  if (shakeDuration > 0) {
    const dx = (Math.random() - 0.5) * 8;
    const dy = (Math.random() - 0.5) * 8;
    ctx.translate(dx, dy);
    shakeDuration--;
  }

  ctx.clearRect(-10, -10, canvas.width + 20, canvas.height + 20);

  updateAndDrawStars();

  player.update();
  player.draw();

  enemySpawnTimer++;
  if (score > 0 && score % 1000 === 0 && !bossSpawned) {
    enemies.push(new Enemy('boss'));
    bossSpawned = true;
  } else if (enemySpawnTimer > 35) {
    const rand = Math.random();
    if (rand < 0.2) enemies.push(new Enemy('fast'));
    else if (rand < 0.35) enemies.push(new Enemy('tank'));
    else enemies.push(new Enemy('normal'));

    enemySpawnTimer = 0;
  }

  particles.forEach((p, index) => {
    if (p.alpha <= 0) particles.splice(index, 1);
    else {
      p.update();
      p.draw();
    }
  });

  bullets.forEach((b, bIndex) => {
    b.update();
    b.draw();

    if (b.y < -10 || b.y > canvas.height + 10) {
      bullets.splice(bIndex, 1);
      return;
    }

    if (b.isEnemy) {
      if (
        b.x > player.x && b.x < player.x + player.width &&
        b.y > player.y && b.y < player.y + player.height
      ) {
        bullets.splice(bIndex, 1);
        if (!player.shield) {
          player.lives--;
          triggerScreenShake(12);
          createExplosion(player.x + player.width / 2, player.y + player.height / 2, '#00f3ff');
          if (player.lives <= 0) endGame();
        }
      }
    }
  });

  powerUps.forEach((p, pIndex) => {
    p.update();
    p.draw();

    const dist = Math.hypot(player.x + player.width / 2 - p.x, player.y + player.height / 2 - p.y);
    if (dist < player.width / 2 + p.radius) {
      sfx.playPowerup();
      const now = Date.now();

      if (p.type === 'heal' && player.lives < player.maxLives) player.lives++;
      if (p.type === 'double') { player.weaponType = 'double'; player.weaponTimer = now + 8000; }
      if (p.type === 'triple') { player.weaponType = 'triple'; player.weaponTimer = now + 8000; }
      if (p.type === 'shield') { player.shield = true; player.shieldTimer = now + 6000; }

      powerUps.splice(pIndex, 1);
    } else if (p.y > canvas.height + 20) {
      powerUps.splice(pIndex, 1);
    }
  });

  enemies.forEach((enemy, eIndex) => {
    enemy.update();
    enemy.draw();

    if (
      player.x < enemy.x + enemy.width &&
      player.x + player.width > enemy.x &&
      player.y < enemy.y + enemy.height &&
      player.y + player.height > enemy.y
    ) {
      createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color, 25);
      triggerScreenShake(15);
      enemies.splice(eIndex, 1);

      if (!player.shield) {
        player.lives--;
        if (player.lives <= 0) endGame();
      }
    }

    bullets.forEach((b, bIndex) => {
      if (!b.isEnemy &&
          b.x > enemy.x && b.x < enemy.x + enemy.width &&
          b.y > enemy.y && b.y < enemy.y + enemy.height) {

        bullets.splice(bIndex, 1);
        enemy.hp--;

        createExplosion(b.x, b.y, enemy.color, 5);

        if (enemy.hp <= 0) {
          createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color, 20);
          score += enemy.scoreValue;

          if (Math.random() < 0.20) {
            powerUps.push(new PowerUp(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2));
          }

          if (enemy.type === 'boss') bossSpawned = false;
          enemies.splice(eIndex, 1);
        }
      }
    });

    if (enemy.y > canvas.height + 50) {
      enemies.splice(eIndex, 1);
      if (enemy.type !== 'boss') {
        player.lives--;
        if (player.lives <= 0) endGame();
      }
    }
  });

  drawHUD();
  ctx.restore();

  animationFrameId = requestAnimationFrame(gameLoop);
}

// --- CONTROLES ---
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = true;
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = true;
  if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') keys.up = true;
  if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') keys.down = true;
  if (e.code === 'Space') keys.shoot = true;
});

window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = false;
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = false;
  if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') keys.up = false;
  if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') keys.down = false;
  if (e.code === 'Space') keys.shoot = false;
});

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!gameActive) return;
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches[0];

  player.x = touch.clientX - rect.left - player.width / 2;
  player.y = touch.clientY - rect.top - player.height / 2;
  keys.shoot = true;
}, { passive: false });

canvas.addEventListener('touchend', () => {
  keys.shoot = false;
});

// --- GERENCIADOR DE TELAS ---
function startGame() {
  sfx.init();
  score = 0;
  bullets = [];
  enemies = [];
  powerUps = [];
  particles = [];
  bossSpawned = false;

  player.reset();
  gameActive = true;

  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');

  cancelAnimationFrame(animationFrameId);
  gameLoop();
}

function endGame() {
  gameActive = false;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('space_shooter_highscore', highScore);
  }

  finalScoreEl.textContent = score;
  highScoreEl.textContent = highScore;
  gameOverScreen.classList.remove('hidden');
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
