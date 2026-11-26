const fs = require('fs');
const path = require('path');

const root = process.cwd();
const docsDir = path.join(root, 'docs');
fs.mkdirSync(docsDir, {recursive: true});

const walk = dir =>
  fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry =>
    entry.isDirectory()
      ? walk(path.join(dir, entry.name))
      : [path.join(dir, entry.name)],
  );

const excluded = [
  path.join(root, 'node_modules'),
  path.join(root, '.git'),
  path.join(root, '.idea'),
  path.join(root, '.vscode'),
  path.join(root, '.bundle'),
  path.join(root, 'android', '.gradle'),
  path.join(root, 'android', 'app', 'build'),
  path.join(root, 'android', 'app', '.cxx'),
  path.join(root, 'android', 'build'),
  path.join(root, 'ios', 'Pods'),
  path.join(root, 'build'),
];

const allFiles = walk(root).filter(file =>
  !excluded.some(excludedPath =>
    file === excludedPath || file.startsWith(excludedPath + path.sep),
  ),
);

const projectFiles = allFiles.filter(file => !/\.(apk|aab|dex|class|keystore)$/i.test(file));
const srcFiles = walk(path.join(root, 'src')).filter(file =>
  fs.statSync(file).isFile(),
);

const packageJson = require('./package.json');

const escapeHtml = value =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const relative = file => path.relative(root, file).replace(/\\/g, '/');

const sourceText = srcFiles
  .filter(file => /\.js$/i.test(file))
  .map(file => [relative(file), fs.readFileSync(file, 'utf8')]);

const packageUsage = Object.keys({
  ...packageJson.dependencies,
  ...packageJson.devDependencies,
}).map(name => ({
  name,
  version: (packageJson.dependencies || {})[name] ||
    (packageJson.devDependencies || {})[name],
  usedIn: sourceText
    .filter(([, text]) => text.includes(name))
    .map(([file]) => file),
}));

const jsFiles = sourceText.map(([file]) => file);
const assetFiles = srcFiles.filter(file =>
  /\.(png|jpe?g|mp4)$/i.test(file),
);

const usedAssets = new Set();
for (const [, text] of sourceText) {
  const matches = text.matchAll(/assets\/[^'")\s]+/g);
  for (const match of matches) {
    usedAssets.add(match[0].replace(/^\.\.\//, 'src/'));
  }
}

const unusedAssets = assetFiles
  .map(relative)
  .filter(file => {
    const base = file.replace(/^src\//, '');
    return !sourceText.some(([, text]) => text.includes(base));
  });

const purposeFor = file => {
  if (file.startsWith('src/screens/')) return 'Application screen; manages screen UI, local state, validation, navigation and health actions.';
  if (file.startsWith('src/components/')) return 'Reusable presentational or interactive UI component.';
  if (file.startsWith('src/services/')) return 'Pure data validation, transformation or record CRUD service.';
  if (file.startsWith('src/utils/')) return 'Shared utility or domain calculation used by screens/components/services.';
  if (file.startsWith('src/data/')) return 'Static app content or test-fixture domain data.';
  if (file.startsWith('src/navigation/')) return 'React Navigation stack/container configuration.';
  if (file.startsWith('src/state/')) return 'React Context provider and global app state.';
  if (file.startsWith('src/hooks/')) return 'Reusable React hook or derived data helper.';
  if (file.startsWith('src/assets/')) return 'Bundled visual/audio asset used by UI or potentially static content.';
  if (file === 'App.js') return 'Root React component; installs providers, status bar and notification foreground handler.';
  if (file === 'index.js') return 'React Native app entry; registers App and background notification handler.';
  if (file.endsWith('.test.js') || file.endsWith('.test.tsx')) return 'Jest test covering the adjacent implementation.';
  return 'Project configuration or platform/native support file.';
};

const inventoryRows = projectFiles
  .filter(file => {
    const rel = relative(file);
    return !rel.includes('PregnancyAico_Project_Guide_Hinglish.pdf');
  })
  .map(file => {
    const rel = relative(file);
    let lines = '';
    try {
      if (/\.(js|json|kt|swift|m|mm|h|plist|xml|gradle|pro|rb|podspec|md|ya?ml|txt)$/i.test(file)) {
        lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).length.toString();
      }
    } catch {}
    return `<tr><td>${escapeHtml(rel)}</td><td>${escapeHtml(purposeFor(rel))}</td><td>${lines || '-'}</td></tr>`;
  })
  .join('');

const criticalFindings = [
  ['Critical', 'PregnancyQuestionnaireScreen.js', 'handleCompleteProfile immediately calls navigateHome(); then return;. This makes profile validation, terms validation, hydration check and savePregnancyQuestionnaire unreachable. Questionnaire completion is never persisted.'],
  ['High', 'PregnancyQuestionnaireScreen.js', 'ESLint confirms unreachable code beginning with the firstInvalidIndex validation block.'],
  ['High', 'TrackingScreens.js / rootstack.js', 'Cycle, LogPeriod and PeriodEntry are navigated to but have no registered Stack.Screen. Those presses route to the wrong/unregistered navigation path.'],
  ['High', 'android/app/build.gradle', 'Release build uses signingConfigs.debug, so production APK/AAB would be signed with a shared debug key.'],
  ['High', 'LoginScreens.js', 'Email/password login only validates locally and navigates Home; it does not call Firebase email authentication or verify credentials.'],
  ['High', 'SignupScreen.js', 'Account signup only validates locally and starts questionnaire; no Firebase create-user call or server account is created.'],
  ['Medium', 'HealthDataContext.js', 'A saveQueue Promise chain and direct persistProfiles can overlap; persistence failures are represented inconsistently and clearHealthData waits on a queue that may reject.'],
  ['Medium', 'HealthDataContext.js', 'Only active pregnancy profile can be kept by migration? updateHealthData rejects key=userType and root healthData always forces activeUserType=DEFAULT_USER_TYPE. Life-stage switching content may be stale/incomplete.'],
  ['Medium', 'OTPVerificationScreen.js', 'Countdown effect depends on getRemainingCooldown function recreated every render. This dependency can cause effect rescheduling on each countdown tick, though setCountdown stabilizes timing.'],
  ['Medium', 'usePregnancyData.js', 'useMemo dependency array omits healthData and today and includes a complex today.getTime() expression; lint reports missing/unstable dependencies.'],
  ['Medium', 'ProfileScreen.js', 'Name and email text inputs are local state initialized empty and never loaded/saved. Changing them is not persisted and they are not initialized from healthData.'],
  ['Medium', 'ProfileScreen.js', 'Photo URI is local state and not persisted across app restart.'],
  ['Medium', 'ForgotPasswordScreen.js', 'Email/password forgot-password UI appears to have no Firebase password-reset implementation; verify actual behavior before release.'],
  ['Medium', 'App.js', 'No cleanup return from notifee.onForegroundEvent subscription. The API may return an unsubscribe function that should be used to prevent duplicate handlers.'],
  ['Low', 'LoginScreens.js', 'Google/Apple social login buttons show a modal/notice only; no social authentication implementation exists.'],
  ['Low', 'FeatureScreen.js', 'Timeline, Tools, Journal and some info routes are static demo placeholder content even though Journal routes to a real PregnancyJournal screen.'],
  ['Low', 'PregnancyWeekScreen.js', 'AsyncStorage key stores selected week independently; it may drift from the calculated pregnancy week.'],
];

const findingsHtml = criticalFindings.map(([severity, file, detail]) =>
  `<tr><td><span class="sev ${severity.toLower}">${severity}</span></td><td>${escapeHtml(file)}</td><td>${escapeHtml(detail)}</td></tr>`,
).join('');

const packageRows = packageUsage.map(pkg =>
  `<tr><td>${escapeHtml(pkg.name)}</td><td>${escapeHtml(pkg.version)}</td><td>${pkg.usedIn.length ? escapeHtml(pkg.usedIn.join(', ')) : 'No direct source reference found'}</td><td>${pkg.usedIn.length ? 'Necessary or likely necessary' : 'Potentially unused / verify native or config use'}</td></tr>`,
).join('');

const importantSections = `
<h2>1. Project overview</h2>
<p>Pregnancy AI Companion ek React Native (JavaScript) mobile application hai jo pregnancy, health tracking, journal, period/cycle, medicines, appointments aur educational FAQ features ko on-device store karta hai. Application ka actual runtime React Navigation par chalta hai, data <code>@react-native-async-storage/async-storage</code> mein save hota hai, aur phone authentication ke liye React Native Firebase use hota hai.</p>

<h2>2. Technology stack</h2>
<table><tr><th>Area</th><th>Implementation</th></tr>
<tr><td>Runtime</td><td>React 19.2.3, React Native 0.87.1</td></tr>
<tr><td>Language</td><td>JavaScript (ES modules), Kotlin, Swift</td></tr>
<tr><td>Navigation</td><td>@react-navigation/native 7.4.1, native-stack 7.19.2</td></tr>
<tr><td>Persistence</td><td>@react-native-async-storage/async-storage</td></tr>
<tr><td>Authentication</td><td>@react-native-firebase/app, @react-native-firebase/auth</td></tr>
<tr><td>Notifications</td><td>@notifee/react-native</td></tr>
<tr><td>Media/UI</td><td>react-native-video, react-native-image-picker, react-native-svg, lucide-react-native</td></tr>
<tr><td>Testing</td><td>Jest 15 suites / 67 tests in the verified run</td></tr>
</table>

<h2>3. Folder structure</h2>
<pre>
PregancyAico/
├── App.js                 Root component/providers
├── index.js               App registration/notification background handler
├── src/
│   ├── assets/            Images and profile avatar video
│   ├── components/        Reusable dashboard, baby, health, medical, pregnancy-week UI
│   ├── data/              Static pregnancy weeks/tips/baby development content
│   ├── hooks/             usePregnancyData derived pregnancy hook
│   ├── navigation/        Main/root native-stack navigators
│   ├── screens/           User-facing screens and large feature implementations
│   ├── services/          Validation and CRUD helpers
│   ├── state/             HealthDataContext and PhoneAuthContext
│   └── utils/             Dates, profile, validation, calculator, reminders
├── android/               Android Gradle/native app
├── ios/                   iOS AppDelegate/native project
└── docs/                  Generated technical documentation
</pre>

<h2>4. Startup and provider flow</h2>
<div class="flow">index.js → notifee background handler → AppRegistry.registerComponent<br/>↓<br/>App.js → SafeAreaProvider → HealthDataProvider → PhoneAuthProvider → StatusBar → MainNavigation → RootStack</div>
<p><code>HealthDataProvider</code> pehle AsyncStorage se profile data load karta hai, phir hydrated=true karta hai. RootStack is hydrated flag ke wait karta hai aur initial route <code>getInitialProfileRoute()</code> se Home ya Login choose karta hai.</p>

<h2>5. Navigation architecture</h2>
<p>Application ke paas ek native stack hai. Bottom tab navigation nahi hai: HomeScreen apne andar <code>selectedTab</code> state se embedded views switch karta hai. Tab-like UI Home, Timeline, Baby, Tools, Journal, AI Chat, Profile ke beech <code>selectedTab</code> se change hota hai.</p>
<table><tr><th>Route</th><th>Screen/implementation</th></tr>
<tr><td>Login, OTPVerification, PhoneProfileSetup, Signup, ForgotPassword</td><td>Authentication/onboarding screens</td></tr>
<tr><td>PregnancyQuestionnaire, AppExperience, BodyMeasurements, PrivacyFirst</td><td>Profile and consent onboarding</td></tr>
<tr><td>Home, PregnancyWeek, Profile</td><td>Main pregnancy experience</td></tr>
<tr><td>Symptoms, Mood, WeightTracker, BloodPressure, BloodSugar, WaterIntake, SleepTracker</td><td>Health tracker screens</td></tr>
<tr><td>Appointment, Medicines, PregnancyTests, Pregnancy, Reminders, HealthChat</td><td>Tracking feature screens</td></tr>
<tr><td>MedicalDashboard, UltrasoundHistory, TestReports, Vaccinations, MedicalNotes</td><td>Medical records</td></tr>
<tr><td>Timeline, Tools, Journal, Insight, HelpCenter, PrivacyPolicy, TermsOfService</td><td>Mixed real/placeholder feature routes</td></tr>
</table>
<p><strong>Missing registrations:</strong> <code>Cycle</code>, <code>LogPeriod</code>, <code>PeriodEntry</code>. Ye names code mein navigate ho rahe hain lekin root stack mein absent hain.</p>

<h2>6. Authentication and app flow</h2>
<div class="flow">Startup<br/>→ saved questionnaire completed? Home : Login<br/>→ Email login (client validation, no credential auth) or phone OTP<br/>→ phone OTP verify → new user profile setup → experience → measurements → privacy<br/>→ pregnancy questionnaire → (intended save) → Home</div>
<p>Email signup/ login Firebase account service ko call nahi karta; isliye ye screen UI aur local profile routing hai, real account authentication nahi. Phone flow actual Firebase <code>signInWithPhoneNumber()</code> aur confirmation.verify() use karta hai.</p>

<h2>7. Questionnaire flow</h2>
<p><code>PregnancyQuestionnaireScreen</code> <code>pregnancyQuestionnaireQuestions</code> array se dynamic questions render karta hai. Answers local state mein rehte hain. Draft <code>savePregnancyQuestionnaireDraft()</code> se AsyncStorage mein save hone ka code hai. Final complete function meakhiri save execute hone se pehle navigateHome() aur return mile hue hain; isliye final profile save current build mein blocked hai.</p>

<h2>8. State management and persistence</h2>
<table><tr><th>State</th><th>Location</th><th>Purpose</th></tr>
<tr><td>healthData</td><td>HealthDataContext</td><td>Active profile ke merged health fields</td></tr>
<tr><td>profiles</td><td>HealthDataContext</td><td>Four life-stage profiles ka store</td></tr>
<tr><td>hydrated</td><td>HealthDataContext</td><td>AsyncStorage load complete marker</td></tr>
<tr><td>confirmation/phoneNumber/cooldown</td><td>PhoneAuthContext</td><td>Firebase OTP session</td></tr>
<tr><td>selectedTab</td><td>HomeScreen</td><td>In-place bottom-tab-like view switching</td></tr>
<tr><td>Screen local state</td><td>Many screens</td><td>Forms, modals, selected values, validation</td></tr>
</table>
<p>Single persisted key: <code>@pregnancy_aico/health_data</code>. Pregnancy week screen separate key <code>@pregnancy_aico/last_pregnancy_week</code> use karta hai. In-record arrays weightLogs, bloodPressureLogs, bloodSugarLogs, symptomLogs, moodLogs, waterEntries, sleepLogs, pregnancyJournalEntries, appointments, medical records, medicines aur similar fields local JSON ke andar save hote hain.</p>

<h2>9. React Native concepts in this project</h2>
<table><tr><th>Concept</th><th>Actual implementation</th></tr>
<tr><td>Components/props</td><td>Screen props navigation/route; reusable cards receive callbacks and data</td></tr>
<tr><td>useState</td><td>Forms, selected tabs, modals, loading, OTP digits and validation</td></tr>
<tr><td>useEffect</td><td>Load persistence, save state, schedule period reminders, keyboard listeners, countdown timers</td></tr>
<tr><td>useContext</td><td>useHealthData and usePhoneAuth access providers</td></tr>
<tr><td>useRef</td><td>TextInput focus, scroll, animations, timers, saving/navigation locks</td></tr>
<tr><td>useMemo</td><td>usePregnancyData derives pregnancy dashboard data</td></tr>
<tr><td>useCallback</td><td>Questionnaire navigation and stable callbacks</td></tr>
<tr><td>Navigation</td><td>Native stack navigate/replace/reset/goBack</td></tr>
<tr><td>Conditional rendering</td><td>Login email/phone modes, tracker history, loading states</td></tr>
<tr><td>Form validation</td><td>Screen-level checks plus utility validate functions</td></tr>
<tr><td>AsyncStorage</td><td>One central health JSON plus separate last pregnancy week</td></tr>
</table>

<h2>10. Major screen-wise behavior</h2>
<table><tr><th>Area</th><th>What it does</th></tr>
<tr><td>Home</td><td>Pregnancy due-date progress, baby size, timeline, embedded Pregnancy, Health, Journal, AI Chat, Profile-style sections</td></tr>
<tr><td>PregnancyWeek</td><td>Week 1-40 static content, navigation, AsyncStorage selected week</td></tr>
<tr><td>Health dashboard/trackers</td><td>Weight, BP, blood sugar, symptoms, mood, water and sleep CRUD</td></tr>
<tr><td>Medical</td><td>Appointments, ultrasound, test reports, vaccination, notes and medicine scheduling/reminders</td></tr>
<tr><td>Pregnancy tools</td><td>Contraction timer, kicks, daily tasks, hospital bag, due-date editing</td></tr>
<tr><td>Journal</td><td>Pregnancy journal entries persisted in healthData</td></tr>
<tr><td>AI Chat</td><td>Local FAQ keyword matching only; no external AI/API call</td></tr>
<tr><td>Period/Cycle</td><td>Calendar, period setup, fertility estimate, period entry exports in TrackingScreens; route registrations missing for several names</td></tr>
<tr><td>Profile</td><td>Date of birth persistence, photo UI, logout/delete, support routes and sharing</td></tr>
</table>

<h2>11. Important functions</h2>
<table><tr><th>Function</th><th>Purpose, trigger and result</th></tr>
<tr><td>HealthDataProvider loadHealthData</td><td>Runs at mount; reads AsyncStorage key, migrates/normalizes profiles, sets hydrated.</td></tr>
<tr><td>updateHealthData</td><td>Updates one key in active profile. Used by trackers/profile/privacy. Key userType is intentionally ignored to DEFAULT_USER_TYPE.</td></tr>
<tr><td>savePregnancyQuestionnaireDraft</td><td>Persists answers and question index before questionnaire completion.</td></tr>
<tr><td>savePregnancyQuestionnaire</td><td>Merges completed answers into active profile and saves; currently unreachable in complete handler.</td></tr>
<tr><td>PhoneAuthProvider.requestOtp</td><td>Checks Firebase configuration/cooldown/in-progress guard, calls Firebase signInWithPhoneNumber.</td></tr>
<tr><td>PhoneAuthProvider.verifyOtp</td><td>Confirms six-digit code using retained Firebase confirmation object.</td></tr>
<tr><td>getPregnancyProgress</td><td>Converts due date into week/day/trimester; used by dashboard, pregnancy tools and week UI.</td></tr>
<tr><td>getCycleSummary</td><td>Calculates next period and cycle day from period history and cycle length.</td></tr>
<tr><td>scheduleMedicineReminders</td><td>Schedules medicine and expiry notifications using Notifee.</td></tr>
<tr><td>getWeeklyHealthSummary</td><td>Aggregates seven-day weights, BP, blood sugar, symptoms, mood, water and sleep.</td></tr>
</table>

<h2>12. API, external calls and secrets</h2>
<p>No general REST/fetch/axios API is implemented in src. AI chat is local FAQ matching. Firebase is used for phone auth only. Education links are stored as source URLs, not fetched in app code. Secret values/API keys were not printed in this report.</p>
<p><code>android/app/google-services.json</code> and iOS <code>GoogleService-Info.plist</code> are documented as project-specific but absent in the inspected workspace; hence real Firebase configuration will require external setup.</p>

<h2>13. Android/iOS audit</h2>
<table><tr><th>File</th><th>Findings</th></tr>
<tr><td>AndroidManifest.xml</td><td>INTERNET and CAMERA permissions present. CAMERA request matches profile camera; location permission is not declared. Android allowBackup=false.</td></tr>
<tr><td>android/app/build.gradle</td><td>Debug keystore used for release. Google Services plugin applied only when google-services.json exists. Hermes enabled via gradle convention.</td></tr>
<tr><td>Info.plist</td><td>Camera/photo descriptions present. NSLocationWhenInUseUsageDescription is empty; no code import indicates location use, so remove or populate if location feature is added.</td></tr>
<tr><td>AppDelegate.swift</td><td>Standard RN 0.87 bundle startup, module name PregnancyAico.</td></tr>
</table>

<h2>14. Bugs and security findings</h2>
<table><tr><th>Severity</th><th>Exact area</th><th>Evidence</th></tr>${findingsHtml}</table>

<h2>15. Unused code report</h2>
<h3>A. Confirmed unused or obsolete</h3>
<ul>
<li><code>src/navigation/authstack.js</code> — file is empty and not imported; safe to remove, no runtime impact.</li>
<li><code>src/screens/LoginNewScreen.js</code> — no import/reference found; LoginScreens has commented import. Safe as an isolated screen candidate, but confirm if future shell uses it.</li>
<li><code>src/screens/FeatureScreen.js</code> — active for static routes; it is not unused.</li>
</ul>
<h3>B. Potentially unused requiring manual verification</h3>
<ul>
<li><code>src/screens/BabyDevelopmentScreen.js</code> — implementation exists but rootstack has no direct BabyDevelopment route; PregnancyWeek/Pregnancy tracking may cover it. Check runtime/navigation registration before removal.</li>
<li><code>src/components/baby/*</code> and some <code>components/dashboard/*</code> — verify because several screens use PregnancyDashboard and week components, while duplicate baby-card variants may not be referenced.</li>
<li><code>src/screens/Health/HealthDashboardScreen.js</code> — embedded usage exists via HomeScreen import, but verify standalone route usage.</li>
<li>Static routes/exports in <code>TrackingScreens.js</code> such as Cycle, Fertility and Recovery — some exports exist but lack current registrations.</li>
<li>Dependencies that appear only in package.json or native configuration: <code>react-native-new-app-screen</code>, image/video libraries, document picker and SVG need a targeted runtime/native usage check.</li>
</ul>

<h3>C. Active code that must not remove</h3>
<ul>
<li>App.js, index.js, rootstack.js, HealthDataContext.js, PhoneAuthContext.js, profileHealthData.js</li>
<li>PregnancyQuestionnaireScreen.js and pregnancyQuestionnaire.js even though current complete flow is broken</li>
<li>Health and medical services used to validate/save health records</li>
<li>Pregnancy week data/assets and Android/iOS native entry files</li>
</ul>

<h2>16. Confirmed unused imports and variables</h2>
<ul>
<li><code>BabyProgressCard.js</code>: imported <code>colors</code> unused.</li>
<li><code>BabyDevelopmentScreen.js</code>: <code>BABY_DEVELOPMENT_SOURCES</code> and <code>openSource</code> unused.</li>
<li><code>TrackingScreens.js</code>: <code>doctorAppointmentIcon</code> unused.</li>
<li><code>ProfileScreen.js</code>: <code>currentUserType</code> unused.</li>
<li><code>LoginNewScreen.js</code>: React import unused and it is not active.</li>
</ul>

<h2>17. Dependency report</h2>
<table><tr><th>Package</th><th>Version</th><th>Source references</th><th>Assessment</th></tr>${packageRows}</table>

<h2>18. Validation summary</h2>
<table><tr><th>Check</th><th>Result</th></tr>
<tr><td>Jest</td><td>15 suites passed, 67 tests passed</td></tr>
<tr><td>ESLint</td><td>Failed because of 3 errors and 52 warnings; 2 confirmed code errors plus one hook dependency error</td></tr>
<tr><td>PDF existence/open check</td><td>Generated PDF will be checked with file size and Chrome re-open.</td></tr>
</table>

<h2>19. Improvement recommendations</h2>
<ol>
<li>Remove the questionnaire navigateHome()+return bypass and restore save/validation path.</li>
<li>Register missing Cycle, LogPeriod and PeriodEntry routes or remove the dead navigation calls.</li>
<li>Fix release signing before production build.</li>
<li>Implement real email signup/login/password reset or clearly label demo-only local login.</li>
<li>Persist and initialize profile name/email/photo, or remove those fields from UI.</li>
<li>Fix useMemo/useEffect exhaustive-deps warnings and add notification subscription cleanup.</li>
<li>Add Firebase configuration to Android/iOS or prevent auth UI from appearing as if configured.</li>
<li>Add route-level tests for all registered and navigated route names.</li>
<li>Remove or quarantine confirmed unused LoginNewScreen and empty authstack.</li>
</ol>

<h2>20. Complete inventory</h2>
<p>This section enumerates workspace files inspected outside dependency/generated folders. Total project inventory: ${projectFiles.length} files (excluding generated dependency/build folders where the full tree is otherwise too large). Source folder: ${srcFiles.length} files. Source JavaScript: ${jsFiles.length} files. Assets: ${assetFiles.length} files.</p>
<table><tr><th>Exact path</th><th>Why it exists</th><th>Text lines</th></tr>${inventoryRows}</table>

<h2>21. Beginner glossary</h2>
<table><tr><th>Term</th><th>Simple explanation</th></tr>
<tr><td>Component</td><td>Reusable UI unit, for example a screen or a card.</td></tr>
<tr><td>Props</td><td>Data/callbacks passed from parent to child component.</td></tr>
<tr><td>State</td><td>Data that changes over time and re-renders UI.</td></tr>
<tr><td>Context</td><td>Global-like state shared without passing props at every level.</td></tr>
<tr><td>Hook</td><td>A React function such as useState/useEffect that adds behavior.</td></tr>
<tr><td>Navigation</td><td>Moving between screens and carrying route parameters.</td></tr>
<tr><td>AsyncStorage</td><td>Device-local key/value persistence.</td></tr>
<tr><td>Provider</td><td>Context wrapper that supplies state/functions to descendants.</td></tr>
<tr><td>Hydration</td><td>Finished loading saved data and restoring UI state.</td></tr>
<tr><td>OTP</td><td>One-time password sent to a phone for verification.</td></tr>
</table>

<h2>22. Final health summary</h2>
<p><strong>Overall status: High implementation detail, but not production-ready.</strong> The tests are strong, and the domain utilities/screens have substantial functionality. However, final questionnaire persistence is blocked, several cycle routes are unregistered, release Android signing is debug-based, email authentication is not real, and profile fields are partially non-persistent.</p>
`;

const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Pregnancy AI Companion Complete Code Documentation</title>
<style>
@page { size:A4; margin:16mm 14mm 16mm 14mm; }
body { font-family:"Segoe UI",Arial,sans-serif; color:#17131A; font-size:9.5pt; line-height:1.42; }
.cover { height:250mm; display:flex; flex-direction:column; justify-content:center; text-align:center; page-break-after:always; }
.cover h1 { color:#C94F73; font-size:32pt; margin:0 0 12mm; }
.cover h2 { color:#5D5360; font-size:16pt; font-weight:500; }
.cover .meta { margin-top:30mm; color:#777; }
h2 { color:#C94F73; border-bottom:1px solid #F3C5D3; padding-bottom:4px; margin-top:18px; page-break-after:avoid; }
h3 { color:#6F4052; margin-top:12px; }
table { width:100%; border-collapse:collapse; margin:8px 0 12px; table-layout:fixed; }
th { background:#F7DCE6; color:#63384A; text-align:left; }
th,td { border:1px solid #E5CCD6; padding:5px; vertical-align:top; overflow-wrap:anywhere; }
tr:nth-child(even) td { background:#FFF9FB; }
.flow { border:1px solid #E3BEC9; background:#FFF7FA; padding:12px; text-align:center; font-weight:600; page-break-inside:avoid; }
.sev { display:inline-block; padding:2px 7px; border-radius:10px; font-weight:bold; }
.critical { background:#8B1E3F; color:white; }
.high { background:#F2A6AE; color:#55151F; }
.medium { background:#FFE09A; color:#684900; }
.low { background:#DDEECF; color:#38531F; }
code,pre { font-family:Consolas,"Courier New",monospace; background:#F7F3F5; }
pre { padding:8px; white-space:pre-wrap; }
.footer { position:fixed; bottom:-8mm; left:0; right:0; text-align:center; color:#999; font-size:8pt; }
</style></head><body>
<div class="footer"></div>
<section class="cover">
  <h1>Pregnancy AI Companion</h1>
  <h2>Complete Technical Code Audit &amp; Documentation</h2>
  <p>React Native Project • Full Workspace Review</p>
  <p class="meta">Generated: 19 November 2026<br/>Repository: anmolharitas1508-png/PregancyAico</p>
</section>
${importantSections}
</body></html>`;

const htmlPath = path.join(docsDir, 'Pregnancy_AI_Companion_Complete_Code_Documentation.html');
fs.writeFileSync(htmlPath, html, 'utf8');

console.log(JSON.stringify({
  htmlPath,
  projectFiles: projectFiles.length,
  srcFiles: srcFiles.length,
  jsFiles: jsFiles.length,
  assetFiles: assetFiles.length,
}, null, 2));
