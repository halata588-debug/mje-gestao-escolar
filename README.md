# MJE Gestão Escolar
Software escolar do COLÉGIO ADVENTISTA CENTRAL Nº 231 MJE.

## Estado
A interface web existente ainda utiliza armazenamento local. A API multiutilizador foi adicionada, mas a sincronização do frontend e o alojamento ainda precisam de ser configurados e testados antes do uso real.

## API
- Node.js 20+ e PostgreSQL
- JWT (sessões de 8 horas) e senhas com bcrypt
- Perfis: administrador, direcção, secretaria, professor, tesouraria e consulta
- Auditoria das alterações
- Saúde: GET /api/health

## Configuração
1. Crie uma base PostgreSQL e execute `backend/schema.sql`.
2. Copie `backend/.env.example` para `backend/.env` e preencha todos os valores.
3. Em `backend`, execute `npm install`.
4. Crie o primeiro administrador com `npm run create-admin`. Defina ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 12 caracteres) no ambiente. Nunca publique o ficheiro .env.
5. Publique a API num servidor Node.js com HTTPS e configure CORS para o domínio exacto da interface.
6. Ligue o frontend à API, migre os dados locais e teste os perfis antes de utilizar dados reais.

## Rotas
- POST /api/auth/login
- GET /api/auth/me
- POST /api/users (administrador)
- GET /api/users (administrador)
- PATCH /api/users/:id/active (administrador)
- GET /api/data/:module
- PUT /api/data/:module/:key

## Segurança
Não existe palavra-passe padrão. Use HTTPS, segredos fortes, backups regulares e contas individuais. A interface actual ainda não envia nem recebe dados desta API; por isso, não existe sincronização entre dispositivos até concluir essa integração.