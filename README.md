# Catizani Beauty — V6.2
Site de maquiagem e administração, com a identidade e o fluxo de sinal da V6.1 preservados.

## Instalação (GitHub + Netlify)
1. Extraia este ZIP. Na raiz do repositório local, substitua integralmente a pasta dist-v4 e mantenha os arquivos netlify.toml, firebase.json, firestore.rules e README.md do pacote. Não copie o conteúdo interno de dist-v4 diretamente para a raiz. Não apague os dados do Firebase.
2. As regras do Firestore são as mesmas da V6.1, já publicadas no projeto. Se ainda não estiverem publicadas: Firebase > Firestore > Regras > cole o arquivo firestore.rules inteiro e publique. Não use modo de teste.
3. GitHub Desktop: commit e push para main. Netlify continua com publish = "dist-v4", sem base nem comando de build. Aguarde Published. Confira /versao.txt (V6.2).
4. Acesse /admin/ com a conta administrativa. Em Configurações, verifique os dados Pix e informe o endereço completo do espaço da Samara. Opcionalmente cole um link HTTPS do Google Maps; sem ele, o site gera um link de busca do Maps pelo endereço e cidade. Confira se o Maps aponta para o local certo. Salve. A chave Pix, endereço e link ficam no documento privado private/payment, acessível apenas ao UID administrativo. Se havia um endereço no campo público antigo, ao salvar as configurações ele migra para o documento privado.
5. Faça um teste com uma conta de cliente separada. Não utilize dados reais de terceiros em testes.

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
