import type { Language } from './preferences'

interface MapStyleLayer extends Record<string, unknown> {
  layout?: Record<string, unknown>
}

interface MapStyle extends Record<string, unknown> {
  layers: MapStyleLayer[]
}

const LANGUAGE_NAME_FALLBACKS: Partial<Record<Language, string[]>> = {
  'zh-CN': ['name:zh-CN', 'name:zh-Hans', 'name:zh'],
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isMapStyleLayer(value: unknown): value is MapStyleLayer {
  return isRecord(value) && (value.layout === undefined || isRecord(value.layout))
}

function isMapStyle(value: unknown): value is MapStyle {
  return isRecord(value) && Array.isArray(value.layers) && value.layers.every(isMapStyleLayer)
}

function referencesNameField(value: unknown): boolean {
  if (Array.isArray(value)) {
    if (
      value[0] === 'get' &&
      typeof value[1] === 'string' &&
      (value[1] === 'name' || value[1].startsWith('name:'))
    ) {
      return true
    }

    return value.some(referencesNameField)
  }

  return typeof value === 'string' && /\{name(?::[^}]+)?\}/.test(value)
}

export function localizeMapStyle(style: unknown, language: Language): MapStyle {
  if (!isMapStyle(style)) {
    throw new TypeError('Map style must contain a layers array')
  }

  return {
    ...style,
    layers: style.layers.map((layer) => {
      if (
        layer.type !== 'symbol' ||
        !layer.layout ||
        !referencesNameField(layer.layout['text-field'])
      ) {
        return layer
      }

      const localizedFields = LANGUAGE_NAME_FALLBACKS[language] ?? [`name:${language}`]
      return {
        ...layer,
        layout: {
          ...layer.layout,
          'text-field': [
            'coalesce',
            ...localizedFields.map((field) => ['get', field]),
            ['get', 'name:latin'],
            ['get', 'name'],
          ],
        },
      }
    }),
  }
}
