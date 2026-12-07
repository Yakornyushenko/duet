// Preserve structural assertions written before strings were wrapped in t().
// Localization behavior is checked separately by the i18n and locale tests.
function normalizeLocalizedSource(source) {
  return source
    .replace(/(\w+)=\{t\((['"])(.*?)\2\)\}/g, '$1="$3"')
    .replace(/\{t\((['"])(.*?)\1\)\}/g, '$2')
    .replace(/:\s*t\((['"])(.*?)\1\)/g, ": '$2'")
    .replace(/t\((['"])(.*?)\1\)/g, "'$2'")
    .replace(/title: language === 'en' \? '.*?' : '([^']+)'/g, "title: '$1'");
}

module.exports = { normalizeLocalizedSource };
