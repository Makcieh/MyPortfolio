// Portfolio content & configuration.
// Projects automatically load repositories owned and starred by githubUsername
// via the public GitHub REST API (newest starred first, cached for 5 minutes).
// The `repos` list below is the instant fallback when offline or rate-limited.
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
      title: 'mmrApp',
      url: 'https://github.com/Makcieh/mmrApp',
      description: 'for 3d and t-shirt printing app',
      language: 'Dart',
    },
    {
      title: 'Gamify',
      url: 'https://github.com/Makcieh/Gamify',
      description: 'Personal Game Library and Project Monitoring',
      language: 'JavaScript',
    },
    {
      title: 'AquaPure-app',
      url: 'https://github.com/Makcieh/AquaPure-app',
      description: '',
      language: 'TypeScript',
    },
    {
      title: 'assfiex_app_it14',
      url: 'https://github.com/Makcieh/assfiex_app_it14',
      description: '',
      language: 'Dart',
    },
    {
      title: 'IT26-LabExam-ResortWebsite-',
      url: 'https://github.com/Makcieh/IT26-LabExam-ResortWebsite-',
      description: 'IT26 - Laboratory Exam (Resort Website)',
      language: 'CSS',
    },
    {
      title: '',
      url: '',
      description: '',
      language: '',
    },
  ],
};
