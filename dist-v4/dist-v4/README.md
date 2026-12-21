# Catizani Beauty — V6.1
Site de maquiagem e administração, com a identidade da V6 preservada.

## Instalação (GitHub + Netlify)
1. Extraia este ZIP. Na raiz do repositório local, substitua integralmente a pasta dist-v4 e os arquivos netlify.toml, firebase.json, firestore.rules e README.md. Não copie o conteúdo interno de dist-v4 diretamente para a raiz. Não apague os dados do Firebase.
2. Firebase > Firestore Database > Regras: cole o conteúdo integral de firestore.rules e clique em Publicar. As novas regras protegem os dados de clientes e os dados privados de pagamento. Não use modo de teste.
3. GitHub Desktop: commit e push para main. Netlify continua com publish = "dist-v4", sem base nem comando de build. Aguarde Published. Confira /versao.txt (V6.1).
4. Acesse /admin/ com a conta administrativa já cadastrada. Em Configurações, confirme o WhatsApp +55 31 99849-5975, cadastre a chave Pix informada pela Samara, o titular SAMARA CATIZANI DE SÁ e a instituição Mercado Pago. Salve. Por segurança, a chave não está no código público: fica exclusivamente em private/payment, acessível pelo UID administrativo.
5. Authentication: confirme que o login por e-mail/senha está ativado e que o domínio de produção está autorizado. As configurações web do Firebase existentes foram preservadas.

## Novo fluxo
- Cliente entra na conta, escolhe os serviços e data/hora, informa nome, e-mail da conta e WhatsApp válido com DDD. A solicitação é salva como Pendente no Firestore antes de abrir wa.me com mensagem pronta. O cliente toca em Enviar; se o WhatsApp não abrir, pode usar o botão no site ou no perfil.
- Samara abre Agendamentos, analisa o pedido, confere preço e duração, aprova e pede sinal ou recusa. Aprovação muda para Aguardando sinal, reserva o horário (transação e verificação de conflitos) e abre o diálogo com mensagem completa e dados Pix. Recusa libera o horário e prepara mensagem sem Pix.
- Depois de conferir o comprovante, registre o valor recebido, a forma Pix e a data. Confirme após receber pelo menos 50% do valor final (centavos arredondados para cima). A mensagem de confirmação informa o valor recebido e o restante. Não existe cobrança automática nem integração de e-mail. O WhatsApp não é enviado automaticamente: a pessoa precisa tocar em Enviar.
- O horário fica bloqueado enquanto aguarda o sinal; se a cliente desistir, Samara deve recusar ou cancelar manualmente. Não há expiração automática.
- Pedidos novos exigem e-mail e telefone. Registros antigos podem precisar ser complementados ao editar.
- A área administrativa e as demais funções da V6 permanecem disponíveis: calendário, agenda, solicitações, clientes, portfólio, catálogo, cupons, disponibilidade, financeiro e CSV. Fotos e valores de referência devem ser aprovados pela profissional antes da abertura da agenda ao público.

## Validação
Foram preservadas as imagens, configuração web, UID administrativo e estrutura de deploy da V6. Antes de atender clientes reais, teste com uma conta separada e a conta de Samara: envio da solicitação, mensagens, aprovação, conflito de horários, recusa, recebimento e confirmação. O painel não verifica transações Pix automaticamente; a confirmação do recebimento é manual. Nenhum teste foi feito no banco real ou deploy de produção durante esta atualização.
