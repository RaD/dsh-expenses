window.__ModuleLoader__.load({
  id: '@local/expenses',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const PANEL_ID = 'expenses';
    const PRICES_KEY = 'dsh.expenses.model-prices';
    const DEFAULT_IN = 1;
    const DEFAULT_OUT = 3;

    const fmt = n => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n || 0);
    const money = n => new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(n || 0);
    const compact = n => new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);
    const isToday = t => { const d = new Date(); d.setHours(0, 0, 0, 0); return t >= d.getTime(); };

    function loadPrices() {
      try { return JSON.parse(localStorage.getItem(PRICES_KEY) || '{}') || {}; } catch (_) { return {}; }
    }
    function savePrices(prices) {
      try { localStorage.setItem(PRICES_KEY, JSON.stringify(prices)); } catch (_) {}
    }
    const modelKey = (provider, name) => provider ? provider + '::' + name : name;
    const priceOf = (prices, model, side) => {
      const scoped = prices[model.key] || prices[model.name]; // old model-only prices remain valid
      const v = scoped && scoped[side];
      return Number(v === undefined || v === '' ? (side === 'input' ? DEFAULT_IN : DEFAULT_OUT) : v) || 0;
    };
    const rowCost = (row, prices) => row.models.reduce(
      (sum, m) => sum + (m.input / 1e6) * priceOf(prices, m, 'input') + (m.output / 1e6) * priceOf(prices, m, 'output'), 0);
    const totals = (rows, prices) => rows.reduce((a, r) => ({
      input: a.input + r.input, output: a.output + r.output, requests: a.requests + r.requests,
      tools: a.tools + r.tools, cost: a.cost + rowCost(r, prices), sessions: a.sessions + 1,
    }), { input: 0, output: 0, requests: 0, tools: 0, cost: 0, sessions: 0 });

    function Icon() {
      return h('svg', { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4 19V5' }), h('path', { d: 'M4 19h16' }),
        h('rect', { x: 7, y: 11, width: 3, height: 5, rx: 0.8 }), h('rect', { x: 12, y: 7, width: 3, height: 9, rx: 0.8 }),
        h('rect', { x: 17, y: 13, width: 3, height: 3, rx: 0.8 }));
    }

    function StatCard({ label, accent, totals: t }) {
      const total = t.input + t.output;
      const inPct = total ? Math.round((t.input / total) * 100) : 50;
      return h('div', { className: 'ex-card' + (accent ? ' ex-card-accent' : '') },
        h('div', { className: 'ex-card-label' }, label),
        h('div', { className: 'ex-card-value' }, money(t.cost), h('span', { className: 'ex-cur' }, ' ₽')),
        h('div', { className: 'ex-bar', title: 'Вход ' + inPct + '% · Выход ' + (100 - inPct) + '%' },
          h('div', { className: 'ex-bar-in', style: { width: inPct + '%' } })),
        h('div', { className: 'ex-card-meta' },
          h('span', { className: 'ex-chip ex-chip-in' }, '↓ ' + compact(t.input)),
          h('span', { className: 'ex-chip ex-chip-out' }, '↑ ' + compact(t.output)),
          h('span', { className: 'ex-meta-text' }, t.requests + ' запросов · ' + t.tools + ' инструментов · ' + t.sessions + ' сессий')));
    }

    function PriceCard({ model, prices, onChange }) {
      const { key, provider, name } = model;
      const field = (side, label) => h('label', { className: 'ex-field' },
        h('span', null, label),
        h('div', { className: 'ex-input-wrap' },
          h('input', {
            type: 'number', min: 0, step: 0.01,
            value: prices[key] && prices[key][side] !== undefined ? prices[key][side] : (prices[name] && prices[name][side] !== undefined ? prices[name][side] : (side === 'input' ? DEFAULT_IN : DEFAULT_OUT)),
            onChange: e => onChange(key, side, e.target.value),
          }),
          h('em', null, '₽ / 1 млн')));
      return h('div', { className: 'ex-price' },
        h('div', { className: 'ex-model-name', title: (provider ? provider + ' / ' : '') + name }, h('i', { className: 'ex-dot' }), h('span', null, name),
          h('small', { className: 'ex-provider-name' }, provider || 'провайдер не указан')),
        h('div', { className: 'ex-fields' }, field('input', 'Вход'), field('output', 'Выход')));
    }

    function Page({ data, onRefresh }) {
      const [prices, setPrices] = React.useState(loadPrices);
      const [showPrices, setShowPrices] = React.useState(true);
      const update = (name, side, value) => setPrices(p => {
        const next = { ...p, [name]: { ...(p[name] || {}), [side]: value } };
        savePrices(next);
        return next;
      });
      const all = totals(data.rows, prices);
      const day = totals(data.rows.filter(r => isToday(r.date)), prices);

      const body = data.rows.length ? data.rows.map(r => {
        const tot = r.input + r.output;
        const inPct = tot ? Math.round((r.input / tot) * 100) : 50;
        return h('tr', { key: r.id },
          h('td', { className: 'ex-title' }, h('span', { className: 'ex-hover-cell', title: r.title }, h('span', { className: 'ex-clip' }, r.title))),
          h('td', { className: 'ex-model' }, h('span', { className: 'ex-hover-cell', title: r.models.map(m => (m.provider ? m.provider + ' / ' : '') + m.name).join(', ') }, h('span', { className: 'ex-clip' }, r.models.map(m => (m.provider ? m.provider + ' / ' : '') + m.name).join(', ')))),
          h('td', { className: 'ex-date' }, h('span', { className: 'ex-hover-cell', title: new Date(r.date).toLocaleString() }, h('span', { className: 'ex-clip' }, new Date(r.date).toLocaleString()))),
          h('td', { className: 'ex-in' }, fmt(r.input)),
          h('td', { className: 'ex-out' }, fmt(r.output)),
          h('td', { className: 'ex-split' }, h('div', { className: 'ex-bar ex-bar-sm' }, h('div', { className: 'ex-bar-in', style: { width: inPct + '%' } }))),
          h('td', { className: 'ex-num' }, r.requests),
          h('td', { className: 'ex-num' }, r.tools),
          h('td', { className: 'ex-cost' }, money(rowCost(r, prices)) + ' ₽'));
      }) : h('tr', null, h('td', { colSpan: 9, className: 'ex-empty' }, 'Сессий пока нет'));

      return h('div', { className: 'ex-page' },
        h('div', { className: 'ex-hero' },
          h('div', null,
            h('div', { className: 'ex-eyebrow' }, 'АНАЛИТИКА ИСПОЛЬЗОВАНИЯ'),
            h('h1', null, 'Расходы'),
            h('p', null, 'Токены и примерная стоимость по всем сессиям')),
          h('button', { className: 'ex-btn', onClick: onRefresh }, '↻  Обновить')),
        h('div', { className: 'ex-cards' },
          h(StatCard, { label: 'Сегодня', accent: true, totals: day }),
          h(StatCard, { label: 'За всё время', totals: all })),
        h('section', { className: 'ex-panel' },
          h('button', { className: 'ex-toggle', onClick: () => setShowPrices(!showPrices) },
            h('span', null, 'Цены моделей', h('small', null, 'за 1 млн токенов')),
            h('span', { className: 'ex-chev' }, showPrices ? '⌃' : '⌄')),
          showPrices && h('div', { className: 'ex-prices' },
            data.models.length
              ? data.models.map(model => h(PriceCard, { key: model.key, model, prices, onChange: update }))
              : h('div', { className: 'ex-muted ex-pad' }, 'Модели появятся после первого запроса'))),
        h('section', { className: 'ex-panel' },
          h('div', { className: 'ex-heading' },
            h('div', null, h('h2', null, 'Сессии'), h('span', null, data.rows.length + ' всего')),
            h('div', { className: 'ex-legend' }, h('i', { className: 'ex-dot ex-dot-in' }), 'Вход', h('i', { className: 'ex-dot ex-dot-out' }), 'Выход')),
          h('div', { className: 'ex-table-wrap' },
            h('table', null,
              h('thead', null, h('tr', null, ['Сессия', 'Модель', 'Дата', 'Вход', 'Выход', 'Доли', 'Запросы', 'Инстр.', 'Стоимость'].map(x => h('th', { key: x }, x)))),
              h('tbody', null, body)))));
    }

    const css = `
.ex-page{height:100%;overflow:auto;box-sizing:border-box;padding:38px 44px 56px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font:14px/1.45 system-ui,-apple-system,sans-serif}
.ex-page *{box-sizing:border-box}
.ex-hero{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:28px}
.ex-eyebrow{font-size:11px;letter-spacing:.16em;font-weight:700;color:var(--dsw-alias-brand-primary);margin-bottom:10px}
.ex-hero h1{font-size:32px;line-height:1.1;margin:0 0 8px;letter-spacing:-.035em}
.ex-hero p{margin:0;font-size:15px;color:var(--dsw-alias-label-secondary)}
.ex-btn{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:10px;padding:9px 16px;font:inherit;cursor:pointer;transition:border-color .15s,background .15s}
.ex-btn:hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1))}
.ex-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:20px}
.ex-card{position:relative;overflow:hidden;padding:22px 24px;border-radius:16px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1)}
.ex-card-accent{background:linear-gradient(135deg,var(--dsw-alias-bg-layer-1) 30%,color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,var(--dsw-alias-bg-layer-1)));border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l1))}
.ex-card-label{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}
.ex-card-value{font-size:34px;font-weight:700;letter-spacing:-.03em;margin:8px 0 14px}
.ex-cur{font-size:20px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.ex-bar{height:6px;border-radius:99px;overflow:hidden;background:var(--dsw-alias-state-success-primary)}
.ex-bar-in{height:100%;background:var(--dsw-alias-brand-primary);border-radius:99px 0 0 99px}
.ex-bar-sm{width:90px;height:5px}
.ex-card-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px}
.ex-chip{padding:3px 10px;border-radius:99px;font-size:12px;font-weight:600}
.ex-chip-in{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.ex-chip-out{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent)}
.ex-meta-text,.ex-muted,.ex-heading span,.ex-toggle small{color:var(--dsw-alias-label-secondary);font-size:12.5px}
.ex-panel{margin-bottom:20px;border-radius:16px;overflow:hidden;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1)}
.ex-toggle{width:100%;display:flex;justify-content:space-between;align-items:center;padding:18px 22px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:15px;font-weight:650;cursor:pointer}
.ex-toggle small{margin-left:10px;font-weight:400}
.ex-chev{color:var(--dsw-alias-label-secondary)}
.ex-prices{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px;padding:0 16px 18px}
.ex-price{padding:14px 16px;border-radius:12px;background:var(--dsw-alias-bg-layer-2);border:1px solid transparent;transition:border-color .15s}
.ex-price:hover,.ex-price:focus-within{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent)}
.ex-model-name{display:flex;align-items:center;gap:9px;font-weight:600;margin-bottom:12px;min-width:0}
.ex-model-name span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ex-provider-name{display:block;margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:400;letter-spacing:.02em}
.ex-dot{display:inline-block;width:8px;height:8px;flex:none;border-radius:50%;background:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent)}
.ex-dot-in{margin:0 6px 0 0;box-shadow:none}
.ex-dot-out{margin:0 6px 0 14px;box-shadow:none;background:var(--dsw-alias-state-success-primary)}
.ex-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ex-field span{display:block;font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);margin-bottom:5px}
.ex-input-wrap{display:flex;align-items:center;gap:6px;padding:0 10px;border-radius:9px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1)}
.ex-input-wrap:focus-within{border-color:var(--dsw-alias-brand-primary)}
.ex-input-wrap input{width:100%;min-width:0;padding:8px 0;border:0;outline:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-weight:600}
.ex-input-wrap em{font-style:normal;font-size:11px;white-space:nowrap;color:var(--dsw-alias-label-secondary)}
.ex-pad{padding:4px 22px 20px}
.ex-heading{display:flex;justify-content:space-between;align-items:center;padding:18px 22px}
.ex-heading h2{margin:0 0 3px;font-size:17px;letter-spacing:-.01em}
.ex-legend{display:flex;align-items:center;font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.ex-table-wrap{overflow:auto}
.ex-table-wrap table{width:100%;min-width:980px;border-collapse:collapse}
.ex-table-wrap th,.ex-table-wrap td{padding:13px 16px;text-align:left;white-space:nowrap;border-top:1px solid var(--dsw-alias-border-l1)}
.ex-table-wrap th{font-size:11px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 60%,transparent)}
.ex-table-wrap tbody tr{transition:background .12s}
.ex-table-wrap tbody tr:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,transparent)}
.ex-title,.ex-model{max-width:250px;font-weight:600}.ex-model{max-width:200px;color:var(--dsw-alias-label-secondary)}
.ex-hover-cell{position:relative;display:block;max-width:100%;cursor:help}.ex-clip{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ex-hover-cell:hover{z-index:50}.ex-hover-cell:hover::after{content:attr(title);position:absolute;left:-8px;top:calc(100% + 6px);z-index:50;max-width:360px;min-width:max-content;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 8px 24px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);white-space:normal;font-weight:400;font-size:12px;line-height:1.35;pointer-events:none;opacity:0;animation:ex-tooltip-in .12s ease .55s forwards}@keyframes ex-tooltip-in{to{opacity:1}}
.ex-date,.ex-num{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.ex-in{color:var(--dsw-alias-brand-primary);font-weight:600;font-variant-numeric:tabular-nums}
.ex-out{color:var(--dsw-alias-state-success-primary);font-weight:600;font-variant-numeric:tabular-nums}
.ex-cost{font-weight:700;font-variant-numeric:tabular-nums}
.ex-empty{text-align:center!important;padding:44px!important;color:var(--dsw-alias-label-secondary)}
.ex-icon-wrap{display:inline-flex;align-items:center;justify-content:center}
@media(max-width:860px){.ex-page{padding:24px 18px}.ex-cards{grid-template-columns:1fr}.ex-fields{grid-template-columns:1fr}}
`;

    return {
      name: '@local/expenses',
      inject: ['slots', 'layout', 'locale', 'remote', 'remote.session'],
      apply(ctx) {
        const styleTag = document.createElement('style');
        styleTag.setAttribute('data-plugin', '@local/expenses');
        styleTag.textContent = css;
        document.head.appendChild(styleTag);
        ctx.effect(() => () => styleTag.remove(), 'expenses: styles');

        let current = { rows: [], models: [] };
        const listeners = new Set();
        const notify = () => listeners.forEach(fn => fn());

        const refresh = async () => {
          try {
            const listed = await ctx.remote.session.list({});
            const items = listed && listed.ok ? listed.value.items : ((listed && listed.items) || []);
            const rows = [];
            const modelSet = new Map();
            for (const item of items) {
              if (item.blank) continue;
              let events = [];
              try {
                const page = await ctx.remote.session.page({ address: { kind: 'session', sessionId: item.sessionId }, maxMessages: 1000 });
                events = page && page.ok ? (page.value.records || []) : ((page && page.records) || []);
              } catch (_) {}
              let input = 0, output = 0, requests = 0, tools = 0, active = 'unknown';
              const byModel = {};
              for (const record of events) {
                const e = record.event || record;
                if (e.type === 'request/header') active = (e.data && e.data.header && e.data.header.config && e.data.header.config.model) || active;
                if (e.type === 'assistant/message') {
                  requests++;
                  const src = e.data && e.data.message && e.data.message.source;
                  const raw = (src && (src.model || src.name)) || active;
                  const name = String((typeof raw === 'string' ? raw : raw && raw.model) || 'unknown');
                  const provider = String((src && (src.provider || src.apiProvider)) || '');
                  const key = modelKey(provider, name);
                  modelSet.set(key, { key, provider, name });
                  byModel[key] = byModel[key] || { key, provider, name, input: 0, output: 0 };
                  const u = e.data && e.data.usage;
                  if (u) {
                    input += u.inputTokens || 0; output += u.outputTokens || 0;
                    byModel[key].input += u.inputTokens || 0; byModel[key].output += u.outputTokens || 0;
                  }
                }
                if (e.type === 'tool/call') tools++;
              }
              if (!Object.keys(byModel).length) { const key = modelKey('', active); modelSet.set(key, { key, provider: '', name: active }); byModel[key] = { key, provider: '', name: active, input: 0, output: 0 }; }
              rows.push({
                id: item.sessionId,
                // Session list summaries expose projections; the session-title plugin stores the
                // user-facing name in the `title` projection. Keep the id only as a final fallback.
                title: (item.projections && item.projections.values && item.projections.values.title)
                  || item.title || item.displayTitle || 'Без названия',
                date: item.updatedAt || Date.now(), input, output, requests, tools, models: Object.values(byModel),
              });
            }
            current = { rows, models: [...modelSet.values()] };
          } catch (_) { current = { rows: [], models: [] }; }
          notify();
        };
        refresh();

        const View = () => {
          const [, redraw] = React.useState(0);
          React.useEffect(() => { listeners.add(redraw); return () => listeners.delete(redraw); }, []);
          return h(Page, { data: current, onRefresh: refresh });
        };

        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 20, label: () => 'Расходы' }, Icon)), 'expenses: sidebar');
        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register(
          { name: 'main', key: PANEL_ID }, View)), 'expenses: panel');
        ctx.effect(() => ctx.remote.$on('api-session/added', refresh), 'expenses: added');
        ctx.effect(() => ctx.remote.$on('api-session/activity', refresh), 'expenses: activity');
      },
    };
  },
});
