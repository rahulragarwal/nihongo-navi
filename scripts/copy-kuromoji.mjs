#!/usr/bin/env node
// Copies the kuromoji browser build and its IPADIC dictionary into public/kuromoji, for the
// "dictionary analyser" sentence engine (src/lib/kuro.ts). Run once after npm install, or after
// upgrading kuromoji:  npm run build:kuromoji
//
// One patch: the stock loader always gunzips. Some servers (Vite's dev server among them) send
// *.gz with Content-Encoding: gzip, so the browser has already unpacked it; unpack only real gzip.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const src = dirname(require.resolve('kuromoji/package.json'))
const out = join(import.meta.dirname, '..', 'public', 'kuromoji')
mkdirSync(out, { recursive: true })
cpSync(join(src, 'dict'), join(out, 'dict'), { recursive: true })

let js = readFileSync(join(src, 'build', 'kuromoji.js'), 'utf8')
const stock = `var gz = new zlib.Zlib.Gunzip(new Uint8Array(arraybuffer));
        var typed_array = gz.decompress();`
if (!js.includes(stock)) { console.error('copy-kuromoji: loader code not found; kuromoji changed?'); process.exit(1) }
js = js.replace(stock, `var u8 = new Uint8Array(arraybuffer);
        var typed_array = u8[0] === 31 && u8[1] === 139 ? new zlib.Zlib.Gunzip(u8).decompress() : u8;`)
writeFileSync(join(out, 'kuromoji.js'), js)
writeFileSync(join(out, 'NOTICE.txt'), `kuromoji.js 0.1.2, Copyright 2014 Takuya Asano, Copyright 2010-2014 Atilika Inc. and contributors.
Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0).
The loader in kuromoji.js is modified here to skip unpacking when the server already unpacked the file.

dict/ is built from mecab-ipadic-2.7.0-20070801 (IPADIC), Copyright 2000-2007 Nara Institute of
Science and Technology; used under the IPADIC licence, which permits use, copying and redistribution
provided this notice is kept. Full text: node_modules/kuromoji/NOTICE.md in the source package.
`)
console.log('public/kuromoji ready')
