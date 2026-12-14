import { useEffect, useRef } from 'react';
import { Box, ArrowUpRight, ScanLine } from 'lucide-react';
import poster from './assets/poster.webp';
import side from './assets/side.webp';
import assembled from './assets/assembled.webp';
import rear from './assets/rear.webp';
import front from './assets/front.webp';
import './showcase.css';

const sessionKey = 'agro-field-seen';
let seen = false;
let ready = false;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function preload() {
  const still = new Image();
  still.src = assembled;
  import('./inspection/scene.js').catch(() => {});
  if (seen || ready || reduced()) return;
  Promise.all(
    [side, front, rear].map((src) => {
      const image = new Image();
      image.src = src;
      return image.decode();
    }),
  )
    .then(() => {
      ready = true;
    })
    .catch(() => {});
}

export function Showcase({ unit, onEnter }) {
  const entering = useRef(false);
  useEffect(preload, []);
  function enter() {
    if (!unit || entering.current) return;
    entering.current = true;
    let play = false;
    try {
      play = !seen && !sessionStorage.getItem(sessionKey) && !reduced() && ready;
      sessionStorage.setItem(sessionKey, '1');
    } catch {
      /* Session storage can be disabled. */
    }
    seen = true;
    onEnter(unit.id, play);
  }
  return (
    <section className="showcase">
      <div className="floor" />
      <div className="hero-copy">
        <div className="eyebrow">Мониторинг техники</div>
        <h1>Агро Трактор</h1>
        <p>Следите за состоянием парка, проверяйте узлы техники и планируйте обслуживание.</p>
        <button disabled={!unit} onClick={enter}>
          <Box size={21} />
          Осмотреть в 3D
          <ArrowUpRight size={20} />
        </button>
      </div>
      <div className="poster">
        <img src={poster} alt="Синий МТЗ 1221" fetchPriority="high" />
      </div>
      <span className="model-tag">
        <ScanLine size={17} />
        МТЗ 1221 <i /> TR-03
      </span>
    </section>
  );
}

export function FieldPass({ finish }) {
  useEffect(() => {
    const fallback = setTimeout(finish, 1450);
    return () => clearTimeout(fallback);
  }, [finish]);
  return (
    <div
      className="field-pass"
      aria-hidden="true"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) finish();
      }}
    >
      <div className="sun" />
      <svg className="land" viewBox="0 0 1600 900" preserveAspectRatio="none">
        <path
          fill="#fff6dc"
          d="M80 146q20 -22 64 -23q28 -55 84 -24q40 -7 60 22q51 3 72 25ZM780 92q24 -14 70 -14q22 -32 70 -17q13 6 20 13q63 3 87 18Z"
        />
        <path fill="#f4d49a" d="M0 300L450 220 750 320 1320 190 1600 260V600H0Z" />
        <path fill="#a8ad74" d="M0 270Q350 350 700 330T1600 250V600H0Z" />
        <path fill="#647953" d="M0 375Q460 280 890 375T1600 340V600H0Z" />
        {Array.from({ length: 54 }, (_, i) => (
          <path
            key={i}
            fill="#394f37"
            transform={`translate(${i * 31} 414) scale(${0.4 + Math.sin(i * 4) ** 2})`}
            d="M-18 0L-8 -34H-14L0 -75 15 -32H9L22 0Z"
          />
        ))}
        <g transform="translate(1150 260)">
          <path fill="#7b694e" d="M0 150V50l38 -30 38 30v100M85 150V24l26 -24 26 24v126" />
          <path fill="#b39568" d="M0 50h32v100H0zM85 24h23v126H85z" />
          <path fill="#774c38" d="M28 150V99l40 -36h105l47 36v51Z" />
          <path fill="#543c31" d="M20 102l42 -44h117l46 44H106L66 69 30 102zM51 150v-32h26v32Z" />
        </g>
        <path fill="#dfa446" d="M0 405H1600V900H0Z" />
        {Array.from({ length: 55 }, (_, i) => (
          <path key={i} fill="#995629" d={`M${i * 30} 410l${(i - 34) * 77} 490h65Z`} />
        ))}
        <path fill="#e5b662" d="M0 600H1600V740H0Z" />
      </svg>
      <div className="drive">
        <img src={side} onError={finish} alt="" />
        <img className="rear" src={rear} onError={finish} alt="" />
        <img className="front" src={front} onError={finish} alt="" />
      </div>
    </div>
  );
}
