// server.js
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const app = express();
const port = 3000;

// =======================================================
// Configurações e Middleware
// =======================================================

// 1. Configurar Sessões (necessário para manter o login)
app.use(session({
    secret: 'sua-chave-secreta-de-seguranca-node', // Mude esta chave!
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 60 * 60 * 1000 } // Sessão expira em 1 hora
}));

// 2. Middleware para ler dados de formulários (POST)
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// 3. Servir arquivos estáticos (HTML, CSS, JS) da pasta 'public'
app.use(express.static(path.join(__dirname, 'public')));

// =======================================================
// Banco de Dados Simulado
// =======================================================
const users = [
    // Credenciais de teste:
    { email: 'teste@carfree.com', password: '123' }, 
];

// Middleware para verificar se o usuário está logado
function ensureAuthenticated(req, res, next) {
    if (req.session.isLoggedIn) {
        next(); // Continua se estiver logado
    } else {
        // Redireciona para o login com um código de erro
        res.redirect('/login.html?error=1'); 
    }
}

// =======================================================
// Rotas do Sistema
// =======================================================

// Rota de Login (POST)
app.post('/login', (req, res) => {
    const { email, password } = req.body;

    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        req.session.isLoggedIn = true;
        req.session.userEmail = user.email; 

        return res.redirect('/dashboard.html');
    } else {
        return res.redirect('/login.html?error=2');
    }
});

// Rota de Logout
app.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.log(err);
        }
        res.redirect('/index.html'); 
    });
});

// Proteção da rota do Dashboard
app.get('/dashboard.html', ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Proteção da rota Minha Conta
app.get('/minha_conta.html', ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'minha_conta.html'));
});

// Proteção da rota Estoque
app.get('/estoque.html', ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'estoque.html'));
});

// Proteção da rota Verificação FIPE
app.get('/verificacao.html', ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'verificacao.html'));
});

// Rota para a raiz (redireciona para index.html)
app.get('/', (req, res) => {
    res.redirect('/index.html');
});


// Proteção rota Pesquisa Detran
app.get('/pesquisa_detran.html', ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'pesquisa_detran.html'));
});

// ... (Resto do código do server.js)

// =======================================================
// Inicialização do Servidor
// =======================================================
app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
    console.log(`Acesse http://localhost:${port}/login.html para testar.`);
});