import { cp, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
for (const entry of ['index.html', 'styles.css', 'src']) {
  await cp(entry, `dist/${entry}`, { recursive: true });
}
await cp('public/thumbnail.jpg', 'dist/thumbnail.jpg');
console.log('UNDERTHAW production build written to dist/');
