/**
 * Illustrated sample profile pictures (not real people), built as inline SVG
 * data URLs so they work everywhere without image files.
 */

interface AvatarOptions {
  bgFrom: string;
  bgTo: string;
  skin: string;
  hair: string;
  shirt: string;
  longHair?: boolean;
}

function avatar({ bgFrom, bgTo, skin, hair, shirt, longHair = false }: AvatarOptions): string {
  const backHair = longHair
    ? `<path d="M60 96C54 52 80 38 100 38s48 12 40 58l4 56c-14 8-26 2-28-12H84c-2 14-14 20-28 12z" fill="${hair}"/>`
    : "";
  const frontHair = longHair
    ? `<path d="M66 86c2-30 22-42 40-40 22 2 34 18 32 42-10-16-28-24-46-22-10 2-20 10-26 20z" fill="${hair}"/>`
    : `<path d="M65 86c-3-34 20-44 38-42 26 2 36 20 32 42-6-14-18-20-34-20-16 0-28 6-36 20z" fill="${hair}"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bgFrom}"/><stop offset="1" stop-color="${bgTo}"/></linearGradient></defs>
<rect width="200" height="200" fill="url(#b)"/>
<circle cx="160" cy="36" r="30" fill="#fff" fill-opacity=".12"/>
${backHair}
<path d="M26 200c4-46 36-64 74-64s70 18 74 64z" fill="${shirt}"/>
<path d="M84 136l16 18 16-18" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>
<rect x="88" y="110" width="24" height="32" rx="10" fill="${skin}" style="filter:brightness(.9)"/>
<ellipse cx="100" cy="90" rx="32" ry="37" fill="${skin}"/>
${frontHair}
<circle cx="88" cy="94" r="3" fill="#2b2140"/><circle cx="112" cy="94" r="3" fill="#2b2140"/>
<path d="M90 108q10 8 20 0" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const sampleAvatars = {
  alex: avatar({ bgFrom: "#a78bfa", bgTo: "#60a5fa", skin: "#f1c7a8", hair: "#3b2a20", shirt: "#1e1b4b" }),
  omar: avatar({ bgFrom: "#5eead4", bgTo: "#38bdf8", skin: "#c68863", hair: "#1c1917", shirt: "#0f172a" }),
  helen: avatar({ bgFrom: "#fcd34d", bgTo: "#f9a8d4", skin: "#f3d2bd", hair: "#78716c", shirt: "#1e3a8a", longHair: true }),
  david: avatar({ bgFrom: "#93c5fd", bgTo: "#c4b5fd", skin: "#e0ac8a", hair: "#57534e", shirt: "#334155" }),
  sofia: avatar({ bgFrom: "#f9a8d4", bgTo: "#c4b5fd", skin: "#d9a07a", hair: "#1f1530", shirt: "#7c3aed", longHair: true }),
};
