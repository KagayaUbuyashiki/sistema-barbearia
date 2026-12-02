const fs = require('fs');
const path = require('path');
const { salvarBanco } = require('./banco');

const texto = fs.readFileSync(path.join(__dirname, 'dados-exemplo.json'), 'utf-8');
const banco = JSON.parse(texto);

function criarDataHora(diasAPartirDeHoje, hora) {
  const data = new Date();
  data.setDate(data.getDate() + diasAPartirDeHoje);
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return ano + '-' + mes + '-' + dia + 'T' + hora;
}

function criarAgendamento(clienteId, profissionalId, servicoId, dias, hora, status) {
  const servico = banco.servicos.find((s) => s.id === servicoId);
  const cliente = banco.clientes.find((c) => c.id === clienteId);

  banco.agendamentos.push({
    id: banco.agendamentos.length + 1,
    empresaId: cliente.empresaId,
    clienteId: clienteId,
    profissionalId: profissionalId,
    servicoId: servicoId,
    dataHora: criarDataHora(dias, hora),
    duracaoMinutos: servico.duracaoMinutos,
    precoCobrado: servico.preco,
    status: status,
    observacao: '',
    criadoEm: criarDataHora(dias - 1, '10:00'),
    finalizadoEm: status === 'agendado' ? null : criarDataHora(dias, '19:00')
  });
}

criarAgendamento(1, 1, 1, -1, '10:00', 'agendado');
criarAgendamento(2, 2, 3, -1, '15:00', 'agendado');
criarAgendamento(3, 1, 2, -1, '11:00', 'concluido');
criarAgendamento(4, 2, 1, -1, '16:00', 'faltou');
criarAgendamento(5, 3, 1, -5, '14:00', 'concluido');
criarAgendamento(3, 1, 1, 0, '09:00', 'agendado');
criarAgendamento(5, 2, 3, 0, '11:00', 'agendado');
criarAgendamento(1, 1, 2, 0, '14:00', 'agendado');
criarAgendamento(4, 1, 1, 0, '17:30', 'agendado');
criarAgendamento(2, 2, 1, 0, '18:00', 'agendado');
criarAgendamento(1, 2, 1, 1, '10:00', 'agendado');
criarAgendamento(3, 1, 3, 1, '15:00', 'agendado');

criarAgendamento(6, 4, 5, -1, '13:00', 'agendado');
criarAgendamento(7, 5, 7, 0, '10:00', 'agendado');
criarAgendamento(8, 4, 6, 0, '16:00', 'agendado');
criarAgendamento(9, 5, 5, 1, '09:30', 'agendado');

salvarBanco(banco);
console.log('Dados de exemplo criados com sucesso!');
console.log(banco.empresas.length + ' empresas, ' + banco.clientes.length + ' clientes, ' + banco.agendamentos.length + ' agendamentos.');
