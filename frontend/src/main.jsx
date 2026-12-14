import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api.js';
import { demoMode, resetDemo, simulateNextSignal } from './demo.js';
import '@fontsource-variable/manrope';
import './style.css';
import { Showcase, FieldPass } from './Showcase.jsx';
import FarmMap from './farm/FarmMap.jsx';
import Inspection from './inspection/Inspection.jsx';
import { inspections } from './inspection/parts.js';
import { Map as MapIcon, Search, ArrowUpDown, LayoutGrid, Tractor, Box, RefreshCw, ChevronLeft, RotateCcw, Activity, CirclePause, RadioTower, Warehouse, Github } from 'lucide-react';

const kinds = { tractor: 'Трактор', harvester: 'Комбайн', other: 'Другая техника' };
const actions = {
  continue: 'Продолжить работу', ready: 'Отправить в работу', refuel: 'Заправить',
  diagnose: 'Направить на диагностику', review_replacement: 'Оценить замену',
  verify_signal: 'Проверить данные',
};
const qualities = { ok: 'Годное', old: 'Требует проверки', unknown: 'Неизвестно' };
const dateTime = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeStyle: 'short' });
const number = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 });
const dateLabel = (value) => value ? dateTime.format(new Date(value)) : '—';
const stateOf = (unit) => unit.recommendation.signal_stale ? 'stale' : unit.telemetry.state;
const stateNames = { idle: 'Простаивает', working: 'В работе', stale: 'Нет свежих данных' };

function Alert({ message }) {
  return message ? <p className="alert" role="alert">{message}</p> : null;
}

function Brand() {
  return <div className="brand"><span className="brand-mark" aria-hidden="true"><Tractor size={26}/></span>Агро Трактор</div>;
}

function Login({ onLogin, initialError }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api('/session/');
      const result = await api('/login/', { method: 'POST', body: Object.fromEntries(data) });
      onLogin(result.user);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return <main className="login">
    <Brand />
    <section className="panel login-panel">
      <h1>Вход в систему</h1>
      <p className="muted">Мониторинг состояния и простоев сельхозтехники</p>
      <form onSubmit={submit}>
        <label>Имя пользователя<input name="username" autoComplete="username" required /></label>
        <label>Пароль<input name="password" type="password" autoComplete="current-password" required /></label>
        <Alert message={error} />
        <button className="primary" disabled={busy}>{busy ? 'Вход…' : 'Войти'}</button>
      </form>
    </section>
  </main>;
}

function Paginator({ data, page, setPage }) {
  if (!data?.next && !data?.previous) return null;
  return <nav className="pagination" aria-label="Страницы">
    <button disabled={!data.previous} onClick={() => setPage(page - 1)}>Назад</button>
    <span>Страница {page}</span>
    <button disabled={!data.next} onClick={() => setPage(page + 1)}>Далее</button>
  </nav>;
}

function Status({ unit }) {
  const state = stateOf(unit);
  return <span className={'status ' + state}><i aria-hidden="true" />{stateNames[state]}</span>;
}

function FleetList({ featured, stats, catalog, busy, error, filters, setFilters, onOpen, onCreate, onRefresh, manager }) {
  const icons = {total: Warehouse, working: Activity, idle: CirclePause, stale: RadioTower};
  function change(event) {
    const { name, value } = event.target;
    setFilters({ ...filters, [name]: value, page: 1 });
  }
  return <>
    {demoMode && <Showcase unit={featured} onEnter={onOpen}/>}
    <div className="metrics" aria-label="Сводка по парку">
      {[['total', 'Всего машин'], ['working', 'В работе'], ['idle', 'Простаивает'], ['stale', 'Нет свежих данных']].map(([key, label]) =>
        <div className={'metric ' + key} key={key}><i>{React.createElement(icons[key], {size:22})}</i><span>{label}</span><strong>{stats?.[key] ?? '—'}</strong></div>
      )}
    </div>
    <div className="catalog-heading">
      <h2>Парк техники</h2>
      <div className="toolbar">
        <label><Search size={18}/><input aria-label="Поиск" type="search" name="search" value={filters.search} onChange={change} placeholder="Поиск по названию или коду" /></label>
        <label><LayoutGrid size={17}/><select aria-label="Тип" name="kind" value={filters.kind} onChange={change}>
          <option value="">Вся техника</option>
          {Object.entries(kinds).map(([value, name]) => <option value={value} key={value}>{name}</option>)}
        </select></label>
        <label><ArrowUpDown size={18}/><select aria-label="Сортировка" name="ordering" value={filters.ordering} onChange={change}>
          <option value="inventory_code">По коду</option>
          <option value="manufactured_year">Сначала старые</option>
          <option value="-manufactured_year">Сначала новые</option>
          <option value="next_diagnostic_on">По сроку диагностики</option>
        </select></label>
        <button title="Обновить" aria-label="Обновить" onClick={onRefresh}><RefreshCw size={17}/></button>
        {manager && !demoMode && <button className="primary" onClick={onCreate}>Добавить машину</button>}
      </div>
    </div>
    <section className="panel catalog">
      <Alert message={error} />
      {busy && <p className="subtle-text" role="status">Обновляем список…</p>}
      {catalog?.results.length === 0 && !busy && <p className="subtle-text">По этому запросу машин нет.</p>}
      {!!catalog?.results.length && <div className="table-scroll">
        <table>
          <thead><tr><th>Машина</th><th>Состояние</th><th>Топливо</th><th>Простой за 30 дней</th><th>Рекомендация</th><th>Осмотр</th></tr></thead>
          <tbody>{catalog.results.map((unit) => <tr key={unit.id}>
            <td><div className="machine"><span className="machine-icon"><Tractor size={23}/></span><div><button className="text-button" onClick={() => onOpen(unit.id)}>{unit.name}</button><small>{unit.inventory_code} · {kinds[unit.kind]}</small></div></div></td>
            <td><Status unit={unit} /></td>
            <td>{unit.telemetry ? <span className="fuel">{unit.telemetry.fuel_percent} %<meter min="0" max="100" value={unit.telemetry.fuel_percent}/></span> : '—'}</td>
            <td>{number.format(unit.recommendation.downtime_hours)} ч</td>
            <td><span className={'action ' + unit.recommendation.action}>{actions[unit.recommendation.action]}</span></td>
            <td>{Object.hasOwn(inspections, unit.inventory_code) && <button className="primary inspect-link" onClick={() => onOpen(unit.id)}><Box size={18}/>3D-осмотр</button>}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      <Paginator data={catalog} page={filters.page} setPage={(page) => setFilters({ ...filters, page })} />
    </section>
  </>;
}

function History({ id, type, refresh }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  useEffect(() => {
    const abort = new AbortController();
    setState((previous) => ({ loading: !previous.data, data: previous.data, error: '' }));
    api('/machines/' + id + '/' + type + '/?page=' + page, { signal: abort.signal })
      .then((data) => setState({ loading: false, data, error: '' }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ loading: false, data: null, error: error.message });
      });
    return () => abort.abort();
  }, [id, type, page, refresh]);
  const downtime = type === 'downtimes';
  return <section className="panel box">
    <h2>{downtime ? 'Журнал простоев' : 'Журнал решений'}</h2>
    <Alert message={state.error} />
    {state.loading && <p className="muted" role="status">Загрузка…</p>}
    {state.data?.results.length === 0 && <p className="muted">Записей пока нет.</p>}
    {!!state.data?.results.length && <ul className="history">{state.data.results.map((record) =>
      <li key={record.id}>{downtime
        ? <><strong>{dateLabel(record.started_at)}</strong><span>{record.ended_at ? 'Окончание: ' + dateLabel(record.ended_at) : 'Окончание ещё не зафиксировано'}</span></>
        : <><strong>{actions[record.action]}</strong><span>{dateLabel(record.created_at)} · {record.decided_by}</span><span>{record.reason}</span>{record.comment && <span>{record.comment}</span>}</>}
      </li>)}</ul>}
    <Paginator data={state.data} page={page} setPage={setPage} />
  </section>;
}

function MachineDetails({ backLabel, finish, unit, error, onBack, onEdit, onRefresh, manager, refresh }) {
  const [comment, setComment] = useState('');
  const [problem, setProblem] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function saveDecision(event) {
    event.preventDefault();
    setBusy(true);
    setProblem('');
    setMessage('');
    try {
      await api('/machines/' + unit.id + '/decisions/', {
        method: 'POST',
        body: { action: unit.recommendation.action, sample_id: unit.telemetry?.id ?? null, comment },
      });
      setComment('');
      setMessage('Решение внесено в журнал.');
      onRefresh();
    } catch (error) {
      setProblem(error.message);
      if (error.status === 409) onRefresh();
    } finally {
      setBusy(false);
    }
  }
  return <>
    <button className="back" onClick={onBack}><ChevronLeft size={19}/>{backLabel}</button>
    <Alert message={error} />
    {!unit && !error && <p role="status">Загрузка карточки…</p>}
    {unit && <>
      <div className="page-heading"><div><h1>{unit.name}</h1><p className="muted">{unit.inventory_code} · {kinds[unit.kind]} · {unit.manufactured_year} г.</p></div>
        <div className="button-row"><button onClick={onRefresh}><RefreshCw size={16}/>Обновить</button>{manager && !demoMode && <button onClick={onEdit}>Редактировать</button>}</div>
      </div>
      {Object.hasOwn(inspections, unit.inventory_code) && <Inspection key={unit.inventory_code} code={unit.inventory_code} name={unit.name} onFail={finish} />}
      <div className="detail-grid">
        <section className="panel box">
          <h2>Показания датчика</h2>
          <Status unit={unit} />
          <dl className="facts">
            <div><dt>Датчик</dt><dd>{unit.tracker_serial ?? 'Не привязан'}</dd></div>
            <div><dt>Последний сигнал</dt><dd>{dateLabel(unit.telemetry?.recorded_at)}</dd></div>
            <div><dt>Уровень топлива</dt><dd>{unit.telemetry ? unit.telemetry.fuel_percent + ' %' : '—'}</dd></div>
            <div><dt>Качество топлива</dt><dd>{qualities[unit.telemetry?.fuel_quality] ?? '—'}</dd></div>
            <div><dt>Простой за 30 дней</dt><dd>{number.format(unit.recommendation.downtime_hours)} ч</dd></div>
            <div><dt>Плановая диагностика</dt><dd>{unit.next_diagnostic_on.split('-').reverse().join('.')}</dd></div>
          </dl>
          {unit.notes && <p className="muted">{unit.notes}</p>}
          {demoMode && unit.inventory_code === 'TR-03' && unit.telemetry.state !== 'working' && (
            <button type="button" onClick={() => { simulateNextSignal(unit.id, unit.telemetry.id); onRefresh(); }}>
              {unit.telemetry.fuel_quality === 'old' ? 'Имитировать проверку топлива' : 'Имитировать выход на работу'}
            </button>
          )}
        </section>
        <section className="panel box recommendation">
          <h2>Рекомендация</h2>
          <strong className={'action ' + unit.recommendation.action}>{actions[unit.recommendation.action]}</strong>
          <p>{unit.recommendation.reason}</p>
          {manager && <form onSubmit={saveDecision}>
            <label>Комментарий к решению<textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={500} rows={3} /></label>
            <Alert message={problem} />
            {message && <p className="success" role="status">{message}</p>}
            <button className="primary" disabled={busy}>{busy ? 'Сохранение…' : 'Зафиксировать решение'}</button>
          </form>}
        </section>
        <History id={unit.id} type="downtimes" refresh={refresh} />
        <History id={unit.id} type="decisions" refresh={refresh} />
      </div>
    </>}
  </>;
}

function EditMachine({ unit, onCancel, onSaved, onDeleted }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const path = unit ? '/machines/' + unit.id + '/' : '/machines/';
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const result = await api(path, { method: unit ? 'PATCH' : 'POST', body: values });
      onSaved(result.id);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setBusy(true);
    setError('');
    try {
      await api(path, { method: 'DELETE' });
      onDeleted();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="panel box edit">
    <h1>{unit ? 'Редактировать машину' : 'Добавить машину'}</h1>
    <form onSubmit={submit}>
      <label>Инвентарный код<input name="inventory_code" defaultValue={unit?.inventory_code} maxLength={32} required /></label>
      <label>Название<input name="name" defaultValue={unit?.name} maxLength={100} required /></label>
      <label>Тип<select name="kind" defaultValue={unit?.kind ?? 'tractor'}>
        {Object.entries(kinds).map(([value, name]) => <option value={value} key={value}>{name}</option>)}
      </select></label>
      <label>Год выпуска<input name="manufactured_year" type="number" defaultValue={unit?.manufactured_year} min={1900} max={new Date().getFullYear()} required /></label>
      <label>Дата плановой диагностики<input name="next_diagnostic_on" type="date" defaultValue={unit?.next_diagnostic_on} required /></label>
      <label>Примечание<textarea name="notes" defaultValue={unit?.notes} maxLength={1000} rows={3} /></label>
      <Alert message={error} />
      <div className="button-row">
        <button className="primary" disabled={busy}>Сохранить</button>
        <button type="button" onClick={onCancel} disabled={busy}>Отмена</button>
        {unit && <button type="button" className="danger" onClick={() => setConfirm(true)} disabled={busy || confirm}>Удалить</button>}
      </div>
      {confirm && <div className="confirm">
        <p>Удалить карточку {unit.inventory_code}? Удаление доступно для машин без датчика и истории.</p>
        <div className="button-row"><button type="button" className="danger" onClick={remove} disabled={busy}>Подтвердить удаление</button>
          <button type="button" onClick={() => setConfirm(false)} disabled={busy}>Оставить карточку</button></div>
      </div>}
    </form>
  </section>;
}

function Fleet({ user, onExit }) {
  const [mapActive, setMapActive] = useState(() => window.location.hash === '#farm');
  const [filters, setFilters] = useState({ search: '', kind: '', ordering: 'inventory_code', page: 1 });
  const [selection, setSelection] = useState(null);
  const [edit, setEdit] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [catalog, setCatalog] = useState(null);
  const [featured, setFeatured] = useState(null);
  const [intro, setIntro] = useState(false);
  const finish = React.useCallback(() => setIntro(false), []);
  const [stats, setStats] = useState(null);
  const [unit, setUnit] = useState(null);
  const [listBusy, setListBusy] = useState(false);
  const [listError, setListError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [exitError, setExitError] = useState('');
  const manager = user.role === 'manager';
  const reload = () => setRefresh((value) => value + 1);

  useEffect(() => {
    if (edit || demoMode) return;
    const updateIfVisible = () => {
      if (document.visibilityState === 'visible') setRefresh((value) => value + 1);
    };
    const timer = setInterval(updateIfVisible, 30000);
    document.addEventListener('visibilitychange', updateIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', updateIfVisible);
    };
  }, [edit]);

  useEffect(() => {
    if (mapActive || selection || edit) return;
    const abort = new AbortController();
    setListBusy(true);
    setListError('');
    const params = new URLSearchParams(filters);
    const timer = setTimeout(() => {
      Promise.all([api('/machines/?' + params, { signal: abort.signal }), api('/overview/', { signal: abort.signal })])
        .then(([catalog, stats]) => {
          setCatalog(catalog);
          if (demoMode) {
            const mtz = catalog.results.find(unit => unit.inventory_code === 'TR-03');
            if (mtz) setFeatured(mtz);
          }
          setStats(stats);
          setListBusy(false);
        })
        .catch((error) => {
          if (error.name === 'AbortError') return;
          if (error.status === 404 && filters.page > 1) {
            setFilters({ ...filters, page: filters.page - 1 });
          } else {
            setListError(error.message);
            setListBusy(false);
          }
        });
    }, 140);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [filters, refresh, selection, edit, mapActive]);

  useEffect(() => {
    if (!selection || edit) return;
    const abort = new AbortController();
    setDetailError('');
    api('/machines/' + selection + '/', { signal: abort.signal }).then(setUnit).catch((error) => {
      if (error.name !== 'AbortError') setDetailError(error.message);
    });
    return () => abort.abort();
  }, [selection, edit, refresh]);

  function open(id, animate = false) {
    if (intro) return;
    setIntro(animate);
    window.scrollTo(0, 0);
    setUnit(animate ? featured : null);
    setDetailError('');
    setSelection(id);
    setEdit(false);
  }
  function navigate(map) {
    const url = new URL(window.location.href);
    url.hash = map ? 'farm' : '';
    window.history.replaceState(window.history.state, '', url);
    setMapActive(map);
    open(null);
  }
  async function exit() {
    try {
      await api('/logout/', { method: 'POST' });
      onExit();
    } catch (error) {
      setExitError(error.message);
    }
  }
  return <>
    {intro && <FieldPass finish={finish}/>}
    <header inert={intro}><div className="header-inner"><Brand /><nav className="fleet-nav" aria-label="Разделы">
        <button aria-current={!mapActive ? 'page' : undefined} onClick={() => navigate(false)}><LayoutGrid size={17}/>Парк техники</button>
        <button aria-current={mapActive ? 'page' : undefined} onClick={() => navigate(true)}><MapIcon size={18}/>Карта хозяйства</button>
      </nav>
      <div className="identity">{demoMode && <a href="https://github.com/Fwor1d/AgroTractor-s" aria-label="Код и документация"><Github size={21}/></a>}<span>{user.username} <small>{manager ? 'Диспетчер' : 'Наблюдатель'}</small></span>{demoMode
      ? <button aria-label="Сбросить демо" onClick={() => { resetDemo(); navigate(false); reload(); }}><RotateCcw size={16}/><span>Сбросить демо</span></button>
      : <button onClick={exit}>Выйти</button>}</div></div></header>
    <main className="workspace" inert={intro}>
      <Alert message={exitError} />
      {mapActive && <div hidden={!!selection}><FarmMap onOpen={open} active={!selection}/></div>}
      {edit ? <EditMachine unit={selection ? unit : null} onCancel={() => setEdit(false)} onSaved={(id) => { open(id); reload(); }} onDeleted={() => { open(null); reload(); }} />
        : selection ? <MachineDetails backLabel={mapActive ? 'Карта хозяйства' : 'Парк техники'} finish={finish} key={selection} unit={unit} error={detailError} onBack={() => open(null)}
          onEdit={() => setEdit(true)} onRefresh={reload} manager={manager} refresh={refresh} />
        : !mapActive && <FleetList featured={featured} stats={stats} catalog={catalog} busy={listBusy} error={listError} filters={filters}
          setFilters={setFilters} onOpen={open} onRefresh={reload} onCreate={() => setEdit(true)} manager={manager} />}
    </main>
  </>;
}

function App() {
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/session/').then(({ user }) => setUser(user)).catch((error) => {
      setError(error.message);
      setUser(null);
    });
  }, []);
  if (user === undefined) return <main className="login"><Brand /><p role="status">Открываем рабочее место…</p></main>;
  return user ? <Fleet user={user} onExit={() => setUser(null)} /> : <Login initialError={error} onLogin={setUser} />;
}

createRoot(document.getElementById('root')).render(<App />);
