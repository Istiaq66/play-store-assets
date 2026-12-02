// Ready-made designs: colors, decoration and layouts in one pick. They leave
// the app name, tagline, icon background and logo tile alone, since those
// belong to the brand rather than the look of the store listing.

export const PRESETS = {
  forest: {
    label: 'Forest sunrise',
    background: '#0f5233', text: '#f4f5eb', muted: '#d7e8dc', accent: '#e0ac4a', frame: '#0b1a12',
    decor: 'sunrise', decorMatchAccent: true, decorOpacity: 1,
    layout: 'bleed', captionAlign: 'left', featureLayout: 'phoneRight',
  },
  midnight: {
    label: 'Midnight',
    background: '#141b3c', text: '#f5f3ff', muted: '#c3c7e8', accent: '#ffd166', frame: '#06091a',
    decor: 'night', decorMatchAccent: true, decorOpacity: 1,
    layout: 'device', captionAlign: 'center', featureLayout: 'phoneLeft',
  },
  sunset: {
    label: 'Sunset glow',
    background: '#b93a0b', text: '#fff7ed', muted: '#ffedd5', accent: '#fde047', frame: '#431407',
    decor: 'glow', decorMatchAccent: true, decorOpacity: 0.8,
    layout: 'tilt', captionAlign: 'left', featureLayout: 'twoPhones',
  },
  ocean: {
    label: 'Ocean',
    background: '#0b4f6c', text: '#f0fbff', muted: '#cdeefa', accent: '#5ee1e6', frame: '#04202c',
    decor: 'waves', decorMatchAccent: true, decorOpacity: 1,
    layout: 'deviceBleed', captionAlign: 'center', featureLayout: 'phoneRight',
  },
  paper: {
    label: 'Paper (light)',
    background: '#f6f1e7', text: '#1f1d1a', muted: '#5b5650', accent: '#e4572e', frame: '#1f1d1a',
    decor: 'dots', decorMatchAccent: true, decorOpacity: 0.6,
    layout: 'deviceBleed', captionAlign: 'left', featureLayout: 'phoneRight',
  },
  candy: {
    label: 'Candy',
    background: '#d6336c', text: '#ffffff', muted: '#ffe3ec', accent: '#ffd23f', frame: '#3b0d1f',
    decor: 'confetti', decorMatchAccent: true, decorOpacity: 1,
    layout: 'bleedTop', captionAlign: 'center', featureLayout: 'twoPhones',
  },
  violet: {
    label: 'Violet rings',
    background: '#4b32b8', text: '#ffffff', muted: '#e2dbff', accent: '#b9a8ff', frame: '#1d1147',
    decor: 'rings', decorMatchAccent: true, decorOpacity: 1,
    layout: 'device', captionAlign: 'left', featureLayout: 'phoneRight',
  },
  aurora: {
    label: 'Aurora gradient',
    background: '#1b2a6b', background2: '#0f8f8a', bgStyle: 'diagonal',
    text: '#ffffff', muted: '#d6f5f2', accent: '#7cf2c9', frame: '#0a1030',
    decor: 'sparkles', decorMatchAccent: true, decorOpacity: 0.9,
    layout: 'tiltRight', captionAlign: 'left', featureLayout: 'threePhones',
  },
  mint: {
    label: 'Mint (light)',
    background: '#e8f7ef', background2: '#c9ecd9', bgStyle: 'linear',
    text: '#12372a', muted: '#3d6152', accent: '#2bb673', frame: '#12372a',
    decor: 'blobs', decorMatchAccent: true, decorOpacity: 1,
    layout: 'deviceBelow', captionAlign: 'center', featureLayout: 'centered',
  },
  coffee: {
    label: 'Coffee',
    background: '#3b2418', background2: '#24150e', bgStyle: 'radial',
    text: '#fbf1e6', muted: '#e6d3c0', accent: '#d9a066', frame: '#140b06',
    decor: 'rings', decorMatchAccent: true, decorOpacity: 0.7,
    layout: 'device', captionAlign: 'center', featureLayout: 'tilted',
  },
  neon: {
    label: 'Neon grid',
    background: '#0d0221', background2: '#2a0a4a', bgStyle: 'linear',
    text: '#ffffff', muted: '#d9c9ff', accent: '#ff2ec4', frame: '#05010f',
    decor: 'grid', decorMatchAccent: true, decorOpacity: 1,
    layout: 'fullWidth', captionAlign: 'left', featureLayout: 'phoneRight',
  },
  split: {
    label: 'Two-tone',
    background: '#f2c14e', background2: '#1f2a44', bgStyle: 'split',
    text: '#1f2a44', muted: '#3a4560', accent: '#f78154', frame: '#1f2a44',
    decor: 'none', decorMatchAccent: true, decorOpacity: 1,
    layout: 'tilt', captionAlign: 'left', featureLayout: 'phoneLeft',
  },
  mono: {
    label: 'Monochrome',
    background: '#111111', text: '#ffffff', muted: '#bdbdbd', accent: '#ffffff', frame: '#2a2a2a',
    decor: 'stripes', decorMatchAccent: true, decorOpacity: 0.25,
    layout: 'bleed', captionAlign: 'center', featureLayout: 'phoneLeft',
  },
};
