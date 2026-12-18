/* Cálculo de presupuestos: mano de obra, materiales y tiempo */
function calculateBudget(budget) {
    const priceMonth = budget.priceMonth || CURRENT_MONTH;
    const clientSupplied = budget.clientSuppliedMaterialIds || [];
    let laborCost = 0, materialsCost = 0, totalHours = 0;
    const quantityNeeded = {};   // materialId -> cantidad total necesaria
    const lineDetails = [];
    budget.lines.forEach(line => {
        const task = state.tasks.find(candidate => candidate.id == line.taskId);
        if (!task) return;
        const lineLaborCost = task.laborPerUnit * line.quantity;
        const lineHours = (task.hoursPerUnit || 0) * line.quantity;
        let lineMaterialsCost = 0;
        task.materials.forEach(taskMaterial => {
            const material = findMaterial(taskMaterial.materialId);
            if (!material) return;
            const needed = taskMaterial.quantityPerUnit * line.quantity;
            quantityNeeded[material.id] = (quantityNeeded[material.id] || 0) + needed;
            if (!clientSupplied.includes(material.id)) lineMaterialsCost += needed * priceOf(material, priceMonth);
        });
        laborCost += lineLaborCost; materialsCost += lineMaterialsCost; totalHours += lineHours;
        lineDetails.push({ task, line, laborCost: lineLaborCost, materialsCost: lineMaterialsCost, hours: lineHours });
    });
    // Extras: costos sueltos que no son una tarea (flete, volquete, etc.)
    const extrasCost = (budget.extraItems || []).reduce((total, extraItem) => total + extraItem.quantity * extraItem.unitPrice, 0);
    const subtotal = laborCost + (budget.includeMaterials ? materialsCost : 0) + extrasCost;
    const overhead = subtotal * (budget.overheadPercent || 0) / 100;
    return { laborCost, materialsCost, extrasCost, totalHours, quantityNeeded, lineDetails, subtotal, overhead, total: subtotal + overhead };
}