import * as THREE from 'three';

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

const renderer = new THREE.WebGLRenderer();

renderer.setSize(window.innerWidth, window.innerHeight);

document.body.appendChild(renderer.domElement);

window.THREE = THREE;
window.scene = scene;
window.camera = camera;
window.renderer = renderer;

camera.position.z = 5;

// Iluminação para o tronco.
scene.add(new THREE.AmbientLight(0xffffff, 0.75));

const logLight = new THREE.DirectionalLight(0xffffff, 1.6);
logLight.position.set(3, 5, 6);
scene.add(logLight);

// Tronco único, sempre em pé: vem em linha reta em direção à
// câmera (como numa esteira, sem desenhar a esteira). A cada
// nascimento sorteia a marca/corte: ao longo do comprimento
// (vertical) ou faixa horizontal no meio (horizontal). Cortou ou
// passou da câmera sem cortar: nasce outro.
const LOG_SPAWN_Z = -7;
const LOG_PASS_Z = 5.1;
const LOG_SPEED = 1.5;
const LOG_RADIUS = 0.5;
const LOG_HALF_LENGTH = 1.2;
const LOG_MARK_BAND_HEIGHT = 0.22;

const logGeometry = new THREE.CylinderGeometry(
    LOG_RADIUS,
    LOG_RADIUS,
    LOG_HALF_LENGTH * 2,
    24,
);
logGeometry.rotateZ(Math.PI / 2); // eixo do cilindro na horizontal (X)

const logSideMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.95,
});
const logEndMaterial = new THREE.MeshStandardMaterial({
    color: 0xd2a679,
    roughness: 0.9,
});

const logMesh = new THREE.Mesh(
    logGeometry,
    [logSideMaterial, logEndMaterial, logEndMaterial],
);
logMesh.name = 'Tronco';
logMesh.position.set(0, 0, LOG_SPAWN_Z);
scene.add(logMesh);

// Knots na casca só para mostrar o giro rolando até a câmera.
const logKnotMaterial = new THREE.MeshStandardMaterial({
    color: 0x5a3a18,
    roughness: 1,
});

for (const knotPosition of [[0.65, 0.48, 0.08], [-0.8, -0.2, 0.45]]) {
    const knot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 10),
        logKnotMaterial,
    );
    knot.position.set(...knotPosition);
    knot.scale.set(1.4, 0.6, 0.6);
    logMesh.add(knot);
}

// Marca do corte: corte raso na casca revelando a madeira exposta,
// ao longo do comprimento do tronco e voltado para a câmera — uma
// marcação discreta feita no próprio tronco, sem flutuar na frente dele.
// O theta=0 do cilindro aponta para +Z; depois do rotateZ, a faixa
// continua voltada para a câmera. A largura afina até zero nas
// duas pontas, como um arranhão/corte raso na casca.
const logMarkGeometry = new THREE.BufferGeometry();
{
    const positions = [];
    const indices = [];
    const segments = 24;
    const halfLength = LOG_HALF_LENGTH * 0.75;
    const radius = LOG_RADIUS * 1.02;

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const along = -halfLength + t * halfLength * 2;
        const taper = Math.pow(Math.sin(Math.PI * t), 0.7);
        const halfAngle = 0.08 * taper;

        for (const side of [-1, 1]) {
            const theta = side * halfAngle;
            positions.push(
                along,
                radius * Math.sin(theta),
                radius * Math.cos(theta),
            );
        }

        if (i < segments) {
            const a = i * 2;
            indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
    }

    logMarkGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3),
    );
    logMarkGeometry.setIndex(indices);
    logMarkGeometry.computeVertexNormals();
}

const logMarkMaterial = new THREE.MeshStandardMaterial({
    color: 0x6b4429,
    roughness: 1,
    transparent: true,
    opacity: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
});

const logMark = new THREE.Mesh(logMarkGeometry, logMarkMaterial);
logMesh.add(logMark);

// Marca horizontal do meio: risco na frente do tronco em pé, na
// altura do centro, atravessando a largura e afinando até zero
// nas duas laterais, indicando o corte horizontal.
const logMiddleMarkGeometry = new THREE.BufferGeometry();
{
    const positions = [];
    const indices = [];
    const segments = 24;
    const radius = LOG_RADIUS * 1.02;

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const theta = -Math.PI / 2 + t * Math.PI;
        const taper = Math.pow(Math.sin(Math.PI * t), 0.7);
        const halfThickness = 0.045 * taper;

        for (const side of [-1, 1]) {
            positions.push(
                side * halfThickness,
                radius * Math.sin(theta),
                radius * Math.cos(theta),
            );
        }

        if (i < segments) {
            const a = i * 2;
            indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }

    logMiddleMarkGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3),
    );
    logMiddleMarkGeometry.setIndex(indices);
    logMiddleMarkGeometry.computeVertexNormals();
}

const logMiddleMark = new THREE.Mesh(
    logMiddleMarkGeometry,
    logMarkMaterial,
);
logMesh.add(logMiddleMark);

// Marca diagonal do meio: faixa de tinta atravessando a frente do
// tronco em pé na diagonal, de uma lateral à outra pelo centro.
// O tronco continua em pé — só o corte exigido é na diagonal.
const logDiagonalMarkShape = new THREE.Shape();
const logDiagonalMarkHalfLength =
    (LOG_RADIUS * 0.85) / Math.cos(Math.PI / 4);
logDiagonalMarkShape.moveTo(-logDiagonalMarkHalfLength, 0);
logDiagonalMarkShape.quadraticCurveTo(
    -logDiagonalMarkHalfLength * 0.5,
    0.032,
    0,
    0.03,
);
logDiagonalMarkShape.quadraticCurveTo(
    logDiagonalMarkHalfLength * 0.5,
    0.026,
    logDiagonalMarkHalfLength,
    0,
);
logDiagonalMarkShape.quadraticCurveTo(
    logDiagonalMarkHalfLength * 0.5,
    -0.032,
    0,
    -0.03,
);
logDiagonalMarkShape.quadraticCurveTo(
    -logDiagonalMarkHalfLength * 0.5,
    -0.032,
    -logDiagonalMarkHalfLength,
    0,
);

const logDiagonalMark = new THREE.Mesh(
    new THREE.ShapeGeometry(logDiagonalMarkShape),
    logMarkMaterial,
);
logDiagonalMark.visible = false;
scene.add(logDiagonalMark);

window.logMesh = logMesh;

let logCutDirection = 'vertical';
let logDiagonalAngle = Math.PI / 4;

// Direção do corte no plano da tela, em coordenadas do mundo (X/Y):
// horizontal (1,0), vertical (0,1) ou diagonal (±√2/2, √2/2).
let logCutAxisX = 0;
let logCutAxisY = 1;

// Velocidade do tronco em direção à câmera, recalculada a cada
// nascimento conforme a posição sorteada (esquerda/centro/direita).
let logVelocityX = 0;
let logVelocityY = 0;
let logVelocityZ = LOG_SPEED;

function respawnLog() {

    // O tronco fica sempre em pé. Sorteia a direção do próximo corte:
    // - horizontal: marca horizontal no meio, corte atravessando a largura;
    // - vertical: marca ao longo do comprimento, corte de ponta a ponta;
    // - diagonal: marca diagonal atravessando o meio, corte diagonal
    //   de uma lateral à outra (para um lado ou para o outro).
    const roll = Math.random();

    if (roll < 1 / 3) {
        logCutDirection = 'horizontal';
    } else if (roll < 2 / 3) {
        logCutDirection = 'vertical';
    } else {
        logCutDirection = 'diagonal';
    }

    if (logCutDirection === 'horizontal') {
        logCutAxisX = 1;
        logCutAxisY = 0;
    } else if (logCutDirection === 'vertical') {
        logCutAxisX = 0;
        logCutAxisY = 1;
    } else {
        logDiagonalAngle = Math.random() < 0.5
            ? Math.PI / 4
            : (3 * Math.PI) / 4;
        logCutAxisX = Math.cos(logDiagonalAngle);
        logCutAxisY = Math.sin(logDiagonalAngle);
    }

    // Sorteia o lado onde o tronco aparece: esquerda, centro ou
    // direita. Ele vem em linha reta daí até a câmera, então
    // continua crescendo naquela parte da tela até bater no rosto.
    const spawnLanes = [-5, -2.5, 0, 2.5, 5];
    const spawnX = spawnLanes[
        Math.floor(Math.random() * spawnLanes.length)
    ];

    logMesh.position.set(spawnX, 0, LOG_SPAWN_Z);

    const toCameraX = camera.position.x - spawnX;
    const toCameraY = camera.position.y;
    const toCameraZ = camera.position.z - LOG_SPAWN_Z;
    const toCameraLength = Math.hypot(
        toCameraX,
        toCameraY,
        toCameraZ,
    );
    logVelocityX = (toCameraX / toCameraLength) * LOG_SPEED;
    logVelocityY = (toCameraY / toCameraLength) * LOG_SPEED;
    logVelocityZ = (toCameraZ / toCameraLength) * LOG_SPEED;
    logMesh.rotation.set(0, 0, Math.PI / 2);
    logMark.visible = logCutDirection === 'vertical';
    logMiddleMark.visible = logCutDirection === 'horizontal';
    logDiagonalMark.visible = logCutDirection === 'diagonal';
    logDiagonalMark.rotation.z = logDiagonalAngle;
    logMesh.visible = true;
}

respawnLog();

// ======================================================
// PONTOS / RECORDE / FIM DE JOGO
// ======================================================
// Corte certo: 100 pontos. Se o tronco bater no rosto do jogador
// (passar da câmera), perde o jogo. O recorde fica salvo no
// navegador (localStorage).

let score = 0;
let hiscore = 0;
let gameOver = false;

try {
    const savedHiscore = Number(
        localStorage.getItem('beat2swords.hiscore'),
    );
    if (Number.isFinite(savedHiscore) && savedHiscore > 0) {
        hiscore = Math.floor(savedHiscore);
    }
} catch (error) {
    // Sem armazenamento disponível: o recorde vale só nesta sessão.
}

const scoreHud = document.createElement('div');
scoreHud.style.position = 'fixed';
scoreHud.style.top = '12px';
scoreHud.style.left = '50%';
scoreHud.style.transform = 'translateX(-50%)';
scoreHud.style.padding = '8px 16px';
scoreHud.style.background = 'rgba(0, 0, 0, 0.35)';
scoreHud.style.color = '#ffffff';
scoreHud.style.font = '600 18px system-ui, sans-serif';
scoreHud.style.letterSpacing = '1px';
scoreHud.style.borderRadius = '10px';
scoreHud.style.pointerEvents = 'none';
scoreHud.style.zIndex = '9999';
document.body.appendChild(scoreHud);

const gameOverHud = document.createElement('div');
gameOverHud.style.position = 'fixed';
gameOverHud.style.inset = '0';
gameOverHud.style.display = 'none';
gameOverHud.style.alignItems = 'center';
gameOverHud.style.justifyContent = 'center';
gameOverHud.style.flexDirection = 'column';
gameOverHud.style.gap = '10px';
gameOverHud.style.background = 'rgba(0, 0, 0, 0.65)';
gameOverHud.style.color = '#ffffff';
gameOverHud.style.font = '700 20px system-ui, sans-serif';
gameOverHud.style.textAlign = 'center';
gameOverHud.style.cursor = 'pointer';
gameOverHud.style.zIndex = '10000';
document.body.appendChild(gameOverHud);

const gameOverTitle = document.createElement('div');
gameOverTitle.textContent = 'FIM DE JOGO';
gameOverTitle.style.fontSize = '42px';
gameOverTitle.style.letterSpacing = '3px';

const gameOverStats = document.createElement('div');

const gameOverHint = document.createElement('div');
gameOverHint.textContent = 'Clique para jogar de novo';
gameOverHint.style.fontWeight = '400';
gameOverHint.style.opacity = '0.8';

gameOverHud.append(gameOverTitle, gameOverStats, gameOverHint);
gameOverHud.addEventListener('click', () => {
    restartGame();
});

function updateScoreHud() {
    scoreHud.textContent =
        `PONTOS ${score}  •  RECORDE ${hiscore}`;
}

function addScoreForCut() {

    score += 100;

    if (score > hiscore) {
        hiscore = score;
        try {
            localStorage.setItem(
                'beat2swords.hiscore',
                String(hiscore),
            );
        } catch (error) {
            // Recorde vale só nesta sessão.
        }
    }

    updateScoreHud();
    playCutSound(logCutDirection);
}

function restartGame() {
    score = 0;
    gameOver = false;
    gameOverHud.style.display = 'none';
    slashSweepActive = false;
    respawnLog();
    updateScoreHud();
    playStartSound();
}

function loseGame() {

    if (gameOver) return;

    gameOver = true;
    logMesh.visible = false;
    slashSweepActive = false;
    gameOverStats.textContent =
        `PONTOS ${score}  •  RECORDE ${hiscore}`;
    gameOverHud.style.display = 'flex';
    playGameOverSound();
}

function showScore() {
    console.table({ score, hiscore, gameOver });
}

function resetScore() {
    restartGame();
}

function resetHiscore() {
    hiscore = 0;
    try {
        localStorage.removeItem('beat2swords.hiscore');
    } catch (error) {
        // Nada para apagar.
    }
    restartGame();
}

window.showScore = showScore;
window.resetScore = resetScore;
window.resetHiscore = resetHiscore;
window.restartGame = restartGame;

updateScoreHud();

// ======================================================
// SONS (WebAudio, sem arquivos externos)
// ======================================================

let audioContext = null;
let audioMasterGain = null;
let audioMusicGain = null;
let audioNoiseBuffer = null;

function ensureAudio() {

    if (!audioContext) {

        const AudioConstructor =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioConstructor) return null;

        audioContext = new AudioConstructor();

        audioMasterGain = audioContext.createGain();
        audioMasterGain.gain.value = 0.6;
        audioMasterGain.connect(audioContext.destination);

        audioMusicGain = audioContext.createGain();
        audioMusicGain.gain.value = 0.45;
        audioMusicGain.connect(audioMasterGain);

        audioNoiseBuffer = audioContext.createBuffer(
            1,
            audioContext.sampleRate,
            audioContext.sampleRate,
        );

        const data = audioNoiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
    }

    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    return audioContext;
}

// O navegador só libera áudio após um gesto do usuário no PC.
async function handleAudioGesture() {
    const context = ensureAudio();
    if (context && context.state !== 'running') {
        try {
            await context.resume();
        } catch (error) {
            // Áudio continua indisponível até o próximo gesto.
        }
    }
    startMusicScheduler();
}

window.addEventListener('pointerdown', handleAudioGesture, {
    passive: true,
});
window.addEventListener('keydown', handleAudioGesture);

function playNoiseBurst(
    duration,
    frequencyStart,
    frequencyEnd,
    filterType,
    gainPeak,
    filterQ = 1.1,
) {

    const context = ensureAudio();
    if (!context || context.state !== 'running') return;

    const startTime = context.currentTime;

    const source = context.createBufferSource();
    source.buffer = audioNoiseBuffer;
    source.loop = true;

    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = filterQ;
    filter.frequency.setValueAtTime(frequencyStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(
        Math.max(frequencyEnd, 1),
        startTime + duration,
    );

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(
        gainPeak,
        startTime + duration * 0.25,
    );
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + duration,
    );

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioMasterGain);

    source.start(startTime);
    source.stop(startTime + duration + 0.02);
}

function playTone(
    type,
    frequencyStart,
    frequencyEnd,
    duration,
    gainPeak,
    when = null,
    destination = null,
) {

    const context = ensureAudio();
    if (!context || context.state !== 'running') return;

    const startTime = when ?? context.currentTime;

    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequencyStart, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(frequencyEnd, 1),
        startTime + duration,
    );

    const gain = context.createGain();
    gain.gain.setValueAtTime(gainPeak, startTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + duration,
    );

    oscillator.connect(gain);
    gain.connect(destination ?? audioMasterGain);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.02);
}

function playCutSound(direction) {

    // Whoosh de lâmina/faca: ruído com ressonância varrendo rápido,
    // na direção do corte, mais um brilho metálico curto por cima.
    let frequencyStart = 2400;
    let frequencyEnd = 500;

    if (direction === 'vertical') {
        frequencyStart = 500;
        frequencyEnd = 2600;
    } else if (direction === 'diagonal') {
        frequencyStart = 1700;
        frequencyEnd = 650;
    }

    playNoiseBurst(
        0.22,
        frequencyStart,
        frequencyEnd,
        'bandpass',
        0.65,
        5,
    );

    const metallicBase = direction === 'vertical' ? 2900 : 3400;

    [1, 1.48, 2.09].forEach((multiplier, index) => {
        playTone(
            'sine',
            metallicBase * multiplier,
            metallicBase * multiplier * 0.94,
            0.16 - index * 0.03,
            0.055 / (index + 1),
        );
    });

    playTone('triangle', 160, 55, 0.14, 0.2);
}

function playGameOverSound() {
    playNoiseBurst(0.35, 400, 80, 'lowpass', 0.5);
    playTone('sine', 110, 32, 0.5, 0.5);
}

function playStartSound() {
    playTone('square', 660, 880, 0.08, 0.1);
}

// ======================================================
// MÚSICA DE FUNDO — estilo dojo japonês (procedural)
// ======================================================
// Alaúde dedilhado (shamisen sintetizado por Karplus-Strong),
// tambor grave (taiko) esparso e uma flauta longa (shinobue) em
// escala pentatônica japonesa. Liga após o primeiro gesto no PC;
// desliga/liga com setMusicEnabled(false/true) ou pelo botão
// "Música" no celular.

let musicEnabled = true;
let musicTimer = null;
let nextMusicTime = 0;
let musicStep = 0;

const MUSIC_STEP_SECONDS = 60 / 76 / 2; // 76 BPM, colcheias

const MUSIC_SCALE = [
    146.83, // D3
    174.61, // F3
    196.0,  // G3
    220.0,  // A3
    261.63, // C4
    293.66, // D4
    349.23, // F4
    392.0,  // G4
    440.0,  // A4
    523.25, // C5
];

// Índices na escala; null = silêncio naquele passo.
const MUSIC_MELODY = [
    5, null, 4, null, 3, null, 4, null,
    2, null, 3, null, 4, null, null, null,
    5, null, 6, null, 5, null, 4, null,
    3, null, 2, null, 3, null, 1, null,
];

const MUSIC_FLUTE_NOTES = {
    0: 5,
    16: 3,
};

const pluckBufferCache = new Map();

function getPluckBuffer(frequency) {

    if (pluckBufferCache.has(frequency)) {
        return pluckBufferCache.get(frequency);
    }

    const duration = 0.9;
    const length = Math.floor(audioContext.sampleRate * duration);
    const buffer = audioContext.createBuffer(
        1,
        length,
        audioContext.sampleRate,
    );
    const data = buffer.getChannelData(0);
    const period = Math.max(
        2,
        Math.round(audioContext.sampleRate / frequency),
    );

    for (let i = 0; i < period; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    for (let i = 1; i < period; i++) {
        data[i] = (data[i] + data[i - 1]) * 0.5;
    }

    for (let i = period; i < length; i++) {
        const previous = data[i - period];
        const next = data[i - period + 1] ?? previous;
        data[i] = 0.996 * 0.5 * (previous + next);
    }

    pluckBufferCache.set(frequency, buffer);
    return buffer;
}

function playPluck(frequency, time, gainPeak) {

    const source = audioContext.createBufferSource();
    source.buffer = getPluckBuffer(frequency);

    const gain = audioContext.createGain();
    gain.gain.value = gainPeak;

    source.connect(gain);
    gain.connect(audioMusicGain);
    source.start(time);
}

function playFlute(frequency, time, duration, gainPeak) {

    const oscillator = audioContext.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;

    const harmonic = audioContext.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.value = frequency * 2;

    const vibrato = audioContext.createOscillator();
    vibrato.frequency.value = 5;
    const vibratoGain = audioContext.createGain();
    vibratoGain.gain.value = frequency * 0.006;
    vibrato.connect(vibratoGain);
    vibratoGain.connect(oscillator.frequency);

    const harmonicGain = audioContext.createGain();
    harmonicGain.gain.value = 0.25;

    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(
        gainPeak,
        time + 0.09,
    );
    gain.gain.setValueAtTime(gainPeak, time + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        time + duration,
    );

    oscillator.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(audioMusicGain);

    oscillator.start(time);
    harmonic.start(time);
    vibrato.start(time);
    oscillator.stop(time + duration + 0.02);
    harmonic.stop(time + duration + 0.02);
    vibrato.stop(time + duration + 0.02);
}

function scheduleMusicStep(step, time) {

    const melodyIndex = MUSIC_MELODY[step];

    if (melodyIndex !== null && melodyIndex !== undefined) {
        playPluck(MUSIC_SCALE[melodyIndex], time, 0.35);
    }

    const fluteIndex = MUSIC_FLUTE_NOTES[step];

    if (fluteIndex !== undefined) {
        playFlute(
            MUSIC_SCALE[fluteIndex],
            time,
            step === 0 ? 2.3 : 1.9,
            0.055,
        );
    }

    if (step === 0) {
        playTone(
            'sine',
            95,
            44,
            0.5,
            0.3,
            time,
            audioMusicGain,
        );
    } else if (step === 12) {
        playTone(
            'sine',
            140,
            60,
            0.22,
            0.12,
            time,
            audioMusicGain,
        );
    }
}

function scheduleMusic() {

    if (!audioContext || audioContext.state !== 'running') return;

    while (nextMusicTime < audioContext.currentTime + 0.12) {
        scheduleMusicStep(musicStep, nextMusicTime);
        nextMusicTime += MUSIC_STEP_SECONDS;
        musicStep = (musicStep + 1) % MUSIC_MELODY.length;
    }
}

function startMusicScheduler() {

    if (!musicEnabled || musicTimer) return;

    const context = ensureAudio();
    if (!context || context.state !== 'running') return;

    nextMusicTime = context.currentTime + 0.06;
    musicStep = 0;
    musicTimer = setInterval(scheduleMusic, 25);
}

function stopMusicScheduler() {

    if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
    }
}

function setMusicEnabled(enabled) {

    musicEnabled = Boolean(enabled);

    if (musicEnabled) {
        ensureAudio();
        startMusicScheduler();
    } else {
        stopMusicScheduler();
    }

    console.log('Música:', musicEnabled ? 'ligada' : 'desligada');
}

window.setMusicEnabled = setMusicEnabled;

// Espada e pivot

const pivot = new THREE.Group();
const sword = new THREE.Group();

const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.3, 0.15),
    new THREE.MeshBasicMaterial({ color: 0x333333 }),
);

const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 2, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x00ffff }),
);

blade.position.y = 1.0;
blade.scale.x = 0.3;

sword.add(handle);
sword.add(blade);

// Modelos 3D da espada removidos da cena: só fica o efeito de corte.
handle.visible = false;
blade.visible = false;

// Mira no lugar da lâmina: sem modelo 3D e sem feixe. Uma
// pontinha luminosa marca a mira, e o movimento dela dispara
// o efeito de corte — ver updateSlashEffect() abaixo.
const LASER_LENGTH = 12;

const laserGroup = new THREE.Group();
laserGroup.position.y = 0.15; // ponta do cabo, no referencial da espada

const laserBeamGroup = new THREE.Group();

const laserBeamOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, LASER_LENGTH, 12),
    new THREE.MeshBasicMaterial({
        color: 0xff2638,
        transparent: true,
        opacity: 0.35,
    }),
);
laserBeamOuter.position.y = LASER_LENGTH / 2;

const laserBeamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, LASER_LENGTH, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8090 }),
);
laserBeamCore.position.y = LASER_LENGTH / 2;

laserBeamGroup.add(laserBeamOuter);
laserBeamGroup.add(laserBeamCore);
laserGroup.add(laserBeamGroup);

// O feixe longo não é mais usado: fica escondido.
laserBeamGroup.visible = false;

const laserEmitter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.09, 16),
    new THREE.MeshBasicMaterial({ color: 0x881122 }),
);
laserEmitter.position.y = 0.04;
laserEmitter.visible = false;
laserGroup.add(laserEmitter);

sword.add(laserGroup);

// Por enquanto o modo laser é o padrão: lâmina escondida.
blade.visible = false;

// Sem cubos: o único alvo agora é o tronco, detectado pela
// mira cruzando o centro dele (ver updateSlashEffect).

const laserHitMarker = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
);
laserHitMarker.visible = false;
scene.add(laserHitMarker);

// Distância da mira até a "tela" virtual onde o corte é desenhado.
// Maior distância = o mesmo giro do celular anda mais na tela.
// Ajuste no console com setScreenDistance(valor), ex.: 2, 3, 4, 5.
let miraDistance = 12;

const slashTip = new THREE.Vector3();
const slashPreviousTip = new THREE.Vector3();
const slashMovement = new THREE.Vector3();
const slashPreviousTipNDC = new THREE.Vector3();
const slashCurrentTipNDC = new THREE.Vector3();
const logCenterNDC = new THREE.Vector3();
const logEdgeNDC = new THREE.Vector3();

// Travessia da mira sobre o tronco: acumula o menor e o maior X
// percorridos num mesmo movimento horizontal rápido, na altura
// do tronco. Só corta quando a travessia cobre o tronco inteiro.
let slashSweepActive = false;
let slashSweepDirection = 0;
let slashSweepMin = 0;
let slashSweepMax = 0;
let slashSweepIdleTime = 0;

let slashHasPreviousTip = false;
let slashSpawnCooldown = 0;

// Efeitos de corte: faíscas/linhas rápidas que aparecem quando a
// mira se move, já orientadas na direção do movimento (horizontal,
// vertical ou diagonal). Piscina fixa de meshes reutilizáveis.
const slashEffectLife = 0.28;
const slashEffects = [];

const slashEffectGeometry = new THREE.PlaneGeometry(1, 0.07);

for (let i = 0; i < 14; i++) {

    const material = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(slashEffectGeometry, material);
    mesh.renderOrder = 999;
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);

    slashEffects.push({ mesh, age: 0, active: false });
}

// Fita do corte (imagem de referência): uma linha luminosa que
// acompanha a mira, grossa e branca na ponta e afinando até
// sumir na cauda — como um arco/feixe de espada. É uma malha de
// triângulos com 2 vértices por ponto do caminho da mira.
const slashTrailMaxPoints = 48;
const slashTrailPoints = []; // do mais novo para o mais antigo

const slashTrailPositionAttribute = new THREE.BufferAttribute(
    new Float32Array(slashTrailMaxPoints * 2 * 3),
    3,
);
const slashTrailColorAttribute = new THREE.BufferAttribute(
    new Float32Array(slashTrailMaxPoints * 2 * 3),
    3,
);

const slashTrailIndices = [];

for (let i = 0; i < slashTrailMaxPoints - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    slashTrailIndices.push(a, b, c, b, d, c);
}

const slashTrailGeometry = new THREE.BufferGeometry();
slashTrailGeometry.setAttribute('position', slashTrailPositionAttribute);
slashTrailGeometry.setAttribute('color', slashTrailColorAttribute);
slashTrailGeometry.setIndex(slashTrailIndices);
slashTrailGeometry.setDrawRange(0, 0);

const slashTrailMesh = new THREE.Mesh(
    slashTrailGeometry,
    new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
    }),
);
slashTrailMesh.renderOrder = 999;
slashTrailMesh.frustumCulled = false;
slashTrailMesh.visible = false;
scene.add(slashTrailMesh);

function setScreenDistance(distance) {

    if (!Number.isFinite(distance) || distance <= 0) {
        console.error('Use setScreenDistance(valor maior que zero).');
        return;
    }

    miraDistance = distance;
    slashTrailPoints.length = 0;
    slashHasPreviousTip = false;
    slashSweepActive = false;

    console.log('Distância da mira:', miraDistance);
}

window.setScreenDistance = setScreenDistance;

let laserMode = true;

const laserOrigin = new THREE.Vector3();
const laserDirection = new THREE.Vector3();

sword.position.y = -0.15;
sword.name = 'Espada';

pivot.add(sword);

// Mão no centro da tela: esse é o foco da calibração da mira.
const basePivotPosition = new THREE.Vector3(0, 0, 3);

pivot.position.copy(basePivotPosition);

// Referência da calibração: no calibrate, a mira aponta para o
// centro da tela (para dentro da cena, -Z), sem inclinação lateral.
// É só um offset de exibição aplicado por último; a calibração do
// celular continua a mesma. Para a espada reta para cima como
// antes: setHandAngle(0, 0). Para a mão diagonal de antes:
// setHandAngle(-28, 16).
const holdAngle = {
    x: -90,
    z: 0,
};

const holdOffsetQuaternion = new THREE.Quaternion();

function updateHoldOffset() {

    holdOffsetQuaternion.setFromEuler(
        new THREE.Euler(
            THREE.MathUtils.degToRad(holdAngle.x),
            0,
            THREE.MathUtils.degToRad(holdAngle.z),
            'XYZ',
        ),
    );
}

updateHoldOffset();

function setHandAngle(xDegrees, zDegrees) {

    if (!Number.isFinite(xDegrees) || !Number.isFinite(zDegrees)) {
        console.error('Use setHandAngle(grausX, grausZ).');
        return;
    }

    holdAngle.x = xDegrees;
    holdAngle.z = zDegrees;

    updateHoldOffset();

    console.log('Ângulo da mão:', holdAngle);
}

window.setHandAngle = setHandAngle;

function setHandPosition(x, y, z) {

    if (![x, y, z].every(Number.isFinite)) {
        console.error('Use setHandPosition(x, y, z).');
        return;
    }

    basePivotPosition.set(x, y, z);

    console.log('Posição da mão:', basePivotPosition);
}

window.setHandPosition = setHandPosition;

window.sword = sword;
window.pivot = pivot;

scene.add(pivot);

// Controle manual pelo console

const orientation = new THREE.Quaternion();

function rotatePivot(axis, degrees) {
    const angle = THREE.MathUtils.degToRad(degrees);

    const axisVector = new THREE.Vector3(...axis).normalize();

    orientation.setFromAxisAngle(axisVector, angle);

    pivot.quaternion.copy(orientation);
}

window.rotatePivot = rotatePivot;

// Orientação dos sensores

const latestQuaternion = new THREE.Quaternion();
const calibrationOffset = new THREE.Quaternion();

const relativeOrientation = new THREE.Quaternion();
const scaledRelativeOrientation = new THREE.Quaternion();

// Orientação desejada da espada e estado do filtro

const targetQuaternion = new THREE.Quaternion();

let hasTargetOrientation = false;

// ======================================================
// MOVIMENTO VIRTUAL DA ESPADA
// ======================================================

// A rotação continua vindo do Quaternion.
// A posição virtual é estimada separadamente pela aceleração linear.

const virtualOffset = new THREE.Vector3();
const renderedOffset = new THREE.Vector3();

const movementVelocity = new THREE.Vector3();
const movementAcceleration = new THREE.Vector3();
const correctedAcceleration = new THREE.Vector3();
const filteredMovementAcceleration = new THREE.Vector3();
const accelerationBias = new THREE.Vector3();
const zeroMovementVector = new THREE.Vector3();

const movementConfig = {
    scale: 2.0,                         // escala visual: metros estimados -> unidades Three.js
    maxDisplacement: 0.35,              // limite estimado em metros por eixo
    maxSpeed: 1.8,                      // limite da velocidade estimada (m/s)
    accelerationDeadZone: 0.16,         // ignora ruído de aceleração (m/s²)
    stationaryAccelerationThreshold: 0.32,
    stationaryGyroscopeThreshold: 0.18, // rad/s
    stationaryHoldSeconds: 0.18,
    stationaryExitSeconds: 0.12,
    stationaryExitAccelerationThreshold: 0.45,
    stationaryExitGyroscopeThreshold: 0.7, // rad/s
    biasAdaptationSeconds: 2.0,
    velocityDamping: 1.6,
    returnTime: 0.38,
    renderSmoothing: 0.035,
    accelerationFilterTime: 0.045,
    gestureThreshold: 1.25,             // m/s²
    gestureCooldownMs: 280,
    maxMotionIntervalSeconds: 0.12,
};

// Translação pelo acelerômetro desligada por padrão no modo laser:
// a posição fica fixa e só a rotação (RelativeOrientationSensor) mexe
// na mira. Para voltar ao modo espada: setLaserMode(false).
let movementEnabled = false;
let movementIsStationary = true;
let movementState = 'modo laser: sem translação';

let lastMotionSequence = null;
let lastMotionReceivedAt = null;
let stationaryDuration = 0;
let stationaryExitDuration = 0;

let currentGesture = 'nenhum';
let lastGestureAt = 0;
let hasFilteredAcceleration = false;

// Filtros ajustáveis

let smoothingTime = 0.08; // 80 ms
let miraSensitivity = 1.5;
let deadZoneDegrees = 0.15; // graus

// Correção dos eixos

const axisCorrection = new THREE.Quaternion();
const axisCorrectionInverse = new THREE.Quaternion();

const axisMapQuaternion = new THREE.Quaternion();
const fineAxisCorrection = new THREE.Quaternion();

const axisMatrix = new THREE.Matrix4();

const axisConfig = {
    x: 0,
    y: 0,
    z: 0,
};

// Direções possíveis para cada eixo

const axisDirections = {
    x: new THREE.Vector3(1, 0, 0),
    '-x': new THREE.Vector3(-1, 0, 0),

    y: new THREE.Vector3(0, 1, 0),
    '-y': new THREE.Vector3(0, -1, 0),

    z: new THREE.Vector3(0, 0, 1),
    '-z': new THREE.Vector3(0, 0, -1),
};

// Mapeamento inicial: identidade

let axisMapConfig = {
    x: 'x',
    y: 'y',
    z: 'z',
};

// Referencial usado para calcular a rotação

let rotationMode = 'local';

// Atualiza a correção combinada

function updateAxisCorrection() {

    // Ajuste fino em graus

    const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(axisConfig.x),
        THREE.MathUtils.degToRad(axisConfig.y),
        THREE.MathUtils.degToRad(axisConfig.z),
        'XYZ'
    );

    fineAxisCorrection.setFromEuler(euler);

    // Combina o mapeamento com o ajuste fino

    axisCorrection
        .copy(fineAxisCorrection)
        .multiply(axisMapQuaternion)
        .normalize();

    axisCorrectionInverse
        .copy(axisCorrection)
        .invert();

    console.log('Correção atualizada');

    showAxisConfig();
}

// Define a correspondência entre os eixos

function setAxisMap(x, y, z) {

    const mappedX = axisDirections[x];
    const mappedY = axisDirections[y];
    const mappedZ = axisDirections[z];

    if (!mappedX || !mappedY || !mappedZ) {
        console.error(
            'Eixos inválidos. Use x, -x, y, -y, z ou -z.'
        );
        return;
    }

    // Verifica se a combinação forma uma orientação válida.

    const determinant = mappedX
        .clone()
        .cross(mappedY)
        .dot(mappedZ);

    if (Math.abs(determinant - 1) > 0.0001) {
        console.error(
            'Mapeamento inválido: os três eixos precisam formar uma base direita.'
        );
        return;
    }

    axisMatrix.makeBasis(
        mappedX,
        mappedY,
        mappedZ
    );

    axisMapQuaternion
        .setFromRotationMatrix(axisMatrix)
        .normalize();

    axisMapConfig = { x, y, z };

    updateAxisCorrection();

    console.log('Novo mapeamento:', axisMapConfig);
}

// Ajuste fino da orientação

function setAxis(x, y, z) {

    axisConfig.x = x;
    axisConfig.y = y;
    axisConfig.z = z;

    updateAxisCorrection();
}

function rotateAxis(axis, degrees) {

    if (!['x', 'y', 'z'].includes(axis)) {
        console.error('Eixo inválido. Use x, y ou z.');
        return;
    }

    axisConfig[axis] += degrees;

    updateAxisCorrection();
}

// Define o referencial da rotação

function setRotationMode(mode) {

    if (!['local', 'world'].includes(mode)) {
        console.error("Use 'local' ou 'world'.");
        return;
    }

    rotationMode = mode;

    console.log('Referencial:', rotationMode);
}

// Mostra a configuração atual

function showAxisConfig() {

    console.log('Mapeamento:');
    console.table(axisMapConfig);

    console.log('Correção fina:');
    console.table(axisConfig);

    console.log('Referencial:', rotationMode);
}

// Configura a suavização em milissegundos

function setSmoothing(milliseconds) {

    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
        console.error('Informe um valor válido em milissegundos.');
        return;
    }

    smoothingTime = milliseconds / 1000;

    console.log('Suavização:', milliseconds, 'ms');
}

// Configura a zona morta em graus

function setDeadZone(degrees) {

    if (!Number.isFinite(degrees) || degrees < 0) {
        console.error('Informe um valor válido em graus.');
        return;
    }

    deadZoneDegrees = degrees;

    console.log('Zona morta:', degrees, 'graus');
}

// Mostra as configurações atuais dos filtros

function showFilterConfig() {

    console.table({
        smoothingTime: `${(smoothingTime * 1000).toFixed(1)} ms`,
        deadZoneDegrees: `${deadZoneDegrees.toFixed(2)}°`,
    });
}

window.setSmoothing = setSmoothing;
window.setDeadZone = setDeadZone;
window.showFilterConfig = showFilterConfig;

// Reinicia todos os ajustes

function resetAxis() {

    axisConfig.x = 0;
    axisConfig.y = 0;
    axisConfig.z = 0;

    axisMapConfig = {
        x: 'x',
        y: 'y',
        z: 'z',
    };

    axisMapQuaternion.identity();

    updateAxisCorrection();

    console.log('Eixos reiniciados.');
}

// ======================================================
// CONFIGURAÇÃO E DIAGNÓSTICO DO MOVIMENTO VIRTUAL
// ======================================================

function setMovementEnabled(enabled) {

    movementEnabled = Boolean(enabled);

    if (!movementEnabled) {
        movementVelocity.set(0, 0, 0);
        virtualOffset.set(0, 0, 0);
        renderedOffset.set(0, 0, 0);
        movementState = 'movimento translacional desativado';
        pivot.position.copy(basePivotPosition);
    }

    console.log(
        'Movimento translacional:',
        movementEnabled ? 'ativado' : 'desativado'
    );
}

function setMovementConfig(options = {}) {

    const allowedKeys = new Set(
        Object.keys(movementConfig)
    );

    for (const [key, value] of Object.entries(options)) {

        if (!allowedKeys.has(key)) {
            console.warn(`Configuração desconhecida: ${key}`);
            continue;
        }

        if (!Number.isFinite(value) || value < 0) {
            console.warn(`Valor inválido para ${key}:`, value);
            continue;
        }

        movementConfig[key] = value;
    }

    console.log('Configuração de movimento atualizada:');
    console.table(movementConfig);
}

function resetVirtualMovement() {

    virtualOffset.set(0, 0, 0);
    renderedOffset.set(0, 0, 0);
    movementVelocity.set(0, 0, 0);
    movementAcceleration.set(0, 0, 0);
    correctedAcceleration.set(0, 0, 0);
    filteredMovementAcceleration.set(0, 0, 0);
    accelerationBias.set(0, 0, 0);

    hasFilteredAcceleration = false;
    stationaryDuration = 0;
    stationaryExitDuration = 0;
    movementIsStationary = true;
    movementState = 'centralizada';

    currentGesture = 'nenhum';
    lastGestureAt = 0;

    // Preserva lastMotionSequence para não integrar novamente
    // a última amostra que já foi recebida antes do reset.
    lastMotionReceivedAt = performance.now();

    pivot.position.copy(basePivotPosition);

    console.log('Movimento virtual reiniciado.');
}

function showMovementState() {

    console.log('Estado do movimento virtual:');

    console.table({

        enabled: movementEnabled,
        state: movementState,
        gesture: currentGesture,
        stationary: movementIsStationary,

        offsetX: virtualOffset.x.toFixed(3),
        offsetY: virtualOffset.y.toFixed(3),
        offsetZ: virtualOffset.z.toFixed(3),

        velocityX: movementVelocity.x.toFixed(3),
        velocityY: movementVelocity.y.toFixed(3),
        velocityZ: movementVelocity.z.toFixed(3),

        accelerationX: correctedAcceleration.x.toFixed(3),
        accelerationY: correctedAcceleration.y.toFixed(3),
        accelerationZ: correctedAcceleration.z.toFixed(3),

        biasX: accelerationBias.x.toFixed(3),
        biasY: accelerationBias.y.toFixed(3),
        biasZ: accelerationBias.z.toFixed(3),

        lastMotionSequence: lastMotionSequence ?? '--',
    });

    console.log('Configuração:');
    console.table(movementConfig);
}

window.setMovementEnabled = setMovementEnabled;
window.setMovementConfig = setMovementConfig;
window.resetVirtualMovement = resetVirtualMovement;
window.showMovementState = showMovementState;

// Disponibiliza no console

window.setAxis = setAxis;
window.rotateAxis = rotateAxis;
window.setAxisMap = setAxisMap;
window.setRotationMode = setRotationMode;
window.showAxisConfig = showAxisConfig;
window.resetAxis = resetAxis;

// Inicializa

updateAxisCorrection();

let calibrated = false;
let hasSensorData = false;

// Calibração

function calibrate() {

    if (!hasSensorData) {
        console.log('Ainda não existem dados dos sensores');
        return;
    }

    calibrationOffset
        .copy(latestQuaternion)
        .invert();

    calibrated = true;

    relativeOrientation.identity();

    pivot.quaternion.copy(holdOffsetQuaternion);
    targetQuaternion.copy(holdOffsetQuaternion);
    hasTargetOrientation = true;

    resetVirtualMovement();

    console.log('Espada calibrada!');
}

window.calibrate = calibrate;

// Converte rotação para eixo e ângulo

function getAxisAngle(quaternion) {

    const q = quaternion.clone().normalize();

    // Escolhe a representação do menor ângulo.

    if (q.w < 0) {
        q.set(-q.x, -q.y, -q.z, -q.w);
    }

    const w = THREE.MathUtils.clamp(q.w, -1, 1);

    const angle = 2 * Math.acos(w);

    const sinHalf = Math.sqrt(
        Math.max(0, 1 - w * w)
    );

    const axis = sinHalf < 0.000001
        ? new THREE.Vector3(0, 0, 0)
        : new THREE.Vector3(
            q.x / sinHalf,
            q.y / sinHalf,
            q.z / sinHalf
        );

    return {
        axis,
        angle: THREE.MathUtils.radToDeg(angle),
    };
}

// Inspeciona o movimento atual

function showRotation() {

    if (!calibrated) {
        console.log('Execute calibrate() primeiro.');
        return;
    }

    const result = getAxisAngle(relativeOrientation);

    const mappedAxis = result.axis
        .clone()
        .applyQuaternion(axisCorrection);

    console.log('Movimento atual:');

    console.table({
        referencial: rotationMode,

        angulo: result.angle.toFixed(2) + '°',

        sensorX: result.axis.x.toFixed(3),
        sensorY: result.axis.y.toFixed(3),
        sensorZ: result.axis.z.toFixed(3),

        jogoX: mappedAxis.x.toFixed(3),
        jogoY: mappedAxis.y.toFixed(3),
        jogoZ: mappedAxis.z.toFixed(3),
    });
}

window.showRotation = showRotation;

// ======================================================
// DETECÇÃO DE GESTOS E INTEGRAÇÃO DA ACELERAÇÃO
// ======================================================

function classifyGesture(acceleration) {

    const x = Math.abs(acceleration.x);
    const y = Math.abs(acceleration.y);
    const z = Math.abs(acceleration.z);

    if (z > Math.max(x, y) * 1.25) {
        return 'estocada';
    }

    if (x > y * 1.35) {
        return acceleration.x >= 0
            ? 'corte horizontal para a direita'
            : 'corte horizontal para a esquerda';
    }

    if (y > x * 1.35) {
        return acceleration.y >= 0
            ? 'corte vertical para cima'
            : 'corte vertical para baixo';
    }

    const horizontal = acceleration.x >= 0
        ? 'direita'
        : 'esquerda';

    const vertical = acceleration.y >= 0
        ? 'cima'
        : 'baixo';

    return `corte diagonal (${vertical} + ${horizontal})`;
}

function detectGesture(acceleration) {

    const magnitude = acceleration.length();

    if (magnitude < movementConfig.gestureThreshold) {
        return;
    }

    const now = performance.now();

    if (
        now - lastGestureAt <
        movementConfig.gestureCooldownMs
    ) {
        return;
    }

    currentGesture = classifyGesture(acceleration);
    lastGestureAt = now;

    // Sem log automático a cada golpe: o console fica livre para
    // mostrar só alertas/erros. O último golpe continua guardado
    // em currentGesture e pode ser visto com showMovementState().
}

function processMotionSample(motion) {

    if (!movementEnabled || !calibrated || !motion) {
        return;
    }

    const linear = motion.linearAcceleration;

    if (!linear) {
        return;
    }

    const values = [linear.x, linear.y, linear.z];

    if (!values.every(Number.isFinite)) {
        return;
    }

    // Cada leitura do sensor é processada somente uma vez.
    // A mesma amostra pode chegar repetida nas mensagens de orientação.

    if (
        !Number.isSafeInteger(linear.sequence) ||
        linear.sequence === lastMotionSequence
    ) {
        return;
    }

    lastMotionSequence = linear.sequence;
    lastMotionReceivedAt = performance.now();

    const intervalMs = linear.intervalMs;

    if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
        movementState = 'aguardando próxima amostra de aceleração';
        return;
    }

    const rawDelta = intervalMs / 1000;

    // Não integramos intervalos muito longos porque isso criaria
    // deslocamentos artificiais após atrasos ou pausas na comunicação.

    if (rawDelta > movementConfig.maxMotionIntervalSeconds) {

        movementVelocity.set(0, 0, 0);
        movementAcceleration.set(0, 0, 0);
        stationaryDuration = 0;
        movementState = 'intervalo de sensor muito longo';

        return;
    }

    const delta = THREE.MathUtils.clamp(
        rawDelta,
        0.005,
        0.08
    );

    // A aceleração veio nos eixos físicos do aparelho.
    // Primeiro transformamos para a referência da calibração.
    // Depois aplicamos o mesmo mapeamento usado pela espada.

    movementAcceleration.set(
        linear.x,
        linear.y,
        linear.z
    );

    movementAcceleration
        .applyQuaternion(relativeOrientation)
        .applyQuaternion(axisCorrection);

    const accelerationMagnitude =
        movementAcceleration.length();

    // O giroscópio ajuda a decidir se o aparelho realmente está parado.

    const gyro = motion.gyroscope;

    const hasGyroscope = gyro &&
        [gyro.x, gyro.y, gyro.z].every(Number.isFinite);

    const gyroMagnitude = hasGyroscope
        ? Math.hypot(gyro.x, gyro.y, gyro.z)
        : 0;

    const accelerationIsSmall =
        accelerationMagnitude <=
        movementConfig.stationaryAccelerationThreshold;

    const rotationIsSmall =
        !hasGyroscope ||
        gyroMagnitude <=
        movementConfig.stationaryGyroscopeThreshold;

    const stationaryCandidate =
        accelerationIsSmall && rotationIsSmall;

    // Histerese na saída do repouso: uma amostra ruidosa isolada
    // (tremor da mão segurando parado) não deve interromper a
    // recentralização. Só saímos do repouso com movimento claro,
    // ou se a amostra ambígua persistir por stationaryExitSeconds.
    const clearMovement =
        accelerationMagnitude >
            movementConfig.stationaryExitAccelerationThreshold ||
        (hasGyroscope &&
            gyroMagnitude >
                movementConfig.stationaryExitGyroscopeThreshold);

    if (stationaryCandidate) {

        stationaryDuration += delta;
        stationaryExitDuration = 0;

    } else {

        stationaryDuration = 0;

        stationaryExitDuration = clearMovement
            ? movementConfig.stationaryExitSeconds
            : stationaryExitDuration + delta;
    }

    // ZUPT: após um período parado, corrigimos a velocidade estimada
    // para zero e atualizamos lentamente o viés do acelerômetro.

    if (
        stationaryCandidate &&
        stationaryDuration >= movementConfig.stationaryHoldSeconds
    ) {

        movementIsStationary = true;
        movementVelocity.set(0, 0, 0);

        const biasAlpha = 1 - Math.exp(
            -delta / movementConfig.biasAdaptationSeconds
        );

        accelerationBias.lerp(
            movementAcceleration,
            biasAlpha
        );

        correctedAcceleration.set(0, 0, 0);
        filteredMovementAcceleration.set(0, 0, 0);
        hasFilteredAcceleration = false;

        movementState = virtualOffset.lengthSq() > 0.0004
            ? 'parado: recentralizando'
            : 'parado: centralizada';

        return;
    }

    // Ainda parado (com tolerância ao ruído): mantém a
    // recentralização contínua no loop de animação e não integra
    // essa amostra ruidosa como deslocamento.
    if (
        movementIsStationary &&
        stationaryExitDuration < movementConfig.stationaryExitSeconds
    ) {

        movementVelocity.set(0, 0, 0);

        movementState = virtualOffset.lengthSq() > 0.0004
            ? 'parado: recentralizando'
            : 'parado: centralizada';

        return;
    }

    movementIsStationary = false;
    stationaryExitDuration = 0;

    // Compensa o viés aprendido durante os períodos estacionários.

    correctedAcceleration
        .copy(movementAcceleration)
        .sub(accelerationBias);

    // Zona morta vetorial para eliminar ruído pequeno.

    if (
        correctedAcceleration.length() <
        movementConfig.accelerationDeadZone
    ) {
        correctedAcceleration.set(0, 0, 0);
    }

    // Suaviza a aceleração antes da integração.

    const filterAlpha = 1 - Math.exp(
        -delta / movementConfig.accelerationFilterTime
    );

    if (!hasFilteredAcceleration) {

        filteredMovementAcceleration.copy(correctedAcceleration);
        hasFilteredAcceleration = true;

    } else {

        filteredMovementAcceleration.lerp(
            correctedAcceleration,
            filterAlpha
        );
    }

    // Detecta o tipo provável de golpe pela direção predominante.

    detectGesture(filteredMovementAcceleration);

    // Integra aceleração -> velocidade -> deslocamento.

    movementVelocity.addScaledVector(
        filteredMovementAcceleration,
        delta
    );

    // Limita a velocidade e reduz a deriva durante a desaceleração.

    movementVelocity.clampLength(
        0,
        movementConfig.maxSpeed
    );

    const damping = Math.exp(
        -movementConfig.velocityDamping * delta
    );

    movementVelocity.multiplyScalar(damping);

    virtualOffset.addScaledVector(
        movementVelocity,
        delta
    );

    // Limita o volume de movimento virtual.

    const max = movementConfig.maxDisplacement;

    for (const axis of ['x', 'y', 'z']) {

        if (virtualOffset[axis] > max) {

            virtualOffset[axis] = max;

            if (movementVelocity[axis] > 0) {
                movementVelocity[axis] = 0;
            }

        } else if (virtualOffset[axis] < -max) {

            virtualOffset[axis] = -max;

            if (movementVelocity[axis] < 0) {
                movementVelocity[axis] = 0;
            }
        }
    }

    movementState = 'movimento detectado';
}

// Atualiza a posição virtual e recentraliza a espada quando o celular para.

function updateVirtualMovement(delta) {

    if (!movementEnabled) {
        pivot.position.copy(basePivotPosition);
        return;
    }

    const safeDelta = THREE.MathUtils.clamp(delta, 0, 0.1);

    // Se deixarmos de receber amostras, não continuamos assumindo movimento.

    const noRecentMotion =
        lastMotionReceivedAt === null ||
        performance.now() - lastMotionReceivedAt > 250;

    if (noRecentMotion) {

        movementIsStationary = true;
        movementVelocity.set(0, 0, 0);
    }

    // Retorno exponencial ao centro. Isso é uma recentralização virtual,
    // não uma estimativa de posição física absoluta.

    if (movementIsStationary) {

        const returnAlpha = 1 - Math.exp(
            -safeDelta / movementConfig.returnTime
        );

        virtualOffset.lerp(
            zeroMovementVector,
            returnAlpha
        );
    }

    // Suaviza a posição visual sem alterar a integração dos sensores.

    const renderAlpha = 1 - Math.exp(
        -safeDelta / movementConfig.renderSmoothing
    );

    renderedOffset.lerp(
        virtualOffset,
        renderAlpha
    );

    // A posição é aplicada em coordenadas do mundo, independente
    // da rotação atual da espada.

    pivot.position
        .copy(basePivotPosition)
        .addScaledVector(
            renderedOffset,
            movementConfig.scale
        );
}

// ======================================================
// MODO LASER (MIRA) — só rotação, sem translação
// ======================================================

function setLaserMode(enabled = true) {

    laserMode = Boolean(enabled);

    // Sem modelos 3D em nenhum dos modos: só o efeito de corte.
    blade.visible = false;
    handle.visible = false;
    laserEmitter.visible = false;
    laserGroup.visible = true;
    laserBeamGroup.visible = false;
    laserHitMarker.visible = false;

    slashTrailPoints.length = 0;
    slashTrailMesh.visible = false;
    slashHasPreviousTip = false;
    slashSweepActive = false;

    for (const effect of slashEffects) {
        effect.active = false;
        effect.mesh.visible = false;
    }

    // Mira: posição fixa (acelerômetro não desloca nada).
    // Desligado: volta à translação anterior pelo acelerômetro
    // (sem modelo visível, só para teste interno).
    setMovementEnabled(!laserMode);

    console.log(
        'Modo corte:',
        laserMode
            ? 'ligado (só rotação, efeito de corte na tela)'
            : 'desligado (translação pelo acelerômetro, sem modelo)',
    );
}

window.setLaserMode = setLaserMode;

function updateSlashEffect(delta) {

    if (!laserMode) return;

    laserGroup.getWorldPosition(laserOrigin);

    // A mira fica a miraDistance da mão, ao longo do mesmo eixo
    // local que a lâmina usava (+Y já com o offset de calibração
    // aplicado no pivot). A distância define quanto o giro do
    // celular anda na tela.
    laserDirection
        .set(0, 1, 0)
        .applyQuaternion(pivot.quaternion);

    slashTip
        .copy(laserOrigin)
        .addScaledVector(laserDirection, miraDistance);

    laserHitMarker.position.copy(slashTip);
    laserHitMarker.visible = true;

    // Corte no tronco: só vale movimento rápido bem ao longo da
    // direção sorteada (horizontal, vertical ou diagonal),
    // atravessando a marca de uma ponta à outra. Aí ele some e
    // nasce outro, com o tipo sorteado novamente.
    if (!slashHasPreviousTip) {

        slashPreviousTip.copy(slashTip);
        slashPreviousTipNDC.copy(slashTip).project(camera);
        slashHasPreviousTip = true;

    } else if (delta > 0 && logMesh.visible) {

        slashMovement.subVectors(slashTip, slashPreviousTip);

        const speed2D = Math.hypot(
            slashMovement.x,
            slashMovement.y,
        ) / delta;

        const movementAlong =
            slashMovement.x * logCutAxisX +
            slashMovement.y * logCutAxisY;
        const movementAcross =
            slashMovement.x * -logCutAxisY +
            slashMovement.y * logCutAxisX;

        const isAlongLog =
            Math.abs(movementAlong) >
            3 * Math.abs(movementAcross);

        if (
            speed2D > 5 &&
            isAlongLog &&
            logMesh.position.z < camera.position.z
        ) {

            slashCurrentTipNDC.copy(slashTip).project(camera);
            logCenterNDC.copy(logMesh.position).project(camera);

            // Extremidade ao longo da direção do corte, projetada:
            // comprimento inteiro no vertical; largura do tronco
            // em pé no horizontal do meio; diagonal até as laterais
            // do tronco em pé (x = ±raio, y acompanha a diagonal).
            const cutHalfExtent = logCutDirection === 'vertical'
                ? LOG_HALF_LENGTH
                : logCutDirection === 'horizontal'
                    ? LOG_RADIUS
                    : LOG_RADIUS / Math.cos(Math.PI / 4);

            logEdgeNDC.set(
                logMesh.position.x + logCutAxisX * cutHalfExtent,
                logMesh.position.y + logCutAxisY * cutHalfExtent,
                logMesh.position.z,
            ).project(camera);

            // Eixo do corte já projetado na tela (NDC), normalizado.
            let axisNDCX = logEdgeNDC.x - logCenterNDC.x;
            let axisNDCY = logEdgeNDC.y - logCenterNDC.y;
            const axisNDCLength = Math.hypot(axisNDCX, axisNDCY);

            if (axisNDCLength > 0.000001) {
                axisNDCX /= axisNDCLength;
                axisNDCY /= axisNDCLength;
            }

            const perpNDCX = -axisNDCY;
            const perpNDCY = axisNDCX;

            const centerAlong =
                logCenterNDC.x * axisNDCX + logCenterNDC.y * axisNDCY;
            const axisMinNDC = centerAlong - axisNDCLength;
            const axisMaxNDC = centerAlong + axisNDCLength;

            // Referência perpendicular projetada: raio no corte
            // vertical/diagonal; meia-altura da faixa no horizontal.
            const acrossExtent = logCutDirection === 'horizontal'
                ? LOG_MARK_BAND_HEIGHT / 2
                : LOG_RADIUS;

            logEdgeNDC.set(
                logMesh.position.x + -logCutAxisY * acrossExtent,
                logMesh.position.y + logCutAxisX * acrossExtent,
                logMesh.position.z,
            ).project(camera);

            const halfAcrossNDC = Math.abs(
                (logEdgeNDC.x - logCenterNDC.x) * perpNDCX +
                (logEdgeNDC.y - logCenterNDC.y) * perpNDCY,
            );

            // Preciso: só conta a faixa central, onde está a marca
            // pintada — não o tronco inteiro na outra dimensão.
            const markBandHalf = logCutDirection === 'horizontal'
                ? halfAcrossNDC
                : halfAcrossNDC * 0.4;

            const currentAlong =
                slashCurrentTipNDC.x * axisNDCX +
                slashCurrentTipNDC.y * axisNDCY;
            const previousAlong =
                slashPreviousTipNDC.x * axisNDCX +
                slashPreviousTipNDC.y * axisNDCY;
            const currentAcross =
                slashCurrentTipNDC.x * perpNDCX +
                slashCurrentTipNDC.y * perpNDCY;
            const previousAcross =
                slashPreviousTipNDC.x * perpNDCX +
                slashPreviousTipNDC.y * perpNDCY;
            const centerAcross =
                logCenterNDC.x * perpNDCX + logCenterNDC.y * perpNDCY;

            const inMarkBand =
                Math.abs(currentAcross - centerAcross) <= markBandHalf;
            const previousInMarkBand =
                Math.abs(previousAcross - centerAcross) <= markBandHalf;

            const direction = Math.sign(movementAlong);

            if (inMarkBand && direction !== 0) {

                if (
                    !slashSweepActive ||
                    direction !== slashSweepDirection
                ) {
                    slashSweepActive = true;
                    slashSweepDirection = direction;
                    slashSweepMin = currentAlong;
                    slashSweepMax = currentAlong;

                    if (previousInMarkBand) {
                        slashSweepMin = Math.min(
                            slashSweepMin,
                            previousAlong,
                        );
                        slashSweepMax = Math.max(
                            slashSweepMax,
                            previousAlong,
                        );
                    }
                } else {
                    slashSweepMin = Math.min(
                        slashSweepMin,
                        currentAlong,
                    );
                    slashSweepMax = Math.max(
                        slashSweepMax,
                        currentAlong,
                    );
                }

                slashSweepIdleTime = 0;

                // Preciso: precisa alcançar as duas extremidades
                // do tronco projetadas na tela (tolerância de 1%).
                const endTolerance = (axisMaxNDC - axisMinNDC) * 0.01;

                if (
                    slashSweepMin <= axisMinNDC + endTolerance &&
                    slashSweepMax >= axisMaxNDC - endTolerance
                ) {
                    slashSweepActive = false;
                    logMesh.visible = false;
                    addScoreForCut();
                    respawnLog();
                }

            } else {

                // Saiu da faixa da marca: a travessia é cancelada.
                slashSweepActive = false;
            }

        } else {

            slashSweepIdleTime += delta;

            if (slashSweepIdleTime > 0.05) {
                slashSweepActive = false;
            }
        }

        slashCurrentTipNDC.copy(slashTip).project(camera);
        slashPreviousTip.copy(slashTip);
        slashPreviousTipNDC.copy(slashCurrentTipNDC);
    }

    // Guarda a nova posição da mira no caminho do corte quando
    // Mais novo primeiro; a cauda vai saindo quando enche.
    const lastPoint = slashTrailPoints[0];

    if (
        !lastPoint ||
        lastPoint.position.distanceToSquared(slashTip) > 0.000225
    ) {
        slashTrailPoints.unshift({ position: slashTip.clone() });

        if (slashTrailPoints.length > slashTrailMaxPoints) {
            slashTrailPoints.pop();
        }
    }

    const count = slashTrailPoints.length;

    slashTrailMesh.visible = count > 1;

    if (count < 2) {
        slashTrailGeometry.setDrawRange(0, 0);
        return;
    }

    const positions = slashTrailPositionAttribute.array;
    const colors = slashTrailColorAttribute.array;

    for (let i = 0; i < count; i++) {

        const point = slashTrailPoints[i].position;
        const newer = slashTrailPoints[Math.max(i - 1, 0)].position;
        const older = slashTrailPoints[
            Math.min(i + 1, count - 1)
        ].position;

        slashMovement.subVectors(newer, older);

        // Perpendicular no plano da tela (X/Y).
        let perpX = 1;
        let perpY = 0;

        const movementLength = Math.hypot(
            slashMovement.x,
            slashMovement.y,
        );

        if (movementLength > 0.000001) {
            perpX = -slashMovement.y / movementLength;
            perpY = slashMovement.x / movementLength;
        }

        // t=0 na mira (ponta), t=1 na cauda do rastro.
        const t = i / (count - 1);
        const halfWidth = 0.1 * Math.pow(1 - t, 1.5);
        const fade = Math.pow(1 - t, 2);

        const left = i * 6;
        const right = left + 3;

        positions[left] = point.x + perpX * halfWidth;
        positions[left + 1] = point.y + perpY * halfWidth;
        positions[left + 2] = point.z;

        positions[right] = point.x - perpX * halfWidth;
        positions[right + 1] = point.y - perpY * halfWidth;
        positions[right + 2] = point.z;

        // Branco azulado na ponta, apagando para preto (invisível
        // no modo aditivo) na cauda.
        const red = fade * 0.8;
        const green = fade * 0.92;
        const blue = fade;

        colors[left] = red;
        colors[left + 1] = green;
        colors[left + 2] = blue;
        colors[right] = red;
        colors[right + 1] = green;
        colors[right + 2] = blue;
    }

    slashTrailGeometry.setDrawRange(0, (count - 1) * 6);
    slashTrailPositionAttribute.needsUpdate = true;
    slashTrailColorAttribute.needsUpdate = true;
}

// Recebe Quaternion pelo WebSocket

function handleDeviceData(data) {

    if (
        !Array.isArray(data.quaternion) ||
        data.quaternion.length !== 4
    ) {
        return;
    }

    const [x, y, z, w] = data.quaternion;

    if (![x, y, z, w].every(Number.isFinite)) {
        return;
    }

    const magnitude = Math.hypot(x, y, z, w);

    if (magnitude < 0.000001) {
        return;
    }

    latestQuaternion.set(
        x / magnitude,
        y / magnitude,
        z / magnitude,
        w / magnitude
    );

    hasSensorData = true;

    // Ajuste de distância feito no celular (control.js):
    // só aplica quando o valor muda, para não reiniciar o
    // rastreamento do corte a cada mensagem.
    if (
        Number.isFinite(data.screenDistance) &&
        data.screenDistance > 0 &&
        data.screenDistance !== miraDistance
    ) {
        setScreenDistance(data.screenDistance);
    }

    // Sensibilidade e suavização vindas dos controles do celular.
    if (
        Number.isFinite(data.miraSensitivity) &&
        data.miraSensitivity > 0 &&
        data.miraSensitivity !== miraSensitivity
    ) {
        miraSensitivity = data.miraSensitivity;
        console.log('Sensibilidade da mira:', miraSensitivity);
    }

    if (
        Number.isFinite(data.smoothingMs) &&
        data.smoothingMs >= 0 &&
        Math.abs(data.smoothingMs / 1000 - smoothingTime) > 0.000001
    ) {
        setSmoothing(data.smoothingMs);
    }

    // Botão de música do celular (control.js).
    if (
        typeof data.musicEnabled === 'boolean' &&
        data.musicEnabled !== musicEnabled
    ) {
        setMusicEnabled(data.musicEnabled);
    }

    // Botão "Calibrar mira" da tela do celular (control.js):
    // usa este quaternion recém-chegado como nova referência.
    if (data.calibrateRequest) {
        calibrate();
    }

    // Botão OK do celular (control.js): continua o jogo após o
    // fim de jogo. No meio da partida, não reinicia nada.
    if (data.restartRequest && gameOver) {
        restartGame();
    }

    if (!calibrated) return;

    // Escolhe o referencial da rotação.

    if (rotationMode === 'local') {

        relativeOrientation
            .copy(calibrationOffset)
            .multiply(latestQuaternion);

    } else {

        relativeOrientation
            .copy(latestQuaternion)
            .multiply(calibrationOffset);
    }

    // Sensibilidade da mira: escala o ângulo da rotação em relação
    // à calibração (1 = normal, menor = mira anda menos, maior =
    // mira anda mais para o mesmo giro do celular).
    if (miraSensitivity !== 1) {
        scaledRelativeOrientation
            .identity()
            .slerp(relativeOrientation, miraSensitivity)
            .normalize();
        relativeOrientation.copy(scaledRelativeOrientation);
    }

    // Converte os eixos para o referencial do jogo.
    // O sensor atualiza o destino; a espada acompanha esse destino
    // suavemente durante o loop de animação.

    targetQuaternion
        .copy(holdOffsetQuaternion)
        .multiply(axisCorrection)
        .multiply(relativeOrientation)
        .multiply(axisCorrectionInverse)
        .normalize();

    hasTargetOrientation = true;

    // Processa a última amostra de aceleração linear e giroscópio.
    processMotionSample(data.motion);
}

// Atualiza a orientação visual da espada com suavização e zona morta

function updateSwordOrientation(delta) {

    if (!calibrated || !hasTargetOrientation) {
        return;
    }

    // Diferença angular entre a orientação atual e o destino.

    const angle = pivot.quaternion.angleTo(targetQuaternion);

    const deadZone = THREE.MathUtils.degToRad(deadZoneDegrees);

    // Ignora oscilações abaixo do limite configurado.

    if (angle <= deadZone) {
        return;
    }

    // Suavização desativada: aplica o destino imediatamente.

    if (smoothingTime <= 0) {
        pivot.quaternion.copy(targetQuaternion);
        return;
    }

    // Evita um salto grande após uma pausa ou aba inativa.

    const safeDelta = THREE.MathUtils.clamp(delta, 0, 0.1);

    // Interpolação independente da taxa de quadros.

    const amount = 1 - Math.exp(-safeDelta / smoothingTime);

    pivot.quaternion
        .slerp(targetQuaternion, amount)
        .normalize();
}

// Conexão WebSocket

function connectGameSocket() {

    const socket = new WebSocket(
        `wss://${location.hostname}:3001?role=game`
    );

    socket.addEventListener('open', () => {
        console.log('Conectado ao controle');
    });

    socket.addEventListener('message', (event) => {

        try {
            const data = JSON.parse(event.data);

            if (data.type === 'orientation') {
                handleDeviceData(data);
            }

        } catch (error) {
            console.error('Erro ao interpretar os dados:', error);
        }
    });

    socket.addEventListener('close', () => {

        console.log('Conexão perdida. Reconectando...');

        setTimeout(connectGameSocket, 1500);
    });

    socket.addEventListener('error', (error) => {
        console.error('Erro WebSocket:', error);
    });

    window.gameSocket = socket;
}

connectGameSocket();

// Animação

const timer = new THREE.Timer();

timer.connect(document);

function animate(timestamp) {

    requestAnimationFrame(animate);

    timer.update(timestamp);

    const delta = timer.getDelta();

    // Tronco avançando em direção à câmera, com a marca pintada
    // sempre voltada para ela. Se bater no rosto (passar da
    // câmera) sem ser cortado, o jogador perde.
    if (!gameOver) {

        logMesh.position.x += logVelocityX * delta;
        logMesh.position.y += logVelocityY * delta;
        logMesh.position.z += logVelocityZ * delta;

        if (logMesh.position.z > LOG_PASS_Z) {
            loseGame();
        }
    }

    logDiagonalMark.position.set(
        logMesh.position.x,
        logMesh.position.y,
        logMesh.position.z + LOG_RADIUS + 0.02,
    );
    logDiagonalMark.visible =
        logMesh.visible && logCutDirection === 'diagonal';

    // Atualiza a rotação da espada.
    updateSwordOrientation(delta);

    // Atualiza o deslocamento virtual estimado pela aceleração.
    updateVirtualMovement(delta);

    // Atualiza o efeito de corte quando a mira se move.
    updateSlashEffect(delta);

    renderer.render(scene, camera);
}

animate();
