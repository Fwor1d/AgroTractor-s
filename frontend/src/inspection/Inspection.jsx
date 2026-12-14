import { useEffect, useRef, useState } from 'react';
import { Box, RotateCcw, Layers, Move3d, TriangleAlert, Info } from 'lucide-react';
import { parts, attention, internal } from './parts.js';
import './inspection.css';

export default function Inspection() {
  const canvas = useRef(null);
  const scene = useRef(null);
  const [status, setStatus] = useState('loading');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [tip, setTip] = useState(null);

  function choose(id) {
    setSelected(id);
    if (internal.includes(id)) setOpen(true);
  }
  function toggle() {
    setOpen((value) => !value);
    setSelected(null);
  }
  useEffect(() => {
    let active = true;
    function fail() {
      if (!active) return;
      scene.current?.dispose();
      scene.current = null;
      setTip(null);
      setStatus('failed');
    }
    import('./scene.js')
      .then(({ mount }) => {
        if (!active) return;
        scene.current = mount(canvas.current, {
          hover: setTip,
          fail,
          pick: (id) => (id === 'hood' ? toggle() : choose(id)),
        });
        setStatus('ready');
      })
      .catch(fail);
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    scene.current?.open(open);
    scene.current?.select(selected);
  }, [open, selected, status]);

  const [name, wear, state, advice] = parts[tip?.id || selected || 'hood'];
  return (
    <section className="inspection panel" aria-label="3D-осмотр">
      <div className="stage">
        <div className="stage-title">
          <Box size={21} /> 3D-осмотр
        </div>
        <canvas ref={canvas} aria-label="МТЗ 1221. Выберите капот для разборки или используйте список узлов." />
        {status !== 'ready' ? (
          <p role="status">
            {status === 'loading' ? 'Загружаем модель…' : '3D недоступно. Выберите узел в списке.'}
          </p>
        ) : (
          <div className="controls">
            <button className="unfold" onClick={toggle}>
              <Layers size={19} />
              {open ? 'Собрать обратно' : 'Открыть капот'}
            </button>
            <button onClick={() => scene.current.reset()} title="Сбросить ракурс">
              <RotateCcw size={18} />
              Сбросить ракурс
            </button>
          </div>
        )}
        <span className="gesture">
          <Move3d size={17} /> Вращение и масштаб
        </span>
        {tip && (
          <div
            className="part-tip"
            style={{ left: Math.min(tip.x + 14, window.innerWidth - 260), top: Math.max(8, tip.y - 98) }}
          >
            <b>
              {name} · {wear}%
            </b>
            <br />
            {advice}
          </div>
        )}
      </div>
      <aside className="part-list">
        <h2>
          Узлы трактора <small>Демо-износ</small>
        </h2>
        <p className="parts-note">Условные данные, не показания датчиков</p>
        {Object.entries(parts).map(([id, [label, pct]]) => (
          <button key={id} aria-pressed={(selected || 'hood') === id} onClick={() => choose(id)}>
            {label}
            <b>
              {attention.includes(id) && <TriangleAlert size={16} aria-label="Требует внимания" />}
              {pct}%
            </b>
          </button>
        ))}
      </aside>
      <div className="condition">
        <div aria-live="polite">
          <small>Состояние узла</small>
          <h2>
            {name} · {wear}%{' '}
            <span className={attention.includes(tip?.id || selected || 'hood') ? 'warn' : ''}>{state}</span>
          </h2>
          <p>{advice}</p>
        </div>
        <div>
          <small>Требуют внимания</small>
          <div className="attention">
            {attention.map((id) => (
              <button key={id} onClick={() => choose(id)}>
                {parts[id][0]} · {parts[id][1]}%
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="disclaimer">
        <Info size={17} />
        Демонстрационные данные: не показания датчиков и не результат диагностики
      </p>
    </section>
  );
}
