(async function expandAllSwagger() {
    console.log("🚀 Starting Swagger Expansion...");

    // --- STEP 1: Expand all Operation Blocks (GET, POST, etc.) ---
    const closedOperations = document.querySelectorAll('.opblock:not(.is-open) .opblock-summary-control');
    if (closedOperations.length > 0) {
        console.log(`📂 Opening ${closedOperations.length} endpoints...`);
        closedOperations.forEach(op => op.click());
        // Wait a bit for the UI to render the internals of the endpoints
        await new Promise(r => setTimeout(r, 500)); 
    }

    // --- STEP 2: Switch "Example Value" tabs to "Schema" ---
    const modelTabs = document.querySelectorAll('.tablinks[data-name="model"]');
    let schemaCount = 0;
    modelTabs.forEach(tab => {
        // Only click if it's not already active
        if (!tab.parentElement.classList.contains('active')) {
            tab.click();
            schemaCount++;
        }
    });
    console.log(`🔄 Switched ${schemaCount} tabs to 'Schema' view.`);
    
    // Wait a bit for the schemas to actually render in the DOM
    await new Promise(r => setTimeout(r, 500));

    // --- STEP 3: Recursively Expand Model Attributes ---
    // We loop because expanding a parent object might reveal child objects that also need expanding.
    let keepExpanding = true;
    let loops = 0;
    const maxLoops = 20; // Safety break to prevent infinite loops

    console.log("ue🔍 Expanding nested schema attributes...");

    while (keepExpanding && loops < maxLoops) {
        // Find all expand buttons that are currently in the 'collapsed' state
        // Based on your HTML: <button class="model-box-control"><span class="model-toggle collapsed"></span></button>
        const expandButtons = Array.from(document.querySelectorAll('button.model-box-control')).filter(btn => {
            return btn.querySelector('.model-toggle.collapsed') !== null;
        });

        if (expandButtons.length === 0) {
            keepExpanding = false;
            console.log("✅ No more attributes to expand.");
        } else {
            // Click them all
            expandButtons.forEach(btn => btn.click());
            loops++;
            // Wait for DOM to update before looking for children
            await new Promise(r => setTimeout(r, 200)); 
        }
    }

    console.log("🎉 Expansion Complete! You can now take your screenshots.");
})();
