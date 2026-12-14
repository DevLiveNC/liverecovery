import { readFile, mkdir, writeFile, cp, access, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const site = JSON.parse(await readFile('site.json', 'utf8'));
const escape = text => String(text).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const phone = value => {
  const local = value.replace(/\s/g, '');
  assert.match(local, /^05[0-9]{9}$/, 'Numara örneği: 0533 123 45 67');
  return '9' + local;
};
const tel = 'tel:+' + phone(site.phone);
const wa = 'https://wa.me/' + phone(site.whatsapp) + '?text=' + encodeURIComponent(site.message);
assert.equal(site.panels.length, 3, 'Afiş üç ayrı panelden oluşur.');
assert(site.work.items.length > 0, 'En az bir saha örneği gerekli.');
const assets = [site.logo, site.truck, ...site.panels.map(p => p.file), ...site.work.items.map(w => w.file)];
const title = `${site.brand} | 7/24 Oto Kurtarma ve Yol Yardım · Lefkoşa`;
const description = `${site.brand} · ${site.location}. 7/24 yol yardım, oto kurtarma ve araç taşıma için ${site.phone} numarasını arayın veya WhatsApp’tan yazın.`;
let shareMetadata = '';
let icons = '<link rel="icon" type="image/svg+xml" href="./mark.svg">';
const iconFiles = ['favicon.ico', 'favicon-32.png', 'apple-touch-icon.png'];
if (!site.preview) {
  const { url, image, alt } = site.share;
  const canonical = new URL(url);
  assert(canonical.protocol === 'https:' && canonical.href === canonical.origin + '/',
    'Paylaşım URL’si, HTTPS kullanan ana sayfanın kök adresi olmalıdır.');
  assert.match(image, /^[A-Za-z0-9_-]+\.jpe?g$/i, 'Paylaşım görseli yerel bir JPEG olmalıdır.');
  assert(typeof alt === 'string' && alt.trim(), 'Paylaşım görselinin açıklaması gerekli.');
  assets.push(image);
  for (const name of iconFiles) await access('public/' + name);
  const imageURL = new URL('/assets/' + image, canonical).href;
  const socialTitle = `${site.brand} | 7/24 Çekici ve Yol Yardım`;
  const meta = (attribute, values) => Object.entries(values)
    .map(([key, value]) => `<meta ${attribute}="${key}" content="${escape(value)}">`);
  shareMetadata = [
    `<link rel="canonical" href="${escape(canonical.href)}">`,
    ...meta('property', {
      'og:title': socialTitle, 'og:description': description,
      'og:type': 'website', 'og:url': canonical.href,
      'og:site_name': site.brand, 'og:locale': 'tr_TR',
      'og:image': imageURL, 'og:image:type': 'image/jpeg',
      'og:image:width': 1200, 'og:image:height': 630, 'og:image:alt': alt,
    }),
    ...meta('name', {
      'twitter:card': 'summary_large_image', 'twitter:title': socialTitle,
      'twitter:description': description, 'twitter:image': imageURL, 'twitter:image:alt': alt,
    }),
  ].join('\n  ');
  icons = [
    '<link rel="icon" type="image/x-icon" href="/favicon.ico">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
  ].join('\n  ');
}
for (const name of new Set(assets)) {
  assert.match(name, /^[A-Za-z0-9_-]+\.(?:webp|avif|png|jpe?g)$/i, 'Dosya adı geçersiz: ' + name);
  await access('public/assets/' + name);
}
function picture({file, position, alt}, isPanel = false) {
  assert(Array.isArray(position) && position.length === 2 &&
    position.every(n => Number.isFinite(n) && n >= 0 && n <= 100), 'Kadraj: [x%, y%]');
  const [x,y] = position;
  return `<img src="./assets/${file}" alt="${escape(alt)}" style="object-position:${x}% ${y}%"${isPanel ? '' : ' loading="lazy" decoding="async"'}>`;
}
const markup = await readFile('index.template.html', 'utf8');
const parts = {
  title: escape(title), description: escape(description), shareMetadata, icons,
  brand: escape(site.brand), robots: site.preview ? 'noindex, nofollow' : 'index, follow',
  logo: './assets/' + site.logo, truck: './assets/' + site.truck, phone: escape(site.phone),
  location: escape(site.location), tel, wa, fleetTitle: escape(site.fleet.title), fleetCopy: escape(site.fleet.description),
  panels: site.panels.map(p => `<div class="slice">${picture(p,true)}</div>`).join('\n'),
  workTitle: site.work.illustrative ? 'Sahadan örnekler' : 'Yaptığımız işler',
  workNote: site.work.illustrative ? '<p class="note">Görseller temsilidir.</p>' : '',
  work: site.work.items.map((item, i) => `<figure>
    <a class="enlarge" href="./assets/${item.file}" aria-label="${escape(item.title)} görselini büyüt">
      ${picture(item)}
      <span><svg aria-hidden="true"><use href="#expand"/></svg></span>
    </a>
    <figcaption><h3>${escape(item.title)}</h3><p>${escape(item.text)}</p></figcaption>
  </figure>`).join('\n')
};
const out = markup.replace(/{{(\w+)}}/g, (_, key) => {
  assert(Object.hasOwn(parts,key), 'Bilinmeyen alan: ' + key);
  return parts[key];
});
await rm('dist', {recursive:true, force:true});
await mkdir('dist', {recursive:true});
await cp('public', 'dist', { recursive:true, filter: path =>
  (!site.preview || !iconFiles.includes(path.slice('public/'.length))) &&
  (!path.startsWith('public/assets/') || assets.includes(path.slice('public/assets/'.length))) });
await writeFile('dist/index.html', out);
console.log('Müjde Recovery: dist/index.html');
