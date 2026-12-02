const express = require('express');
const cors = require('cors');
const { verificarEmpresa } = require('./middlewares');

const app = express();
const PORTA = 3000;

app.use(cors());
app.use(express.json());

app.use('/empresas', require('./rotas/empresas'));

app.use('/empresas/:empresaId', verificarEmpresa);

app.use('/empresas/:empresaId/clientes', require('./rotas/clientes'));
app.use('/empresas/:empresaId/profissionais', require('./rotas/profissionais'));
app.use('/empresas/:empresaId/servicos', require('./rotas/servicos'));
app.use('/empresas/:empresaId/agendamentos', require('./rotas/agendamentos'));

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.use((erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'Os dados enviados estão em formato inválido.' });
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor. Tente novamente.' });
});

app.listen(PORTA, () => {
  console.log('API rodando em http://localhost:' + PORTA);
});
