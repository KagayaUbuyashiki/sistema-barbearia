const express = require('express');
const { lerBanco, salvarBanco, gerarId } = require('../banco');
const {
  somenteNumeros,
  semAcento,
  limparNome,
  validarNome,
  telefoneValido,
  formatarTelefone
} = require('../validacoes');

const router = express.Router({ mergeParams: true });

function validarCliente(dados) {
  const erroNome = validarNome(dados.nome, 'do cliente');
  if (erroNome) {
    return erroNome;
  }
  if (!telefoneValido(dados.telefone)) {
    return 'Informe um telefone com DDD, com 10 ou 11 números. Ex: (11) 98765-4321.';
  }
  if (dados.observacao !== undefined && String(dados.observacao).length > 200) {
    return 'A observação pode ter no máximo 200 letras.';
  }
  return null;
}

function acharTelefoneRepetido(banco, empresaId, telefone, idParaIgnorar) {
  return banco.clientes.find(
    (c) => c.empresaId === empresaId && c.id !== idParaIgnorar &&
      somenteNumeros(c.telefone) === somenteNumeros(telefone)
  );
}

router.get('/', (req, res) => {
  const banco = lerBanco();
  const busca = semAcento(String(req.query.busca || '').trim());
  const buscaNumeros = somenteNumeros(busca);

  let clientes = banco.clientes.filter((c) => c.empresaId === req.empresaId);

  if (busca !== '') {
    clientes = clientes.filter((c) => {
      const achouNome = semAcento(c.nome).includes(busca);
      const achouTelefone = buscaNumeros !== '' && somenteNumeros(c.telefone).includes(buscaNumeros);
      return achouNome || achouTelefone;
    });
  }

  clientes.sort((a, b) => a.nome.localeCompare(b.nome));
  res.json(clientes);
});

router.post('/', (req, res) => {
  const erro = validarCliente(req.body);
  if (erro) {
    return res.status(400).json({ erro: erro });
  }

  const banco = lerBanco();

  const repetido = acharTelefoneRepetido(banco, req.empresaId, req.body.telefone, null);
  if (repetido) {
    return res.status(400).json({ erro: 'Já existe um cliente com esse telefone: ' + repetido.nome + '.' });
  }

  const novoCliente = {
    id: gerarId(banco.clientes),
    empresaId: req.empresaId,
    nome: limparNome(req.body.nome),
    telefone: formatarTelefone(req.body.telefone),
    observacao: String(req.body.observacao || '').trim()
  };

  banco.clientes.push(novoCliente);
  salvarBanco(banco);
  res.status(201).json(novoCliente);
});

router.put('/:id', (req, res) => {
  const erro = validarCliente(req.body);
  if (erro) {
    return res.status(400).json({ erro: erro });
  }

  const banco = lerBanco();
  const cliente = banco.clientes.find((c) => c.id === Number(req.params.id) && c.empresaId === req.empresaId);

  if (!cliente) {
    return res.status(404).json({ erro: 'Cliente não encontrado.' });
  }

  const repetido = acharTelefoneRepetido(banco, req.empresaId, req.body.telefone, cliente.id);
  if (repetido) {
    return res.status(400).json({ erro: 'Já existe um cliente com esse telefone: ' + repetido.nome + '.' });
  }

  cliente.nome = limparNome(req.body.nome);
  cliente.telefone = formatarTelefone(req.body.telefone);
  cliente.observacao = String(req.body.observacao || '').trim();

  salvarBanco(banco);
  res.json(cliente);
});

module.exports = router;
