const connection = document.querySelector('#connection');
const gameStatus = document.querySelector('#game');
const button = document.querySelector('#connect');
const output = document.querySelector('#data');

let socket;
let sensorsStarted = false;

function connectWebSocket() {
    socket = new WebSocket(
        `wss://${location.hostname}:3001?role=control`
    );

    socket.addEventListener('open', () => {
        connection.textContent = 'Servidor conectado';
    });

    socket.addEventListener('message', (event) => {
        const message = JSON.parse(event.data);

        if (message.type === 'status') {
            gameStatus.textContent = message.gameConnected
                ? 'Jogo conectado ao PC'
                : 'Aguardando jogo no PC';
        }
    });

    socket.addEventListener('close', () => {
        connection.textContent = 'Reconectando...';

        setTimeout(connectWebSocket, 1500);
    });

    socket.addEventListener('error', () => {
        connection.textContent = 'Erro de conexão';
    });
}

function handleOrientation(event) {
    if (
        event.alpha === null ||
        event.beta === null ||
        event.gamma === null
    ) {
        return;
    }

    const data = {
        type: 'orientation',
        alpha: event.alpha,
        beta: event.beta,
        gamma: event.gamma,
        screenAngle:
            screen.orientation?.angle ??
            window.orientation ??
            0,
    };

    if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(data));
    }

    output.textContent = `
Alpha: ${event.alpha.toFixed(1)}
Beta: ${event.beta.toFixed(1)}
Gamma: ${event.gamma.toFixed(1)}
Tela: ${data.screenAngle}°
    `;
}

button.addEventListener('click', async () => {
    if (sensorsStarted) return;

    try {
        if (
            typeof DeviceOrientationEvent.requestPermission === 'function'
        ) {
            const permission =
                await DeviceOrientationEvent.requestPermission();

            if (permission !== 'granted') {
                output.textContent = 'Permissão negada';
                return;
            }
        }

        window.addEventListener(
            'deviceorientation',
            handleOrientation
        );

        sensorsStarted = true;
        button.disabled = true;
        button.textContent = 'Sensores ativos';

        output.textContent = 'Aguardando movimentos...';

    } catch (error) {
        output.textContent = error.message;
    }
});

connectWebSocket();
