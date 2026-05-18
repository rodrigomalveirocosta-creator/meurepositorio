import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import prisma from '../config/database';
import { hashPassword, comparePassword, generateToken, generateRefreshToken, generateInviteCode } from '../utils/auth';

const router = Router();

/**
 * @route POST /api/auth/register
 * @description Registar novo utilizador (Cliente ou Coach)
 * @access Public
 */
router.post(
  '/register',
  [
    body('email').isEmail().withMessage('Email inválido'),
    body('password').isLength({ min: 6 }).withMessage('Password deve ter pelo menos 6 caracteres'),
    body('name').notEmpty().withMessage('Nome é obrigatório'),
    body('role').isIn(['CLIENT', 'COACH']).withMessage('Role deve ser CLIENT ou COACH'),
  ],
  validate,
  async (req: AuthRequest, res) => {
    try {
      const { email, password, name, role, inviteCode } = req.body;

      // Verificar se email já existe
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email já registado',
        });
      }

      // Se for cliente, verificar código de convite do coach
      let coachId: string | undefined;
      if (role === 'CLIENT' && inviteCode) {
        const coachUser = await prisma.user.findFirst({
          where: {
            inviteCode,
            role: 'COACH',
          },
          include: {
            coachProfile: true,
          },
        });

        if (!coachUser || !coachUser.coachProfile) {
          return res.status(400).json({
            success: false,
            message: 'Código de convite inválido',
          });
        }

        coachId = coachUser.coachProfile.id;
      }

      // Hash da password
      const hashedPassword = await hashPassword(password);

      // Criar utilizador
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role: role as 'CLIENT' | 'COACH',
        },
      });

      // Criar perfil específico conforme a role
      if (role === 'COACH') {
        await prisma.coach.create({
          data: {
            userId: user.id,
          },
        });

        // Gerar código de convite único para o coach
        const inviteCode = generateInviteCode();
        await prisma.user.update({
          where: { id: user.id },
          data: { inviteCode },
        });

        user.inviteCode = inviteCode;
      } else if (role === 'CLIENT' && coachId) {
        await prisma.client.create({
          data: {
            userId: user.id,
            coachId,
          },
        });
      }

      // Gerar tokens
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      const refreshToken = generateRefreshToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      // Guardar refresh token
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken },
      });

      res.status(201).json({
        success: true,
        message: 'Utilizador registado com sucesso',
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            inviteCode: user.inviteCode,
          },
          token,
          refreshToken,
        },
      });
    } catch (error: any) {
      console.error('Erro no registo:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao registar utilizador',
        error: error.message,
      });
    }
  }
);

/**
 * @route POST /api/auth/login
 * @description Login de utilizador
 * @access Public
 */
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Email inválido'),
    body('password').notEmpty().withMessage('Password é obrigatória'),
  ],
  validate,
  async (req: AuthRequest, res) => {
    try {
      const { email, password } = req.body;

      // Encontrar utilizador
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          coachProfile: true,
          clientProfile: true,
        },
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Credenciais inválidas',
        });
      }

      // Verificar password
      const isPasswordValid = await comparePassword(password, user.password);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Credenciais inválidas',
        });
      }

      // Gerar tokens
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      const refreshToken = generateRefreshToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      // Guardar refresh token
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken },
      });

      res.json({
        success: true,
        message: 'Login efetuado com sucesso',
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            photoUrl: user.photoUrl,
            inviteCode: user.inviteCode,
            profile: user.coachProfile || user.clientProfile,
          },
          token,
          refreshToken,
        },
      });
    } catch (error: any) {
      console.error('Erro no login:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao fazer login',
        error: error.message,
      });
    }
  }
);

/**
 * @route POST /api/auth/refresh
 * @description Refresh do token de acesso
 * @access Public
 */
router.post('/refresh', async (req: AuthRequest, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token é obrigatório',
      });
    }

    // Verificar refresh token
    const decoded: any = generateToken({ id: '', email: '', role: '' }); // Dummy para tipo
    
    try {
      const jwt = require('jsonwebtoken');
      const verified = jwt.verify(refreshToken, process.env.JWT_SECRET!);
      
      const user = await prisma.user.findUnique({
        where: { id: verified.id },
      });

      if (!user || user.refreshToken !== refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token inválido',
        });
      }

      // Gerar novo access token
      const newToken = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      res.json({
        success: true,
        data: {
          token: newToken,
        },
      });
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token expirado ou inválido',
      });
    }
  } catch (error: any) {
    console.error('Erro no refresh token:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao refresh token',
      error: error.message,
    });
  }
});

/**
 * @route POST /api/auth/logout
 * @description Logout de utilizador
 * @access Private
 */
router.post('/logout', authenticate, async (req: AuthRequest, res) => {
  try {
    // Limpar refresh token
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { refreshToken: null },
    });

    res.json({
      success: true,
      message: 'Logout efetuado com sucesso',
    });
  } catch (error: any) {
    console.error('Erro no logout:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao fazer logout',
      error: error.message,
    });
  }
});

/**
 * @route GET /api/auth/me
 * @description Obter dados do utilizador autenticado
 * @access Private
 */
router.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        coachProfile: {
          include: {
            clients: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    photoUrl: true,
                  },
                },
              },
            },
          },
        },
        clientProfile: {
          include: {
            coach: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    photoUrl: true,
                    inviteCode: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilizador não encontrado',
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          photoUrl: user.photoUrl,
          age: user.age,
          gender: user.gender,
          height: user.height,
          weight: user.weight,
          objective: user.objective,
          inviteCode: user.inviteCode,
          profile: user.coachProfile || user.clientProfile,
        },
      },
    });
  } catch (error: any) {
    console.error('Erro ao obter utilizador:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter dados do utilizador',
      error: error.message,
    });
  }
});

export default router;
