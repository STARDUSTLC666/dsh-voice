import test from 'node:test'
import assert from 'node:assert/strict'
import { splitTextIntoChunks } from '../lib/tts-text.js'

test('speech chunks keep prices, times and version numbers intact when they fit', () => {
  for (const [text, literal] of [
    ['Version 1.2.3 is out. See more.', '1.2.3'],
    ['Cost: 1,234.56 dollars today.', '1,234.56'],
    ['下午 14:30 开始，地点为上海。', '14:30'],
    ['3.1415926 × 2=6.2831852，数值有误差。', '3.1415926'],
    ['Open docs.example.com before lunch.', 'docs.example.com'],
  ]) {
    const chunks = splitTextIntoChunks(text, 16)
    assert.ok(chunks.some(chunk => chunk.includes(literal)), JSON.stringify(chunks))
    assert.ok(chunks.every(chunk => chunk.length <= 16 && chunk.isWellFormed()))
    assert.equal(chunks.join('').replaceAll(' ', ''), text.replaceAll(' ', ''))
  }
})

test('speech chunks preserve existing punctuation spacing instead of guessing from the alphabet', () => {
  assert.equal(splitTextIntoChunks('A,B. 更多。' + '长'.repeat(24), 12)[0], 'A,B. 更多。')
  assert.equal(splitTextIntoChunks('你好！ Hello. ' + '长'.repeat(24), 12)[0], '你好！ Hello.')
  assert.equal(splitTextIntoChunks('A:B,C, more text here', 8)[0], 'A:B,C,')
})
