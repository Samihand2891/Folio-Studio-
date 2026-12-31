# 03 · Layout and responsiveness

**Confirmed.** Ordinary content moves out of the way when text grows. The creator can deliberately overlap elements inside a freeform group and adjust that group for a phone. On a phone, keep the composition when it fits readably and otherwise stack it automatically until manually arranged. Preview includes desktop and phone. These rules apply to the downloadable website ZIP in the beta and to Folio hosting in the next milestone.

**Inherited from the [handoff](../context.md).** Use reusable sections, responsive adjustments, a shared preview and public renderer, and an explicit conversion preview for the founder's original 960 px design.

**Proposed defaults.** Sizes, inheritance and details of the fit check are recommendations. D15 sets the boundary between confirmed breakage and design warnings. The tablet preset and separate tablet editing controls are optional. Responsive rendering at intermediate widths remains essential.

## LAY-01 · Viewports

Use the available width of the visitor viewport in CSS pixels, independent of the editor panels and canvas zoom. Presets select examples within a range. Drag the viewport edge or enter a width to test intermediate sizes. Display the actual width and active size class.

| Size | Width | Preview preset | Starting behavior |
| --- | --- | --- | --- |
| Desktop | 1024 and up | 1440 | Base layout with a fluid content area and an editable maximum width |
| Tablet | 768 to below 1024 | 768 | Adapt columns to the available space |
| Phone | Below 768 | 390 | Stack narrow rows and simplify dense groups |

A desktop browser edits desktop and phone layouts and can offer separate tablet controls. With no tablet controls, intermediate sizes use automatic layout. The downloaded site responds continuously to width changes. Opening a property panel or choosing Fit only changes the editor view.

## LAY-02 · Shared content and local layout edits

Keep one tree with stable IDs. Desktop, Tablet and Phone represent the same placement. Copying a block creates a separate placement as described in [CMP-02](04-components-and-templates.md). Text, links, alternative text, record bindings, inserted or deleted nodes, and structural moves apply at every size. Show **All sizes** beside these operations, including when the creator is working on Phone.

For layout controls, show the active scope before editing. Base values apply to all sizes. Tablet and Phone each resolve the base, then their own automatic layout, then explicit overrides for that size. Tablet edits never overwrite Phone edits. A Phone edit to spacing, column count, alignment, type size, crop, or group arrangement leaves Desktop unchanged. Show a marker next to overridden values. **Reset for this size** removes the selected override and recomputes from the current base.

Changing a parent layout can invalidate child positions. Preview affected sizes before committing, preserve compatible overrides, list discarded properties and provide one-step undo. Never retain an orphan override attached to a different element after deletion or import.

## LAY-03 · Flow by default

- Sections follow page order. Sections can have full-width backgrounds and independently constrained inner content. Stacks position children vertically. Rows place children side by side. Grids repeat equal tracks. Use plain controls for gap, padding, alignment, width and column count.
- Height grows with content. Long words and URLs wrap without forcing horizontal page scrolling. Let chips wrap. Reserve image space using its aspect ratio. A missing image leaves an accessible fallback with the same frame.
- Treat a chosen column count as a maximum. At each width, use the largest count whose minimum card widths and intervening gaps fit the container. Fall back to one fluid column. For example, two cards with 280 px minimum widths and a 24 px gap require 584 px inside the padding. At 583 px they stack.
- Keep source order when a row or grid wraps. An expanded post, delayed image, font change or longer translation moves later sections automatically. A page has no fixed bottom edge. Never shrink the entire desktop page to fit a narrow screen.

## LAY-04 · Deliberate overlaps

A freeform group occupies one slot in flow. Its children use positions relative to the group, independent of page scroll and editor zoom. Keep an authored reference width, child rectangles, layer order and a separate reading order. Provide **Arrange**, **Stack** and **Auto** for narrower layouts.

1. **Auto** attempts the authored composition within the available width. Scale geometric positions and decorative shapes proportionally. Let text wrap at its resolved type size and preserve usable controls. Recalculate the group height from its lowest visible child. Following sections move with the group.
2. Keep the composition when meaningful text stays readable, no action loses its hit area, and meaningful content fits horizontally. Decorative outlines may intersect one another or pass behind a portrait. Flag text covered by an opaque image, overlapping controls, clipped labels and uncertain measurements. A bounding box around a transparent circle alone does not establish a collision.
3. If fit is uncertain or fails, Auto switches to a stack in reading order. Retain the portrait, labels, links and meaningful images. Omit purely decorative geometry from this fallback. Show the actual result and the reason in the editor. Re-evaluate on resize, font or image load and content changes. Use the stack as the safe initial rendering when measurements are unavailable.
4. **Stack** keeps this arrangement deliberately. **Arrange** lets the creator position children for the selected size. Initialize from the displayed result. Preserve custom placements through later edits and flag new collisions with links to the affected objects. Offer **Use automatic layout** as a reversible choice. A custom arrangement may extend vertically, never past the page horizontally.

Expanding articles and collection lists stay in flow by default. Explain why a live list cannot be dropped inside an overlapping illustration. Offer to place it immediately before or after the group.

## LAY-05 · Review and conversion

Use one component renderer and the same layout rules in editing, Preview and the self-hostable website. Reuse it when direct publication arrives. Editing adds selection and handles outside content measurements. The private Review screen renders the publishable content of the selected revision. Draft-only entries and private references must leave no space in that view.

Show each issue with page, size, object and a suggested repair. Block when clipping or horizontal overflow hides essential content or makes a control unreachable. Flag other page-wide overflow for repair. Treat suspected decorative overlap as a warning. Recheck after changes. A downloaded site keeps its exported layout. A directly hosted site uses its reviewed release until the creator switches releases.

For a v1 import, preserve the untouched source and show its original 960 px placement alongside a proposed conversion. Offer ordinary flow for rows, sections and lists. Mark intentional or ambiguous overlapping regions for review as freeform groups. Show desktop and narrow results, unmatched items and missing assets before applying. Cancellation leaves the original available. See [data and sync](08-data-and-sync.md).

## Acceptance cases

| Case | Expected observation |
| --- | --- |
| Grow a heading from one line to four beside a portrait, both in flow | The text wraps and the section grows. The following button remains visible and usable. |
| Draw four overlapping circles around a portrait with four editable labels | A readable arrangement survives resizing. When the labels collide, Auto shows the portrait and all labels in reading order. Custom phone placement changes only Phone. |
| Set the base gap to 24 and Phone to 12, then change the base to 32 | Desktop shows 32 and Phone 12. An optional Tablet override of 16 stays at 16. Resetting Phone restores 32 or the current automatic value when applicable. |
| Open a page containing a slow image and a long link | Following content reflows after loading. For the founder's inline article, collapse restores list context. No horizontal page scrolling occurs. |
| Preview at 320, 390, 767, 768, 1023, 1024 and 1440, then test real browser resizing and 200% zoom | Text remains reachable, width changes preserve content, and visitor navigation, focus order and link targets work at every size. |
| Compare a reviewed revision with the self-hosted site and, when enabled, its directly published result at identical widths with the same fonts and assets | Line breaks, media frames, visible sections and interaction targets agree. No editor overlays or private content appear. |

### M1 implementation · T18

An authenticated editor moves an unlocked object using its grip or **Move to**. The top and bottom 23% of a target take priority over side edges. Each side occupies 26% of the central band. The center opens a choice without writing. A nested vertical drop targets the nearest stack, while horizontal drops reuse a row or create one with a 240 px minimum track. Row spacing inherits the site gap unless overridden. At smaller sizes, tracks wrap in reading order. Zoom scales display and padding together. The pointer is measured against the visible object rectangle.

Moving keeps each ID, attached link, notes and image bytes. One accepted command updates both explicit child orders and the page selection. An invalid, locked, cyclic or cancelled move writes nothing. Test in Chromium via `node tests/browser/flow.mjs` at 50% and confirm a single undo restores order. The contract checks a nested cycle, explicit orders, exported isolation and relative placement.

### M1 implementation · T19

Choose a section or row in Layers, select Grid in Design and set a maximum of 1–8 columns, minimum card width of 96–960 px and a gap. The initial grid uses three tracks at most and a 280 px minimum. Source order survives wrapping. Each image reserves its authored aspect ratio before decoding, including when a remote request stalls.

An unlocked image offers a proportional frame editor. Disable Keep proportions to change the ratio. Choose Fit whole image or Fill frame, rectangular or circular mask and a focal point (0–100% on each axis). Apply frame commits one reversible command. A circle uses the shorter side, leaving the outer frame and caption intact. Out-of-range inputs cannot be applied. The display asset and original are unchanged. Test the actual exported 584 and 583 px track widths and compare dimensions at 390 px in Review and an offline ZIP with `node tests/browser/gallery.mjs`.

### Local M1 implementation · T21

Use Phone layout in the desktop toolbar to edit a 390 px sheet. Select a freeform group in Layers and choose Auto, Stack or Arrange. Auto measures meaningful child frames, ignoring shapes, after layout, resize, media and font loads. It conservatively stacks intersecting or overflowing frames in reading order. The script-free visitor fallback also stacks. Arrange starts with the visible rectangles and retains earlier phone edits. Inspect the highlighted warning if a later edit causes a collision. Stack and Auto retain custom values for reuse.

Phone fields store optional geometry, font size, gap and crop independently of the base. A dot marks an explicit numeric value. Reset for this size clears overrides on the selected object. Content remains shared. Test seven widths, a late media load, reset and a saved offline download with app/tests/browser/phone.mjs and gallery.mjs. CSS zoom is a local approximation of browser zoom.

### M1 implementation · T24

Review measures every included page using the shared visitor renderer at 320, 390, 767, 768, 1023, 1024 and 1440 CSS pixels. Wait for fonts and allow two seconds for image decoding; intrinsic frames reserve delayed media space. Hidden sections and children do not shift attribution to a neighboring object. Block verified overflow clipped by an explicit hidden/clip frame, an empty or zero-area action, or an essential heading/action fully covered by a higher solid CSS face. Partial intersections and image coverage with unknown transparency remain warnings. Decorative outlines never prove a blocking collision. These conservative checks do not certify external destinations or every possible glyph overlap.

An issue records its page, node, severity and first failing width. Fix selects that object on the corresponding Phone or Desktop editing surface. The author repairs it and returns to Review for a new cloud candidate and measurement. A failed scan offers Retry layout checks and keeps website preparation unavailable; editing and private recovery remain possible. The checks are private browser evidence and never enter visitor files.

### T22a · Project card width

An included project’s image can be wider than the space available on a phone or in a grid column. In the shared renderer the article uses one flexible column with a zero minimum. Constrain its image to that column, keep the intended aspect ratio, crop and focal point and wrap long names and prose within the card. Never hide horizontal overflow to disguise a clipped image. The saved dimensions and media remain unchanged. Test three 860 px images and a 148-character unbroken title at all seven widths with [work-fit.ts](../app/tests/browser/work-fit.ts).

### T22c · Missing thumbnail fallback

When a creator sets both image dimensions, reserve that aspect ratio in the shared photo renderer even if the browser substitutes a broken image. Keep the alternative description available to assistive technology. An image without an authored ratio keeps its normal sizing. Captions and project text wrap separately. A broken resource in a hosted copy must not push later rows over one another. This fallback does not waive checks for missing display files during Review. Restoring the original file must recover the ordinary crop and position without a saved design change.
