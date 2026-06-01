const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/{e2e,integration}/**/*.{spec,cy}.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/e2e.js',
    fixturesFolder: 'cypress/fixtures',
    screenshotsFolder: 'cypress/screenshots',
    videosFolder: 'cypress/videos',
    video: false,
    defaultCommandTimeout: 8000,
    env: {
      apiUrl: 'http://localhost:3010',
    },
    setupNodeEvents(on, config) {
      return config;
    },
  },
});
