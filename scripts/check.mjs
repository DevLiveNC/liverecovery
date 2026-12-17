import { readFile, readdir, access, mkdtemp, writeFile, cp, rm } from 'node:fs/promises';
import { test } from 'node:test';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const site = JSON.parse(await readFile('site.json','utf8'));
const html = await readFile('dist/index.html','utf8');
const css = await readFile('dist/site.css','utf8');
test('Statik sayfa, menü ve erişilebilir iletişim bağlantıları', () => {
  assert(html.includes('<html lang="tr">'));
  assert(html.includes(site.brand));
  assert.equal((html.match(/<h1 /g) || []).length, 1);
  assert(!html.includes('{{'));
  assert(html.includes(site.preview ? 'noindex, nofollow' : 'index, follow'));
  for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert(html.includes('id="' + id + '"'));
  const tel = 'tel:+9' + site.phone.replaceAll(' ','');
  const wa = 'https://wa.me/9' + site.whatsapp.replaceAll(' ','');
  const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m=>m[1]);
  assert(links.filter(l => l === tel).length >= 3);
  assert(links.filter(l => l.startsWith(wa + '?text=')).length >= 3);
  assert(links.every(l => l.startsWith('#') || l.startsWith('./') || l === tel || l === 'https://livedevelopment.dev/' ||
    (l.startsWith(wa + '?text=') && new URL(l).searchParams.get('text') === site.message)));
});
test('Site imzası footer’ın en altında ve doğru adrese bağlı', () => {
  const footer = html.match(/<footer id="iletisim">([\s\S]*?)<\/footer>/)?.[1];
  assert(footer);
  const credit = '<p class="wrap foot-credit">Bu sayfa <a href="https://livedevelopment.dev/" target="_blank" rel="noopener noreferrer">liveDevelopment</a> tarafından yapılmış ve yönetilmektedir.</p>';
  assert(footer.trimEnd().endsWith(credit));
  assert.equal((html.match(/class="wrap foot-credit"/g) || []).length, 1);
});
test('Üç bağımsız kadraj ve örnek açıklaması', () => {
  assert.equal(new Set(site.panels.map(p => p.file)).size, 3);
  assert.equal((html.match(/class="slice"/g) || []).length, 3);
  assert.equal((html.match(/class="enlarge"/g) || []).length, site.work.items.length);
  assert.equal(html.includes('Görseller temsilidir.'), site.work.illustrative);
});
test('Yalnızca seçilen görseller ve yerel kaynaklar', async () => {
  for (const [,name] of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) await access('dist/' + name);
  for (const [,name] of css.matchAll(/url\(\.\/([^)]+)\)/g)) await access('dist/' + name);
  const used = [site.logo,site.truck,...site.panels.map(p=>p.file),...site.work.items.map(w=>w.file)];
  if (!site.preview) used.push(site.share.image);
  assert.deepEqual((await readdir('dist/assets')).sort(), [...new Set(used)].sort());
});

const noSocial = source => {
  assert(!/rel="canonical"|property="og:|name="twitter:/.test(source));
  assert.match(source, /name="robots" content="noindex, nofollow"/);
  assert.match(source, /href="\.\/mark\.svg"/);
};

test('Canlı sosyal kartı ve doğru boyutlu site ikonları', async () => {
  if (site.preview) {
    noSocial(html);
    return;
  }
  const imageURL = new URL('/assets/' + site.share.image, site.share.url).href;
  const meta = attr => new Map([...html.matchAll(new RegExp(`<meta ${attr}="([^"]+)" content="([^"]+)">`, 'g'))]
    .map(([,key,value]) => [key,value]));
  const og = meta('property');
  const named = meta('name');
  assert(html.includes(`<link rel="canonical" href="${site.share.url}">`));
  assert.equal(og.get('og:type'), 'website');
  assert.equal(og.get('og:url'), site.share.url);
  assert.equal(og.get('og:site_name'), site.brand);
  assert.equal(og.get('og:locale'), 'tr_TR');
  assert.equal(og.get('og:image'), imageURL);
  assert.equal(og.get('og:image:type'), 'image/jpeg');
  assert.equal(og.get('og:image:width'), '1200');
  assert.equal(og.get('og:image:height'), '630');
  assert.equal(og.get('og:description'), named.get('description'));
  assert(og.get('og:title').includes(site.brand));
  assert(og.get('og:image:alt'));
  assert.equal(named.get('twitter:card'), 'summary_large_image');
  for (const key of ['title','description','image','image:alt']) {
    assert.equal(named.get('twitter:' + key), og.get('og:' + key));
  }
  assert.match(html, /href="\/favicon\.ico"/);
  assert.match(html, /href="\/favicon-32\.png"/);
  assert.match(html, /href="\/apple-touch-icon\.png"/);
  assert.deepEqual(jpegSize(await readFile('dist/assets/' + site.share.image)), [1200,630]);
  assert.deepEqual(pngSize(await readFile('dist/favicon-32.png')), [32,32]);
  assert.deepEqual(pngSize(await readFile('dist/apple-touch-icon.png')), [180,180]);
  const ico = await readFile('dist/favicon.ico');
  assert.equal(ico.readUInt16LE(0),0);
  assert.equal(ico.readUInt16LE(2),1);
  const count = ico.readUInt16LE(4);
  assert(count >= 2 && 6 + count*16 <= ico.length);
  const sizes = Array.from({length:count}, (_,i) => {
    const off = 6+i*16;
    const start = ico.readUInt32LE(off+12), bytes = ico.readUInt32LE(off+8);
    assert(bytes > 0 && start >= 6+count*16 && start+bytes <= ico.length);
    return [ico[off] || 256, ico[off+1] || 256].join('x');
  });
  assert(sizes.includes('16x16') && sizes.includes('32x32'));
});

test('Ön izleme canlı adresi veya sosyal görselleri taşımaz', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mujde-preview-'));
  try {
    await cp('public',join(dir,'public'),{recursive:true});
    await cp('scripts/build.mjs',join(dir,'scripts','build.mjs'));
    await cp('index.template.html',join(dir,'index.template.html'));
    await writeFile(join(dir,'site.json'), JSON.stringify({...site,preview:true}));
    execFileSync(process.execPath,['scripts/build.mjs'],{cwd:dir});
    noSocial(await readFile(join(dir,'dist','index.html'),'utf8'));
    for (const path of ['favicon.ico','favicon-32.png','apple-touch-icon.png','assets/' + site.share.image]) {
      await assert.rejects(access(join(dir,'dist',path)), {code:'ENOENT'});
    }
  } finally { await rm(dir,{recursive:true,force:true}); }
});

function pngSize(data) {
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(data.toString('ascii',12,16),'IHDR');
  return [data.readUInt32BE(16),data.readUInt32BE(20)];
}
function jpegSize(data) {
  assert.equal(data.readUInt16BE(0),0xffd8);
  const frame = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  let cursor = 2;
  while (cursor+3 < data.length) {
    assert.equal(data[cursor++],0xff);
    while (data[cursor] === 0xff) cursor++;
    const marker = data[cursor++];
    if (marker === 0xd9 || marker === 0xda) break;
    const length = data.readUInt16BE(cursor);
    assert(length >= 2 && cursor+length <= data.length);
    if (frame.has(marker)) {
      assert(length >= 8);
      return [data.readUInt16BE(cursor+5),data.readUInt16BE(cursor+3)];
    }
    cursor += length;
  }
  assert.fail('JPEG ölçüleri okunamadı.');
}
