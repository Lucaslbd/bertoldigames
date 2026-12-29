(() => {
'use strict';

const COLS = 30, ROWS = 13, TILE = 40;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');
const statusEl = document.getElementById('status');
const levelEl = document.getElementById('level');
const scoreEl = document.getElementById('score');
const enemiesEl = document.getElementById('enemies');
const recordEl = document.getElementById('record');
const powersEl = document.getElementById('powers');

let map = [], player, enemies = [], bombs = [], flames = [], powerItem = null, exitItem = null, lifeItem = null;
let level = 1, score = 0, lives = 3, record = loadBomberRecord();
function loadBomberRecord() {
  try {
    const saved = Number(localStorage.getItem('bgBomberRecord'));
    return Number.isFinite(saved) && saved > 0 ? saved : 0;
  } catch (_) { return 0; }
}
function addScore(points) {
  score += Number(points) || 0;
  if (score > record) {
    record = score;
    try { localStorage.setItem('bgBomberRecord', String(record)); } catch (_) {}
  }
  updateHud();
}
let running = false, gameOver = false, lastTime = 0, cameraX = 0, cameraY = 0;
let keys = {}, gamepadKeys = {}, gamepadPreviousButtons = [], activePowerCounts = {}, invincibleUntil = 0;
const PLAYER_STEP_SPEED = 150; // pixels por segundo
const ENEMY_STEP_SPEED = 75;  // pixels por segundo
let audioContext = null;
let musicTimer = null;
let musicGain = null;
let musicNextTime = 0;
let musicStep = 0;
let lastFootstepAt = 0;
let deathEffects = [];
let playerDying = false, playerDeathAt = 0, deathCarry = null, playerDeathNoExtraLife = false;
let allEnemiesChimePlayed = false;
let phaseTransitionAt = 0;
let phaseTransitionLevel = 1;

function unlockAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  if (!audioContext) audioContext = new AudioCtx();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
}

function playFootstepSound() {
  unlockAudio();
  if (!audioContext || audioContext.state !== 'running') return;

  const now = audioContext.currentTime;
  // Passo curto e discreto, com um pequeno impacto abafado.
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(105, now);
  osc.frequency.exponentialRampToValueAtTime(62, now + 0.075);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.082, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
  osc.connect(gain);
  gain.connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

function playBombPlaceSound() {
  unlockAudio();
  if (!audioContext) return;

  const now = audioContext.currentTime;
  // Som curto e encorpado de uma bomba sendo colocada no chão.
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(85, now + 0.11);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.30, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
  osc.connect(gain);
  gain.connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.14);
}



function playPowerPickupSound() {
  unlockAudio();
  if (!audioContext) return;
  const now = audioContext.currentTime;
  // Pequeno brilho musical de coleta: duas notas ascendentes.
  [660, 990].forEach((frequency, index) => {
    const start = now + index * 0.09;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(start);
    osc.stop(start + 0.17);
  });
}

function playEnemyDeathSound() {
  unlockAudio();
  if (!audioContext) return;
  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(620, now);
  osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.24, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  osc.connect(gain);
  gain.connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.21);
}

function playAllEnemiesDefeatedSound() {
  unlockAudio();
  if (!audioContext) return;

  // Pequena sequência alegre de três notas: "tililim".
  const now = audioContext.currentTime;
  const notes = [880, 1175, 1568];
  notes.forEach((frequency, index) => {
    const start = now + index * 0.13;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.24, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(start);
    osc.stop(start + 0.23);
  });
}

function playPlayerDeathSound() {
  unlockAudio();
  if (!audioContext) return;
  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(260, now);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.55);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.30, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
  osc.connect(gain);
  gain.connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.6);
}

function beginPlayerDeath(carrier = null) {
  if (playerDying || !player || !player.alive) return;
  playerDying = true;
  player.alive = false;
  // As vidas são reservas extras: a partida começa com a vida atual do personagem,
  // e só consome uma reserva quando ela existe.
  playerDeathNoExtraLife = lives <= 0;
  if (!playerDeathNoExtraLife) lives--;
  updateHud();
  playerDeathAt = performance.now();
  deathCarry = null;

  // Captura: o inimigo primeiro agarra o Bomberman e depois foge
  // até sair completamente da área visível do tabuleiro.
  if (carrier) {
    const screenX = carrier.px - cameraX * TILE;
    const screenY = carrier.py - cameraY * TILE;
    const distances = [
      { x: -1, y: 0, d: screenX + TILE },
      { x: 1, y: 0, d: canvas.width - screenX },
      { x: 0, y: -1, d: screenY + TILE },
      { x: 0, y: 1, d: canvas.height - screenY }
    ].sort((a, b) => a.d - b.d);
    const exitDir = distances[0];

    deathCarry = {
      enemy: carrier,
      enemyStartX: carrier.px,
      enemyStartY: carrier.py,
      dirX: exitDir.x,
      dirY: exitDir.y,
      distance: exitDir.d + TILE * 2
    };
    carrier.moving = false;
  }

  playPlayerDeathSound();
  keys = {};
}

function playExplosionSound() {
  unlockAudio();
  if (!audioContext) return;

  const now = audioContext.currentTime;
  // Ruído curto para o estalo da explosão.
  const length = Math.floor(audioContext.sampleRate * 0.32);
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const fade = 1 - i / length;
    data[i] = (Math.random() * 2 - 1) * fade * fade;
  }
  const noise = audioContext.createBufferSource();
  noise.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1200, now);
  filter.frequency.exponentialRampToValueAtTime(180, now + 0.28);
  const noiseGain = audioContext.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.45, now + 0.015);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(audioContext.destination);
  noise.start(now);
  noise.stop(now + 0.33);

  // Grave que dá peso ao som.
  const boom = audioContext.createOscillator();
  const boomGain = audioContext.createGain();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(105, now);
  boom.frequency.exponentialRampToValueAtTime(38, now + 0.24);
  boomGain.gain.setValueAtTime(0.0001, now);
  boomGain.gain.exponentialRampToValueAtTime(0.55, now + 0.012);
  boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  boom.connect(boomGain);
  boomGain.connect(audioContext.destination);
  boom.start(now);
  boom.stop(now + 0.29);
}

// Trilha arcade mais suave, com frases variadas para evitar repetição excessiva.
const MUSIC_TEMPO = 0.26;
const MUSIC_MELODY = [
  // Frase A
  523.25, 659.25, 783.99, 659.25, 587.33, 0, 659.25, 783.99,
  880.00, 783.99, 659.25, 587.33, 523.25, 0, 587.33, 659.25,
  // Frase B
  698.46, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 0,
  587.33, 659.25, 698.46, 587.33, 493.88, 0, 523.25, 0,
  // Frase C
  783.99, 880.00, 987.77, 880.00, 783.99, 659.25, 698.46, 783.99,
  659.25, 587.33, 523.25, 587.33, 659.25, 0, 523.25, 0,
  // Frase D: pequena variação antes de voltar ao início
  587.33, 698.46, 783.99, 880.00, 783.99, 698.46, 659.25, 587.33,
  523.25, 493.88, 523.25, 587.33, 659.25, 587.33, 523.25, 0
];
const MUSIC_BASS = [
  130.81, 0, 164.81, 0, 146.83, 0, 110.00, 0,
  174.61, 0, 146.83, 0, 130.81, 0, 98.00, 0
];

function scheduleMusicTone(frequency, start, duration, type, volume) {
  if (!audioContext || !musicGain || !frequency) return;
  const osc = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.025);
  envelope.gain.setValueAtTime(volume, start + Math.max(0.035, duration - 0.07));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(envelope);
  envelope.connect(musicGain);
  osc.start(start);
  osc.stop(start + duration + 0.01);
}

function scheduleMusic() {
  if (!audioContext || !musicGain) return;
  while (musicNextTime < audioContext.currentTime + 0.18) {
    const step = musicStep % MUSIC_MELODY.length;
    const note = MUSIC_MELODY[step];
    // Timbre mais macio e notas menos destacadas que os efeitos do jogo.
    if (note) scheduleMusicTone(note, musicNextTime, MUSIC_TEMPO * 0.72, 'triangle', 0.035);
    if (step % 4 === 0) {
      const bass = MUSIC_BASS[(Math.floor(musicStep / 4)) % MUSIC_BASS.length];
      if (bass) scheduleMusicTone(bass, musicNextTime, MUSIC_TEMPO * 2.8, 'sine', 0.045);
    }
    musicNextTime += MUSIC_TEMPO;
    musicStep++;
  }
}

function startBackgroundMusic() {
  unlockAudio();
  if (!audioContext || musicTimer) return;
  const begin = () => {
    if (!running || musicTimer || !audioContext) return;
    musicGain = audioContext.createGain();
    musicGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    // Volume moderado: audível sem competir com os efeitos do jogo.
    musicGain.gain.linearRampToValueAtTime(0.16, audioContext.currentTime + 1.2);
    musicGain.connect(audioContext.destination);
    musicNextTime = audioContext.currentTime + 0.08;
    musicStep = 0;
    scheduleMusic();
    musicTimer = setInterval(scheduleMusic, 40);
  };
  if (audioContext.state === 'suspended') audioContext.resume().then(begin).catch(() => {});
  else begin();
}

function stopBackgroundMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  if (musicGain && audioContext) {
    const oldGain = musicGain;
    musicGain = null;
    oldGain.gain.cancelScheduledValues(audioContext.currentTime);
    oldGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.025);
    setTimeout(() => { try { oldGain.disconnect(); } catch (_) {} }, 180);
  }
}

let bombCapacity = 1, fireRange = 1, speed = 1, remote = false, wallPass = false, bombPass = false, flamePass = false;
const enemyNames = ['Balloom','Oneal','Dahl','Minvo','Kondoria','Ovapi','Pass','Pontan'];
const powerNames = ['Fire','Bomb','Speed','Detonator','Wall Pass','Bomb Pass','Flame Pass'];
const repeatablePowerNames = ['Fire','Bomb','Speed'];
const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
const rand = n => Math.floor(Math.random()*n);
const keyOf = (x,y) => `${x},${y}`;
const inside = (x,y) => x>=0 && y>=0 && x<COLS && y<ROWS;
const cell = (x,y) => inside(x,y) ? map[y][x] : 1;

function updateHud() {
  // Mantém pontuação e recorde sincronizados sempre que a HUD é atualizada.
  // O recorde é salvo imediatamente ao ultrapassar a melhor pontuação anterior.
  if (score > record) {
    record = score;
    try { localStorage.setItem('bgBomberRecord', String(record)); } catch (_) {}
  }
  levelEl.textContent = level;
  scoreEl.textContent = score;
  enemiesEl.textContent = enemies.length;
  let livesEl = document.getElementById('bomberLives');
  if (!livesEl) {
    livesEl = document.createElement('span');
    livesEl.id = 'bomberLives';
    livesEl.style.cssText = 'display:inline-block;margin:0 10px;color:#ff626e;font-weight:900;font-size:16px;';
    const hudAnchor = levelEl.parentElement || canvas.parentElement;
    hudAnchor.appendChild(livesEl);
  }
  livesEl.textContent = `♥ ${lives}`;
  livesEl.title = 'Vidas restantes';
  recordEl.textContent = record;
  const collected = Object.entries(activePowerCounts).filter(([, count]) => count > 0);
  const powerLabels = collected.map(([name, count]) => {
    if (name === 'Bomb') return `<span class="power-chip">Bomb x${bombCapacity}</span>`;
    if (name === 'Fire') return `<span class="power-chip">Fire x${count}</span>`;
    return `<span class="power-chip">${name}${count > 1 ? ` x${count}` : ''}</span>`;
  });
  powersEl.innerHTML = powerLabels.length
    ? powerLabels.join('')
    : '<span class="empty">Nenhum poder coletado</span>';

  // Destaca no mural somente os comandos cujos poderes já foram adquiridos.
  const detonatorControl = document.getElementById('detonatorControl');
  if (detonatorControl) {
    detonatorControl.classList.toggle('power-unlocked', remote);
    detonatorControl.style.display = remote ? 'block' : 'none';
    detonatorControl.setAttribute('aria-disabled', String(!remote));
  }
}
function makeMap() {
  map = Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>{
    if(x===0||y===0||x===COLS-1||y===ROWS-1) return 1;
    if(x%2===0 && y%2===0) return 1;
    return Math.random() < Math.min(.43 + level*.008,.58) ? 2 : 0;
  }));
  // Área inicial livre e rotas de segurança.
  for(let y=1;y<=3;y++) for(let x=1;x<=4;x++) map[y][x]=0;
  map[1][1]=0;
  // Garantir conectividade básica por corredores horizontais e verticais.
  for(let x=1;x<COLS-1;x++) if(x%3===1) for(let y=1;y<ROWS-1;y++) if(map[y][x]===2) map[y][x]=0;
  for(let y=1;y<ROWS-1;y+=3) for(let x=1;x<COLS-1;x++) if(map[y][x]===2 && Math.random()<.75) map[y][x]=0;
  // Paredes indestrutíveis fixas: linha 3, colunas 3 e 5.
  map[2][2]=1;
  map[2][4]=1;
}
function randomFloor(exclude=[]) {
  const blocked = new Set(exclude.map(p=>keyOf(p.x,p.y)));
  const choices=[];
  for(let y=1;y<ROWS-1;y++) for(let x=1;x<COLS-1;x++) if(map[y][x]===0 && !blocked.has(keyOf(x,y))) choices.push({x,y});
  return choices[rand(choices.length)] || {x:COLS-2,y:ROWS-2};
}
function startLevel() {
  allEnemiesChimePlayed = false;
  makeMap(); bombs=[]; flames=[]; enemies=[]; deathEffects=[]; playerDying=false; playerDeathAt=0; deathCarry=null;
  player={x:1,y:1,px:TILE,py:TILE,targetX:1,targetY:1,moving:false,dir:'down',alive:true};
  const used=[{x:1,y:1},{x:2,y:1},{x:1,y:2},{x:2,y:2}];
  // Um único poder e uma única saída, escondidos em blocos distintos.
  let hidden=[];
  for(let y=1;y<ROWS-1;y++) for(let x=1;x<COLS-1;x++) if(map[y][x]===2 && !(x<=3&&y<=3)) hidden.push({x,y});
  if(hidden.length<2) { map[5][5]=2; map[7][7]=2; hidden=[{x:5,y:5},{x:7,y:7}]; }
  const p=hidden.splice(rand(hidden.length),1)[0], e=hidden.splice(rand(hidden.length),1)[0];
  const powerType = level <= powerNames.length
    ? powerNames[level - 1]
    : repeatablePowerNames[(level - powerNames.length - 1) % repeatablePowerNames.length];
  powerItem={x:p.x,y:p.y,type:powerType,hidden:true};
  exitItem={x:e.x,y:e.y,hidden:true,active:false};
  // Uma vida extra fica escondida em um terceiro bloco destrutível da fase.
  const lifePos = hidden.length ? hidden[rand(hidden.length)] : null;
  lifeItem = lifePos ? {x:lifePos.x,y:lifePos.y,hidden:true} : null;
  // Quantidade crescente; somente tipos já liberados podem aparecer.
  const count=2+level; // Fase 1: 3 inimigos; aumenta 1 por fase, sem limite.
  for(let i=0;i<count;i++){
    let pos, attempts=0;
    do {
      pos=randomFloor(used);
      attempts++;
      if(Math.abs(pos.x-1)+Math.abs(pos.y-1)<=3) used.push(pos);
    } while(Math.abs(pos.x-1)+Math.abs(pos.y-1)<=3 && attempts<100);
    if(Math.abs(pos.x-1)+Math.abs(pos.y-1)<=3) continue;
    used.push(pos);
    const type=rand(Math.min(level,8));
    enemies.push({x:pos.x,y:pos.y,px:pos.x*TILE,py:pos.y*TILE,targetX:pos.x,targetY:pos.y,moving:false,type,dir:dirs[rand(4)],cool:0,alive:true});
  }
  cameraX=0; cameraY=0; updateHud();
  statusEl.textContent=`Fase ${level}: derrote todos os inimigos e encontre a saída.`;
}
function startGame(){
  stopBackgroundMusic();
  level=1; score=0; lives=0; playerDeathNoExtraLife=false; resetPowers(); startLevel(); running=true; gameOver=false;
  overlay.classList.add('hidden'); updateHud(); startBackgroundMusic();
}
function resetPowers(){ activePowerCounts={}; invincibleUntil=0; bombCapacity=1; fireRange=1; speed=1; remote=false; wallPass=false; bombPass=false; flamePass=false; }
function blocked(x,y,ignoreBomb=false,actor='player',enemyType=-1){
  if(cell(x,y)===1) return true;
  // O Wall Pass do jogador e os quatro inimigos especiais permitem atravessar tijolos sem destruí-los.
  const enemyPassesBricks = actor==='enemy' && enemyType>=4;
  if(cell(x,y)===2 && !(actor==='player' && wallPass) && !enemyPassesBricks) return true;
  // Inimigos nunca atravessam bombas; Bomb Pass também é exclusivo do jogador.
  if(actor==='enemy' && !ignoreBomb && bombs.some(b=>!b.exploded && b.x===x && b.y===y)) return true;
  if(actor==='player' && !bombPass && !ignoreBomb && bombs.some(b=>!b.exploded && b.x===x && b.y===y)) return true;
  return false;
}
function movePlayer(dx,dy){
  if(!running || !player || !player.alive) return;
  if(dx > 0) player.dir = 'right';
  else if(dx < 0) player.dir = 'left';
  else if(dy > 0) player.dir = 'down';
  else if(dy < 0) player.dir = 'up';
}

// Verifica a área ocupada pelo corpo do Bomberman, não apenas o centro.
// Isso impede que o sprite entre visualmente nos blocos antes de colidir.
function playerPositionBlocked(px, py){
  const halfWidth = 14;
  const halfHeight = 14;
  const centerX = px + TILE / 2;
  const centerY = py + TILE / 2;
  const minX = Math.floor((centerX - halfWidth) / TILE);
  const maxX = Math.floor((centerX + halfWidth - 0.001) / TILE);
  const minY = Math.floor((centerY - halfHeight) / TILE);
  const maxY = Math.floor((centerY + halfHeight - 0.001) / TILE);
  // Área que o personagem ocupa antes deste passo. Se uma bomba acabou de
  // ser colocada sob seus pés, ela não deve bloqueá-lo enquanto ele sai dela.
  const currentCenterX = player.px + TILE / 2;
  const currentCenterY = player.py + TILE / 2;
  const currentMinX = Math.floor((currentCenterX - halfWidth) / TILE);
  const currentMaxX = Math.floor((currentCenterX + halfWidth - 0.001) / TILE);
  const currentMinY = Math.floor((currentCenterY - halfHeight) / TILE);
  const currentMaxY = Math.floor((currentCenterY + halfHeight - 0.001) / TILE);

  for(let ty = minY; ty <= maxY; ty++){
    for(let tx = minX; tx <= maxX; tx++){
      // Paredes e blocos continuam sólidos normalmente.
      if(blocked(tx, ty, true)) return true;

      if(!bombPass && bombs.some(b => !b.exploded && b.x === tx && b.y === ty)){
        // Permite continuar saindo de uma bomba que já estava sob o jogador,
        // mas impede entrar novamente nela depois de deixar sua área.
        const alreadyOverlapping = tx >= currentMinX && tx <= currentMaxX &&
                                   ty >= currentMinY && ty <= currentMaxY;
        if(!alreadyOverlapping) return true;
      }
    }
  }
  return false;
}

function updatePlayerMotion(dt){
  if(!player || !player.alive) return;

  // Movimento contínuo com assistência de alinhamento: ao tentar virar,
  // o personagem procura o centro do corredor mais próximo e se encaixa nele.
  let dx = (keys.ArrowRight || keys.d || gamepadKeys.ArrowRight ? 1 : 0) - (keys.ArrowLeft || keys.a || gamepadKeys.ArrowLeft ? 1 : 0);
  let dy = (keys.ArrowDown || keys.s || gamepadKeys.ArrowDown ? 1 : 0) - (keys.ArrowUp || keys.w || gamepadKeys.ArrowUp ? 1 : 0);
  if (dx && dy) dy = 0;
  if (!dx && !dy) { player.moving = false; return; }

  movePlayer(dx, dy);
  const step = PLAYER_STEP_SPEED * speed * (dt / 1000);
  const oldTileX = playerTileX();
  const oldTileY = playerTileY();
  const alignStep = Math.max(step, 210 * speed * (dt / 1000));
  const ALIGN_TOLERANCE = 2;
  let nextPx = player.px;
  let nextPy = player.py;
  let alignedForTurn = true;

  if (dx !== 0) {
    // Movimento horizontal: alinhar o eixo Y ao centro de uma linha livre.
    const baseRow = Math.round(player.py / TILE);
    const candidates = [baseRow, baseRow - 1, baseRow + 1]
      .filter(row => row > 0 && row < ROWS - 1)
      .sort((a, b) => Math.abs(a * TILE - player.py) - Math.abs(b * TILE - player.py));
    let targetY = null;
    for (const row of candidates) {
      const candidateY = row * TILE;
      if (Math.abs(candidateY - player.py) > TILE / 2) continue;
      if (!playerPositionBlocked(player.px, candidateY) &&
          !playerPositionBlocked(player.px + dx * Math.max(step, 1), candidateY)) {
        targetY = candidateY;
        break;
      }
    }
    if (targetY !== null) {
      const diff = targetY - player.py;
      if (Math.abs(diff) > ALIGN_TOLERANCE) {
        nextPy = player.py + Math.sign(diff) * Math.min(Math.abs(diff), alignStep);
        alignedForTurn = false;
      } else {
        nextPy = targetY;
      }
    }
    // Só avança na direção solicitada depois de estar centralizado no corredor.
    if (alignedForTurn) nextPx += dx * step;
  } else {
    // Movimento vertical: alinhar o eixo X ao centro de uma coluna livre.
    const baseCol = Math.round(player.px / TILE);
    const candidates = [baseCol, baseCol - 1, baseCol + 1]
      .filter(col => col > 0 && col < COLS - 1)
      .sort((a, b) => Math.abs(a * TILE - player.px) - Math.abs(b * TILE - player.px));
    let targetX = null;
    for (const col of candidates) {
      const candidateX = col * TILE;
      if (Math.abs(candidateX - player.px) > TILE / 2) continue;
      if (!playerPositionBlocked(candidateX, player.py) &&
          !playerPositionBlocked(candidateX, player.py + dy * Math.max(step, 1))) {
        targetX = candidateX;
        break;
      }
    }
    if (targetX !== null) {
      const diff = targetX - player.px;
      if (Math.abs(diff) > ALIGN_TOLERANCE) {
        nextPx = player.px + Math.sign(diff) * Math.min(Math.abs(diff), alignStep);
        alignedForTurn = false;
      } else {
        nextPx = targetX;
      }
    }
    if (alignedForTurn) nextPy += dy * step;
  }

  // A colisão continua considerando todo o corpo do personagem.
  if (playerPositionBlocked(nextPx, nextPy)) {
    player.moving = false;
    return;
  }

  player.px = nextPx;
  player.py = nextPy;
  player.x = playerTileX();
  player.y = playerTileY();
  player.moving = true;

  const now = performance.now();
  const footstepInterval = 260 / Math.max(0.8, speed);
  if (now - lastFootstepAt >= footstepInterval && (dx !== 0 || dy !== 0)) {
    playFootstepSound();
    lastFootstepAt = now;
  }
  if (player.x !== oldTileX || player.y !== oldTileY) collect();
}
function playerTileX(){ return Math.floor((player.px + TILE / 2) / TILE); }
function playerTileY(){ return Math.floor((player.py + TILE / 2) / TILE); }
function placeBomb(){
  if(!running||!player.alive) return;
  unlockAudio();
  const bx=playerTileX(), by=playerTileY();
  // Wall Pass permite atravessar tijolos, mas nunca plantar bombas dentro deles.
  if(cell(bx,by)===2) return;
  if(bombs.filter(b=>!b.exploded).length>=bombCapacity || bombs.some(b=>b.x===bx&&b.y===by)) return;
  bombs.push({x:bx,y:by,range:fireRange,at:performance.now()+2400,remote});
  playBombPlaceSound();
}
function detonatePlacedBombs(){
  if (!running || !remote) return;
  const pending = bombs.filter(b => !b.exploded);
  if (!pending.length) return;
  pending.forEach(b => {
    if (bombs.includes(b) && !b.exploded) explode(b);
  });
}

// Espaço coloca bombas até atingir a capacidade disponível.
// Quando todas as bombas permitidas estiverem posicionadas, o Espaço detona.
function handleSpacePress(){
  if (!running) {
    startGame();
    return;
  }
  const activeBombs = bombs.filter(b => !b.exploded).length;
  if (activeBombs >= bombCapacity) {
    if (remote) detonatePlacedBombs();
    return;
  }
  placeBomb();
}
function collect(){
  if(powerItem && !powerItem.hidden && player.x===powerItem.x&&player.y===powerItem.y) applyPower(powerItem.type);
  if(lifeItem && !lifeItem.hidden && player.x===lifeItem.x && player.y===lifeItem.y){
    lives++;
    lifeItem=null;
    playPowerPickupSound();
    statusEl.textContent='Vida extra encontrada! +1 vida.';
    updateHud();
  }
  if(exitItem && !exitItem.hidden && player.x===exitItem.x&&player.y===exitItem.y){
    if(enemies.length===0){
      // Avançar de fase não concede vida; vidas extras só são obtidas ao encontrar o item escondido.
      level++;
      startLevel();
      phaseTransitionLevel = level;
      phaseTransitionAt = performance.now();
      statusEl.textContent = `Fase ${level}! Prepare-se para o novo desafio.`;
    }
    else statusEl.textContent='A saída está bloqueada! Derrote todos os inimigos.';
  }
}
function applyPower(name){
  playPowerPickupSound();
  activePowerCounts[name] = (activePowerCounts[name] || 0) + 1;
  switch(name){
    case 'Fire': fireRange=Math.min(8,fireRange+1); break;
    case 'Bomb': bombCapacity=Math.min(8,bombCapacity+1); break;
    case 'Speed': speed=Math.min(2.5,speed+.25); break;
    case 'Detonator': remote=true; break;
    case 'Wall Pass': wallPass=true; break;
    case 'Bomb Pass': bombPass=true; break;
    case 'Flame Pass': flamePass=true; break;
  }
  powerItem=null; statusEl.textContent=`Poder encontrado: ${name}!`; updateHud();
}
function explode(b){
  b.exploded=true; const now=performance.now();
  playExplosionSound();
  flames.push({x:b.x,y:b.y,until:now+550});
  for(const [dx,dy] of dirs) for(let i=1;i<=b.range;i++){
    const x=b.x+dx*i,y=b.y+dy*i;
    if(cell(x,y)===1) break;
    flames.push({x,y,until:now+550});
    if(cell(x,y)===2){
      map[y][x]=0;
      if(powerItem&&powerItem.x===x&&powerItem.y===y) powerItem.hidden=false;
      if(exitItem&&exitItem.x===x&&exitItem.y===y) exitItem.hidden=false;
      if(lifeItem&&lifeItem.x===x&&lifeItem.y===y) lifeItem.hidden=false;
      break;
    }
    const chain=bombs.find(other=>!other.exploded&&other.x===x&&other.y===y);
    if(chain) chain.at=0;
  }
  bombs=bombs.filter(other=>other!==b);
}
function damageCheck(){
  const now=performance.now();
  for(const f of flames){
    if(playerTileX()===f.x&&playerTileY()===f.y&&now>invincibleUntil&&!flamePass){ beginPlayerDeath(); return; }
    enemies=enemies.filter(e=>{
      if(Math.round(e.px/TILE)===f.x&&Math.round(e.py/TILE)===f.y){
        addScore([100,200,400,800,1000,2000,4000,8000][e.type] || 100);
        deathEffects.push({x:e.px,y:e.py,type:e.type,at:now,duration:420});
        playEnemyDeathSound();
        return false;
      }
      return true;
    });
  }
  if(enemies.length===0 && exitItem){
    exitItem.active=true;
    statusEl.textContent='Todos derrotados! A saída foi ativada.';
    if(!allEnemiesChimePlayed){
      allEnemiesChimePlayed=true;
      playAllEnemiesDefeatedSound();
    }
  }
  updateHud();
}
function enemyStep(e){
  if(e.moving) return;
  const now=performance.now();
  if(now<e.cool) return;
  const profiles = [
    {wait:560, chase:0.00, breakWall:false}, // Balloom: lento e imprevisível
    {wait:390, chase:0.18, breakWall:false}, // Oneal: mais rápido
    {wait:500, chase:0.12, breakWall:false}, // Dahl: muda de direção com frequência
    {wait:350, chase:0.30, breakWall:false}, // Minvo: perseguidor
    {wait:470, chase:0.35, breakWall:true},  // Kondoria: atravessa tijolos
    {wait:310, chase:0.48, breakWall:true},  // Ovapi: rápido e agressivo; atravessa tijolos
    {wait:430, chase:0.65, breakWall:true},  // Pass: caça o jogador atravessando tijolos
    {wait:280, chase:0.82, breakWall:true}   // Pontan: muito persistente; atravessa tijolos
  ];
  const profile=profiles[e.type] || profiles[0];
  e.cool=now+(profile.wait+rand(180));

  // Os quatro tipos especiais podem escolher e atravessar tijolos, sem removê-los.
  let options=dirs.filter(d=>{
    const nx=e.x+d[0], ny=e.y+d[1];
    return inside(nx,ny) && cell(nx,ny)!==1 && !bombs.some(b=>!b.exploded&&b.x===nx&&b.y===ny);
  });
  if(!options.length) return;

  // Perseguição com intensidade diferente para cada espécie.
  if(Math.random()<profile.chase && player && player.alive){
    const ranked=options.slice().sort((a,b)=>{
      const da=Math.abs(player.x-(e.x+a[0]))+Math.abs(player.y-(e.y+a[1]));
      const db=Math.abs(player.x-(e.x+b[0]))+Math.abs(player.y-(e.y+b[1]));
      return da-db;
    });
    if(ranked.length && (profile.breakWall || cell(e.x+ranked[0][0],e.y+ranked[0][1])===0)) options=ranked;
  }

  const chosen=options[rand(options.length)];
  const nx=e.x+chosen[0], ny=e.y+chosen[1];
  // Verificação final impede que um inimigo escolha uma casa com bomba.
  if(blocked(nx,ny,false,'enemy',e.type)) return;
  e.targetX=nx; e.targetY=ny; e.moving=true;
}
function updateEnemyMotion(e,dt){
  if(!e.moving) return;
  if(blocked(e.targetX,e.targetY,false,'enemy',e.type)){ 
    e.moving=false; e.targetX=e.x; e.targetY=e.y; e.px=e.x*TILE; e.py=e.y*TILE;
    return;
  }
  const targetPx=e.targetX*TILE, targetPy=e.targetY*TILE;
  const dx=targetPx-e.px, dy=targetPy-e.py;
  const distance=Math.hypot(dx,dy);
  const enemySpeeds=[48,88,62,96,55,105,76,118];
  const enemySpeed=enemySpeeds[e.type] || ENEMY_STEP_SPEED;
  const step=enemySpeed*(dt/1000);
  if(distance<=step){
    e.px=targetPx; e.py=targetPy;
    e.x=e.targetX; e.y=e.targetY; e.moving=false;
  }else{
    e.px+=(dx/distance)*step; e.py+=(dy/distance)*step;
  }
}
function update(dt){
  if(!running) return;
  if (phaseTransitionAt) {
    if (performance.now() - phaseTransitionAt < 1650) return;
    phaseTransitionAt = 0;
  }
  if(playerDying){
    const elapsed = performance.now() - playerDeathAt;
    if (deathCarry) {
      const grabDuration = 320;
      const escapeDuration = 1850;
      const progress = Math.max(0, Math.min(1, (elapsed - grabDuration) / escapeDuration));
      // Pequena pausa para o inimigo agarrar o personagem antes de fugir.
      const travel = deathCarry.distance * progress;
      deathCarry.enemy.px = deathCarry.enemyStartX + deathCarry.dirX * travel;
      deathCarry.enemy.py = deathCarry.enemyStartY + deathCarry.dirY * travel;
      // O Bomberman permanece visível, sendo arrastado pelo inimigo.
      // Fica deslocado para trás do inimigo, como se estivesse sendo puxado.
      const dragOffset = 23;
      player.px = deathCarry.enemy.px - deathCarry.dirX * dragOffset;
      player.py = deathCarry.enemy.py - deathCarry.dirY * dragOffset - 2;
      // Pequeno balanço enquanto é arrastado para fora do tabuleiro.
      const wobble = Math.sin(elapsed / 85) * 2.5;
      if (deathCarry.dirX !== 0) player.py += wobble;
      else player.px += wobble;
      if (elapsed >= grabDuration + escapeDuration) finishPlayerDeath();
    } else if(elapsed >= 850) {
      finishPlayerDeath();
    }
    return;
  }
  const dx=(keys.ArrowRight||keys.d||gamepadKeys.ArrowRight?1:0)-(keys.ArrowLeft||keys.a||gamepadKeys.ArrowLeft?1:0);
  const dy=(keys.ArrowDown||keys.s||gamepadKeys.ArrowDown?1:0)-(keys.ArrowUp||keys.w||gamepadKeys.ArrowUp?1:0);
  updatePlayerMotion(dt);
  const now=performance.now();
  for(const b of [...bombs]) if(!b.remote&&now>=b.at) explode(b);
  for(const f of flames) if(now>f.until) flames=flames.filter(v=>v!==f);
  enemies.forEach(enemyStep);
  enemies.forEach(e=>updateEnemyMotion(e,dt));
  const touchingEnemy = enemies.find(e => Math.hypot(e.px-player.px,e.py-player.py)<TILE*.65);
  if(touchingEnemy && now>invincibleUntil) beginPlayerDeath(touchingEnemy);
  damageCheck();
  deathEffects=deathEffects.filter(effect=>now-effect.at<effect.duration);
  if(invincibleUntil && now>invincibleUntil){ invincibleUntil=0; }
  // Câmera horizontal acompanha o jogador; o tabuleiro inteiro tem 30 x 13.
  const visibleCols=Math.floor(canvas.width/TILE);
  cameraX=Math.max(0,Math.min(COLS-visibleCols,player.px/TILE-Math.floor(visibleCols/2)));
  cameraY=0;
}
function drawTile(x,y,screenX,screenY){
  const v=map[y][x];
  // Gramado verde no estilo do Bomberman clássico.
  ctx.fillStyle='#078b16'; ctx.fillRect(screenX,screenY,TILE,TILE);
  if(v===1){
    // Parede indestrutível: pedra mais escura para diferenciar dos tijolos quebráveis.
    ctx.fillStyle='#555b60'; ctx.fillRect(screenX+1,screenY+1,TILE-2,TILE-2);
    ctx.fillStyle='#777f85'; ctx.fillRect(screenX+3,screenY+3,TILE-8,5);
    ctx.fillStyle='#30373d'; ctx.fillRect(screenX+4,screenY+11,TILE-8,3);
    ctx.fillStyle='#626a70'; ctx.fillRect(screenX+5,screenY+16,TILE-10,7);
    ctx.fillStyle='#292f34'; ctx.fillRect(screenX+3,screenY+25,TILE-6,3);
    ctx.fillStyle='#70787e'; ctx.fillRect(screenX+7,screenY+30,TILE-14,6);
    ctx.strokeStyle='#171d22'; ctx.lineWidth=2;
    ctx.strokeRect(screenX+1,screenY+1,TILE-2,TILE-2);
  }
  if(v===2){
    // Tijolos quebráveis em tons claros, como na referência.
    ctx.fillStyle='#d1d2ce'; ctx.fillRect(screenX+1,screenY+1,TILE-2,TILE-2);
    ctx.fillStyle='#f4f3ed'; ctx.fillRect(screenX+3,screenY+3,TILE-6,7);
    ctx.fillStyle='#777b7d'; ctx.fillRect(screenX+3,screenY+11,TILE-6,3);
    ctx.fillStyle='#b5b8b7'; ctx.fillRect(screenX+5,screenY+15,TILE-10,7);
    ctx.fillStyle='#555b5f'; ctx.fillRect(screenX+3,screenY+23,TILE-6,3);
    ctx.fillStyle='#e8e8e3'; ctx.fillRect(screenX+7,screenY+27,TILE-14,8);
    ctx.strokeStyle='#34383a'; ctx.lineWidth=1;
    ctx.strokeRect(screenX+1.5,screenY+1.5,TILE-3,TILE-3);
  }
}
function drawPowerOrb(x, y, type){
  const styles = {
    'Fire': ['#ffb52e', '#e33b16', 'F'],
    'Bomb': ['#777f8c', '#202631', 'B'],
    'Speed': ['#fff36a', '#e6a900', '⚡'],
    'Detonator': ['#ff7b70', '#a80016', 'D'],
    'Wall Pass': ['#8be8ff', '#0878bd', 'W'],
    'Bomb Pass': ['#d4a0ff', '#7136b5', 'B+'],
    'Flame Pass': ['#ffb0df', '#bd287f', 'F+']
  };
  const style = styles[type] || ['#ffd84d', '#a86b00', '?'];
  const cx = x + 20, cy = y + 20;
  const gradient = ctx.createRadialGradient(cx - 5, cy - 6, 2, cx, cy, 14);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.22, style[0]);
  gradient.addColorStop(1, style[1]);
  ctx.save();
  ctx.shadowColor = style[0];
  ctx.shadowBlur = 9;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.8)';
  ctx.shadowBlur = 2;
  ctx.fillText(style[2], cx, cy + 0.5);
  ctx.restore();
}


function drawBombermanSprite(x, y, direction, walking) {
  const frame = walking ? Math.floor(performance.now() / 105) % 2 : 0;
  const stepA = frame ? -2 : 2;
  const stepB = -stepA;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Sombra no chão.
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.fillRect(10, 36, 20, 3);

  if (direction === 'up') {
    // Costas: capacete visto por trás, sem olhos ou boca.
    ctx.fillStyle = '#e8e4d9';
    ctx.fillRect(11, 16, 18, 17);
    ctx.fillStyle = '#d7d2c7';
    ctx.fillRect(14, 18, 12, 12);
    ctx.fillStyle = '#d9272e';
    ctx.fillRect(6, 5, 28, 11);
    ctx.fillStyle = '#f0443c';
    ctx.fillRect(10, 2, 20, 6);
    ctx.fillStyle = '#a91d27';
    ctx.fillRect(9, 13, 22, 3);
    // Braços vistos por trás.
    ctx.fillStyle = '#f4f1e7';
    ctx.fillRect(5, 19, 7, 11);
    ctx.fillRect(28, 19, 7, 11);
    // Pernas e botas.
    ctx.fillStyle = '#e8e4d9';
    ctx.fillRect(12 + stepA, 29, 6, 6);
    ctx.fillRect(22 + stepB, 29, 6, 6);
    ctx.fillStyle = '#1676bd';
    ctx.fillRect(10 + stepA, 33, 9, 5);
    ctx.fillRect(21 + stepB, 33, 9, 5);
  } else if (direction === 'left' || direction === 'right') {
    const facingLeft = direction === 'left';
    ctx.save();
    if (facingLeft) {
      ctx.translate(40, 0);
      ctx.scale(-1, 1);
    }
    // Perfil voltado para a direita; espelhado para a esquerda.
    ctx.fillStyle = '#e8e4d9';
    ctx.fillRect(13, 27, 6, 7);
    ctx.fillRect(23 + stepB, 27, 6, 7);
    ctx.fillStyle = '#1676bd';
    ctx.fillRect(11, 32 + (walking && frame ? 1 : 0), 9, 6);
    ctx.fillRect(22 + stepB, 32 + (walking && !frame ? 1 : 0), 9, 6);
    ctx.fillStyle = '#f4f1e7';
    ctx.fillRect(12, 16, 17, 17);
    ctx.fillRect(8, 19, 6, 10);
    ctx.fillStyle = '#e8e4d9';
    ctx.fillRect(7, 27, 7, 5);
    // Cabeça de perfil e capacete.
    ctx.fillStyle = '#f8f5eb';
    ctx.fillRect(12, 7, 19, 18);
    ctx.fillRect(26, 13, 8, 9); // nariz/parte frontal
    ctx.fillStyle = '#d9272e';
    ctx.fillRect(7, 5, 27, 8);
    ctx.fillStyle = '#f0443c';
    ctx.fillRect(11, 2, 20, 6);
    ctx.fillStyle = '#a91d27';
    ctx.fillRect(8, 12, 25, 3);
    // Um olho visível no perfil.
    ctx.fillStyle = '#24242a';
    ctx.fillRect(27, 16, 3, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(28, 16, 1, 2);
    ctx.restore();
  } else {
    // Frente: rosto completo.
    ctx.fillStyle = '#e8e4d9';
    ctx.fillRect(12 + stepA, 28, 6, 7);
    ctx.fillRect(22 + stepB, 28, 6, 7);
    ctx.fillStyle = '#1676bd';
    ctx.fillRect(10 + stepA, 33, 9, 6);
    ctx.fillRect(21 + stepB, 33, 9, 6);
    ctx.fillStyle = '#f4f1e7';
    ctx.fillRect(10, 15, 20, 18);
    ctx.fillStyle = '#fff';
    ctx.fillRect(5, 18, 6, 12);
    ctx.fillRect(29, 18, 6, 12);
    ctx.fillStyle = '#e8e4d9';
    ctx.fillRect(4, 27, 7, 5);
    ctx.fillRect(29, 27, 7, 5);
    ctx.fillStyle = '#f8f5eb';
    ctx.fillRect(9, 7, 22, 18);
    ctx.fillStyle = '#d9272e';
    ctx.fillRect(6, 5, 28, 8);
    ctx.fillStyle = '#f0443c';
    ctx.fillRect(10, 2, 20, 6);
    ctx.fillStyle = '#24242a';
    ctx.fillRect(14, 15, 3, 5);
    ctx.fillRect(24, 15, 3, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(14, 15, 1, 2);
    ctx.fillRect(24, 15, 1, 2);
    ctx.fillStyle = '#282126';
    ctx.fillRect(18, 22, 5, 2);
  }

  ctx.restore();
}

function drawEnemySprite(e, x, y){
  const t=performance.now()/150;
  const bob=Math.sin(t+e.x*1.7+e.y)*1.5;
  const colors=['#e65c72','#62d6e8','#dca4ff','#e8c34f','#85c86b','#ec8bd1','#f17a35','#ff4b4b'];
  const c=colors[e.type]||'#e65c72';
  ctx.save(); ctx.translate(Math.round(x),Math.round(y+bob));
  ctx.fillStyle='rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(20,35,13,3,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=c; ctx.strokeStyle='rgba(20,25,32,.8)'; ctx.lineWidth=2;
  // Silhuetas e acessórios próprios para cada tipo, não apenas troca de cor.
  if(e.type===0){ // Balloom: corpo redondo e pequeno tufo
    ctx.beginPath(); ctx.arc(20,22,14,Math.PI,0); ctx.lineTo(34,31); ctx.quadraticCurveTo(20,39,6,31); ctx.closePath(); ctx.fill();
    ctx.fillRect(17,5,6,5);
  }else if(e.type===1){ // Oneal: corpo oval e antenas
    ctx.beginPath(); ctx.ellipse(20,22,13,16,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=c; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(14,8);ctx.lineTo(10,2);ctx.moveTo(26,8);ctx.lineTo(30,2);ctx.stroke();
  }else if(e.type===2){ // Dahl: orelhas laterais
    ctx.beginPath();ctx.moveTo(7,17);ctx.lineTo(1,9);ctx.lineTo(3,26);ctx.lineTo(7,30);ctx.fill();
    ctx.beginPath();ctx.moveTo(33,17);ctx.lineTo(39,9);ctx.lineTo(37,26);ctx.lineTo(33,30);ctx.fill();
    ctx.beginPath();ctx.arc(20,22,13,Math.PI,0);ctx.lineTo(33,32);ctx.lineTo(7,32);ctx.closePath();ctx.fill();
  }else if(e.type===3){ // Minvo: corpo triangular veloz
    ctx.beginPath();ctx.moveTo(20,5);ctx.lineTo(36,32);ctx.lineTo(20,37);ctx.lineTo(4,32);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(11,11,18,3);
  }else if(e.type===4){ // Kondoria: fantasma largo com braços
    ctx.beginPath();ctx.moveTo(7,31);ctx.lineTo(7,18);ctx.quadraticCurveTo(7,5,20,5);ctx.quadraticCurveTo(33,5,33,18);ctx.lineTo(33,31);ctx.lineTo(27,27);ctx.lineTo(20,32);ctx.lineTo(13,27);ctx.closePath();ctx.fill();
    ctx.fillRect(1,20,7,8);ctx.fillRect(32,20,7,8);
  }else if(e.type===5){ // Ovapi: corpo com espinhos
    ctx.beginPath();ctx.moveTo(20,3);ctx.lineTo(25,10);ctx.lineTo(35,8);ctx.lineTo(32,18);ctx.lineTo(38,27);ctx.lineTo(28,29);ctx.lineTo(20,37);ctx.lineTo(12,29);ctx.lineTo(2,27);ctx.lineTo(8,18);ctx.lineTo(5,8);ctx.lineTo(15,10);ctx.closePath();ctx.fill();
  }else if(e.type===6){ // Pass: corpo baixo com cauda
    ctx.beginPath();ctx.ellipse(18,23,15,12,-.15,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(29,22);ctx.lineTo(39,14);ctx.lineTo(36,28);ctx.closePath();ctx.fill();
  }else{ // Pontan: corpo robusto, coroa e sobrancelhas
    ctx.beginPath();ctx.roundRect(5,9,30,27,8);ctx.fill();
    ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.moveTo(10,10);ctx.lineTo(13,2);ctx.lineTo(20,8);ctx.lineTo(27,2);ctx.lineTo(30,10);ctx.closePath();ctx.fill();
  }
  // Olhos com expressão mais marcada; os tipos finais têm olhar mais agressivo.
  ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(14,21,4,5,0,0,Math.PI*2);ctx.ellipse(26,21,4,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#17202a';ctx.beginPath();ctx.arc(15,22,2,0,Math.PI*2);ctx.arc(27,22,2,0,Math.PI*2);ctx.fill();
  if(e.type>=5){ctx.strokeStyle='#17202a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(10,14);ctx.lineTo(17,16);ctx.moveTo(23,16);ctx.lineTo(30,14);ctx.stroke();}
  ctx.restore();
}

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const visibleCols=Math.ceil(canvas.width/TILE), visibleRows=Math.ceil(canvas.height/TILE);
  const firstCol=Math.floor(cameraX);
  const offsetX=(cameraX-firstCol)*TILE;
  for(let sy=0;sy<visibleRows;sy++) for(let sx=0;sx<visibleCols+1;sx++){
    const x=sx+firstCol,y=sy+cameraY;
    if(inside(x,y)) drawTile(x,y,sx*TILE-offsetX,sy*TILE);
  }
  const px=x=> (x-cameraX)*TILE, py=y=>(y-cameraY)*TILE;
  if(powerItem&&!powerItem.hidden) drawPowerOrb(px(powerItem.x), py(powerItem.y), powerItem.type);
  if(exitItem&&!exitItem.hidden){ ctx.fillStyle=exitItem.active?'#19d98b':'#b04a55';ctx.fillRect(px(exitItem.x)+8,py(exitItem.y)+4,24,34);ctx.fillStyle='#fff';ctx.fillRect(px(exitItem.x)+25,py(exitItem.y)+20,3,3); }
  if(lifeItem && !lifeItem.hidden){
    const lx=px(lifeItem.x)+20, ly=py(lifeItem.y)+20;
    ctx.save(); ctx.translate(lx,ly); ctx.scale(1.15,1.15);
    ctx.fillStyle='#ff344f'; ctx.shadowColor='#ffb0bd'; ctx.shadowBlur=12;
    ctx.beginPath(); ctx.moveTo(0,10); ctx.bezierCurveTo(-23,-4,-12,-18,0,-8); ctx.bezierCurveTo(12,-18,23,-4,0,10); ctx.fill();
    ctx.restore();
  }
  bombs.forEach(b=>{
    const pulse = 1 + Math.sin(performance.now() / 105) * 0.13;
    const radius = 13 * pulse;
    const bx = px(b.x) + 20;
    const by = py(b.y) + 22;
    ctx.save();
    ctx.shadowColor = '#ff9d22';
    ctx.shadowBlur = 5 + (pulse - 1) * 45;
    ctx.fillStyle = '#101116';
    ctx.beginPath();
    ctx.arc(bx, by, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffb22e';
    ctx.fillRect(bx + 3, by - radius - 5, 5, 7);
    ctx.restore();
  });
  // Chamas contínuas: os segmentos vizinhos se unem com pontas arredondadas,
  // evitando o aspecto de quadrados separados.
  if (flames.length) {
    const flameCells = new Set(flames.map(f => keyOf(f.x, f.y)));
    const now = performance.now();
    const flicker = 1 + Math.sin(now / 48) * 0.07;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Liga o centro da explosão às casas vizinhas atingidas.
    ctx.beginPath();
    flames.forEach(f => {
      const cx = px(f.x) + TILE / 2;
      const cy = py(f.y) + TILE / 2;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        if (flameCells.has(keyOf(f.x + dx, f.y + dy)) &&
            (dx > 0 || dy > 0)) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * TILE, cy + dy * TILE);
        }
      });
    });
    ctx.strokeStyle = '#f0440b';
    ctx.lineWidth = 39 * flicker;
    ctx.shadowColor = '#ff5a00';
    ctx.shadowBlur = 18;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    flames.forEach(f => {
      const cx = px(f.x) + TILE / 2;
      const cy = py(f.y) + TILE / 2;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        if (flameCells.has(keyOf(f.x + dx, f.y + dy)) &&
            (dx > 0 || dy > 0)) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * TILE, cy + dy * TILE);
        }
      });
    });
    ctx.strokeStyle = '#ffad22';
    ctx.lineWidth = 29 * flicker;
    ctx.stroke();

    // Núcleo amarelo e branco, também conectado.
    ctx.beginPath();
    flames.forEach(f => {
      const cx = px(f.x) + TILE / 2;
      const cy = py(f.y) + TILE / 2;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        if (flameCells.has(keyOf(f.x + dx, f.y + dy)) &&
            (dx > 0 || dy > 0)) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * TILE, cy + dy * TILE);
        }
      });
    });
    ctx.strokeStyle = '#fff06a';
    ctx.lineWidth = 17 * flicker;
    ctx.stroke();

    // Pontas irregulares dão movimento de fogo em vez de uma faixa rígida.
    flames.forEach(f => {
      const cx = px(f.x) + TILE / 2;
      const cy = py(f.y) + TILE / 2;
      const pulse = 1 + Math.sin(now / 55 + f.x * 1.7 + f.y) * 0.12;
      const radius = 13 * pulse;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius + 5);
      glow.addColorStop(0, '#fffbd0');
      glow.addColorStop(0.38, '#fff06a');
      glow.addColorStop(0.78, '#ff9b16');
      glow.addColorStop(1, 'rgba(255,70,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
  deathEffects.forEach(effect=>{
    const progress=Math.min(1,(performance.now()-effect.at)/effect.duration);
    const cx=effect.x-cameraX*TILE+20, cy=effect.y+20;
    const radius=8+progress*18;
    ctx.save();
    ctx.globalAlpha=1-progress;
    ctx.strokeStyle=['#e65c72','#62d6e8','#dca4ff','#e8c34f','#85c86b','#ec8bd1','#f17a35','#ff4b4b'][effect.type];
    ctx.lineWidth=4*(1-progress)+1;
    ctx.beginPath(); ctx.arc(cx,cy,radius,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle='#fff3a6';
    ctx.beginPath(); ctx.arc(cx,cy,Math.max(2,7*(1-progress)),0,Math.PI*2); ctx.fill();
    ctx.restore();
  });
  enemies.forEach(e=>drawEnemySprite(e, px(e.px/TILE), py(e.py/TILE)));
  if(player&&(player.alive||playerDying)){
    const x=player.px-cameraX*TILE, y=player.py-cameraY*TILE;
    if(playerDying){
      const progress=Math.min(1,(performance.now()-playerDeathAt)/1450);
      ctx.save();
      ctx.globalAlpha=deathCarry ? 1 : 1-progress;
      if (deathCarry) {
        // Inclina o Bomberman na direção em que está sendo arrastado.
        ctx.translate(x + 20, y + 20);
        const angle = deathCarry.dirX !== 0 ? (deathCarry.dirX > 0 ? .28 : -.28) : (deathCarry.dirY > 0 ? .18 : -.18);
        ctx.rotate(angle + Math.sin((performance.now()-playerDeathAt) / 85) * .035);
        ctx.translate(-20, -20);
      } else {
        ctx.translate(x+20,y+20);
        ctx.rotate(progress*Math.PI*2.5);
        const scale=1-progress*.72;
        ctx.scale(scale,scale);
        ctx.translate(-20,-20);
      }
    }
    drawBombermanSprite(x, y, deathCarry ? 'up' : (player.dir || "down"), !playerDying && player.moving);
    if(playerDying) ctx.restore();
  }
  if (phaseTransitionAt) {
    const elapsed = performance.now() - phaseTransitionAt;
    const duration = 1650;
    const progress = Math.min(1, elapsed / duration);
    const fadeIn = Math.min(1, elapsed / 220);
    const fadeOut = Math.min(1, (duration - elapsed) / 350);
    const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
    const scale = 0.72 + 0.28 * (1 - Math.pow(1 - Math.min(1, elapsed / 300), 3));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(3, 8, 14, .62)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('FASE CONCLUÍDA', 0, -38);
    ctx.fillStyle = '#00aaff';
    ctx.font = '900 58px Arial';
    ctx.shadowColor = '#003c62';
    ctx.shadowBlur = 14;
    ctx.fillText(`FASE ${phaseTransitionLevel}`, 0, 20);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d3dceb';
    ctx.font = 'bold 15px Arial';
    ctx.fillText('PREPARE-SE!', 0, 68);
    ctx.restore();
  }
}
function finishPlayerDeath(){
  if (!playerDying) return;
  if (deathCarry && deathCarry.enemy) enemies = enemies.filter(e => e !== deathCarry.enemy);
  playerDying = false;
  deathCarry = null;
  bombs = [];
  flames = [];
  if (playerDeathNoExtraLife) {
    playerDeathNoExtraLife = false;
    endGame(false);
    return;
  }
  // Retorna ao ponto inicial da fase e recebe alguns segundos de proteção.
  player = {x:1,y:1,px:TILE,py:TILE,targetX:1,targetY:1,moving:false,dir:'down',alive:true};
  invincibleUntil = performance.now() + 2500;
  cameraX = 0;
  keys = {};
  statusEl.textContent = `Você perdeu uma vida! Restam ${lives}.`; 
  updateHud();
}

function endGame(won){if(gameOver)return;stopBackgroundMusic();running=false;playerDying=false;gameOver=true;updateHud();overlay.classList.remove('hidden');overlay.querySelector('h1').textContent=won?'FASE CONCLUÍDA':'FIM DE JOGO';overlay.querySelector('p').textContent=won?'Preparando a próxima fase...':'Você foi derrotado! Tente novamente.';startBtn.textContent='JOGAR NOVAMENTE';}
// Controle USB: leitura pela Gamepad API (padrão de mapeamento do navegador).
function pollGamepad(){
  if (!navigator.getGamepads) return;
  const pads = navigator.getGamepads();
  let pad = null;
  for (let i = 0; i < pads.length; i++){
    if (pads[i] && pads[i].connected){ pad = pads[i]; break; }
  }
  if (!pad){ gamepadKeys = {}; gamepadPreviousButtons = []; return; }

  const pressed = index => !!(pad.buttons[index] && pad.buttons[index].pressed);
  // Direcional digital (D-pad) e analógico esquerdo.
  const axisX = pad.axes && pad.axes.length > 0 ? pad.axes[0] : 0;
  const axisY = pad.axes && pad.axes.length > 1 ? pad.axes[1] : 0;
  gamepadKeys = {
    ArrowUp: pressed(12) || axisY < -0.45,
    ArrowDown: pressed(13) || axisY > 0.45,
    ArrowLeft: pressed(14) || axisX < -0.45,
    ArrowRight: pressed(15) || axisX > 0.45
  };

  // Mapeamento confirmado no KP-3124: A (índice 1) coloca a bomba; B (índice 2) detona.
  const aPressed = pressed(1);
  if (aPressed && !gamepadPreviousButtons[1]) handleSpacePress();

  const bPressed = pressed(2);
  if (bPressed && !gamepadPreviousButtons[2] && running && remote) detonatePlacedBombs();

  // START (índice padrão 9): inicia/reinicia o jogo.
  const startPressed = pressed(9);
  if (startPressed && !gamepadPreviousButtons[9] && !running) startGame();
  gamepadPreviousButtons = pad.buttons.map(button => !!button.pressed);
}

function loop(t){const dt=Math.min(50,t-lastTime);lastTime=t;pollGamepad();update(dt);draw();requestAnimationFrame(loop);}
function pressKey(k,down){if(!down)return;
  if(k==='Enter'){if(running && remote) detonatePlacedBombs();return;}
  if(k===' '||k==='Space'){handleSpacePress();return;}
  keys[k]=true;
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' || e.code==='Escape'){
    e.preventDefault();
    e.stopPropagation();
    window.location.assign('./index.html');
    return;
  }
  const k=e.key===' '? 'Space':e.key;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(k))e.preventDefault();
  if (k === 'Space' && e.repeat) return;
  pressKey(k,true);
}, true);
window.addEventListener('keyup',e=>{const k=e.key===' '? 'Space':e.key;keys[k]=false;});
canvas.addEventListener('click', e => {
  e.preventDefault();
  if (running) placeBomb();
});
document.querySelectorAll('[data-key]').forEach(btn=>{
  const k=btn.dataset.key;
  btn.addEventListener('pointerdown',e=>{e.preventDefault();if(k==='Space')handleSpacePress();else keys[k]=true;});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>btn.addEventListener(ev,()=>{keys[k]=false;}));
});
startBtn.addEventListener('click',startGame);
makeMap(); player={x:1,y:1,px:TILE,py:TILE,targetX:1,targetY:1,moving:false,dir:'down',alive:true}; updateHud(); draw(); requestAnimationFrame(loop);
})(); 
