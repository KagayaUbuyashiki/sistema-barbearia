const express = require('express');
const { lerBanco, salvarBanco, gerarId } = require('../banco');
const { limparNome, mesmoNome, validarNome, telefoneValido, formatarTelefone } = require('../validacoes');

const router = express.Router({ mergeParams: true });

function validarProfissional(dados) {
  const erroNome = validarNome(dados.nome, 'do profissional');
  if (erroNome) {
    return erroNome;
  }
  const temTelefone = dados.telefone !== undefined && dados.telefone !== '';
  if (temTelefone && !telefoneValido(dados.telefone)) {
    return 'Telefone inválido. Use DDD + número, com 10 ou 11 números, ou deixe em branco.';
  }
  if (dados.ativo !== undefined && typeof dados.ativo !== 'boolean') {
    return 'O campo ativo precisa ser true ou false.';
  }
  return null;
}

function acharNomeRepetido(banco, empresaId, nome, idParaIgnorar) {
  return banco.profissionais.find(
    (p) => p.empresaId === empresaId && p.id !== idParaIgnorar && mesmoNome(p.nome, nome)
  );
}

router.get('/', (req, res) => {
  const banco = lerBanco();
  let profissionais = banco.profissionais.filter((p) => p.empresaId === req.empresaId);

  if (req.query.ativos === 'true') {
    profissionais = profissionais.filter((p) => p.ativo);
  }

  profissionais.sort((a, b) => a.nome.localeCompare(b.nome));
  res.json(profissionais);
});

router.post('/', (req, res) => {
  const erro = validarProfissional(req.body);
  if (erro) {
    return res.status(400).json({ erro: erro });
  }

  const banco = lerBanco();

  const repetido = acharNomeRepetido(banco, req.empresaId, req.body.nome, null);
  if (repetido) {
    return res.status(400).json({
      erro: 'Já existe um profissional chamado ' + repetido.nome + ' nesta barbearia. Use o sobrenome para diferenciar.'
    });
  }

  const novoProfissional = {
    id: gerarId(banco.profissionais),
    empresaId: req.empresaId,
    nome: limparNome(req.body.nome),
    telefone: req.body.telefone ? formatarTelefone(req.body.telefone) : '',
    ativo: true
  };

  banco.profissionais.push(novoProfissional);
  salvarBanco(banco);
  res.status(201).json(novoProfissional);
});

router.put('/:id', (req, res) => {
  const erro = validarProfissional(req.body);
  if (erro) {
    return res.status(400).json({ erro: erro });
  }

  const banco = lerBanco();
  const profissional = banco.profissionais.find(
    (p) => p.id === Number(req.params.id) && p.empresaId === req.empresaId
  );

  if (!profissional) {
    return res.status(404).json({ erro: 'Profissional não encontrado.' });
  }

  const repetido = acharNomeRepetido(banco, req.empresaId, req.body.nome, profissional.id);
  if (repetido) {
    return res.status(400).json({
      erro: 'Já existe um profissional chamado ' + repetido.nome + ' nesta barbearia. Use o sobrenome para diferenciar.'
    });
  }

  const { ativo } = req.body;
  if (ativo === false && profissional.ativo === true) {
    const agora = new Date();
    const temHorarioFuturo = banco.agendamentos.some(
      (a) => a.profissionalId === profissional.id && a.status === 'agendado' && new Date(a.dataHora) > agora
    );
    if (temHorarioFuturo) {
      return res.status(400).json({
        erro: 'Este profissional ainda tem horários marcados. Cancele ou finalize esses horários antes de inativar.'
      });
    }
  }

  profissional.nome = limparNome(req.body.nome);
  profissional.telefone = req.body.telefone ? formatarTelefone(req.body.telefone) : '';
  if (ativo !== undefined) {
    profissional.ativo = ativo;
  }

  salvarBanco(banco);
  res.json(profissional);
});

module.exports = router;
