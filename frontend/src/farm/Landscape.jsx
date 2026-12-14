// Fixed coordinates keep the roads, buildings and vehicles aligned at every scale.
const plots = [
  'M93 55 L435 73 Q453 75 447 96 L400 296 Q397 312 378 311 L30 282 Q11 280 17 263 L73 68 Q77 54 93 55Z',
  'M553 65 L911 32 Q931 30 937 49 L992 263 Q997 281 979 284 L515 319 Q499 320 502 300 L534 84 Q537 67 553 65Z',
  'M25 395 L380 403 Q396 404 400 421 L448 634 Q452 650 435 653 L12 697 Q-4 698 -3 678 L7 414 Q8 395 25 395Z',
];
const crops = [
  ['#ac792f', '#e8ac43', '#ffda72', '#ffe8a6', 30],
  ['#48723b', '#7da943', '#afd560', '#cce883', -34],
  ['#99552f', '#c87d47', '#e79e5e', '#f2b37a', 81],
];
const roads = [
  'M520 -50 Q482 116 449 314 Q441 353 451 399 L535 770',
  'M-60 313 Q296 366 474 355 L1060 309',
  'M481 560 Q489 590 538 589 L1040 570',
];

function Tree({ x, y, s = 1, pine = false }) {
  return <use href={pine ? '#fir' : '#oak'} transform={`translate(${x} ${y}) scale(${s})`} />;
}
function Grove({ x, y, n, dx = 26, dy = 2 }) {
  return Array.from({ length: n }, (_, i) => (
    <Tree
      key={i}
      x={x + i * dx}
      y={y + i * dy + 8 * Math.sin(i * 7)}
      s={0.67 + 0.55 * Math.sin(i * 4 + 1) ** 2}
      pine={i % 3 !== 0}
    />
  ));
}

function Barn({ x, y, red }) {
  const shade = red ? '#9a4033' : '#334858';
  const roof = red ? '#d96347' : '#557386';
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-65 0L70 6 124 -31 139 -58 77 -93 -57 -51Z" fill="#58492d" opacity=".25" />
      <path d="M-70 0V-63L0 -99 70 -63V0Z" fill="#f3e5c4" />
      <path d="M70 0V-63L103 -96V-34Z" fill="#b9ac8c" />
      <path d="M-70 -8H70V0H-70Z" fill="#ab9572" />
      <path d="M-70 -60L0 -93 70 -60V-52L0 -85 -70 -52Z" fill="#c6b598" />
      <path d="M-78 -66L-45 -99 33 -136 0 -103Z" fill={roof} />
      <path d="M0 -103L33 -136 111 -99 78 -66Z" fill={shade} />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${3.5 * i},${-3.5 * i})`}
          d="M-78 -66L0 -103 78 -66"
          stroke="#fff"
          opacity=".24"
          strokeWidth="2"
          fill="none"
        />
      ))}
      <path d="M-77 -62L0 -100 78 -62" fill="none" stroke={shade} strokeWidth="8" strokeLinejoin="round" />
      <path d="M-78 -66L0 -103 78 -66" fill="none" stroke="#fff2d5" strokeWidth="3" />
      <rect x="-47" y="-58" width="94" height="58" fill="#6e6552" />
      <rect x="-41" y="-53" width="82" height="53" fill="#303c38" />
      <path d="M-41 -53H41V-7L28 -18H-41Z" fill="#1e2826" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M28 0V-54H59V0Z" fill={roof} stroke={shade} strokeWidth="2" />
          <path d="M31 -51L56 -3M31 -3L56 -51" stroke="#f8eaca" fill="none" strokeWidth="3" />
        </g>
      ))}
      <path d="M-16 -75H16V-64H-16Z" fill={shade} />
      <path d="M-14 -72H14M-14 -68H14" stroke="#b3babc" strokeWidth="2" />
      <path d="M78 -51L96 -69V-52L78 -34Z" fill="#425251" stroke="#ece0bc" strokeWidth="3" />
    </g>
  );
}

function Fence({ x, y, count, angle = 0 }) {
  const width = count * 23;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d={`M0 0h${width}`} stroke="#5f6b36" strokeWidth="7" opacity=".32" />
      <path d={`M0 -5h${width}M0 -12h${width}`} stroke="#aa7d47" strokeWidth="4" />
      <path d={`M0 -7h${width}M0 -14h${width}`} stroke="#ffe0a2" strokeWidth="2" />
      {Array.from({ length: count + 1 }, (_, i) => (
        <rect key={i} x={i * 23 - 2} y="-18" width="5" height="19" rx="1" fill="#896236" />
      ))}
    </g>
  );
}

export default function Landscape() {
  return (
    <svg className="landscape" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="grass" patternUnits="userSpaceOnUse" width="67" height="58">
          <rect width="67" height="58" fill="#bad480" />
          <path
            d="M5 10l4 4 2 -6M40 43l-3 -5M41 43l4 -6M56 19l3 2"
            stroke="#98b863"
            strokeWidth="2"
            fill="none"
          />
          <path d="M26 30l6 -2M13 44l4 -1M47 6l4 1" stroke="#daea99" strokeWidth="3" />
        </pattern>
        {crops.map(([dark, base, light, tip, angle], i) => (
          <pattern
            key={i}
            id={'crop' + i}
            patternUnits="userSpaceOnUse"
            width="16"
            height="30"
            patternTransform={`rotate(${angle})`}
          >
            <rect width="16" height="30" fill={dark} />
            <rect width="13.5" height="30" fill={base} />
            <rect width="10" height="30" fill={light} />
            <path d="M2 0V30 M6 2v5m0 7v4m0 3v3" stroke={tip} strokeWidth="2" />
            <path d="M8 3l4 4m-4 7l4 4" stroke={base} strokeWidth="1.5" />
          </pattern>
        ))}
        <g id="oak">
          <ellipse cx="9" cy="-2" rx="21" ry="8" fill="#395530" opacity=".26" />
          <rect x="-3" y="-22" width="7" height="23" fill="#735732" />
          <circle cy="-24" r="18" fill="#477a40" />
          <circle cx="-6" cy="-30" r="15" fill="#78a93e" />
          <circle cx="7" cy="-27" r="11" fill="#69953d" />
          <circle cx="-9" cy="-35" r="9" fill="#9fc94d" />
        </g>
        <g id="fir">
          <ellipse cx="9" cy="-2" rx="18" ry="7" fill="#395530" opacity=".28" />
          <rect x="-3" y="-17" width="6" height="17" fill="#735732" />
          <path d="M0 -60L18 -10 0 -5 -18 -10Z" fill="#2b694e" />
          <path d="M0 -60V-5L-18 -10Z" fill="#58944d" />
          <path d="M0 -60L14 -23 0 -19 -14 -23Z" fill="#357e59" />
          <path d="M0 -60V-19L-14 -23Z" fill="#81b64f" />
          <path d="M0 -60L9 -36 0 -33 -9 -36Z" fill="#9dc750" />
        </g>
        <g id="bale">
          <ellipse cx="4" cy="3" rx="20" ry="7" fill="#73451f" opacity=".27" />
          <rect x="-9" y="-19" width="22" height="24" fill="#da922c" />
          <circle cx="12" cy="-7" r="12" fill="#ae6b2e" />
          <path d="M-9 -16h26" stroke="#ffe580" strokeWidth="6" />
          <path d="M0 -19v24 M9 -19v24" stroke="#885222" strokeWidth="2" />
          <circle cx="-9" cy="-7" r="12" fill="#fbd365" />
          <circle cx="-9" cy="-7" r="7" fill="none" stroke="#dfa041" strokeWidth="2" />
        </g>
      </defs>
      <rect width="1000" height="720" fill="url(#grass)" />
      <path
        d="M510 420Q506 392 552 392L950 365Q978 365 988 399L1020 628Q1020 671 968 671L586 682Q554 683 548 649Z"
        fill="#dbcb9e"
        stroke="#a9bf6e"
        strokeWidth="10"
      />
      {[60, 52, 43].map((width, i) => (
        <g
          key={width}
          stroke={['#959e56', '#c3a16a', '#f7e0ad'][i]}
          strokeWidth={width}
          strokeLinecap="round"
          fill="none"
        >
          {roads.map((d, k) => (
            <path key={k} d={d} />
          ))}
        </g>
      ))}
      {plots.map((d, i) => (
        <g key={i}>
          <path d={d} transform="translate(0 9)" fill="#98713d" stroke="#998052" strokeWidth="12" />
          <path d={d} fill={'url(#crop' + i + ')'} stroke={crops[i][0]} strokeWidth="10" />
          <path d={d} fill="none" stroke={crops[i][2]} strokeWidth="3" />
        </g>
      ))}
      <path d="M663 335Q728 335 732 277" fill="none" stroke="#f7e0ad" strokeWidth="35" />
      <path d="M716 285L733 206M740 285L748 207" fill="none" stroke="#d7dd8b" strokeWidth="6" opacity=".45" />
      <g fill="none" stroke="#aa8849" strokeWidth="2.5" opacity=".34" strokeDasharray="25 4 8 2">
        {roads.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <Grove x={-5} y={52} n={17} dy={-0.45} />
      <Grove x={538} y={49} n={16} dy={-2.7} />
      <Grove x={19} y={102} n={6} dx={-5} dy={24} />
      <Grove x={971} y={61} n={6} dx={7} dy={23} />
      <Grove x={39} y={391} n={5} />
      <Grove x={533} y={404} n={5} dy={-4} />
      <Grove x={870} y={384} n={6} dy={-2} />
      <Grove x={280} y={716} n={9} dy={-1} />
      <Grove x={562} y={721} n={9} dy={-1} />
      <Grove x={972} y={439} n={5} dx={7} dy={21} />
      <Fence x={158} y={55} count={10} angle={3} />
      <Fence x={538} y={326} count={5} angle={-4} />
      <Fence x={195} y={396} count={8} angle={2} />
      <Fence x={587} y={679} count={13} angle={-2} />
      <path
        d="M769 720Q781 667 841 682T935 666Q955 622 1010 621V725Z"
        fill="#69b7b6"
        stroke="#92b55e"
        strokeWidth="10"
      />
      <path
        d="M835 704h35m28 -10h17m50 -34h21m-47 34h39"
        stroke="#bfebd6"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <Tree x={941} y={650} pine />
      <Tree x={970} y={641} />
      <Barn x={622} y={526} red />
      <Barn x={843} y={512} />
      {[
        [84, 254],
        [114, 250],
        [99, 236],
        [354, 286],
        [755, 530],
        [772, 542],
        [61, 647],
        [97, 644],
        [80, 630],
      ].map(([x, y]) => (
        <use key={x} href="#bale" x={x} y={y} />
      ))}
    </svg>
  );
}
