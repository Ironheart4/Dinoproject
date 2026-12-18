import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'

const STORAGE_KEY = 'dinoproject.visitTrail'
const MAX_ITEMS = 8

const PAGE_LABEL_KEYS: Record<string, string> = {
  '/': 'breadcrumb.welcome',
  '/home': 'breadcrumb.home',
  '/encyclopedia': 'breadcrumb.encyclopedia',
  '/dino-world': 'breadcrumb.dinoWorld',
  '/timeline': 'breadcrumb.timeline',
  '/quiz': 'breadcrumb.quiz',
  '/battle': 'breadcrumb.battle',
  '/forum': 'breadcrumb.forum',
  '/about': 'breadcrumb.aboutUs',
  '/support': 'breadcrumb.supportUs',
  '/support/success': 'breadcrumb.supportConfirmation',
  '/login': 'breadcrumb.login',
  '/dashboard': 'breadcrumb.dashboard',
  '/settings': 'breadcrumb.settings',
  '/privacy': 'breadcrumb.privacyPolicy',
  '/privacy-dashboard': 'nav.privacyData',
  '/terms': 'nav.terms',
  '/paia': 'nav.paiaManual',
  '/forgot-password': 'auth.pageTitleForgot',
  '/update-password': 'auth.pageTitleUpdate',
}

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function titleCase(value: string): string {
  return value
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getLabel(path: string, t: TFunction): string {
  const labelKey = PAGE_LABEL_KEYS[path]
  if (labelKey) return t(labelKey)

  const dinoMatch = path.match(/^\/dino\/([^/]+)$/)
  if (dinoMatch) return t('breadcrumb.dinosaur', { id: safeDecode(dinoMatch[1]) })

  const categoryMatch = path.match(/^\/forum\/category\/([^/]+)$/)
  if (categoryMatch) {
    return t('breadcrumb.forumCategory', { name: titleCase(safeDecode(categoryMatch[1])) })
  }

  const postMatch = path.match(/^\/forum\/post\/([^/]+)$/)
  if (postMatch) return t('breadcrumb.forumPost', { id: safeDecode(postMatch[1]) })

  const quizMatch = path.match(/^\/quiz\/([^/]+)$/)
  if (quizMatch) return t('breadcrumb.quizShort')

  const lastSegment = path.split('/').filter(Boolean).pop()
  return lastSegment ? titleCase(safeDecode(lastSegment)) : t('breadcrumb.home')
}

function normalizeTrail(trail: string[]): string[] {
  const recent = trail.filter(path => path !== '/').slice(-(MAX_ITEMS - 1))
  return ['/', ...recent]
}

function readTrail(): string[] {
  if (typeof window === 'undefined') return ['/']

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return ['/']
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return ['/']
    return normalizeTrail(parsed.filter((item): item is string => typeof item === 'string'))
  } catch {
    return ['/']
  }
}

function writeTrail(trail: string[]): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trail))
  } catch {}
}

export default function VisitedBreadcrumbs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const currentPath = normalizePath(pathname)
  const [trail, setTrail] = useState<string[]>(() => {
    const saved = readTrail()
    if (saved[saved.length - 1] === currentPath) return saved
    return normalizeTrail([...saved, currentPath])
  })

  useEffect(() => {
    setTrail(previous => {
      if (previous[previous.length - 1] === currentPath) return previous
      return normalizeTrail([...previous, currentPath])
    })
  }, [currentPath])

  useEffect(() => {
    writeTrail(trail)
  }, [trail])

  const visibleTrail =
    trail[trail.length - 1] === currentPath
      ? trail
      : normalizeTrail([...trail, currentPath])

  const rewindTrail = (index: number) => {
    const next = normalizeTrail(visibleTrail.slice(0, index + 1))
    setTrail(next)
    writeTrail(next)
  }

  return (
    <nav aria-label={t('breadcrumb.pagesVisited')} className="mb-4 sm:mb-5">
      <ol className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs text-gray-400 sm:gap-2 sm:text-sm">
        {visibleTrail.map((path, index) => {
          const isCurrent = index === visibleTrail.length - 1
          return (
            <li key={`${path}-${index}`} className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {index > 0 && (
                <span className="font-medium text-gray-600" aria-hidden="true">
                  &gt;
                </span>
              )}
              {isCurrent ? (
                <span aria-current="page" className="font-medium text-green-400">
                  {getLabel(path, t)}
                </span>
              ) : (
                <Link
                  to={path}
                  onClick={() => rewindTrail(index)}
                  className="transition-colors hover:text-green-400"
                >
                  {getLabel(path, t)}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
