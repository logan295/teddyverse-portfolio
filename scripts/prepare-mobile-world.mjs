import fs from 'node:fs/promises';
import sharp from 'sharp';
const detail = JSON.parse(await fs.readFile('lib/world/material-detail.json', 'utf8'));
const urls = [
  ...new Set(
    Object.values(detail).flatMap((rows) => rows.flatMap((row) => Object.values(row.maps))),
  ),
];
for (const url of urls) {
  const output = 'public' + url.replace('/detail/', '/detail-mobile/');
  await fs.mkdir('public/world/detail-mobile', { recursive: true });
  await sharp('public' + url)
    .resize({
      width: 1024,
      height: 1024,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 90 })
    .toFile(output);
}
for (const kind of ['color', 'normal', 'roughness']) {
  await sharp('public/world/rocky-trail-v2-' + kind + '.webp')
    .resize({
      width: 1024,
      height: 1024,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 90 })
    .toFile('public/world/rocky-trail-v2-' + kind + '-mobile.webp');
}
for (const sky of ['rogland-desert-v2', 'rogland-sunset-rich-v3', 'rogland-clear-night-v3'])
  await sharp('public/world/' + sky + '-4k.webp')
    .resize({ width: 2048 })
    .webp({ quality: 91 })
    .toFile('public/world/' + sky + '-mobile.webp');
console.log('Prepared', urls.length, 'mobile PBR maps, three ground maps and three skies.');
