# Estudo de fundamentos de back-end

## O que é

Este projeto mostra, na prática, como funciona a conversa entre um **cliente** e um **servidor**: o pedido, a resposta e tudo o que pode dar errado no caminho.

Tudo é JavaScript puro, no Node.js, sem bibliotecas externas.

Tentei usar uma API pública de testes (DummyJSON), mas a rede onde testei bloqueou a conexão (`SELF_SIGNED_CERT_IN_CHAIN`). Então criei o meu próprio servidor local e fiz todos os testes nele.

## Como rodar

Precisa do Node.js 18 ou mais novo (o `fetch` já vem embutido).

1. **Terminal 1 (o servidor):** rode `node servidor.mjs` e deixe esse terminal aberto. Enquanto ele estiver rodando, o servidor escuta na porta 3000.
2. **Terminal 2 (o cliente):**
   - `node consulta.mjs` para **consultar** (método GET);
   - `node pedido.mjs` para **criar** um item (método POST).
3. **Para ver os itens criados:** abra `http://localhost:3000/lista` no navegador.

Se você mudar o `servidor.mjs`, pare o servidor (Ctrl+C) e rode de novo, senão ele continua com o código antigo.

## Os arquivos

### `servidor.mjs`: o restaurante

Usa o módulo `node:http`, que já vem no Node. Cada pedido chega com o `req` (o que foi pedido: `req.url` e `req.method`), e o servidor preenche o `res` (a resposta: `writeHead` com o status e os cabeçalhos, e `end` com o conteúdo).

A `lista` é criada **fora** do `createServer`, uma vez só, quando o servidor liga. Por isso ela guarda os itens entre um pedido e outro. Se fosse criada dentro, começaria vazia a cada pedido.

| Rota | Método | O que faz | Status |
|---|---|---|---|
| `/users/1` | GET | Devolve um usuário | 200 |
| `/http/500` | GET | Simula um erro interno do servidor | 500 |
| `/lento` | GET | Simula lentidão: só responde depois de 5 s | 200 |
| `/lista` | GET | Mostra todos os itens criados | 200 |
| `/lista` | POST | Cria um item e guarda na lista (`push`) | 201 |
| qualquer outra | — | Rota não encontrada | 404 |

As rotas `/http/500` e `/lento` existem só para **simular problemas**. Um servidor local quase nunca falha ou fica lento sozinho, então eu fabriquei essas situações para poder ver o que acontece com o cliente.

O `Content-Type: application/json` é uma etiqueta no cabeçalho que avisa quem recebe: "o corpo desta resposta é JSON".

### `consulta.mjs`: o cliente que consulta

Faz um GET e mostra o resultado:

- `fetch` faz o pedido pela rede;
- `await` faz o código esperar a resposta antes de seguir;
- `response.ok` é `true` quando o status está entre 200 e 299;
- `if/else` separa sucesso de erro respondido pelo servidor;
- `try/catch`: o `try` é a área protegida, onde fica o que pode estourar (o `fetch`), e o `catch` captura o erro e mostra o motivo, sem derrubar o programa.

### `pedido.mjs`: o cliente que cria

A mesma estrutura do `consulta.mjs`, com uma diferença: `{ method: "POST" }` nas opções do `fetch`. Ele não guarda nada: só pede para o servidor criar um item e mostra o comprovante que voltou. Quem guarda é o servidor.

## Os degraus

Usei uma analogia: **o servidor é um restaurante e eu sou o cliente pedindo um lanche**. Dividi o estudo em degraus, partindo do desenho mais simples possível (duas caixas e duas setas) e perguntando, em cada seta, "o que pode dar errado aqui?". Cada degrau cria o problema que o próximo resolve.

### ✅ Degrau 0: o desenho

Cliente e servidor, uma seta de ida (o pedido) e uma de volta (a resposta), e o que pode falhar em cada uma. (desenvolvido no batepapo)

### ✅ Degrau 1: pedir e ver se o lanche veio

O cliente faz um GET, olha o status e decide: veio certo (`if`), o servidor respondeu com erro (`else`) ou nem deu para falar com ele (`catch`).

### ✅ Degrau 2: o restaurante demora e você cancela (timeout)

São dois tempos diferentes, em lados diferentes:

- **5 s no servidor:** o `setTimeout` da rota `/lento`. É a lentidão simulada, o restaurante demorando.
- **2 s no cliente:** `{ signal: AbortSignal.timeout(2000) }` no `fetch`. **Esse é o timeout**, o limite de paciência de quem espera.

Com o limite de 2 s, o cliente desiste antes da resposta e cai no `catch` com `TimeoutError`. O servidor nem fica sabendo: termina o trabalho e responde 200 aos 5 s, só que ninguém está mais esperando.

Com o limite de 6 s, a resposta chega a tempo e cai no `if`.

O timeout protege quem chamou: em vez de ficar preso esperando para sempre, o cliente desiste sozinho no tempo combinado e trata o erro.

### ✅ Degrau 3: abrir o próprio restaurante

O `servidor.mjs`. Ele foi feito antes da hora, porque a rede bloqueou a API externa e eu precisei de um servidor local para continuar.

### ⏳ Degrau 4: o lanche chega, mas o aviso some (retry que duplica)

O cliente pede, o servidor faz o lanche, mas a resposta não chega a tempo. O cliente acha que falhou, pede de novo, e chegam dois lanches.

- **Feito:** o POST criando itens. Dois POSTs criam dois itens, porque o POST não é idempotente.
- **Falta:** forçar o timeout no POST e o retry, para mostrar a duplicata acidental (o servidor criou o item, mas o cliente desistiu sem saber).

### ⬜ Degrau 5: colar um número no pedido (chave de idempotência)

O cliente manda um número único junto com o pedido e repete o mesmo número quando tenta de novo. O servidor guarda os números que já viu: se chegar um repetido, responde "esse pedido já saiu", sem fazer outro.

### ⬜ Degrau 6: "pedido recebido, avisamos quando sair" (202)

O servidor responde na hora só que recebeu o pedido (202) e termina o trabalho depois.

## O que descobri

- **O 500 não cai no `catch`.** O servidor respondeu, só que com erro, então vai para o `else`.
- **A porta desligada e o timeout caem no `catch`, por motivos diferentes.** Na porta desligada ninguém atende (`ECONNREFUSED`); no timeout alguém atende, mas demora demais (`TimeoutError`).
- **O `fetch` faz GET por padrão.** Para criar algo, é preciso dizer `method: "POST"`.
- **Pedir um campo que não existe dá `undefined`, não erro.** Foi o que aconteceu ao ler `firstName` na resposta do `/lento`, que só tem `message`. Cliente e servidor precisam combinar o formato da resposta (o contrato da API).
- **A lista some quando o servidor reinicia.** Ela mora na memória do programa, não num banco de dados.
- **Dois POSTs criam dois itens.** Por isso o POST não é idempotente, e repetir um POST sem cuidado pode duplicar uma operação.
