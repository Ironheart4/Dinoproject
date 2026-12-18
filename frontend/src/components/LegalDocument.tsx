import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUp,
  ExternalLink,
  List,
  Search,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type LegalSection = {
  id: string
  title: string
  content: ReactNode
  /** Plain text used by the section search. */
  searchText?: string
}

export type LegalRelatedLink = {
  to: string
  label: string
  description: string
}

type LegalDocumentProps = {
  title: string
  subtitle: string
  icon: LucideIcon
  version: string
  lastUpdated: string
  /** Shows the publication-review badge. Defaults to true for documents with open placeholders. */
  reviewRequired?: boolean
  intro: ReactNode
  sections: LegalSection[]
  relatedLinks?: LegalRelatedLink[]
}

/**
 * Reusable legal-document layout with a sticky table of contents and section
 * search. Shared by the Privacy Policy, Terms and PAIA pages so the documents
 * stay visually consistent and navigable on mobile.
 */
export default function LegalDocument({
  title,
  subtitle,
  icon: Icon,
  version,
  lastUpdated,
  reviewRequired = true,
  intro,
  sections,
  relatedLinks = [],
}: LegalDocumentProps) {
  const [query, setQuery] = useState('')

  const filteredSections = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return sections
    return sections.filter((section) => {
      const haystack = `${section.title} ${section.searchText ?? ''}`.toLowerCase()
      return haystack.includes(term)
    })
  }, [query, sections])

  return (
    <div id="top" className="max-w-6xl mx-auto scroll-mt-24">
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <Link to="/home" className="text-gray-400 hover:text-green-400 transition-colors">
          Home
        </Link>
        <span className="text-gray-600" aria-hidden="true">/</span>
        <span className="text-gray-300">{title}</span>
      </div>

      <header className="rounded-2xl border border-gray-700 bg-gradient-to-br from-gray-800 to-gray-900 p-5 sm:p-8 mb-6">
        <div className="flex items-start gap-4">
          <span className="hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-green-500/15 text-green-400">
            <Icon size={30} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-green-400 mb-2">
              DinoProject privacy resources
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display text-white">
              {title}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-gray-300 max-w-3xl">{subtitle}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-gray-600 bg-gray-800 px-3 py-1 text-gray-300">
                Version {version}
              </span>
              <span className="rounded-full border border-gray-600 bg-gray-800 px-3 py-1 text-gray-300">
                Last updated {lastUpdated}
              </span>
              {reviewRequired && (
                <span className="rounded-full border border-amber-700/60 bg-amber-900/20 px-3 py-1 text-amber-300">
                  Owner review required before publication
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_18rem] gap-6">
        <div className="order-2 lg:order-1 min-w-0">
          <div className="rounded-xl border border-gray-700 bg-gray-800/50 p-5 sm:p-6 mb-6 legal-prose">
            {intro}
          </div>

          <div className="mb-4">
            <label htmlFor="legal-search" className="block text-sm font-medium text-gray-300 mb-2">
              Search this document
            </label>
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                aria-hidden="true"
              />
              <input
                id="legal-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search sections, rights, providers…"
                className="w-full rounded-lg border border-gray-600 bg-gray-800 py-3 pl-10 pr-10 text-white placeholder-gray-500 focus:border-green-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-white"
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-400" aria-live="polite">
              {query
                ? `${filteredSections.length} of ${sections.length} sections match “${query}”.`
                : `${sections.length} sections. Use the list on the right to jump to a section.`}
            </p>
          </div>

          {filteredSections.length === 0 ? (
            <div className="rounded-xl border border-gray-700 bg-gray-800/60 p-6 text-center">
              <p className="text-gray-300">No sections match your search.</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-3 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSections.map((section, index) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-xl border border-gray-700 bg-gray-800/50 p-5 sm:p-6"
                  aria-labelledby={`${section.id}-heading`}
                >
                  <h2
                    id={`${section.id}-heading`}
                    className="text-lg sm:text-xl font-bold text-white mb-3 flex items-start gap-2"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-500/15 text-xs font-bold text-green-400">
                      {index + 1}
                    </span>
                    {section.title}
                  </h2>
                  <div className="legal-prose text-sm sm:text-base text-gray-300">
                    {section.content}
                  </div>
                </section>
              ))}
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <a
              href="#top"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-600 bg-gray-800 px-4 py-2 text-sm text-gray-300 hover:border-green-500 hover:text-green-400"
            >
              <ArrowUp size={16} aria-hidden="true" /> Back to top
            </a>
          </div>
        </div>

        <aside className="order-1 lg:order-2 space-y-4">
          <details className="lg:hidden rounded-xl border border-gray-700 bg-gray-800/70 p-4" open>
            <summary className="flex cursor-pointer items-center gap-2 font-semibold text-white">
              <List size={18} className="text-green-400" aria-hidden="true" /> On this page
            </summary>
            <nav aria-label="Document sections" className="mt-3">
              <ol className="space-y-1 text-sm">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="flex gap-2 rounded px-2 py-1.5 text-gray-300 hover:bg-gray-700/60 hover:text-green-400"
                    >
                      <span className="text-gray-500">{index + 1}.</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </details>

          <nav
            aria-label="Document sections"
            className="hidden lg:block sticky top-24 rounded-xl border border-gray-700 bg-gray-800/70 p-4"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
              <List size={16} className="text-green-400" aria-hidden="true" /> On this page
            </p>
            <ol className="space-y-1 text-sm max-h-[65vh] overflow-y-auto pr-1">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex gap-2 rounded px-2 py-1.5 text-gray-300 hover:bg-gray-700/60 hover:text-green-400"
                  >
                    <span className="text-gray-500">{index + 1}.</span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {relatedLinks.length > 0 && (
            <div className="rounded-xl border border-gray-700 bg-gray-800/70 p-4">
              <p className="text-sm font-semibold text-white mb-2">Related documents</p>
              <ul className="space-y-2 text-sm">
                {relatedLinks.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="group block rounded-lg border border-gray-700 p-3 hover:border-green-600/60">
                      <span className="flex items-center gap-1 font-medium text-green-400 group-hover:text-green-300">
                        {link.label}
                        <ExternalLink size={13} aria-hidden="true" />
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-400">{link.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

/** Clearly marks information the owner must verify instead of inventing it. */
export function LegalPlaceholder({ children }: { children: ReactNode }) {
  return (
    <span className="rounded border border-amber-600/50 bg-amber-900/20 px-1.5 py-0.5 font-mono text-[0.85em] text-amber-300">
      {children}
    </span>
  )
}

export function LegalCallout({
  title,
  children,
  tone = 'info',
}: {
  title: string
  children: ReactNode
  tone?: 'info' | 'warning'
}) {
  const styles =
    tone === 'warning'
      ? 'border-amber-700/60 bg-amber-900/20 text-amber-100'
      : 'border-green-700/50 bg-green-900/20 text-green-100'
  return (
    <div className={`rounded-lg border p-4 my-4 ${styles}`}>
      <p className="flex items-center gap-2 font-semibold text-white mb-1">
        {tone === 'warning' && <AlertTriangle size={17} aria-hidden="true" />}
        {title}
      </p>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  )
}
