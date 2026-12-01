// Lifestyle photography used across the site and portal. All free under the Unsplash License
// (commercial use allowed, no fee, credit not required; we credit anyway on /credits).
// Hotlinked from images.unsplash.com, as Unsplash asks; img-src allows that host in the CSP.
// Alt text is written for what each photo shows here, not copied from Unsplash.
// Entries with `local` are our own AI-generated illustrations, self-hosted from /img/<local>-<w>.jpg
// (600, 1000, 1600 wide, 16:9). They show no real members, partners or winners.

export const photos = {
  fitness: {
    id: 'photo-1635863807845-add1be925a2f',
    alt: 'A smiling woman lifting two orange kettlebells',
    credit: 'April Laugh', page: 'https://unsplash.com/photos/Y0FzGSovFR4', focus: 'top',
  },
  fashion: {
    id: 'photo-1493655161922-ef98929de9d8',
    alt: 'Six women in white posing in front of a colourful mural',
    credit: 'Clarke Sanders', page: 'https://unsplash.com/photos/JpCOGj0uIlI', focus: 'center',
  },
  auto: {
    local: 'car-keys',
    alt: 'A smiling man handed the keys to his freshly detailed car',
    credit: 'Soft Life Syndicate (AI-generated illustration)', focus: 'center',
  },
  wellness: {
    id: 'photo-1677682692998-7db8c3245bc9',
    alt: 'A woman relaxing during a hot-stone spa treatment',
    credit: 'Iwaria Inc.', page: 'https://unsplash.com/photos/Bv826LRAgIc', focus: 'center',
  },
  travel: {
    id: 'photo-1586960805232-9ad00a8c0faf',
    alt: 'Camps Bay and the Twelve Apostles above a turquoise sea, Cape Town',
    credit: 'Sophie de Klerk', page: 'https://unsplash.com/photos/sd2PgusmQLw', focus: 'center',
  },
  friends: {
    local: 'rooftop-joburg',
    alt: 'Friends from different backgrounds laughing on a Johannesburg rooftop at sunset',
    credit: 'Soft Life Syndicate (AI-generated illustration)', focus: 'center',
  },
  dining: {
    id: 'photo-1681641092941-b1acee507ee0',
    alt: 'A mixed group of friends laughing over drinks at a dinner bar',
    credit: 'OurWhisky Foundation', page: 'https://unsplash.com/photos/N7lT_n1wxPQ', focus: 'center',
  },
  couple: {
    id: 'photo-1593066649113-f06dd77811df',
    alt: 'A couple embracing on a farm at golden hour',
    credit: 'Sincerely Media', page: 'https://unsplash.com/photos/1-_0dE1l2aQ', focus: 'center',
  },
  wine: {
    id: 'photo-1585803085621-7eea6581caec',
    alt: 'A man raising a glass of white wine at a tasting',
    credit: 'Elle Hughes', page: 'https://unsplash.com/photos/hErgu3X7gvY', focus: 'center',
  },
  winelands: {
    id: 'photo-1704037180905-d8c5bc1b1cdc',
    alt: 'Vineyards and mountains in Stellenbosch, Western Cape',
    credit: 'Matthias Wesselmann', page: 'https://unsplash.com/photos/gTL2Xhpnf3E', focus: 'center',
  },
  major: {
    local: 'gym-trainer',
    alt: 'A woman training with a personal trainer in a bright, high-end gym',
    credit: 'Soft Life Syndicate (AI-generated illustration)', focus: 'center',
  },
  phone: {
    id: 'photo-1757710436034-f1d7372ec1be',
    alt: 'The front and back of a new Pro iPhone in orange',
    credit: 'Igor Omilaev', page: 'https://unsplash.com/photos/X4S-G_Q9U9g', focus: 'center',
  },
  safari: {
    id: 'photo-1667987566780-3b31fa5485c8',
    alt: 'An infinity pool and deck at a safari lodge overlooking the bush',
    credit: 'Uzuri Safaris Tanzania', page: 'https://unsplash.com/photos/Ti9XCg6QOn4', focus: 'center',
  },
  car: {
    id: 'photo-1671719367451-7bf05ae9549c',
    alt: 'Keys held up in front of a new silver car',
    credit: 'Swansway Motor Group', page: 'https://unsplash.com/photos/tgUdTefRlSw', focus: 'center',
  },
};

/** Sized Unsplash URL (auto WebP/AVIF, cropped). */
const LOCAL_WIDTHS = [600, 1000, 1600];
export const photoUrl = (key, w, h) => {
  const p = photos[key];
  if (p.local) {
    // Pick the smallest self-hosted size that covers the request (callers crop with object-fit/background-size).
    const need = Math.max(w, h ? Math.round(h * 16 / 9) : 0);
    const size = LOCAL_WIDTHS.find((x) => x >= need) ?? LOCAL_WIDTHS[LOCAL_WIDTHS.length - 1];
    return `/img/${p.local}-${size}.jpg`;
  }
  // Crop around faces when there are any (imgix), else keep the chosen focus.
  const crop = `&crop=faces,${p.focus === 'top' ? 'top' : 'center'}`;
  return `https://images.unsplash.com/${p.id}?auto=format&fit=crop&q=70&w=${w}${h ? `&h=${h}` : ''}${crop}`;
};

/** srcset for responsive images at a given aspect ratio (h/w). */
export const photoSrcset = (key, ratio, widths = [400, 700, 1000, 1400]) =>
  photos[key].local ? LOCAL_WIDTHS.map((w) => `/img/${photos[key].local}-${w}.jpg ${w}w`).join(', ') : widths.map((w) => `${photoUrl(key, w, Math.round(w * ratio))} ${w}w`).join(', ');
