const fs = require('fs');
const path = require('path');

const root = process.cwd();
const src = path.join(root, 'src');

const walk = dir =>
  fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry =>
    entry.isDirectory()
      ? walk(path.join(dir, entry.name))
      : [path.join(dir, entry.name)],
  );

const files = walk(src).filter(file => /\.(js|png|jpe?g|mp4)$/i.test(file));
const jsFiles = files.filter(file => /\.js$/i.test(file));
const all = jsFiles.map(file => [
  path.relative(root, file).replace(/\\/g, '/'),
  fs.readFileSync(file, 'utf8'),
]);

const pkg = require('./package.json');
const packageNames = Object.keys({
  ...pkg.dependencies,
  ...pkg.devDependencies,
});
const packageUsage = Object.fromEntries(
  packageNames.map(name => [
    name,
    all
      .filter(([, text]) => text.includes(name))
      .map(([file]) => file),
  ]),
);

const imports = [];
for (const [file, text] of all) {
  const re = /(?:from\s+['"]([^'"]+)|require\(['"]([^'"]+)['"]\))/g;
  let match;
  while ((match = re.exec(text))) {
    imports.push({file, ref: match[1] || match[2]});
  }
}

const routesText = all.map(([, text]) => text).join('\n');
const registered = [
  ...routesText.matchAll(/<Stack\.Screen\s+name=["']([^"']+)["']/g),
].map(match => match[1]);
const navigated = [
  ...routesText.matchAll(/navigate\(["']([A-Za-z][A-Za-z0-9]*)["']/g),
].map(match => match[1]);
const replaceRoutes = [
  ...routesText.matchAll(/replace\(["']([A-Za-z][A-Za-z0-9]*)["']/g),
].map(match => match[1]);
const uniqueRegistered = [...new Set(registered)].sort();
const uniqueNavigated = [...new Set([...navigated, ...replaceRoutes])].sort();
const unregisteredRoutes = uniqueNavigated.filter(
  route => !uniqueRegistered.includes(route),
);

fs.writeFileSync(
  'audit_summary.json',
  JSON.stringify(
    {
      sourceJsCount: jsFiles.length,
      sourceFileCount: files.length,
      packageUsage,
      unregisteredRoutes,
      registeredRoutes: uniqueRegistered,
      imports,
    },
    null,
    2,
  ),
);

console.log(
  JSON.stringify(
    {sourceJsCount: jsFiles.length, unregisteredRoutes, uniqueRegistered},
    null,
    2,
  ),
);
