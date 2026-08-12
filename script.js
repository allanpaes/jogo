const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Telas e Botões
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const finalScoreEl = document.getElementById('final-score');

// Configuração do Canvas (Redimensionamento Responsivo)
function resizeCanvas() {
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Estado do Jogo
let gameActive = false;
let score = 0;
let animationFrameId;

// Teclas Pressionadas
const keys = {
  left: false,
  right: false,
  shoot: false
};

// --- ENTIDADES DO JOGO ---

// Jogador
const player = {
  x: 0,
  y: 0,
  width: 40,
  height: 40,
  speed: 6,
  lives: 3,
  doubleShot: false,
  doubleShotTimer: 0,
  lastShot: 0,
  shootDelay: 200, // milissegundos

  reset() {
    this.x = canvas.width / 2 - this.width / 2;
    this.y = canvas.height - 70;
    this.lives = 3;
    this.doubleShot = false;
    this.doubleShotTimer = 0;
  },

  draw() {
    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#00ffcc';
    ctx.fillStyle = '#00ffcc';

    // Desenha Nave Neon (Triângulo)
    ctx.beginPath();
    ctx.moveTo(this.x + this.width / 2, this.y);
    ctx.lineTo(this.x, this.y + this.height);
    ctx.lineTo(this.x + this.width, this.y + this.height);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  },

  update() {
    if (keys.left && this.x > 0) this.x -= this.speed;
    if (keys.right && this.x + this.width < canvas.width) this.x += this.speed;

    // Tempo de efeito do Tiro Duplo
    if (this.doubleShot && Date.now() > this.doubleShotTimer) {
      this.doubleShot = false;
    }

    // Disparo contínuo com delay
    if (keys.shoot && Date.now() - this.lastShot > this.shootDelay) {
      this.shoot();
      this.lastShot = Date.now();
    }
  },

  shoot() {
    if (this.doubleShot) {
      bullets.push(new Bullet(this.x + 5, this.y));
      bullets.push(new Bullet(this.x + this.width - 5, this.y));
    } else {
      bullets.push(new Bullet(this.x + this.width / 2, this.y));
    }
  }
};

// Projéteis
class Bullet {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 4;
    this.speed = 8;
  }

  draw() {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff00ee';
    ctx.fillStyle = '#ff00ee';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  update() {
    this.y -= this.speed;
  }
}

// Inimigos
class Enemy {
  constructor() {
    this.width = Math.random() * 20 + 25;
    this.height = this.width;
    this.x = Math.random() * (canvas.width - this.width);
    this.y = -this.height;
    this.speed = Math.random() * 2 + 1.5;
    this.type = Math.random() > 0.7 ? 'fast' : 'normal'; // 30% de chance de ser rápido

    if (this.type === 'fast') {
      this.speed += 2;
      this.color = '#ffcc00';
    } else {
      this.color = '#ff0055';
    }
  }

  draw() {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.restore();
  }

  update() {
    this.y += this.speed;
  }
}

// Power-ups
class PowerUp {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 10;
    this.speed = 2;
    // 50% chance de Cura, 50% chance de Tiro Duplo
    this.type = Math.random() > 0.5 ? 'heal' : 'double';
  }

  draw() {
    ctx.save();
    ctx.shadowBlur = 10;
    const color = this.type === 'heal' ? '#00ffaa' : '#ffff00';
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Texto no centro do item
    ctx.fillStyle = '#000';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.type === 'heal' ? '+' : '2X', this.x, this.y);
    ctx.restore();
  }

  update() {
    this.y += this.speed;
  }
}

// Partículas (Explosões)
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.radius = Math.random() * 3 + 1;
    this.speedX = (Math.random() - 0.5) * 6;
    this.speedY = (Math.random() - 0.5) * 6;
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
    this.x += this.speedX;
    this.y += this.speedY;
    this.alpha -= 0.02;
  }
}

// Fundo Estrelado Animado
const stars = Array.from({ length: 60 }, () => ({
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  size: Math.random() * 2,
  speed: Math.random() * 3 + 0.5
}));

function updateAndDrawStars() {
  ctx.fillStyle = '#ffffff';
  stars.forEach(star => {
    star.y += star.speed;
    if (star.y > canvas.height) {
      star.y = 0;
      star.x = Math.random() * canvas.width;
    }
    ctx.fillRect(star.x, star.y, star.size, star.size);
  });
}

// --- ARRAYS DE GERENCIAMENTO ---
let bullets = [];
let enemies = [];
let powerUps = [];
let particles = [];
let enemySpawnTimer = 0;

function createExplosion(x, y, color) {
  for (let i = 0; i < 15; i++) {
    particles.push(new Particle(x, y, color));
  }
}

// Interface (HUD)
function drawHUD() {
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px "Courier New"';
  
  // Placar
  ctx.fillText(`PONTOS: ${score}`, 15, 30);
  
  // Vidas
  ctx.fillStyle = '#ff0055';
  ctx.fillText(`VIDAS: ${'♥ '.repeat(player.lives)}`, canvas.width - 130, 30);
}

// --- LOOP PRINCIPAL DO JOGO ---
function gameLoop() {
  if (!gameActive) return;

  // Limpa a tela
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fundo
  updateAndDrawStars();

  // Atualiza e Desenha o Jogador
  player.update();
  player.draw();

  // Spawn de Inimigos
  enemySpawnTimer++;
  if (enemySpawnTimer > 40) { // Frequência do surgimento
    enemies.push(new Enemy());
    enemySpawnTimer = 0;
  }

  // --- ATUALIZAÇÃO E COLISÕES ---

  // Partículas
  particles.forEach((particle, index) => {
    if (particle.alpha <= 0) particles.splice(index, 1);
    else {
      particle.update();
      particle.draw();
    }
  });

  // Projéteis
  bullets.forEach((bullet, bIndex) => {
    bullet.update();
    bullet.draw();

    // Remove tiros fora da tela
    if (bullet.y < 0) bullets.splice(bIndex, 1);
  });

  // Power-ups
  powerUps.forEach((powerUp, pIndex) => {
    powerUp.update();
    powerUp.draw();

    // Colisão do jogador com o Power-up
    const dist = Math.hypot(player.x + player.width / 2 - powerUp.x, player.y + player.height / 2 - powerUp.y);
    if (dist < player.width / 2 + powerUp.radius) {
      if (powerUp.type === 'heal' && player.lives < 5) {
        player.lives++;
      } else if (powerUp.type === 'double') {
        player.doubleShot = true;
        player.doubleShotTimer = Date.now() + 7000; // Efeito dura 7s
      }
      powerUps.splice(pIndex, 1);
    }

    if (powerUp.y > canvas.height) powerUps.splice(pIndex, 1);
  });

  // Inimigos
  enemies.forEach((enemy, eIndex) => {
    enemy.update();
    enemy.draw();

    // Colisão do Inimigo com a Nave do Jogador
    if (
      player.x < enemy.x + enemy.width &&
      player.x + player.width > enemy.x &&
      player.y < enemy.y + enemy.height &&
      player.y + player.height > enemy.y
    ) {
      createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color);
      enemies.splice(eIndex, 1);
      player.lives--;

      if (player.lives <= 0) endGame();
    }

    // Colisão de Tiros com o Inimigo
    bullets.forEach((bullet, bIndex) => {
      if (
        bullet.x > enemy.x &&
        bullet.x < enemy.x + enemy.width &&
        bullet.y > enemy.y &&
        bullet.y < enemy.y + enemy.height
      ) {
        createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color);
        
        // Chance de soltar Power-up (15%)
        if (Math.random() < 0.15) {
          powerUps.push(new PowerUp(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2));
        }

        score += enemy.type === 'fast' ? 150 : 100;
        enemies.splice(eIndex, 1);
        bullets.splice(bIndex, 1);
      }
    });

    // Inimigo passou do fundo da tela
    if (enemy.y > canvas.height) {
      enemies.splice(eIndex, 1);
      player.lives--;
      if (player.lives <= 0) endGame();
    }
  });

  drawHUD();
  animationFrameId = requestAnimationFrame(gameLoop);
}

// --- CONTROLES ---

// Teclado
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = true;
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = true;
  if (e.code === 'Space') keys.shoot = true;
});

window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = false;
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = false;
  if (e.code === 'Space') keys.shoot = false;
});

// Suporte a Telas Sensíveis ao Toque (Mobile)
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const touchX = e.touches[0].clientX - canvas.getBoundingClientRect().left;
  
  // Lado esquerdo move pra esquerda, lado direito move pra direita
  if (touchX < canvas.width / 2) {
    keys.left = true;
    keys.right = false;
  } else {
    keys.right = true;
    keys.left = false;
  }
  keys.shoot = true; // Atira automaticamente no toque
}, { passive: false });

canvas.addEventListener('touchend', () => {
  keys.left = false;
  keys.right = false;
  keys.shoot = false;
});

// --- GERENCIAMENTO DE TELAS ---

function startGame() {
  score = 0;
  bullets = [];
  enemies = [];
  powerUps = [];
  particles = [];
  
  player.reset();
  gameActive = true;

  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');

  cancelAnimationFrame(animationFrameId);
  gameLoop();
}

function endGame() {
  gameActive = false;
  finalScoreEl.textContent = score;
  gameOverScreen.classList.remove('hidden');
}

// Event Listeners dos Botões
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
