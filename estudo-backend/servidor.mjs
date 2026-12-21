import http from "node:http";
const lista = [];
const server = http.createServer((req, res) => {
    if (req.url === "/users/1") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ id: 1, firstName: "Usuário 1" }));
    }else if (req.url === "/http/500") {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Erro Interno do Servidor" }));
    } else if (req.url === "/lento") {
        setTimeout(() => {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ message: "Resposta lenta" }));
        }, 5000); // 5s de atraso
    } else if (req.url === "/lista" && req.method === "GET") {
        console.log("Lista requisitada");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(lista));
    }else if(req.url === "/lista" && req.method === "POST"){ 
        const nova = { id: lista.length + 1 };
        lista.push(nova);
        res.writeHead(201, { "Content-Type": "application/json" });
        res.end(JSON.stringify(nova));
    }else {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Rota não encontrada" }));
    }
});

server.listen(3000, () => {
  console.log("vai tomando, sv ta rodando em: http://localhost:3000/");
});