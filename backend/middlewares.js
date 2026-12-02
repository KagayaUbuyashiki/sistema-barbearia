const { lerBanco } = require('./banco');

function verificarEmpresa(req, res, next) {
  const empresaId = Number(req.params.empresaId);
  const banco = lerBanco();

  const empresa = banco.empresas.find((e) => e.id === empresaId);

  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }

  req.empresaId = empresaId;
  next();
}

module.exports = { verificarEmpresa };
