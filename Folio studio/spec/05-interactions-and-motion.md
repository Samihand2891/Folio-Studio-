# 05 · Interactions and motion

**Confirmed** — Creators can link pages and sections and try the site at desktop and phone sizes before downloading a self-hostable site. The first milestone delivers a hosted editor and a ready-to-host website ZIP. Direct Folio publication and rollback follow in the next milestone. Live integrations are deferred.

**Inherited** — Preserve inline blog reading, project details with a reliable return, role connectors, the contribution calendar and the headphone cat for Sammihan's portfolio. These belong to that design. A blank portfolio inherits none of its content or effects.

**Proposed defaults** — The rules below explain how to author and test these behaviors. The beta covers accessible page and section links, mobile navigation and reading the original writing starter. The remaining interaction rules apply only to components present in an imported or supported design. Preserve unsupported source data and flag it during migration. Optional effects and specialist widgets do not gate the first tester flow.

## INT-01 · Author a behavior without code

1. Select a button, text link, image or supported card. Open **Link** or the component's **Interaction** control. Offer only actions that the selection supports. Describe the effect in plain language, such as “Opens the project over this page”.
2. Choose a page, section, web address or email from the picker in [Editor and canvas](02-editor-and-canvas.md). Show each section under its page and disambiguate duplicate names. Store internal references by stable ID. Renaming a page updates its displayed destination without losing the link.
3. Show the target, effective label and any new-tab behavior next to **Test in preview** and **Remove link**. A missing accessible label gets a repair prompt. A deleted, private or unavailable destination gets a visible unresolved state and a replacement picker. Never guess a destination from similar text. Check the candidate public site again during [website review](09-publishing-and-export.md).
4. Changing or removing the action is one undoable edit. The document contains typed actions and targets. Pasted scripts, event handlers and reference snippets remain inert. Preserve unsupported imported links as inactive values for repair. Reject unsupported actions and schemes before activation, website download or publication.

Use a single primary action per interactive region. A project card with separate repository and demo links uses a sibling details button. Never nest actionable controls or make the entire card intercept the links.

## INT-02 · Separate editing from visiting

| Surface | Pointer and keyboard behavior | State |
| --- | --- | --- |
| Editor | Select on click. Offer editing through the inspector and keyboard. Pause visitor behavior, including navigation and hover animations. | Save authored settings only. |
| Page thumbnail | Select the page through a single labeled control. Its contents are inert. | No live effects or extra focus stops. |
| Preview | Use the visitor renderer with draft content. Keep **Exit preview** outside the simulated site. | Capture the editor's page, selection, scroll, zoom and device before entry. Restore them on exit, falling back to the nearest surviving parent. |
| Review, website ZIP and later Folio-hosted site | Use the same interaction definitions against the public content selected for that revision. | Never expose private notes, hidden draft records, editor shortcuts or editing controls. |

A visitor's theme choice, open article, dialog, scroll position and motion preference never create revisions or mutate the public design. Escape dismisses the innermost modal, menu or popover first. A subsequent Escape can exit studio preview. There is no preview exit action in visitor output.

**Self-hosted website.** Bundle the interaction script, style sheets and local media with the exported pages. Use relative paths with explicit HTML filenames and section anchors. Opening the extracted `index.html` directly must support navigation, local media and all included interactions without network access. Load content from the page and use a bundled classic script. Avoid fetch, module imports and dependence on persistent browser storage for basic operation. The same files must work at a root or nested hosting path without a build command, Folio session, server rewrite or remote runtime. If a design includes a calendar, preserve its reviewed snapshot and date. No scheduled refresh or AI calls originate from the ZIP. External links remain ordinary destinations and require connectivity when followed.

## INT-03 · Navigation and reading

- **Go to a page** uses a real link with a usable address. Mark the current page in navigation. Client-side transitions update the title, scroll to the intended destination and move focus to the new main heading. Browser Back returns to the prior context.
- **Jump to a section** opens its page when necessary, reveals the section below sticky controls, and directs focus to the heading or labeled region. A copied published link resolves without a previous visit. Make the jump immediate when motion is reduced.
- **Mobile menu** has a named toggle with expanded state. Closing with Escape returns focus to the toggle. Choosing an item closes the menu and moves focus to the destination. Resizing out of mobile mode releases any scroll lock or concealed focus.
- **Writing starter** lets visitors follow dated entries to the corresponding writing and return to the list. Make titles descriptive links that work in an extracted download with no script or external service. A renamed entry retains its target. A missing draft entry leaves no public link.

**Additional behaviors for supported components and owner imports**

- **Inline post** uses a dated disclosure button with an expanded state and associated body. Opening a post pushes later content down as images and text load. In the owner's list, opening another closes the previous article. Closing from the end returns focus to that post's title. The title remains discoverable after collapse.
- **Expandable experience** uses a labeled disclosure with the role, organization and dates always visible. Expanding reveals supporting detail without moving focus or opening another page.
- **Project details** open in a labeled dialog for the owner's Work layout. Retain the triggering card and list position. Focus the heading, contain focus, keep the background inert and allow the body to scroll on a phone. Close with **Back to projects** or Escape. Restore focus without jumping the list. If the originating card disappears, focus the list heading. Hide missing optional fields. Keep captions with their respective images. For a creator who chooses a dedicated detail page or section, use the ordinary link and Back behavior instead.
- **Theme switch**, when offered, labels the destination mode and keeps all controls visible in both themes. Scope the visitor preference to this site. Changing the preview theme has no effect on studio colors or the creator's saved default.

See [Work.png](../Work.png) for the return pattern and [Roles.png](../Roles.png) for the owner's navigation. Treat their fixed desktop dimensions as historical examples.

## INT-04 · Activity and role diagrams

**Activity.** In the beta preserve imported data and screenshots without connecting accounts. Scheduled updates and connection controls are deferred. Support hover, tap and keyboard inspection of each day's explicit date and contribution count. Provide one entry point into the calendar, arrow navigation with a visible selection, an announced date and value, and a way to tab onward. A text summary and accessible list of dates and counts give a second path. Keep the legend and data source visible. Missing dates are unknown unless the source supplies zeros. Once live integration ships, mark stale data with its last successful refresh. A screenshot replacement is a static image with a description and no simulated tooltips. Preserve the green calendar direction from [GitHub-panel.png](../GitHub-panel.png). Keep month abbreviations intact on small screens.

**Calendar values.** [Component fields](04-components-and-templates.md) determine the source. For a dated series, map each date to an actual calendar cell, including gaps and leap day. Use the source's day boundaries. Show the total for the displayed range, active days with a positive count, the latest reported day, the best day and the average over the seven calendar days ending at the latest date. Label partial ranges as incomplete, show unavailable for an incomplete weekly average, and never treat sample counts as live. For a future connected source that fails before its first success, show an unavailable state. Contributions do not establish hours coded, editor preference or commit totals.

**Roles.** Express the parent and its children as a labeled text hierarchy even when the graphic is absent. Recompute decorative connectors after edits, font load, wrapping and resizing. Hide connectors if a stacked layout cannot show a clear path. The owner's orange, teal and violet traces can run once on entry and then settle. The labels carry the meaning.

## INT-05 · Motion and the owner mascot

Reduce motion wherever effects are present. The proposed later presets are **None** by default, **Fade in** on first appearance and **Highlight** on hover or keyboard focus. Use short transitions of 120–250 ms. Preview a preset on demand. Content is visible if scripts fail. Touch users get all actions without hover. No custom animation timelines, sound or script fields are needed for the beta.

Retain the existing headphone-cat art and saved page setting. See [Headphones.png](../Headphones.png) for appearance and [the local implementation](../index.html) for behavior.

| Setting | Edit and thumbnail | Preview, website ZIP and published page |
| --- | --- | --- |
| Off | No cat. The setting remains available. | No art, listeners or animation loop. |
| Stay | Static and inert. | Park in a safe spot. Activation gives a brief text response. |
| Roam | Static and inert. | Walk, rest and nap inside the visible page. Avoid approaching mouse pointers. Stay put on touch, focus or activation so the action is reachable. |

- Give visitors a visible way to pause continuous motion. System reduced motion or visitor pause overrides Roam, animated traces, entrance effects and smooth scrolling. Show final states immediately and keep links and text responses functional. React if the preference changes while the page is open.
- A named button supports click, touch, Enter and Space. Announce an intentional reaction once. Decorative movement never announces itself. Keep hit areas away from content and controls. When there is no safe path, park in reserved space or hide the decoration.
- Use elapsed time and clamp positions on scroll and resize. Suspend movement when the document is hidden or a modal is open. Cancel frames, listeners and pending responses on navigation, mode change or unmount. Re-entry creates at most one active instance.

## INT-06 · Acceptance checks

**Beta**

1. Rename a target page, download the website, serve its extracted files under a nested path and follow its section link directly and through a phone menu. Delete the destination in the draft and choose to remove a button link. The editor identifies the unfinished button and the extracted copy still works.
2. Export a blank design with a single heading and link. Verify no mascot, role diagram, unavailable assistant tab or owner identity appears.
3. Add two entries to the writing starter. Open the extracted `index.html` offline and navigate to each entry and back. Repeat on a static host with all Folio and provider endpoints blocked. Check for missing media, broken internal paths, failed API calls and runtime errors.

**Component compatibility when included**

4. Using only a keyboard, open a post with a slow image, collapse it, then open the third project from a scrolled list. Exit the dialog and preview separately. Verify focus and scroll at both returns and zero new revisions from visiting. Repeat supported interactions in the extracted site.
5. With motion reduced, run the owner's page, inspect an imported calendar date without a mouse, activate the stationary cat, then navigate between pages ten times. Verify no lingering frames, duplicate responses, lost focus or blocked controls.
