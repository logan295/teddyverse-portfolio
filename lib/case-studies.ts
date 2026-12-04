export const caseStudies = [
  {
    title: 'FORD X GOOGLE',
    slug: 'ford-x-google',
    href: 'https://www.teddybanker.me/ford-x-google',
    description:
      'From the longest off-road trail in the lower forty-eight. Ford and Google teamed up to map the entirety of the Trans American Trail from Oregon to North Carolina.',
    date: 'August 2025',
    place: 'United States of America',
    credits: [
      ['Photography', 'Teddy Banker'],
      ['Creative', 'Wieden + Kennedy NYC'],
      ['Production', 'Farm League'],
      ['Client', 'Ford x Google'],
    ],
    images: Array.from({ length: 10 }, (_, i) => `/world/projects/ford-x-google-${i}.jpg`),
  },
  {
    title: 'LEATHERMAN',
    slug: 'leatherman',
    href: 'https://www.teddybanker.me/leatherman',
    description: 'A project for Leatherman tools.',
    date: '',
    place: '',
    credits: [
      ['Director', 'Teddy Banker'],
      ['Cinematography', 'Declan-Saint Onge'],
    ],
    images: ['/world/projects/leatherman-0.jpg'],
  },
  {
    title: 'KEEN (spec)',
    slug: 'keen',
    href: 'https://www.teddybanker.me/keen',
    description:
      'A heritage Portland brand. I am a lifetime wearer of Keens and wanted to flex some creative muscles.',
    date: 'October 2025',
    place: 'Portland, Oregon',
    credits: [
      ['Photography', 'Teddy Banker'],
      ['Art direction', 'Teddy Banker'],
      ['Project', 'Spec'],
    ],
    images: Array.from({ length: 4 }, (_, i) => `/world/projects/keen-${i}.jpg`),
  },
  {
    title: 'GRIVEL — DARK MACHINE',
    slug: 'grivel',
    href: 'https://www.teddybanker.me/grivel',
    description: 'An ice climbing shoot for Grivel’s DARK MACHINE ICE TOOL.',
    date: 'Winter 2023 / 2024',
    place: 'Hyalite Canyon, Montana',
    credits: [['Photography', 'Teddy Banker']],
    images: Array.from({length:4},(_,i)=>`/world/projects/grivel-${i}.jpg`),
  },
];
