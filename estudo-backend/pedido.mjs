const baseUrl = "http://localhost:3000";
try{
    const response = await fetch(`${baseUrl}/lista`, {method: "POST"});

    console.log("Status: ", response.status);
    if (response.ok) {
        const dados = await response.json();
        console.log("Dados recebidos: ", dados);
    } else {
        console.log("Erro ao criar item: ", response.status);
    }
} catch (error) {
    console.log("Erro na requisição: ", error);
}