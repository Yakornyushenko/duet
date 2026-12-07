const fs = require('fs');
const path = require('path');
const { walk, normalized } = require('./helpers/files.cjs');
for (const file of [...walk('app'), ...walk('src')].filter(file => /\.[jt]sx?$/.test(file) && !normalized(file).startsWith('src/i18n/'))) {
  let source = fs.readFileSync(file, 'utf8');
  if (!source.includes("'ru-RU'")) continue;
  source = source.replaceAll("'ru-RU'", 'localizedDateLocale()');
  if (source.includes("import { t } from '@/i18n';")) source = source.replace("import { t } from '@/i18n';", "import { t, localizedDateLocale } from '@/i18n';");
  else source = "import { localizedDateLocale } from '@/i18n';\n" + source;
  fs.writeFileSync(file, source, 'utf8');
  console.log(file);
}
