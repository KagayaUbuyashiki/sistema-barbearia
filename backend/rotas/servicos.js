const express = require('express');
const { lerBanco, salvarBanco, gerarId } = require('../banco');
const { limparNome, mesmoNome, validarNome } = require('../validacoes');

const router = express.Router({ mergeParams: true });

const PRECO_MAXIMO = 1000;
const DURACAO_MAXIMA = 240;

function lerPreco(valor) {
  return Number(String(valor).replace(',', '.'));
}

function validarServico(dados) {
  const erroNome = validarNome(dados.nome, 'do serviço');
  if (erroNome) {
    return erroNome;
  }

  const preco = lerPreco(dados.preco);
  if (!(preco > 0)) {
    return 'O preço precisa ser maior que zero.';
  }
  if (preco > PRECO_MAXIMO) {
    return 'O preço não pode passar de R$ 1.000,00. Confira se não digitou um zero a mais.';
  }

  const duracao = Number(dados.duracaoMinutos);
  if (!(duracao > 0) || duracao % 30 !== 0) {
    return 'A duração precisa ser 30, 60, 90... minutos.';
  }
  if (duracao > DURACAO_MAXIMA) {
    return 'A duração pode ser de no máximo 4 horas.';
  }

  if (dados.ativo !== undefined && typeof dados.ativo !== 'boolean') {
    return 'O campo ativo precisa ser true ou false.';
  }
  return null;
}

function acharNomeRepetido(banco, empresaId, nome, idParaIgnorar) {
  return banco.servicos.find(
    (s) => s.empresaId === empresaId && s.id !== idParaIgnorar && mesmoNome(s.nome, nome)
  );
}

router.get('/', (req, res) => {
  const banco = lerBanco();
  let servicos = banco.servicos.filter((s) => s.empresaId === req.empresaId);

  if (req.query.ativos === 'true') {
    servicos = servicos.filter((s) => s.ativo);
  }

  servicos.sort((a, b) => a.nome.localeCompare(b.nome));
  res.json(servicos);
});

router.post('/', (req, res) => {
  const erro = validarServico(req.body);
  if (erro) {
    return res.status(400).json({ erro: erro });
  }

  const banco = lerBanco();

  const repetido = acharNomeRepetido(banco, req.empresaId, req.body.nome, null);
  if (repetido) {
    return res.status(400).json({ erro: 'Já existe o serviço ' + repetido.nome + ' nesta barbearia.' });
  }

  const novoServico = {
    id: gerarId(banco.servicos),
    empresaId: req.empresaId,
    nome: limparNome(req.body.nome),
    preco: Math.round(lerPreco(req.body.preco) * 100) / 100,
    duracaoMinutos: Number(req.body.duracaoMinutos),
    ativo: true
  };

  banco.servicos.push(novoServico);
  salvarBanco(banco);
  res.status(201).json(novoServico);
});

router.put('/:id', (req, res) => {
  const erro = validarServico(req.body);
  if (erro) {
    return res.status(400).json({ erro: erro });
  }

  const banco = lerBanco();
  const servico = banco.servicos.find((s) => s.id === Number(req.params.id) && s.empresaId === req.empresaId);

  if (!servico) {
    return res.status(404).json({ erro: 'Serviço não encontrado.' });
  }

  const repetido = acharNomeRepetido(banco, req.empresaId, req.body.nome, servico.id);
  if (repetido) {
    return res.status(400).json({ erro: 'Já existe o serviço ' + repetido.nome + ' nesta barbearia.' });
  }

  servico.nome = limparNome(req.body.nome);
  servico.preco = Math.round(lerPreco(req.body.preco) * 100) / 100;
  servico.duracaoMinutos = Number(req.body.duracaoMinutos);
  if (req.body.ativo !== undefined) {
    servico.ativo = req.body.ativo;
  }

  salvarBanco(banco);
  res.json(servico);
});

module.exports = router;
