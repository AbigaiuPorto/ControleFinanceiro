
'use strict';

/* ABIGAIU PORTO BEAUTY — financeiro (Supabase) */

const SUPABASE_URL = 'https://messwittbbrotrdcjwap.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_qSuXP0O322h9sgXf9DBrUg_4kqKUWs6';

const catalogoInicial = [
  ['Volume egípcio', 'Cílios', 165],
  ['Mega egípcio', 'Cílios', 200],
  ['Volume brasileiro', 'Cílios', 140],
  ['Mega brasileiro', 'Cílios', 190],
  ['Brasileiro light', 'Cílios', 120],
  ['Efeito aurora', 'Cílios', 140],
  ['Fio a fio clássico', 'Cílios', 130],
  ['Manutenção de cílios', 'Cílios', 110],
  ['Remoção de cílios', 'Cílios', 35],
  ['Alongamento em gel', 'Unhas', 180],
  ['Fibra de vidro', 'Unhas', 200],
  ['Banho de gel', 'Unhas', 130],
  ['Esmaltação em gel (mãos)', 'Unhas', 90],
  ['Esmaltação em gel (pés)', 'Unhas', 90],
  ['Manutenção do alongamento', 'Unhas', 115],
  ['Manutenção do banho de gel', 'Unhas', 100],
  ['Remoção de alongamento', 'Unhas', 40],
  ['Encapsulada / Baby boomer', 'Unhas', 30],
  ['Unha quebrada', 'Unhas', 8],
  ['Design com henna', 'Sobrancelhas', 50],
  ['Design de sobrancelha', 'Sobrancelhas', 40],
  ['Mão', 'Mãos e pés', 35],
  ['Pé', 'Mãos e pés', 45],
  ['Buço', 'Sobrancelhas', 12],
  ['Mão e pé', 'Mãos e pés', 70],
  ['Plástica dos pés', 'Mãos e pés', 45]
];

let db, user, started = false, receivedTouched = false;
let services = [], attendances = [], expenses = [], payments = [], selectedItems = [];

/* ---------- Utilidades ---------- */

const $ = id => document.getElementById(id);
const num = v => Number(v || 0);
const money = v => num(v).toLocaleString('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});
const fixed = v => num(v).toFixed(2);
const today = () => new Date().toLocaleDateString('sv-SE');
const formatDate = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '—';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c =>
  ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]
);

const month = () => $('monthFilter').value || today().slice(0, 7);
const inMonth = date => String(date || '').slice(0, 7) === month();
const sum = (list, field) => list.reduce((t, i) => t + num(i[field]), 0);
const ok = r => {
  if (r.error) throw r.error;
  return r.data;
};

function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function setMsg(id, text, isError = true) {
  const el = $(id);
  el.textContent = text;
  el.style.color = isError ? 'var(--red)' : 'var(--green)';
}

function onSubmit(formId, msgId, fn) {
  $(formId).addEventListener('submit', async e => {
    e.preventDefault();

    const button = e.target.querySelector('[type=submit]');
    setMsg(msgId, '');

    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Salvando...';

    try {
      await fn();
    } catch (err) {
      console.error(err);
      const text = err.message || 'Algo deu errado. Tente de novo.';
      setMsg(msgId, text);
      toast(text);
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}

function delegate(id, handlers) {
  $(id).addEventListener('click', e => {
    for (const [key, fn] of Object.entries(handlers)) {
      const el = e.target.closest(
        `[data-${key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}]`
      );

      if (el) return fn(el.dataset[key]);
    }
  });
}

/* ---------- Autenticação ---------- */

function authStorage() {
  return {
    getItem: k => localStorage.getItem(k) || sessionStorage.getItem(k),

    setItem(k, v) {
      this.removeItem(k);
      ($('keepLoggedIn')?.checked !== false ? localStorage : sessionStorage)
        .setItem(k, v);
    },

    removeItem(k) {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    }
  };
}

function showAuth() {
  $('authView').classList.remove('hidden');
  $('appView').classList.add('hidden');
  $('loginPanel').classList.remove('hidden');
  $('signupPanel').classList.add('hidden');
}

function switchAuthPanel(showSignup) {
  $('loginPanel').classList.toggle('hidden', showSignup);
  $('signupPanel').classList.toggle('hidden', !showSignup);

  setMsg('authMessage', '');
  setMsg('signupMessage', '');
}

async function login() {
  const email = $('authEmail').value.trim();
  const password = $('authPassword').value;

  if (!email || !password) {
    throw new Error('Preencha o e-mail e a senha.');
  }

  ok(await db.auth.signInWithPassword({ email, password }));
}

async function signup() {
  const name = $('signupName').value.trim();
  const email = $('signupEmail').value.trim();
  const password = $('signupPassword').value;

  if (!name || !email || !password) {
    throw new Error('Preencha todos os campos.');
  }

  if (password.length < 6) {
    throw new Error('A senha precisa ter pelo menos 6 caracteres.');
  }

  if (password !== $('signupPasswordConfirm').value) {
    throw new Error('As senhas não são iguais.');
  }

  const data = ok(await db.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name,
        nome_completo: name
      }
    }
  }));

  if (!data.session) {
    setMsg(
      'signupMessage',
      'Cadastro realizado! Verifique seu e-mail para confirmar a conta.',
      false
    );
  }
}

async function recoverPassword() {
  const email = $('authEmail').value.trim();

  if (!email) {
    return setMsg('authMessage', 'Digite seu e-mail primeiro.');
  }

  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: location.href
  });

  setMsg(
    'authMessage',
    error
      ? error.message
      : 'Se o e-mail estiver cadastrado, você receberá instruções para redefinir a senha.',
    Boolean(error)
  );
}

/* ---------- Navegação ---------- */

const pageTitles = {
  dashboard: 'Visão geral',
  attendances: 'Atendimentos',
  expenses: 'Despesas',
  services: 'Serviços e preços'
};

function page(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));

  $(name + 'Page').classList.remove('hidden');

  document.querySelectorAll('.nav-link[data-page]').forEach(b =>
    b.classList.toggle('active', b.dataset.page === name)
  );

  $('pageTitle').textContent = pageTitles[name];
}

/* ---------- Dados ---------- */

async function seedCatalog() {
  const { data, error } = await db
    .from('servicos')
    .select('id')
    .eq('usuario_id', user.id)
    .limit(1);

  if (error) throw error;

  if (data && data.length > 0) return;

  const catalogo = catalogoInicial.map(([nome, categoria, preco]) => ({
    usuario_id: user.id,
    nome,
    categoria,
    preco,
    ativo: true
  }));

  ok(await db.from('servicos').insert(catalogo));
}

async function loadAll() {
  const usuarioId = user.id;

  const [s, a, e, p] = await Promise.all([
    db.from('servicos')
      .select('*')
      .eq('usuario_id', usuarioId)
      .eq('ativo', true)
      .order('categoria')
      .order('nome'),

    db.from('atendimentos')
      .select('*, itens_atendimento(*)')
      .eq('usuario_id', usuarioId)
      .order('data_atendimento', { ascending: false })
      .limit(500),

    db.from('despesas')
      .select('*')
      .eq('usuario_id', usuarioId)
      .order('data_despesa', { ascending: false })
      .limit(500),

    db.from('pagamentos')
      .select('*')
      .eq('usuario_id', usuarioId)
      .order('data_pagamento', { ascending: false })
      .limit(1000)
  ]);

  services = ok(s) || [];
  attendances = ok(a) || [];
  expenses = ok(e) || [];
  payments = ok(p) || [];

  renderAll();
}

const receivedFor = id =>
  sum(payments.filter(p => p.atendimento_id === id), 'valor');

function paymentBadge(a) {
  const received = receivedFor(a.id);

  const status =
    received >= num(a.valor_total) && received > 0
      ? 'pago'
      : received > 0
        ? 'parcial'
        : 'pendente';

  const label = {
    pago: 'Pago',
    parcial: 'Parcial',
    pendente: 'Pendente'
  }[status];

  return `<span class="status ${status}">${label}</span>`;
}

/* ---------- Renderização ---------- */

const table = (headers, rows) => `
  <table>
    <thead>
      <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
    </thead>
    <tbody>${rows.join('')}</tbody>
  </table>
`;

const tableOrEmpty = (list, headers, rowFn, emptyText) =>
  list.length
    ? table(headers, list.map(rowFn))
    : `<div class="empty-state">${emptyText}</div>`;

function renderAll() {
  renderDashboard();
  renderAttendances();
  renderExpenses();
  renderServices();
}

function renderDashboard() {
  const monthAtt = attendances.filter(a => inMonth(a.data_atendimento));

  const received = sum(
    payments.filter(p => inMonth(p.data_pagamento)),
    'valor'
  );

  const spent = sum(
    expenses.filter(e => inMonth(e.data_despesa)),
    'valor'
  );

  $('metricReceived').textContent = money(received);
  $('metricExpenses').textContent = money(spent);
  $('metricProfit').textContent = money(received - spent);
  $('metricCount').textContent = monthAtt.length;

  $('recentAttendances').innerHTML = tableOrEmpty(
    monthAtt.slice(0, 6),
    ['Data', 'Cliente', 'Recebido', 'Pagamento'],
    a => `
      <tr>
        <td>${formatDate(a.data_atendimento)}</td>
        <td>${esc(a.nome_cliente)}</td>
        <td class="money">${money(receivedFor(a.id))}</td>
        <td>${paymentBadge(a)}</td>
      </tr>
    `,
    'Nenhum atendimento registrado neste mês.'
  );

  renderRanking(monthAtt);
}

function renderRanking(monthAtt) {
  const counts = {};

  monthAtt.flatMap(a => a.itens_atendimento || []).forEach(item => {
    const name = item.nome_servico || 'Serviço sem nome';
    counts[name] = (counts[name] || 0) + 1;
  });

  const top = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  $('mostPerformedServices').innerHTML = top.length
    ? top.map(([name, count], i) => `
        <div class="ranking-item">
          <div class="ranking-info">
            <span class="ranking-position">${i + 1}</span>
            <span class="ranking-name">${esc(name)}</span>
            <strong>${count} ${count === 1 ? 'vez' : 'vezes'}</strong>
          </div>
          <div class="ranking-track">
            <div class="ranking-bar"
                 style="width:${(count / top[0][1]) * 100}%"></div>
          </div>
        </div>
      `).join('')
    : '<p class="empty-state">Ainda não há serviços realizados neste mês.</p>';
}

function renderAttendances() {
  const rows = attendances.filter(a => inMonth(a.data_atendimento));

  $('attendanceCount').textContent = `${rows.length} registros`;

  $('attendanceTable').innerHTML = tableOrEmpty(
    rows,
    ['Data', 'Cliente', 'Serviços', 'Total', 'Recebido', 'Status', 'Ações'],
    a => `
      <tr>
        <td>${formatDate(a.data_atendimento)}</td>
        <td><b>${esc(a.nome_cliente)}</b></td>
        <td>${esc(
          (a.itens_atendimento || []).map(i => i.nome_servico).join(', ') || '—'
        )}</td>
        <td class="money">${money(a.valor_total)}</td>
        <td class="money">${money(receivedFor(a.id))}</td>
        <td>${paymentBadge(a)}</td>
        <td>
          <div class="table-actions">
            <button class="mini-button" data-edit-att="${a.id}">Editar</button>
            <button class="mini-button danger" data-delete-att="${a.id}">Excluir</button>
          </div>
        </td>
      </tr>
    `,
    'Nenhum atendimento neste mês. Registre o primeiro acima.'
  );
}

function renderExpenses() {
  const rows = expenses.filter(e => inMonth(e.data_despesa));

  $('expenseCount').textContent = `${rows.length} registros`;

  $('expenseTable').innerHTML = tableOrEmpty(
    rows,
    ['Data', 'Descrição', 'Categoria', 'Valor', 'Ação'],
    e => `
      <tr>
        <td>${formatDate(e.data_despesa)}</td>
        <td>${esc(e.descricao)}</td>
        <td>${esc(e.categoria)}</td>
        <td class="money">${money(e.valor)}</td>
        <td>
          <button class="mini-button danger" data-delete-exp="${e.id}">
            Excluir
          </button>
        </td>
      </tr>
    `,
    'Nenhuma despesa neste mês.'
  );
}

function renderServices() {
  $('serviceCount').textContent = `${services.length} serviços`;

  $('serviceTable').innerHTML = tableOrEmpty(
    services,
    ['Serviço', 'Categoria', 'Preço padrão', 'Ação'],
    s => `
      <tr>
        <td>${esc(s.nome)}</td>
        <td>${esc(s.categoria || 'Outros')}</td>
        <td class="money">
          ${s.preco === null
            ? '<span class="muted">A definir</span>'
            : money(s.preco)}
        </td>
        <td>
          <div class="table-actions">
            <button class="mini-button" data-edit-service="${s.id}">
              Editar
            </button>
            <button class="mini-button danger" data-delete-service="${s.id}">
              Excluir
            </button>
          </div>
        </td>
      </tr>
    `,
    'Cadastre seu primeiro serviço.'
  );

  $('servicePicker').innerHTML =
    '<option value="">Selecione um serviço para adicionar</option>' +
    services.map(s => `
      <option value="${s.id}">
        ${esc(s.nome)} · ${s.preco === null ? 'A definir' : money(s.preco)}
      </option>
    `).join('');
}

/* ---------- Atendimentos ---------- */

function updateTotals() {
  const total = Math.max(
    0,
    sum(selectedItems, 'valor_unitario') - num($('discount').value)
  );

  $('totalAmount').value = fixed(total);

  if (!receivedTouched) {
    $('receivedAmount').value = fixed(total);
  }
}

function renderSelected() {
  $('selectedServices').innerHTML = selectedItems.length
    ? selectedItems.map((item, i) => `
        <div class="selected-item">
          <strong>${esc(item.nome_servico)}</strong>

          <input
            type="number"
            min="0"
            step="0.01"
            data-item-price="${i}"
            aria-label="Preço de ${esc(item.nome_servico)}"
            value="${fixed(item.valor_unitario)}"
          >

          <button
            type="button"
            class="remove-item"
            data-remove-item="${i}"
            aria-label="Remover serviço"
          >×</button>
        </div>
      `).join('')
    : '<p class="muted empty-hint">Nenhum serviço adicionado.</p>';

  updateTotals();
}

function resetAttendanceForm() {
  $('attendanceForm').reset();
  $('attendanceId').value = '';
  $('attendanceDate').value = today();
  $('discount').value = '0';

  receivedTouched = false;
  selectedItems = [];

  renderSelected();

  $('attendanceFormTitle').textContent = 'Novo atendimento';
  $('cancelAttendanceEdit').classList.add('hidden');

  setMsg('attendanceFormMessage', '');
}

function editAttendance(id) {
  const a = attendances.find(x => x.id === id);
  if (!a) return;

  $('attendanceId').value = a.id;
  $('clientName').value = a.nome_cliente;
  $('attendanceDate').value = a.data_atendimento;
  $('discount').value = fixed(a.desconto);
  $('attendanceNotes').value = a.observacoes || '';

  receivedTouched = true;

  selectedItems = (a.itens_atendimento || []).map(i => ({
    servico_id: i.servico_id,
    nome_servico: i.nome_servico,
    valor_unitario: num(i.valor_unitario)
  }));

  renderSelected();

  $('totalAmount').value = fixed(a.valor_total);
  $('receivedAmount').value = fixed(receivedFor(a.id));

  const payment = payments.find(p => p.atendimento_id === a.id);

  if (payment) {
    $('paymentMethod').value = payment.forma_pagamento;
  }

  $('attendanceFormTitle').textContent = 'Editar atendimento';
  $('cancelAttendanceEdit').classList.remove('hidden');

  $('attendanceFormPanel').scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}

async function saveAttendance() {
  const total = num($('totalAmount').value);
  const received = num($('receivedAmount').value);
  const date = $('attendanceDate').value;
  const id = $('attendanceId').value;

  if (!$('clientName').value.trim()) {
    throw new Error('Informe o nome da cliente.');
  }

  if (!selectedItems.length) {
    throw new Error('Adicione pelo menos um serviço.');
  }

  if (received < 0 || received > total) {
    throw new Error('O valor recebido deve estar entre zero e o total.');
  }

  const payload = {
    usuario_id: user.id,
    nome_cliente: $('clientName').value.trim(),
    data_atendimento: date,
    desconto: num($('discount').value),
    valor_total: total,
    observacoes: $('attendanceNotes').value.trim()
  };

  // 1. Atendimento
  let attId = id;

  if (id) {
    ok(await db.from('atendimentos')
      .update(payload)
      .eq('id', id)
      .eq('usuario_id', user.id));
  } else {
    attId = ok(await db.from('atendimentos')
      .insert(payload)
      .select('id')
      .single()).id;
  }

  // 2. Itens do atendimento
  const oldItemIds = (
    attendances.find(a => a.id === id)?.itens_atendimento || []
  ).map(i => i.id);

  if (selectedItems.length) {
    ok(await db.from('itens_atendimento').insert(
      selectedItems.map(i => ({
        atendimento_id: attId,
        usuario_id: user.id,
        servico_id: i.servico_id || null,
        nome_servico: i.nome_servico,
        valor_unitario: num(i.valor_unitario)
      }))
    ));
  }

  if (oldItemIds.length) {
    ok(await db.from('itens_atendimento')
      .delete()
      .in('id', oldItemIds));
  }

  // 3. Pagamento
  const old = payments.filter(p => p.atendimento_id === attId);

  const paymentMethod = $('paymentMethod').value;

  const allowedMethods = [
    'dinheiro',
    'pix',
    'debito',
    'credito',
    'transferencia',
    'outro'
  ];

  if (received > 0 && !allowedMethods.includes(paymentMethod)) {
    throw new Error('Selecione uma forma de pagamento válida.');
  }

  const row = {
    valor: received,
    forma_pagamento: paymentMethod,
    data_pagamento: date
  };

  if (received > 0 && old.length) {
    ok(await db.from('pagamentos')
      .update(row)
      .eq('id', old[0].id)
      .eq('usuario_id', user.id));

    if (old.length > 1) {
      ok(await db.from('pagamentos')
        .delete()
        .in('id', old.slice(1).map(p => p.id)));
    }
  } else if (received > 0) {
    ok(await db.from('pagamentos').insert({
      ...row,
      usuario_id: user.id,
      atendimento_id: attId
    }));
  } else if (old.length) {
    ok(await db.from('pagamentos')
      .delete()
      .in('id', old.map(p => p.id)));
  }

  resetAttendanceForm();
  await loadAll();

  toast('Atendimento salvo.');
}

/* ---------- Despesas e serviços ---------- */

async function saveExpense() {
  ok(await db.from('despesas').insert({
    usuario_id: user.id,
    descricao: $('expenseDescription').value.trim(),
    data_despesa: $('expenseDate').value,
    categoria: $('expenseCategory').value,
    valor: num($('expenseAmount').value)
  }));

  $('expenseForm').reset();
  $('expenseDate').value = today();

  await loadAll();

  toast('Despesa salva.');
}

async function saveService() {
  const nome = $('serviceName').value.trim();
  const categoria = $('serviceCategory').value;
  const raw = $('servicePrice').value;

  if (!nome) {
    throw new Error('Informe o nome do serviço.');
  }

  const duplicado = services.some(s =>
    s.nome.trim().toLowerCase() === nome.toLowerCase() &&
    (s.categoria || '') === categoria
  );

  if (duplicado) {
    throw new Error('Esse serviço já está cadastrado nesta categoria.');
  }

  ok(await db.from('servicos').insert({
    usuario_id: user.id,
    nome,
    categoria,
    preco: raw === '' ? null : num(raw),
    ativo: true
  }));

  $('serviceForm').reset();

  await loadAll();

  toast('Serviço cadastrado.');
}

async function editService(id) {
  const s = services.find(x => x.id === id);
  if (!s) return;

  const name = prompt('Nome do serviço:', s.nome);
  if (name === null) return;

  const priceText = prompt(
    'Preço padrão em reais (vazio = A definir):',
    s.preco ?? ''
  );

  if (priceText === null) return;

  if (!name.trim()) {
    return toast('Informe o nome do serviço.');
  }

  const preco = priceText.trim() === ''
    ? null
    : Number(priceText.replace(',', '.'));

  if (preco !== null && (!Number.isFinite(preco) || preco < 0)) {
    return toast('Informe um preço válido.');
  }

  const duplicado = services.some(item =>
    item.id !== id &&
    item.nome.trim().toLowerCase() === name.trim().toLowerCase() &&
    (item.categoria || '') === (s.categoria || '')
  );

  if (duplicado) {
    return toast('Já existe um serviço com esse nome nesta categoria.');
  }

  try {
    ok(await db.from('servicos')
      .update({
        nome: name.trim(),
        preco
      })
      .eq('id', id)
      .eq('usuario_id', user.id));

    await loadAll();

    toast('Serviço atualizado.');
  } catch (err) {
    toast(err.message);
  }
}

/* Serviços são desativados para preservar o histórico */
async function remove(tableName, id, label) {
  if (!confirm(`Deseja realmente excluir ${label}?`)) return;

  try {
    const query = db.from(tableName);

    const result = tableName === 'servicos'
      ? query.update({ ativo: false })
      : query.delete();

    ok(await result
      .eq('id', id)
      .eq('usuario_id', user.id));

    await loadAll();

    toast('Registro excluído.');
  } catch (err) {
    toast(err.message);
  }
}

/* ---------- Eventos ---------- */

function wireEvents() {
  onSubmit('authForm', 'authMessage', login);
  onSubmit('signupForm', 'signupMessage', signup);
  onSubmit('attendanceForm', 'attendanceFormMessage', saveAttendance);
  onSubmit('expenseForm', 'expenseMessage', saveExpense);
  onSubmit('serviceForm', 'serviceMessage', saveService);

  $('showSignup').addEventListener('click', () => switchAuthPanel(true));
  $('showLogin').addEventListener('click', () => switchAuthPanel(false));
  $('forgotPassword').addEventListener('click', recoverPassword);

  $('logoutBtn').addEventListener('click', () => db.auth.signOut());

  document.querySelectorAll('.toggle-password').forEach(button =>
    button.addEventListener('click', () => {
      const input = $(button.dataset.target);
      const showing = input.type === 'text';

      input.type = showing ? 'password' : 'text';
      button.textContent = showing ? 'Mostrar' : 'Ocultar';
    })
  );

  document.querySelectorAll('[data-page], [data-go]').forEach(button =>
    button.addEventListener('click', () =>
      page(button.dataset.page || button.dataset.go)
    )
  );

  const newAttendance = () => {
    resetAttendanceForm();
    $('attendanceFormPanel').scrollIntoView({ behavior: 'smooth' });
  };

  $('quickAdd').addEventListener('click', () => {
    page('attendances');
    newAttendance();
  });

  $('newAttendanceBtn').addEventListener('click', newAttendance);

  $('cancelAttendanceEdit').addEventListener('click', resetAttendanceForm);

  $('servicePicker').addEventListener('change', e => {
    const s = services.find(x => x.id === e.target.value);

    if (s) {
      selectedItems.push({
        servico_id: s.id,
        nome_servico: s.nome,
        valor_unitario: num(s.preco)
      });

      renderSelected();
    }

    e.target.value = '';
  });

  $('selectedServices').addEventListener('click', e => {
    const button = e.target.closest('[data-remove-item]');

    if (button) {
      selectedItems.splice(Number(button.dataset.removeItem), 1);
      renderSelected();
    }
  });

  $('selectedServices').addEventListener('change', e => {
    if (e.target.matches('[data-item-price]')) {
      selectedItems[Number(e.target.dataset.itemPrice)].valor_unitario =
        num(e.target.value);

      updateTotals();
    }
  });

  $('discount').addEventListener('input', updateTotals);

  $('totalAmount').addEventListener('input', () => {
    if (!receivedTouched) {
      $('receivedAmount').value = $('totalAmount').value;
    }
  });

  $('receivedAmount').addEventListener('input', () => {
    receivedTouched = true;
  });

  delegate('attendanceTable', {
    editAtt: editAttendance,
    deleteAtt: id => remove('atendimentos', id, 'este atendimento')
  });

  delegate('expenseTable', {
    deleteExp: id => remove('despesas', id, 'esta despesa')
  });

  delegate('serviceTable', {
    editService,
    deleteService: id => remove('servicos', id, 'este serviço')
  });

  $('monthFilter').addEventListener('change', renderAll);
}

/* ---------- Início ---------- */

async function startApp() {
  if (started) return;

  started = true;

  $('authView').classList.add('hidden');
  $('appView').classList.remove('hidden');

  $('userEmail').textContent = user.email || '';

  $('monthFilter').value = today().slice(0, 7);
  $('attendanceDate').value = today();
  $('expenseDate').value = today();

  try {
    await seedCatalog();
    await loadAll();
    page('dashboard');
  } catch (err) {
    console.error(err);
    toast(err.message || 'Erro ao carregar os dados.');
  }
}

function init() {
  const ready =
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_ANON_KEY.startsWith('sb_publishable_') &&
    window.supabase;

  if (!ready) {
    $('configWarning').classList.remove('hidden');
    $('authSubmit').disabled = true;
    $('authSubmit').textContent = 'Configure o Supabase';
    return;
  }

  db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      auth: {
        storage: authStorage(),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    }
  );

  wireEvents();

  db.auth.onAuthStateChange((_event, session) => {
    if (session) {
      user = session.user;
      setTimeout(startApp, 0);
    } else {
      user = null;
      started = false;
      services = [];
      attendances = [];
      expenses = [];
      payments = [];
      selectedItems = [];
      showAuth();
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
