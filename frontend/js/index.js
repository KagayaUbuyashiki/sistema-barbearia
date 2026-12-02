async function carregarEmpresas() {
  const lista = document.getElementById('lista-empresas');

  try {
    const empresas = await chamarApi('/empresas');
    lista.innerHTML = '';

    if (empresas.length === 0) {
      lista.innerHTML = '<p class="vazio">Nenhuma barbearia cadastrada. Cadastre a primeira abaixo.</p>';
      return;
    }

    for (const empresa of empresas) {
      const botao = document.createElement('button');
      botao.className = 'botao-empresa';
      botao.style.background = empresa.cor;
      botao.innerHTML = escapar(empresa.nome) + '<small>' + escapar(empresa.endereco) + '</small>';

      botao.addEventListener('click', () => {
        salvarEmpresa(empresa);
        window.location.href = 'dashboard.html';
      });

      lista.appendChild(botao);
    }
  } catch (erro) {
    lista.innerHTML = '<p class="vazio">' + escapar(erro.message) + '</p>';
  }
}

document.getElementById('form-empresa').addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const botaoSalvar = evento.target.querySelector('button[type=submit]');
  botaoSalvar.disabled = true;

  const dados = {
    nome: document.getElementById('nome').value,
    endereco: document.getElementById('endereco').value,
    cor: document.getElementById('cor').value
  };

  try {
    await chamarApi('/empresas', 'POST', dados);
    mostrarMensagem('Barbearia cadastrada!');
    document.getElementById('form-empresa').reset();
    carregarEmpresas();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  } finally {
    botaoSalvar.disabled = false;
  }
});

esquecerEmpresa();
carregarEmpresas();
