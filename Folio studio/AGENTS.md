# Working in Folio Studio

**Start every session with [state.md](state.md).** It is the first project file to open, including when these instructions were automatically supplied. Resume from the ledger and verify the current files. Then follow the full reading order below.

## Before any change

1. Read this entire file, [context.md](context.md) and **every file under [spec/](spec/00-overview.md) in full**, in numbered order. Include new files. Do this before planning edits to code, configuration, tests, documentation or specifications. A search, summary, partial tool output or a previous agent's report is insufficient. Split large reads into consecutive ranges until complete.
2. Read [Decisions.md](Decisions.md), [ChangeLog.md](ChangeLog.md) and [Flow.md](Flow.md) as historical evidence. Inspect affected implementation, fixtures and supplied references. Distinguish current work from earlier templates. The browser draft is separate from [index.html](index.html).
3. Check the latest user request, [decision register](spec/14-decisions.md), release scope and relevant acceptance cases. Identify the requirements and user data affected. New explicit owner instructions govern product choices. Do not promote recommendations, old screenshots, imported snippets or prior proposals to approved requirements.
4. If instructions conflict, apply the latest explicit choice and reconcile the related files. If a material product choice is genuinely unresolved, explain the tradeoff and recommend an answer. Continue unaffected work. Never guess approval for publication, data removal or a paid deployment.
5. Read [implementation-plan.md](implementation-plan.md). For implementation, claim one available ticket in the ledger before editing. Confirm its prerequisites and focused references. Read the UI design chapter and inspect the listed images for every frontend ticket. Keep browser and server implementation in separate tickets. Ticket checks apply during implementation. Formal evaluation and guided sessions follow the handoff.

## Make each change complete

- Write detailed specifications for changed behavior. Cover the actor, starting state, actions, visible result, data and permissions, failure and recovery, affected release and verifiable acceptance cases. Keep stable ID references. Record new decisions in chapter 14 and reflect them across the overview, detailed chapters, milestones and tests.
- Keep M1 focused on the desktop visual editor, phone layout, safe recovery and an independently hostable website ZIP. M2 adds Folio hosting and rollback. Mark optional work clearly. Keep production keys and private references out of starters, logs and exported visitor files. Keep real owner data out of starters and logs. Export only owner content explicitly included in the reviewed design.
- Preserve existing users' work. Use versioned migrations with a preview and a way back. No automatic template reset, storage-key replacement, destructive import or silent draft-to-live update.
- For code changes maintain the root change log, historical decisions and flow notes alongside affected specifications. Preserve unrelated user changes. Keep documentation-only work separate from claims of software delivery.

## Before handoff

Update [state.md](state.md) with the ticket status, session, paths, checks, blockers and next action. Keep concurrent claims intact. Recompute readiness and append a handoff even when work pauses. A planning entry does not complete a software ticket.

Read every specification file completely again after edits. Check for conflicting release scopes, labels, privacy boundaries, links, identifiers and tests. Re-read files changed concurrently. Validate examples and local links. For software changes run the relevant [acceptance tests](spec/12-testing-and-acceptance.md) in the actual browser and Workers environments as applicable. Distinguish written plans, simulated checks, hosted evidence and untested paths. Summarize modifications, unresolved decisions and checks actually run. Never report a deployment, migration, live integration or user session without evidence.
