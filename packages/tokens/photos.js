// Lifestyle photography used across the site and portal. All free under the Unsplash License
// (commercial use allowed, no fee, credit not required; we credit anyway on /credits).
// Hotlinked from images.unsplash.com, as Unsplash asks; img-src allows that host in the CSP.
// Alt text is written for what each photo shows here, not copied from Unsplash.

export const photos = {
  social: {
    id: 'photo-1611432580340-af48bd7549ed',
    alt: 'Two friends laughing together on a sofa',
    credit: 'alex starnes', page: 'https://unsplash.com/photos/tbYPDBChsZU', focus: 'center',
  },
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
    id: 'photo-1644210856548-76fbeb33fdba',
    alt: 'A man standing beside a black luxury car',
    credit: "I'M ZION", page: 'https://unsplash.com/photos/ZTzMyoWSzyg', focus: 'center',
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
  celebrate: {
    id: 'photo-1737649507334-92c9fa4beb7c',
    alt: 'Friends in festive dress smiling together at a celebration',
    credit: 'Eyo Archibong', page: 'https://unsplash.com/photos/QV1He79BVgc', focus: 'top',
  },
  friends: {
    id: 'photo-1622352496174-9e1d969b1945',
    alt: 'Four friends from different backgrounds laughing together at golden hour',
    credit: 'Crosby Hinze', page: 'https://unsplash.com/photos/EU-Oc9VQHRg', focus: 'center',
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
    id: 'photo-1649888216899-047093431441',
    alt: 'A woman training in a bright, airy loft gym',
    credit: 'SUNDAY II SUNDAY', page: 'https://unsplash.com/photos/fQNaadxn6i4', focus: 'center',
  },
};

/** Sized Unsplash URL (auto WebP/AVIF, cropped). */
export const photoUrl = (key, w, h) => {
  const p = photos[key];
  // Crop around faces when there are any (imgix), else keep the chosen focus.
  const crop = `&crop=faces,${p.focus === 'top' ? 'top' : 'center'}`;
  return `https://images.unsplash.com/${p.id}?auto=format&fit=crop&q=70&w=${w}${h ? `&h=${h}` : ''}${crop}`;
};

/** srcset for responsive images at a given aspect ratio (h/w). */
export const photoSrcset = (key, ratio, widths = [400, 700, 1000, 1400]) =>
  widths.map((w) => `${photoUrl(key, w, Math.round(w * ratio))} ${w}w`).join(', ');
