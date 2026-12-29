import { useEffect, useRef, useState } from 'react'
import { request, type Project, type Summary } from './api'
import type { Design } from '../document'
import './thumbnail.css'

type Line = { kind: string, text?: string, color?: string, background?: string, image?: string }

// Build a small, inert sketch. Don't cache full private heads in the workspace.
function sketch(d: Design) {
  const lines: Line[] = []
  const visit = (id: string) => {
    const n = d.nodes[id]
    if (!n || n.layout.hidden || lines.length >= 7) return
    if (n.kind === 'group' || n.kind === 'section') {
      n.children.forEach(visit)
      return
    }
    const text = n.recordId ? d.records[n.recordId]?.title : n.text
    const image = n.assetId && d.assets[n.assetId]?.purpose === 'display' ? n.assetId : undefined
    if (text || image || n.kind === 'shape') {
      lines.push({kind:n.kind, text:text?.slice(0,120), color:n.style?.color, background:n.style?.background, image})
    }
  }
  const home = d.pages[d.site.homeId]
  home.sections.forEach(visit)
  return {lines, theme:d.site.theme}
}

export function Thumbnail({ project }: { project: Summary }) {
  const target = useRef<HTMLSpanElement>(null)
  const [preview, setPreview] = useState<ReturnType<typeof sketch> | null | undefined>()
  useEffect(() => {
    const controller = new AbortController()
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      request<Project>('projects/' + project.projectId, {signal:controller.signal})
        .then(head => {
          if (controller.signal.aborted) return
          setPreview(head.projectId === project.projectId && head.revisionId === project.revisionId
            ? sketch(head.document) : null)
        })
        .catch(() => { if (!controller.signal.aborted) setPreview(null) })
    })
    observer.observe(target.current!)
    return () => { observer.disconnect(); controller.abort() }
  }, [project.projectId, project.revisionId])
  return <span ref={target} className="cover" aria-hidden="true">
    {preview ? <span className="paper saved-paper" style={{color:preview.theme.color, background:preview.theme.background}}>
      {preview.lines.map((line, i) =>
        line.image ? <img key={i} src={'/api/assets/'+line.image} alt="" loading="lazy" onError={e=>e.currentTarget.hidden=true}/> :
        <span key={i} className={'sketch-'+line.kind} style={{color:line.color, background:line.background}}>{line.text}</span>
      )}
    </span> : <span className="paper" data-fallback={preview===null}>{project.title.slice(0,1).toUpperCase()}</span>}
  </span>
}
