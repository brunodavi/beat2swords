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

const latestQuaternion = new THREE.Quaternion();
const calibrationOffset = new THREE.Quaternion();

const relativeOrientation = new THREE.Quaternion();

// Orientação desejada da espada e estado do filtro

const targetQuaternion = new THREE.Quaternion();

let hasTargetOrientation = false;

// Filtros ajustáveis

let smoothingTime = 0.04; // 40 ms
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

    pivot.quaternion.identity();
    targetQuaternion.identity();
    hasTargetOrientation = true;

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

    // Converte os eixos para o referencial do jogo.
    // O sensor atualiza o destino; a espada acompanha esse destino
    // suavemente durante o loop de animação.

    targetQuaternion
        .copy(axisCorrection)
        .multiply(relativeOrientation)
        .multiply(axisCorrectionInverse)
        .normalize();

    hasTargetOrientation = true;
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

    cubeRed.rotation.x += 2 * delta;
    cubeRed.rotation.y += 2 * delta;

    // Atualiza a espada independentemente da frequência do sensor.

    updateSwordOrientation(delta);

    renderer.render(scene, camera);
}

animate();
