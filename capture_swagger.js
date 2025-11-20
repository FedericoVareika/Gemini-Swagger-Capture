const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    // 1. CONFIGURATION
    // ⚠️ IMPORTANT: Verify if your URL is '/index.html' or '/swagger/index.html'
    const targetUrl = 'http://localhost:5043/index.html'; 
    const outputDir = './swagger_screenshots';

    if (!fs.existsSync(outputDir)){
        fs.mkdirSync(outputDir);
    }

    console.log('🚀 Launching Browser...');
    const browser = await puppeteer.launch({
        headless: "new",
        // Set a huge height to ensure the browser renders the bottom elements
        defaultViewport: { width: 1920, height: 3000 } 
    });
    const page = await browser.newPage();

    console.log(`🔗 Navigating to ${targetUrl}...`);
    await page.goto(targetUrl, { waitUntil: 'networkidle0' });

    // 2. INJECT THE EXPANSION SCRIPT
    console.log('🔄 Expanding all endpoints and schemas...');
    await page.evaluate(async () => {
        // --- STEP A: Expand Controller Tags (The big headers like "Attraction", "User") ---
        // This is needed if your API defaults to "Collapse All"
        const closedTags = document.querySelectorAll('.opblock-tag-section:not(.is-open) .opblock-tag');
        closedTags.forEach(tag => tag.click());
        await new Promise(r => setTimeout(r, 500)); // Wait for tags to open

        // --- STEP B: Expand Operations (GET/POST/PUT endpoints) ---
        const closedOps = document.querySelectorAll('.opblock:not(.is-open) .opblock-summary-control');
        closedOps.forEach(op => op.click());
        await new Promise(r => setTimeout(r, 1000)); // Wait for endpoints to render

        // --- STEP C: Switch to Schema View (Instead of Example Value) ---
        document.querySelectorAll('.tablinks[data-name="model"]').forEach(tab => {
            if (!tab.parentElement.classList.contains('active')) tab.click();
        });
        await new Promise(r => setTimeout(r, 500));

        // --- STEP D: Deep Expand Models (Recursive Loop) ---
        // We loop 20 times to ensure we catch very deep objects
        for(let i=0; i<20; i++) {
            const btns = Array.from(document.querySelectorAll('button.model-box-control')).filter(b => b.querySelector('.model-toggle.collapsed'));
            if(btns.length === 0) break; // Stop if nothing left to expand
            
            btns.forEach(b => b.click());
            // Small delay between levels to let UI update
            await new Promise(r => setTimeout(r, 200)); 
        }
    });

    // Wait a moment for animations to settle completely
    console.log('⏳ Waiting for final render...');
    await new Promise(r => setTimeout(r, 3000));

    // 3. FIND ENDPOINTS AND SNAPSHOT
    const endpointHandles = await page.$$('.opblock');
    console.log(`📸 Found ${endpointHandles.length} endpoints. Taking screenshots...`);

    for (const handle of endpointHandles) {
        // Extract method (GET/POST) and path (/users) for the filename
        const data = await handle.evaluate(el => {
            const method = el.querySelector('.opblock-summary-method').innerText.trim();
            const path = el.querySelector('.opblock-summary-path').getAttribute('data-path').trim();
            return { method, path };
        });

        // Sanitize filename (replace / with _ and remove {})
        const safePath = data.path.replace(/\//g, '_').replace(/[{}]/g, '');
        const filename = `${outputDir}/${data.method}${safePath}.png`;

        // Take the screenshot of ONLY this element
        await handle.screenshot({ path: filename });
        console.log(`   ✅ Saved: ${filename}`);
    }

    console.log('🎉 Done! Check the "swagger_screenshots" folder.');
    await browser.close();
})();
