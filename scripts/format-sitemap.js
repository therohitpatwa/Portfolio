import fs from 'fs';
import path from 'path';

const dirs = [
  'dist/client',
  '.vercel/output/static'
];

function formatXml(content) {
  return content
    .replace(/>\s*</g, '>\n<')
    .replace(/^\s*<sitemap>/gm, '  <sitemap>')
    .replace(/^\s*<\/sitemap>/gm, '  </sitemap>')
    .replace(/^\s*<loc>/gm, '    <loc>')
    .replace(/^\s*<url>/gm, '  <url>')
    .replace(/^\s*<\/url>/gm, '  </url>');
}

dirs.forEach((dir) => {
  const dirPath = path.resolve(dir);
  if (!fs.existsSync(dirPath)) return;

  const files = fs
    .readdirSync(dirPath)
    .filter((f) => f.startsWith('sitemap') && f.endsWith('.xml'));
  const renamedMap = new Map();

  // Strip the "-0" suffix from single-chunk sitemaps (e.g. sitemap-blog-0.xml -> sitemap-blog.xml)
  files.forEach((file) => {
    const match = file.match(/^(sitemap-.+)-0\.xml$/);
    if (!match) return;

    const baseName = match[1];
    const hasNextChunk = files.includes(`${baseName}-1.xml`);
    if (hasNextChunk) return;

    const targetName = `${baseName}.xml`;
    const fromPath = path.join(dirPath, file);
    const toPath = path.join(dirPath, targetName);

    fs.renameSync(fromPath, toPath);
    renamedMap.set(file, targetName);
  });

  // Update sitemap-index.xml references and format all XML files
  const updatedFiles = fs
    .readdirSync(dirPath)
    .filter((f) => f.startsWith('sitemap') && f.endsWith('.xml'));
  updatedFiles.forEach((file) => {
    const filePath = path.join(dirPath, file);
    let content = fs.readFileSync(filePath, 'utf-8');

    if (file === 'sitemap-index.xml') {
      renamedMap.forEach((newName, oldName) => {
        content = content.replaceAll(`/${oldName}<`, `/${newName}<`);
      });
    }

    fs.writeFileSync(filePath, formatXml(content));
  });
});
