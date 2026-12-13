const FALL_DURATION = 5000;
const SPAWN_INTERVAL = 1600;
const HIT_TOLERANCE = 75;
const MIN_SWIPE_DISTANCE = 30;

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

const scoreElement = document.getElementById('score');
const messageElement = document.getElementById('message');

let score = 0;

// Carrega o SVG apenas uma vez.
const response = await fetch('/assets/arrow.svg');
const arrowSVG = await response.text();

// Cria uma seta com direção e cor aleatórias.
function createArrow() {
    const arrow = document.createElement('div');

    const directionIndex = Math.floor(Math.random() * 8);
    const color = colors[Math.floor(Math.random() * colors.length)];

    // A seta original aponta para baixo (90 graus).
    const rotation = directionIndex * 45 - 90;

    arrow.className = 'arrow';
    arrow.innerHTML = arrowSVG;

    arrow.style.color = color;
    arrow.style.setProperty('--rotation', `${rotation}deg`);
    arrow.style.animationDuration = `${FALL_DURATION / 1000}s`;

    arrow.dataset.direction = directionIndex;

    arrow.addEventListener('animationend', () => {
        removeArrow(arrow);
    });

    document.body.append(arrow);
    activeArrows.add(arrow);

    console.log('Nova seta:', directions[directionIndex]);
}

function removeArrow(arrow) {
    if (!activeArrows.has(arrow)) return;

    activeArrows.delete(arrow);
    arrow.remove();
}

// Procura a seta mais próxima da linha central.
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

// Converte o movimento do mouse em uma das oito direções.
function getSwipeDirection(dx, dy) {
    let angle = Math.atan2(dy, dx) * 180 / Math.PI;

    angle = (angle + 360) % 360;

    const index = Math.round(angle / 45) % 8;

    return index;
}

// Verifica se alguma seta passou da linha central sem ser cortada.
function checkMissedArrows() {
    const centerY = window.innerHeight / 2;

    for (const arrow of activeArrows) {
        const rect = arrow.getBoundingClientRect();
        const arrowCenter = rect.top + rect.height / 2;

        if (arrowCenter > centerY + HIT_TOLERANCE) {
            removeArrow(arrow);
            messageElement.textContent = 'Você deixou uma seta passar!';
        }
    }

    requestAnimationFrame(checkMissedArrows);
}


let previousX = null;
let previousY = null;

const MIN_MOVEMENT = 4;

document.addEventListener('pointermove', (ev) => {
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
});

// Começa o jogo.
createArrow();

setInterval(createArrow, SPAWN_INTERVAL);

requestAnimationFrame(checkMissedArrows);
