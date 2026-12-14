import mtz from '../assets/poster.webp';

function Wheel({ x, y, r }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 20})`}>
      <circle cx="7" r="20" fill="#17242c" />
      <circle r="19" fill="#303941" stroke="#1b262c" strokeWidth="4" strokeDasharray="5 2" />
      <circle r="12" fill="#e1dfd0" />
      <circle r="9" fill="#acb6b9" />
      <circle r="6" fill="#cf432f" stroke="#fff4dd" />
      <circle r="2" fill="#763325" />
    </g>
  );
}

function Cab({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0H44V38H0Z" fill="#263e4d" />
      <path d="M3 3H20V30H3Z M23 3H41V30H23Z" fill="#56859b" />
      <path d="M4 4H20L4 25M24 4H40L24 25" fill="#b0e2e8" />
      <path d="M44 0L60 -5V32L44 38Z" fill="#152d3a" />
      <path d="M47 4L57 0V25L47 29Z" fill="#6495aa" />
      <path d="M-4 -5L12 -11H63L47 -5Z" fill="#fffbed" />
      <path d="M-4 -5H47V1H-4Z" fill="#e3e3d6" />
      <path d="M47 -5L63 -11V-5L47 1Z" fill="#b7c1bd" />
      <rect x="3" y="-13" width="6" height="8" fill="#f69717" rx="2" />
      <path d="M42 3H52V12" stroke="#17242c" strokeWidth="3" fill="none" />
    </g>
  );
}

export default function Miniature({ code }) {
  if (code.startsWith('TR-0') && code !== 'TR-02') return <img src={mtz} alt="" draggable="false" />;
  const combine = code.startsWith('KM');
  const paint = code === 'KM-01' ? '#3d9876' : '#dd4331';
  return (
    <svg viewBox="0 0 170 115" aria-hidden="true">
      <g transform={combine ? 'translate(0 1)' : 'translate(3 0)'}>
        <Wheel x={44} y={71} r={combine ? 14 : 23} />
        <Wheel x={126} y={70} r={23} />
        <path d="M12 53H128L149 48V78L122 86H13Z" fill="#202c34" />
        {combine ? (
          <>
            <path d="M12 18H86L109 12 103 58 79 66H18Z" fill={paint} />
            <path d="M12 18L31 12H109L86 18Z" fill="#ffb293" />
            <path d="M14 30H83V48H16Z" fill="#fff4de" />
            <path d="M16 50H70M21 56H67" stroke="#772d26" strokeWidth="3" />
            <path d="M14 37H70L75 32" stroke="#d4d8c8" strokeWidth="7" fill="none" />
            <path d="M14 37L4 42V53" stroke="#37434b" strokeWidth="7" fill="none" />
            <Cab x={74} y={24} />
            <Wheel x={27} y={79} r={15} />
            <Wheel x={91} y={82} r={24} />
            <path d="M111 73L138 56 160 60 167 78 120 102 110 98Z" fill={paint} />
            {[0, 6, 12, 18, 24, 30, 36, 42].map((i) => (
              <path key={i} d={`M${114 + i} ${83 - i * 0.5}l7 16`} stroke="#26353d" strokeWidth="3" />
            ))}
            <path d="M110 80L157 56 163 70 115 94Z" fill="none" stroke="#253442" strokeWidth="5" />
            <circle cx="113" cy="87" r="9" fill="#ec6043" stroke="#2b363c" strokeWidth="3" />
          </>
        ) : (
          <>
            <Cab x={47} y={23} />
            <path d="M9 49L34 42H55V62H9Z M78 46H130L149 39V71L134 80H78Z" fill={paint} />
            <path d="M78 46L101 39H149L130 46Z M9 49L34 42H55L37 49Z" fill="#fa7662" />
            <path d="M134 49L148 43V68L134 74Z" fill="#23343c" />
            <path d="M107 43V14L103 10" stroke="#26333b" strokeWidth="6" fill="none" />
            <Wheel x={33} y={79} r={25} />
            <Wheel x={101} y={82} r={25} />
            <path
              d="M5 61L11 51H51L59 61 M73 64L79 54H118L128 64"
              stroke="#ee513c"
              strokeWidth="6"
              fill="none"
            />
            <path d="M117 57h9" stroke="#fff8b6" strokeWidth="4" />
            <path d="M60 69h12m-12 8h12m-12 8h12" stroke="#a9b5b4" strokeWidth="3" />
          </>
        )}
      </g>
    </svg>
  );
}
