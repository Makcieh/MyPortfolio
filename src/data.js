// Portfolio content & configuration.
// Pinned repositories synced from https://github.com/Makcieh.
// GitHub does not expose a public unauthenticated REST/CORS endpoint for pinned
// repos, so keeping them here guarantees instant loading (including offline / file://).
window.PORTFOLIO_DATA = {
  name: 'Makci',
  fullName: 'Michael Angelo Geraldo Frio',
  githubUsername: 'Makcieh',
  githubProfileUrl: 'https://github.com/Makcieh',
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: 'Makcieh',
      url: 'https://github.com/Makcieh',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      handle: 'Michael Angelo Geraldo Frio',
      url: 'https://www.facebook.com/michael.geraldofrio/',
    },
  ],
  routes: {
    home: { title: 'Makci' },
    projects: { title: 'Projects — Makci' },
    experience: { title: 'Experience — Makci' },
    about: { title: 'About me — Makci' },
  },
  repos: [
    {
      title: 'Gamify',
      url: 'https://github.com/Makcieh/Gamify',
      description: 'Personal Game Library and Project Monitoring',
      language: 'JavaScript',
      languageColor: '#f1e05a',
    },
    {
      title: 'mmrApp',
      url: 'https://github.com/Makcieh/mmrApp',
      description: 'for 3d and t-shirt printing app',
      language: 'Dart',
      languageColor: '#00B4AB',
    },
    {
      title: 'LoanOwner',
      url: 'https://github.com/Makcieh/LoanOwner',
      description: 'Gamified Loan Tracker',
      language: 'Dart',
      languageColor: '#00B4AB',
    },
    {
      title: 'Salista',
      url: 'https://github.com/Makcieh/Salista',
      description: '',
      language: 'TypeScript',
      languageColor: '#3178c6',
    },
    {
      title: 'mmrPrinting',
      url: 'https://github.com/Makcieh/mmrPrinting',
      description: '',
      language: 'Dart',
      languageColor: '#00B4AB',
    },
    {
      title: 'AquaPure-app',
      url: 'https://github.com/Makcieh/AquaPure-app',
      description: '',
      language: 'TypeScript',
      languageColor: '#3178c6',
    },
  ],
};
