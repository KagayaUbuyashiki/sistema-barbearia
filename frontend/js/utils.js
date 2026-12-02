function mostrarMensagem(texto, tipo = 'sucesso') {
  const aviso = document.createElement('div');
  aviso.className = 'aviso aviso-' + tipo;
  aviso.textContent = texto;
  document.body.appendChild(aviso);

  const tempo = tipo === 'erro' ? 6000 : 3000;
  setTimeout(() => aviso.remove(), tempo);
}

function escapar(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

function formatarPreco(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarDataHora(dataHora) {
  const [data, hora] = dataHora.split('T');
  const [ano, mes, dia] = data.split('-');
  return dia + '/' + mes + ' às ' + hora;
}

function dataTexto(diasAPartirDeHoje) {
  const data = new Date();
  data.setDate(data.getDate() + diasAPartirDeHoje);
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return data.getFullYear() + '-' + mes + '-' + dia;
}

function hojeTexto() {
  return dataTexto(0);
}

const NOMES_DOS_STATUS = {
  agendado: 'Agendado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  faltou: 'Cliente faltou'
};

async function finalizarAgendamento(agendamento, novoStatus, aoTerminar, areaDosBotoes) {
  const pergunta = 'Marcar o horário de ' + agendamento.clienteNome + ' (' +
    formatarDataHora(agendamento.dataHora) + ') como "' + NOMES_DOS_STATUS[novoStatus] + '"?\n\n' +
    'Essa ação NÃO pode ser desfeita.';

  if (!confirm(pergunta)) {
    return;
  }

  areaDosBotoes.querySelectorAll('button').forEach((botao) => {
    botao.disabled = true;
  });

  try {
    await chamarApi(rotaDaEmpresa('/agendamentos/' + agendamento.id + '/status'), 'PATCH', { status: novoStatus });
    mostrarMensagem('Agendamento atualizado!');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
  aoTerminar();
}

function criarCartaoAgendamento(agendamento, aoTerminar) {
  const cartao = document.createElement('div');
  cartao.className = 'cartao';
  if (agendamento.atrasado) {
    cartao.classList.add('cartao-atrasado');
  }

  cartao.innerHTML =
    '<div class="cartao-hora">' + formatarDataHora(agendamento.dataHora) + '</div>' +
    '<div><strong>' + escapar(agendamento.clienteNome) + '</strong> · ' + escapar(agendamento.clienteTelefone) + '</div>' +
    '<div>' + escapar(agendamento.servicoNome) + ' com ' + escapar(agendamento.profissionalNome) +
    ' · ' + formatarPreco(agendamento.precoCobrado) + '</div>' +
    '<div class="status status-' + agendamento.status + '">' + NOMES_DOS_STATUS[agendamento.status] + '</div>';

  if (agendamento.status === 'agendado') {
    const botoes = document.createElement('div');
    botoes.className = 'cartao-botoes';

    const jaComecou = new Date(agendamento.dataHora) <= new Date();
    if (jaComecou) {
      botoes.appendChild(criarBotao('Concluir', 'botao-verde', () => finalizarAgendamento(agendamento, 'concluido', aoTerminar, botoes)));
      botoes.appendChild(criarBotao('Faltou', 'botao-amarelo', () => finalizarAgendamento(agendamento, 'faltou', aoTerminar, botoes)));
    }
    botoes.appendChild(criarBotao('Cancelar', 'botao-vermelho', () => finalizarAgendamento(agendamento, 'cancelado', aoTerminar, botoes)));
    cartao.appendChild(botoes);
  }

  return cartao;
}

function criarBotao(texto, classe, aoClicar) {
  const botao = document.createElement('button');
  botao.textContent = texto;
  botao.className = classe;
  botao.addEventListener('click', aoClicar);
  return botao;
}
