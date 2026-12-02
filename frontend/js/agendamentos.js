montarMenu('agendamentos');

let clienteEscolhido = null;
let horarioEscolhido = null;
let horariosDoCliente = [];

const campoBuscaCliente = document.getElementById('busca-cliente');
const campoServico = document.getElementById('servico');
const campoProfissional = document.getElementById('profissional');
const campoData = document.getElementById('data');
const botaoConfirmar = document.getElementById('botao-confirmar');

async function buscarClientes() {
  const texto = campoBuscaCliente.value.trim();
  const resultado = document.getElementById('resultado-busca');
  resultado.innerHTML = '';

  if (texto.length < 2) {
    document.getElementById('cadastro-rapido').style.display = 'none';
    return;
  }

  try {
    const clientes = await chamarApi(rotaDaEmpresa('/clientes?busca=' + encodeURIComponent(texto)));

    for (const cliente of clientes) {
      const item = document.createElement('div');
      item.innerHTML = '<strong>' + escapar(cliente.nome) + '</strong> · ' + escapar(cliente.telefone);
      item.addEventListener('click', () => escolherCliente(cliente));
      resultado.appendChild(item);
    }

    document.getElementById('cadastro-rapido').style.display = 'block';
    if (/\d/.test(texto)) {
      document.getElementById('novo-telefone').value = texto;
    } else {
      document.getElementById('novo-nome').value = texto;
    }
    if (clientes.length === 0) {
      resultado.innerHTML = '<div class="vazio">Nenhum cliente encontrado.</div>';
    }
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

async function escolherCliente(cliente) {
  clienteEscolhido = cliente;
  horariosDoCliente = [];
  document.getElementById('resultado-busca').innerHTML = '';
  document.getElementById('cadastro-rapido').style.display = 'none';
  campoBuscaCliente.value = '';

  let texto = '✔ ' + escapar(cliente.nome) + ' · ' + escapar(cliente.telefone);
  if (cliente.observacao) {
    texto += '<br><small>Obs: ' + escapar(cliente.observacao) + '</small>';
  }
  document.getElementById('cliente-escolhido').innerHTML =
    '<div class="cliente-escolhido">' + texto + '<div id="horarios-do-cliente"></div></div>';
  atualizarBotaoConfirmar();

  try {
    const marcados = await chamarApi(rotaDaEmpresa('/agendamentos?status=agendado&clienteId=' + cliente.id));
    if (clienteEscolhido !== cliente) {
      return;
    }
    horariosDoCliente = marcados.filter((a) => a.dataHora >= hojeTexto());

    if (horariosDoCliente.length > 0) {
      let lista = '<strong>Já tem marcado:</strong>';
      for (const a of horariosDoCliente) {
        lista += '<br>' + formatarDataHora(a.dataHora) + ' · ' + escapar(a.servicoNome) + ' com ' + escapar(a.profissionalNome);
      }
      document.getElementById('horarios-do-cliente').innerHTML = '<div class="horarios-do-cliente">' + lista + '</div>';
    }
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

document.getElementById('botao-cadastro-rapido').addEventListener('click', async (evento) => {
  const botao = evento.target;
  botao.disabled = true;

  const dados = {
    nome: document.getElementById('novo-nome').value,
    telefone: document.getElementById('novo-telefone').value
  };

  try {
    const cliente = await chamarApi(rotaDaEmpresa('/clientes'), 'POST', dados);
    mostrarMensagem('Cliente cadastrado!');
    document.getElementById('novo-nome').value = '';
    document.getElementById('novo-telefone').value = '';
    escolherCliente(cliente);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  } finally {
    botao.disabled = false;
  }
});

let esperaBusca;
campoBuscaCliente.addEventListener('input', () => {
  clearTimeout(esperaBusca);
  esperaBusca = setTimeout(buscarClientes, 300);
});

async function carregarOpcoes() {
  try {
    const servicos = await chamarApi(rotaDaEmpresa('/servicos?ativos=true'));
    const profissionais = await chamarApi(rotaDaEmpresa('/profissionais?ativos=true'));

    campoServico.innerHTML = '<option value="">Escolha...</option>';
    for (const servico of servicos) {
      campoServico.innerHTML += '<option value="' + servico.id + '">' + escapar(servico.nome) +
        ' (' + servico.duracaoMinutos + ' min · ' + formatarPreco(servico.preco) + ')</option>';
    }

    campoProfissional.innerHTML = '<option value="">Escolha...</option>';
    for (const profissional of profissionais) {
      campoProfissional.innerHTML += '<option value="' + profissional.id + '">' + escapar(profissional.nome) + '</option>';
    }
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

async function carregarHorarios() {
  const area = document.getElementById('horarios');
  horarioEscolhido = null;
  atualizarBotaoConfirmar();

  if (!campoServico.value || !campoProfissional.value || !campoData.value) {
    area.innerHTML = '<p class="vazio">Escolha serviço, profissional e data.</p>';
    return;
  }

  area.innerHTML = '<p class="vazio">Buscando horários...</p>';

  try {
    const caminho = '/agendamentos/horarios-livres?profissionalId=' + campoProfissional.value +
      '&servicoId=' + campoServico.value + '&data=' + campoData.value;
    const horarios = await chamarApi(rotaDaEmpresa(caminho));

    area.innerHTML = '';
    if (horarios.length === 0) {
      area.innerHTML = '<p class="vazio">Nenhum horário livre neste dia. Tente outra data ou outro profissional.</p>';
      return;
    }

    for (const horario of horarios) {
      const botao = criarBotao(horario, '', () => {
        area.querySelectorAll('button').forEach((b) => b.classList.remove('escolhido'));
        botao.classList.add('escolhido');
        horarioEscolhido = horario;
        atualizarBotaoConfirmar();
      });
      area.appendChild(botao);
    }
  } catch (erro) {
    area.innerHTML = '<p class="vazio">' + escapar(erro.message) + '</p>';
  }
}

campoServico.addEventListener('change', carregarHorarios);
campoProfissional.addEventListener('change', carregarHorarios);
campoData.addEventListener('change', carregarHorarios);

function atualizarBotaoConfirmar() {
  botaoConfirmar.disabled = !(clienteEscolhido && horarioEscolhido);
}

botaoConfirmar.addEventListener('click', async () => {
  const dados = {
    clienteId: clienteEscolhido.id,
    servicoId: Number(campoServico.value),
    profissionalId: Number(campoProfissional.value),
    dataHora: campoData.value + 'T' + horarioEscolhido,
    observacao: document.getElementById('observacao').value
  };

  botaoConfirmar.disabled = true;

  const noMesmoDia = horariosDoCliente.filter((a) => a.dataHora.startsWith(campoData.value));
  if (noMesmoDia.length > 0) {
    const lista = noMesmoDia
      .map((a) => formatarDataHora(a.dataHora) + ' · ' + a.servicoNome + ' com ' + a.profissionalNome)
      .join('\n');
    const continuar = confirm(
      clienteEscolhido.nome + ' já tem horário marcado neste dia:\n' + lista + '\n\nMarcar mais um mesmo assim?'
    );
    if (!continuar) {
      atualizarBotaoConfirmar();
      return;
    }
  }

  try {
    const agendamento = await chamarApi(rotaDaEmpresa('/agendamentos'), 'POST', dados);
    mostrarMensagem('Agendado: ' + agendamento.clienteNome + ' em ' + formatarDataHora(agendamento.dataHora) +
      ' com ' + agendamento.profissionalNome);

    clienteEscolhido = null;
    horariosDoCliente = [];
    document.getElementById('cliente-escolhido').innerHTML = '';
    document.getElementById('observacao').value = '';

    document.getElementById('filtro-data').value = campoData.value;
    carregarHorarios();
    carregarAgenda();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
    carregarHorarios();
  }
});

async function carregarAgenda() {
  const area = document.getElementById('lista-agendamentos');
  const data = document.getElementById('filtro-data').value;
  const status = document.getElementById('filtro-status').value;

  try {
    const agendamentos = await chamarApi(rotaDaEmpresa('/agendamentos?data=' + data + '&status=' + status));
    area.innerHTML = '';

    if (agendamentos.length === 0) {
      area.innerHTML = '<p class="vazio">Nenhum agendamento para este filtro.</p>';
      return;
    }
    for (const agendamento of agendamentos) {
      area.appendChild(criarCartaoAgendamento(agendamento, carregarAgenda));
    }
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

document.getElementById('filtro-data').addEventListener('change', carregarAgenda);
document.getElementById('filtro-status').addEventListener('change', carregarAgenda);

campoData.value = hojeTexto();
campoData.min = hojeTexto();
campoData.max = dataTexto(90);
document.getElementById('filtro-data').value = hojeTexto();
carregarOpcoes();
carregarAgenda();
