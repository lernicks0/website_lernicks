// Hand-drawn stationery. Each drawing occurs once per page.
function stationery(kind) {
  const art = {
    note: `<defs>
      <linearGradient id="memo" x2=".25" y2="1"><stop stop-color="#ffed99"/><stop offset="1" stop-color="#ffcc51"/></linearGradient>
      <linearGradient id="wood" x2="1" y2="0"><stop stop-color="#ffa13b"/><stop offset=".4" stop-color="#ffbc63"/><stop offset=".41" stop-color="#ff8d2b"/><stop offset="1" stop-color="#ed6617"/></linearGradient>
    </defs>
    <g transform="rotate(-9 90 78)">
      <rect x="36" y="27" width="102" height="103" rx="12" fill="#e9a235"/>
      <rect x="36" y="24" width="102" height="103" rx="12" fill="#fff1b6"/>
      <rect x="36" y="22" width="102" height="103" rx="12" fill="#f4b947"/>
      <rect x="36" y="19" width="102" height="103" rx="12" fill="#ffed99"/>
      <path d="M36 31q0-12 12-12h78q12 0 12 12v62l-30 29H48q-12 0-12-12z" fill="url(#memo)" stroke="#ffc04d"/>
      <path d="M108 122V104q0-11 11-11h19z" fill="#fff8cb"/>
      <path d="M55 51h57M55 67h43M55 83h31" fill="none" stroke="#d99833" stroke-width="5" stroke-linecap="round"/>
    </g>
    <g transform="translate(151 24) rotate(37)">
      <rect x="-10" y="0" width="20" height="91" rx="6" fill="url(#wood)"/>
      <path d="M-10 15V6q0-6 6-6h8q6 0 6 6v9z" fill="#fc7865"/>
      <path fill="#ffac94" d="M-7 14V6q0-5 4-5h1v13z"/>
      <path fill="#e8f1ff" d="M-10 14h20v8h-20z"/><path fill="#9ab0cd" d="M2 14h8v8H2z"/>
      <path fill="#ffe0ad" d="M-10 85l5 2 5-2 5 2 5-2-8 19h-4z"/>
      <path fill="#4d4755" d="M-4 99h8l-3 7h-2z"/>
    </g>`,
    tbl: `<defs>
      <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#64cdeb"/><stop offset="1" stop-color="#e3fff9"/></linearGradient>
      <linearGradient id="hill" x2=".7" y2="1"><stop stop-color="#54d5ac"/><stop offset="1" stop-color="#039385"/></linearGradient>
      <linearGradient id="film" x2="0" y2="1"><stop stop-color="#a5f4dc"/><stop offset="1" stop-color="#31b09e"/></linearGradient>
    </defs>
    <g transform="rotate(12 92 69)">
      <rect x="46" y="17" width="108" height="100" rx="12" fill="#23a99d"/>
      <rect x="46" y="14" width="108" height="100" rx="12" fill="url(#film)"/>
      <rect x="54" y="22" width="92" height="80" rx="6" fill="#67cec7"/>
    </g>
    <g transform="rotate(-9 84 81)">
      <rect x="26" y="34" width="118" height="99" rx="11" fill="#8bbec6"/>
      <rect x="26" y="31" width="118" height="99" rx="11" fill="#fff" stroke="#c5e5ef"/>
      <rect x="34" y="39" width="102" height="78" rx="5" fill="url(#sea)"/>
      <circle cx="110" cy="61" r="12" fill="#fff9dc"/><circle cx="110" cy="61" r="10" fill="#ffcf53"/>
      <path fill="#fff" d="M42 63q1-5 8-6 9-14 18-1 7 0 9 7z"/>
      <path fill="#76dcc4" d="M55 116l46-35q7-6 16 0l19 13v19q0 4-5 4z"/>
      <path fill="url(#hill)" d="M34 95l27-24q7-6 14 0l53 46H39q-5 0-5-5z"/>
      <path fill="#057d79" d="M68 68q4 0 7 3l53 46H90z" opacity=".26"/>
      <path fill="#158c82" d="M79 117l31-20q10-8 18-3l8 6v12q0 5-5 5z"/>
    </g>`,
    mk: `<defs>
      <linearGradient id="cover" x2=".6" y2="1"><stop stop-color="#a8b8ff"/><stop offset="1" stop-color="#6275df"/></linearGradient>
      <linearGradient id="page" x2=".4" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e1e7ff"/></linearGradient>
    </defs>
    <g transform="rotate(10 95 78)">
      <rect x="50" y="18" width="95" height="112" rx="11" fill="#5669d0"/>
      <rect x="50" y="15" width="95" height="112" rx="11" fill="url(#cover)"/>
    </g>
    <g transform="rotate(-8 85 77)">
      <path d="M38 32q0-11 11-11h56l27 27v72q0 11-11 11H49q-11 0-11-11z" fill="#a4b4f4"/>
      <path d="M38 29q0-11 11-11h56l27 27v72q0 11-11 11H49q-11 0-11-11z" fill="url(#page)" stroke="#c4ceff"/>
      <path fill="#abbcff" d="M105 18v18q0 9 9 9h18z"/>
      <path fill="#5f75de" d="M54 41h32v8h-3q0-4-5-4h-4v20l6 1v3H60v-3l6-1V45h-4q-5 0-5 4h-3z"/>
      <path stroke="#97a7e9" stroke-width="5" stroke-linecap="round" d="M57 82h56M57 94h46M57 106h29"/>
      <path fill="#5b6bdd" d="M102 94q0-4 4-4h14q4 0 4 4v44l-11-9-11 9z"/>
      <path fill="#8794ff" d="M102 94q0-4 4-4h7v39l-11 9z"/>
    </g>`
  };
  return `<svg aria-hidden="true" class="lake-art" viewBox="0 0 180 154" xmlns="http://www.w3.org/2000/svg">${art[kind]}</svg>`;
}
