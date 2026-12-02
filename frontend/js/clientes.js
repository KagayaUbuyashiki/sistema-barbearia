montarMenu('clientes');

const formulario = document.getElementById('form-cliente');
const campoBusca = document.getElementById('busca');

async function carregarClientes() {
  const tabela = document.getElementById('tabela-clientes');

  try {
    const busca = encodeURIComponent(campoBusca.value);
    const clientes = await chamarApi(rotaDaEmpresa('/clientes?busca=' + busca));

    tabela.innerHTML = '';
    if (clientes.length === 0) {
      tabela.innerHTML = '<tr><td colspan="4" class="vazio">Nenhum cliente encontrado.</td></tr>';
      return;
    }

    for (const cliente of clientes) {
      const linha = document.createElement('tr');
      linha.innerHTML =
        '<td>' + escapar(cliente.nome) + '</td>' +
        '<td>' + escapar(cliente.telefone) + '</td>' +
        '<td>' + escapar(cliente.observacao) + '</td>' +
        '<td></td>';
      linha.lastElementChild.appendChild(criarBotao('Editar', 'botao-claro', () => editarCliente(cliente)));
      tabela.appendChild(linha);
    }
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function editarCliente(cliente) {
  document.getElementById('cliente-id').value = cliente.id;
  document.getElementById('nome').value = cliente.nome;
  document.getElementById('telefone').value = cliente.telefone;
  document.getElementById('observacao').value = cliente.observacao;
  document.getElementById('titulo-form').textContent = 'Editando: ' + cliente.nome;
  document.getElementById('botao-cancelar-edicao').style.display = 'inline-block';
  window.scrollTo(0, 0);
}

function limparFormulario() {
  formulario.reset();
  document.getElementById('cliente-id').value = '';
  document.getElementById('titulo-form').textContent = 'Cadastrar cliente';
  document.getElementById('botao-cancelar-edicao').style.display = 'none';
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const botaoSalvar = evento.target.querySelector('button[type=submit]');
  botaoSalvar.disabled = true;

  const id = document.getElementById('cliente-id').value;
  const dados = {
    nome: document.getElementById('nome').value,
    telefone: document.getElementById('telefone').value,
    observacao: document.getElementById('observacao').value
  };

  try {
    if (id) {
      await chamarApi(rotaDaEmpresa('/clientes/' + id), 'PUT', dados);
      mostrarMensagem('Cliente atualizado!');
    } else {
      await chamarApi(rotaDaEmpresa('/clientes'), 'POST', dados);
      mostrarMensagem('Cliente cadastrado!');
    }
    limparFormulario();
    carregarClientes();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  } finally {
    botaoSalvar.disabled = false;
  }
});

document.getElementById('botao-cancelar-edicao').addEventListener('click', limparFormulario);

let esperaBusca;
campoBusca.addEventListener('input', () => {
  clearTimeout(esperaBusca);
  esperaBusca = setTimeout(carregarClientes, 300);
});

carregarClientes();
