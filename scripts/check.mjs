import { readFile, readdir, access } from 'node:fs/promises';
import { test } from 'node:test';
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
  assert(links.every(l => l.startsWith('#') || l.startsWith('./') || l === tel ||
    (l.startsWith(wa + '?text=') && new URL(l).searchParams.get('text') === site.message)));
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
  assert.deepEqual((await readdir('dist/assets')).sort(), [...new Set(used)].sort());
});
