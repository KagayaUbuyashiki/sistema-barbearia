function somenteNumeros(texto) {
  return String(texto || '').replace(/\D/g, '');
}

function semAcento(texto) {
  return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function limparNome(nome) {
  return nome.trim().replace(/\s+/g, ' ');
}

function mesmoNome(nomeA, nomeB) {
  return semAcento(limparNome(nomeA)) === semAcento(limparNome(nomeB));
}

function validarNome(nome, doQue) {
  if (typeof nome !== 'string' || nome.trim() === '') {
    return 'O nome ' + doQue + ' é obrigatório.';
  }
  if (!/[a-zA-ZÀ-ÿ]/.test(nome)) {
    return 'O nome ' + doQue + ' precisa ter letras. Confira se o telefone não foi digitado no lugar do nome.';
  }
  if (limparNome(nome).length < 2) {
    return 'O nome ' + doQue + ' está muito curto.';
  }
  if (limparNome(nome).length > 80) {
    return 'O nome ' + doQue + ' pode ter no máximo 80 letras.';
  }
  return null;
}

function telefoneValido(telefone) {
  if (typeof telefone !== 'string' || /[a-zA-Z]/.test(telefone)) {
    return false;
  }
  const numeros = somenteNumeros(telefone);
  return numeros.length === 10 || numeros.length === 11;
}

function formatarTelefone(telefone) {
  const n = somenteNumeros(telefone);
  if (n.length === 11) {
    return '(' + n.slice(0, 2) + ') ' + n.slice(2, 7) + '-' + n.slice(7);
  }
  return '(' + n.slice(0, 2) + ') ' + n.slice(2, 6) + '-' + n.slice(6);
}

module.exports = {
  somenteNumeros,
  semAcento,
  limparNome,
  mesmoNome,
  validarNome,
  telefoneValido,
  formatarTelefone
};
