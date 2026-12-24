// Installs the iOS Firebase config:
//   npm run firebase-ios -- ~/Downloads/GoogleService-Info.plist
// Copies it to ios/ and adds the URL schemes Google and phone sign-in need.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');

const BUNDLE_ID = 'com.pregancyaicompany';
const ios = path.join(__dirname, '..', 'ios', 'PregancyAico');
const infoPlist = path.join(ios, 'Info.plist');

const readPlist = file =>
  JSON.parse(
    execFileSync('plutil', ['-convert', 'json', '-o', '-', file], {
      encoding: 'utf8',
    }),
  );

const main = () => {
  const source = process.argv[2];
  if (!source || !fs.existsSync(source)) {
    throw new Error('Pass the path of the downloaded GoogleService-Info.plist.');
  }
  const config = readPlist(source);
  const android = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, '..', 'android', 'app', 'google-services.json'),
      'utf8',
    ),
  );
  if (config.PROJECT_ID !== android.project_info.project_id) {
    throw new Error(
      `This file is for project ${config.PROJECT_ID}, but Android uses ${android.project_info.project_id}.`,
    );
  }
  if (config.BUNDLE_ID !== BUNDLE_ID) {
    throw new Error(
      `This file is for ${config.BUNDLE_ID}, but the app is ${BUNDLE_ID}.`,
    );
  }
  if (!config.REVERSED_CLIENT_ID) {
    throw new Error(
      'No REVERSED_CLIENT_ID. Enable Google sign-in in Firebase, then download the file again.',
    );
  }

  const target = path.join(ios, 'GoogleService-Info.plist');
  if (path.resolve(source) !== target) {
    fs.copyFileSync(source, target);
  }
  const schemes = [
    config.REVERSED_CLIENT_ID,
    `app-${config.GOOGLE_APP_ID.replace(/:/g, '-')}`,
  ];
  const urlTypes = (readPlist(infoPlist).CFBundleURLTypes || []).filter(
    type => type.CFBundleURLName !== 'firebase',
  );
  urlTypes.push({
    CFBundleTypeRole: 'Editor',
    CFBundleURLName: 'firebase',
    CFBundleURLSchemes: schemes,
  });
  execFileSync('plutil', [
    '-replace',
    'CFBundleURLTypes',
    '-json',
    JSON.stringify(urlTypes),
    infoPlist,
  ]);
  console.log('iOS Firebase config installed. Rebuild the iOS app.');
};

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
