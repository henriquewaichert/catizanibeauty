# Catizani Beauty — V2
Área da cliente: 8 serviços de maquiagem aprovados; sacola lateral; catálogo; calendário, autenticação e perfil.
## Prévia
O modo padrão é demonstrativo, com conta de teste e dados isolados na sessão. Preços, duração, disponibilidade e fotos são ilustrativos.
## Netlify + Firebase — preparação
1. Crie um app Web no projeto Firebase dedicado à Catizani Beauty. Ative **Authentication > E-mail/senha**.
2. Crie o Cloud Firestore no modo de produção, publique as regras de `firestore.rules` e adicione o domínio Netlify autorizado no Authentication.
3. Copie somente a configuração Web pública do app Firebase para `dist/firebase-config.js` (atribua o objeto a `window.CB_FIREBASE_CONFIG`). Nunca use credenciais de conta de serviço no frontend.
4. Importe o repositório no Netlify; `netlify.toml` aponta para `dist/`. Alternativamente, envie a pasta dist para uma implantação manual.
5. Teste cadastro, login, saída, acesso a dados próprios e regras com duas contas diferentes antes de abrir ao público.
## Escopo da produção
O adaptador Firebase implementa Authentication, perfis e solicitações privadas por UID. Não foi conectado nem testado com projeto real. Solicitações são **Pendente**, jamais reserva confirmada; preços e duração recebidos do cliente são apenas estimativas não confiáveis. A próxima etapa exige painel administrativo, catálogo e disponibilidade oficiais, validação do servidor com transação de bloqueio (evitar dupla reserva), política de cancelamento, privacidade e integração de pagamento. Não publicar para clientes antes dessas verificações e da aprovação da Samara. O domínio próprio pode ser conectado ao final.
