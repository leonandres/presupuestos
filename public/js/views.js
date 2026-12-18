/* Vistas: pantallas de Materiales, Tareas, Presupuestos e Historial de precios */
const selectOptions = (items, selectedId, labelField = 'name') =>
    items.map(item => `<option value="${item.id}"${item.id == selectedId ? ' selected' : ''}>${escapeHtml(item[labelField])}</option>`).join('');

// Celda con el precio del mes anterior, la variación y el historial completo de un material.
function previousMonthPriceCell(material) {
    const previousPrice = priceAtMonth(material, shiftMonth(state.month, -1));
    const currentPrice = priceOf(material);
    const changePercent = previousPrice ? ((currentPrice - previousPrice) / previousPrice * 100) : 0;
    const historyText = Object.keys(material.priceHistory || {}).sort().reverse()
        .map(month => `${month}: ${formatMoney(material.priceHistory[month])}`).join(' · ');
    const changeText = previousPrice && currentPrice !== previousPrice ? (changePercent > 0 ? '+' : '') + round2(changePercent) + ' % este mes' : 'sin cambio';
    return `${formatMoney(previousPrice)}<div class="mu">${changeText}</div>
    <details>
        <summary class="mu">Historial</summary>
        <div class="mu">
            ${historyText || 'sin precios'}
        </div>
    </details>`;
}

/* ---------- Materiales y stock ---------- */
function renderMaterialsView() {
    const previousMonth = shiftMonth(state.month, -1);
    const rows = state.materials.map(material => {
        const updatedThisMonth = material.priceHistory && material.priceHistory[state.month] != null;
        return `<tr class="${material.stock <= material.minStock ? 'low' : ''}">
                    <td><input value="${escapeHtml(material.name)}" onchange="updateField('materials','${material.id}','name',this.value)"></td>
                    <td><input value="${escapeHtml(material.unit)}" onchange="updateField('materials','${material.id}','unit',this.value)"></td>
                    <td><input inputmode="decimal" value="${material.stock}" onchange="updateField('materials','${material.id}','stock',this.value,true)"></td>
                    <td><input inputmode="decimal" value="${material.minStock}" onchange="updateField('materials','${material.id}','minStock',this.value,true)"></td>
                    <td><input inputmode="decimal" value="${priceOf(material)}" title="${updatedThisMonth ? 'Actualizado este mes' : 'Precio heredado de un mes anterior'}" onchange="setMaterialPrice('${material.id}',this.value)">
                        <div class="mu">${updatedThisMonth ? '<span class="okc">actualizado este mes</span>' : 'sin actualizar este mes'}</div></td>
                    <td class="r">${previousMonthPriceCell(material)}</td>
                    <td>
                        <button class="x" onclick="removeItem('materials','${material.id}')">Quitar</button>
                    </td>
                </tr>`;
    }).join('') || '<tr><td colspan="7" class="mu">Sin materiales todavía.</td></tr>';

    return `<div class="card">
                <div class="row">
                    <label style="flex:3">Material nuevo<input id="new-material-name" placeholder="Ej: Ladrillo hueco"></label>
                    <label>Unidad<input id="new-material-unit" placeholder="bolsa, m³, un"></label>
                    <label>Precio (${escapeHtml(state.month)})<input id="new-material-price" inputmode="decimal" placeholder="0"></label>
                    <button class="pri" onclick="addMaterial()">Agregar</button>
                </div>
            </div>
            <div class="card">
                <div class="row">
                    <label>Ajuste masivo de precios del mes (%)<input id="bulk-adjust-percent" inputmode="decimal" placeholder="Ej: 5"></label>
                    <button onclick="applyBulkPriceAdjustment()">Aplicar a todos en ${escapeHtml(state.month)}</button>
                </div>
                <div class="mu" style="margin-top:6px">
                    Cambiá el mes arriba y cargá precios nuevos: cada mes conserva su precio y los meses siguientes heredan el último cargado.
                </div>
            </div>
            <div class="card w">
                <table>
                    <thead>
                        <tr>
                            <th>Material</th>
                            <th>Unidad</th>
                            <th class="r">Stock</th>
                            <th class="r">Mínimo</th>
                            <th class="r">Precio en ${escapeHtml(state.month)}</th>
                            <th class="r">Precio en ${escapeHtml(previousMonth)}</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            <div class="mu">
                Filas resaltadas: stock en o por debajo del mínimo.
            </div>`;
}

/* ---------- Tareas ---------- */
function renderTasksView() {
    const taskCards = state.tasks.map(task => {
        const materialsCostPerUnit = task.materials.reduce((total, taskMaterial) => {
            const material = findMaterial(taskMaterial.materialId);
            return total + (material ? taskMaterial.quantityPerUnit * priceOf(material) : 0);
        }, 0);
        const materialRows = task.materials.map((taskMaterial, index) => {
            const material = findMaterial(taskMaterial.materialId);
            return `<tr>
                        <td style="width:34%"><select onchange="updateTaskMaterial('${task.id}',${index},'materialId',this.value)">${selectOptions(state.materials, taskMaterial.materialId)}</select></td>
                        <td><input inputmode="decimal" value="${taskMaterial.quantityPerUnit}" onchange="updateTaskMaterial('${task.id}',${index},'quantityPerUnit',this.value)"></td>
                        <td>${material ? escapeHtml(material.unit) : ''}</td>
                        <td class="r">${formatMoney(material ? priceOf(material) : 0)} / ${material ? escapeHtml(material.unit) : ''}</td>
                        <td class="r"><b>${formatMoney(material ? taskMaterial.quantityPerUnit * priceOf(material) : 0)}</b></td>
                        <td><button class="x" onclick="removeTaskMaterial('${task.id}',${index})">Quitar</button></td>
                    </tr>`;
        }).join('');
        const unit = escapeHtml(task.unit);
        return `<div class="card">
                    <div class="row">
                        <label style="flex:3">Tarea<input value="${escapeHtml(task.name)}" onchange="updateField('tasks','${task.id}','name',this.value)"></label>
                        <label>Unidad de medida<input value="${unit}" onchange="updateField('tasks','${task.id}','unit',this.value)"></label>
                        <label>Mano de obra por unidad<input inputmode="decimal" value="${task.laborPerUnit}" onchange="updateField('tasks','${task.id}','laborPerUnit',this.value,true)"></label>
                        <label>Horas por unidad<input inputmode="decimal" value="${task.hoursPerUnit || 0}" onchange="updateField('tasks','${task.id}','hoursPerUnit',this.value,true)"></label>
                        <button class="x" onclick="removeItem('tasks','${task.id}')">Quitar</button>
                    </div>
                    <h2 style="font-size:16px">Materiales que se usan por cada 1 ${unit}</h2>
                    <div class="w">
                        <table style="min-width:600px">
                            <thead>
                                <tr>
                                    <th>Material</th>
                                    <th>Cantidad por 1 ${unit}</th>
                                    <th>Unidad</th>
                                    <th class="r">Precio por unidad</th>
                                    <th class="r">Costo por 1 ${unit}</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                ${materialRows}
                            </tbody>
                        </table>
                    </div>
                    <div class="row" style="justify-content:space-between;margin-top:8px">
                        <button onclick="addTaskMaterial('${task.id}')">+ Material</button>
                        <span style="font-size:16px">
                            Materiales: ${formatMoney(materialsCostPerUnit)} / ${unit} · Mano de obra: ${formatMoney(task.laborPerUnit)} / ${unit} · Tiempo: ${task.hoursPerUnit || 0} h / ${unit}
                        </span>
                    </div>
                </div>`;
    }).join('');
    return `<button class="pri" onclick="addTask()">+ Nueva tarea</button>` + taskCards;
}

/* ---------- Presupuestos ---------- */
function renderBudgetView() {
    const budget = currentBudget();
    let html = `<div class="row">
                    <label style="flex:3">Presupuesto<select onchange="state.currentBudgetId=this.value;renderApp()">${selectOptions(state.budgets, state.currentBudgetId)}</select></label>
                    <button class="pri" onclick="addBudget()">+ Nuevo</button><button onclick="duplicateBudget()">Duplicar</button>${budget ? `<button class="x" onclick="removeItem('budgets','${budget.id}')">Eliminar</button>` : ''}
                </div>`;
    if (!budget) return html + '<p class="mu">Creá un presupuesto para empezar.</p>';

    const result = calculateBudget(budget);
    const showPrices = budget.showPrices !== false;
    const money = showPrices ? formatMoney : () => '—';
    const clientSupplied = budget.clientSuppliedMaterialIds || [];

    const lineRows = result.lineDetails.length ? budget.lines.map((line, index) => {
        const detail = result.lineDetails.find(candidate => candidate.line === line);
        return `<tr>
                    <td><select onchange="updateBudgetLine(${index},'taskId',this.value)">${selectOptions(state.tasks, line.taskId)}</select></td>
                    <td><input inputmode="decimal" value="${line.quantity}" onchange="updateBudgetLine(${index},'quantity',this.value)"></td>
                    <td class="mu">${detail ? escapeHtml(detail.task.unit) : ''}</td>
                    <td class="r">${round2(detail ? detail.hours : 0)}</td>
                    <td class="r">${money(detail ? detail.laborCost : 0)}</td>
                    <td class="r ${budget.includeMaterials ? '' : 'mu'}">${money(detail ? detail.materialsCost : 0)}</td>
                    <td><button class="x" onclick="removeBudgetLine(${index})">Quitar</button></td>
                </tr>`;
    }).join('') : '<tr><td colspan="7" class="mu">Agregá tareas al presupuesto.</td></tr>';

    const extraItems = budget.extraItems || [];
    const extraRows = extraItems.map((extraItem, index) => `<tr>
                    <td><input value="${escapeHtml(extraItem.description)}" onchange="updateExtraItem(${index},'description',this.value)"></td>
                    <td><input inputmode="decimal" value="${extraItem.quantity}" onchange="updateExtraItem(${index},'quantity',this.value)"></td>
                    <td><input inputmode="decimal" value="${extraItem.unitPrice}" onchange="updateExtraItem(${index},'unitPrice',this.value)"></td>
                    <td class="r">${money(extraItem.quantity * extraItem.unitPrice)}</td>
                    <td><button class="x" onclick="removeExtraItem(${index})">Quitar</button></td>
                </tr>`).join('') || '<tr><td colspan="5" class="mu">Sin extras. Agregá un flete u otros costos que no son una tarea.</td></tr>';

    const materialRows = Object.keys(result.quantityNeeded).map(materialId => {
        const material = findMaterial(materialId);
        const needed = result.quantityNeeded[materialId];
        const missing = needed - material.stock;
        const suppliedByClient = clientSupplied.includes(materialId);
        const statusHtml = suppliedByClient ? '<span class="mu">Lo pone el cliente</span>'
            : missing > 0 ? `<span class="bad">Faltan ${round2(missing)}</span>` : '<span class="okc">Alcanza</span>';
        return `<tr>
                    <td>${escapeHtml(material.name)}</td>
                    <td class="r">${round2(needed)}</td>
                    <td class="mu">${escapeHtml(material.unit)}</td>
                    <td class="r">${material.stock}</td><td>${statusHtml}</td>
                    <td class="r">${suppliedByClient ? '—' : money(needed * priceOf(material, budget.priceMonth || CURRENT_MONTH))}</td>
                    <td><input type="checkbox" ${suppliedByClient ? 'checked' : ''} onchange="toggleClientSupplied('${materialId}')"></td>
                </tr>`;
    }).join('') || '<tr><td colspan="7" class="mu">Sin materiales para calcular.</td></tr>';

    html += `<div class="card">
                <div class="row">
                    <label style="flex:2">Nombre<input value="${escapeHtml(budget.name)}" onchange="updateBudget('name',this.value)"></label>
                    <label style="flex:2">Cliente / obra<input value="${escapeHtml(budget.client)}" onchange="updateBudget('client',this.value)"></label>
                    <label>Gastos / ganancia (%)<input inputmode="decimal" value="${budget.overheadPercent || 0}" onchange="updateBudget('overheadPercent',this.value)"></label>
                </div>
                <div style="margin-top:10px;display:flex;gap:16px;flex-wrap:wrap">
                    <label><input type="radio" name="budget-mode" ${budget.includeMaterials ? 'checked' : ''} onchange="updateBudget('includeMaterials',true)"> Mano de obra + materiales</label>
                    <label><input type="radio" name="budget-mode" ${!budget.includeMaterials ? 'checked' : ''} onchange="updateBudget('includeMaterials',false)"> Solo mano de obra</label>
                    <label><input type="checkbox" ${showPrices ? 'checked' : ''} onchange="updateBudget('showPrices',this.checked)"> Mostrar precios</label>
                </div>
                <div class="row" style="margin-top:12px">
                    <label style="max-width:230px">Mes de los precios de este presupuesto<input type="month" value="${escapeHtml(budget.priceMonth || CURRENT_MONTH)}" onchange="updateBudget('priceMonth',this.value)"></label>
                    <button onclick="updateBudget('priceMonth',CURRENT_MONTH)">Actualizar a precios de este mes</button>
                </div>
                <div class="mu" style="margin-top:6px">
                    Este presupuesto usa siempre los precios de ese mes, aunque cambies el mes de arriba. Así un presupuesto viejo no cambia solo.
                </div>
            </div>

            <div class="card w">
                <table>
                    <thead>
                        <tr>
                            <th>Tarea</th>
                            <th class="r">Cantidad</th>
                            <th>Un.</th>
                            <th class="r">Horas</th>
                            <th class="r">Mano de obra</th>
                            <th class="r">Materiales</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>${lineRows}</tbody>
                </table>
                <div style="margin-top:8px">
                    <button onclick="addBudgetLine()">+ Agregar tarea</button>
                </div>
            </div>

            <h2>Extras (flete y otros costos)</h2>
            <div class="card w">
                <table>
                    <thead>
                        <tr>
                            <th>Descripción</th>
                            <th class="r">Cantidad</th>
                            <th class="r">Precio unitario</th>
                            <th class="r">Subtotal</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>${extraRows}</tbody>
                </table>
                <div class="row" style="margin-top:12px">
                    <label style="flex:3">Extra nuevo<input id="new-extra-description" placeholder="Ej: Flete, volquete"></label>
                    <label>Cantidad<input id="new-extra-quantity" inputmode="decimal" placeholder="0"></label>
                    <label>Precio unitario<input id="new-extra-unit-price" inputmode="decimal" placeholder="0"></label>
                    <button class="pri" onclick="addExtraItem()">Agregar</button>
                </div>
                <div id="new-extra-error" class="bad" style="margin-top:6px"></div>
            </div>

            <div class="card">
                <div class="tot">
                    <span>Tiempo estimado</span><b>${round2(result.totalHours)} h · ${round2(result.totalHours / 8)} jornadas de 8 h</b>
                </div>
                ${showPrices ? `<div class="tot">
                    <span>Mano de obra</span><b>${money(result.laborCost)}</b>
                </div>` : ''}
                ${showPrices ? `<div class="tot">
                    <span>Materiales ${budget.includeMaterials ? '' : '<span class="mu">(no incluidos)</span>'}</span><b class="${budget.includeMaterials ? '' : 'mu'}">${money(result.materialsCost)}</b>
                </div>` : ''}
                ${showPrices && extraItems.length ? `<div class="tot"><span>Extras</span><b>${money(result.extrasCost)}</b></div>` : ''}
                ${budget.overheadPercent ? `<div class="tot"><span>Gastos / ganancia ${budget.overheadPercent}%</span><b>${money(result.overhead)}</b></div>` : ''}
                ${showPrices ? `<div class="tot big">
                    <span>Total</span><span>${money(result.total)}</span></div>` : ''}
                </div>
                <h2>Cómputo de materiales</h2>
                <div class="mu" style="margin-bottom:8px">
                    Si el cliente ya tiene un material (por ejemplo la pintura), tildálo en «Lo pone el cliente» y se saca del precio.
                </div>
                
                <div class="card w">
                    <table>
                        <thead>
                            <tr>
                                <th>Material</th>
                                <th class="r">Necesario</th>
                                <th>Un.</th>
                                <th class="r">En stock</th><th>Estado</th>
                                <th class="r">Costo</th><th>Lo pone el cliente</th>
                            </tr>
                        </thead>
                        <tbody>${materialRows}</tbody>
                    </table>
                </div>`;
    return html;
}

/* ---------- Historial de precios ---------- */
function renderPriceHistoryView() {
    if (!state.materials.length) return '<p class="mu">Sin materiales.</p>';
    const material = findMaterial(state.historyMaterialId) || state.materials[0];
    state.historyMaterialId = material.id;
    const history = material.priceHistory || {};
    const months = Object.keys(history).sort();
    const queryMonth = state.historyQueryMonth || state.month;
    const firstMonth = months[0];
    const hasData = firstMonth && queryMonth >= firstMonth;
    const rows = months.slice().reverse().map((month, position, newestFirst) => {
        const olderMonth = newestFirst[position + 1];
        const olderPrice = olderMonth ? history[olderMonth] : 0;
        const changePercent = olderPrice ? (history[month] - olderPrice) / olderPrice * 100 : null;
        return `<tr>
                    <td>${escapeHtml(month)}</td>
                    <td class="r">${formatMoney(history[month])}</td>
                    <td class="r">${changePercent === null ? '—' : (changePercent > 0 ? '+' : '') + round2(changePercent) + ' %'}</td>
                </tr>`;
    }).join('') || '<tr><td colspan="3" class="mu">Sin precios cargados.</td></tr>';
    return `<div class="card">
                <div class="row">
                    <label style="flex:2">Material<select onchange="state.historyMaterialId=this.value;renderApp()">${selectOptions(state.materials, material.id)}</select></label>
                    <label>Consultar mes<input type="month" value="${escapeHtml(queryMonth)}" onchange="state.historyQueryMonth=this.value;renderApp()"></label>
                </div>
                <div class="tot big">
                    <span>Precio en ${escapeHtml(queryMonth)}</span><span>${hasData ? formatMoney(priceAtMonth(material, queryMonth)) : 'sin dato'}</span>
                </div>
                ${hasData && history[queryMonth] == null ? '<div class="mu">No se cargó precio ese mes: se usa el último anterior.</div>' : ''}
                ${!hasData ? `<div class="mu">${firstMonth ? 'El primer precio cargado es de ' + escapeHtml(firstMonth) + '.' : 'Todavía no hay precios cargados.'}</div>` : ''}
            </div>
            <div class="card w">
                <table style="min-width:360px">
                    <thead>
                        <tr>
                            <th>Mes</th>
                            <th class="r">Precio</th>
                            <th class="r">Variación</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            <div class="mu">
                Se guarda el último precio registrado de cada mes (mes activo: <strong>${escapeHtml(state.month)}</strong>). Para cargar un precio de un mes pasado, elegí ese mes arriba y editá el precio en <a href="#" class = "text-link" onclick = "state.tab = 'materials'; renderApp(); return false;">Materiales y stock</a>.
            </div>`;
}

/* ---------- Estructura general ---------- */
function renderApp() {
    document.getElementById('price-month').value = state.month;
    const tabs = [['materials', 'Materiales y stock'], ['tasks', 'Tareas'], ['budgets', 'Presupuestos'], ['history', 'Historial de precios']];
    document.getElementById('tabs').innerHTML = tabs.map(([tabId, label]) =>
        `<button class="${state.tab == tabId ? 'on' : ''}" onclick="state.tab='${tabId}';renderApp()">${label}</button>`).join('');
    const views = { materials: renderMaterialsView, tasks: renderTasksView, budgets: renderBudgetView, history: renderPriceHistoryView };
    document.getElementById('app').innerHTML = (views[state.tab] || renderMaterialsView)();
}