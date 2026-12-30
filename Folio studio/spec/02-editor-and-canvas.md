# 02 · Editor and canvas

**Confirmed.** A tester using the hosted editor can start blank or from a suggested template, change the page and section structure freely, and link to either. Ordinary content reflows. Intentional overlaps belong inside a freeform group. First testers save and recover work in the hosted editor, preview on desktop and phone and download a ready-to-host website ZIP. Copies are independent unless explicitly linked. Folio hosting and rollback follow in the next milestone.

**Inherited from the [handoff](../context.md).** Preserve direct manipulation, thumbnails, keyboard editing, layer controls, history, private references, durable saves and the separate backup action.

**Confirmed D14.** Create on laptop or desktop and adjust the phone layout there. The finished website supports phone viewing. Full phone authoring is outside the beta.

**Proposed defaults.** Advanced selection tools and a richer reference library remain optional. The initial manual trial defers external AI and live integrations. [WEB-01](15-website-builder.md) uses the canvas as input to the core builder. The canvas is a simplified arrangement and feature-intent sketch, not the hosted website; the generated, validated website is separately previewed, edited and exported or published. Preserve explicit locks and let the creator distinguish a rough arrangement from an exact composition. An external agent may read only a consent-filtered projection and submit a constrained proposal; it never edits the canvas directly, applies a proposal, publishes or marks checks passed. W03 has no direct pre-Apply preview editing; after a checkpointed Apply, ordinary editing and version recovery apply. See [D20](14-decisions.md) and [chapter 15](15-website-builder.md).

## ED-01 · Create and organize a site

- A returning creator sees their own saved work first. Starting a new design never silently replaces it. A blank start opens one empty Home page with **Add section** and **Add text**. The original minimal writing starter opens fully editable pages. Offer import separately for existing local users.
- The Pages panel shows titled thumbnails in author order. Add, rename, reorder, duplicate, set as home, move a section to another page, or delete without editing a URL by hand. Use a page menu as the keyboard alternative to dragging.
- Keep one home page. Reassign it before removing the current one. Disable deletion of the last page with an explanation. Clearing its sections remains possible. Show the resulting addresses before changing the home page.
- A section has an editable name, optional visible heading, and a place in the page order. Show named sections under their page. Selecting one scrolls it into view. Empty sections show an insertion target only in the editor.

## ED-02 · Connect the site

Use one link picker for navigation, buttons and inline links. List pages and their named sections, including targets on another page. Offer HTTPS website and email destinations with validation. The creator controls navigation labels, order and inclusion. Choosing a destination creates a navigation link. It does not synchronize the content of the source and target. Removing a navigation item leaves the target intact. A page omitted from navigation may still be public at its address. Explain this distinction in the control.

Use stable target IDs. Resolve routes and section anchors when rendering. Moving Projects from Work to Home updates links to that section. If a moved section's anchor collides, suggest a unique replacement and show the changed public address. Changing a displayed title keeps its address unless the creator edits the address explicitly. Show duplicate or invalid addresses beside the field, with an available alternative. See [website downloads and publishing](09-publishing-and-export.md).

Before deleting a target, list affected links. Offer retarget, remove links or cancel. Removing an inline link keeps its text. Removing a button destination leaves an unfinished button marked for repair. Apply target and link changes together. Review flags any remaining required destination that cannot resolve in the public version.

## ED-03 · Select and edit

| Gesture or action | Expected result |
| --- | --- |
| Click an object or select its layer | Select it in both places and show the appropriate controls. Links stay inert in edit mode. |
| Double-click text or choose Edit text | Place the caret in the text and preserve selection while typing. Paste plain text by default. Keep composition and native text shortcuts intact. |
| Double-click a photo or choose Replace image | Preview replacement in the same frame. Preserve the previous asset on failure or cancel. Prompt to check crop and alternative text. |
| Enter a group, then choose a child | Show its path and let Escape return to the enclosing group. |
| Optional multi-select with Shift | Show common controls and a mixed indicator for differing values. Only fields explicitly changed apply to all. |
| Click empty canvas | Select the page. Clear object handles without changing content. |

## ED-04 · Insert and move

Choose an insertion point or drag from the component library. Show the receiving container and insertion line in flow, or an outline at the intended position in a freeform group. Offer **Move to** with page, section, container and position selectors. Inserting into an empty page creates its first section in the same action.

**D13 · Predictable drop behavior.** As a photo crosses the left or right edge of a text block, preview the two columns in the resulting order. Dropping there creates a row or inserts into an existing compatible row. Above or below, show a horizontal line and insert in vertical order. A centered drop on an occupied object offers placement choices. It cannot cover or replace the object. Only the explicit **Freeform group** action permits overlap. Provide Before, After, Beside left and Beside right in the keyboard move menu. If the current width needs stacking, preview that result and explain the wider layout.

On drop, update the document, layers and thumbnails together. Moving retains IDs, links and private notes. Reject cycles, invalid parents and locked targets before changing anything. When a drop would require changing layout mode, show the alternative explicitly. Dropping a portrait on a heading in flow never silently creates an overlap. Escape, pointer cancellation or an invalid drop restores the prior state.

## ED-05 · Resize and style

- Drag a handle or use a named size control. A text frame wraps as width changes. Image resizing preserves proportions by default. Crop changes only the visible part of an image. Keep the source for recropping.
- Offer alignment and spacing controls in flow. In a freeform group, also offer position and alignment guides. Optional refinements include a snapping switch and equal spacing for three or more selected objects.
- Offer Fit, zoom in, zoom out and 100%. Convert pointer coordinates using the actual canvas origin, scroll and zoom. At 50% zoom a 20-screen-pixel drag moves an unsnapped object 40 design pixels. Zoom never changes the site or the selected viewport.

## ED-06 · Layers, groups and copies

The Layers panel exposes nested items, including locked or obscured objects. Rename a layer independently of visible text. Lock prevents editing, moving and deletion until unlocked. A parent lock covers descendants. Changing stacking order in freeform leaves reading order intact. Moving a row in flow changes its reading order and placement.

Choose **Freeform group** to insert an empty group, then add or move elements into it. Optional multi-select lets creators group adjacent unlocked siblings into a stack or freeform group. For nonadjacent items, preview the resulting order before grouping. Ungrouping into flow previews the new arrangement, including effects on smaller screens. Undo restores the original group and overrides.

Duplicate a page, section or object with fresh IDs and independent [content records](04-components-and-templates.md) for every copied placement, even when the original uses linked content. Offer **Link content** as an explicit separate action. Remap navigation links whose targets are also copied. Keep links to other targets. Reuse immutable media bytes while keeping replacements, crops and captions independent. A duplicate page receives an available address, starts as a draft and stays outside navigation until added.

## ED-07 · Undo and keyboard controls

One completed drag, field edit, group operation or template application creates one undo step. Autosave may preserve intermediate typing without splitting that step. Undo and redo restore the affected page, selection and dependent links and save the result as draft changes. A fresh edit clears redo. Navigation, zoom and preview stay outside history. Version restore covers prior sessions.

Use Ctrl or Cmd with Z, Shift+Z, D and S for undo, redo, duplicate and Save progress. Delete removes the selected object. Arrow keys nudge an unlocked freeform item by one design pixel, or ten with Shift. Offer Move earlier and Move later for flow. While editing text, text commands have priority. All actions have visible controls. Escape dismisses the innermost active operation first.

## ED-08 · Review and privacy

Preserve imported screenshots, reference links and inert notes privately. A dedicated panel for adding new references is optional. Draft Preview keeps controls and reference material outside the simulated site. Review also removes excluded drafts and shows what the tester can export. Test links, expansions and dialogs there. Exiting returns to the prior editing selection, scroll and zoom. Use **Download website ZIP** to export the reviewed design as a [ready-to-host ZIP](09-publishing-and-export.md). Saving the editable design and downloading the site remain separate actions. Saving, exporting and entering Preview never publish. See [layout](03-layout-and-responsiveness.md) and [interactions](05-interactions-and-motion.md).

## Acceptance walkthrough

1. Start from the writing template, create Work with a Projects section and link a Home button to it. Move Projects to Home, rename Writing to Blog, remove Blog, add Photos and link to its gallery. Verify all targets in Preview, undo the moves and redo them.
2. On a blank page, insert a heading and photo. Move the photo, undo and repeat the move with keyboard controls. Replace the photo and style the heading. Reopen after saving and verify all edits. Download the reviewed ZIP and verify the heading, photo and links on a static host. For an imported design with a private screenshot, verify the screenshot is absent from the archive.
3. Cancel an in-progress drag, attempt to drop a group inside itself and delete a locked child. None changes the document or consumes an undo step. Verify a second tester cannot open the first tester’s draft.

### T16 · Reorganizing a draft

An admitted creator selects a page in Pages. Design separates page name, navigation label and menu order from the page address and authoring order. Change address previews all affected paths, including descendants. A collision offers another slug. Top-level pages can become Home after inspecting the affected addresses. Home stays included and protected until reassigned. Duplicate page creates a detached draft with remapped self-links, independent records, retained references and fresh IDs. It stays outside navigation.

Selecting a section below its thumbnail focuses the section. Move to page appends it at the destination and updates button and inline targets. Resolve an anchor collision before moving. Delete previews dependent pages and links, including the option to cancel and reparent children through Change address. Choose a replacement for surviving links or explicitly remove them. Unfinished buttons remain visible for repair. A locked subtree prevents removal or movement. Cancel returns focus without a write. Undo restores the prior page, selection, navigation and destinations. Saved exports stay unchanged.

### T20 · Freeform controls

Select Freeform group in an owned design. The empty group stays in the section. With the group or a child selected, insert text, images, buttons, outlines or dividers. Move into group accepts existing static objects on the same page. Layers can select covered objects. A layer name stays private. A parent lock prevents child edits. Unlock the parent before changing its contents.

Position in group pixels using fields, or drag the selected handle. Arrow keys nudge by one, Shift by ten. Escape cancels an uncommitted drag. Front/back changes paint order only. Read earlier/later changes reading order. A copy gets a new ID and independent geometry. Preview ungroup lists the resulting order across sizes. Cancel preserves the group. Confirmation removes positions and one Undo restores them. Keep groups with private references or locked children until the creator resolves those dependencies. Verify with tests/browser/layers.mjs and tests/contracts/layers.test.ts in app.
