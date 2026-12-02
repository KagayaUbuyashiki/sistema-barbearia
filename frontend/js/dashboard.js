montarMenu('dashboard');

function preencherLista(idDaLista, agendamentos, textoSeVazio) {
  const area = document.getElementById(idDaLista);
  area.innerHTML = '';

  if (agendamentos.length === 0) {
    area.innerHTML = '<p class="vazio">' + textoSeVazio + '</p>';
    return;
  }

  for (const agendamento of agendamentos) {
    area.appendChild(criarCartaoAgendamento(agendamento, carregarDashboard));
  }
}

async function carregarDashboard() {
  try {
    const pendentes = await chamarApi(rotaDaEmpresa('/agendamentos/pendentes'));
    const hoje = hojeTexto();

    const atrasados = pendentes.filter((a) => a.atrasado);
    const deHoje = pendentes.filter((a) => !a.atrasado && a.dataHora.startsWith(hoje));
    const proximos = pendentes.filter((a) => !a.atrasado && a.dataHora > hoje + 'T23:59');

    document.getElementById('total-atrasados').textContent = atrasados.length;
    document.getElementById('total-hoje').textContent = deHoje.length;
    document.getElementById('total-proximos').textContent = proximos.length;

    preencherLista('lista-atrasados', atrasados, 'Nada atrasado. Tudo em dia!');
    preencherLista('lista-hoje', deHoje, 'Nenhum horário restante hoje.');
    preencherLista('lista-proximos', proximos, 'Nenhum horário marcado para os próximos dias.');

    document.getElementById('ultima-atualizacao').textContent =
      'Atualizado às ' + new Date().toLocaleTimeString('pt-BR');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

carregarDashboard();

setInterval(carregarDashboard, 60 * 1000);
