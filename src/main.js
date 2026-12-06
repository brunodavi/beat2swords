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

// Cubos de referência

const geometry = new THREE.BoxGeometry(1, 1, 1);

const materialRed = new THREE.MeshBasicMaterial({
    color: 0xff0000,
});

const materialGreen = new THREE.MeshBasicMaterial({
    color: 0x00ff00,
});

const materialBlue = new THREE.MeshBasicMaterial({
    color: 0x0000ff,
});

const cubeRed = new THREE.Mesh(geometry, materialRed);
const cubeGreen = new THREE.Mesh(geometry, materialGreen);
const cubeBlue = new THREE.Mesh(geometry, materialBlue);

cubeGreen.position.set(-2, 0, 0);
cubeRed.position.set(0, 0, 0);
cubeBlue.position.set(2, 0, 0);

cubeGreen.name = 'Cubo Verde';
cubeRed.name = 'Cubo Vermelho';
cubeBlue.name = 'Cubo Azul';

window.cubeRed = cubeRed;

scene.add(cubeRed);
scene.add(cubeGreen);
scene.add(cubeBlue);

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

sword.position.y = -0.15;
sword.name = 'Espada';

const pivotAxes = new THREE.AxesHelper(1);

pivot.add(sword);
pivot.add(pivotAxes);

pivot.position.z = 3;
pivot.position.y = -1;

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

const deviceEuler = new THREE.Euler();
const deviceQuaternion = new THREE.Quaternion();

const latestQuaternion = new THREE.Quaternion();
const calibrationOffset = new THREE.Quaternion();

// Configuração ajustável dos eixos

const axisCorrection = new THREE.Quaternion();
const axisCorrectionInverse = new THREE.Quaternion();

const axisConfig = {
    x: 0,
    y: 260,
    z: 0,
};

function updateAxisCorrection() {
    const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(axisConfig.x),
        THREE.MathUtils.degToRad(axisConfig.y),
        THREE.MathUtils.degToRad(axisConfig.z),
        'XYZ'
    );

    axisCorrection.setFromEuler(euler);

    axisCorrectionInverse
        .copy(axisCorrection)
        .invert();

    console.log('Configuração dos eixos:', { ...axisConfig });
}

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

function showAxisConfig() {
    console.table(axisConfig);
}

window.setAxis = setAxis;
window.rotateAxis = rotateAxis;
window.showAxisConfig = showAxisConfig;

// Inicializa a correção

updateAxisCorrection();

let calibrated = false;
let hasSensorData = false;

function calibrate() {
    if (!hasSensorData) {
        console.log('Ainda não existem dados dos sensores');
        return;
    }

    calibrationOffset
        .copy(latestQuaternion)
        .invert();

    calibrated = true;

    pivot.quaternion.identity();

    console.log('Espada calibrada!');
    showAxisConfig();
}

window.calibrate = calibrate;

function handleDeviceData(data) {
    if (
        data.alpha === null ||
        data.beta === null ||
        data.gamma === null
    ) {
        return;
    }

    const alpha = THREE.MathUtils.degToRad(data.alpha);
    const beta = THREE.MathUtils.degToRad(data.beta);
    const gamma = THREE.MathUtils.degToRad(data.gamma);

    deviceEuler.set(
        beta,
        alpha,
        -gamma,
        'YXZ'
    );

    deviceQuaternion.setFromEuler(deviceEuler);

    latestQuaternion.copy(deviceQuaternion);

    hasSensorData = true;

    if (!calibrated) return;

    const relativeOrientation = latestQuaternion
        .clone()
        .multiply(calibrationOffset);

    pivot.quaternion
        .copy(axisCorrection)
        .multiply(relativeOrientation)
        .multiply(axisCorrectionInverse);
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
        const data = JSON.parse(event.data);

        if (data.type === 'orientation') {
            handleDeviceData(data);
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

    cubeRed.rotation.x += 2 * delta;
    cubeRed.rotation.y += 2 * delta;

    renderer.render(scene, camera);
}

animate();
