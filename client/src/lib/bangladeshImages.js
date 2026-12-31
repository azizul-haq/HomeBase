/**
 * Centralized registry of authentic Bangladeshi / Dhaka residential apartment imagery.
 * Local curated Dhaka photographs live under /public/images/ so they load instantaneously
 * and never break or fall back to non-Bangladeshi stock buildings.
 */
export const BD_APARTMENT_IMAGES = {
  // Twilight Dhaka residential apartment skyline
  dhakaSkyline: {
    src: '/images/hero-dhaka-skyline.jpg',
    alt: 'Twilight skyline of residential apartment buildings in Dhaka, Bangladesh',
  },
  // Contemporary luxury Dhaka apartment courtyard & entrance (Gulshan/Banani architectural style)
  modernLobby: {
    src: '/images/hero-apartment-bg.jpg',
    alt: 'Modern Bangladeshi residential apartment entrance courtyard in Dhaka',
  },
  // Classic Dhaka multi-tower residential housing complex
  dhakaComplex: {
    src: '/images/dhaka-hero-apartments.jpg',
    alt: 'Multi-story residential apartment complex in Dhaka, Bangladesh',
  },
  // Contemporary Dhaka residential facades with greenery & red-brick architectural accents
  towerOne: {
    src: '/images/dhaka-building-1.webp',
    alt: 'Contemporary green-balcony residential apartment building in Dhaka',
  },
  towerTwo: {
    src: '/images/dhaka-building-2.webp',
    alt: 'Modern high-rise residential apartment facade in Dhaka, Bangladesh',
  },
  towerThree: {
    src: '/images/dhaka-building-3.webp',
    alt: 'Terracotta brick and concrete residential apartment building in Dhaka',
  },
};

export default BD_APARTMENT_IMAGES;
