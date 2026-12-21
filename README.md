# Catizani Beauty — V4
Área da cliente: 8 serviços de maquiagem aprovados; sacola lateral; catálogo; calendário, autenticação e perfil.
## Prévia
Este pacote inclui a configuração Web pública do Firebase Catizani Beauty. A foto da Samara no banner é o arquivo original enviado, sem retoques; a composição, o recorte e o fundo são aplicados no CSS. As demais fotos são referências ilustrativas, assim como preços, duração e disponibilidade.
## Netlify + Firebase — preparação
1. Crie um app Web no projeto Firebase dedicado à Catizani Beauty. Ative **Authentication > E-mail/senha**.
2. Crie o Cloud Firestore no modo de produção, publique as regras de `firestore.rules` e adicione o domínio Netlify autorizado no Authentication.
3. A configuração Web pública do app Firebase já está incluída em `dist-v4/firebase-config.js`. Nunca use credenciais de conta de serviço no frontend.
4. Importe o repositório no Netlify; `netlify.toml` aponta para `dist-v4/`. Alternativamente, envie a pasta dist-v4 para uma implantação manual.
5. Teste cadastro, login, saída, acesso a dados próprios e regras com duas contas diferentes antes de abrir ao público.
## Escopo da produção
O adaptador Firebase implementa Authentication, perfis e solicitações privadas por UID. Não foi conectado nem testado com projeto real. Solicitações são **Pendente**, jamais reserva confirmada; preços e duração recebidos do cliente são apenas estimativas não confiáveis. A próxima etapa exige painel administrativo, catálogo e disponibilidade oficiais, validação do servidor com transação de bloqueio (evitar dupla reserva), política de cancelamento, privacidade e integração de pagamento. Não publicar para clientes antes dessas verificações e da aprovação da Samara. O domínio próprio pode ser conectado ao final.

## Correção da publicação V4
Extraia o ZIP. No GitHub, abra a raiz do repositório e envie a pasta inteira dist-v4 (com seus subdiretórios), e o arquivo netlify.toml. Não envie o ZIP. Não é necessário excluir a pasta dist antiga. Configure Publish directory como dist-v4, deixe Build command e Base directory vazios. Use um novo deploy da branch main. Após a publicação, abra /versao.txt: deve aparecer CATIZANI BEAUTY - V4-DEPLOY-20261221.
