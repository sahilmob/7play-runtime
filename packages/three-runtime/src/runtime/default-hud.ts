export const DEFAULT_JOYSTICK_SIZE = 112;
export const DEFAULT_TUTORIAL_FPS = 3;
export const DEFAULT_TUTORIAL_FRAME_WIDTH = 220;
export const DEFAULT_TUTORIAL_FRAME_HEIGHT = 180;

export function createDefaultJoystickBaseSprite(): string {
  return svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
      <defs>
        <radialGradient id="baseFill" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#0f172a" stop-opacity="0.14"/>
          <stop offset="44%" stop-color="#0f172a" stop-opacity="0.2"/>
          <stop offset="46%" stop-color="#0f172a" stop-opacity="0.06"/>
          <stop offset="57%" stop-color="#0f172a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="56" cy="56" r="50" fill="url(#baseFill)"/>
      <circle cx="56" cy="56" r="50" fill="none" stroke="#0f172a" stroke-opacity="0.12" stroke-width="3"/>
      <circle cx="56" cy="56" r="30" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="2"/>
    </svg>
  `);
}

export function createDefaultJoystickThumbSprite(): string {
  return svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
      <defs>
        <radialGradient id="thumbFill" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="42%" stop-color="#e2e8f0"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </radialGradient>
      </defs>
      <circle cx="30" cy="30" r="28" fill="url(#thumbFill)"/>
      <circle cx="30" cy="30" r="28" fill="none" stroke="#0f172a" stroke-opacity="0.15" stroke-width="2"/>
      <circle cx="22" cy="18" r="8" fill="#ffffff" fill-opacity="0.44"/>
    </svg>
  `);
}

export function createDefaultTutorialSpriteSheet(): string {
  return svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" width="440" height="180" viewBox="0 0 440 180">
      <defs>
        <filter id="shadow">
          <feOffset dx="0" dy="4"/>
          <feColorMatrix type="matrix" values="0 0 0 0 0.17 0 0 0 0 0.12 0 0 0 0 0.1 0 0 0 0.42 0"/>
        </filter>
      </defs>
      <g transform="translate(0 0)">
        <rect x="0" y="0" width="220" height="180" rx="22" fill="#725640"/>
        <text x="110" y="46" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="16" fill="#ffffff" filter="url(#shadow)">SWIPE TO MOVE</text>
        <path d="M72 103c0-19 15-34 34-34 12 0 22 6 28 15 6-9 16-15 28-15 19 0 34 15 34 34s-15 34-34 34c-12 0-22-6-28-15-6 9-16 15-28 15-19 0-34-15-34-34zm18 0c0 9 7 16 16 16 8 0 15-7 22-16-7-9-14-16-22-16-9 0-16 7-16 16zm58 0c7 9 14 16 22 16 9 0 16-7 16-16s-7-16-16-16c-8 0-15 7-22 16z" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <g transform="translate(164 126) rotate(-14)">
          <path d="M0 26c0-5 4-9 9-9 4 0 7 2 8 5l1-18c0-2 2-4 4-4s4 2 4 4v10c1-1 2-1 4-1 2 0 4 2 4 4v3c1-1 2-1 4-1 2 0 4 2 4 4v5c1-1 2-1 4-1 2 0 4 2 4 4v10c0 13-9 22-22 22H21C8 64 0 55 0 42Z" fill="#f9ece1" stroke="#ffffff" stroke-width="3"/>
        </g>
      </g>
      <g transform="translate(220 0)">
        <rect x="0" y="0" width="220" height="180" rx="22" fill="#725640"/>
        <text x="110" y="46" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="16" fill="#ffffff" filter="url(#shadow)">SWIPE TO MOVE</text>
        <path d="M72 103c0-19 15-34 34-34 12 0 22 6 28 15 6-9 16-15 28-15 19 0 34 15 34 34s-15 34-34 34c-12 0-22-6-28-15-6 9-16 15-28 15-19 0-34-15-34-34zm18 0c0 9 7 16 16 16 8 0 15-7 22-16-7-9-14-16-22-16-9 0-16 7-16 16zm58 0c7 9 14 16 22 16 9 0 16-7 16-16s-7-16-16-16c-8 0-15 7-22 16z" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <g transform="translate(176 120) rotate(-6)">
          <path d="M0 26c0-5 4-9 9-9 4 0 7 2 8 5l1-18c0-2 2-4 4-4s4 2 4 4v10c1-1 2-1 4-1 2 0 4 2 4 4v3c1-1 2-1 4-1 2 0 4 2 4 4v5c1-1 2-1 4-1 2 0 4 2 4 4v10c0 13-9 22-22 22H21C8 64 0 55 0 42Z" fill="#f9ece1" stroke="#ffffff" stroke-width="3"/>
        </g>
      </g>
    </svg>
  `);
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.replace(/\s+/g, " ").trim())}`;
}
