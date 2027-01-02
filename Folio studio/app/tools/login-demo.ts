import {loginSandbox} from './login-fixture'

const box=await loginSandbox({port:8796})
try{
 const {email,password}=await box.seedPassword('demo@example.invalid')
 console.log('Folio Studio disposable login demo')
 console.log(box.origin+'/login')
 console.log('Demo email '+email)
 console.log('Disposable password '+password)
 console.log('The local certificate is temporary. Stop with Ctrl+C to remove the test workspace.')
 await new Promise<void>(done=>{
  process.once('SIGINT',done)
  process.once('SIGTERM',done)
 })
}finally{await box.mf.dispose()}
