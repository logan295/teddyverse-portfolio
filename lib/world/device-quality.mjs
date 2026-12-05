/** Keep the same world/content on phones with bounded GPU cost. */
export function worldQuality({ width = 1280, height = 720, coarse = false } = {}) {
  const mobile = coarse || width <= 767 || (width <= 1024 && height <= 500);
  return {
    mobile,
    dpr: mobile ? 1.25 : 1.5,
    minDpr: mobile ? 1 : 1.25,
    maxDpr: mobile ? 1.25 : 1.5,
    samples: mobile ? 0 : 2,
    shadowSize: mobile ? 1024 : 2048,
    photoBudget: (mobile ? 36 : 72) * 1024 * 1024,
  };
}
