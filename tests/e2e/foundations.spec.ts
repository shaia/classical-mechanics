import {test,expect} from '@playwright/test'
for(const id of ['0-1','0-2','0-3','0-4','1-1','1-2','1-3','1-4','1-5']){
 test('opening lesson '+id+' is readable and interactive',async({page})=>{
  test.setTimeout(60000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/lessons/'+id+'/')
  await expect(page.locator('.fig').first().locator('svg[role=img]')).toBeVisible()
  await expect(page.locator('[data-block=summary]')).toHaveCount(1)
  await expect(page.locator('.katex-error')).toHaveCount(0)
  await expect(page.locator('[data-block=summary] .term-def')).toHaveCount(2)
  await page.locator('.worked-index summary').click()
  const links=page.locator('.worked-index a')
  expect(await links.count()).toEqual(await page.locator('[data-block=example]').count())
  for(const link of await links.all()){
   await expect(page.locator((await link.getAttribute('href'))+' h2').first()).toHaveText(await link.innerText())
  }
  await page.locator('.worked-index summary').click()
  const out=page.locator('.fig output').first()
  const value=await out.innerText()
  const slider=page.locator('.fig input').first()
  await slider.press('ArrowRight')
  await expect(out).not.toHaveText(value)
  await page.locator('.fig button').first().click()
  await expect(out).toHaveText(value)
  const labs=page.locator('.fig .sim-stage')
  expect(await labs.count()).toBeGreaterThan(0)
  for(const stage of await labs.all()){
   await stage.scrollIntoViewIfNeeded()
   const canvas=stage.locator("canvas").first()
   if(!await canvas.isVisible()){
    await expect(stage.locator("svg").first()).toBeVisible()
    continue
   }
   await expect.poll(()=>canvas.evaluate(el=>{
    const c=el as HTMLCanvasElement
    if(!c.width || !c.height)return false
    const pixels=new Uint32Array(c.getContext('2d')!.getImageData(0,0,c.width,c.height).data.buffer)
    const colors=new Set<number>()
    for(const pixel of pixels)if(colors.add(pixel).size>5)return true
    return false
   })).toBeTruthy()
  }
  const prediction=page.locator('[data-block=predict]')
  await prediction.scrollIntoViewIfNeeded()
  await expect(prediction.locator('astro-island[ssr]')).toHaveCount(0)
  await prediction.locator('label').first().click({timeout:5000})
  await prediction.locator('button').first().click({timeout:5000})
  await page.locator('.revisit').scrollIntoViewIfNeeded()
  await expect(page.locator('.revisit')).toHaveClass(/right|wrong/)
  const answers=page.locator('details.solution')
  expect(await answers.count()).toBeGreaterThanOrEqual(5)
  await answers.last().locator('summary').click()
  await expect(answers.last().locator('.solution-body')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),id).toBeLessThanOrEqual(1)
  expect(errors).toEqual([])
 })
}
