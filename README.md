# Leve Pudim

Frontend Next.js conectado ao backend Django REST via API.

## Configuração

1. Copie `.env.example` para `.env.local`.
2. Configure `NEXT_PUBLIC_API_URL` com a URL base do backend Django.
3. Execute `npm install`.
4. Execute `npm run dev`.

Por padrão, o frontend usa `https://back-saboroso-pudim.onrender.com`. As chamadas `/api/*` passam por um rewrite do Next.js para o backend, evitando bloqueios de CORS no navegador.

## Scripts

- `npm run dev`: desenvolvimento
- `npm run build`: build de produção
- `npm run start`: servidor de produção
- `npm run lint`: lint

## Segurança em produção

- Não coloque senhas, tokens privados ou chaves secretas em variáveis `NEXT_PUBLIC_*`: elas são incluídas no navegador.
- O código JavaScript, as chamadas de rede e os arquivos públicos enviados ao navegador podem ser inspecionados. A configuração de produção remove logs da aplicação e não publica source maps, mas isso não oculta o código.
- Proteja dados e operações no backend Django com autenticação, autorização e validação; não dependa do frontend para restringir acesso.
