# Original portfolio collection · T42

Research and implementation: 29 December 2026. This is a collection of hand-authored document factories, not evidence of website generation. Public pages were inspected through web search and fetched page content. Structural observations below are supported by that content; animation, exact pixels and interactions on those sites were not browser-tested.

## Sources and extracted lessons

| Public personal portfolio / practice | Inspected URL | Observed organization | Lesson used in Folio |
| --- | --- | --- | --- |
| Brittany Chiang · frontend engineer | https://brittanychiang.com/ | Role and introduction precede experience, selected projects and writing. Project descriptions supply context rather than a bare link list. | Engineering Index uses a compact numbered build register with a separate log and one project detail route. No biography, employment, social account or project was reused. |
| Tania Rascia · engineer and writer | https://www.taniarascia.com/ | Blog, projects, shelves and about are distinct destinations. The introduction explains the site's scope before lists of material. | Field Journal separates a brief personal opening from a dated writing index; Engineering Index separates build notes from projects. No theme controls or remote services were copied. |
| Maggie Appleton · designer and anthropologist | https://maggieappleton.com/ | Essays, notes and patterns are named as different kinds of material, with their purpose explained. | Research Practice leads with questions and distinguishes a research register from method and limitation notes. Creative Atlas separates ways of working rather than flattening everything into one gallery. |
| Peter Hessler · nonfiction writer | https://www.peterhessler.net/ | A sustained author introduction connects books to their themes and context. Individual titles lead to further material. | Field Journal uses a readable, narrow letter-like opening and a nested essay. All prose and identity are original fictional examples. |
| Stephen Williams · photographer and creative developer | https://stephenwilli.com/ and https://stephenwilli.com/web-portfolio/ | Photography series are grouped separately from web work; the web portfolio explains services before a project list. | Quiet Photographer organizes work into named series and a sequence page. Independent Consultant explains three ways of working before linking to an engagement note. Photographs and client names were not downloaded or reused. |
| Alejandro Finy · visual designer, developer and illustrator | https://www.alejandrofiny.com/portfolio-alejandro-finy.html | The case study distinguishes client, role, brief, insight, solution, tools and results. | Editorial Designer and Spatial Register give the detail page a question, decision, method/material and reflection structure. The composition, typography and sample project are original. |
| Ivan Balasi · web and media practitioner | https://ivanbalasi.com/index.html | Web, design, photography and video are separate routes/sections. Featured work leads to more complete collections, with scope described beside each discipline. | Creative Atlas uses three distinct practice columns and a linked experiment shelf; Editorial Designer has a selected-work index beyond the lead project. No metrics or real professional claims were adopted. |
| Rockey Scrivo · editor, developer and photographer | https://rockeyscrivo.com/ | About, services, websites, video and photography have explicit labels; individual visual projects carry location/date context. | Quiet Photographer gives every series a title and context; Independent Consultant makes the contact action adjacent to its service explanation. No embedded video, external assets or third-party client claims are included. |

The Jessica Walsh URL redirected to the agency site https://andwalsh.com/. Its project-first index was inspected as supplementary practice evidence only, not counted as a personal portfolio. Graphic Statement uses an original typographic opening and editable identity study; it does not reproduce that agency's projects, branding or visual system. Attempts to fetch Alex Soth, Jessica Hische and Sarah Drasner pages failed, so they supplied no design evidence.

These are generic public professional portfolios discovered and inspected for this task. Earlier founder references remain historical context only. Editor.png, PPT.png and Work.png were inspected to confirm editable hierarchy and meaningful detail/return patterns; their personal data was not transferred.

## Collection and distinctions

| ID · version 1 | Intended profession | Original structure | Pages |
| --- | --- | --- | --- |
| editorial-designer | Product designer | Large serif opening, split introduction, one featured project, independent work index and two-column process | Home, Selected work, case study |
| engineering-index | Software engineer | Monospace identity, numbered two-column project rows and chronological log | Home, Build log, technical note |
| quiet-photographer | Photographer | Split masthead, three series with varied frame ratios, sequence pairing and separate enquiries | Home, About & enquiries, sequence |
| research-practice | Researcher / educator | Question-led introduction, research/teaching pathways, three-part study rows and method/limitations | Home, Research, study |
| graphic-statement | Graphic designer / illustrator | Oversized stacked typography, circular color study, identity feature and three-step practice | Home, Studio notes, identity case |
| field-journal | Essayist | Narrow personal letter, quote, dated child-page index and nested essay | Home, Field notes, sample entry |
| spatial-register | Architect / spatial designer | Split introduction and massing study, numbered project register and material brief | Home, Project register, proposal |
| independent-consultant | Consultant | Intro and contact, three service columns, engagement note and separate approach | Home, Approach, engagement |
| creative-atlas | Multidisciplinary maker | Three-part practice map, mixed text/geometry order, experiment shelf and exhibit concept | Home, Experiments, concept |

Different palettes accompany different trees; palette changes alone are not the distinction. Built-in system serif, sans and monospace fonts require no font fetch. Shape studies are decorative ordinary editable nodes, clearly described as studies rather than missing or simulated photography. Owners can replace them using existing image insertion. No workspace asset, reference photo, downloaded code, credentials, external embed or private owner material is bundled.

## Actor, adoption and recovery contract

An admitted creator previews one catalog entry and explicitly chooses to create a separate design through T43. Each factory accepts the exact chosen title and returns a valid v2 document with `site.starter.name` equal to the catalog ID and version 1. Every call allocates fresh page, node and record IDs. No existing document is read or altered; starter updates cannot modify instantiated designs.

Containers and route shells are included structure. Every authored leaf, contact destination, decorative study and work record begins as `sample`; the dated journal child is also a sample page. Draft preview can display these examples. Review excludes them until the creator explicitly adopts them with the existing inclusion controls. Editing a sample alone does not adopt it. Ordinary internal links, project title links, navigation and the journal's generated entry/return links use stable page IDs. Sample contact is `hello@example.invalid`, never a real person's address.

Preview cancellation does not create a project. The creation endpoint and T43 own authenticated creation, capacity errors, retry receipts and UI recovery. Factories perform no storage or network operations. A malformed factory result is rejected by the schema/catalog wrapper before it becomes a valid design. No import, upgrade, overwrite, deployment or live publication is performed here.

All layouts use the supported responsive flow/grid renderer, flexible track minimums and source reading order. No fixed page height or absolute-position hero is used. Heading phone sizes are explicit, capped at 34px, with body sizes 16–20px. Grids wrap into a single track when their minimums do not fit. Decorative art shrinks within the available track. The same tree and static renderer serve draft preview and adopted visitor output.

## Acceptance and evidence

- `tests/contracts/portfolios.test.ts`: all nine factories parse; exact title/provenance; unique IDs across calls; independent edits; nine distinct structural trees; supported nodes; sample-only authored leaves and records; no assets/private fields; no blocking projected issues; all adopted pages reachable; every generated relative file destination exists; no remote or root-relative resource paths.
- `tests/browser/portfolios.ts`: generates adopted synthetic static files into a temporary directory and opens them with Chromium, network and JavaScript disabled. Checks all 27 pages at 320, 390, 767, 768, 1023, 1024 and 1440; checks meaningful headings, no horizontal overflow and local link destinations; exercises a main link and browser Back per design. Temporary files are removed. No Worker, fixture account or server restart is needed for this document/static-renderer check.
- Screenshots: `evidence/t42-{template-id}-{390,1440}.png`, eighteen home-page captures. They show adopted synthetic content for inspection, not automatic adoption in saved creator documents.
- `npm test`: 32 contract tests passed. `npm run typecheck`: 117 files, zero errors/warnings/hints. Offline Chromium passed 189 page/width checks; eighteen screenshots and a main-link/browser-Back journey per design. Final evidence is recorded in state.md.

Scope is the M1 catalog addition authorized by the owner, independent of M2 hosting and B15 generation. T41 owns registry/schema contracts and HTTP integration; T43 owns catalog UI creation and edit journeys. Formal evaluation, other browser engines, real browser zoom, staging, user testing and production hosting are not established by this evidence. Root owns coordinated specification/history updates for this collection.
