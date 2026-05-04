import { Resend } from 'resend';
import { NextResponse } from 'next/server';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, content, userEmail } = body;

    // Log para você ver no terminal se os dados estão chegando aqui
    console.log("Dados recebidos na API:", body);

    const { data, error } = await resend.emails.send({
      from: 'Asmotoon <onboarding@resend.dev>',
      to: ['joaovictorsinopoli@gmail.com'],
      subject: `[ASMOTOON] ${type === 'bug' ? 'BUG REPORTADO' : 'NOVO PEDIDO'}`,
      html: `
        <div style="font-family: sans-serif; color: #333;">
          <h2>Novo Ticket: ${type === 'bug' ? '🐞 BUG' : '📚 PEDIDO'}</h2>
          <p><strong>Enviado por:</strong> ${userEmail}</p>
          <hr />
          <p><strong>Mensagem:</strong></p>
          <p style="white-space: pre-wrap;">${content}</p>
        </div>
      `,
    });

    if (error) {
      console.error("Erro do Resend:", error);
      return NextResponse.json({ error }, { status: 400 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Erro interno na API de e-mail:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}