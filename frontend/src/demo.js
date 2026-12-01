export const demoMode = import.meta.env.MODE === 'pages';

const hour = 3600000;
const reasons = {
  refuel: 'Запас топлива ниже 15 %. Заправьте машину и проверьте новые показания.',
  diagnose: 'Качество топлива требует проверки перед выпуском.',
  review_replacement: 'Возраст машины превышает 18 лет, подтверждённый простой за 30 дней — 62 часа.',
  continue: 'Последний сигнал сообщает, что машина в работе.',
  ready: 'Топлива достаточно, качество подтверждено и срок диагностики ещё не наступил.',
};
const rows = [
  ['TR-01', 'МТЗ 82.1', 'tractor', 8, 24, 0, 'ok', 'idle', 'refuel'],
  ['TR-02', 'Кировец К-742', 'tractor', 6, 12, 0, 'ok', 'idle', 'refuel'],
  ['TR-03', 'МТЗ 1221', 'tractor', 10, 9, 68, 'old', 'idle', 'diagnose'],
  ['KM-01', 'Дон-1500Б', 'harvester', 24, 62, 42, 'ok', 'idle', 'review_replacement'],
  ['KM-02', 'ACROS 585', 'harvester', 7, 5, 76, 'ok', 'working', 'continue'],
];
const setRecommendation = (unit, action, downtime_hours) => {
  unit.recommendation = { action, reason: reasons[action], downtime_hours, signal_stale: false };
};

function createFleet() {
  const now = Date.now();
  const iso = (time) => new Date(time).toISOString();
  const fleet = new Map();
  for (const [index, [code, name, kind, age, hours, fuel, quality, state, action]] of rows.entries()) {
    const id = index + 1;
    const unit = {
      id, inventory_code: code, name, kind,
      manufactured_year: new Date(now).getFullYear() - age,
      next_diagnostic_on: iso(now + 14 * 24 * hour).slice(0, 10),
      notes: '',
      tracker_serial: 'demo-' + code.toLowerCase(),
      telemetry: { id, recorded_at: iso(now), state, fuel_percent: fuel, fuel_quality: quality },
    };
    setRecommendation(unit, action, hours);
    fleet.set(id, {
      unit,
      downtime: { id, started_at: iso(now - hours * hour), ended_at: state === 'working' ? iso(now) : null },
      decisions: [],
    });
  }
  return fleet;
}

let fleet;
let recordId = rows.length;
const demoUser = { username: 'Демодиспетчер', role: 'manager' };
const page = (results) => ({ count: results.length, results, next: null, previous: null });

export function resetDemo() {
  fleet = createFleet();
  recordId = rows.length;
}

export function simulateNextSignal(id, sampleId) {
  const entry = fleet?.get(id);
  if (!entry || entry.unit.inventory_code !== 'TR-03' || entry.unit.telemetry.id !== sampleId || entry.unit.telemetry.state === 'working') return;
  const { unit, downtime } = entry;
  const now = new Date();
  const wasChecked = unit.telemetry.fuel_quality === 'ok';
  unit.telemetry = {
    id: ++recordId,
    recorded_at: now.toISOString(),
    state: wasChecked ? 'working' : 'idle',
    fuel_percent: wasChecked ? 67 : 68,
    fuel_quality: 'ok',
  };
  if (wasChecked) downtime.ended_at = now.toISOString();
  const hours = (now - new Date(downtime.started_at)) / hour;
  setRecommendation(unit, wasChecked ? 'continue' : 'ready', Math.round(hours * 10) / 10);
}

function listFleet(params) {
  const kind = params.get('kind');
  const search = (params.get('search') || '').trim().toLowerCase();
  const ordering = params.get('ordering') || 'inventory_code';
  const descending = ordering.startsWith('-');
  const sortKey = descending ? ordering.slice(1) : ordering;
  const units = [...fleet.values()].map(({ unit }) => unit).filter((unit) =>
    (!kind || unit.kind === kind)
      && (unit.inventory_code.toLowerCase().includes(search) || unit.name.toLowerCase().includes(search)));
  units.sort((first, second) => {
    const order = String(first[sortKey]).localeCompare(String(second[sortKey]), 'ru', { numeric: true });
    return descending ? -order : order;
  });
  return page(units);
}

export function demoResponse(path, method, body) {
  fleet ??= createFleet();
  const url = new URL(path, 'https://demo.invalid');
  const route = url.pathname;
  if (route === '/session/') return [200, { user: demoUser }];
  if (route === '/overview/') {
    const working = [...fleet.values()].filter(({ unit }) => unit.telemetry.state === 'working').length;
    return [200, { total: fleet.size, working, idle: fleet.size - working, stale: 0 }];
  }
  if (route === '/machines/') return [200, listFleet(url.searchParams)];

  const match = route.match(/^\/machines\/(\d+)\/(?:(downtimes|decisions)\/)?$/);
  const entry = match && fleet.get(Number(match[1]));
  if (!entry) return [404, { detail: 'Карточка не найдена.' }];
  if (match[2] === 'downtimes') return [200, page([entry.downtime])];
  if (match[2] === 'decisions') {
    if (method === 'GET') return [200, page(entry.decisions)];
    const { recommendation, telemetry } = entry.unit;
    if (body.sample_id !== telemetry.id || body.action !== recommendation.action) {
      return [409, { detail: 'Показание изменилось. Повторите оценку машины.' }];
    }
    const decision = {
      id: ++recordId, action: body.action, reason: recommendation.reason, comment: body.comment,
      based_on: telemetry.id, decided_by: demoUser.username, created_at: new Date().toISOString(),
    };
    entry.decisions.unshift(decision);
    return [201, decision];
  }
  return [200, entry.unit];
}
