const fs = require('fs');
const path = require('path');
const readline = require('readline');

const configPath = path.join(
  __dirname,
  '..',
  'android',
  'app',
  'google-services.json',
);

const readApiKey = () => {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const apiKey = config.client?.[0]?.api_key?.[0]?.current_key;
  if (!apiKey) {
    throw new Error(`No api_key found in ${configPath}`);
  }
  return apiKey;
};

const ask = (question, {hidden = false} = {}) =>
  new Promise(resolve => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    if (hidden) {
      rl._writeToOutput = text => {
        if (text.includes(question)) {
          rl.output.write(text); 
        }
      };
    }
    rl.question(question, answer => {
      rl.close();
      if (hidden) {
        process.stdout.write('\n');
      }
      resolve(answer.trim());
    });
  });

const main = async () => {
  const apiKey = readApiKey();
  const email = process.env.FIREBASE_EMAIL || (await ask('Email: '));
  const password =
    process.env.FIREBASE_PASSWORD || (await ask('Password: ', {hidden: true}));

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email, password, returnSecureToken: true}),
    },
  );
  const data = await response.json();

  if (!response.ok) {
    const message = data.error?.message || response.statusText;
    console.error(`Firebase sign-in failed: ${message}`);
    if (/API_KEY|referer|blocked/i.test(message)) {
      console.error(
        'The API key may be restricted to the Android app. Log in from the app instead; the token is printed in the Metro terminal.',
      );
    }
    process.exitCode = 1;
    return;
  }

  console.log(`\nUID: ${data.localId}`);
  console.log(`Expires in: ${data.expiresIn} seconds\n`);
  console.log('Firebase ID Token:');
  console.log(data.idToken);
};

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

