import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronRight, MapPin, Play, RotateCcw, Tractor, Warehouse, X } from 'lucide-react';
import { api } from '../api.js';
import { demoMode } from '../demo.js';
import Landscape from './Landscape.jsx';
import Miniature from './Miniature.jsx';
import './farm.css';

const mtz = 'TR-03';
const statuses = {
  working: 'В работе',
  broken: 'Сломан',
  off: 'Выключен',
  warning: 'Требует внимания',
};
// This scenario is independent of telemetry, recommendations and signal freshness.
const fixtures = {
  'TR-03': ['barn1', 'off', 'Ожидает выезда на Поле 2'],
  'TR-01': ['barn1', 'off', 'На стоянке после смены'],
  'TR-02': ['field3', 'warning', 'Нужна заправка'],
  'KM-01': ['barn2', 'broken', 'Неисправен привод жатки'],
  'KM-02': ['field1', 'working', 'Идёт уборка зерна'],
};
const places = {
  field1: { name: 'Поле 1', x: 24, y: 29, label: 14 },
  field2: { name: 'Поле 2', x: 73, y: 29, label: 14 },
  field3: { name: 'Поле 3', x: 22, y: 74, label: 60 },
  barn1: { name: 'Ангар 1', x: 62, y: 79, label: 56, gate: true },
  barn2: { name: 'Ангар 2', x: 84.5, y: 77, label: 54, gate: true },
};

async function readUnits(signal) {
  if (demoMode) return (await api('/machines/', { signal })).results;
  const matches = await Promise.all(
    Object.keys(fixtures).map(async (code) => {
      const { results } = await api('/machines/?search=' + code, { signal });
      return results.find((unit) => unit.inventory_code === code);
    }),
  );
  return matches.filter(Boolean);
}

function Badge({ status }) {
  return (
    <span className={'map-badge ' + status}>
      <i aria-hidden="true" />
      {statuses[status]}
    </span>
  );
}

export default function FarmMap({ onOpen, active }) {
  const [units, setUnits] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(mtz);
  const [zone, setZone] = useState(null);
  const [phase, setPhase] = useState('parked');
  const sidebar = useRef(null);
  const moving = phase === 'moving';

  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    setError('');
    readUnits(abort.signal)
      .then((result) => {
        if (!abort.signal.aborted) setUnits(result);
      })
      .catch((err) => {
        if (!abort.signal.aborted) setError(err.message);
      });
    return () => abort.abort();
  }, [retry, active]);

  useEffect(() => {
    if (!moving) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => setPhase('arrived');
    const timer = setTimeout(finish, 4200);
    reduce.addEventListener('change', finish);
    return () => {
      clearTimeout(timer);
      reduce.removeEventListener('change', finish);
    };
  }, [moving]);

  const machines = Object.entries(fixtures).flatMap(([code, fixture]) => {
    const unit = units?.find((u) => u.inventory_code === code);
    if (!unit) return [];
    const [place, status, reason] =
      code === mtz && phase === 'arrived' ? ['field2', 'working', 'Идёт обработка почвы'] : fixture;
    return [{ id: unit.id, name: unit.name, code, place, status, reason }];
  });
  const occupants = (key) => machines.filter((m) => m.place === key);
  const list = zone ? occupants(zone) : machines;
  const current = list.find((m) => m.code === selected) ?? list[0];

  function showList() {
    if (matchMedia('(max-width:660px)').matches) {
      requestAnimationFrame(() => sidebar.current?.scrollIntoView({ block: 'nearest' }));
    }
  }
  function choosePlace(key) {
    showList();
    setZone(key);
    setSelected(occupants(key)[0]?.code);
  }
  function drive() {
    setZone(null);
    setSelected(mtz);
    setPhase(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'arrived' : 'moving');
  }
  function reset() {
    setPhase('parked');
    setZone(null);
    setSelected(mtz);
  }
  if (error)
    return (
      <div className="alert" role="alert">
        {error} <button onClick={() => setRetry(retry + 1)}>Повторить</button>
      </div>
    );
  if (!units) return <p role="status">Загружаем карту хозяйства…</p>;

  return (
    <section className="farm">
      <div className="farm-head">
        <div>
          <h1>Карта хозяйства</h1>
          <p className="muted">Демокарта. Местоположение и события смоделированы</p>
        </div>
        <div className="farm-actions">
          <button
            className="primary"
            onClick={drive}
            disabled={moving || !machines.some((m) => m.code === mtz)}
          >
            <Play size={16} fill="currentColor" />
            {moving ? 'МТЗ едет на Поле 2' : 'Показать демосценарий'}
          </button>
          <button onClick={reset}>
            <RotateCcw size={17} />
            Сбросить
          </button>
        </div>
      </div>
      <div className="farm-layout">
        <div className="map-panel panel">
          <div className="farm-scene" role="group" aria-label="Поля и ангары">
            <Landscape />
            {Object.entries(places).map(([key, { x, y, label, name, gate }]) => {
              const inside = occupants(key);
              const machine = inside.find((m) => m === current) ?? inside[0];
              const active = machine === current && !!machine;
              const inTransit = moving && machine?.code === mtz;
              return (
                <div
                  key={key}
                  className={'farm-place ' + key}
                  style={{ '--x': x + '%', '--y': y + '%', '--label': label + '%' }}
                >
                  <button
                    className={'place-target ' + (gate ? 'barn' : 'field')}
                    aria-pressed={zone === key}
                    onClick={() => choosePlace(key)}
                    disabled={moving}
                    aria-label={gate ? name + ', машин внутри: ' + inside.length : name}
                  >
                    <span>{name}</span>
                    {gate && inside.length > 1 && (
                      <b className="gate-count">
                        <Tractor size={15} />
                        {inside.length}
                      </b>
                    )}
                  </button>
                  {machine && (
                    <button
                      className={'map-machine' + (inTransit ? ' driving' : '')}
                      aria-pressed={active}
                      disabled={moving}
                      onAnimationEnd={(e) => {
                        if (inTransit && e.target === e.currentTarget) setPhase('arrived');
                      }}
                      onClick={() => {
                        if (gate && inside.length > 1) {
                          setZone(key);
                          showList();
                        } else setZone(null);
                        setSelected(machine.code);
                      }}
                      aria-label={machine.name + ', ' + statuses[machine.status] + ', ' + name}
                    >
                      <Miniature code={machine.code} />
                      {!inTransit && (
                        <span className="pin-label">
                          <strong>{machine.name}</strong>
                          <Badge status={machine.status} />
                        </span>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="map-key" aria-label="Обозначения">
            {Object.entries(statuses).map(([key, name]) => (
              <span key={key} className={key}>
                <i />
                {name}
              </span>
            ))}
          </div>
        </div>
        <aside ref={sidebar} className={zone ? 'map-sidebar map-scoped' : 'map-sidebar'}>
          <div className="panel map-detail" aria-live="polite">
            {current ? (
              <>
                <div className="map-detail-head">
                  <div>
                    <small>{current.code}</small>
                    <h2>{current.name}</h2>
                  </div>
                  <Miniature code={current.code} />
                </div>
                <div className="map-facts">
                  <Badge status={current.status} />
                  <strong>
                    <MapPin size={16} />
                    {places[current.place].name}
                  </strong>
                </div>
                <p>{moving ? 'Выезд из ангара на Поле 2…' : current.reason}</p>
                <button className="primary" disabled={moving} onClick={() => onOpen(current.id)}>
                  Открыть карточку <ArrowUpRight size={18} />
                </button>
              </>
            ) : (
              <>
                <h2>{zone ? places[zone].name : 'Карта хозяйства'}</h2>
                <p>Здесь пока нет техники.</p>
                {zone && <button onClick={() => setZone(null)}>Показать всю технику</button>}
              </>
            )}
          </div>
          <section className="panel farm-list">
            <div className="list-heading">
              <h2>
                {zone ? places[zone].name : 'Техника на карте'} <small>{list.length}</small>
              </h2>
              {zone && (
                <button
                  aria-label="Показать всю технику"
                  title="Показать всю технику"
                  onClick={() => setZone(null)}
                >
                  <X size={17} />
                </button>
              )}
            </div>
            {list.map((m) => (
              <button
                key={m.code}
                onClick={() => setSelected(m.code)}
                aria-pressed={current === m}
                disabled={moving}
              >
                <span className={'list-icon ' + m.status}>
                  {places[m.place].gate ? <Warehouse size={18} /> : <Tractor size={18} />}
                </span>
                <span>
                  <b>{m.name}</b>{' '}
                  <small>
                    {m.code} · {places[m.place].name}
                  </small>
                </span>
                <span className={'list-state ' + m.status}>{statuses[m.status]}</span>
                <ChevronRight size={15} />
              </button>
            ))}
          </section>
        </aside>
      </div>
    </section>
  );
}
