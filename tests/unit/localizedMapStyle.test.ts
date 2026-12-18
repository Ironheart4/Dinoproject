import { describe, expect, it } from 'vitest'
import { localizeMapStyle } from '../../frontend/src/lib/localizedMapStyle'

describe('localizeMapStyle', () => {
  it('uses the requested language and Latin/name fallbacks for name labels', () => {
    const style = {
      version: 8,
      layers: [
        {
          id: 'country-label',
          type: 'symbol',
          layout: { 'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']] },
        },
      ],
    }

    expect(localizeMapStyle(style, 'en').layers[0].layout?.['text-field']).toEqual([
      'coalesce',
      ['get', 'name:en'],
      ['get', 'name:latin'],
      ['get', 'name'],
    ])
    expect(localizeMapStyle(style, 'fr').layers[0].layout?.['text-field']).toEqual([
      'coalesce',
      ['get', 'name:fr'],
      ['get', 'name:latin'],
      ['get', 'name'],
    ])
    expect(style.layers[0].layout['text-field']).toEqual([
      'coalesce',
      ['get', 'name:latin'],
      ['get', 'name'],
    ])
  })

  it('tries Simplified Chinese tile-name variants before Latin fallbacks', () => {
    const style = {
      version: 8,
      layers: [
        {
          id: 'country-label',
          type: 'symbol',
          layout: { 'text-field': ['get', 'name:latin'] },
        },
      ],
    }

    expect(localizeMapStyle(style, 'zh-CN').layers[0].layout?.['text-field']).toEqual([
      'coalesce',
      ['get', 'name:zh-CN'],
      ['get', 'name:zh-Hans'],
      ['get', 'name:zh'],
      ['get', 'name:latin'],
      ['get', 'name'],
    ])
  })

  it('leaves non-name labels and non-symbol layers unchanged', () => {
    const referenceLabel = {
      id: 'road-shield',
      type: 'symbol',
      layout: { 'text-field': ['get', 'ref'] },
    }
    const fillLayer = { id: 'land', type: 'fill', paint: { 'fill-color': '#fff' } }
    const style = { version: 8, layers: [referenceLabel, fillLayer] }

    const localized = localizeMapStyle(style, 'de')

    expect(localized.layers[0]).toEqual(referenceLabel)
    expect(localized.layers[1]).toEqual(fillLayer)
  })

  it('rejects invalid style data instead of silently omitting the map', () => {
    expect(() => localizeMapStyle({ version: 8 }, 'en')).toThrow(
      'Map style must contain a layers array',
    )
  })
})
