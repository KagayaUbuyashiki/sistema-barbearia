const express = require('express');
const path = require('path');

const app = express();
const PORTA = 5500;

app.use(express.static(path.join(__dirname)));

app.listen(PORTA, () => {
  console.log('Front rodando em http://localhost:' + PORTA);
});
