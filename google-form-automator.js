const puppeteer = require('puppeteer');

async function delay(time) {
    return new Promise(resolve => setTimeout(resolve, time));
}

// Pick a random option from a given radiogroup
async function pickRandomOptionFromGroup(page, groupElement, index) {
    const options = await groupElement.$$('div[role="radio"]');

    if (options.length === 0) {
        console.log(`⚠️ No options found for Question ${index}`);
        return;
    }

    // Randomly pick one
    const randomIndex = Math.floor(Math.random() * options.length);
    await options[randomIndex].click();

    // Log selected option
    const chosenText = await page.evaluate(el => el.getAttribute('aria-label'), options[randomIndex]);
    console.log(`✅ Question ${index}: Answered with "${chosenText}"`);

    await delay(300);
}

async function fillFormOnce(browser, runNumber) {
    const page = await browser.newPage();

    try {
        // Open the form
        await page.goto(
            'https://docs.google.com/forms/d/e/1FAIpQLSdT80dsohZOKq8oy0Q49tQL9Qo1Q8Wdk3NKeWqYZwyvW1gBdw/viewform',
            { waitUntil: 'networkidle2' }
        );

        console.log(`📄 Run ${runNumber}: Opened Google Form...`);

        // Wait for all radiogroups (questions) to load
        await page.waitForSelector('div[role="radiogroup"]');
        const questions = await page.$$('div[role="radiogroup"]');

        console.log(`📝 Found ${questions.length} questions.`);

        // Answer each question sequentially
        for (let i = 0; i < questions.length; i++) {
            await pickRandomOptionFromGroup(page, questions[i], i + 1);
        }

        console.log(`✅ Run ${runNumber}: All questions answered`);

        // Submit the form by button text
        await delay(500);
        const submitButton = await page.evaluateHandle(() => {
            const spans = Array.from(document.querySelectorAll('span.NPEfkd'));
            return spans.find(el => el.textContent.trim() === 'Submit')?.closest('div[role="button"]') || null;
        });

        if (submitButton) {
            await submitButton.click();
            console.log(`🚀 Run ${runNumber}: Form submitted`);
        } else {
            console.log(`⚠️ Run ${runNumber}: Submit button not found`);
        }

        // Wait for confirmation
        await delay(2000);

    } catch (error) {
        console.error(`❌ Run ${runNumber}: Error`, error);
    } finally {
        await page.close();
    }
}

async function automateGoogleForm(runs = 10) {
    const browser = await puppeteer.launch({
        headless: false, // run in background for speed
        defaultViewport: null,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        for (let i = 1; i <= runs; i++) {
            await fillFormOnce(browser, i);
        }
    } catch (err) {
        console.error('❌ Fatal error:', err);
    } finally {
        await browser.close();
    }
}

// Run the script 300 times
automateGoogleForm(300);
