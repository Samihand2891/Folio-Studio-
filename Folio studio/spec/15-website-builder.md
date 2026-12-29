# 15 · From a visual outline to a finished website

**Core product direction · D18.** A creator sketches the site as easily as arranging a presentation, describes what visitors should be able to do, and asks Folio to design and build it. Folio owns the work of turning rough placement into a coherent responsive website with functioning features. The creator directs the result visually and in ordinary language. The deliverable is an editable site and a working, independently hostable download.

The following workflow and first feature set are proposed. The existing editor and ZIP provide the foundation. The builder still requires implementation. Release timing and model selection remain open.

## WEB-01 · Understand what matters

Start from Blank, Writing, an editable portfolio template or an existing design. A creator can put an intro, three projects and a contact link on a rough board. Exact alignment, typography and device layouts can be left to Folio. **Build website** opens a private brief alongside the canvas. Ask “What should visitors be able to do?” Accept requests for the whole site or a selected section. Let the creator point to an object, protect a composition, mark an example as inspiration or supply an explicit constraint.

For example, “I’m applying for product design roles. Lead with the transit project. Let people open each project, see the process and get back to the same place. Keep my portrait and the blue. Make it feel like an editorial portfolio.”

Return a short interpretation covering audience, primary action, proposed pages and sections, preserved choices, intended interactions and missing inputs. Show which boards become routes, sections or repeated content. Ask a focused question when intent changes the outcome, such as whether a project needs its own shareable address. Offer a recommended answer with its consequence. Assume reversible details like spacing and show them in the proposal. A board boundary alone never forces a page break.

## WEB-02 · Turn requests into visitor behavior

Track each requested feature from the brief to a visible destination and a test. Distinguish ready to try, needs input and unavailable. For the example, promote the transit project, give every card a real detail destination, retain its original content and provide a return path. Preserve focus and scroll position on Back. Link contact to the creator’s confirmed destination. A missing address needs input. A request to collect messages in a database requires a service and stays unresolved. Offer an email link as a separate choice and explain the difference.

A creator can revise the request, supply missing content, accept an alternative or defer a feature. Never silently substitute behavior, report a mock success or invent testimonials, metrics, images or project outcomes. A required unresolved feature keeps the proposal visibly incomplete. D15 still governs manual website downloads. External services, charges and publication require their own authorization.

## WEB-03 · Design for the content

Use the sketch to infer grouping, sequence, emphasis and identity. Preserve explicit locks, supplied facts, image subjects, chosen links, deliberate phone arrangements, excluded content and record sharing. Surface conflicts before changing a protected choice. Treat loose coordinates as adjustable. Build semantic headings, real navigation, reading order, flexible sections and reusable components with a consistent type scale, measure, spacing, color, crop and focus treatment.

For the editorial example, give the lead project more space than the others, align captions to a common grid, constrain long case-study text and keep imagery legible. On phones put the lead first, collapse secondary columns and keep actions close to their content. For the same material with a “compact engineering index” brief, prioritize scannable rows, project titles and short technical descriptions with direct links. A palette swap alone fails this comparison. Avoid empty decorative sections, repeated generic hero copy and fixed slide-height gaps.

## WEB-04 · Try it, refine it, keep control

Show a working candidate alongside access to the original outline. Preview desktop and phone, follow links, test the requested behaviors and inspect a list of changes by page. Support follow-up requests such as “Keep this header, make the remaining projects denser and use one column on phones.” Revise the affected section while preserving other approved decisions. Allow direct visual editing after acceptance.

Bind proposals to the account, workspace, project, exact saved revision and brief version. Compare the current local draft and server head before applying. If either changed, preserve both and offer a fresh proposal. Discard or cancel leaves the source intact. Before Apply retain the original as a recoverable checkpoint. Apply a validated candidate in one undoable edit, invalidate old review results and save through the normal conflict-aware flow. If checkpoint creation fails, keep the proposal available for retry. Reopen the accepted design, review its saved visitor version and download the same behavior and styling. M2 adds explicit publication and rollback.

## WEB-05 · Implementation and privacy

Use one versioned candidate contract containing a source revision, feature outcomes, affected IDs, editable document operations and validation findings. Keep the plan and private instructions separate from visitor content. Resolve IDs against the authorized source. Validate operations against supported components, routes, resource limits and visibility rules. Render with the shared renderer. Reject unknown executable content and unauthorized changes atomically. Extend document and renderer support together for a new interaction before offering it.

Keep the brief private and scoped to its design. Explain persistence, allow clearing it and exclude it from ordinary diagnostics, thumbnails, visitor files and default backups. Show exactly what would leave Folio before external processing. Use aliases and minimal necessary context. References, notes and original files require explicit selection and supported handling. Enforce provider and cost controls in [chapter 07](07-ai-assistant.md). Offline, timeout, stale response or refusal preserves the draft and recovery tools. A simulated proposal can test the workflow. Evidence of understanding new briefs requires actual generation.

## WEB-06 · Definition of done

Run [B15](12-testing-and-acceptance.md#b15--website-builder) from a deliberately rough outline. Preserve the outline, brief, candidate, requested feature outcomes and extracted ZIP as synthetic evidence. Independently assess the visitor experience, including visual hierarchy, consistency, identity, navigation, usable interactions and phone composition. Passing a layout scan alone cannot establish design quality.

## W01 · Local planning interface

Choose **Plan website** in the editor. Select the whole site, a page or a selected item. Describe the intended visitors, their primary action and requested features. Review protections including existing locks. Correct suggested page, section or repeated-content assignments and internal destinations. Invalid paths require correction before preview.

**Preview planning map** displays a synthetic outline derived from the current design. Every proposed destination is planned only. **Keep plan in this editor** holds the plan in memory for this account, workspace and open design. Cancel or Escape preserves the previously kept plan and returns focus. Clear private plan removes it. Leaving the design or reloading ends the session. Plans are absent from saves, exports and private backups. W02 still needs to interpret new requests and create a working candidate. B15 remains open.
