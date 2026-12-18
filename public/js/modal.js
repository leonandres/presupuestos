/* Ventana de confirmación (modal) */

// Muestra una ventana y devuelve una promesa: true si el usuario acepta, false si cancela
// (con el botón Cancelar, la tecla Esc o tocando fuera de la ventana).
// El foco empieza en "Cancelar" para que Enter no borre nada por accidente.
function askConfirmation({ title, message, acceptLabel = 'Aceptar', dangerous = true }) {
    return new Promise(resolve => {
        const overlay = document.getElementById('confirm-overlay');
        const acceptButton = document.getElementById('confirm-accept');
        const cancelButton = document.getElementById('confirm-cancel');

        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;
        acceptButton.textContent = acceptLabel;
        acceptButton.classList.toggle('danger-button', dangerous);

        function finish(accepted) {
            overlay.hidden = true;
            document.removeEventListener('keydown', handleKeyDown);
            overlay.removeEventListener('mousedown', handleBackdropClick);
            acceptButton.onclick = null;
            cancelButton.onclick = null;
            resolve(accepted);
        }
        function handleKeyDown(event) {
            if (event.key === 'Escape') finish(false);
            if (event.key === 'Tab') {
                // El foco se queda dentro de la ventana: solo hay dos botones.
                event.preventDefault();
                (document.activeElement === cancelButton ? acceptButton : cancelButton).focus();
            }
        }
        function handleBackdropClick(event) {
            if (event.target === overlay) finish(false);
        }

        acceptButton.onclick = () => finish(true);
        cancelButton.onclick = () => finish(false);
        document.addEventListener('keydown', handleKeyDown);
        overlay.addEventListener('mousedown', handleBackdropClick);
        overlay.hidden = false;
        cancelButton.focus();
    });
}