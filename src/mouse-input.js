const MIN_MOVEMENT = 4;

export function startMouseInput(onDirection) {
    let previousX = null;
    let previousY = null;

    function handlePointerMove(event) {
        if (previousX === null) {
            previousX = event.clientX;
            previousY = event.clientY;
            return;
        }

        const dx = event.clientX - previousX;
        const dy = event.clientY - previousY;

        previousX = event.clientX;
        previousY = event.clientY;

        if (Math.hypot(dx, dy) < MIN_MOVEMENT) return;

        const angle = (
            Math.atan2(dy, dx) * 180 / Math.PI + 360
        ) % 360;

        const direction = Math.round(angle / 45) % 8;

        onDirection(direction);
    }

    function resetPosition() {
        previousX = null;
        previousY = null;
    }

    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerleave', resetPosition);

    return () => {
        document.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('pointerleave', resetPosition);
    };
}
