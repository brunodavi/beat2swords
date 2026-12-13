import './style.css';

import { startGame, handleInputDirection } from './game.js';
import { startMouseInput } from './mouse-input.js';
import { startPhoneInput } from './phone-input.js';

await startGame();

const isMobile = window.matchMedia('(pointer: coarse)').matches;

if (isMobile) {
    startPhoneInput(
        handleInputDirection,
        (message) => {
            document.getElementById('message').textContent = message;
        }
    );
} else {
    startMouseInput(handleInputDirection);
}
