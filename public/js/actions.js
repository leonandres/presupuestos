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
function removeItem(collection, id) {
    if (collection === 'materials') state.tasks.forEach(task => { task.materials = task.materials.filter(taskMaterial => taskMaterial.materialId != id) });
    state[collection] = state[collection].filter(item => item.id != id);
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
function removeTaskMaterial(taskId, index) {
    state.tasks.find(candidate => candidate.id == taskId).materials.splice(index, 1);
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
function removeBudgetLine(index) {
    currentBudget().lines.splice(index, 1);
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
function removeExtraItem(index) {
    currentBudget().extraItems.splice(index, 1);
    changed();
}