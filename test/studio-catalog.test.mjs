import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { VOICES, VOICE_PERSONAS } from '../lib/voices.js'

const panel = readFileSync(new URL('../templates/panels/catalog.js', import.meta.url), 'utf8')
const { filterStudioCatalog, studioSelection } = runInNewContext(panel + '\n;({ filterStudioCatalog, studioSelection })')
const defaults = { builtins: VOICES, voices: VOICES, personas: VOICE_PERSONAS, gender: '*', tag: '*', query: '' }
const filter = input => filterStudioCatalog({ ...defaults, ...input })

test('news, gender and scene filters work on personas as well as individual voices', () => {
  const news = filter({ query: '新闻' })
  assert(news.voices.some(v => v.id === 'zh-CN-YunyangNeural'))
  assert(news.personas.some(p => p.id === 'news-briefing'))
  assert(!news.personas.some(p => p.id === 'late-night-radio'))
  assert.equal(filter({ query: '新闻', gender: 'Female' }).personas.some(p => p.id === 'news-briefing'), false)
  assert.equal(filter({ query: '  YUNYANG   电台 ', tag: 'night' }).personas[0].id, 'late-night-radio')
  assert.equal(filter({ query: 'no-such-voice' }).voices.length, 0)
  assert.equal(filter({ query: 'no-such-voice' }).personas.length, 0)
  assert.equal(filter({}).voices.length, VOICES.length)
  assert.equal(filter({}).personas.length, VOICE_PERSONAS.length)
})

test('an online catalog keeps the language and tags of known voices and retains offline personas', () => {
  const voice = { id: 'zh-CN-XiaoxiaoNeural', locale: 'zh-CN', gender: 'Female' }
  const result = filter({ voices: [voice], query: '晓晓', tag: 'warm' })
  assert.equal(result.voices[0].id, voice.id)
  assert.equal(filter({ voices: [voice], tag: 'night', gender: 'Male' }).personas[0].id, 'late-night-radio')
  assert(result.tags.includes('story'))
  assert(!Object.hasOwn(voice, 'tags'))
})

test('studio uses persona prosody and keeps explicit alias values and user defaults', () => {
  const settings = { personas: VOICE_PERSONAS, customVoices: [{ name: 'radio', persona: 'late-night-radio', rate: '+2%' }],
    ttsRate: '+8%', ttsPitch: '+7Hz' }
  const radio = studioSelection('late-night-radio', settings)
  assert.equal(radio.rate, '-10%')
  assert.equal(radio.pitch, '-4Hz')
  assert.equal(studioSelection('radio', settings).rate, '+2%')
  assert.equal(studioSelection('radio', settings).pitch, '-4Hz')
  assert.equal(studioSelection('zh-CN-XiaoxiaoNeural', settings).rate, '+8%')
  assert.equal(studioSelection('zh-CN-XiaoxiaoNeural', settings).pitch, '+7Hz')
})
