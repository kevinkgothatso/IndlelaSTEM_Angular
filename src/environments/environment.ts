// Calls to /api are forwarded to the .NET API by proxy.conf.json during `ng serve`.
export const environment = {
  production: false,
  apiUrl: '/api',
  // Shown on the privacy notice (POPIA section 18) and in the footer.
  responsibleParty: 'Indlela', // the business that is responsible for the users' data
  contactEmail: 'matsekekk@gmail.com',
  // Cloudflare's public test key: always passes, on any address. Before going live, put the site key
  // of your own Turnstile widget here and its secret key in the API setting Turnstile:SecretKey.
  turnstileSiteKey: '1x00000000000000000000AA',
};
