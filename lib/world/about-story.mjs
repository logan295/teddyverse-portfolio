// Existing public portfolio copy and media, arranged as a four-stop About walk.
export const aboutStops = [
  {
    distance: 6,
    chapter: '01 / BASECAMP',
    title: 'Start in Montana.',
    copy: 'My name is Teddy Banker. I’m a photographer and director based in Montana.',
    detail:
      'Born in Boston. Raised in Portland, Oregon. Now based in Montana, with a BFA in Photography from Montana State University. This is a walk through the person behind the pictures.',
    inscription: 'PHOTOGRAPHER & DIRECTOR / MONTANA',
    next: 'Get out amongst it',
    media: [
      {
        src: '/world/photography/clean/teddy-07.webp',
        label: 'Montana river',
        width: 2500,
        height: 1667,
      },
      {
        src: '/world/photography/clean/teddy-16.webp',
        label: 'At camp',
        width: 2500,
        height: 1667,
      },
    ],
  },
  {
    distance: 18,
    chapter: '02 / OUTSIDE',
    title: 'Out amongst it.',
    copy: '“known to sleep in truck and not know what the next week holds. down to get amongst.”',
    detail:
      'The photographs move from river to wall, from open country to the people sharing it. Look for the scale of a place, and the small things happening inside it.',
    inscription: 'DOWN TO GET AMONGST.',
    next: 'Go behind the camera',
    media: [
      { src: '/world/home/cowboys.webp', label: 'At the rodeo', width: 2203, height: 1468 },
      {
        src: '/world/photography/clean/teddy-08.webp',
        label: 'Bouldering',
        width: 2500,
        height: 1667,
      },
      {
        src: '/world/photography/clean/teddy-12.webp',
        label: 'Waterfall',
        width: 2500,
        height: 1667,
      },
    ],
  },
  {
    distance: 30,
    chapter: '03 / ON LOCATION',
    title: 'Behind the camera.',
    copy: 'Photography for Ford x Google. Direction for Leatherman. Photography and art direction for a Keen spec. Ice climbing for Grivel.',
    detail:
      'One way of looking, across still photographs and moving images. Watch the Leatherman film, then follow the attention to people and place through Ford x Google and Grivel.',
    inscription: 'PHOTOGRAPHY / DIRECTION / ART DIRECTION',
    next: 'See where this leads',
    media: [
      {
        src: '/world/projects/clean/leatherman-film.webp',
        label: 'Leatherman / film',
        width: 1440,
        height: 1080,
        film: true,
      },
      {
        src: '/world/projects/clean/ford-x-google-1.webp',
        label: 'Ford x Google',
        width: 4000,
        height: 6000,
      },
      {
        src: '/world/projects/clean/grivel-0.webp',
        label: 'Grivel / Dark Machine',
        width: 3264,
        height: 4896,
      },
    ],
  },
  {
    distance: 42,
    chapter: '04 / KEEP GOING',
    title: 'Made for the sea.',
    copy: '“ships are safest at harbor but made for the sea”',
    detail:
      'The route ends; the invitation stays open. See the photographs, explore the projects, or get in touch about what comes next.',
    inscription: 'bankerbankerteddy@gmail.com',
    next: 'Walk the Gallery',
    media: [],
  },
];
export const ABOUT_END = 49;

export function aboutMediaPreview(src) {
  return src
    .replace('/world/photography/clean/', '/world/photography/preview/')
    .replace('/world/projects/clean/', '/world/projects/preview/');
}
