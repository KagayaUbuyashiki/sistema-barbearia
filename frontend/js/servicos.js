montarMenu('servicos');

const formulario = document.getElementById('form-servico');

async function carregarServicos() {
  const tabela = document.getElementById('tabela-servicos');

  try {
    const servicos = await chamarApi(rotaDaEmpresa('/servicos'));
    tabela.innerHTML = '';

    for (const servico of servicos) {
      const linha = document.createElement('tr');
      if (!servico.ativo) {
        linha.className = 'inativo';
      }
      linha.innerHTML =
        '<td>' + escapar(servico.nome) + '</td>' +
        '<td>' + formatarPreco(servico.preco) + '</td>' +
        '<td>' + servico.duracaoMinutos + ' min</td>' +
        '<td>' + (servico.ativo ? 'Ativo' : 'Inativo') + '</td>' +
        '<td></td>';

      const celulaBotoes = linha.lastElementChild;
      celulaBotoes.appendChild(criarBotao('Editar', 'botao-claro', () => editarServico(servico)));
      if (servico.ativo) {
        celulaBotoes.appendChild(criarBotao('Desativar', 'botao-vermelho', () => mudarSituacao(servico, false)));
      } else {
        celulaBotoes.appendChild(criarBotao('Reativar', 'botao-verde', () => mudarSituacao(servico, true)));
      }
      tabela.appendChild(linha);
    }
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

async function mudarSituacao(servico, ativo) {
  try {
    await chamarApi(rotaDaEmpresa('/servicos/' + servico.id), 'PUT', {
      nome: servico.nome,
      preco: servico.preco,
      duracaoMinutos: servico.duracaoMinutos,
      ativo: ativo
    });
    mostrarMensagem(ativo ? 'Serviço reativado!' : 'Serviço desativado!');
    carregarServicos();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function editarServico(servico) {
  document.getElementById('servico-id').value = servico.id;
  document.getElementById('nome').value = servico.nome;
  document.getElementById('preco').value = servico.preco;
  document.getElementById('duracao').value = servico.duracaoMinutos;
  document.getElementById('titulo-form').textContent = 'Editando: ' + servico.nome;
  document.getElementById('botao-cancelar-edicao').style.display = 'inline-block';
  window.scrollTo(0, 0);
}

function limparFormulario() {
  formulario.reset();
  document.getElementById('servico-id').value = '';
  document.getElementById('titulo-form').textContent = 'Cadastrar serviço';
  document.getElementById('botao-cancelar-edicao').style.display = 'none';
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const botaoSalvar = evento.target.querySelector('button[type=submit]');
  botaoSalvar.disabled = true;

  const id = document.getElementById('servico-id').value;
  const dados = {
    nome: document.getElementById('nome').value,
    preco: document.getElementById('preco').value,
    duracaoMinutos: document.getElementById('duracao').value
  };

  try {
    if (id) {
      await chamarApi(rotaDaEmpresa('/servicos/' + id), 'PUT', dados);
      mostrarMensagem('Serviço atualizado!');
    } else {
      await chamarApi(rotaDaEmpresa('/servicos'), 'POST', dados);
      mostrarMensagem('Serviço cadastrado!');
    }
    limparFormulario();
    carregarServicos();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  } finally {
    botaoSalvar.disabled = false;
  }
});

document.getElementById('botao-cancelar-edicao').addEventListener('click', limparFormulario);

carregarServicos();
