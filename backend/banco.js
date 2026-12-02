const fs = require('fs');
const path = require('path');

const CAMINHO_DO_ARQUIVO = path.join(__dirname, 'dados.json');

function lerBanco() {
  if (!fs.existsSync(CAMINHO_DO_ARQUIVO)) {
    return {
      empresas: [],
      clientes: [],
      profissionais: [],
      servicos: [],
      agendamentos: []
    };
  }

  const texto = fs.readFileSync(CAMINHO_DO_ARQUIVO, 'utf-8');
  return JSON.parse(texto);
}

function salvarBanco(banco) {
  fs.writeFileSync(CAMINHO_DO_ARQUIVO, JSON.stringify(banco, null, 2));
}

function gerarId(lista) {
  let maiorId = 0;
  for (const item of lista) {
    if (item.id > maiorId) {
      maiorId = item.id;
    }
  }
  return maiorId + 1;
}

module.exports = { lerBanco, salvarBanco, gerarId };
