// Feature screen icons (48×48 SVG), keyed by route name.
// Ink strokes use INK so dark mode can swap them for a light colour.
export const FEATURE_ICON_INK = '#2B1B4D';

// The icons sit on colors.iconTile, which is light in both themes, so they
// keep their dark outline. On a dark background pass `onDark` to draw the
// outline in `ink` instead, or it would vanish.
export const themeIconXml = (xml, {onDark, ink}) =>
  xml && onDark ? xml.split(FEATURE_ICON_INK).join(ink) : xml;

export const featureIcons = {
  Cycle:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M7 24a17 17 0 1 0 34 0a17 17 0 1 0 -34 0z" fill="#FFC7DD"/><path d="M40.500 20A17 17 0 1 0 41 25" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M41.500 11v9h-9" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 15.55C27.25 20.1 30.5 23.35 30.5 26.6A6.5 6.5 0 0 1 17.5 26.6C17.5 23.35 20.75 20.1 24 15.55z" fill="#E0246F"/></svg>',
  PubertyEducation:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M24 42V22" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 32c-10 0-16-5-16-14 10 0 16 5 16 14z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 23c0-10 6-15 17-15 0 10-6 15-17 15z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M14 42h20" fill="none" stroke="#E0246F" stroke-width="2.75"/></svg>',
  HelpCenter:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 24a17.5 17.5 0 1 0 35.0 0a17.5 17.5 0 1 0 -35.0 0z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M19 19a5 5 0 1 1 7.500 4.500c-1.700 1-2.500 2-2.500 4" fill="none" stroke="#E0246F" stroke-width="2.75"/><path d="M22 33a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z" fill="#E0246F"/></svg>',
  LogPeriod:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M13 10h22a6 6 0 0 1 6 6v19a6 6 0 0 1 -6 6h-22a6 6 0 0 1 -6 -6v-19a6 6 0 0 1 6 -6z" fill="#FFFFFF" stroke="#2B1B4D" stroke-width="2.5"/><path d="M7 19v-3a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v3z" fill="#FFC7DD"/><path d="M13 10h22a6 6 0 0 1 6 6v19a6 6 0 0 1 -6 6h-22a6 6 0 0 1 -6 -6v-19a6 6 0 0 1 6 -6z" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M7 19h34M16 6v8M32 6v8" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 23C26.5 26.5 29 29 29 31.5A5 5 0 0 1 19 31.5C19 29 21.5 26.5 24 23z" fill="#E0246F"/></svg>',
  PeriodEducation:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M24 13c-4-4-10-5-18-5v27c8 0 14 1 18 5z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 13c4-4 10-5 18-5v27c-8 0-14 1-18 5z" fill="#FFFFFF" stroke="#2B1B4D" stroke-width="2.5"/><path d="M11.5 16q5 .6 7.5 2.2M11.5 23q5 .6 7.5 2.2" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M33 16.02C35.3 19.24 37.6 21.54 37.6 23.84A4.6 4.6 0 0 1 28.4 23.84C28.4 21.54 30.7 19.24 33 16.02z" fill="#E0246F"/></svg>',
  Pregnancy:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 9a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M20 18c-4.500 0-7 3-7 7v8h4v9h10v-8c6 0 10-3 10-8s-4-7-9-7.500c-2-.500-4-.500-8-.500z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M27 29.92C20.92 26.12 23.58 21.37 27 24.79C30.42 21.37 33.08 26.12 27 29.92z" fill="#E0246F"/></svg>',
  PrivacyPolicy:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M24 5l15 6v12c0 10-6 16-15 20-9-4-15-10-15-20V11z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M20 22h8a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-5a3 3 0 0 1 3 -3z" fill="#E0246F"/><path d="M20 22v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#E0246F" stroke-width="2.75"/></svg>',
  Profile:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 15a8.5 8.5 0 1 0 17.0 0a8.5 8.5 0 1 0 -17.0 0z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M8 42c0-9 7-14 16-14s16 5 16 14z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 39.24C18.24 35.64 20.76 31.14 24 34.38C27.24 31.14 29.76 35.64 24 39.24z" fill="#E0246F"/></svg>',
  Recovery:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M24 39C13 40 5 32 5 20c6 0 11 2 14 6" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 39c11 1 19-7 19-19-6 0-11 2-14 6" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 8c8 8 8 22 0 31-8-9-8-23 0-31z" fill="#FFFFFF" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 28.24C18.24 24.64 20.76 20.14 24 23.38C27.24 20.14 29.76 24.64 24 28.24z" fill="#E0246F"/></svg>',
  TermsOfService:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6h14l10 10v21a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5z" fill="#FFFFFF" stroke="#2B1B4D" stroke-width="2.5"/><path d="M29 6v6a4 4 0 0 0 4 4h6z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M17 23h14M17 29.500h14" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M17 36h7" fill="none" stroke="#E0246F" stroke-width="2.75"/></svg>',
  Timeline:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M11 10v28" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M6.5 10a4.5 4.5 0 1 0 9.0 0a4.5 4.5 0 1 0 -9.0 0z" fill="#E0246F"/><path d="M7 24a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z" fill="#FFFFFF" stroke="#2B1B4D" stroke-width="2.5"/><path d="M7 38a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z" fill="#FFFFFF" stroke="#2B1B4D" stroke-width="2.5"/><path d="M25 6h13a4 4 0 0 1 4 4v0a4 4 0 0 1 -4 4h-13a4 4 0 0 1 -4 -4v0a4 4 0 0 1 4 -4z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M25 20h7a4 4 0 0 1 4 4v0a4 4 0 0 1 -4 4h-7a4 4 0 0 1 -4 -4v0a4 4 0 0 1 4 -4z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M25 34h13a4 4 0 0 1 4 4v0a4 4 0 0 1 -4 4h-13a4 4 0 0 1 -4 -4v0a4 4 0 0 1 4 -4z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/></svg>',
  Insight:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M18 34c0-4-7-7-7-15a13 13 0 0 1 26 0c0 8-7 11-7 15z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M19 38.500h10M21.500 43h5" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 23.95C15.2 18.45 19.05 11.57 24 16.52C28.95 11.57 32.8 18.45 24 23.95z" fill="#E0246F"/></svg>',
  Tools:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 27a15.5 15.5 0 1 0 31.0 0a15.5 15.5 0 1 0 -31.0 0z" fill="#FFC7DD" stroke="#2B1B4D" stroke-width="2.5"/><path d="M19.500 5h9M24 5v6M36 13l3-3" fill="none" stroke="#2B1B4D" stroke-width="2.5"/><path d="M24 18.500V27l5.500 4" fill="none" stroke="#E0246F" stroke-width="2.75"/></svg>',
};
