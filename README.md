# Catizani Beauty — V6.6
Site de maquiagem e administração, com a identidade e o fluxo de sinal da V6.2 preservados.

## Instalação (GitHub + Netlify)
1. Extraia este ZIP. Na raiz do repositório local, substitua integralmente a pasta dist-v4, adicione a NOVA pasta netlify (com netlify/functions/calendar.mjs) e substitua os arquivos netlify.toml, firebase.json, firestore.rules e README.md pelos do pacote. Não copie o conteúdo interno de dist-v4 diretamente para a raiz. Não apague os dados do Firebase.
2. Antes de enviar a versão V6.6 ao GitHub, publique as novas regras: Firebase > Firestore > Regras > cole o arquivo firestore.rules inteiro e publique. Elas acrescentam a forma de pagamento no pedido, a coleção de depoimentos, avaliação moderada e a assinatura protegida do calendário, preservando dados existentes. Não use modo de teste.
3. GitHub Desktop: commit e push para main. Netlify continua com publish = "dist-v4", sem base nem comando de build, e detectará a função em netlify/functions. Aguarde Published. Confira /versao.txt (V6.6).
4. Acesse /admin/ com a conta administrativa. Em Configurações, verifique os dados Pix e informe o endereço completo do espaço da Samara. Opcionalmente cole um link HTTPS do Google Maps; sem ele, o site gera um link de busca do Maps pelo endereço e cidade. Confira se o Maps aponta para o local certo. Salve. A chave Pix, endereço e link ficam no documento privado private/payment, acessível apenas ao UID administrativo. Se havia um endereço no campo público antigo, ao salvar as configurações ele migra para o documento privado.
5. Faça um teste com uma conta de cliente separada. Não utilize dados reais de terceiros em testes.

## V6.6 — Minha conta e segurança de acesso
- Minha conta reúne agendamentos, cupons ativos disponíveis a todas as clientes e dados pessoais. E-mail mostra o endereço da conta autenticada; o campo não altera as credenciais do Firebase. CPF e endereço são opcionais, editáveis e podem ser apagados na própria conta; não são incluídos em pedidos, WhatsApp, calendário ou painel administrativo. CPF é validado por dígitos verificadores na interface; as regras validam formato e tamanho. Dados privados ficam em customers/{uid}/private/profile, com acesso somente pelo próprio UID.
- Cupons exibem código, desconto, mínimo e validade, com botão Copiar código. As promoções ativas são consultadas em tempo real; a validade final é conferida no checkout pela data escolhida. Não há cupons individualizados nem limite de uso por cliente nesta versão.
- Login público da Samara redireciona para /admin/ mediante UID autenticado, não pelo texto do e-mail. A sessão é mantida no mesmo navegador/aba. A autorização administrativa continua protegida pelas regras do Firestore.
- Login e cadastro compartilham um bloqueio local: cinco falhas de credenciais em 15 minutos bloqueiam novas tentativas na interface por 15 minutos; a recuperação de senha só pode ser solicitada novamente após um minuto. Também trata o bloqueio do Firebase (auth/too-many-requests) e exibe mensagens genéricas. Essa camada local pode ser contornada por quem chama o SDK/API diretamente e não substitui a proteção nativa do Firebase.
- Recomendação de segurança: no Firebase Console, Authentication > Settings, verifique a proteção contra enumeração de e-mail e a política de senha. Configure uma política forte para novas contas (por exemplo, oito ou mais caracteres); a interface já exige oito no cadastro. Não altere o UID da Samara. Nenhuma configuração remota foi modificada por esta entrega.
- Publique o firestore.rules atualizado antes do deploy; sem ele, os novos campos privados não poderão ser acessados. As regras, documentos e funcionalidades anteriores foram preservados.

## V6.5 — Agendamentos interativos, portfólio e avaliações
- Minha agenda e Minha conta: clique em qualquer agendamento para abrir o cartão de detalhes, com serviços, data, hora, status, pagamento recebido, saldo restante, cupom, modalidade, observações e endereço combinado.
- Presencial: somente após a confirmação do sinal, o endereço e o link do Google Maps são gravados no documento particular da cliente. Para agendamentos existentes sem endereço, basta entrar no admin após a atualização; os registros confirmados são preenchidos automaticamente se o endereço já estiver configurado. Cadastre-o em Configurações caso ainda não esteja. No domiciliar, Samara pode registrar o endereço combinado ao editar o atendimento.
- Portfólio e depoimentos: na primeira entrada administrativa, as quatro fotos ilustrativas e três exemplos de avaliação são incluídos no banco como registros editáveis. O marcador de inicialização impede recriação após exclusão; registros existentes não são apagados. Edite, substitua as fotos, oculte ou exclua pelo painel. Identifique referências fictícias até que tenham sido substituídas por trabalhos reais.
- Avaliações: depois de marcar um atendimento como Concluído, a cliente acessa o agendamento na conta ou agenda e envia nome autorizado, nota e comentário. Samara aprova ou desaprova em Depoimentos > Avaliações recebidas. Apenas depoimentos autorizados e aprovados aparecem no site; desaprovar remove a publicação. Exemplos fictícios são claramente rotulados e podem ser excluídos. Avatar neutro com as iniciais do nome e opção Ler mais em textos longos.
- E-mail administrativo: campo vazio, sem preenchimento incorreto. Use o e-mail cadastrado no Firebase. A conta e o UID administrativo não foram alterados.
- Regras incluem a correção do campo reservado service que gerava erro de sintaxe na V6.4.

## V6.4 — Calendário automático do iPhone
1. Após publicar o site e as regras, entre em /admin/ > Agenda > Calendário do iPhone.
2. Clique em **Ativar calendário automático**. A integração inicial importa os agendamentos confirmados/concluídos que já existem. Se interromper antes de concluir, clique em Concluir ativação.
3. Clique em **Copiar link do calendário**. No app Calendário do iPhone, toque em Calendários > Adicionar Calendário > Adicionar Assinatura de Calendário. Cole o link. No iOS 26, toque em Buscar, escolha nome/cor, selecione iCloud e toque em OK; em versões anteriores, os botões podem ser Assinar e Adicionar.
4. A assinatura é somente leitura. Quando um agendamento é confirmado, remarcado, cancelado ou recusado no painel, o mesmo salvamento atualiza o calendário automaticamente. Concluídos permanecem no histórico. Pendentes e aguardando sinal não aparecem.
5. A atualização do iPhone é periódica e controlada pelo aplicativo/iCloud, não instantânea. O horário do site é a fonte oficial. Não é preciso exportar arquivos nem reenviar links a cada atendimento. Alterações feitas diretamente no Firestore Console não acionam a atualização; use o painel.
6. O link possui um token de 256 bits gerado no navegador e só é visível à administração. Guarde o link em sigilo. A assinatura contém primeiro nome, serviço, data, hora, duração e modalidade; não contém telefone, e-mail, endereço, chave Pix ou valores. É possível gerar outro link ou desativar a assinatura. Se trocar o link, remova a assinatura anterior do iPhone e adicione a nova.
7. Não é necessário criar uma conta de serviço, compartilhar senha do iCloud ou adicionar secrets no Netlify: a função usa apenas o token da assinatura e uma projeção minimizada dos eventos; o Firebase impede listagem dos tokens e acesso aos pedidos reais. O serviço usa cotas de Functions e Firestore, sujeitas ao seu plano.
8. Se a assinatura der erro: confira publicação de firestore.rules, se a função calendar aparece em Netlify > Functions, e se o painel mostra assinatura ativa. Não use regras públicas para os dados dos clientes.

## V6.3 (mantida)
- Agenda e botão Agendar horário exibem os agendamentos ativos da conta autenticada, com histórico e opção de novo agendamento. Sem agendamento ativo, mostra o fluxo normal de serviços.
- Início: serviços em destaque, expansão de todos os serviços, portfólio e depoimentos.
- Portfólio: as referências de demonstração são identificadas como ilustrativas; ao publicar fotos reais no painel, substituem as referências. Depoimentos: cadastre relatos reais e autorizados no painel (menu Marketing > Depoimentos), sem avaliações inventadas.
- Checkout: escolha obrigatória Pix ou Dinheiro (forma do pagamento restante), campo de cupom e cálculo do desconto antes do sinal de 50%. O sinal continua via Pix após aprovação da Samara. Mensagem de WhatsApp mostra o desconto e o total. O painel distingue preferência da cliente de recebimento efetivo; confira o valor e cupom durante a análise.
- A exportação manual anterior foi substituída pela assinatura de calendário automática descrita na V6.4.
- Nenhuma coleção foi apagada ou migrada destrutivamente.

## V6.2
- Cliente escolhe Presencial (no espaço da Samara) ou Domiciliar (na residência da cliente). O local selecionado consta no agendamento, perfil, painel, exportação e mensagens.
- Presencial: na aprovação, a mensagem solicita o sinal de 50% e avisa que o endereço será enviado após confirmação. Apenas após registrar o sinal e confirmar o agendamento, a mensagem inclui endereço e link de localização. Para novas confirmações presenciais, cadastre o endereço privado primeiro. Registros antigos que não tenham modalidade definida podem ser editados; escolha a modalidade antes de aprovar ou confirmar. Agendamentos históricos não são alterados automaticamente.
- Domiciliar: a mensagem de aprovação pede o endereço completo da cliente pelo WhatsApp; confirmação reforça essa solicitação caso ainda não tenha sido enviada. A localização da Samara não vai na mensagem. Não existe taxa de deslocamento automática; o valor final pode ser ajustado durante a análise.
- Aprovar e pedir sinal, Recusar e Confirmar após receber sinal ficam na área fixa inferior do formulário de edição. Salvar alterações e Cancelar permanecem como ações secundárias. O botão de WhatsApp permanece disponível após a decisão.
- Ajustes responsivos: horários, status e ações sem disputa pela mesma linha; campos de data/hora contidos no formulário; controles de edição em 16px em telas menores para evitar zoom automático do iOS; zoom manual de acessibilidade preservado.

## Fluxo de agendamento
- Cliente entra na conta, escolhe serviços, data e hora, informa nome, email da conta, WhatsApp e modalidade. O pedido é salvo como Pendente antes de abrir o WhatsApp.
- Samara analisa, confere valores e duração, aprova e pede sinal ou recusa. Aprovação muda para Aguardando sinal, reserva o horário e prepara mensagem (sem envio automático).
- Registre o valor recebido, forma de pagamento e data. Confirmação exige pelo menos 50% do valor final. O horário permanece bloqueado enquanto aguarda sinal; cancelamento ou recusa liberam a vaga. Não há vencimento automático.
- WhatsApp exige que a pessoa toque em Enviar. Não há integração automática com Pix, e-mail ou WhatsApp Business API.
- O restante das funcionalidades e os dados existentes da V6.1 foram preservados.
