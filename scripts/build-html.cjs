const { buildSync } = require('esbuild');
const fs = require('node:fs');

const build = buildSync({
  entryPoints: ['src/src.jsx'],
  bundle: true,
  loader: { '.png': 'dataurl' },
  minify: true,
  outfile: 'hapag.js',
  define: { 'process.env.NODE_ENV': '"production"' },
  write: false,
});

const script = build.outputFiles.find(file => file.path.endsWith('.js')).text
  .replace(/<\/script/gi, '<\\/script');
const css = build.outputFiles.find(file => file.path.endsWith('.css')).text;

const html = [
  '<!doctype html>',
  '<html lang="en">',
  '<head>',
  '  <meta charset="UTF-8">',
  '  <meta name="viewport" content="width=device-width, initial-scale=1">',
  '  <title>Hapag | Carinderia counter</title>',
  '  <style>' + css + '</style>',
  '</head>',
  '<body>',
  '  <div id="root"></div>',
  '  <script>' + script + '</script>',
  '</body>',
  '</html>',
].join('\n');

fs.writeFileSync('index.html', html, 'utf8');
