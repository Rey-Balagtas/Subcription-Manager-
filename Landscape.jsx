import React from "react";
function Forest({ base, color, size }) {
  return Array.from({ length: 180 }, (_, i) => {
    const x = i * 4,
      y = base - 0.00039 * x * x + Math.sin(x / 45) * 10 + Math.cos(x / 24) * 3;
    const h = size * (0.25 + Math.abs(Math.sin(i * 15.37)) ** 5) * (x / 720);
    return (
      <g key={i} transform={`translate(${x} ${y})`} fill={color}>
        <rect width="5" height="240" />
        <path
          transform={`scale(${h})`}
          d="M0 -1L.085 -.63 .044 -.66 .126 -.39 .076 -.42 .17 -.12 .104 -.15 .189 .04H-.189L-.104 -.15 -.17 -.12 -.076 -.42 -.126 -.39 -.044 -.66 -.085 -.63Z"
        />
      </g>
    );
  });
}
export default function Landscape() {
  return (
    <svg
      className="land"
      viewBox="0 0 720 260"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2=".15" y2="1">
          <stop stopColor="#93bcff" />
          <stop offset=".65" stopColor="#e4f1ff" />
        </linearGradient>
        <linearGradient id="mist">
          <stop stopColor="#e8f1ff" />
          <stop offset=".32" stopColor="#e8f1ff" stopOpacity=".92" />
          <stop offset=".74" stopColor="#e8f1ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="720" height="260" fill="url(#sky)" />
      <circle cx="544" cy="96" r="43" fill="#fffdee" />
      <path
        fill="#fff"
        opacity=".56"
        d="M310 94q26 -6 42 -5q15 -13 32 -7q22 -23 48 0q12 -2 22 6l56 6ZM560 61l44 -6q11 -12 23 -9q25 -28 48 0q12 -4 25 7l20 1v7Z"
      />
      <path
        fill="#97bcfa"
        d="M100 215L300 112 315 119 367 96 398 114 448 84 493 122 515 115 532 124 615 93 720 121V260H100Z"
      />
      <path
        fill="#6998f1"
        d="M220 241L373 133 402 147 477 108 508 138 553 151 584 134 648 74 668 91 689 81 720 109V260H220Z"
      />
      <path
        fill="#c4ddff"
        d="M575 144L648 74 668 91 689 81 662 117 667 101 649 90 634 118 636 101 622 119 620 112ZM418 142L477 108 508 138 477 118 467 134 469 120Z"
      />
      <path
        fill="#497ee7"
        d="M230 220L329 172 370 179 427 147 484 166 506 161 553 187 636 137 675 133 720 105V260H230Z"
      />
      <Forest color="#3366d4" base={327} size={29} />
      <Forest color="#204da9" base={365} size={59} />
      <Forest color="#143a8f" base={399} size={100} />
      <rect width="720" height="260" fill="url(#mist)" />
      <g stroke="#31559a" fill="none" strokeLinecap="round" strokeWidth="1.8">
        <path d="M455 52q6 -1 10 4q1 -6 8 -8M417 65q4 0 7 3q2 -4 6 -5M435 37q5 0 8 4q2 -5 7 -6" />
      </g>
    </svg>
  );
}
