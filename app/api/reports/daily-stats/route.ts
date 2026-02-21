
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    // Buscar campanhas executadas nos últimos 7 dias
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const executions = await prisma.campaignExecution.findMany({
      where: {
        campaign: {
          createdById: session.user.id,
        },
        startedAt: {
          gte: sevenDaysAgo,
        },
      },
      include: {
        campaign: {
          select: {
            type: true,
          },
        },
      },
      orderBy: {
        startedAt: 'asc',
      },
    });

    // Agrupar por data e tipo
    const groupedData: Record<string, { email: number; whatsapp: number }> = {};

    executions.forEach((execution) => {
      const date = new Date(execution.startedAt);
      const dateKey = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!groupedData[dateKey]) {
        groupedData[dateKey] = { email: 0, whatsapp: 0 };
      }

      if (execution.campaign.type === 'EMAIL') {
        groupedData[dateKey].email += 1;
      } else if (execution.campaign.type === 'WHATSAPP') {
        groupedData[dateKey].whatsapp += 1;
      }
    });

    // Converter para array e calcular total
    const chartData = Object.entries(groupedData).map(([date, counts]) => ({
      date,
      email: counts.email,
      whatsapp: counts.whatsapp,
      total: counts.email + counts.whatsapp,
    }));

    return NextResponse.json(chartData);
  } catch (error) {
    console.error('Erro ao buscar estatísticas diárias:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar dados' },
      { status: 500 }
    );
  }
}
