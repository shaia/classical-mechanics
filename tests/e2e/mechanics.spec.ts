import {test,expect} from '@playwright/test'
for(const chapter of [2,3]){
 test('chapter '+chapter+' examples, plots, practice and predictions',async({page})=>{
  test.setTimeout(120000)
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  for(let i=1;i<=(chapter===2?7:6);i++){
   const id=chapter+'-'+i
   await page.goto('/lessons/'+id+'/')
   await expect(page.locator('.katex-error')).toHaveCount(0)
   await expect(page.locator('[data-block=summary] .term-def')).toHaveCount(1)
   const anchors=await page.locator('.worked-index a').evaluateAll(nodes=>nodes.map(a=>document.getElementById(a.getAttribute('href')!.slice(1))?.querySelector('h2')?.textContent===a.textContent))
   expect(anchors).toEqual(Array(7).fill(true))
   const predict=page.locator('[data-block=predict]')
   await expect(predict.locator('astro-island[ssr]')).toHaveCount(0)
   await predict.locator('label').first().click()
   await predict.locator('button').first().click()
   await page.locator('.revisit').scrollIntoViewIfNeeded()
   await expect(page.locator('.revisit')).toHaveClass(/right|wrong/)
   const figs=page.locator('.fig')
   await expect(figs).toHaveCount(2)
   for(const fig of await figs.all()){
    await expect(fig.locator('astro-island[ssr]')).toHaveCount(0)
    await expect(fig.locator('svg[role=img]').first()).toBeVisible()
    const out=fig.locator('output')
    const initial=await out.allTextContents()
    await fig.locator('input').first().press('End')
    await fig.locator('input').last().press('End')
    await expect.poll(()=>out.allTextContents()).not.toEqual(initial)
    await fig.locator('button').first().click()
    await expect.poll(()=>out.allTextContents()).toEqual(initial)
   }
   const solutions=page.locator('details.solution')
   await expect(solutions).toHaveCount(7)
   await solutions.last().locator('summary').click()
   await expect(solutions.last().locator('.solution-body')).toBeVisible()
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),id).toBeLessThanOrEqual(1)
   expect((await page.goto('/workbook/'+id+'/'))?.ok()).toBe(true)
   await expect(page.locator('.katex-error')).toHaveCount(0)
  }
  expect((await page.goto('/summary/ch'+chapter+'/'))?.ok()).toBe(true)
  await expect(page.locator('h2').first()).toBeVisible()
  await expect(page.locator('.katex-error')).toHaveCount(0)
  expect(errors).toEqual([])
 })
}
