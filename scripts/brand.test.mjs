import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import test from 'node:test'
import { inflateSync } from 'node:zlib'

const pngSize = (bytes) => {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
}

// Decode the 8-bit RGB/RGBA PNGs at the published-file seam, without a test dependency.
async function pngPixels(file) {
  const bytes = await readFile(file)
  const [width, height] = pngSize(bytes)
  const channels = bytes[25] === 6 ? 4 : 3
  assert.equal(bytes[24], 8)
  assert.ok([2, 6].includes(bytes[25]))
  assert.equal(bytes[28], 0, 'non-interlaced PNG')
  const chunks = []
  for (let offset = 8; offset < bytes.length;) {
    const length = bytes.readUInt32BE(offset)
    if (bytes.toString('ascii', offset + 4, offset + 8) === 'IDAT') chunks.push(bytes.subarray(offset + 8, offset + 8 + length))
    offset += length + 12
  }
  const raw = inflateSync(Buffer.concat(chunks))
  const stride = width * channels
  const data = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const index = y * stride + x
      const left = x >= channels ? data[index - channels] : 0
      const above = y ? data[index - stride] : 0
      const corner = y && x >= channels ? data[index - stride - channels] : 0
      const estimate = left + above - corner
      const distances = [Math.abs(estimate - left), Math.abs(estimate - above), Math.abs(estimate - corner)]
      const paeth = distances[0] <= distances[1] && distances[0] <= distances[2] ? left : distances[1] <= distances[2] ? above : corner
      const predictors = [0, left, above, Math.floor((left + above) / 2), paeth]
      assert.ok(filter <= 4)
      data[index] = (raw[y * (stride + 1) + x + 1] + predictors[filter]) & 255
    }
  }
  return { width, height, channels, data }
}

test('production publishes the approved wordmark and separate JD icon size set', async () => {
  const files = await readdir('public')
  for (const name of ['logo-white.png', 'logo-black.png', 'favicon.png', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png']) {
    assert.ok(files.includes(name), `missing production asset: ${name}`)
  }
  const [width, height] = pngSize(await readFile('public/logo-white.png'))
  assert.ok(width / height > 4.6 && width / height < 4.7, 'preserve the supplied white letterforms, excluding their unwanted dark halo')
  assert.deepEqual(pngSize(await readFile('public/logo-black.png')), [width, height])
  for (const size of [16, 32, 48]) {
    assert.deepEqual(pngSize(await readFile(`public/favicon-${size}x${size}.png`)), [size, size])
  }
  assert.deepEqual(pngSize(await readFile('public/apple-touch-icon.png')), [180, 180])
  assert.deepEqual(pngSize(await readFile('public/og-image.png')), [1200, 630])
  const icon = await readFile('public/favicon.ico')
  assert.equal(icon.readUInt16LE(2), 1, 'real ICO signature')
  const count = icon.readUInt16LE(4)
  const sizes = Array.from({ length: count }, (_, index) => icon[6 + index * 16] || 256)
  for (const size of [16, 32, 48]) assert.ok(sizes.includes(size), `ICO missing ${size}px image`)
  for (let index = 0; index < count; index++) {
    const offset = icon.readUInt32LE(6 + index * 16 + 12)
    const length = icon.readUInt32LE(6 + index * 16 + 8)
    assert.ok(offset >= 6 + count * 16 && offset + length <= icon.length, 'valid embedded image bounds')
  }
})

test('HTML declares the JD favicon set and Apple icon without conflicting legacy branding', async () => {
  const html = await readFile('index.html', 'utf8')
  assert.match(html, /rel="icon"[^>]*href="\/favicon.ico"/)
  for (const size of [16, 32, 48]) {
    assert.match(html, new RegExp(`rel="icon"[^>]*sizes="${size}x${size}"[^>]*href="/favicon-${size}x${size}.png"`))
  }
  assert.match(html, /rel="apple-touch-icon"[^>]*sizes="180x180"[^>]*href="\/apple-touch-icon.png"/)
  assert.doesNotMatch(html, /jedv-mark|manifest|data:image/)
  assert.match(html, /property="og:image:alt" content="[^"]*JEDV/)
})

test('initial HTML discovers both essential local font weights before the application renders', async () => {
  const html = await readFile('index.html', 'utf8')
  const preloads = html.match(/<link[^>]+rel="preload"[^>]*>/g) ?? []
  assert.equal(preloads.length, 2)
  for (const weight of [400, 500]) {
    assert.ok(preloads.some((link) => link.includes(`latin-${weight}-normal.woff2`) && link.includes('as="font"') && link.includes('crossorigin')), `${weight} font must be discovered early with matching CORS mode`)
  }
})

test('transparent wordmarks use pure monochrome and preserve the supplied letterform silhouette', async () => {
  const white = await pngPixels('public/logo-white.png')
  const black = await pngPixels('public/logo-black.png')
  const source = await pngPixels('design-exploration/brand/originals/JEDV Futuristic Monochrome Logo.png')
  let intersection = 0
  let union = 0
  let transparent = 0
  let solid = 0
  for (let y = 0; y < white.height; y++) {
    for (let x = 0; x < white.width; x++) {
      const i = (y * white.width + x) * 4
      assert.deepEqual([...white.data.subarray(i, i + 3)], [255, 255, 255])
      assert.deepEqual([...black.data.subarray(i, i + 3)], [0, 0, 0])
      assert.equal(white.data[i + 3], black.data[i + 3], 'variants share precisely the same alpha geometry')
      if (white.data[i + 3] === 0) transparent++
      if (white.data[i + 3] === 255) solid++
      const original = ((y + 217) * source.width + x + 448) * 4
      const reference = source.data[original] >= 180 && source.data[original + 3] >= 128
      const exported = white.data[i + 3] >= 128
      if (reference && exported) intersection++
      if (reference || exported) union++
    }
  }
  assert.ok(transparent > 100_000 && solid > 150_000, 'true transparent gaps and solid white/black strokes')
  assert.ok(intersection / union > 0.995, `source silhouette overlap: ${intersection / union}`)
})

test('JD favicons are neutral, high contrast and centered at every published size', async () => {
  for (const name of ['favicon.png', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png']) {
    const image = await pngPixels(`public/${name}`)
    let left = image.width, right = 0, top = image.height, bottom = 0, bright = 0
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const i = (y * image.width + x) * image.channels
        assert.equal(image.data[i], image.data[i + 1])
        assert.equal(image.data[i], image.data[i + 2], 'no accent colours')
        if (image.data[i] > 127) {
          left = Math.min(left, x); right = Math.max(right, x)
          top = Math.min(top, y); bottom = Math.max(bottom, y)
          bright++
        }
      }
    }
    assert.deepEqual([...image.data.subarray(0, 3)], [0, 0, 0], 'opaque black contrast tile')
    assert.ok(bright > 12 && left > 0 && top > 0)
    assert.ok(Math.abs(left - (image.width - 1 - right)) <= 1, `${name} horizontal centering`)
    assert.ok(Math.abs(top - (image.height - 1 - bottom)) <= 1, `${name} vertical centering`)
  }
})

test('built branding includes production assets but excludes source PNGs and obsolete marks', async () => {
  const files = await readdir('dist')
  assert.ok(files.includes('logo-white.png') && files.includes('favicon.ico'))
  assert.ok(!files.some((name) => /jedv-mark|og-image\.svg|Angular JEDV|Futuristic Monochrome|Bold JD|brand-integration/.test(name)))
  const html = await readFile('dist/index.html', 'utf8')
  assert.match(html, /href="\/apple-touch-icon.png"/)
  assert.doesNotMatch(html, /jedv-mark|manifest|data:image/)
})
