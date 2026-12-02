const express = require('express');
const { lerBanco, salvarBanco, gerarId } = require('../banco');
const { limparNome, mesmoNome, validarNome } = require('../validacoes');

const router = express.Router();

router.get('/', (req, res) => {
  const banco = lerBanco();
  res.json(banco.empresas);
});

router.get('/:id', (req, res) => {
  const banco = lerBanco();
  const empresa = banco.empresas.find((e) => e.id === Number(req.params.id));

  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }
  res.json(empresa);
});

router.post('/', (req, res) => {
  const { nome, endereco } = req.body;
  const cor = req.body.cor === undefined ? '#1f2937' : req.body.cor;

  const erroNome = validarNome(nome, 'da empresa');
  if (erroNome) {
    return res.status(400).json({ erro: erroNome });
  }

  if (!/^#[0-9a-fA-F]{6}$/.test(cor)) {
    return res.status(400).json({ erro: 'A cor precisa estar no formato #RRGGBB, por exemplo #1d4ed8.' });
  }

  const banco = lerBanco();

  const nomeRepetido = banco.empresas.find((e) => mesmoNome(e.nome, nome));
  if (nomeRepetido) {
    return res.status(400).json({ erro: 'Já existe uma empresa chamada ' + nomeRepetido.nome + '.' });
  }

  const corRepetida = banco.empresas.find((e) => e.cor.toLowerCase() === cor.toLowerCase());
  if (corRepetida) {
    return res.status(400).json({
      erro: 'Essa cor já é usada pela ' + corRepetida.nome + '. Escolha outra para não confundir as empresas.'
    });
  }

  const novaEmpresa = {
    id: gerarId(banco.empresas),
    nome: limparNome(nome),
    endereco: String(endereco || '').trim(),
    cor: cor.toLowerCase()
  };

  banco.empresas.push(novaEmpresa);
  salvarBanco(banco);
  res.status(201).json(novaEmpresa);
});

module.exports = router;
