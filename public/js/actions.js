/* Acciones: lo que pasa al tocar botones y editar campos */
const currentBudget = () => state.budgets.find(budget => budget.id == state.currentBudgetId);

function changed() { scheduleSave(); renderApp() }

// Edita un campo de un elemento de una colección ('materials', 'tasks' o 'budgets').
function updateField(collection, id, field, value, isNumber) {
    const item = state[collection].find(candidate => candidate.id == id);
    if (!item) return;
    item[field] = isNumber ? parseNumber(value) : value;
    changed();
}
// Quita un material, una tarea o un presupuesto, avisando qué otras cosas se ven afectadas.
async function removeItem(collection, id) {
    const item = state[collection].find(candidate => candidate.id == id);
    if (!item) return;

    if (collection === 'materials') {
        const tasksUsingIt = state.tasks.filter(task => task.materials.some(taskMaterial => taskMaterial.materialId == id));
        const accepted = await askConfirmation({
            title: `Quitar el material «${item.name}»`,
            message: tasksUsingIt.length
                ? `Se usa en ${tasksUsingIt.length} tarea(s): ${tasksUsingIt.map(task => task.name).join(', ')}.\n\nSe va a sacar de ellas y su costo va a cambiar.`
                : 'Esta acción no se puede deshacer.',
            acceptLabel: 'Quitar'
        });
        if (!accepted) return;
        state.tasks.forEach(task => { task.materials = task.materials.filter(taskMaterial => taskMaterial.materialId != id) });
    }

    if (collection === 'tasks') {
        const budgetsUsingIt = state.budgets.filter(budget => budget.lines.some(line => line.taskId == id));
        const accepted = await askConfirmation({
            title: `Quitar la tarea «${item.name}»`,
            message: budgetsUsingIt.length
                ? `Está en ${budgetsUsingIt.length} presupuesto(s): ${budgetsUsingIt.map(budget => budget.name).join(', ')}.\n\nSe va a sacar de ellos y el total de esos presupuestos va a bajar.`
                : 'Esta acción no se puede deshacer.',
            acceptLabel: 'Quitar'
        });
        if (!accepted) return;
        state.budgets.forEach(budget => { budget.lines = budget.lines.filter(line => line.taskId != id) });
    }

    if (collection === 'budgets') {
        const accepted = await askConfirmation({
            title: `Eliminar el presupuesto «${item.name}»`,
            message: 'Esta acción no se puede deshacer.',
            acceptLabel: 'Eliminar'
        });
        if (!accepted) return;
    }

    state[collection] = state[collection].filter(candidate => candidate.id != id);
    if (collection === 'budgets' && state.currentBudgetId == id) state.currentBudgetId = state.budgets[0] && state.budgets[0].id;
    changed();
}

/* --- materiales y precios --- */
function setMaterialPrice(materialId, value) {
    const material = findMaterial(materialId);
    material.priceHistory = material.priceHistory || {};
    material.priceHistory[state.month] = parseNumber(value);
    changed();
}
function addMaterial() {
    const name = document.getElementById('new-material-name').value.trim();
    if (!name) return;
    state.materials.push({
        id: newId(), name,
        unit: document.getElementById('new-material-unit').value.trim() || 'un',
        stock: 0, minStock: 0,
        priceHistory: { [state.month]: parseNumber(document.getElementById('new-material-price').value) }
    });
    changed();
}
function applyBulkPriceAdjustment() {
    const percent = parseNumber(document.getElementById('bulk-adjust-percent').value);
    if (!percent) return;
    state.materials.forEach(material => {
        material.priceHistory = material.priceHistory || {};
        material.priceHistory[state.month] = Math.round(priceOf(material) * (1 + percent / 100));
    });
    changed();
}

/* --- tareas --- */
function addTask() {
    state.tasks.push({ id: newId(), name: 'Nueva tarea', unit: 'm²', laborPerUnit: 0, hoursPerUnit: 0, materials: [] });
    changed();
}
function addTaskMaterial(taskId) {
    const task = state.tasks.find(candidate => candidate.id == taskId);
    if (!state.materials.length) return;
    task.materials.push({ materialId: state.materials[0].id, quantityPerUnit: 1 });
    changed();
}
function updateTaskMaterial(taskId, index, field, value) {
    const task = state.tasks.find(candidate => candidate.id == taskId);
    task.materials[index][field] = field === 'quantityPerUnit' ? parseNumber(value) : value;
    changed();
}
async function removeTaskMaterial(taskId, index) {
    const task = state.tasks.find(candidate => candidate.id == taskId);
    const material = findMaterial(task.materials[index].materialId);
    const accepted = await askConfirmation({
        title: `Quitar «${material ? material.name : 'este material'}»`,
        message: `Se va a sacar de la tarea «${task.name}».`,
        acceptLabel: 'Quitar'
    });
    if (!accepted) return;
    task.materials.splice(index, 1);
    changed();
}

/* --- presupuestos --- */
function addBudget() {
    const budget = {
        id: newId(), name: 'Presupuesto nuevo', client: '', includeMaterials: true, overheadPercent: 0,
        priceMonth: state.month, showPrices: true, clientSuppliedMaterialIds: [], extraItems: [], lines: []
    };
    state.budgets.push(budget);
    state.currentBudgetId = budget.id;
    changed();
}
function duplicateBudget() {
    const original = currentBudget();
    if (!original) return;
    const copy = JSON.parse(JSON.stringify(original));
    copy.id = newId();
    copy.name = original.name + ' (copia)';
    state.budgets.push(copy);
    state.currentBudgetId = copy.id;
    changed();
}
function updateBudget(field, value) {
    currentBudget()[field] = field === 'overheadPercent' ? parseNumber(value) : value;
    changed();
}
// Marca o desmarca un material como "lo pone el cliente" (se saca del precio).
function toggleClientSupplied(materialId) {
    const budget = currentBudget();
    budget.clientSuppliedMaterialIds = budget.clientSuppliedMaterialIds || [];
    const position = budget.clientSuppliedMaterialIds.indexOf(materialId);
    if (position < 0) budget.clientSuppliedMaterialIds.push(materialId);
    else budget.clientSuppliedMaterialIds.splice(position, 1);
    changed();
}
function addBudgetLine() {
    if (!state.tasks.length) return;
    currentBudget().lines.push({ 
        taskId: state.tasks[0].id, quantity: 1 
    });
    changed();
}
function updateBudgetLine(index, field, value) {
    currentBudget().lines[index][field] = field === 'quantity' ? parseNumber(value) : value;
    changed();
}
async function removeBudgetLine(index) {
    const budget = currentBudget();
    const task = state.tasks.find(candidate => candidate.id == budget.lines[index].taskId);
    const accepted = await askConfirmation({
        title: `Quitar «${task ? task.name : 'esta tarea'}»`,
        message: `Se va a sacar del presupuesto «${budget.name}».`,
        acceptLabel: 'Quitar'
    });
    if (!accepted) return;
    budget.lines.splice(index, 1);
    changed();
}

/* --- extras del presupuesto (flete, otros costos) --- */
// Agrega un extra solo si el usuario completó descripción, cantidad y precio.
function addExtraItem() {
    const description = document.getElementById('new-extra-description').value.trim();
    const quantity = parseNumber(document.getElementById('new-extra-quantity').value);
    const unitPrice = parseNumber(document.getElementById('new-extra-unit-price').value);
    if (!description || quantity <= 0 || unitPrice <= 0) {
        document.getElementById('new-extra-error').textContent = 'Completá la descripción, la cantidad y el precio del extra.';
        return;
    }
    const budget = currentBudget();
    budget.extraItems = budget.extraItems || [];
    budget.extraItems.push({ description, quantity, unitPrice });
    changed();
}
function updateExtraItem(index, field, value) {
    const extraItem = currentBudget().extraItems[index];
    extraItem[field] = field === 'description' ? value : parseNumber(value);
    changed();
}
async function removeExtraItem(index) {
    const budget = currentBudget();
    const accepted = await askConfirmation({
        title: `Quitar el extra «${budget.extraItems[index].description}»`,
        message: `Se va a sacar del presupuesto «${budget.name}».`,
        acceptLabel: 'Quitar'
    });
    if (!accepted) return;
    budget.extraItems.splice(index, 1);
    changed();
}