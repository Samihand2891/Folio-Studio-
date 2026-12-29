import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
export const origin = 'http://127.0.0.1:4321'
export const title = 'Pencil studies'
export async function launch(){
  const path=homedir()+'/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell'
  return chromium.launch({executablePath:process.env.CHROMIUM || (existsSync(path)?path:undefined)})
}
export async function actor(page,name='A'){
  await page.context().addCookies([{name:'folio-local',value:name,url:origin}])
  await page.goto(origin)
}
export const button=(page,name)=>page.getByRole('button',{name,exact:typeof name==='string'})
export async function fixture(page){
  await actor(page)
  const mutationId='64bdd75b-8061-4af2-80ff-6c4560a0f744'
  await button(page,'Start blank').waitFor()
  if(await button(page,'Start blank').isDisabled()){
    // Check the original fixture receipt before reopening a full workspace.
    const {client}=await import('../workers/client.mjs')
    const a=await client('A')
    const {projectId}=await a('POST','/projects',{title,mutationId})
    const {projects}=await a('GET','/projects')
    const matches=projects.filter(item=>item.title===title)
    if(matches.length!==1||matches[0].projectId!==projectId)throw Error('Expected the untouched Pencil studies fixture.')
    console.log('Full workspace. Reopening the verified existing fixture.')
    return reopen(page)
  }
  await page.route('**/api/projects',route=>{
    const req=route.request()
    if(req.method()!=='POST')return route.continue()
    return route.continue({postData:JSON.stringify({...req.postDataJSON(),mutationId})})
  })
  await button(page,'Start blank').click()
  await page.getByLabel('Design name').fill(title)
  await button(page,'Create design').click()
  await page.getByLabel('Home canvas').waitFor()
}
export async function reopen(page){
  await button(page,/Pencil studies/).click()
  await page.getByLabel('Home canvas').waitFor()
}
