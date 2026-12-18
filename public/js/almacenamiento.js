/* Guardado local, copia de seguridad y restauración */
function dataSnapshot() {
    return { materials: state.materials, tasks: state.tasks, budgets: state.budgets, currentBudgetId: state.currentBudgetId };
}
function showStatus(text) {
    document.getElementById('status-line').textContent = text;
    const gateStatus = document.getElementById('gate-status');
    if (gateStatus) gateStatus.textContent = text;
}
function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
        const data = dataSnapshot();
        try { localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data)) } catch (error) { }
        if (firestore && currentUserId) {
            try {
                await firestore.doc('users/' + currentUserId + '/app/estado').set({ json: JSON.stringify(data) });
                showStatus('Guardado en la nube');
            } catch (error) { showStatus('No se pudo guardar en la nube: ' + (error.code || '')) }
        } else showStatus('Guardado en este dispositivo');
    }, 400);
}
function loadData(data) {
    if (data && data.materials) {
        state.materials = data.materials;
        state.tasks = data.tasks || [];
        state.budgets = data.budgets || [];
        state.currentBudgetId = data.currentBudgetId || (state.budgets[0] && state.budgets[0].id);
    }
}
function downloadBackup() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(dataSnapshot(), null, 1)], { type: 'application/json' }));
    link.download = 'obra-copia-' + CURRENT_MONTH + '.json';
    link.click();
}
function restoreBackup(fileInput) {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            if (!data.materials) throw new Error('formato inválido');
            loadData(data); scheduleSave(); renderApp(); showStatus('Copia restaurada');
        } catch (error) { showStatus('El archivo no es válido') }
    };
    reader.readAsText(file);
    fileInput.value = '';
}