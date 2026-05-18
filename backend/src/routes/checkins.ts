import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import prisma from '../config/database';

const router = Router();

/**
 * @route POST /api/checkins
 * @description Criar check-in diário
 * @access Private (Client)
 */
router.post(
  '/',
  authenticate,
  [
    body('energyLevel').optional().isInt({ min: 1, max: 10 }),
    body('sleepQuality').optional().isInt({ min: 1, max: 10 }),
    body('weight').optional().isFloat({ min: 0 }),
    body('mood').optional().isString(),
    body('notes').optional().isString(),
  ],
  validate,
  async (req: AuthRequest, res) => {
    try {
      const { energyLevel, sleepQuality, weight, mood, notes, photoUrls } = req.body;

      const client = await prisma.client.findUnique({
        where: { userId: req.user!.id },
      });

      if (!client) {
        return res.status(404).json({
          success: false,
          message: 'Perfil de cliente não encontrado',
        });
      }

      // Verificar se já fez check-in hoje
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const existingCheckin = await prisma.dailyCheckin.findFirst({
        where: {
          clientId: client.id,
          date: {
            gte: today,
          },
        },
      });

      if (existingCheckin) {
        return res.status(400).json({
          success: false,
          message: 'Já efetuou check-in hoje',
        });
      }

      // Criar check-in
      const checkin = await prisma.dailyCheckin.create({
        data: {
          clientId: client.id,
          energyLevel,
          sleepQuality,
          weight,
          mood,
          notes,
          photoUrls: photoUrls || [],
        },
      });

      res.status(201).json({
        success: true,
        message: 'Check-in registado com sucesso',
        data: { checkin },
      });
    } catch (error: any) {
      console.error('Erro ao criar check-in:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao criar check-in',
        error: error.message,
      });
    }
  }
);

/**
 * @route GET /api/checkins/my
 * @description Obter meus check-ins
 * @access Private (Client)
 */
router.get('/my', authenticate, async (req: AuthRequest, res) => {
  try {
    const { limit = 30 } = req.query;

    const client = await prisma.client.findUnique({
      where: { userId: req.user!.id },
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Perfil de cliente não encontrado',
      });
    }

    const checkins = await prisma.dailyCheckin.findMany({
      where: { clientId: client.id },
      orderBy: { date: 'desc' },
      take: parseInt(limit as string),
    });

    res.json({
      success: true,
      data: { checkins },
    });
  } catch (error: any) {
    console.error('Erro ao obter check-ins:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter check-ins',
      error: error.message,
    });
  }
});

/**
 * @route GET /api/checkins/client/:clientId
 * @description Obter check-ins de um cliente (Coach)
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
      const { limit = 30 } = req.query;

      const coach = await prisma.coach.findUnique({
        where: { userId: req.user!.id },
      });

      if (!coach) {
        return res.status(404).json({
          success: false,
          message: 'Perfil de coach não encontrado',
        });
      }

      // Verificar se o cliente pertence ao coach
      const client = await prisma.client.findFirst({
        where: {
          id: clientId,
          coachId: coach.id,
        },
      });

      if (!client) {
        return res.status(404).json({
          success: false,
          message: 'Cliente não encontrado',
        });
      }

      const checkins = await prisma.dailyCheckin.findMany({
        where: { clientId },
        orderBy: { date: 'desc' },
        take: parseInt(limit as string),
      });

      // Marcar como visualizados
      await prisma.dailyCheckin.updateMany({
        where: {
          clientId,
          viewedByCoach: false,
        },
        data: {
          viewedByCoach: true,
          viewedAt: new Date(),
        },
      });

      res.json({
        success: true,
        data: { checkins },
      });
    } catch (error: any) {
      console.error('Erro ao obter check-ins do cliente:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao obter check-ins',
        error: error.message,
      });
    }
  }
);

export default router;
