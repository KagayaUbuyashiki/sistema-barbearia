montarMenu('profissionais');

const formulario = document.getElementById('form-profissional');

async function carregarProfissionais() {
  const tabela = document.getElementById('tabela-profissionais');

  try {
    const profissionais = await chamarApi(rotaDaEmpresa('/profissionais'));
    tabela.innerHTML = '';

    for (const profissional of profissionais) {
      const linha = document.createElement('tr');
      if (!profissional.ativo) {
        linha.className = 'inativo';
      }
      linha.innerHTML =
        '<td>' + escapar(profissional.nome) + '</td>' +
        '<td>' + escapar(profissional.telefone) + '</td>' +
        '<td>' + (profissional.ativo ? 'Ativo' : 'Inativo') + '</td>' +
        '<td></td>';

      const celulaBotoes = linha.lastElementChild;
      celulaBotoes.appendChild(criarBotao('Editar', 'botao-claro', () => editarProfissional(profissional)));

      if (profissional.ativo) {
        celulaBotoes.appendChild(criarBotao('Inativar', 'botao-vermelho', () => mudarSituacao(profissional, false)));
      } else {
        celulaBotoes.appendChild(criarBotao('Reativar', 'botao-verde', () => mudarSituacao(profissional, true)));
      }
      tabela.appendChild(linha);
    }
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

async function mudarSituacao(profissional, ativo) {
  if (!ativo && !confirm('Inativar ' + profissional.nome + '? Ele não vai mais aparecer para novos agendamentos.')) {
    return;
  }

  try {
    await chamarApi(rotaDaEmpresa('/profissionais/' + profissional.id), 'PUT', {
      nome: profissional.nome,
      telefone: profissional.telefone,
      ativo: ativo
    });
    mostrarMensagem(ativo ? 'Profissional reativado!' : 'Profissional inativado!');
    carregarProfissionais();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function editarProfissional(profissional) {
  document.getElementById('profissional-id').value = profissional.id;
  document.getElementById('nome').value = profissional.nome;
  document.getElementById('telefone').value = profissional.telefone;
  document.getElementById('titulo-form').textContent = 'Editando: ' + profissional.nome;
  document.getElementById('botao-cancelar-edicao').style.display = 'inline-block';
  window.scrollTo(0, 0);
}

function limparFormulario() {
  formulario.reset();
  document.getElementById('profissional-id').value = '';
  document.getElementById('titulo-form').textContent = 'Cadastrar profissional';
  document.getElementById('botao-cancelar-edicao').style.display = 'none';
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const botaoSalvar = evento.target.querySelector('button[type=submit]');
  botaoSalvar.disabled = true;

  const id = document.getElementById('profissional-id').value;
  const dados = {
    nome: document.getElementById('nome').value,
    telefone: document.getElementById('telefone').value
  };

  try {
    if (id) {
      await chamarApi(rotaDaEmpresa('/profissionais/' + id), 'PUT', dados);
      mostrarMensagem('Profissional atualizado!');
    } else {
      await chamarApi(rotaDaEmpresa('/profissionais'), 'POST', dados);
      mostrarMensagem('Profissional cadastrado!');
    }
    limparFormulario();
    carregarProfissionais();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  } finally {
    botaoSalvar.disabled = false;
  }
});

document.getElementById('botao-cancelar-edicao').addEventListener('click', limparFormulario);

carregarProfissionais();
