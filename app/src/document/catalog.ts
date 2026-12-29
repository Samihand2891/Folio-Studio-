import {parse,type Design} from './schema'
import {writingStarter} from './writing'
import {portfolioTemplates} from './portfolios'

export interface StarterTemplate {
  id: string
  name: string
  category: string
  description: string
  version: number
  create: (title: string) => Design
}

// Validate bundled definitions without constructing every design on page load.
export function defineCatalog(entries: readonly StarterTemplate[]): readonly StarterTemplate[] {
  const ids = new Set(['blank'])
  return entries.map(entry => {
    if (ids.has(entry.id)) throw Error('Duplicate or reserved template ID: ' + entry.id)
    ids.add(entry.id)
    if (!entry.name.trim() || !entry.category.trim() || !entry.description.trim()) {
      throw Error('Missing catalog details for ' + entry.id)
    }
    return {
      ...entry,
      create(title: string) {
        const design = parse(entry.create(title))
        const source = design.site.starter
        if (source?.name !== entry.id || source.version !== entry.version || design.site.title !== title) {
          throw Error('Template identity or title mismatch: ' + entry.id)
        }
        if (Object.keys(design.private).length || Object.keys(design.assets).length) {
          throw Error('Bundled templates require an empty private and workspace media collection.')
        }
        return design
      }
    }
  })
}

export const starterTemplates = defineCatalog([
  {
    id: 'writing', name: 'Writing', category: 'Writing', version: 1,
    description: 'An introduction, a dated index and a sample article.',
    create: writingStarter
  },
  ...portfolioTemplates
])
