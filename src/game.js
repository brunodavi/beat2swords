const FALL_DURATION = 5000;
const SPAWN_INTERVAL = 1600;
const HIT_TOLERANCE = 75;
const MIN_MOVEMENT = 4;

const directions = [
    'direita',
    'baixo-direita',
    'baixo',
    'baixo-esquerda',
    'esquerda',
    'cima-esquerda',
    'cima',
    'cima-direita'
];

const colors = [
    'red',
    'blue',
    'green',
    'yellow'
];

const activeArrows = new Set();

let score = 0;
let previousX = null;
let previousY = null;

const scoreElement = document.getElementById('score');
const messageElement = document.getElementById('message');

// Carrega o SVG uma única vez.
const response = await fetch('/assets/arrow.svg');
const arrowSVG = await response.text();

// Cria uma seta aleatória.
function createArrow() {
    const arrow = document.createElement('div');

    const directionIndex = Math.floor(Math.random() * 8);
    const color = colors[Math.floor(Math.random() * colors.length)];

    // O SVG original aponta para baixo.
    const rotation = directionIndex * 45 - 90;

    arrow.className = 'arrow';
    arrow.innerHTML = arrowSVG;

    arrow.style.color = color;
    arrow.style.setProperty('--rotation', `${rotation}deg`);
    arrow.style.setProperty(
        '--arrow-duration',
        `${FALL_DURATION}ms`
    );

    arrow.dataset.direction = directionIndex;

    arrow.addEventListener('animationend', () => {
        removeArrow(arrow);
    });

    document.body.append(arrow);
    activeArrows.add(arrow);

    console.log('Nova seta:', directions[directionIndex]);
}

// Remove uma seta.
function removeArrow(arrow) {
    if (!activeArrows.has(arrow)) return;

    activeArrows.delete(arrow);
    arrow.remove();
}

// Procura a seta mais próxima do centro.
function getArrowInHitZone() {
    const centerY = window.innerHeight / 2;

    let closestArrow = null;
    let closestDistance = Infinity;

    for (const arrow of activeArrows) {
        const rect = arrow.getBoundingClientRect();
        const arrowCenter = rect.top + rect.height / 2;

        const distance = Math.abs(arrowCenter - centerY);

        if (distance <= HIT_TOLERANCE && distance < closestDistance) {
            closestArrow = arrow;
            closestDistance = distance;
        }
    }

    return closestArrow;
}

// Converte o movimento em uma das oito direções.
function getSwipeDirection(dx, dy) {
    const angle = (
        Math.atan2(dy, dx) * 180 / Math.PI + 360
    ) % 360;

    return Math.round(angle / 45) % 8;
}

// Detecta o movimento do mouse.
function handlePointerMove(ev) {
    if (previousX === null) {
        previousX = ev.clientX;
        previousY = ev.clientY;
        return;
    }

    const dx = ev.clientX - previousX;
    const dy = ev.clientY - previousY;

    previousX = ev.clientX;
    previousY = ev.clientY;

    const distance = Math.hypot(dx, dy);

    if (distance < MIN_MOVEMENT) return;

    const swipeDirection = getSwipeDirection(dx, dy);
    const arrow = getArrowInHitZone();

    if (!arrow) return;

    const arrowDirection = Number(arrow.dataset.direction);

    if (swipeDirection === arrowDirection) {
        score++;

        scoreElement.textContent = `Pontos: ${score}`;
        messageElement.textContent =
            `Acertou! ${directions[swipeDirection]}`;

        removeArrow(arrow);
    }
}

// Verifica se uma seta passou do centro.
function checkMissedArrows() {
    const centerY = window.innerHeight / 2;

    for (const arrow of activeArrows) {
        const rect = arrow.getBoundingClientRect();
        const arrowCenter = rect.top + rect.height / 2;

        if (arrowCenter > centerY + HIT_TOLERANCE) {
            removeArrow(arrow);
            messageElement.textContent =
                'Você deixou uma seta passar!';
        }
    }

    requestAnimationFrame(checkMissedArrows);
}

// Inicializa o jogo.
export async function startGame() {
    document.addEventListener('pointermove', handlePointerMove);

    createArrow();

    setInterval(createArrow, SPAWN_INTERVAL);

    requestAnimationFrame(checkMissedArrows);
}
