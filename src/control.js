const connection = document.querySelector('#connection');
const gameStatus = document.querySelector('#game');
const button = document.querySelector('#connect');
const output = document.querySelector('#data');

let socket;

let orientationSensor = null;
let sensorsStarted = false;

// Conexão WebSocket

function connectWebSocket() {
    const currentSocket = new WebSocket(
        `wss://${location.hostname}:3001?role=control`
    );

    socket = currentSocket;

    currentSocket.addEventListener('open', () => {
        connection.textContent = 'Servidor conectado';
    });

    currentSocket.addEventListener('message', (event) => {
        try {
            const message = JSON.parse(event.data);

            if (message.type === 'status') {
                gameStatus.textContent = message.gameConnected
                    ? 'Jogo conectado ao PC'
                    : 'Aguardando jogo no PC';
            }
        } catch (error) {
            console.error('Erro ao interpretar mensagem:', error);
        }
    });

    currentSocket.addEventListener('close', () => {
        if (socket !== currentSocket) return;

        connection.textContent = 'Reconectando...';

        setTimeout(connectWebSocket, 1500);
    });

    currentSocket.addEventListener('error', () => {
        connection.textContent = 'Erro de conexão';
    });
}

// Recebe orientação do sensor

function handleOrientationReading() {
    if (!orientationSensor) return;

    const quaternion = orientationSensor.quaternion;

    if (!quaternion || quaternion.length !== 4) {
        return;
    }

    const [x, y, z, w] = quaternion;

    const data = {
        type: 'orientation',

        // Quaternion na ordem x, y, z, w.

        quaternion: [x, y, z, w],

        // Referencial físico do dispositivo.
        // Não acompanha a rotação da tela.

        referenceFrame: 'device',

        timestamp: orientationSensor.timestamp,
    };

    if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(data));
    }

    output.textContent = `
Quaternion:

X: ${x.toFixed(5)}
Y: ${y.toFixed(5)}
Z: ${z.toFixed(5)}
W: ${w.toFixed(5)}

Referencial: DEVICE

Orientação da tela: ignorada

Frequência solicitada: 60 Hz

Sensor: Ativo
    `;
}

// Inicializa o sensor

function startOrientationSensor() {
    if (sensorsStarted) return;

    if (typeof RelativeOrientationSensor === 'undefined') {
        output.textContent =
            'RelativeOrientationSensor não está disponível neste navegador.';

        return;
    }

    try {
        orientationSensor = new RelativeOrientationSensor({
            frequency: 60,

            // IMPORTANTE:
            // Utiliza sempre os eixos naturais do dispositivo.

            referenceFrame: 'device',
        });

        window.orientationSensor = orientationSensor;

        orientationSensor.addEventListener('reading', () => {
            handleOrientationReading();
        });

        orientationSensor.addEventListener('activate', () => {
            console.log('RelativeOrientationSensor ativado');
            console.log('Referencial: DEVICE');
        });

        orientationSensor.addEventListener('error', (event) => {
            const error = event.error;

            console.error('Erro no sensor:', error);

            sensorsStarted = false;

            button.disabled = false;
            button.textContent = 'Conectar sensores';

            output.textContent = `
Erro ao iniciar o sensor:

${error?.name ?? 'Erro'}

${error?.message ?? 'Não foi possível acessar os sensores.'}
            `;

            try {
                orientationSensor.stop();
            } catch (stopError) {
                console.error(stopError);
            }

            orientationSensor = null;
            window.orientationSensor = null;
        });

        orientationSensor.start();

        sensorsStarted = true;

        button.disabled = true;
        button.textContent = 'Sensores ativos';

        output.textContent = 'Iniciando sensor no referencial DEVICE...';

    } catch (error) {
        console.error(error);

        output.textContent = `
Não foi possível iniciar o sensor:

${error.name}

${error.message}
        `;

        orientationSensor = null;
        window.orientationSensor = null;
    }
}

// Botão de conexão

button.addEventListener('click', () => {
    startOrientationSensor();
});

// Conecta ao servidor

connectWebSocket();
