import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { Box, Scan, Settings2, CircleDot, Layers, Move3d, TriangleAlert, Info } from 'lucide-react';
import { inspections } from './parts.js';
import assembled from '../assets/assembled.webp';
import './inspection.css';

export default function Inspection({ onFail, code, name: machineName }) {
  const { parts, attention, internal, load } = inspections[code];
  const combine = code.startsWith('KM');
  const original = code === 'TR-03';
  const presets = combine
    ? [
        ['header', 'Жатка'],
        ['drum', 'Барабан'],
      ]
    : [['engine', 'Мотор'], code === 'TR-02' ? ['pivot', 'Шарнир'] : ['tire', 'Колёса']];
  const canvas = useRef(null);
  const scene = useRef(null);
  const [status, setStatus] = useState('loading');
  const [open, setOpen] = useState(false);
  const [picked, setSelected] = useState(null);
  const selected = picked === 'hood' && !open && status === 'ready' ? null : picked;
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
  function toggle(cover = false) {
    setRequest(null);
    setOpen((value) => !value);
    setSelected(cover ? 'hood' : null);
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
    Promise.all([import('./scene.js'), load()])
      .then(([{ mount }, { default: build }]) => {
        if (!active) return;
        scene.current = mount(canvas.current, {
          build,
          internal,
          hover: setTip,
          fail,
          pick: (id) => (id === 'hood' ? toggle(true) : choose(id)),
        });
        setStatus('ready');
      })
      .catch(fail);
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [onFail, load, internal]);
  useEffect(() => {
    scene.current?.open(open);
    scene.current?.select(selected);
    if (request) scene.current?.focus(request.id);
  }, [open, selected, status, request]);

  const recommendation = selected || attention[0];
  const [name, wear, state, advice] = parts[recommendation];
  return (
    <section className="inspection panel" aria-label="3D-осмотр">
      <div className={status === 'failed' ? 'stage unavailable' : 'stage'}>
        <div className="stage-title">
          <Box size={21} /> 3D-осмотр
        </div>
        <canvas
          ref={canvas}
          aria-label={
            machineName +
            '. Для разборки нажмите на ' +
            (combine ? 'сервисную панель' : 'капот') +
            ' или кнопку «Разобрать».'
          }
        />
        {status === 'loading' && original && (
          <div className="assembled" role="status" aria-label="Загружаем модель">
            <img src={assembled} alt="" />
            <button aria-label="Открыть капот" onClick={() => toggle()} />
          </div>
        )}
        {status !== 'ready' ? (
          <p role="status" hidden={original && status === 'loading'}>
            {status === 'loading' ? 'Загружаем модель…' : '3D недоступно. Выберите узел в списке.'}
          </p>
        ) : (
          <div className="controls">
            <button className="unfold" onClick={() => toggle()}>
              <Layers size={19} />
              {open ? 'Собрать' : 'Разобрать'}
            </button>
            <div className="presets" role="group" aria-label="Ракурсы">
              <button aria-pressed={view === 'overview'} onClick={overview}>
                <Scan size={17} />
                Общий вид
              </button>
              {presets.map(([id, label], i) => (
                <button key={id} aria-pressed={view === id} onClick={() => choose(id)}>
                  {i === 0 ? <Settings2 size={17} /> : <CircleDot size={17} />}
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <span hidden={status !== 'ready'} className="gesture">
          <Move3d size={17} /> Вращение и масштаб
        </span>
        {tip && (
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
      <aside className="part-list">
        <h2>
          Узлы {combine ? 'комбайна' : 'трактора'} <small>Демо-износ</small>
        </h2>
        <p className="parts-note">Условные данные, не показания датчиков</p>
        {Object.entries(parts).map(([id, [label, pct]]) => (
          <button
            key={id}
            aria-pressed={selected === id}
            onClick={() => (id === 'hood' && status === 'ready' ? toggle(true) : choose(id))}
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
          <small>{selected ? 'Выбранный узел' : 'Рекомендация'} · демо-износ</small>
          <h2>
            {name} · {wear}% <span className={attention.includes(recommendation) ? 'warn' : ''}>{state}</span>
          </h2>
          <p>{advice}</p>
          {status === 'ready' && (
            <button className="locate" onClick={() => choose(recommendation)}>
              <Scan size={16} />
              Найти на модели
            </button>
          )}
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
    </section>
  );
}
