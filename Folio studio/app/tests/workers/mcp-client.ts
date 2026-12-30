import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {sandbox} from '../../tools/mcp-local'
import {randomBytes} from 'node:crypto'
import {getProject,digest,saveRevision} from '../../src/server'
import {proposalReceiptSchema,submitProposalSchema} from '../../src/document/mcpProposal'

// Cross the process boundary to check the real stdin, exit code, stdout
// and stderr. A token is inherited only by the child for that fixture.
async function cli(args:string[],token:string,input:string|Buffer='',failure?:RegExp) {
  const child=spawn(process.execPath,['--import','tsx','tools/mcp-client.ts',...args],{
    env:{...process.env,FOLIO_MCP_TOKEN:token},timeout:20000,
  })
  let out='',err=''
  child.stdout.on('data',chunk=>out+=chunk)
  child.stderr.on('data',chunk=>err+=chunk)
  child.stdin.end(input)
  const status=await new Promise<number|null>((resolve,reject)=>{
    child.on('error',reject)
    child.on('close',resolve)
  })
  assert.ok(!/PRIVATE_|private-contact|folio_local_|sandbox-|secret-marker|example\.invalid|body_key|token_hash/.test(out+err),'CLI exposed a private marker')
  if(failure){
    assert.equal(status,1)
    assert.equal(out,'')
    assert.match(err,failure)
    return
  }
  assert.equal(status,0,err)
  assert.equal(err,'')
  return JSON.parse(out)
}

// Fail locally without authenticating or forwarding private input.
for (const invalid of ['{secret-marker','{}','[]',Buffer.from([0xff]),' '.repeat(131073)]) {
  await cli(['submit'],'invalid',invalid,/proposal|UTF-8|128 KiB/i)
}
await cli(['prepare','--fixture','B'],'invalid','',/one credential source/)
await cli(['submit','secret-marker'],'invalid','',/Usage/)
await cli(['proposal'],'invalid','',/Usage/)
const {mf,b,grants:{A,B},outbound}=await sandbox(false,true)
try {
  const project=()=>getProject(b,A.s,A.projectId)
  const source=await project()
  const original=await cli(['inspect'],A.token)
  assert.equal(original.design.revisionId,source.revisionId)
  await cli(['roundtrip'],B.token,'',/read-only/)
  await cli(['prepare','privateDraft'],A.token,'',/unlocked project/)
  const request=submitProposalSchema.parse(await cli(['prepare','orchard'],A.token))
  assert.equal(request.baseRevisionId,source.revisionId)
  assert.equal(request.lead,'orchard')
  assert.equal(request.selection,A.home)
  assert.ok(request.preserve.includes('intro'))
  const payload=JSON.stringify(request)
  await cli(['submit'],A.token,JSON.stringify({...request,prompt:'secret-marker'}),/Invalid proposal/)
  await cli(['submit'],B.token,payload,/read-only/)
  const receipt=proposalReceiptSchema.parse(await cli(['submit'],A.token,payload))
  assert.equal(receipt.projectId,A.projectId)
  assert.equal(receipt.baseRevisionId,source.revisionId)
  assert.equal(receipt.status,'ready')
  assert.deepEqual(await cli(['submit'],A.token,payload),receipt)
  assert.deepEqual(await cli(['proposal',receipt.proposalId],A.token),receipt)
  await cli(['submit'],A.token,JSON.stringify({...request,lead:'transit'}),/replay/)
  await cli(['proposal',receipt.proposalId],B.token,'',/read-only|not_found/)
  const roundtrip=await cli(['roundtrip'],A.token)
  assert.equal(roundtrip.reopened,true)
  assert.notEqual(roundtrip.receipt.proposalId,receipt.proposalId)
  assert.deepEqual(await project(),source)
  // Only one grant can be active per workspace. Replace it on the same
  // head, then advance the head while a second accepted receipt is live.
  const fresh='folio_local_'+randomBytes(32).toString('hex')
  const db=b.DB
  const row=await db.prepare('SELECT * FROM mcp_local_grants WHERE workspace_id=?').bind(A.s.workspaceId)
    .first<{resource:string,alias:string,scope:string,selection:string,expires_at:number}>()
  assert.ok(row)
  const grant=async(token:string,revisionId:string)=>{
    const selection={...JSON.parse(row.selection),revisionId}
    await db.prepare('INSERT INTO mcp_local_grants VALUES (?,?,?,?,?,?,?,?,?,?,?,0)')
      .bind(await digest(token),row.resource,A.s.workspaceId,A.s.actor,A.s.issuer,row.alias,row.scope,
        A.projectId,revisionId,JSON.stringify(selection),row.expires_at).run()
  }
  await db.prepare('DELETE FROM mcp_local_grants WHERE workspace_id=?').bind(A.s.workspaceId).run()
  await grant(fresh,A.revisionId)
  await cli(['proposal',receipt.proposalId],fresh,'',/not_found/)
  const replacement=proposalReceiptSchema.parse(await cli(['submit'],fresh,payload))
  assert.notEqual(replacement.proposalId,receipt.proposalId)
  const saved=await saveRevision(b,A.s,A.projectId,{mutationId:crypto.randomUUID(),baseRevisionId:A.revisionId,document:A.doc})
  await cli(['proposal',replacement.proposalId],fresh,'',/grant/)
  const updated='folio_local_'+randomBytes(32).toString('hex')
  await grant(updated,saved.revisionId)
  await cli(['proposal',replacement.proposalId],updated,'',/not_found/)
  await cli(['submit'],updated,payload,/stale_revision/)
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM mcp_local_proposals').first('n'),0)
  assert.equal((await project()).revisionId,saved.revisionId)
  console.log('Replacement grant, advanced head, stale receipt and stale retry denial passed.')
  assert.equal(outbound(),0)
  console.log('MCP client verified preparation, explicit submit, exact retry, replay rejection, reopening, read-only isolation, redaction and unchanged draft.')
}finally{
  await mf.dispose()
}
