const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' });
  const page = await ctx.newPage();
  await page.goto('https://stockanalysis.com/stocks/NVDA/competitors/', { waitUntil:'networkidle', timeout:30000 });
  await page.waitForTimeout(3000);
  const info = await page.evaluate(() => {
    const tables=document.querySelectorAll('table');
    const result=[];
    tables.forEach((t,i)=>{
      const rows=[...t.querySelectorAll('tr')].slice(0,6).map(tr=>[...tr.querySelectorAll('th,td')].map(x=>x.innerText.trim()).filter(Boolean).join(' | '));
      result.push(`TABLE ${i}:\n`+rows.join('\n'));
    });
    return {count:tables.length, tables:result};
  });
  console.log("tables found:", info.count);
  console.log(info.tables.join('\n---\n').slice(0,1500));
  await browser.close();
})().catch(e => console.error('ERR:', e.message));
