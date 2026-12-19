import {test,expect} from '@playwright/test'
for(const chapter of [2,3,4,5,6,7,8,9,10]){
 test('chapter '+chapter+' examples, plots, practice and predictions',async({page})=>{
  test.setTimeout(120000)
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  for(let i=1;i<=(chapter===2||chapter===6||chapter===7||chapter===10?7:chapter===4?5:6);i++){
   const id=chapter+'-'+i
   await page.goto('/lessons/'+id+'/')
   expect(await page.evaluate(()=>document.body.scrollWidth-screen.width),id).toBeLessThanOrEqual(1)
   await expect(page.locator('.katex-error')).toHaveCount(0)
   await expect(page.locator('[data-block=summary] .term-def')).toHaveCount(1)
   const anchors=await page.locator('.worked-index a').evaluateAll(nodes=>nodes.map(a=>document.getElementById(a.getAttribute('href')!.slice(1))?.querySelector('h2')?.textContent===a.textContent))
   expect(anchors.length).toBeGreaterThanOrEqual(10)
   expect(anchors.every(Boolean)).toBe(true)
   const predict=page.locator('[data-block=predict]')
   await expect(predict.locator('astro-island[ssr]')).toHaveCount(0)
   await predict.locator('label').first().click()
   await predict.locator('button').first().click()
   await page.locator('.revisit').scrollIntoViewIfNeeded()
   await expect(page.locator('.revisit')).toHaveClass(/right|wrong/)
   const figs=page.locator('.fig:not([id*="-lab"])')
   await expect(figs).toHaveCount(2)
   for(const fig of await figs.all()){
    await expect(fig.locator('astro-island[ssr]')).toHaveCount(0)
    await expect(fig.locator('svg[role=img]').first()).toBeVisible()
    const out=fig.locator('output')
    const initial=await out.allTextContents()
    await fig.locator('input').first().press('End')
    await fig.locator('input').last().press('End')
    await expect.poll(()=>out.allTextContents()).not.toEqual(initial)
    const reset=fig.locator('button').first()
    await reset.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await reset.click({timeout:5000})
    await expect.poll(()=>out.allTextContents()).toEqual(initial)
   }
   const labs=page.locator('.fig[id*="-lab"]')
   expect(await labs.count()).toBeGreaterThan(0)
   expect(await page.locator('[data-fig]').count()).toBeGreaterThanOrEqual(8)
   for(const lab of await labs.all()){
    await lab.scrollIntoViewIfNeeded()
    await expect(lab.locator('astro-island[ssr]')).toHaveCount(0)
    const fig=await lab.getAttribute('id')
    const steps=page.locator('[data-fig="'+fig+'"]')
    expect(await steps.count()).toBeGreaterThan(0)
    await steps.first().focus()
    await steps.first().press('Enter')
    await expect(lab.locator('canvas:visible,svg:visible').first()).toBeVisible()
    if(fig==='fig-5-6-labb'){
     const output=lab.locator('output')
     await expect(output).toContainText('6.283')
     await lab.locator('input').last().press('End')
     await expect(output).toContainText('0.3927')
    }
    if(fig==='fig-2-3-labb'){
     await lab.locator('input').first().press('End')
     await expect(lab.locator('output').last()).not.toHaveText('0')
     await lab.getByRole('button',{name:'התאמת התנעים'}).click()
     await expect(lab.locator('output').last()).toHaveText('0')
    }
   }
   const solutions=page.locator('details.solution')
   await expect(solutions).toHaveCount(anchors.length)
   if(chapter>=4){
    await expect(solutions.first().locator('.solution-body')).toBeVisible()
    await expect(page.locator('details.solution[open]')).toHaveCount(1)
   }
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
