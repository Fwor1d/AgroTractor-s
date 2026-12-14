import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { Box, Scan, Settings2, CircleDot, Layers, Move3d, TriangleAlert, Info } from 'lucide-react';
import { parts, attention, internal } from './parts.js';
import assembled from '../assets/assembled.webp';
import './inspection.css';

const outside = {
  cab: ['Кабина', 'Панорамное остекление и рабочие фары на крыше.'],
  pivot: ['Шарнир рамы', 'Шарнир соединяет две полурамы и позволяет трактору поворачивать.'],
  nose: ['Решётка радиатора', 'Защитная решётка в передней части капота.'],
};

export default function Inspection({ onFail, exterior }) {
  const canvas = useRef(null);
  const scene = useRef(null);
  const [status, setStatus] = useState('loading');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [tip, setTip] = useState(null);

  // A new request also restores a repeated preset after manual orbiting.
  const [request, setRequest] = useState(null);
  const view = request?.id ?? 'overview';

  function revealStage() {
    if (matchMedia('(max-width:920px)').matches && canvas.current.getBoundingClientRect().top < 0) {
      canvas.current.scrollIntoView({ block: 'start' });
    }
  }
  function choose(id) {
    setSelected(id);
    if (internal.includes(id)) setOpen(true);
    setRequest({ id });
    revealStage();
  }
  function toggle() {
    setRequest(null);
    setOpen((value) => !value);
    setSelected(null);
    revealStage();
  }
  function overview() {
    setRequest({ id: 'overview' });
  }
  useLayoutEffect(() => {
    let active = true;
    function fail() {
      if (!active) return;
      scene.current?.dispose();
      scene.current = null;
      setTip(null);
      setStatus('failed');
      onFail();
    }
    // Probe the same canvas Three will use, before the field can paint.
    try {
      if (!canvas.current.getContext('webgl2', { alpha: true, antialias: true })) {
        fail();
        return;
      }
    } catch {
      fail();
      return;
    }
    import('./scene.js')
      .then(({ mount }) => {
        if (!active) return;
        scene.current = mount(canvas.current, {
          exterior,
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
  }, [onFail, exterior]);
  useEffect(() => {
    scene.current?.open(open);
    scene.current?.select(selected);
    if (request) scene.current?.focus(request.id);
  }, [open, selected, status, request]);

  const [name, wear, state, advice] = parts[selected] || parts.hood;
  return (
    <section className="inspection panel" aria-label="3D-осмотр">
      <div className="stage">
        <div className="stage-title">
          <Box size={21} /> 3D-осмотр
        </div>
        <canvas
          ref={canvas}
          aria-label={
            exterior ? 'Кировец К-742' : 'МТЗ 1221. Выберите капот для разборки или используйте список узлов.'
          }
        />
        {status === 'loading' && !exterior && (
          <div className="assembled" role="status" aria-label="Загружаем модель">
            <img src={assembled} alt="" />
            <button aria-label="Открыть капот" onClick={toggle} />
          </div>
        )}
        {status !== 'ready' ? (
          <p role="status" hidden={!exterior && status === 'loading'}>
            {status === 'loading' ? 'Загружаем модель…' : '3D недоступно. Выберите узел в списке.'}
          </p>
        ) : (
          <div className="controls">
            {!exterior && (
              <button className="unfold" onClick={toggle}>
                <Layers size={19} />
                {open ? 'Собрать обратно' : 'Открыть капот'}
              </button>
            )}
            <div className="presets" role="group" aria-label="Ракурсы">
              <button aria-pressed={view === 'overview'} onClick={overview}>
                <Scan size={17} />
                Общий вид
              </button>
              {!exterior && (
                <>
                  <button aria-pressed={view === 'engine'} onClick={() => choose('engine')}>
                    <Settings2 size={17} />
                    Мотор
                  </button>
                  <button aria-pressed={view === 'tire'} onClick={() => choose('tire')}>
                    <CircleDot size={17} />
                    Колёса
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        <span className="gesture">
          <Move3d size={17} /> Вращение и масштаб
        </span>
        {tip && !exterior && (
          <div
            className="part-tip"
            style={{ left: Math.min(tip.x + 14, window.innerWidth - 260), top: Math.max(8, tip.y - 98) }}
          >
            <b>
              {parts[tip.id][0]} · {parts[tip.id][1]}%
            </b>
            <br />
            {parts[tip.id][3]}
          </div>
        )}
      </div>
      {exterior ? (
        <aside className="part-list exterior">
          <h2>Наружный осмотр</h2>
          <p className="parts-note">Выберите узел на модели или в списке.</p>
          {Object.entries(outside).map(([id, [label]]) => (
            <button key={id} aria-pressed={selected === id} onClick={() => choose(id)}>
              {label}
              <Scan size={17} />
            </button>
          ))}
          {selected && (
            <div className="condition" aria-live="polite">
              <div>
                <h2>{outside[selected][0]}</h2>
                <p>{outside[selected][1]}</p>
              </div>
            </div>
          )}
        </aside>
      ) : (
        <>
          <aside className="part-list">
            <h2>
              Узлы трактора <small>Демо-износ</small>
            </h2>
            <p className="parts-note">Условные данные, не показания датчиков</p>
            {Object.entries(parts).map(([id, [label, pct]]) => (
              <button
                key={id}
                aria-pressed={(selected || 'hood') === id}
                onClick={() => (id === 'hood' && status === 'ready' ? toggle() : choose(id))}
              >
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
                <span className={attention.includes(selected || 'hood') ? 'warn' : ''}>{state}</span>
              </h2>
              <p>{advice}</p>
            </div>
            <div>
              <small>Требуют внимания</small>
              <div className="attention">
                {attention.map((id) => (
                  <button key={id} aria-pressed={selected === id} onClick={() => choose(id)}>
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
        </>
      )}
    </section>
  );
}
