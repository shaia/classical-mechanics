import {test,expect} from '@playwright/test'
test('the nine opening lessons are readable and interactive',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const id of ['0-1','0-2','0-3','0-4','1-1','1-2','1-3','1-4','1-5']){
  await page.goto('/lessons/'+id+'/')
  await expect(page.locator('.fig svg[role=img]')).toBeVisible()
  await expect(page.locator('[data-block=summary]')).toHaveCount(1)
  await expect(page.locator('.katex-error')).toHaveCount(0)
  const out=page.locator('.fig output')
  const value=await out.innerText()
  const slider=page.locator('.fig input').first()
  await slider.press('ArrowRight')
  await expect(out).not.toHaveText(value)
  await page.locator('.fig button').click()
  await expect(out).toHaveText(value)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),id).toBeLessThanOrEqual(1)
 }
 expect(errors).toEqual([])
})
