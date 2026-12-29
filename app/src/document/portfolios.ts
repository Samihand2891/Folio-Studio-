import type {StarterTemplate} from './catalog'
import {blank,parse,type Design,type DesignNode} from './schema'

type Theme=Design['site']['theme']
type Builder=ReturnType<typeof builder>

// All authored copy is a sample. Containers and routes are structure, so removing
// samples never strands an included button or silently adopts a fictional claim.
function builder(title:string,id:string,theme:Theme){
 const d=blank(title)
 d.site.starter={name:id,version:1}
 d.site.theme=theme
 const home=d.site.homeId
 function node(kind:DesignNode['kind'],text:string,extra:Partial<DesignNode>={}){
  const id=crypto.randomUUID()
  d.nodes[id]={id,kind,text,state:'sample',children:[],layout:{},...extra}
  return id
 }
 const txt=(text:string,extra:Partial<DesignNode>={})=>node('text',text,extra)
 const head=(text:string,size=42,level=2)=>node('heading',text,{headingLevel:level,style:{fontSize:size},phone:{fontSize:Math.min(size,34)}})
 function group(children:string[],mode:'stack'|'columns'|'grid'='stack',extra:Partial<DesignNode>={}){
  return node('group','',{state:'included',children,layout:{mode,gap:24,minWidth:240,columns:2},...extra})
 }
 function section(page:string,label:string,children:string[],extra:Partial<DesignNode>={}){
  const id=node('section',label,{state:'included',children,anchor:label.toLowerCase().replace(/[^a-z0-9]+/g,'-'),layout:{gap:24},phone:{gap:16},...extra})
  d.pages[page].sections.push(id)
  return id
 }
 function page(name:string,slug:string,menu=true){
  const id=crypto.randomUUID()
  d.pages[id]={id,name,slug,state:'included',sections:[]}
  d.site.pageIds.push(id)
  if(menu)d.site.navigation.push(id)
  return id
 }
 const link=(label:string,pageId:string,sectionId?:string)=>node('link',label,{link:{kind:'page',pageId,...sectionId?{sectionId}:{}}})
 const email=()=>node('link','Start a conversation',{link:{kind:'email',address:'hello@example.invalid'}})
 function project(title:string,body:string,destination:string){
  const id=crypto.randomUUID()
  d.records[id]={id,kind:'project',title,body,state:'sample'}
  return node('project','',{recordId:id,link:{kind:'page',pageId:destination}})
 }
 function art(color:string,height=180,shape:DesignNode['shape']='rectangle'){
  return node('shape','',{shape,decorative:true,style:{background:color,radius:shape==='circle'?200:4},layout:{height,width:shape==='circle'?height:640}})
 }
 const eyebrow=(text:string)=>txt(text,{style:{font:'mono',fontSize:13,bold:true,color:theme.accent}})
 function detail(name:string,slug:string,body:string,back=home){
  const id=page(name,slug,false)
  section(id,'Case study',[eyebrow('SAMPLE CASE STUDY'),head(name,52,1),txt(body),link('Back to selected work',back)])
  return id
 }
 const finish=()=>parse(d)
 return {d,home,node,txt,head,group,section,page,link,email,project,art,eyebrow,detail,finish}
}

const themes={
 editorial:{font:'serif',fontSize:19,color:'#292922',background:'#faf7ef',accent:'#80502c',spacing:24,readingWidth:1040,radius:2},
 terminal:{font:'mono',fontSize:16,color:'#e1e9e3',background:'#030605',accent:'#368467',spacing:18,readingWidth:920,radius:4},
 gallery:{font:'sans',fontSize:18,color:'#242428',background:'#f5f3f0',accent:'#594a69',spacing:24,readingWidth:1120,radius:0},
 lab:{font:'sans',fontSize:18,color:'#20313d',background:'#f3f7fa',accent:'#315f89',spacing:24,readingWidth:1000,radius:8},
 poster:{font:'sans',fontSize:19,color:'#201d28',background:'#f7eddf',accent:'#92372e',spacing:28,readingWidth:1100,radius:0},
 journal:{font:'serif',fontSize:20,color:'#303a31',background:'#f7f8ed',accent:'#47623d',spacing:24,readingWidth:760,radius:4},
 blueprint:{font:'sans',fontSize:17,color:'#e4e9ef',background:'#010305',accent:'#5279a4',spacing:24,readingWidth:1080,radius:0},
 practice:{font:'sans',fontSize:18,color:'#2d3433',background:'#f6f4f0',accent:'#476862',spacing:24,readingWidth:960,radius:16},
 atlas:{font:'sans',fontSize:18,color:'#302844',background:'#f5f0fa',accent:'#73528e',spacing:24,readingWidth:1080,radius:12}
} satisfies Record<string,Theme>

function editorial(b:Builder){
 const {home,head,txt,group,section,eyebrow,detail,project,link,page,email,art}=b
 const work=page('Selected work','work')
 const caseId=detail('A clearer city journey','city-journey','A fictional wayfinding study. The brief: help a first-time visitor choose a route. This sample separates the initial question, the design decision and what remains to test.',work)
 section(home,'Opening',[eyebrow('MIRA NORTH / PRODUCT DESIGN'),head('Clarity, in the everyday.',68,1),group([txt('I explore how small design decisions can make public services easier to understand.'),group([txt('Independent practice\nResearch · Interfaces · Systems'),link('Explore selected work',work)])],'columns')])
 section(home,'Lead project',[art('#d8d0b6',100),group([head('01 / A clearer city journey',32),project('A clearer city journey','A study in hierarchy, language and finding the next step.',caseId)],'columns')])
 section(work,'Selected work',[head('Work, with the thinking left in.',48,1),project('A clearer city journey','From a confusing first screen to one clear decision.',caseId),group([txt('02 / A quieter booking flow\nA fictional exploration of forms and reassurance.'),txt('03 / A useful waiting room\nAn exploratory service map, ready for critique.')],'columns'),link('Return to introduction',home)])
 section(caseId,'Process',[group([head('The question',26),txt('Which information matters before choosing a route?')],'columns'),head('The decision',26),txt('Place the next action beside the context it needs. Replace this example with your own evidence.')])
 section(home,'Contact',[head('Have a useful problem?',32),email()])
}
function terminal(b:Builder){
 const {home,section,eyebrow,head,txt,group,page,detail,project,link,email}=b
 const log=page('Build log','build-log')
 const c=detail('Small queue, clear behavior','queue-notes','A fictional local-first queue. This note documents retries, cancellation and the boundaries of the prototype.')
 section(home,'Identity',[eyebrow('ELI VALE / SOFTWARE ENGINEER'),head('Build small.\nMake it dependable.',48,1),txt('I work on developer tools and interfaces that make system behavior visible.')])
 section(home,'Project index',[eyebrow('SELECTED BUILDS / 01—03'),group([txt('01\nLOCAL-FIRST'),project('Small queue, clear behavior','Typed states, bounded retries, explicit recovery.',c)],'columns'),group([txt('02\nINTERFACE'),txt('An inspectable job runner\nA sample tool for reading events in context.')],'columns'),group([txt('03\nEXPERIMENT'),txt('A tiny document engine\nExploring stable IDs and reversible commands.')],'columns')])
 section(home,'Working notes',[group([link('Read the build log',log),email()],'columns')])
 section(log,'Build log',[eyebrow('NOTES FROM THE WORKBENCH'),head('Decisions worth keeping.',38,1),txt('2026-03-12 / Recovery before convenience\nA fictional note about keeping an interrupted operation understandable.'),txt('2026-02-07 / Names are part of the interface\nA fictional note about making errors actionable.'),link('Back to the index',home)])
}
function gallery(b:Builder){
 const {home,section,head,txt,group,art,eyebrow,page,detail,link,email}=b
 const about=page('About & enquiries','about')
 const series=detail('Between the last light','last-light','A fictional photographic sequence about the edges of an ordinary day. These editable color fields are composition studies, not photographs.')
 section(home,'Masthead',[group([head('NOOR\nFEN',64,1),group([eyebrow('PHOTOGRAPHY / SELECTED SERIES'),txt('Observations of quiet places and passing light.')])],'columns')])
 section(home,'Selected series',[group([group([art('#a9b6ba',260),link('01 / Between the last light',series),txt('A sequence / 2026')]),group([art('#c1b09b',170),head('02 / Rooms without names',24),txt('An unfinished study / Sample')]),group([art('#6f7c72',210),head('03 / Weather, held still',24),txt('Field observations / Sample')])],'grid',{layout:{mode:'grid',columns:3,minWidth:240,gap:32}})])
 section(series,'Sequence',[art('#c1b09b',220),group([art('#a9b6ba',160),art('#6f7c72',160)],'columns'),txt('Replace these editable studies with your own photographs and descriptions.')])
 section(about,'About',[head('Look a little longer.',48,1),txt('Noor Fen is a fictional photographer interested in the spaces between familiar places. Replace this introduction before sharing.'),email(),link('Return to the series',home)])
}
function lab(b:Builder){
 const {home,section,head,eyebrow,txt,group,page,detail,link,email}=b
 const research=page('Research','research')
 const study=detail('Reading a changing shoreline','shoreline-study','A fictional field study asking how people describe changing coastal paths. Methods and findings below are placeholders, not published research.',research)
 section(home,'Research profile',[eyebrow('DR. ADA REED / RESEARCH & TEACHING'),head('Understanding how people read a changing place.',52,1),group([txt('A fictional interdisciplinary researcher working across place, public information and everyday decision-making.'),group([eyebrow('CURRENT QUESTIONS'),txt('What do people notice?\nWhat do maps leave out?\nHow can uncertainty be visible?')])],'columns')])
 section(home,'Research pathways',[group([group([head('Research',28),txt('Questions, methods and working papers.'),link('Explore the studies',research)]),group([head('Teaching',28),txt('A sample seminar on observation, evidence and communicating uncertainty.'),email()])],'columns')])
 section(research,'Research index',[head('Questions in progress',44,1),group([eyebrow('01 / FIELD METHODS'),link('Reading a changing shoreline',study),txt('Working study · Sample\nInterviews, field notes and a map critique.')],'columns'),group([eyebrow('02 / COMMUNICATION'),txt('When a legend is not enough'),txt('Research proposal · Sample\nTesting explanations of uncertainty.')],'columns')])
 section(study,'Study notes',[group([group([head('Method',24),txt('A sample protocol: walk, observe, annotate, compare.')]),group([head('Limitations',24),txt('No actual participants or findings are represented in this starter.')])],'columns')])
}
function poster(b:Builder){
 const {home,section,head,txt,group,art,eyebrow,page,detail,project,email}=b
 const info=page('Studio notes','studio-notes')
 const c=detail('Common ground','common-ground','A fictional visual identity for a neighborhood gathering. The composition explores a bold typographic voice and a restrained set of shapes.')
 section(home,'Statement',[eyebrow('SOL MARCH / ART DIRECTION & LETTERFORMS'),head('Good ideas\nmake room.',88,1),group([txt('Independent graphic practice for people bringing something worthwhile into the world.'),email()],'columns')])
 section(home,'Featured identity',[group([art('#b55642',160,'circle'),group([head('COMMON\nGROUND',54),project('Common ground','Identity, print and a place to gather. A fictional self-initiated brief.',c)])],'columns')])
 section(home,'Edition notes',[group([eyebrow('SMALL EDITIONS / 2026'),txt('Posters, book covers and little typographic experiments. All sample content.')],'columns')])
 section(info,'Practice',[head('Start with an idea.\nGive it a voice.',54,1),group([group([head('01 / Discover',25),txt('Find the language and the audience.')]),group([head('02 / Compose',25),txt('Test a small set of distinctive directions.')]),group([head('03 / Refine',25),txt('Make a system that holds together.')])],'grid',{layout:{mode:'grid',columns:3,minWidth:200,gap:24}}),email()])
 section(c,'Visual system',[group([art('#b55642',180),art('#d5bb8e',180,'circle')],'columns'),txt('Original editable geometry. Replace it with your own work or keep it as an adopted study.')])
}
function journal(b:Builder){
 const {home,d,section,head,txt,eyebrow,page,link,email}=b
 const notes=page('Field notes','field-notes')
 const entry=page('The path after rain','the-path-after-rain',false)
 d.pages[entry].parentId=notes
 d.pages[entry].entryDate='2026-04-18'
 d.pages[entry].state='sample'
 section(home,'Letter',[eyebrow('LENA WREN / ESSAYS & FIELD NOTES'),head('A notebook for\nthe almost missed.',54,1),txt('I write about paths, ordinary rituals and the details that change when we slow down.'),txt('This is a fictional writer’s introduction. Replace or explicitly adopt the samples before sharing.'),link('Open the field notes',notes)])
 section(home,'A thought to carry',[txt('Attention begins where a familiar route becomes a question.',{textFormat:'quote',style:{italic:true,fontSize:26}}),email()])
 section(notes,'Notes',[head('Field notes',44,1),txt('Short observations, arranged by date. Sample entries stay out of the website until explicitly included.')])
 section(entry,'Notebook entry',[txt('The path after rain holds a different kind of map. A shallow pool marks the bend; a line of leaves shows where the water went. I took no shortcut today.'),head('A small practice',26),txt('Return to a familiar place. Describe one thing you have never written down.'),link('Back to field notes',notes)])
}
function blueprint(b:Builder){
 const {home,section,head,txt,group,art,eyebrow,page,detail,link,email}=b
 const projects=page('Project register','projects')
 const c=detail('A room for the seasons','season-room','A fictional spatial proposal. A compact shelter studies shade, threshold and a flexible place to sit.',projects)
 section(home,'Practice identity',[group([group([eyebrow('ORIN FIELD / SPATIAL DESIGN'),head('Space for\nordinary life.',58,1),txt('Models, drawings and proposals for a more generous everyday environment.')]),group([art('#708496',220),txt('STUDY 01 / THRESHOLD\nEditable massing study · Sample',{style:{font:'mono',fontSize:13}})])],'columns')])
 section(home,'Project register',[head('Selected proposals',30),group([eyebrow('01 / SMALL STRUCTURE'),link('A room for the seasons',c),txt('Concept study / Sample')],'columns'),group([eyebrow('02 / PUBLIC SPACE'),txt('The long bench'),txt('Material study / Sample')],'columns'),link('Open the project register',projects)])
 section(projects,'Register',[head('Drawings & proposals',46,1),link('01 / A room for the seasons',c),txt('02 / The long bench — a sample material exploration\n03 / An open doorway — a sample threshold study'),email()])
 section(c,'Project information',[group([group([head('Brief',26),txt('Make a place that can change through the year.')]),group([head('Materials',26),txt('Timber, shade and replaceable details. No constructed project is claimed.')])],'columns'),art('#708496',130)])
}
function practice(b:Builder){
 const {home,section,head,txt,group,eyebrow,page,detail,link,email}=b
 const approach=page('Approach','approach')
 const c=detail('From scattered notes to shared direction','shared-direction','A fictional facilitation engagement. The sample demonstrates a concise context, approach and reflection without inventing client endorsements.')
 section(home,'Introduction',[eyebrow('NIA LARK / INDEPENDENT STRATEGY'),head('Make the next\ndecision clearer.',58,1),txt('I help small teams turn an open-ended question into a useful, shared direction.'),email()])
 section(home,'Ways to work',[group([group([head('Find the question',26),txt('A focused discovery session to frame what matters.')]),group([head('Map the options',26),txt('A practical workshop to compare paths forward.')]),group([head('Choose a direction',26),txt('A short strategy note with the next decision made visible.')])],'grid',{layout:{mode:'grid',columns:3,minWidth:220,gap:28}})])
 section(home,'In practice',[group([head('A small example',30),group([txt('Scattered notes → Shared direction\nA fictional facilitation case.'),link('Read the engagement note',c)])],'columns'),link('How we would work together',approach)])
 section(approach,'Approach',[head('A useful conversation\nbegins with context.',46,1),txt('Bring a question, the people affected and what you already know. We can decide together whether a workshop, a written brief or more discovery is the useful next step.'),head('Before we begin',26),txt('What decision needs making?\nWho needs to be involved?\nWhat constraints should we protect?',{textFormat:'bullet-list'}),email()])
}
function atlas(b:Builder){
 const {home,section,head,txt,group,eyebrow,art,page,detail,link,email}=b
 const experiments=page('Experiments','experiments')
 const c=detail('A tiny observatory','tiny-observatory','A fictional interactive exhibit concept combining data, lettering and a physical object. This template provides ordinary detail links; it does not simulate an interactive installation.',experiments)
 section(home,'Identity',[eyebrow('REMI ASH / CREATIVE TECHNOLOGIST'),head('A little code.\nA little curiosity.',62,1)])
 section(home,'Practice map',[group([group([art('#b7a1c8',120,'circle'),head('Build',30),txt('Prototypes that make an idea tangible.'),link('A tiny observatory',c)]),group([head('Observe',30),txt('Notes on objects, tools and how people use them.'),art('#d5c4a0',90)]),group([head('Play',30),txt('Small experiments in shape and interaction.'),link('Browse experiments',experiments)])],'grid',{layout:{mode:'grid',columns:3,minWidth:220,gap:28}})])
 section(home,'About the practice',[group([head('Across disciplines,\nalways hands-on.',32),group([txt('A fictional independent maker exploring the space between design, software and physical things.'),email()])],'columns')])
 section(experiments,'Experiment shelf',[head('Small things,\nworth trying.',46,1),group([group([eyebrow('01 / EXHIBIT'),link('A tiny observatory',c)]),group([eyebrow('02 / TYPE'),txt('Letters from a grid\nSample lettering study')]),group([eyebrow('03 / OBJECT'),txt('A switch with a story\nSample physical interface')])],'columns'),link('Back to the practice map',home)])
}

const definitions:[string,string,string,string,keyof typeof themes,(b:Builder)=>void][]=[
 ['editorial-designer','Editorial Designer','Design','A spacious lead case study, a selected-work index and process notes.','editorial',editorial],
 ['engineering-index','Engineering Index','Engineering','A compact numbered build index with a separate technical log.','terminal',terminal],
 ['quiet-photographer','Quiet Photographer','Photography','An asymmetric series grid, sequence page and enquiries.','gallery',gallery],
 ['research-practice','Research Practice','Research','A question-led profile, research register and methods page.','lab',lab],
 ['graphic-statement','Graphic Statement','Art & Illustration','An oversized typographic statement and editable identity studies.','poster',poster],
 ['field-journal','Field Journal','Writing','A letter-like introduction, dated notebook and nested essay.','journal',journal],
 ['spatial-register','Spatial Register','Architecture','A split practice introduction, project register and material brief.','blueprint',blueprint],
 ['independent-consultant','Independent Consultant','Consulting','Three services, an engagement note and a working approach.','practice',practice],
 ['creative-atlas','Creative Atlas','Multidisciplinary','A three-part practice map and a shelf of experiments.','atlas',atlas]
]
export const portfolioTemplates:StarterTemplate[]=definitions.map(([id,name,category,description,theme,compose])=>({
 id,name,category,description,version:1,
 create(title){const b=builder(title,id,themes[theme]);compose(b);return b.finish()}
}))
