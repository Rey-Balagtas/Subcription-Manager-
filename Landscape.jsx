import React, { memo } from "react";

function Pines({ start, end, base, slope, height, count, fill }) {
  return (
    <g fill={fill}>
      {Array.from({ length: count }, (_, i) => {
        const t = (i + 0.5 + Math.sin(i * 47) * 0.4) / count;
        const x = start + (end - start) * t;
        const y = base + slope * t + 5;
        const h =
          height *
          (0.18 + 0.82 * t) *
          (0.35 + 0.65 * Math.abs(Math.sin(i * 23.7)) ** 3);
        return (
          <use
            key={i}
            href="#pine"
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(h / 100).toFixed(3)})`}
          />
        );
      })}
    </g>
  );
}

function Landscape({ tall = false }) {
  return (
    <svg
      aria-hidden="true"
      className="land"
      viewBox={tall ? "85 -280 995 1260" : "0 220 1080 450"}
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient
          id="sky"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="-280"
          x2="0"
          y2="537"
        >
          <stop stopColor="#182970" />
          <stop offset=".40" stopColor="#3e61be" />
          <stop offset=".64" stopColor="#697fe0" />
          <stop offset=".76" stopColor="#aa9ce8" />
          <stop offset=".90" stopColor="#ffb7b1" />
          <stop offset="1" stopColor="#ffe3b6" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#ffedba" />
          <stop offset=".37" stopColor="#ffc4a2" stopOpacity=".86" />
          <stop offset="1" stopColor="#ffadc3" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="lake"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="537"
          x2="0"
          y2="950"
        >
          <stop stopColor="#ffceb4" />
          <stop offset=".14" stopColor="#efb9d4" />
          <stop offset=".42" stopColor="#908edc" />
          <stop offset="1" stopColor="#394f9f" />
        </linearGradient>
        <linearGradient id="summit" x2=".15" y2="1">
          <stop stopColor="#635ab4" />
          <stop offset="1" stopColor="#b48ac8" />
        </linearGradient>
        <linearGradient id="hills" x2="0" y2="1">
          <stop stopColor="#3852ae" />
          <stop offset="1" stopColor="#7274c7" />
        </linearGradient>
        <path
          id="pine"
          d="M0-100l3 19-1-1 4 11-3-1 6 12-5-3 6 11-4-1 7 11-6-2 7 10-6-1 8 12-6-2 9 13-9-3 10 11-18-4v10h-4V-8l-16 4 8-10-7 2 8-13-6 3 8-14-5 1 6-10-7 3 7-11-4 1 6-12-5 3 6-12-3 2 4-11-1 1Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0-280h1080v830H0z" />
      <ellipse fill="url(#light)" cx="795" cy="423" rx="355" ry="215" />
      <g fill="#fff" opacity=".75">
        {Array.from({ length: tall ? 85 : 21 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 293) % 1080}
            cy={tall ? -250 + ((i * 113) % 557) : 225 + ((i * 113) % 81)}
            r={i % 5 === 0 ? 1.8 : 0.95}
          />
        ))}
      </g>
      <g fill="#ffdfce" opacity=".5">
        <path d="M340 342q37-6 69-6 35-14 81-7 34 5 47 2 31-10 93 1l57 5-83 1-75 5Z" />
        <path d="M895 318q32 0 46-6 41-2 77-7l62 1v14l-64 3Z" />
        <path d="M658 365l62-6 67 2-38 3zM909 365l79-4 92 5v4Z" />
      </g>
      <circle cx="804" cy="398" r="54" fill="#fffcde" />
      <path
        fill="#fff3db"
        opacity=".68"
        d="M715 408l61-4 79 4 55-2-4 6-138 1Z"
      />
      <path
        fill="#c48dc1"
        d="M0 390l392 31 214-22 69 42 13-7 17 2 37-16 22 12 20-2 45 23 45-20 27 2 20-14 159-32v155H0Z"
      />
      <path
        fill="#fbb7b2"
        d="M663 448l79-28 22 12 18 1-29 2-18-5-25 15 1-7ZM813 461l61-28 27 2 20-14 37-3-57 31 5-8-27-2-26 16 4-8Z"
      />
      <path
        fill="url(#summit)"
        d="M0 381l283 38 107-39 34 16 19-5 31 21 62-25 15-14 12 2 23-19 15 7 18 18 11 1 33 37 13 1 32 23 40 13 36 30 37 6 104-64 29-30 17 3 30-26 13 8 13-3 31-28 22 8v178H0Z"
      />
      <path
        fill="#edacbb"
        d="M586 356l15 7 18 18 11 1 33 37 13 1 32 23 35 15-51-12-28-16 3 8-38-20-14-22-9-2-9-19-2 14-11-20-30 21 8-14Z"
      />
      <path
        fill="#ffd0bd"
        d="M530 393l21-20 12 2 23-19 15 7 18 18 11 1 30 34-33-25-4 7-15-15-7-14-4 3-11-12-25 21-5-3ZM913 444l41-46 17 3 30-26 13 8 13-3-16 10-13-5-16 24 1-7-23 17 5-13-10 2Z"
      />
      <path
        fill="#805fb0"
        d="M534 424l43-39-15 22 5 6-22 12 8-14ZM586 381l8 26 19 19 20 29-21-17-20-15-9-16-24 31 10-28Z"
      />
      <path
        fill="url(#hills)"
        d="M0 309l250 114 91-19 67 30 21-4 61 23 61-18 43 18 32-9 74 32 45 4 51 28 23-5 26-16 32-3 47-33 43-18 27-22 86-19v154H0Z"
      />
      <path
        fill="#4d5eb4"
        d="M0 403l239 16 164 49 42 2 33 17 62-14 106 25 75 6 79 29 56-23 60-25 19 4 61-33 84-57v148H0Z"
      />
      <path fill="url(#lake)" d="M0 537h1080v443H0z" />
      <path
        fill="#7978c8"
        opacity=".72"
        d="M0 537h734l16 15 43 5-77 4 16 15-67 14 24 13-190 41L0 701ZM825 550l82-13h173v104l-104-33-51-16 16-9-51-6-18-15 21-5Z"
      />
      <path
        fill="#fff4c8"
        d="M764 542h68l-21 3h-34ZM772 550h74l-28 3h-64ZM786 559h41l-27 3h-42ZM741 568h95l-25 3h-55ZM794 577h63l-41 3h-55ZM754 590h54l-23 4h-59ZM784 599h68l-24 4h-33ZM770 615h55l-23 4h-39ZM733 626h58l-30 4h-40ZM763 638h69l-41 4h-37ZM801 651h45l-27 4h-52ZM736 673h68l-20 4h-40ZM799 691h28l-40 4h-25ZM710 724h34l-25 3h-28Z"
      />
      <g fill="none" stroke="#fff0e5" strokeWidth="2.2" opacity=".48">
        <path d="M560 558h165m137 20h92m-308 30h89m-123 15h66m152 4h80m-131 42h185m-246 34h57m-243 23h128m-168-40h140m81 108h76m-224 18h138m-80 68h165" />
      </g>
      <path
        fill="#344d9f"
        d="M0 445l335 29 175 34 132 15 97 22-188 6 146 11-181 10L0 543ZM1080 448l-161 66-83 24 143 7-117 7 144 8 74-13Z"
      />
      <Pines
        start={724}
        end={343}
        base={543}
        slope={-52}
        height={48}
        count={83}
        fill="#344d9f"
      />
      <Pines
        start={851}
        end={1080}
        base={536}
        slope={-85}
        height={45}
        count={60}
        fill="#344d9f"
      />
      <path
        fill="#203b88"
        d="M0 405l355 73 252 96-28 6-171 3-144 15L0 569ZM1080 441L893 567l-42 9 85 2 144 8Z"
      />
      <Pines
        start={598}
        end={225}
        base={576}
        slope={-135}
        height={89}
        count={75}
        fill="#203b88"
      />
      <Pines
        start={898}
        end={1080}
        base={567}
        slope={-120}
        height={108}
        count={39}
        fill="#203b88"
      />
      <path
        fill="#172e70"
        d="M0 470l203 46 163 51 149 62-189 9 211 10-253 49L0 687ZM1080 504l-54 45-135 78-43 9 72 5 160 17Z"
      />
      <Pines
        start={500}
        end={92}
        base={628}
        slope={-146}
        height={130}
        count={54}
        fill="#172e70"
      />
      <Pines
        start={885}
        end={1080}
        base={632}
        slope={-112}
        height={142}
        count={36}
        fill="#172e70"
      />
      <g fill="#11265a">
        <path d="M0 505l406 172 141 75 69 20-76 15 197 32 343 96v65H0ZM1080 580l-160 112-80 17 240 9Z" />
        <Pines
          start={585}
          end={173}
          base={770}
          slope={-193}
          height={230}
          count={48}
        />
        <Pines
          start={945}
          end={1080}
          base={682}
          slope={-93}
          height={238}
          count={16}
        />
        <use href="#pine" transform="translate(1028 638) scale(2.6)" />
        <use href="#pine" transform="translate(986 669) scale(1.9)" />
        <use href="#pine" transform="translate(948 688) scale(1.35)" />
      </g>
      {tall && (
        <g fill="#0c1c4b">
          <path d="M0 643l277 22 189 120 197 170 417-192v217H0Z" />
          <Pines
            start={648}
            end={200}
            base={955}
            slope={-290}
            height={309}
            count={56}
          />
          <Pines
            start={664}
            end={1080}
            base={955}
            slope={-190}
            height={265}
            count={55}
          />
        </g>
      )}
      <path
        d="M643 329q14-3 22 5 3-13 19-17m-68 34q10-3 16 3 3-9 14-11m53-36q8-2 12 3 3-7 10-9"
        fill="none"
        stroke="#303874"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
export default memo(Landscape);
