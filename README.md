# **Sistema de Barbearia**

Este projeto foi desenvolvido para auxiliar no atendimento de barbearias, principalmente na organização dos agendamentos. A proposta é que o recepcionista consiga cadastrar clientes, consultar horários disponíveis e acompanhar os atendimentos de uma ou mais unidades, sem precisar fazer login.

O back-end foi desenvolvido em Node.js com Express, utilizando uma API REST e um arquivo JSON para armazenar os dados. No front-end foram utilizados HTML, CSS e JavaScript, com requisições à API através do `fetch`.

## **Como executar o projeto**

É necessário ter o [Node.js](https://nodejs.org) na versão 18 ou superior.

```bash
npm install
npm run seed
npm run api
```

Com a API em execução, abra outro terminal e execute:

```bash
npm run front
```

Depois, acesse http://localhost:5500 pelo navegador. A API fica disponível na porta 3000 e o front-end na porta 5500. Como são portas diferentes, foi utilizado o pacote `cors` para permitir a comunicação entre eles.

O comando `npm run seed` cria dados de exemplo para duas barbearias (Centro e Vila Nova), incluindo clientes, profissionais, serviços e agendamentos de ontem, hoje e amanhã. Também existem exemplos de profissionais inativos e serviços desativados. Caso seja necessário reiniciar os dados de teste, basta executar o comando novamente.

## **Estrutura de pastas**

```
backend/
  server.js            inicialização da API e registro das rotas
  banco.js             lê e salva o arquivo dados.json
  middlewares.js       verifica se a empresa existe
  validacoes.js        regras de nome e telefone usadas por todas as rotas
  rotas/               rotas da API
    empresas.js
    clientes.js
    profissionais.js
    servicos.js
    agendamentos.js    regras de horário, conflito e finalização
  dados-exemplo.json   empresas, clientes, profissionais e serviços de exemplo
  seed.js              cria os dados de exemplo
frontend/
  index.html           escolha da empresa
  dashboard.html       agendamentos em aberto
  agendamentos.html    marcar horário + agenda do dia
  clientes.html
  profissionais.html
  servicos.html
  css/estilo.css
  js/api.js            todas as chamadas para a API e o tratamento de erro
  js/utils.js          funções usadas em várias telas (avisos, formatação, cartão de agendamento)
  js/menu.js           menu lateral com a empresa atual
  js/<tela>.js         um arquivo para cada tela
  servidor-front.js    servidor que entrega o front na porta 5500
```


## **Rotas da API**

As rotas de clientes, profissionais, serviços e agendamentos ficam dentro de `/empresas/:empresaId/...`.
As consultas e operações são filtradas pelo `empresaId` informado na URL, mantendo os registros separados por barbearia. Como não existe login, esse filtro não funciona como controle de acesso.

| Método | Rota | O que faz |
|--------|------|-----------|
| GET | `/empresas` | lista as barbearias |
| POST | `/empresas` | cadastra barbearia |
| GET | `/empresas/:id/clientes?busca=` | lista/busca clientes por parte do nome ou telefone |
| POST | `/empresas/:id/clientes` | cadastra cliente |
| PUT | `/empresas/:id/clientes/:clienteId` | altera cliente |
| GET | `/empresas/:id/profissionais?ativos=true` | lista profissionais |
| POST | `/empresas/:id/profissionais` | cadastra profissional |
| PUT | `/empresas/:id/profissionais/:profId` | altera / inativa / reativa |
| GET | `/empresas/:id/servicos?ativos=true` | lista serviços |
| POST | `/empresas/:id/servicos` | cadastra serviço |
| PUT | `/empresas/:id/servicos/:servicoId` | altera / desativa / reativa |
| GET | `/empresas/:id/agendamentos?data=&status=&profissionalId=&clienteId=` | lista agendamentos |
| GET | `/empresas/:id/agendamentos/pendentes` | agendamentos não finalizados (dashboard) |
| GET | `/empresas/:id/agendamentos/horarios-livres?profissionalId=&servicoId=&data=` | horários livres |
| POST | `/empresas/:id/agendamentos` | marca horário |
| PATCH | `/empresas/:id/agendamentos/:agId/status` | finaliza: `concluido`, `cancelado` ou `faltou` |

Os erros são retornados no formato `{ "erro": "mensagem em português" }`, que pode ser exibido ao atendente.

### **Regras de negócio**

1. Cliente, profissional e serviço do agendamento precisam ser da mesma empresa.
2. Não marca com profissional inativo nem serviço desativado.
3. Não marca no passado nem fora do horário (9h às 19h, o serviço precisa terminar até 19h).
4. Domingo fechado e no máximo 90 dias à frente.
5. Horários sempre de 30 em 30 minutos e em uma data que existe (30/02 é recusado).
6. O mesmo agendamento não é registrado duas vezes: a API responde "Esse agendamento já foi registrado".
7. Não marca se o profissional já tem atendimento no horário (considera a duração do serviço).
8. Não marca o mesmo cliente em dois horários que se sobrepõem, e a mensagem diz onde ele já está.
9. Agendamento finalizado não volta atrás, e a mensagem diz como ele foi finalizado.
10. "Concluído" e "Faltou" só depois que o horário começou. Antes disso só dá para cancelar.
11. Não inativa profissional que ainda tem horário futuro marcado.
12. O agendamento guarda o preço e a duração do dia em que foi marcado.

Cadastros
- Cliente: nome com letras, de 2 a 80 letras; telefone com DDD, 10 ou 11 números,
  salvo sempre no formato `(11) 98765-4321`; não repete telefone na mesma empresa.
- Profissional, serviço e empresa: nome não se repete (sem diferenciar maiúscula, acento e espaços).
- Serviço: preço entre R$ 0,01 e R$ 1.000, aceita vírgula, arredonda os centavos; duração de 30 min a 4 h.
- Empresa: cor não se repete, porque a cor é o que diferencia uma empresa da outra na tela.
- Espaços sobrando nos nomes são removidos, observações têm no máximo 200 letras, e campos com tipo errado voltam 400, não erro interno.


## **Funcionamento do sistema**

### **Recepção e escolha da barbearia**

A tela inicial permite escolher a barbearia que será atendida. Cada unidade possui uma cor própria, exibida no menu e no topo da página junto com seu nome, para facilitar a identificação durante o atendimento.

A empresa selecionada fica armazenada no `sessionStorage`. Dessa forma, é possível trabalhar com duas barbearias em abas diferentes. Caso um agendamento seja feito na unidade errada, o atendente pode cancelá-lo e cadastrar novamente na unidade correta.

### **Dashboard**

O dashboard mostra os agendamentos que ainda não foram finalizados, com destaque em vermelho para os atrasados. A lista é atualizada a cada minuto, permitindo acompanhar os horários que já passaram e os próximos atendimentos do dia.

### **Clientes**

A busca permite localizar clientes por nome ou telefone, mesmo digitando apenas parte da informação. Não é necessário informar acentos ou a formatação completa do telefone.

Quando o cliente ainda não possui cadastro, é possível cadastrá-lo diretamente na tela de agendamento, informando nome e telefone. Ao selecionar um cliente, o sistema mostra seus horários já marcados e suas observações, caso existam. A tela de clientes também permite alterar os dados cadastrados.

### **Profissionais e serviços**

Os profissionais e serviços podem ser desativados sem remover os registros anteriores. Isso permite manter o histórico dos atendimentos. Um profissional com agendamentos futuros não pode ser inativado até que esses horários sejam resolvidos.

O preço e a duração do serviço são armazenados no momento do agendamento. Assim, alterações no cadastro do serviço não afetam os agendamentos anteriores.

### **Agendamentos**

Para marcar um horário, o atendente seleciona o cliente, o serviço, o profissional, a data e um dos horários disponíveis. A data inicialmente selecionada é a do dia atual. Após a confirmação, a data e o profissional permanecem selecionados para facilitar o próximo atendimento.

Os horários disponíveis são calculados pela API em intervalos de 30 minutos, considerando o horário de funcionamento, a duração do serviço e os agendamentos existentes. Caso o cliente já tenha outro atendimento no mesmo dia, sem conflito de horários, o sistema solicita uma confirmação antes de continuar.

Um agendamento pode ser concluído, cancelado ou marcado como falta. As opções de conclusão e falta só ficam disponíveis após o início do horário. O cancelamento pode ser realizado enquanto o agendamento estiver em aberto.

### **Tratamento de erros**

As requisições do front-end passam pela função `chamarApi`, responsável por tratar erros de conexão, respostas inválidas e requisições que demoram mais de 8 segundos. Os erros de validação retornados pela API são exibidos na própria tela.

Os botões ficam desabilitados durante o envio das informações para evitar cliques duplicados. A finalização de um agendamento e a inativação de um profissional solicitam confirmação. Caso um agendamento já tenha sido finalizado em outra aba, o sistema informa o status e atualiza a lista.

## **Escolhas feitas durante o desenvolvimento**

Foi utilizado um arquivo JSON em vez de um banco de dados para simplificar a execução do projeto. Em uma versão futura, seria possível utilizar MySQL ou SQLite.

O horário de funcionamento foi definido das 9h às 19h, de segunda a sábado, diretamente em `agendamentos.js`. Não foi implementada a configuração individual de horários por barbearia.

Para preservar o histórico, optou-se por não excluir os cadastros nem permitir alterações em agendamentos finalizados. A remarcação é feita cancelando o horário anterior e criando um novo. Também foi mantida a possibilidade de um cliente ter mais de um atendimento no mesmo dia, desde que os horários não coincidam.

O login não foi implementado por não fazer parte dos requisitos do trabalho. Para a escolha dos horários, foram utilizados botões em vez de um calendário semanal, buscando facilitar o uso durante o atendimento.

## **Testando a API**

Nos exemplos abaixo, substitua `DATA_VALIDA` por uma data de segunda a sábado, dentro dos próximos 90 dias, no formato `AAAA-MM-DD`. Para criar o agendamento, escolha um horário futuro e disponível.

```bash
curl http://localhost:3000/empresas
curl "http://localhost:3000/empresas/1/clientes?busca=car"
curl "http://localhost:3000/empresas/1/agendamentos/horarios-livres?profissionalId=1&servicoId=1&data=DATA_VALIDA"
curl -X POST http://localhost:3000/empresas/1/agendamentos \
  -H "Content-Type: application/json" \
  -d '{"clienteId":1,"profissionalId":1,"servicoId":1,"dataHora":"DATA_VALIDAT10:00"}'
```


## **Roteiro de testes**

A tabela abaixo apresenta alguns cenários para verificar o funcionamento do sistema e os resultados esperados.

| Área | O que testar | Resultado esperado |
|------|--------------|--------------------|
| Empresas | cadastrar sem nome, com cor `azul` | 400 com mensagem |
| Isolamento | agendar cliente da Vila Nova no Centro | "Cliente não encontrado nesta barbearia." |
| Clientes | buscar `car`, `andre`, `8765-4321`, `(11) 9876` | acha o cliente certo |
| Clientes | cadastrar telefone que já existe em outro formato | avisa de quem é o telefone |
| Profissionais | inativar o Diego | recusa: ele tem horários marcados |
| Serviços | preço 0, duração 45 | 400 com mensagem |
| Serviços | mudar o preço do Corte | agendamentos antigos continuam com o preço antigo |
| Horários livres | dia vazio, serviço de 30 min | 09:00 até 18:30 (20 horários) |
| Agendar | mesmo horário, no meio, encostado no fim | 409, 409, permitido |
| Agendar | registrar o mesmo agendamento duas vezes (ou em duas abas) | "Esse agendamento já foi registrado" |
| Agendar | domingo, daqui a 100 dias, ano 2062 | 400 com mensagem |
| Agendar | cliente que já tem horário no mesmo dia | pergunta "Marcar mais um mesmo assim?" |
| Cadastros | telefone no campo de nome, profissional `diego` repetido, serviço `corte` repetido, preço 4500 | recusa com mensagem |
| Agendar | mesmo cliente com outro profissional no mesmo horário | 409 |
| Agendar | 08:30, 18:30 com serviço de 1h, 10:15, 30/02, ontem | 400 com mensagem |
| Finalizar | concluir horário de amanhã, mexer em finalizado | 400 |
| Dashboard | concluir um atrasado | sai da lista e o contador diminui |
| Telas | clicar duas vezes em Confirmar, Salvar ou Concluir | faz uma vez só |
| Telas | Centro numa aba e Vila Nova em outra | cada aba continua na sua empresa |
| Telas | cadastrar nome `<img src=x onerror=alert(1)>` | aparece como texto, não executa |
| Erros | desligar a API e abrir qualquer tela | "Sem conexão com o servidor" |
| Dados | apagar `backend/dados.json` | a API sobe vazia e funciona |
