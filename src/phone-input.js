const SENSOR_FREQUENCY = 60;

// Sensibilidade inicial: pixels por grau de inclinação.
const DEFAULT_SENSITIVITY = 3;

// Distância mínima da mira para reconhecer uma direção.
const MIN_AIM_DISTANCE = 18;

// Limite do deslocamento visual da mira.
const MAX_AIM_DISTANCE = 120;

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

export function startPhoneInput(onDirection, onCalibration) {
    const aim = document.getElementById('phone-aim');
    const point = document.getElementById('phone-aim-point');

    const debug = document.getElementById('phone-aim-raw');
    const sensitivityInput = document.getElementById('phone-sensitivity');
    const sensitivityValue = document.getElementById(
        'phone-sensitivity-value'
    );

    let sensor = null;
    let enabled = false;
    let usingFallback = false;

    let referenceQuaternion = null;
    let currentQuaternion = null;

    let sensitivity = DEFAULT_SENSITIVITY;

    // Valores originais do evento deviceorientation.
    let rawAlpha = null;
    let rawBeta = null;
    let rawGamma = null;
    let rawAbsolute = null;

    let sensorMode = 'Aguardando';

    // Normaliza um quaternion.
    function normalizeQuaternion(q) {
        const length = Math.hypot(...q);

        if (!length) return [0, 0, 0, 1];

        return q.map(value => value / length);
    }

    // Inverte um quaternion unitário.
    function inverseQuaternion(q) {
        return [-q[0], -q[1], -q[2], q[3]];
    }

    // Multiplica dois quaternions.
    function multiplyQuaternions(a, b) {
        const [ax, ay, az, aw] = a;
        const [bx, by, bz, bw] = b;

        return [
            aw * bx + ax * bw + ay * bz - az * by,
            aw * by - ax * bz + ay * bw + az * bx,
            aw * bz + ax * by - ay * bx + az * bw,
            aw * bw - ax * bx - ay * by - az * bz
        ];
    }

    // Converte os ângulos alpha, beta e gamma em quaternion.
    // Usado somente como alternativa se RelativeOrientationSensor
    // não estiver disponível.
    function eulerToQuaternion(alpha, beta, gamma) {
        const a = alpha * Math.PI / 180;
        const b = beta * Math.PI / 180;
        const g = gamma * Math.PI / 180;

        const cA = Math.cos(a / 2);
        const sA = Math.sin(a / 2);

        const cB = Math.cos(b / 2);
        const sB = Math.sin(b / 2);

        const cG = Math.cos(g / 2);
        const sG = Math.sin(g / 2);

        return normalizeQuaternion([
            sB * cG * cA - cB * sG * sA,
            cB * sG * cA + sB * cG * sA,
            cB * cG * sA + sB * sG * cA,
            cB * cG * cA - sB * sG * sA
        ]);
    }

    function getScreenAngle() {
        return (
            window.screen?.orientation?.angle ??
            window.orientation ??
            0
        );
    }

    function formatAngle(value) {
        return value === null
            ? '--'
            : `${value.toFixed(1)}°`;
    }

    // Exibe valores originais dos sensores, sem calibração.
    function updateDebug() {
        if (!debug) return;

        const q = currentQuaternion
            ? currentQuaternion.map(v => v.toFixed(3)).join(', ')
            : '--';

        debug.textContent =
            `API: ${sensorMode}\n` +
            `Alpha: ${formatAngle(rawAlpha)}\n` +
            `Beta: ${formatAngle(rawBeta)}\n` +
            `Gamma: ${formatAngle(rawGamma)}\n` +
            `Absolute: ${rawAbsolute ?? '--'}\n` +
            `Tela: ${getScreenAngle()}°\n` +
            `Quaternion: [${q}]`;
    }

    function updateAim(x, y) {
        const distance = Math.hypot(x, y);

        if (distance > MAX_AIM_DISTANCE) {
            const scale = MAX_AIM_DISTANCE / distance;

            x *= scale;
            y *= scale;
        }

        point.style.transform =
            `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    }

    // Define a posição atual como centro da mira.
    function calibrate() {
        if (!currentQuaternion) {
            onCalibration?.('Aguardando leitura do sensor...');
            return;
        }

        referenceQuaternion = [...currentQuaternion];

        updateAim(0, 0);

        onCalibration?.('Mira centralizada');
    }

    // Processa a orientação usando o referencial físico do aparelho.
    function processQuaternion(quaternion) {
        if (!quaternion) return;

        currentQuaternion = normalizeQuaternion([...quaternion]);

        // Primeira leitura: centraliza automaticamente.
        if (!referenceQuaternion) {
            calibrate();
            updateDebug();
            return;
        }

        // Orientação relativa à posição de calibração.
        const delta = normalizeQuaternion(
            multiplyQuaternions(
                inverseQuaternion(referenceQuaternion),
                currentQuaternion
            )
        );

        const [x, y, z, w] = delta;

        // Direção frontal do aparelho (eixo Z).
        // É como se a câmera frontal emitisse um laser.
        const laserX = 2 * (x * z + w * y);
        const laserY = 2 * (y * z - w * x);
        const laserZ = 1 - 2 * (x * x + y * y);

        // Ângulos do laser em relação ao centro calibrado.
        const horizontal = Math.atan2(laserX, laserZ) * 180 / Math.PI;
        const vertical = Math.atan2(-laserY, laserZ) * 180 / Math.PI;

        // Converte os eixos físicos do aparelho para os eixos
        // da página, considerando a rotação atual da tela.
        const screenRadians = getScreenAngle() * Math.PI / 180;

        const screenX =
            horizontal * Math.cos(screenRadians) +
            vertical * Math.sin(screenRadians);

        const screenY =
            -horizontal * Math.sin(screenRadians) +
            vertical * Math.cos(screenRadians);

        // Sensibilidade afeta tanto a mira visual quanto o limite
        // necessário para reconhecer um movimento.
        const aimX = screenX * sensitivity;
        const aimY = screenY * sensitivity;

        updateAim(aimX, aimY);
        updateDebug();

        // Ignora movimentos pequenos.
        if (Math.hypot(aimX, aimY) < MIN_AIM_DISTANCE) {
            return;
        }

        const angle = (
            Math.atan2(aimY, aimX) * 180 / Math.PI + 360
        ) % 360;

        const direction = Math.round(angle / 45) % 8;

        onDirection(direction);
    }

    function handleSensorReading() {
        processQuaternion(sensor.quaternion);
    }

    // Valores crus para diagnóstico e alternativa de compatibilidade.
    function handleDeviceOrientation(event) {
        rawAlpha = event.alpha;
        rawBeta = event.beta;
        rawGamma = event.gamma;
        rawAbsolute = event.absolute;

        updateDebug();

        if (!usingFallback) return;

        if (event.beta === null || event.gamma === null) return;

        const quaternion = eulerToQuaternion(
            event.alpha ?? 0,
            event.beta,
            event.gamma
        );

        processQuaternion(quaternion);
    }

    // Troca para deviceorientation quando a API de quaternion
    // não existe ou não consegue iniciar.
    function fallbackToDeviceOrientation(reason = '') {
        if (usingFallback) return;

        sensor?.removeEventListener('reading', handleSensorReading);

        try {
            sensor?.stop();
        } catch {
            // Sensor já estava parado.
        }

        usingFallback = true;
        sensorMode = 'deviceorientation (fallback)';

        updateDebug();

        onCalibration?.(
            reason
                ? `Usando alternativa: ${reason}`
                : 'Usando sensor alternativo'
        );
    }

    async function enable() {
        if (enabled) {
            calibrate();
            return;
        }

        // Alguns navegadores exigem permissão iniciada por um toque.
        if (
            typeof DeviceOrientationEvent !== 'undefined' &&
            typeof DeviceOrientationEvent.requestPermission === 'function'
        ) {
            const permission =
                await DeviceOrientationEvent.requestPermission();

            if (permission !== 'granted') {
                onCalibration?.('Permissão do sensor negada');
                return;
            }
        }

        enabled = true;

        aim.classList.add('active');

        window.addEventListener(
            'deviceorientation',
            handleDeviceOrientation
        );

        // API preferida: quaternion com referencial fixo no aparelho.
        if (typeof RelativeOrientationSensor !== 'undefined') {
            try {
                sensor = new RelativeOrientationSensor({
                    frequency: SENSOR_FREQUENCY,
                    referenceFrame: 'device'
                });

                sensor.addEventListener(
                    'reading',
                    handleSensorReading
                );

                sensor.addEventListener('error', event => {
                    fallbackToDeviceOrientation(
                        event.error?.name ?? 'erro no sensor'
                    );
                });

                sensor.start();

                sensorMode = 'RelativeOrientationSensor / device';

                onCalibration?.(
                    'Sensor ativado. Aguarde a primeira leitura.'
                );

            } catch (error) {
                fallbackToDeviceOrientation(
                    error.name ?? 'API indisponível'
                );
            }
        } else {
            fallbackToDeviceOrientation('API não suportada');
        }

        updateDebug();
    }

    function handleTap(event) {
        // Não recalibra ao mexer no controle de sensibilidade.
        if (event.target.closest('#phone-sensitivity-control')) {
            return;
        }

        if (!enabled) {
            enable().catch(error => {
                onCalibration?.(
                    `Erro ao acessar sensores: ${error.message}`
                );
            });

            return;
        }

        calibrate();
    }

    // Ajuste de sensibilidade pela interface.
    if (sensitivityInput) {
        sensitivity = Number(sensitivityInput.value);

        sensitivityInput.addEventListener('input', event => {
            sensitivity = Number(event.target.value);

            if (sensitivityValue) {
                sensitivityValue.textContent =
                    `${sensitivity.toFixed(1)} px/°`;
            }

            if (currentQuaternion) {
                processQuaternion(currentQuaternion);
            }
        });
    }

    if (sensitivityValue) {
        sensitivityValue.textContent =
            `${sensitivity.toFixed(1)} px/°`;
    }

    document.addEventListener('pointerdown', handleTap);

    return () => {
        document.removeEventListener('pointerdown', handleTap);

        window.removeEventListener(
            'deviceorientation',
            handleDeviceOrientation
        );

        sensor?.removeEventListener(
            'reading',
            handleSensorReading
        );

        sensor?.stop();

        aim?.classList.remove('active');
    };
}
