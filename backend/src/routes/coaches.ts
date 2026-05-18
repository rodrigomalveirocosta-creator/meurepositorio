import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import prisma from '../config/database';

const router = Router();

/**
 * @route GET /api/coaches/clients
 * @description Obter lista de clientes do coach autenticado
 * @access Private (Coach)
 */
router.get('/clients', authenticate, authorize('COACH'), async (req: AuthRequest, res) => {
  try {
    const { search, status } = req.query;

    // Obter perfil do coach
    const coach = await prisma.coach.findUnique({
      where: { userId: req.user!.id },
    });

    if (!coach) {
      return res.status(404).json({
        success: false,
        message: 'Perfil de coach não encontrado',
      });
    }

    // Filtros
    const where: any = { coachId: coach.id };

    if (status === 'active') {
      where.isActive = true;
    } else if (status === 'inactive') {
      where.isActive = false;
    }

    if (search) {
      where.user = {
        OR: [
          { name: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } },
        ],
      };
    }

    const clients = await prisma.client.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            photoUrl: true,
            weight: true,
            objective: true,
          },
        },
        dailyCheckins: {
          orderBy: { date: 'desc' },
          take: 1,
        },
        _count: {
          select: {
            trainingPrograms: true,
            dailyCheckins: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Verificar clientes sem check-in recente
    const clientsWithAlerts = clients.map((client) => {
      const lastCheckin = client.dailyCheckins[0];
      const daysSinceCheckin = lastCheckin
        ? Math.floor((new Date().getTime() - new Date(lastCheckin.date).getTime()) / (1000 * 60 * 60 * 24))
        : 999;

      return {
        ...client,
        alert: daysSinceCheckin >= 3 && client.isActive,
        daysSinceCheckin,
      };
    });

    res.json({
      success: true,
      data: {
        clients: clientsWithAlerts,
        total: clients.length,
      },
    });
  } catch (error: any) {
    console.error('Erro ao obter clientes:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter lista de clientes',
      error: error.message,
    });
  }
});

/**
 * @route GET /api/coaches/client/:clientId
 * @description Obter detalhes de um cliente específico
 * @access Private (Coach)
 */
router.get(
  '/client/:clientId',
  authenticate,
  authorize('COACH'),
  param('clientId').isUUID().withMessage('ID de cliente inválido'),
  validate,
  async (req: AuthRequest, res) => {
    try {
      const { clientId } = req.params;

      const coach = await prisma.coach.findUnique({
        where: { userId: req.user!.id },
      });

      if (!coach) {
        return res.status(404).json({
          success: false,
          message: 'Perfil de coach não encontrado',
        });
      }

      const client = await prisma.client.findUnique({
        where: { id: clientId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              photoUrl: true,
              age: true,
              gender: true,
              height: true,
              weight: true,
              objective: true,
            },
          },
          trainingPrograms: {
            include: {
              trainingDays: {
                include: {
                  exercises: {
                    include: {
                      exercise: true,
                    },
                  },
                },
              },
            },
          },
          assignedNutrition: {
            include: {
              meals: true,
            },
          },
          assignedSupplements: {
            include: {
              supplements: true,
            },
          },
          bodyMeasurements: {
            orderBy: { date: 'desc' },
            take: 10,
          },
          progressPhotos: {
            orderBy: { date: 'desc' },
            take: 10,
          },
          dailyCheckins: {
            orderBy: { date: 'desc' },
            take: 7,
          },
        },
      });

      if (!client || client.coachId !== coach.id) {
        return res.status(404).json({
          success: false,
          message: 'Cliente não encontrado',
        });
      }

      res.json({
        success: true,
        data: { client },
      });
    } catch (error: any) {
      console.error('Erro ao obter cliente:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao obter detalhes do cliente',
        error: error.message,
      });
    }
  }
);

/**
 * @route GET /api/coaches/dashboard
 * @description Dashboard do coach com estatísticas e alertas
 * @access Private (Coach)
 */
router.get('/dashboard', authenticate, authorize('COACH'), async (req: AuthRequest, res) => {
  try {
    const coach = await prisma.coach.findUnique({
      where: { userId: req.user!.id },
    });

    if (!coach) {
      return res.status(404).json({
        success: false,
        message: 'Perfil de coach não encontrado',
      });
    }

    // Estatísticas gerais
    const totalClients = await prisma.client.count({
      where: { coachId: coach.id },
    });

    const activeClients = await prisma.client.count({
      where: { coachId: coach.id, isActive: true },
    });

    // Clientes sem check-in nos últimos 3 dias
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const clientsWithoutCheckin = await prisma.client.findMany({
      where: {
        coachId: coach.id,
        isActive: true,
        dailyCheckins: {
          none: {
            date: { gte: threeDaysAgo },
          },
        },
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    // Check-ins recentes de todos os clientes
    const recentCheckins = await prisma.dailyCheckin.findMany({
      where: {
        client: {
          coachId: coach.id,
        },
      },
      include: {
        client: {
          include: {
            user: {
              select: {
                name: true,
                photoUrl: true,
              },
            },
          },
        },
      },
      orderBy: { date: 'desc' },
      take: 10,
    });

    // Treinos ativos
    const activeTrainingPrograms = await prisma.trainingProgram.count({
      where: {
        coachId: coach.id,
        client: {
          isNot: null,
        },
      },
    });

    res.json({
      success: true,
      data: {
        stats: {
          totalClients,
          activeClients,
          inactiveClients: totalClients - activeClients,
          activeTrainingPrograms,
        },
        alerts: {
          clientsWithoutCheckin: clientsWithoutCheckin.map((c) => ({
            clientId: c.id,
            clientName: c.user.name,
            clientEmail: c.user.email,
          })),
          count: clientsWithoutCheckin.length,
        },
        recentCheckins,
      },
    });
  } catch (error: any) {
    console.error('Erro no dashboard:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter dashboard',
      error: error.message,
    });
  }
});

export default router;
