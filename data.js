// Edit this file to add or change projects and certificates.
// Order matters: finished and ongoing work first, upcoming work last.
const PROJECTS = [
  {
    title: 'BioKeg', kind: 'Metabolic pathway finder', when: 'Sep 2025 – Present', status: 'Ongoing', img: 'img/tile-biokeg.webp',
    text: ['Name a substrate and a product, such as glucose and pyruvate, and BioKeg finds the KEGG pathway that connects them, with every reaction and enzyme in order.',
      'It maps user-supplied genes and enzymes to metabolic networks through standard KEGG identifiers, and opens the 3D structure of a chosen protein.'],
    tech: ['Python', 'KEGG API', 'REST APIs', 'Git', 'GitHub'],
    links: [['View the code', 'https://github.com/Avi-199LH/omics-structure-platform']],
    shots: [['img/biokeg-route.webp', 'BioKeg listing the steps of glycolysis from glucose to pyruvate'], ['img/biokeg-crossing.webp', 'BioKeg showing a route that crosses from glycolysis into the citric acid cycle']]
  },
  {
    title: 'GroCrop', kind: 'Crop diagnostics for farmers', when: 'Dec 2025', status: 'Smart India Hackathon 2025', img: 'img/tile-grocrop.webp',
    text: ['A mobile-first diagnostic interface built for Smart India Hackathon 2025.', 'Farmers submit soil and crop sample metadata and receive structured analytical reports through a FastAPI backend.'],
    tech: ['Flutter', 'Dart', 'FastAPI', 'Git', 'GitHub'],
    links: [['View the code', 'https://github.com/Avi-199LH/GroCrop_App']]
  },
  {
    title: 'GeoGuard', kind: 'Waste management detection app', when: 'Nov 2025', status: 'Built', img: 'img/tile-geoguard.webp',
    text: ['A full-stack reporting platform that connects citizens with municipal authorities.', 'Citizens capture geotagged images of dumped waste, and an administrative dashboard helps authorities prioritise what to clear.'],
    tech: ['Android Studio', 'FastAPI', 'Git', 'GitHub'],
    links: [['View the team code', 'https://github.com/arnavk29/AI-Based-Illegal-Dumping-Detector']]
  },
  {
    title: 'Sterilization Defense', kind: 'Microbiology tower-defense game', when: 'Oct 2026', status: 'Playable', img: 'img/tile-sterilization.webp',
    text: ['Microbes march towards your lab, and you pick the sterilization method that stops each one. Antibiotics do nothing to viruses, and endospores survive almost everything except an autoclave.',
      'It has 3 game modes, 6 defenses and 8 kinds of microbe, and runs in the browser on phones and computers.'],
    tech: ['HTML5 Canvas', 'CSS', 'JavaScript', 'Web Audio'],
    links: [['Play the game', 'https://avi-199lh.github.io/Sterilization_Defense/'], ['View the code', 'https://github.com/Avi-199LH/Sterilization_Defense']],
    shots: [['img/game-play.webp', 'Sterilization Defense during wave 3'], ['img/game-themes.webp', 'Four of the game’s visual themes']]
  },
  {
    title: 'Budget Tracker', kind: 'Personal finance app', when: 'Upcoming', upcoming: true, status: 'Upcoming', img: 'img/tile-budget.webp',
    text: ['An app for keeping track of a personal budget.'], tech: [], links: []
  },
  {
    title: 'Linux Security Lab', kind: 'Home lab on virtual machines', when: 'Upcoming', upcoming: true, status: 'Upcoming', img: 'img/tile-linuxlab.webp',
    text: ['A home lab of virtual machines for practising firewall configuration, SSH hardening and network traffic analysis.'],
    tech: ['Ubuntu Server', 'Kali Linux', 'Wireshark'], links: []
  },
  {
    title: 'Portable Home Server', kind: 'Self-hosted storage', when: 'Upcoming', upcoming: true, status: 'Upcoming', img: 'img/tile-homeserver.webp',
    text: ['A self-hosted server that is portable and secure enough to replace paid cloud storage.'], tech: [], links: []
  }
];

const CERTIFICATES = [
  { title: 'Certificate of Merit', kind: 'Best Poster Presenter, ICAIIS 2026', when: '10 – 11 Sep 2026', img: 'img/cert-icaiis.webp', issuer: 'Research and Development Cell, Lovely Professional University' },
  { title: 'BIO-CCU 2026', kind: 'National Conference on Bio-Based Carbon Capture and Utilization', when: '30 Oct – 1 Nov 2026', img: 'img/cert-bio-ccu.webp', issuer: 'IISER Mohali' },
  { title: 'BIOINNOVATE 2025', kind: 'Bridging Science and Society for Sustainable Development Goals', when: '30 – 31 Oct 2025', img: 'img/cert-bioinnovate.webp', issuer: 'School of Bioengineering and Biosciences, Lovely Professional University' }
];
