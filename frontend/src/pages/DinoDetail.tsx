
// DinoDetail.tsx — Dinosaur detail page
// Responsibilities:
// - Displays dinosaur metadata, images, video, 3D model (gated by premium or favorites), and roar audio
// - Manages favorites and checks subscription status to control gated content
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { fetchDino } from '../lib/api'
import DinoViewer from '../components/DinoViewer'
import { resolveDinosaurModelUrl } from '../lib/dinosaurModels'
import DinoSound from '../components/DinoSound'
import { useAuth } from '../lib/auth'
import { useDocumentTitle } from '../lib/useDocumentTitle' 
import { usePreferences } from '../lib/PreferencesProvider'
import { formatLength, formatWeight } from '../lib/measurements'
import {
  Heart, Lock, Calendar, Globe, Ruler, Scale, Home as HomeIcon,
  PenTool, Microscope, BookOpen, Image, Video, Loader2, AlertTriangle, BookMarked, ExternalLink
} from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function DinoDetail() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const { preferences } = usePreferences()
  const locale = i18n.resolvedLanguage || i18n.language
  const { user, token } = useAuth()
  const [dino, setDino] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<'notFound' | null>(null)
  const [activeImage, setActiveImage] = useState(0)
  const [isFavorited, setIsFavorited] = useState(false)
  const [favoriteLoading, setFavoriteLoading] = useState(false)
  const [favoriteError, setFavoriteError] = useState<string | null>(null)
  const [isPremiumOrDonor, setIsPremiumOrDonor] = useState(false)

  // Dynamic page title
  useDocumentTitle(dino ? t('dinoDetail.pageTitle', { name: dino.name }) : t('dinoDetail.loadingTitle'));

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setError(null)
    fetchDino(parseInt(id))
      .then(setDino)
      .catch(err => {
        console.error('Failed to fetch dino:', err)
        setError('notFound')
      })
      .finally(() => setLoading(false))
  }, [id])

  // Check user subscription status
  useEffect(() => {
    if (!token) {
      setIsPremiumOrDonor(false)
      return
    }
    fetch(`${API}/api/subscription`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        const hasPremiumAccess = data && 
          (data.plan === 'premium' || data.plan === 'donor') && 
          data.status === 'active'
        setIsPremiumOrDonor(hasPremiumAccess)
      })
      .catch(() => setIsPremiumOrDonor(false))
  }, [token])

  // Check if dinosaur is favorited
  useEffect(() => {
    if (!user || !token || !id) return
    fetch(`${API}/api/favorites/check/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setIsFavorited(data.isFavorited))
      .catch(() => {})
  }, [user, token, id])

  // Track recently viewed dinosaurs
  useEffect(() => {
    if (!dino) return
    try {
      const recentlyViewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]')
      // Remove if already exists, then add to front
      const filtered = recentlyViewed.filter((d: any) => d.id !== dino.id)
      const updated = [
        { id: dino.id, name: dino.name, imageUrl: dino.imageUrl, period: dino.period },
        ...filtered
      ].slice(0, 12) // Keep last 12 viewed
      localStorage.setItem('recentlyViewed', JSON.stringify(updated))
    } catch (err) {
      console.error('Failed to track recently viewed:', err)
    }
  }, [dino])

  const toggleFavorite = async () => {
    if (!token || !id) return
    setFavoriteLoading(true)
    setFavoriteError(null)
    try {
      if (isFavorited) {
        await fetch(`${API}/api/favorites/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        })
        setIsFavorited(false)
      } else {
        const res = await fetch(`${API}/api/favorites`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ dinosaurId: parseInt(id) })
        })
        const data = await res.json()
        if (!res.ok) {
          if (data.limitReached) {
            setFavoriteError(t('dinoDetail.favoriteLimit'))
          } else {
            setFavoriteError(data.error || t('dinoDetail.favoriteAddFailed'))
          }
          return
        }
        setIsFavorited(true)
      }
    } catch (err) {
      console.error('Failed to toggle favorite:', err)
      setFavoriteError(t('dinoDetail.favoriteUpdateFailed'))
    } finally {
      setFavoriteLoading(false)
    }
  }

  // Can view 3D model if: premium/donor OR favorited (free users can view their favorites in 3D)
  const canView3DModel = isPremiumOrDonor || isFavorited

  const getDietLabel = (diet: string | null | undefined) => {
    switch (diet?.toLowerCase()) {
      case 'carnivorous':
        return t('diets.carnivorous')
      case 'herbivorous':
        return t('diets.herbivorous')
      case 'omnivorous':
        return t('diets.omnivorous')
      default:
        return diet || t('diets.unknown')
    }
  }

  const lengthLabel = dino
    ? formatLength(dino.lengthMeters, preferences.units, locale) || t('dinoDetail.unknown')
    : t('dinoDetail.unknown')
  const weightLabel = dino
    ? formatWeight(dino.weightKg, preferences.units, locale) || t('dinoDetail.unknown')
    : t('dinoDetail.unknown')

  // Collect available images
  const images = dino ? [
    dino.imageUrl1, dino.imageUrl2, dino.imageUrl3, dino.imageUrl4, dino.imageUrl5
  ].filter(url => url && url !== 'DEV_PENDING') : []

  return (
    <div className="max-w-6xl mx-auto">
      <Link to="/encyclopedia" className="inline-flex items-center gap-2 text-green-400 hover:text-green-300 mb-6 group">
        <span className="group-hover:-translate-x-1 transition-transform">←</span> {t('dinoDetail.back')}
      </Link>

      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500/30 text-red-300 rounded-xl mb-6 flex items-center gap-3">
          <AlertTriangle size={20} />
          {t('dinoDetail.notFound')}
        </div>
      )}
      
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 size={48} className="animate-spin text-green-400 mx-auto mb-4" />
            <p className="text-gray-400">{t('dinoDetail.loading')}</p>
          </div>
        </div>
      )}

      {dino && (
        <div className="space-y-8">
          {/* Header */}
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white">{dino.name}</h1>
              <p className="text-lg sm:text-xl text-gray-400 italic">{dino.species}</p>
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              {/* Like Button - Only for logged-in users */}
              {user && (
                <button
                  onClick={toggleFavorite}
                  disabled={favoriteLoading}
                  className={`p-2 rounded-full transition-all duration-200 ${
                    isFavorited 
                      ? 'bg-red-500 text-white hover:bg-red-600' 
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-red-400'
                  } ${favoriteLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title={isFavorited ? t('dinoDetail.removeFavorite') : t('dinoDetail.addFavorite')}
                >
                  {favoriteLoading ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <Heart size={20} className={isFavorited ? 'fill-current' : ''} />
                  )}
                </button>
              )}
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                dino.diet === 'carnivorous' ? 'bg-red-900 text-red-300' :
                dino.diet === 'herbivorous' ? 'bg-green-900 text-green-300' :
                'bg-yellow-900 text-yellow-300'
              }`}>
                {getDietLabel(dino.diet)}
              </span>
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-900 text-blue-300">
                {dino.type || t('dinoDetail.unknown')}
              </span>
            </div>
          </div>

          {/* Favorite Error Alert */}
          {favoriteError && (
            <div className="p-4 bg-yellow-900/50 border border-yellow-600 text-yellow-300 rounded-lg flex items-center justify-between">
              <span className="flex items-center gap-2"><AlertTriangle size={18} /> {favoriteError}</span>
              <Link 
                to="/support" 
                className="ml-4 px-4 py-1.5 bg-pink-500 hover:bg-pink-600 text-white font-medium rounded-lg transition"
              >
                {t('dinoDetail.supportUs')}
              </Link>
            </div>
          )}

          {/* 3D Viewer - Large and prominent */}
          <div className="bg-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-semibold text-white mb-4">{t('dinoDetail.threeDModel')}</h2>
            {canView3DModel ? (
              <div className="h-[350px] sm:h-[450px] md:h-[500px] lg:h-[600px] xl:h-[650px]">
                <DinoViewer url={resolveDinosaurModelUrl(dino)} height="100%" />
              </div>
            ) : (
              <div className="h-[350px] sm:h-[450px] md:h-[500px] lg:h-[600px] xl:h-[650px] flex flex-col items-center justify-center bg-gray-900 rounded-lg border-2 border-dashed border-gray-600 p-4">
                <Lock size={48} className="text-gray-500 mb-3 sm:mb-4" />
                <h3 className="text-lg sm:text-xl font-bold text-white mb-2 text-center">{t('dinoDetail.lockedTitle')}</h3>
                <p className="text-gray-400 text-center max-w-md mb-4 text-sm sm:text-base px-4">
                  {user ? t('dinoDetail.lockedLoggedIn') : t('dinoDetail.lockedGuest')}
                </p>
                <div className="flex gap-3">
                  {user ? (
                    <>
                      <button
                        onClick={toggleFavorite}
                        disabled={favoriteLoading}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition flex items-center gap-2"
                      >
                        <Heart size={16} /> {t('dinoDetail.addToFavorites')}
                      </button>
                      <Link 
                        to="/support"
                        className="px-4 py-2 bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white rounded-lg transition flex items-center gap-2"
                      >
                        <Heart size={16} /> {t('dinoDetail.supportUs')}
                      </Link>
                    </>
                  ) : (
                    <Link 
                      to="/login"
                      className="px-4 py-2 bg-primary hover:bg-green-600 text-white rounded-lg transition"
                    >
                      {t('dinoDetail.logIn')}
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Audio Player */}
          <DinoSound src={dino.roarSound} label={t('dinoDetail.roarSound', { name: dino.name })} />

          {/* Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 mb-1 flex items-center gap-1"><Calendar size={14} /> {t('dinoDetail.period')}</h3>
              <p className="text-white font-medium">{dino.period || t('dinoDetail.unknown')}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 mb-1 flex items-center gap-1"><Globe size={14} /> {t('dinoDetail.livedIn')}</h3>
              <p className="text-white font-medium">{dino.livedIn || t('dinoDetail.unknown')}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 mb-1 flex items-center gap-1"><Ruler size={14} /> {t('dinoDetail.length')}</h3>
              <p className="text-white font-medium">{lengthLabel}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 mb-1 flex items-center gap-1"><Scale size={14} /> {t('dinoDetail.weight')}</h3>
              <p className="text-white font-medium">{weightLabel}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 mb-1 flex items-center gap-1"><HomeIcon size={14} /> {t('dinoDetail.habitat')}</h3>
              <p className="text-white font-medium">{dino.habitat || t('dinoDetail.unknown')}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 mb-1 flex items-center gap-1"><PenTool size={14} /> {t('dinoDetail.namedBy')}</h3>
              <p className="text-white font-medium text-sm">{dino.namedBy || t('dinoDetail.unknown')}</p>
            </div>
          </div>

          {/* Taxonomy */}
          {dino.taxonomy && (
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 mb-2 flex items-center gap-1"><Microscope size={14} /> {t('dinoDetail.taxonomy')}</h3>
              <p className="text-white font-mono text-sm">{dino.taxonomy}</p>
            </div>
          )}

          {/* Description */}
          {dino.description && (
            <div className="bg-gray-800 rounded-lg p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-semibold text-white mb-3 flex items-center gap-2"><BookOpen size={20} /> {t('dinoDetail.about', { name: dino.name })}</h2>
              <p className="text-gray-300 leading-relaxed text-sm sm:text-base">{dino.description}</p>
            </div>
          )}

          {/* Image Gallery */}
          {images.length > 0 && (
            <div className="bg-gray-800 rounded-lg p-4">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><Image size={20} /> {t('dinoDetail.gallery')}</h2>
              <div className="mb-4">
                <img
                  src={images[activeImage]}
                  alt={t('dinoDetail.imageAlt', { name: dino.name, number: activeImage + 1 })}
                  loading="lazy"
                  className="w-full max-h-96 object-contain rounded-lg bg-gray-900"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://via.placeholder.com/600x400?text=Image+Not+Available';
                  }}
                  referrerPolicy="no-referrer"
                  crossOrigin="anonymous"
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition ${
                      activeImage === idx ? 'border-green-500' : 'border-transparent hover:border-gray-500'
                    }`}
                  >
                    <img 
                      src={img} 
                      alt={t('dinoDetail.thumbnailAlt', { number: idx + 1 })}
                      loading="lazy"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://via.placeholder.com/80x80?text=N/A';
                      }}
                      referrerPolicy="no-referrer"
                      crossOrigin="anonymous"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Video Embed */}
          {dino.videoUrl && dino.videoUrl !== 'DEV_PENDING' && (
            <div className="bg-gray-800 rounded-lg p-4">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><Video size={20} /> {t('dinoDetail.video')}</h2>
              <div className="aspect-video rounded-lg overflow-hidden">
                <iframe
                  src={dino.videoUrl}
                  title={t('dinoDetail.videoTitle', { name: dino.name })}
                  className="w-full h-full"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {/* Wikipedia Reference */}
          {dino.wikipedia && (
            <div className="bg-gray-800 rounded-lg p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <BookMarked size={20} /> {t('dinoDetail.learnMore')}
              </h2>
              <p className="text-gray-300 text-sm sm:text-base mb-4">
                {t('dinoDetail.wikiText', { name: dino.name })}
              </p>
              <a
                href={dino.wikipedia}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('dinoDetail.wikiAria', { name: dino.name })}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                <BookMarked size={18} />
                <span>{t('dinoDetail.viewWiki')}</span>
                <ExternalLink size={16} className="ml-1" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
