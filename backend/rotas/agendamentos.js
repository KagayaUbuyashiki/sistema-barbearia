const express = require('express');
const { lerBanco, salvarBanco, gerarId } = require('../banco');

const router = express.Router({ mergeParams: true });

const HORA_ABERTURA = 9;
const HORA_FECHAMENTO = 19;
const INTERVALO_MINUTOS = 30;
const DIA_FECHADO = 0;
const DIAS_MAXIMOS_A_FRENTE = 90;

const STATUS_FINAIS = ['concluido', 'cancelado', 'faltou'];
const NOMES_DOS_STATUS = {
  agendado: 'Agendado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  faltou: 'Cliente faltou'
};

function somarMinutos(data, minutos) {
  return new Date(data.getTime() + minutos * 60 * 1000);
}

function dataParaTexto(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  const hora = String(data.getHours()).padStart(2, '0');
  const minuto = String(data.getMinutes()).padStart(2, '0');
  return ano + '-' + mes + '-' + dia + 'T' + hora + ':' + minuto;
}

function dataHoraValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(texto)) {
    return false;
  }
  const data = new Date(texto);
  return !isNaN(data.getTime()) && dataParaTexto(data) === texto;
}

function formatarParaMensagem(dataHora) {
  const [data, hora] = dataHora.split('T');
  const [ano, mes, dia] = data.split('-');
  return dia + '/' + mes + ' às ' + hora;
}

function passouDoLimite(data) {
  const limite = new Date();
  limite.setHours(0, 0, 0, 0);
  limite.setDate(limite.getDate() + DIAS_MAXIMOS_A_FRENTE + 1);
  return data >= limite;
}

function horariosBatem(agendamento, inicio, duracaoMinutos) {
  if (agendamento.status === 'cancelado' || agendamento.status === 'faltou') {
    return false;
  }

  const fim = somarMinutos(inicio, duracaoMinutos);
  const inicioOutro = new Date(agendamento.dataHora);
  const fimOutro = somarMinutos(inicioOutro, agendamento.duracaoMinutos);

  return inicio < fimOutro && inicioOutro < fim;
}

function acharConflitoDoProfissional(banco, profissionalId, inicio, duracaoMinutos) {
  return banco.agendamentos.find(
    (a) => a.profissionalId === profissionalId && horariosBatem(a, inicio, duracaoMinutos)
  );
}

function acharConflitoDoCliente(banco, clienteId, inicio, duracaoMinutos) {
  return banco.agendamentos.find(
    (a) => a.clienteId === clienteId && horariosBatem(a, inicio, duracaoMinutos)
  );
}

function montarDetalhes(agendamento, banco) {
  const cliente = banco.clientes.find((c) => c.id === agendamento.clienteId);
  const profissional = banco.profissionais.find((p) => p.id === agendamento.profissionalId);
  const servico = banco.servicos.find((s) => s.id === agendamento.servicoId);
  const fim = somarMinutos(new Date(agendamento.dataHora), agendamento.duracaoMinutos);

  return {
    ...agendamento,
    clienteNome: cliente ? cliente.nome : '(cliente removido)',
    clienteTelefone: cliente ? cliente.telefone : '',
    profissionalNome: profissional ? profissional.nome : '(profissional removido)',
    servicoNome: servico ? servico.nome : '(serviço removido)',
    atrasado: agendamento.status === 'agendado' && fim < new Date()
  };
}

router.get('/', (req, res) => {
  const banco = lerBanco();
  let lista = banco.agendamentos.filter((a) => a.empresaId === req.empresaId);

  if (req.query.data) {
    lista = lista.filter((a) => a.dataHora.startsWith(req.query.data));
  }
  if (req.query.status) {
    lista = lista.filter((a) => a.status === req.query.status);
  }
  if (req.query.profissionalId) {
    lista = lista.filter((a) => a.profissionalId === Number(req.query.profissionalId));
  }
  if (req.query.clienteId) {
    lista = lista.filter((a) => a.clienteId === Number(req.query.clienteId));
  }

  lista.sort((a, b) => a.dataHora.localeCompare(b.dataHora));
  res.json(lista.map((a) => montarDetalhes(a, banco)));
});

router.get('/pendentes', (req, res) => {
  const banco = lerBanco();
  const lista = banco.agendamentos
    .filter((a) => a.empresaId === req.empresaId && a.status === 'agendado')
    .sort((a, b) => a.dataHora.localeCompare(b.dataHora))
    .map((a) => montarDetalhes(a, banco));

  res.json(lista);
});

router.get('/horarios-livres', (req, res) => {
  const { profissionalId, servicoId, data } = req.query;

  if (!profissionalId || !servicoId || !data) {
    return res.status(400).json({ erro: 'Informe profissional, serviço e data para ver os horários.' });
  }

  const banco = lerBanco();
  const servico = banco.servicos.find((s) => s.id === Number(servicoId) && s.empresaId === req.empresaId);
  if (!servico) {
    return res.status(404).json({ erro: 'Serviço não encontrado.' });
  }
  if (!servico.ativo) {
    return res.status(400).json({ erro: 'O serviço ' + servico.nome + ' não é mais oferecido.' });
  }

  const profissional = banco.profissionais.find(
    (p) => p.id === Number(profissionalId) && p.empresaId === req.empresaId
  );
  if (!profissional) {
    return res.status(404).json({ erro: 'Profissional não encontrado.' });
  }
  if (!profissional.ativo) {
    return res.status(400).json({ erro: profissional.nome + ' não atende mais nesta barbearia.' });
  }

  if (!dataHoraValida(data + 'T00:00')) {
    return res.status(400).json({ erro: 'Data inválida.' });
  }
  if (new Date(data + 'T00:00').getDay() === DIA_FECHADO) {
    return res.status(400).json({ erro: 'A barbearia não abre aos domingos.' });
  }
  if (passouDoLimite(new Date(data + 'T00:00'))) {
    return res.status(400).json({ erro: 'Só dá para marcar até ' + DIAS_MAXIMOS_A_FRENTE + ' dias à frente.' });
  }

  const horarios = [];
  const agora = new Date();
  let inicio = new Date(data + 'T00:00');
  inicio.setHours(HORA_ABERTURA, 0, 0, 0);
  const fechamento = new Date(data + 'T00:00');
  fechamento.setHours(HORA_FECHAMENTO, 0, 0, 0);

  while (somarMinutos(inicio, servico.duracaoMinutos) <= fechamento) {
    const jaPassou = inicio < agora;
    const ocupado = acharConflitoDoProfissional(banco, profissional.id, inicio, servico.duracaoMinutos);

    if (!jaPassou && !ocupado) {
      horarios.push(dataParaTexto(inicio).slice(11));
    }
    inicio = somarMinutos(inicio, INTERVALO_MINUTOS);
  }

  res.json(horarios);
});

router.post('/', (req, res) => {
  const { clienteId, profissionalId, servicoId, dataHora, observacao } = req.body;
  const banco = lerBanco();

  if (!clienteId || !profissionalId || !servicoId || !dataHora) {
    return res.status(400).json({ erro: 'Escolha cliente, serviço, profissional e horário.' });
  }

  const cliente = banco.clientes.find((c) => c.id === Number(clienteId) && c.empresaId === req.empresaId);
  const profissional = banco.profissionais.find(
    (p) => p.id === Number(profissionalId) && p.empresaId === req.empresaId
  );
  const servico = banco.servicos.find((s) => s.id === Number(servicoId) && s.empresaId === req.empresaId);

  if (!cliente) return res.status(400).json({ erro: 'Cliente não encontrado nesta barbearia.' });
  if (!profissional) return res.status(400).json({ erro: 'Profissional não encontrado nesta barbearia.' });
  if (!servico) return res.status(400).json({ erro: 'Serviço não encontrado nesta barbearia.' });

  if (!profissional.ativo) return res.status(400).json({ erro: profissional.nome + ' não atende mais nesta barbearia.' });
  if (!servico.ativo) return res.status(400).json({ erro: 'O serviço ' + servico.nome + ' não é mais oferecido.' });

  if (!dataHoraValida(dataHora)) {
    return res.status(400).json({ erro: 'Data ou horário inválido.' });
  }

  if (observacao !== undefined && String(observacao).length > 200) {
    return res.status(400).json({ erro: 'A observação pode ter no máximo 200 letras.' });
  }

  const inicio = new Date(dataHora);
  const fim = somarMinutos(inicio, servico.duracaoMinutos);

  if (inicio.getMinutes() % INTERVALO_MINUTOS !== 0) {
    return res.status(400).json({ erro: 'Os horários são de 30 em 30 minutos, por exemplo 10:00 ou 10:30.' });
  }

  if (inicio < new Date()) {
    return res.status(400).json({ erro: 'Esse horário já passou. Escolha um horário futuro.' });
  }

  if (inicio.getDay() === DIA_FECHADO) {
    return res.status(400).json({ erro: 'A barbearia não abre aos domingos.' });
  }

  if (passouDoLimite(inicio)) {
    return res.status(400).json({
      erro: 'Só dá para marcar até ' + DIAS_MAXIMOS_A_FRENTE + ' dias à frente. Confira se o ano está certo.'
    });
  }

  const abertura = new Date(inicio);
  abertura.setHours(HORA_ABERTURA, 0, 0, 0);
  const fechamento = new Date(inicio);
  fechamento.setHours(HORA_FECHAMENTO, 0, 0, 0);
  if (inicio < abertura || fim > fechamento) {
    return res.status(400).json({
      erro: 'A barbearia funciona das ' + HORA_ABERTURA + 'h às ' + HORA_FECHAMENTO + 'h. O serviço precisa terminar até o fechamento.'
    });
  }

  const conflitoProfissional = acharConflitoDoProfissional(banco, profissional.id, inicio, servico.duracaoMinutos);
  if (conflitoProfissional && conflitoProfissional.clienteId === cliente.id) {
    return res.status(409).json({
      erro: 'Esse agendamento já foi registrado: ' + cliente.nome + ' com ' + profissional.nome + ' em ' +
        formatarParaMensagem(conflitoProfissional.dataHora) + '.'
    });
  }
  if (conflitoProfissional) {
    return res.status(409).json({
      erro: profissional.nome + ' já tem um atendimento nesse horário. Escolha outro horário ou outro profissional.'
    });
  }

  const conflitoCliente = acharConflitoDoCliente(banco, cliente.id, inicio, servico.duracaoMinutos);
  if (conflitoCliente) {
    const outroProfissional = banco.profissionais.find((p) => p.id === conflitoCliente.profissionalId);
    return res.status(409).json({
      erro: cliente.nome + ' já tem horário marcado nesse período: ' + formatarParaMensagem(conflitoCliente.dataHora) +
        ' com ' + outroProfissional.nome + '.'
    });
  }

  const novoAgendamento = {
    id: gerarId(banco.agendamentos),
    empresaId: req.empresaId,
    clienteId: cliente.id,
    profissionalId: profissional.id,
    servicoId: servico.id,
    dataHora: dataHora,
    duracaoMinutos: servico.duracaoMinutos,
    precoCobrado: servico.preco,
    status: 'agendado',
    observacao: String(observacao || '').trim(),
    criadoEm: dataParaTexto(new Date()),
    finalizadoEm: null
  };

  banco.agendamentos.push(novoAgendamento);
  salvarBanco(banco);
  res.status(201).json(montarDetalhes(novoAgendamento, banco));
});

router.patch('/:id/status', (req, res) => {
  const { status } = req.body;

  if (!STATUS_FINAIS.includes(status)) {
    return res.status(400).json({ erro: 'Status inválido. Use concluido, cancelado ou faltou.' });
  }

  const banco = lerBanco();
  const agendamento = banco.agendamentos.find(
    (a) => a.id === Number(req.params.id) && a.empresaId === req.empresaId
  );

  if (!agendamento) {
    return res.status(404).json({ erro: 'Agendamento não encontrado.' });
  }

  if (agendamento.status !== 'agendado') {
    return res.status(400).json({
      erro: 'Este agendamento já foi finalizado como "' + NOMES_DOS_STATUS[agendamento.status] + '" e não pode ser alterado.'
    });
  }

  if ((status === 'concluido' || status === 'faltou') && new Date(agendamento.dataHora) > new Date()) {
    return res.status(400).json({ erro: 'Esse horário ainda não começou. Só é possível cancelar.' });
  }

  agendamento.status = status;
  agendamento.finalizadoEm = dataParaTexto(new Date());

  salvarBanco(banco);
  res.json(montarDetalhes(agendamento, banco));
});

module.exports = router;
