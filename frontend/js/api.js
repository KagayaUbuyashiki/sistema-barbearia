const URL_DA_API = 'http://localhost:3000';
const TEMPO_LIMITE = 8000;

async function chamarApi(caminho, metodo = 'GET', corpo = null) {
  const controle = new AbortController();
  const cronometro = setTimeout(() => controle.abort(), TEMPO_LIMITE);

  const opcoes = {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    signal: controle.signal
  };
  if (corpo !== null) {
    opcoes.body = JSON.stringify(corpo);
  }

  let resposta;
  try {
    resposta = await fetch(URL_DA_API + caminho, opcoes);
  } catch (erro) {
    if (erro.name === 'AbortError') {
      throw new Error('O servidor está demorando para responder. Tente de novo em instantes.');
    }
    throw new Error('Sem conexão com o servidor. Verifique se a API está ligada.');
  } finally {
    clearTimeout(cronometro);
  }

  let dados;
  try {
    dados = await resposta.json();
  } catch (erro) {
    throw new Error('O servidor respondeu de um jeito inesperado. Tente de novo.');
  }

  if (!resposta.ok) {
    throw new Error(dados.erro || 'Não foi possível concluir a operação.');
  }
  return dados;
}

function salvarEmpresa(empresa) {
  sessionStorage.setItem('empresa', JSON.stringify(empresa));
}

function pegarEmpresa() {
  const texto = sessionStorage.getItem('empresa');
  return texto ? JSON.parse(texto) : null;
}

function esquecerEmpresa() {
  sessionStorage.removeItem('empresa');
}

function rotaDaEmpresa(resto) {
  return '/empresas/' + pegarEmpresa().id + resto;
}
