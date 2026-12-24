// V6.8.2: endpoint antigo desativado. Sem leitura de dados ou envio de e-mail.
export async function handler() {
  return {
    statusCode: 410,
    headers: {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},
    body: JSON.stringify({state:'disabled',message:'Convites de avaliação são preparados no WhatsApp.'})
  };
}
