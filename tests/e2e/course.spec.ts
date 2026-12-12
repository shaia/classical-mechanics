import {test,expect} from '@playwright/test'
test('Hebrew course, search and graphs',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/')
 await expect(page.locator('html')).toHaveAttribute('dir','rtl')
 await expect(page.locator('[data-lesson-id]')).toHaveCount(66)
 await page.locator('#find').fill('משוואת המילטון־יעקובי')
 await expect(page.locator('[data-lesson-id="0.1"]')).toBeHidden()
 await page.locator('#find').fill('')
 await page.getByRole('button',{name:'הפעלה'}).click()
 await expect(page.getByRole('button',{name:'עצירה'})).toBeVisible()
 await page.locator('[data-lesson-id="0.1"] a').click()
 await expect(page.locator('output').first()).toHaveText('13')
 await page.locator('.fig input[type=range]').first().focus()
 await page.keyboard.press('ArrowRight')
 await expect(page.locator('output').first()).toHaveText('13.4')
 for(const path of ['lessons/4-4','practice/ch8','test/ch5','exam/final-a','workbook/2-2','summary/ch10','me']){
  expect((await page.goto('/'+path+'/'))?.ok()).toBeTruthy()
  await expect(page.locator('h1').first()).toBeVisible()
 }
 expect(errors).toEqual([])
})
