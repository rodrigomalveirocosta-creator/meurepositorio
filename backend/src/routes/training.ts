import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import prisma from '../config/database';

const router = Router();

/**
 * @route GET /api/training/programs
 * @description Obter programas de treino do cliente
 * @access Private (Client)
 */
router.get('/programs', authenticate, async (req: AuthRequest, res) => {
  try {
    // Obter perfil do cliente
    const client = await prisma.client.findUnique({
      where: { userId: req.user!.id },
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Perfil de cliente não encontrado',
      });
    }

    const programs = await prisma.trainingProgram.findMany({
      where: { clientId: client.id },
      include: {
        trainingDays: {
          orderBy: { dayNumber: 'asc' },
          include: {
            exercises: {
              include: {
                exercise: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: { programs },
    });
  } catch (error: any) {
    console.error('Erro ao obter programas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter programas de treino',
      error: error.message,
    });
  }
});

/**
 * @route GET /api/training/today
 * @description Obter treino do dia
 * @access Private (Client)
 */
router.get('/today', authenticate, async (req: AuthRequest, res) => {
  try {
    const client = await prisma.client.findUnique({
      where: { userId: req.user!.id },
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Perfil de cliente não encontrado',
      });
    }

    // Calcular o dia atual do programa (baseado na data de início)
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0-6 (Domingo a Sábado)
    
    // Obter programa ativo
    const program = await prisma.trainingProgram.findFirst({
      where: { clientId: client.id },
      include: {
        trainingDays: {
          where: { restDay: false },
          orderBy: { dayNumber: 'asc' },
          include: {
            exercises: {
              include: {
                exercise: true,
              },
            },
          },
        },
      },
    });

    if (!program || program.trainingDays.length === 0) {
      return res.json({
        success: true,
        data: {
          today: null,
          message: 'Sem treino atribuído para hoje',
        },
      });
    }

    // Selecionar dia baseado no dia da semana (simplificado)
    const dayIndex = (dayOfWeek - 1 + 7) % 7; // Segunda=0, Domingo=6
    const trainingDay = program.trainingDays[dayIndex % program.trainingDays.length];

    // Verificar se já completou treino hoje
    const completedToday = trainingDay
      ? await prisma.exerciseLog.count({
          where: {
            client: { userId: req.user!.id },
            dayExercise: { dayId: trainingDay.id },
            workoutDate: {
              gte: new Date(today.setHours(0, 0, 0, 0)),
              lt: new Date(today.setHours(23, 59, 59, 999)),
            },
          },
        }) > 0
      : false;

    res.json({
      success: true,
      data: {
        today: trainingDay || null,
        programName: program.name,
        completedToday,
      },
    });
  } catch (error: any) {
    console.error('Erro ao obter treino do dia:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter treino do dia',
      error: error.message,
    });
  }
});

/**
 * @route POST /api/training/log
 * @description Registar conclusão de exercício
 * @access Private (Client)
 */
router.post(
  '/log',
  authenticate,
  [
    body('dayExerciseId').isUUID().withMessage('ID do exercício inválido'),
    body('completedSets').isInt({ min: 1 }).withMessage('Séries completadas deve ser pelo menos 1'),
    body('completedReps').optional().isInt({ min: 1 }),
    body('weightUsed').optional().isFloat({ min: 0 }),
    body('rpe').optional().isInt({ min: 1, max: 10 }),
  ],
  validate,
  async (req: AuthRequest, res) => {
    try {
      const { dayExerciseId, completedSets, completedReps, weightUsed, rpe, notes } = req.body;

      const client = await prisma.client.findUnique({
        where: { userId: req.user!.id },
      });

      if (!client) {
        return res.status(404).json({
          success: false,
          message: 'Perfil de cliente não encontrado',
        });
      }

      // Criar registo do exercício
      const log = await prisma.exerciseLog.create({
        data: {
          clientId: client.id,
          dayExerciseId,
          completedSets,
          completedReps,
          weightUsed,
          rpe,
          notes,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Exercício registado com sucesso',
        data: { log },
      });
    } catch (error: any) {
      console.error('Erro ao registar exercício:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao registar exercício',
        error: error.message,
      });
    }
  }
);

/**
 * @route GET /api/training/history
 * @description Histórico de treinos do cliente
 * @access Private (Client)
 */
router.get('/history', authenticate, async (req: AuthRequest, res) => {
  try {
    const { startDate, endDate } = req.query;

    const client = await prisma.client.findUnique({
      where: { userId: req.user!.id },
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Perfil de cliente não encontrado',
      });
    }

    const where: any = { clientId: client.id };

    if (startDate && endDate) {
      where.workoutDate = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const logs = await prisma.exerciseLog.findMany({
      where,
      include: {
        dayExercise: {
          include: {
            exercise: true,
            day: true,
          },
        },
      },
      orderBy: { workoutDate: 'desc' },
      take: 50,
    });

    res.json({
      success: true,
      data: { logs },
    });
  } catch (error: any) {
    console.error('Erro ao obter histórico:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter histórico de treinos',
      error: error.message,
    });
  }
});

export default router;
