const assert = require('node:assert/strict');
const fs = require('node:fs');

const reminder = fs.readFileSync('src/context/ReminderContext.tsx', 'utf8');
assert.match(reminder, /const \{ language \} = useLocale\(\)/);
assert.match(reminder, /\[events, initializing, preferences, language\]/);
assert.match(reminder, /configureWishChannel\(\)[\s\S]*configureDateUpdatesChannel\(\)[\s\S]*configureQuestionChannel\(\)[\s\S]*\[language\]/);

const config = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo;
assert.equal(config.ios.infoPlist.CFBundleAllowMixedLocalizations, true);
for (const locale of ['ru', 'en']) {
  const values = JSON.parse(fs.readFileSync(config.locales[locale], 'utf8'));
  assert.ok(values.ios.NSPhotoLibraryUsageDescription);
}
const imagePicker = config.plugins.find(plugin => Array.isArray(plugin) && plugin[0] === 'expo-image-picker');
assert.match(imagePicker[1].photosPermission, /Allow access to photos/);
assert.match(require('../package.json').scripts.test, /audit-translations\.cjs/);

const dialog = fs.readFileSync('src/utils/notificationPermissionDialog.ts', 'utf8');
assert.match(dialog, /openSystemSettings/);
for (const file of ['app/date-form.tsx', 'app/profile.tsx', 'app/reminders.tsx']) {
  assert.match(fs.readFileSync(file, 'utf8'), /showNotificationPermissionDialog\(showDialog, openSystemSettings\)/);
}
console.log('PASS: language-sensitive scheduling, iOS permission copy, CI audit and shared dialog');
