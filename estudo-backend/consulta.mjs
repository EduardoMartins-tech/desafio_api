const baseUrl = "http://localhost:3000"
try {   
const response = await fetch(`${baseUrl}/lento`, {signal: AbortSignal.timeout(6000)})
console.log("Status: ",response.status)
    if (response.ok) {
    const usuario = await response.json();
    console.log("Nome: ", usuario.firstName);


    } else {
        console.log("Erro ao buscar usuário: ", response.status);
    }
} catch (error) {
    console.log("Erro na requisição: ", error);
}