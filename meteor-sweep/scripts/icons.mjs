import { cpSync } from 'node:fs';

if (process.argv[2] === 'tauri-android') {
  cpSync('.meteor/local/sweep-icons/android', 'src-tauri/gen/android/app/src/main/res', { recursive: true });
} else {
  cpSync('.meteor/local/sweep-icons/ios', 'src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset', { recursive: true });
}
