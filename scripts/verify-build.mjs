import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const manifestUrl = new URL('../dist/_wix/app-manifest.json', import.meta.url);
const manifestPath = fileURLToPath(manifestUrl);

let manifest;
try {
  manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
} catch {
  console.error(`\n[verify-build] Missing or unreadable build manifest: ${manifestPath}`);
  console.error('[verify-build] Run `npm run build` first.\n');
  process.exit(1);
}

const collections = (manifest.components || []).flatMap(
  component => component.compData?.dataComponent?.collections || [],
);

const collection = collections.find(c =>
  (c.fields || []).some(field => field.key === 'profileSlug'),
);

if (!collection) {
  console.error('\n[verify-build] The build manifest does not contain the profileSlug field.');
  console.error('[verify-build] This build is stale. Refusing to release it.\n');
  process.exit(1);
}

const widgets = (manifest.components || [])
  .filter(component => component.compData?.customElementWidget?.widgetData?.scriptUrl)
  .map(component => component.compData.customElementWidget.widgetData.scriptUrl);

console.log(`[verify-build] OK — ${collection.displayName} has profileSlug.`);
for (const scriptUrl of widgets) {
  console.log(`[verify-build] widget script: ${scriptUrl}`);
}
