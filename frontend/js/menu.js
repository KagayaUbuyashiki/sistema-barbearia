function montarMenu(paginaAtual) {
  const empresa = pegarEmpresa();

  if (!empresa) {
    window.location.href = 'index.html';
    return;
  }

  const itens = [
    ['dashboard.html', 'Dashboard'],
    ['agendamentos.html', 'Agendamentos'],
    ['clientes.html', 'Clientes'],
    ['profissionais.html', 'Profissionais'],
    ['servicos.html', 'Serviços']
  ];

  let links = '';
  for (const [arquivo, texto] of itens) {
    const classe = arquivo === paginaAtual + '.html' ? 'ativo' : '';
    links += '<a href="' + arquivo + '" class="' + classe + '">' + texto + '</a>';
  }

  const menu = document.getElementById('menu');
  menu.style.borderTop = '8px solid ' + empresa.cor;
  menu.innerHTML =
    '<div class="menu-empresa" style="background:' + empresa.cor + '">' +
    '  <small>Você está em</small>' +
    '  <strong>' + escapar(empresa.nome) + '</strong>' +
    '</div>' +
    '<nav>' + links + '</nav>' +
    '<button id="botao-trocar-empresa" class="botao-trocar">Trocar empresa</button>';

  document.body.style.borderTop = '6px solid ' + empresa.cor;
  document.title = document.title + ' - ' + empresa.nome;

  document.getElementById('botao-trocar-empresa').addEventListener('click', () => {
    esquecerEmpresa();
    window.location.href = 'index.html';
  });
}
