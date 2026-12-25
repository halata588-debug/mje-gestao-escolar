# MJE Gestão Escolar
Software escolar do COLÉGIO ADVENTISTA CENTRAL Nº 231 MJE.

## Estado actual
A interface web existente funciona localmente no navegador. A API multiutilizador está preparada em `backend/`, mas só fica operacional depois de alojar o serviço, criar a base PostgreSQL, executar o esquema SQL, criar o primeiro administrador e ligar a interface à API. Não introduza dados reais de estudantes até concluir esses passos.

## API
- Node.js 20+
- PostgreSQL
- JWT com sessões de 8 horas
- Senhas protegidas com bcrypt
- Perfis: admin, direccao, secretaria, professor, tesouraria, consulta
- Registo de auditoria de alterações
- Endpoint de saúde: GET /api/health

## Configuração
1. Crie uma base PostgreSQL num fornecedor seguro.
2. Execute `backend/schema.sql` nessa base.
3. Copie `backend/.env.example` para `backend/.env` e preencha as variáveis.
4. Instale dependências em `backend` com `npm install`.
5. Crie o primeiro utilizador administrador com uma rotina segura de bootstrap (não existe senha padrão embutida).
6. Publique o serviço Node usando `npm start`.
7. Configure CORS apenas para o domínio da aplicação.

## Rotas principais
- POST /api/auth/login
- GET /api/auth/me
- POST /api/users (admin)
- GET /api/users (admin)
- PATCH /api/users/:id/active (admin)
- GET /api/data/:module
- PUT /api/data/:module/:key

## Atenção
A interface `index.html` ainda utiliza armazenamento local e não sincroniza automaticamente com esta API. A ligação do frontend, migração dos dados locais e validação de cada permissão são etapas obrigatórias antes de uso real multiutilizador. Faça cópias de segurança da base de dados e use HTTPS.