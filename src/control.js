const connection = document.querySelector('#connection');
const gameStatus = document.querySelector('#game');
const button = document.querySelector('#connect');
const output = document.querySelector('#data');

let socket;

// Botão para calibrar pelo celular: aponta o celular para o centro
// da tela do jogo e aperta aqui. O pedido vai junto na próxima
// mensagem de orientação e o PC usa aquele quaternion como referência.
let calibrateRequested = false;

const calibrateButton = document.createElement('button');
calibrateButton.type = 'button';
calibrateButton.textContent = 'Calibrar mira';
calibrateButton.disabled = true;
calibrateButton.style.marginLeft = '8px';
calibrateButton.style.padding = '10px 14px';
calibrateButton.style.fontSize = '16px';

calibrateButton.addEventListener('click', () => {
    calibrateRequested = true;
    calibrateButton.textContent = 'Calibrando...';
});

if (button?.after) {
    button.after(calibrateButton);
} else {
    document.body.appendChild(calibrateButton);
}

// Distância da tela: mesmo ajuste do setScreenDistance do PC,
// mas controlado daqui do celular. O valor vai junto em todas
// as mensagens de orientação; o PC só aplica quando muda.
let screenDistance = 12;
let screenDistanceDirty = true;

const screenDistanceControl = document.createElement('div');
screenDistanceControl.style.marginTop = '10px';
screenDistanceControl.style.fontSize = '16px';

const screenDistanceLabel = document.createElement('label');
screenDistanceLabel.textContent = 'Distância da tela: ';
screenDistanceLabel.htmlFor = 'screen-distance';

const screenDistanceInput = document.createElement('input');
screenDistanceInput.type = 'range';
screenDistanceInput.id = 'screen-distance';
screenDistanceInput.min = '1';
screenDistanceInput.max = '12';
screenDistanceInput.step = '0.5';
screenDistanceInput.value = '12';
screenDistanceInput.style.width = '160px';
screenDistanceInput.style.verticalAlign = 'middle';

const screenDistanceValue = document.createElement('span');
screenDistanceValue.textContent = '12.0';

screenDistanceInput.addEventListener('input', () => {
    screenDistance = Number(screenDistanceInput.value);
    screenDistanceDirty = true;
    screenDistanceValue.textContent = screenDistance.toFixed(1);
});

screenDistanceControl.append(
    screenDistanceLabel,
    screenDistanceInput,
    screenDistanceValue,
);

if (calibrateButton.after) {
    calibrateButton.after(screenDistanceControl);
} else {
    document.body.appendChild(screenDistanceControl);
}

// Sensibilidade da mira: quanto o giro do celular anda na tela.
// 1.0 = normal; menor = mira anda menos; maior = mira anda mais.
let miraSensitivity = 1.5;
let miraSensitivityDirty = true;

const miraSensitivityControl = document.createElement('div');
miraSensitivityControl.style.marginTop = '6px';
miraSensitivityControl.style.fontSize = '16px';

const miraSensitivityLabel = document.createElement('label');
miraSensitivityLabel.textContent = 'Sensibilidade da mira: ';
miraSensitivityLabel.htmlFor = 'mira-sensitivity';

const miraSensitivityInput = document.createElement('input');
miraSensitivityInput.type = 'range';
miraSensitivityInput.id = 'mira-sensitivity';
miraSensitivityInput.min = '0.3';
miraSensitivityInput.max = '2';
miraSensitivityInput.step = '0.1';
miraSensitivityInput.value = '1.5';
miraSensitivityInput.style.width = '160px';
miraSensitivityInput.style.verticalAlign = 'middle';

const miraSensitivityValue = document.createElement('span');
miraSensitivityValue.textContent = '1.5×';

miraSensitivityInput.addEventListener('input', () => {
    miraSensitivity = Number(miraSensitivityInput.value);
    miraSensitivityDirty = true;
    miraSensitivityValue.textContent = `${miraSensitivity.toFixed(1)}×`;
});

miraSensitivityControl.append(
    miraSensitivityLabel,
    miraSensitivityInput,
    miraSensitivityValue,
);

if (screenDistanceControl.after) {
    screenDistanceControl.after(miraSensitivityControl);
} else {
    document.body.appendChild(miraSensitivityControl);
}

// Suavização da mira em milissegundos: menor = responde mais
// rápido (menos duro/travado); maior = movimento mais filtrado.
let smoothingMs = 80;
let smoothingDirty = true;

const smoothingControl = document.createElement('div');
smoothingControl.style.marginTop = '6px';
smoothingControl.style.fontSize = '16px';

const smoothingLabel = document.createElement('label');
smoothingLabel.textContent = 'Suavização: ';
smoothingLabel.htmlFor = 'mira-smoothing';

const smoothingInput = document.createElement('input');
smoothingInput.type = 'range';
smoothingInput.id = 'mira-smoothing';
smoothingInput.min = '0';
smoothingInput.max = '100';
smoothingInput.step = '5';
smoothingInput.value = '80';
smoothingInput.style.width = '160px';
smoothingInput.style.verticalAlign = 'middle';

const smoothingValue = document.createElement('span');
smoothingValue.textContent = '80 ms';

smoothingInput.addEventListener('input', () => {
    smoothingMs = Number(smoothingInput.value);
    smoothingDirty = true;
    smoothingValue.textContent = `${smoothingMs} ms`;
});

smoothingControl.append(
    smoothingLabel,
    smoothingInput,
    smoothingValue,
);

if (miraSensitivityControl.after) {
    miraSensitivityControl.after(smoothingControl);
} else {
    document.body.appendChild(smoothingControl);
}

// Botão OK para continuar quando der fim de jogo no PC: o pedido
// vai junto na próxima mensagem de orientação e o PC reinicia a
// partida (só tem efeito se estiver em game over).
let restartRequested = false;

const okButton = document.createElement('button');
okButton.type = 'button';
okButton.textContent = 'OK';
okButton.disabled = true;
okButton.style.marginTop = '12px';
okButton.style.padding = '12px 22px';
okButton.style.fontSize = '18px';
okButton.style.fontWeight = '700';

okButton.addEventListener('click', () => {
    restartRequested = true;
    okButton.textContent = 'Continuando...';
});

if (smoothingControl.after) {
    smoothingControl.after(okButton);
} else {
    document.body.appendChild(okButton);
}

// Liga/desliga a música de fundo no PC. O valor vai junto na
// próxima mensagem de orientação (só quando muda).
let musicEnabled = true;
let musicDirty = true;

const musicButton = document.createElement('button');
musicButton.type = 'button';
musicButton.textContent = 'Música: ligada';
musicButton.style.marginTop = '10px';
musicButton.style.marginLeft = '8px';
musicButton.style.padding = '10px 14px';
musicButton.style.fontSize = '16px';

musicButton.addEventListener('click', () => {
    musicEnabled = !musicEnabled;
    musicDirty = true;
    musicButton.textContent = musicEnabled
        ? 'Música: ligada'
        : 'Música: desligada';
});

if (okButton.after) {
    okButton.after(musicButton);
} else {
    document.body.appendChild(musicButton);
}

let orientationSensor = null;
let sensorsStarted = false;

// Configuração

const SENSOR_FREQUENCY = 60;
const MOTION_SENSOR_FREQUENCY = 30;
const REFERENCE_FRAME = 'device';

const UI_UPDATE_INTERVAL = 250;

let lastUIUpdate = 0;

// ======================================================
// DIAGNÓSTICO DO CELULAR E WEBSOCKET
// ======================================================

let sampleSequence = 0;

let previousSensorTimestamp = null;
let previousCallbackTime = null;

const phoneDiagnostics = {
    receivedReadings: 0,
    sentMessages: 0,
    failedMessages: 0,
    skippedMessages: 0,

    latest: {
        sequence: null,
        sensorIntervalMs: null,
        callbackIntervalMs: null,
        serializationMs: null,
        sendCallMs: null,
        bufferedBeforeSend: null,
        bufferedAfterSend: null,
    },
};

// ======================================================
// SENSORES COMPLEMENTARES
// ======================================================

const motionSensors = {

    accelerometer: {
        label: 'Acelerômetro',
        unit: 'm/s²',
        status: 'não iniciado',
        instance: null,
        x: null,
        y: null,
        z: null,
        intervalMs: null,
        sensorIntervalMs: null,
        timestamp: null,
        lastSensorTimestamp: null,
        sequence: 0,
        lastCallbackTime: null,
        readings: 0,
    },

    linearAcceleration: {
        label: 'Aceleração linear',
        unit: 'm/s²',
        status: 'não iniciado',
        instance: null,
        x: null,
        y: null,
        z: null,
        intervalMs: null,
        sensorIntervalMs: null,
        timestamp: null,
        lastSensorTimestamp: null,
        sequence: 0,
        lastCallbackTime: null,
        readings: 0,
    },

    gravity: {
        label: 'Gravidade',
        unit: 'm/s²',
        status: 'não iniciado',
        instance: null,
        x: null,
        y: null,
        z: null,
        intervalMs: null,
        sensorIntervalMs: null,
        timestamp: null,
        lastSensorTimestamp: null,
        sequence: 0,
        lastCallbackTime: null,
        readings: 0,
    },

    gyroscope: {
        label: 'Giroscópio',
        unit: 'rad/s',
        status: 'não iniciado',
        instance: null,
        x: null,
        y: null,
        z: null,
        intervalMs: null,
        sensorIntervalMs: null,
        timestamp: null,
        lastSensorTimestamp: null,
        sequence: 0,
        lastCallbackTime: null,
        readings: 0,
    },

    magnetometer: {
        label: 'Magnetômetro',
        unit: 'µT',
        status: 'não iniciado',
        instance: null,
        x: null,
        y: null,
        z: null,
        intervalMs: null,
        sensorIntervalMs: null,
        timestamp: null,
        lastSensorTimestamp: null,
        sequence: 0,
        lastCallbackTime: null,
        readings: 0,
    },
};

// ======================================================
// DEVICE MOTION API (API LEGADA)
// ======================================================

const deviceMotionData = {

    status: 'não iniciado',

    acceleration: null,

    accelerationIncludingGravity: null,

    rotationRate: null,

    interval: null,

    lastEventTime: null,

    readings: 0,
};

let deviceMotionListenerAttached = false;

// ======================================================
// FORMATAÇÃO
// ======================================================

function formatNumber(value, decimals = 2) {

    return Number.isFinite(value)
        ? value.toFixed(decimals)
        : '--';
}

function formatMs(value) {

    return Number.isFinite(value)
        ? `${value.toFixed(2)} ms`
        : '--';
}

function formatVector(x, y, z, unit) {

    if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(z)
    ) {
        return '--';
    }

    return `X: ${x.toFixed(3)} | Y: ${y.toFixed(3)} | Z: ${z.toFixed(3)} ${unit}`;
}

function formatMotionSensor(sensor) {

    if (!sensor) return '--';

    if (
        !Number.isFinite(sensor.x) ||
        !Number.isFinite(sensor.y) ||
        !Number.isFinite(sensor.z)
    ) {
        return sensor.status;
    }

    return `
${formatVector(
        sensor.x,
        sensor.y,
        sensor.z,
        sensor.unit
    )}

Intervalo: ${formatMs(sensor.intervalMs)}
Leituras: ${sensor.readings}
Estado: ${sensor.status}
    `.trim();
}

function formatLegacyVector(vector, unit) {

    if (!vector) return '--';

    return formatVector(
        vector.x,
        vector.y,
        vector.z,
        unit
    );
}

// ======================================================
// ATUALIZAÇÃO VISUAL
// ======================================================

function updateDiagnosticsUI() {

    const d = phoneDiagnostics.latest;

    const q = orientationSensor?.quaternion;

    let quaternionText = 'Aguardando leitura';

    if (q && q.length === 4) {

        quaternionText = `
X: ${q[0].toFixed(5)}
Y: ${q[1].toFixed(5)}
Z: ${q[2].toFixed(5)}
W: ${q[3].toFixed(5)}
        `.trim();
    }

    output.textContent = `
================================
ORIENTAÇÃO
================================

Referencial: ${REFERENCE_FRAME}
Frequência solicitada: ${SENSOR_FREQUENCY} Hz

${quaternionText}

================================
DIAGNÓSTICO DO WEBSOCKET
================================

Leituras: ${phoneDiagnostics.receivedReadings}
Mensagens enviadas: ${phoneDiagnostics.sentMessages}
Falhas: ${phoneDiagnostics.failedMessages}
Envios ignorados: ${phoneDiagnostics.skippedMessages}

Sequência: ${d.sequence ?? '--'}

Intervalo do sensor:
${formatMs(d.sensorIntervalMs)}

Intervalo dos callbacks:
${formatMs(d.callbackIntervalMs)}

Serialização:
${formatMs(d.serializationMs)}

Chamada send():
${formatMs(d.sendCallMs)}

Fila antes:
${d.bufferedBeforeSend ?? '--'} bytes

Fila depois:
${d.bufferedAfterSend ?? '--'} bytes

================================
ACELERÔMETRO
================================

${formatMotionSensor(motionSensors.accelerometer)}

================================
ACELERAÇÃO LINEAR
(SEM GRAVIDADE)
================================

${formatMotionSensor(motionSensors.linearAcceleration)}

================================
GRAVIDADE
================================

${formatMotionSensor(motionSensors.gravity)}

================================
GIROSCÓPIO
(rad/s)
================================

${formatMotionSensor(motionSensors.gyroscope)}

================================
MAGNETÔMETRO
================================

${formatMotionSensor(motionSensors.magnetometer)}

================================
DEVICE MOTION API
================================

Estado: ${deviceMotionData.status}

Aceleração:
${formatLegacyVector(deviceMotionData.acceleration, 'm/s²')}

Aceleração com gravidade:
${formatLegacyVector(deviceMotionData.accelerationIncludingGravity, 'm/s²')}

Velocidade de rotação:

${deviceMotionData.rotationRate
    ? `
Alpha: ${formatNumber(deviceMotionData.rotationRate.alpha)} °/s
Beta: ${formatNumber(deviceMotionData.rotationRate.beta)} °/s
Gamma: ${formatNumber(deviceMotionData.rotationRate.gamma)} °/s
`
    : '--'
}

Intervalo informado:
${formatMs(deviceMotionData.interval)}

Eventos: ${deviceMotionData.readings}

================================
CONEXÃO
================================

${socket?.readyState === WebSocket.OPEN
    ? 'WebSocket conectado'
    : 'WebSocket desconectado'}

================================
    `;
}

function scheduleDiagnosticsUI(now) {

    if (now - lastUIUpdate < UI_UPDATE_INTERVAL) {
        return;
    }

    lastUIUpdate = now;

    updateDiagnosticsUI();
}

// ======================================================
// INICIALIZAÇÃO DOS SENSORES COMPLEMENTARES
// ======================================================

function startMotionSensor(
    key,
    constructorName,
    useReferenceFrame = true
) {

    const state = motionSensors[key];

    if (!state) return;

    const SensorConstructor = window[constructorName];

    // Verifica se o navegador disponibiliza a API.

    if (typeof SensorConstructor !== 'function') {

        state.status = 'API não disponível';

        return;
    }

    try {

        const options = {
            frequency: MOTION_SENSOR_FREQUENCY,
        };

        if (useReferenceFrame) {
            options.referenceFrame = REFERENCE_FRAME;
        }

        const sensor = new SensorConstructor(options);

        state.instance = sensor;

        state.status = 'iniciando';

        sensor.addEventListener('activate', () => {

            state.status = 'ativo';

            updateDiagnosticsUI();
        });

        sensor.addEventListener('reading', () => {

            const now = performance.now();

            const callbackInterval =
                state.lastCallbackTime === null
                    ? null
                    : now - state.lastCallbackTime;

            const sensorTimestamp = sensor.timestamp;

            const sensorInterval =
                Number.isFinite(sensorTimestamp) &&
                state.lastSensorTimestamp !== null
                    ? sensorTimestamp - state.lastSensorTimestamp
                    : null;

            state.lastCallbackTime = now;

            if (Number.isFinite(sensorTimestamp)) {
                state.lastSensorTimestamp = sensorTimestamp;
                state.timestamp = sensorTimestamp;
            }

            state.x = sensor.x;
            state.y = sensor.y;
            state.z = sensor.z;

            state.intervalMs = callbackInterval;
            state.sensorIntervalMs = sensorInterval;

            state.sequence++;
            state.readings++;

            state.status = 'ativo';

            scheduleDiagnosticsUI(now);
        });

        sensor.addEventListener('error', (event) => {

            const error = event.error;

            state.status =
                `Erro: ${error?.name ?? 'desconhecido'}`;

            console.warn(
                `Erro no sensor ${constructorName}:`,
                error
            );

            try {
                sensor.stop();
            } catch (stopError) {
                console.error(stopError);
            }

            state.instance = null;

            scheduleDiagnosticsUI(performance.now());
        });

        sensor.start();

        console.log(
            `${state.label} iniciado a ${MOTION_SENSOR_FREQUENCY} Hz`
        );

    } catch (error) {

        state.status =
            `Indisponível: ${error.name}`;

        console.warn(
            `${state.label} não pôde ser iniciado:`,
            error
        );
    }
}

// Inicializa todos os sensores complementares.

function startMotionSensors() {

    console.log('Iniciando sensores complementares...');

    startMotionSensor(
        'accelerometer',
        'Accelerometer'
    );

    startMotionSensor(
        'linearAcceleration',
        'LinearAccelerationSensor'
    );

    startMotionSensor(
        'gravity',
        'GravitySensor'
    );

    startMotionSensor(
        'gyroscope',
        'Gyroscope'
    );

    // O Magnetometer pode não estar habilitado no navegador.

    startMotionSensor(
        'magnetometer',
        'Magnetometer',
        false
    );

    console.table(
        Object.fromEntries(
            Object.entries(motionSensors).map(
                ([key, sensor]) => [
                    key,
                    sensor.status,
                ]
            )
        )
    );
}

// Para os sensores complementares.

function stopMotionSensors() {

    for (const sensor of Object.values(motionSensors)) {

        if (sensor.instance) {

            try {
                sensor.instance.stop();
            } catch (error) {
                console.error(error);
            }
        }

        sensor.instance = null;

        sensor.status = 'desligado';
    }
}

// ======================================================
// DEVICE MOTION API
// ======================================================

function handleDeviceMotion(event) {

    const now = performance.now();

    deviceMotionData.acceleration =
        event.acceleration;

    deviceMotionData.accelerationIncludingGravity =
        event.accelerationIncludingGravity;

    deviceMotionData.rotationRate =
        event.rotationRate;

    deviceMotionData.interval =
        Number.isFinite(event.interval)
            ? event.interval
            : null;

    deviceMotionData.lastEventTime = now;

    deviceMotionData.readings++;

    deviceMotionData.status = 'ativo';

    scheduleDiagnosticsUI(now);
}

async function startDeviceMotionObserver() {

    if (!('DeviceMotionEvent' in window)) {

        deviceMotionData.status = 'API não disponível';

        return;
    }

    // Alguns navegadores exigem permissão explícita.

    if (
        typeof DeviceMotionEvent.requestPermission === 'function'
    ) {

        try {

            const permission =
                await DeviceMotionEvent.requestPermission();

            if (permission !== 'granted') {

                deviceMotionData.status = 'Permissão negada';

                return;
            }

        } catch (error) {

            deviceMotionData.status =
                `Erro: ${error.name}`;

            console.error(
                'Permissão DeviceMotion:',
                error
            );

            return;
        }
    }

    if (deviceMotionListenerAttached) return;

    window.addEventListener(
        'devicemotion',
        handleDeviceMotion,
        { passive: true }
    );

    deviceMotionListenerAttached = true;

    deviceMotionData.status = 'aguardando leitura';
}

// ======================================================
// WEBSOCKET
// ======================================================

function connectWebSocket() {

    const currentSocket = new WebSocket(
        `wss://${location.hostname}:3001?role=control`
    );

    socket = currentSocket;

    currentSocket.addEventListener('open', () => {

        connection.textContent = 'Servidor conectado';

        updateDiagnosticsUI();
    });

    currentSocket.addEventListener('message', (event) => {

        try {

            const message = JSON.parse(event.data);

            if (message.type === 'status') {

                gameStatus.textContent =
                    message.gameConnected
                        ? 'Jogo conectado ao PC'
                        : 'Aguardando jogo no PC';
            }

        } catch (error) {

            console.error(
                'Erro ao interpretar mensagem:',
                error
            );
        }
    });

    currentSocket.addEventListener('close', () => {

        if (socket !== currentSocket) return;

        connection.textContent = 'Reconectando...';

        setTimeout(connectWebSocket, 1500);
    });

    currentSocket.addEventListener('error', (error) => {

        connection.textContent = 'Erro de conexão';

        console.error('Erro WebSocket:', error);
    });
}

// ======================================================
// ENVIO DO QUATERNION
// ======================================================

function sendOrientation(data) {

    if (socket?.readyState !== WebSocket.OPEN) {

        phoneDiagnostics.skippedMessages++;

        return false;
    }

    try {

        const bufferedBeforeSend = socket.bufferedAmount;

        data.phoneBufferedBytes = bufferedBeforeSend;

        const serializationStart = performance.now();

        const payload = JSON.stringify(data);

        const serializationEnd = performance.now();

        socket.send(payload);

        const sendEnd = performance.now();

        const bufferedAfterSend = socket.bufferedAmount;

        phoneDiagnostics.latest.serializationMs =
            serializationEnd - serializationStart;

        phoneDiagnostics.latest.sendCallMs =
            sendEnd - serializationEnd;

        phoneDiagnostics.latest.bufferedBeforeSend =
            bufferedBeforeSend;

        phoneDiagnostics.latest.bufferedAfterSend =
            bufferedAfterSend;

        phoneDiagnostics.sentMessages++;

        return true;

    } catch (error) {

        phoneDiagnostics.failedMessages++;

        console.error('Erro ao enviar orientação:', error);

        return false;
    }
}

// ======================================================
// RELATIVE ORIENTATION SENSOR
// ======================================================

function handleOrientationReading() {

    if (!orientationSensor) return;

    const quaternion = orientationSensor.quaternion;

    if (!quaternion || quaternion.length !== 4) {
        return;
    }

    const [x, y, z, w] = quaternion;

    if (![x, y, z, w].every(Number.isFinite)) {
        return;
    }

    const callbackTime = performance.now();

    const sensorTimestamp = orientationSensor.timestamp;

    const sensorIntervalMs =
        Number.isFinite(sensorTimestamp) &&
        previousSensorTimestamp !== null
            ? sensorTimestamp - previousSensorTimestamp
            : null;

    const callbackIntervalMs =
        previousCallbackTime !== null
            ? callbackTime - previousCallbackTime
            : null;

    if (Number.isFinite(sensorTimestamp)) {
        previousSensorTimestamp = sensorTimestamp;
    }

    previousCallbackTime = callbackTime;

    sampleSequence++;

    phoneDiagnostics.receivedReadings++;

    phoneDiagnostics.latest.sequence =
        sampleSequence;

    phoneDiagnostics.latest.sensorIntervalMs =
        sensorIntervalMs;

    phoneDiagnostics.latest.callbackIntervalMs =
        callbackIntervalMs;

    // O Quaternion continua sendo enviado a 60 Hz.
    // A aceleração linear e o giroscópio seguem como amostras
    // auxiliares. O computador processa cada sequence apenas uma vez,
    // mesmo que a mesma amostra seja repetida em várias mensagens.

    const linear = motionSensors.linearAcceleration;
    const gyro = motionSensors.gyroscope;

    const hasLinearAcceleration =
        linear.status === 'ativo' &&
        [linear.x, linear.y, linear.z].every(Number.isFinite);

    const hasGyroscope =
        gyro.status === 'ativo' &&
        [gyro.x, gyro.y, gyro.z].every(Number.isFinite);

    const motion = hasLinearAcceleration
        ? {
            linearAcceleration: {
                x: linear.x,
                y: linear.y,
                z: linear.z,
                sequence: linear.sequence,
                timestamp: linear.timestamp,
                intervalMs: linear.sensorIntervalMs,
            },

            gyroscope: hasGyroscope
                ? {
                    x: gyro.x,
                    y: gyro.y,
                    z: gyro.z,
                    sequence: gyro.sequence,
                    timestamp: gyro.timestamp,
                    intervalMs: gyro.sensorIntervalMs,
                }
                : null,
        }
        : null;

    const data = {

        type: 'orientation',

        sequence: sampleSequence,

        quaternion: [x, y, z, w],

        referenceFrame: REFERENCE_FRAME,

        motion,

        calibrateRequest: calibrateRequested,

        restartRequest: restartRequested,

        screenDistance: screenDistanceDirty ? screenDistance : undefined,

        miraSensitivity: miraSensitivityDirty ? miraSensitivity : undefined,

        smoothingMs: smoothingDirty ? smoothingMs : undefined,

        musicEnabled: musicDirty ? musicEnabled : undefined,

        phoneTiming: {

            sensorTimestamp,

            sensorIntervalMs,

            callbackIntervalMs,
        },
    };

    const sent = sendOrientation(data);

    // Só limpa o pedido depois de a mensagem realmente sair.
    if (calibrateRequested && sent) {
        calibrateRequested = false;
        calibrateButton.textContent = 'Calibrar mira';
    }

    if (restartRequested && sent) {
        restartRequested = false;
        okButton.textContent = 'OK';
    }

    if (screenDistanceDirty && sent) {
        screenDistanceDirty = false;
    }

    if (miraSensitivityDirty && sent) {
        miraSensitivityDirty = false;
    }

    if (smoothingDirty && sent) {
        smoothingDirty = false;
    }

    if (musicDirty && sent) {
        musicDirty = false;
    }

    scheduleDiagnosticsUI(callbackTime);
}

// ======================================================
// INICIALIZAÇÃO GERAL
// ======================================================

async function startOrientationSensor() {

    if (sensorsStarted) return;

    if (typeof RelativeOrientationSensor !== 'function') {

        output.textContent =
            'RelativeOrientationSensor não está disponível neste navegador.';

        return;
    }

    try {

        orientationSensor = new RelativeOrientationSensor({

            frequency: SENSOR_FREQUENCY,

            referenceFrame: REFERENCE_FRAME,
        });

        window.orientationSensor = orientationSensor;

        orientationSensor.addEventListener('reading', () => {

            handleOrientationReading();
        });

        orientationSensor.addEventListener('activate', () => {

            console.log(
                'RelativeOrientationSensor ativado'
            );

            console.log(
                'Referencial:',
                REFERENCE_FRAME
            );
        });

        orientationSensor.addEventListener('error', (event) => {

            const error = event.error;

            console.error('Erro no sensor principal:', error);

            stopOrientationSensor();

            output.textContent = `
Erro no RelativeOrientationSensor:

${error?.name ?? 'Erro'}

${error?.message ?? ''}
            `;
        });

        orientationSensor.start();

        sensorsStarted = true;

        button.disabled = true;

        button.textContent = 'Sensores ativos';

        calibrateButton.disabled = false;

        okButton.disabled = false;

        // Os sensores complementares são iniciados
        // somente para observação local.

        startMotionSensors();

        await startDeviceMotionObserver();

        updateDiagnosticsUI();

    } catch (error) {

        console.error(error);

        output.textContent = `
Não foi possível iniciar o sensor:

${error.name}

${error.message}
        `;

        stopOrientationSensor();
    }
}

// ======================================================
// DESLIGAR SENSORES
// ======================================================

function stopOrientationSensor() {

    if (orientationSensor) {

        try {
            orientationSensor.stop();
        } catch (error) {
            console.error(error);
        }
    }

    orientationSensor = null;

    window.orientationSensor = null;

    stopMotionSensors();

    if (deviceMotionListenerAttached) {

        window.removeEventListener(
            'devicemotion',
            handleDeviceMotion
        );

        deviceMotionListenerAttached = false;
    }

    sensorsStarted = false;

    button.disabled = false;

    button.textContent = 'Conectar sensores';

    calibrateButton.disabled = true;
    calibrateRequested = false;
    calibrateButton.textContent = 'Calibrar mira';

    okButton.disabled = true;
    restartRequested = false;
    okButton.textContent = 'OK';

    deviceMotionData.status = 'desligado';

    console.log('Todos os sensores foram desligados.');
}

window.startOrientationSensor = startOrientationSensor;
window.stopOrientationSensor = stopOrientationSensor;

// ======================================================
// DIAGNÓSTICOS PELO CONSOLE
// ======================================================

function showPhoneDiagnostics() {

    console.log('Estatísticas do celular:');

    console.table({

        receivedReadings:
            phoneDiagnostics.receivedReadings,

        sentMessages:
            phoneDiagnostics.sentMessages,

        failedMessages:
            phoneDiagnostics.failedMessages,

        skippedMessages:
            phoneDiagnostics.skippedMessages,
    });

    console.log('Última leitura:');

    console.table(phoneDiagnostics.latest);
}

window.showPhoneDiagnostics = showPhoneDiagnostics;

// Mostra todos os sensores.

function showMotionSensors() {

    console.log('Sensores de movimento:');

    console.table(
        Object.fromEntries(
            Object.entries(motionSensors).map(
                ([key, sensor]) => [
                    key,
                    {
                        status: sensor.status,
                        x: sensor.x,
                        y: sensor.y,
                        z: sensor.z,
                        unit: sensor.unit,
                        intervalMs: sensor.intervalMs,
                        readings: sensor.readings,
                    },
                ]
            )
        )
    );

    console.log('DeviceMotionEvent:');

    console.table({

        status: deviceMotionData.status,

        interval: deviceMotionData.interval,

        readings: deviceMotionData.readings,
    });

    console.log('Recursos disponíveis no navegador:');

    console.table({

        RelativeOrientationSensor:
            typeof RelativeOrientationSensor === 'function',

        AbsoluteOrientationSensor:
            typeof AbsoluteOrientationSensor === 'function',

        Accelerometer:
            typeof Accelerometer === 'function',

        LinearAccelerationSensor:
            typeof LinearAccelerationSensor === 'function',

        GravitySensor:
            typeof GravitySensor === 'function',

        Gyroscope:
            typeof Gyroscope === 'function',

        Magnetometer:
            typeof Magnetometer === 'function',

        DeviceMotionEvent:
            'DeviceMotionEvent' in window,
    });
}

window.showMotionSensors = showMotionSensors;

// Reinicia contadores.

function resetPhoneDiagnostics() {

    phoneDiagnostics.receivedReadings = 0;

    phoneDiagnostics.sentMessages = 0;

    phoneDiagnostics.failedMessages = 0;

    phoneDiagnostics.skippedMessages = 0;

    phoneDiagnostics.latest = {

        sequence: null,
        sensorIntervalMs: null,
        callbackIntervalMs: null,
        serializationMs: null,
        sendCallMs: null,
        bufferedBeforeSend: null,
        bufferedAfterSend: null,
    };

    previousSensorTimestamp = null;

    previousCallbackTime = null;

    sampleSequence = 0;

    lastUIUpdate = 0;

    console.log('Diagnósticos WebSocket reiniciados.');

    updateDiagnosticsUI();
}

window.resetPhoneDiagnostics = resetPhoneDiagnostics;

// Reinicia contadores dos sensores complementares.

function resetMotionDiagnostics() {

    for (const sensor of Object.values(motionSensors)) {

        sensor.readings = 0;

        sensor.intervalMs = null;
        sensor.sensorIntervalMs = null;

        sensor.timestamp = null;
        sensor.lastSensorTimestamp = null;
        sensor.sequence = 0;

        sensor.lastCallbackTime = null;
    }

    deviceMotionData.readings = 0;

    deviceMotionData.interval = null;

    deviceMotionData.lastEventTime = null;

    console.log('Diagnósticos dos sensores reiniciados.');

    updateDiagnosticsUI();
}

window.resetMotionDiagnostics = resetMotionDiagnostics;

// ======================================================
// CONEXÃO
// ======================================================

button.addEventListener('click', () => {

    startOrientationSensor();
});

connectWebSocket();
