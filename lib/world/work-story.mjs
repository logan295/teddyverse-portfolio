import media from './work-media.json' with { type: 'json' };
export const workChapters = [
  {
    title: 'FORD x GOOGLE',
    role: 'PHOTOGRAPHY',
    place: 'UNITED STATES / AUGUST 2025',
    href: 'https://www.teddybanker.me/ford-x-google',
    intro:
      'Ford and Google teamed up to map the entirety of the Trans American Trail, from Oregon to North Carolina.',
    credits: 'Photography: Teddy Banker. Creative: Wieden + Kennedy NYC. Production: Farm League.',
    headlines: [
      'A road across a country.',
      'The route opens up.',
      'Through the trees.',
      'Light on the road.',
      'The last light through.',
      'Into the mountains.',
      'At water level.',
      'A wider view.',
      'The road meets the sea.',
      'The people behind the miles.',
    ],
    captions: [
      'A mapping camera rides above the Ford. The work follows the Trans American Trail across the lower forty-eight.',
      'A convoy threads a mountain road. The vehicles become small against the scale of the landscape.',
      'Motion takes over: a vehicle passes beneath a canopy of green.',
      'The route narrows into darkness, with a shaft of light marking the way through.',
      'A vehicle cuts through a pool of light below a dark hillside.',
      'The convoy finds an open mountain track, with the valley falling away behind it.',
      'A river crossing brings the camera close to the spray and the front of the vehicle.',
      'The red vehicle sits beneath a broad sky, framed by the open country around it.',
      'The diagonal of the vehicle meets the movement of the surf.',
      'People gather beside the vehicles at the water. The sequence ends with the crew in the landscape.',
    ],
  },
  {
    title: 'LEATHERMAN',
    role: 'DIRECTION',
    place: 'A FILM FOR LEATHERMAN TOOLS',
    href: 'https://www.teddybanker.me/leatherman',
    intro: 'A project for Leatherman tools. Directed by Teddy Banker. Shot by Declan-Saint Onge.',
    credits: 'Director: Teddy Banker. Cinematography: Declan-Saint Onge.',
    headlines: ['Made at the workbench.'],
    captions: [
      'Watch the full Leatherman film in place. Directed by Teddy Banker; cinematography by Declan-Saint Onge.',
    ],
  },
  {
    title: 'KEEN (spec)',
    role: 'PHOTOGRAPHY / ART DIRECTION',
    place: 'PORTLAND, OREGON / OCTOBER 2025',
    href: 'https://www.teddybanker.me/keen',
    intro:
      'A heritage Portland brand. Teddy is a lifetime wearer of Keens and wanted to flex some creative muscles.',
    credits: 'Photography and art direction: Teddy Banker. Personal spec project.',
    headlines: [
      'A familiar shoe. A new angle.',
      "Don't leave me hanging.",
      'The shoe in motion.',
      "Walkin' on a dream.",
    ],
    captions: [
      'Get a grip. A close view of the shoe becomes a graphic, playful opening.',
      'A climbing shoe hangs from its hardware. The words become part of the photograph.',
      'Movement, texture and a close view of the shoe at work.',
      'The sequence closes on a graphic frame, with the shoe suspended in the light.',
    ],
  },
  {
    title: 'GRIVEL / DARK MACHINE',
    role: 'PHOTOGRAPHY',
    place: 'HYALITE CANYON, MONTANA / WINTER 2023-24',
    href: 'https://www.teddybanker.me/grivel',
    intro: "An ice climbing shoot for Grivel's DARK MACHINE ICE TOOL in Hyalite Canyon, Montana.",
    credits: 'Photography: Teddy Banker.',
    headlines: [
      'At the face of the ice.',
      'Inside the climb.',
      'The line up the wall.',
      'Back into the open.',
    ],
    captions: [
      'A climber and a vertical ribbon of ice set the scale of the shoot.',
      'The view moves close to the climber, the tools and the texture of the rock.',
      'The figure sits against the full height of the frozen wall.',
      'An open mountain frame closes this selection of work. Continue onto the About path to meet the person behind it.',
    ],
  },
];
let cursor = 20;
export const workTrail = [];
workChapters.forEach((chapter, project) => {
  chapter.start = workTrail.length;
  chapter.distance = -cursor;
  media[project].images.forEach((image, assetIndex) => {
    workTrail.push({
      ...image,
      project,
      assetIndex,
      index: workTrail.length,
      distance: -cursor,
      title: chapter.headlines[assetIndex],
      copy: assetIndex === 0 ? chapter.intro : chapter.captions[assetIndex],
      detail: chapter.captions[assetIndex],
    });

  });
  chapter.end = workTrail.length - 1;
  cursor += 36;
});
export const WORK_END = cursor - 18;
export function nearestWorkStop(distance) {
  let index = 0,
    best = Infinity;
  for (const s of workTrail) {
    const d = Math.abs(s.distance - distance);
    if (d < best) {
      best = d;
      index = s.index;
    }
  }
  return index;
}
export function nearestWorkScene(distance){let best=0;for(let i=1;i<workChapters.length;i++)if(Math.abs(workChapters[i].distance-distance)<Math.abs(workChapters[best].distance-distance))best=i;return best;}
export function workStep(index){const c=workChapters[workTrail[index].project+1];return c?{distance:c.distance,label:'Next project →',journey:null}:{distance:null,label:'Meet Teddy →',journey:'about'};}
