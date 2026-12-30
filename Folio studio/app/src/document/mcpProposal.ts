import {z} from 'zod'
import {id} from './schema'

const unique=(values:string[])=>new Set(values).size===values.length
export const proposalServices=['booking','messaging','payments','live-data'] as const
export const submitProposalSchema=z.strictObject({
  contractVersion:z.literal(1),
  projectId:z.uuid(),baseRevisionId:z.uuid(),mutationId:z.uuid(),
  selection:id,
  layout:z.enum(['editorial','compact']),
  lead:id.optional(),
  details:z.enum(['none','linked-pages']),
  preserve:z.array(id).max(128).refine(unique),
  services:z.array(z.enum(proposalServices)).max(4).refine(unique).optional()
})
export const getProposalSchema=z.strictObject({proposalId:z.uuid()})

// This is the only proposal projection an agent can read. No copy, new
// destinations, private labels, storage identifiers, changes or full issues.
export const proposalReceiptSchema=z.strictObject({
  proposalId:z.uuid(),projectId:z.uuid(),baseRevisionId:z.uuid(),
  contractVersion:z.literal(1),method:z.literal('local-editorial-v1'),
  status:z.enum(['ready','needs-input']),expiresAt:z.int().positive(),
  affected:z.strictObject({
    pageIds:z.array(id).max(1),nodeIds:z.array(id).max(128),newPages:z.int().min(0).max(29)
  }),
  outcomes:z.array(z.strictObject({
    feature:z.enum(['layout','lead','detail','return','contact','service','destination','request']),
    status:z.enum(['ready','needs-input','unavailable']),targetId:id.optional()
  })).min(1).max(256),
  findings:z.array(z.strictObject({
    code:z.string().regex(/^[a-z][a-z-]{0,39}$/),severity:z.enum(['warn','block'])
  })).max(128)
})
export type SubmitProposal=z.infer<typeof submitProposalSchema>
export type ProposalReceipt=z.infer<typeof proposalReceiptSchema>
