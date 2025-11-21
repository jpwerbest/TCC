const axios = require('axios'); // Para fazer as requisições HTTP

// ==============================================================================
// CONFIGURAÇÃO GERAL
// ==============================================================================

// URL Base para todas as requisições POST
const BASE_URL = "http://veiculos.fipe.org.br/api/veiculos";

// Headers obrigatórios para simular a requisição de um navegador
const HEADERS = {
    'Host': 'veiculos.fipe.org.br',
    'Referer': 'http://veiculos.fipe.org.br/',
    'Content-Type': 'application/json',
    'Origin': 'http://veiculos.fipe.org.br',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.4896.127 Safari/537.36'
};

// Códigos para Tipo de Veículo
const TIPO_VEICULO = {
    "carro": 1,
    "moto": 2,
    "caminhao": 3
};

// ==============================================================================
// ETAPA 1: Consultar Tabela de Referência (Mês Atual)
// ==============================================================================

async function consultarTabelaReferencia() {
    console.log("1. Consultando Tabela de Referência...");
    const url = `${BASE_URL}/ConsultarTabelaDeReferencia`;

    try {
        const response = await axios.post(url, {}, { headers: HEADERS });
        
        // O primeiro item é geralmente a tabela mais recente
        if (response.data && response.data.length > 0) {
            return response.data[0].Codigo;
        }
        return null;
    } catch (error) {
        console.error("Erro ao consultar tabela de referência:", error.message);
        return null;
    }
}

// ==============================================================================
// ETAPA 2 a 5: Funções de Consulta da API Interna
// ==============================================================================

async function consultarMarcas(codigo_referencia, tipo_veiculo_cod) {
    const url = `${BASE_URL}/ConsultarMarcas`;
    const payload = {
        "codigoTabelaReferencia": codigo_referencia,
        "codigoTipoVeiculo": tipo_veiculo_cod
    };
    const response = await axios.post(url, payload, { headers: HEADERS });
    return response.data;
}

async function consultarModelos(codigo_referencia, tipo_veiculo_cod, codigo_marca) {
    const url = `${BASE_URL}/ConsultarModelos`;
    const payload = {
        "codigoTabelaReferencia": codigo_referencia,
        "codigoTipoVeiculo": tipo_veiculo_cod,
        "codigoMarca": codigo_marca
    };
    const response = await axios.post(url, payload, { headers: HEADERS });
    // Retorna a chave 'Modelos' do objeto
    return response.data.Modelos || [];
}

async function consultarAnosModelo(codigo_referencia, tipo_veiculo_cod, codigo_marca, codigo_modelo) {
    const url = `${BASE_URL}/ConsultarAnoModelo`;
    const payload = {
        "codigoTabelaReferencia": codigo_referencia,
        "codigoTipoVeiculo": tipo_veiculo_cod,
        "codigoMarca": codigo_marca,
        "codigoModelo": codigo_modelo
    };
    const response = await axios.post(url, payload, { headers: HEADERS });
    return response.data;
}

async function consultarValorFinal(codigo_referencia, tipo_veiculo_cod, codigo_marca, codigo_modelo, codigo_ano_combustivel) {
    const url = `${BASE_URL}/ConsultarValorComTodosParametros`;
    
    // Divide o código de ano/combustível (ex: "2015-1")
    const [anoModelo, codigoTipoCombustivel] = codigo_ano_combustivel.split('-');
    
    const payload = {
        "codigoTabelaReferencia": codigo_referencia,
        "codigoMarca": codigo_marca,
        "codigoModelo": codigo_modelo,
        "codigoTipoVeiculo": tipo_veiculo_cod,
        "anoModelo": anoModelo,
        "codigoTipoCombustivel": codigoTipoCombustivel,
        "tipoVeiculo": tipo_veiculo_cod, // Repete o tipo
        "tipoConsulta": "valor"
    };

    const response = await axios.post(url, payload, { headers: HEADERS });
    return response.data;
}

// ==============================================================================
// FUNÇÃO PRINCIPAL DE EXECUÇÃO
// ==============================================================================

/**
 * Busca o valor FIPE de um veículo específico.
 * @param {string} tipoVeiculoStr - 'carro', 'moto' ou 'caminhao'.
 * @param {string} marcaNome - Ex: 'Fiat'.
 * @param {string} modeloNome - Ex: 'Argo 1.3 Firefly'. (Pode ser parcial)
 * @param {string} anoModeloDesejado - Ex: '2020 Gasolina'. (Deve ser exato)
 */
async function buscarFipeOficial(tipoVeiculoStr, marcaNome, modeloNome, anoModeloDesejado) {
    
    const tipoVeiculoStrLower = tipoVeiculoStr.toLowerCase();

    if (!TIPO_VEICULO[tipoVeiculoStrLower]) {
        console.error("Tipo de veículo inválido. Use 'carro', 'moto' ou 'caminhao'.");
        return;
    }
    const tipoVeiculoCod = TIPO_VEICULO[tipoVeiculoStrLower];
    let codigoReferencia = null;

    try {
        // 1. Obtém o código da Tabela de Referência
        codigoReferencia = await consultarTabelaReferencia();
        if (!codigoReferencia) return;
        console.log(`   -> Código de Referência (Mês FIPE): ${codigoReferencia}`);
        
        // 2. Obtém o código da Marca
        console.log(`\n2. Buscando código da Marca: ${marcaNome}...`);
        const marcas = await consultarMarcas(codigoReferencia, tipoVeiculoCod);
        const marcaEncontrada = marcas.find(m => m.Label.toLowerCase() === marcaNome.toLowerCase());

        if (!marcaEncontrada) {
            console.error(`   -> Marca '${marcaNome}' não encontrada.`);
            return;
        }
        const codigoMarca = marcaEncontrada.Value;
        console.log(`   -> Código da Marca: ${codigoMarca}`);

        // 3. Obtém o código do Modelo
        console.log(`\n3. Buscando código do Modelo que contém: ${modeloNome}...`);
        const modelos = await consultarModelos(codigoReferencia, tipoVeiculoCod, codigoMarca);
        // Busca parcial: encontra modelos que contenham a string informada
        const modeloEncontrado = modelos.find(m => m.Label.toLowerCase().includes(modeloNome.toLowerCase()));

        if (!modeloEncontrado) {
            console.error(`   -> Modelo que contém '${modeloNome}' não encontrado.`);
            return;
        }
        const codigoModelo = modeloEncontrado.Value;
        console.log(`   -> Código do Modelo: ${codigoModelo} (Descrição: ${modeloEncontrado.Label})`);

        // 4. Obtém o código do Ano/Combustível
        console.log(`\n4. Buscando código do Ano/Combustível: ${anoModeloDesejado}...`);
        const anos = await consultarAnosModelo(codigoReferencia, tipoVeiculoCod, codigoMarca, codigoModelo);
        
        // Busca exata pela string Ano/Combustível
        const anoEncontrado = anos.find(a => a.Label === anoModeloDesejado);

        if (!anoEncontrado) {
            console.error(`   -> Combinação Ano/Combustível '${anoModeloDesejado}' não encontrada.`);
            console.log("   -> Opções disponíveis:", anos.map(a => a.Label));
            return;
        }
        const codigoAnoCombustivel = anoEncontrado.Value;
        console.log(`   -> Código Ano/Combustível: ${codigoAnoCombustivel}`);

        // 5. Consulta o Valor FIPE Final
        console.log("\n5. Consultando Valor FIPE Final...");
        const valorFipe = await consultarValorFinal(
            codigoReferencia, 
            tipoVeiculoCod, 
            codigoMarca, 
            codigoModelo, 
            codigoAnoCombustivel
        );

        if (valorFipe && valorFipe.Valor) {
            console.log("\n================ RESULTADO FIPE OFICIAL ================");
            console.log(`Veículo: ${valorFipe.Modelo}`);
            console.log(`Ano Modelo: ${valorFipe.AnoModelo}`);
            console.log(`Mês de Referência: ${valorFipe.MesReferencia}`);
            console.log(`Preço Médio (R$): ${valorFipe.Valor}`);
            console.log(`Código FIPE: ${valorFipe.CodigoFipe}`);
            console.log("========================================================");
        } else {
            console.error("\nNão foi possível obter o valor final do veículo.");
        }

    } catch (e) {
        console.error("\nErro inesperado durante a busca:", e.message);
    }
}

// ==============================================================================
// EXEMPLO DE USO
// ==============================================================================

buscarFipeOficial(
    'carro', 
    'Fiat', 
    'Argo', // Usaremos a busca parcial, então 'Argo' deve funcionar
    '2020 Gasolina' // Deve ser a string exata que o FIPE lista
);

// // Exemplo de caminhão (descomente para testar)
// buscarFipeOficial(
//     'caminhao', 
//     'VW - VolksWagen', 
//     '24-280 Constellation 6x2',
//     '2021 Diesel'
// );