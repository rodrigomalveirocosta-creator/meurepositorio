import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import prisma from '../config/database';

const router = Router();

/**
 * @route GET /api/chat/conversations
 * @description Obter conversas do utilizador
 * @access Private
 */
router.get('/conversations', authenticate, async (req: AuthRequest, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [
          { participant1Id: req.user!.id },
          { participant2Id: req.user!.id },
        ],
      },
      include: {
        participant1: {
          select: {
            id: true,
            name: true,
            photoUrl: true,
            role: true,
          },
        },
        participant2: {
          select: {
            id: true,
            name: true,
            photoUrl: true,
            role: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Format response
    const formattedConversations = conversations.map((conv) => {
      const otherParticipant =
        conv.participant1Id === req.user!.id ? conv.participant2 : conv.participant1;
      const lastMessage = conv.messages[0];

      return {
        id: conv.id,
        participant: {
          id: otherParticipant.id,
          name: otherParticipant.name,
          photoUrl: otherParticipant.photoUrl,
          role: otherParticipant.role,
        },
        lastMessage: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              messageType: lastMessage.messageType,
              senderId: lastMessage.senderId,
              createdAt: lastMessage.createdAt,
            }
          : null,
        updatedAt: conv.updatedAt,
      };
    });

    res.json({
      success: true,
      data: { conversations: formattedConversations },
    });
  } catch (error: any) {
    console.error('Erro ao obter conversas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter conversas',
      error: error.message,
    });
  }
});

/**
 * @route GET /api/chat/conversation/:userId
 * @description Obter mensagens com um utilizador específico
 * @access Private
 */
router.get(
  '/conversation/:userId',
  authenticate,
  param('userId').isUUID().withMessage('ID de utilizador inválido'),
  validate,
  async (req: AuthRequest, res) => {
    try {
      const { userId } = req.params;
      const { limit = 50 } = req.query;

      if (userId === req.user!.id) {
        return res.status(400).json({
          success: false,
          message: 'Não pode conversar consigo mesmo',
        });
      }

      // Encontrar ou criar conversa
      let conversation = await prisma.conversation.findFirst({
        where: {
          AND: [
            { participant1Id: req.user!.id },
            { participant2Id: userId },
          ],
        },
      });

      if (!conversation) {
        conversation = await prisma.conversation.findFirst({
          where: {
            AND: [
              { participant1Id: userId },
              { participant2Id: req.user!.id },
            ],
          },
        });
      }

      if (!conversation) {
        // Criar nova conversa
        conversation = await prisma.conversation.create({
          data: {
            participant1Id: req.user!.id,
            participant2Id: userId,
          },
        });
      }

      // Obter mensagens
      const messages = await prisma.message.findMany({
        where: { conversationId: conversation.id },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              photoUrl: true,
            },
          },
        },
      });

      // Marcar mensagens como lidas
      await prisma.message.updateMany({
        where: {
          conversationId: conversation.id,
          senderId: { not: req.user!.id },
          readAt: null,
        },
        data: {
          readAt: new Date(),
          status: 'READ',
        },
      });

      res.json({
        success: true,
        data: {
          conversationId: conversation.id,
          messages: messages.reverse(), // Ordenar por mais antigo primeiro
        },
      });
    } catch (error: any) {
      console.error('Erro ao obter mensagens:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao obter mensagens',
        error: error.message,
      });
    }
  }
);

/**
 * @route POST /api/chat/message
 * @description Enviar mensagem
 * @access Private
 */
router.post(
  '/message',
  authenticate,
  [
    body('recipientId').isUUID().withMessage('ID de destinatário inválido'),
    body('content').notEmpty().withMessage('Conteúdo da mensagem é obrigatório'),
    body('messageType').optional().isIn(['text', 'image', 'file']),
    body('imageUrl').optional().isURL(),
    body('fileUrl').optional().isURL(),
  ],
  validate,
  async (req: AuthRequest, res) => {
    try {
      const { recipientId, content, messageType = 'text', imageUrl, fileUrl } = req.body;

      if (recipientId === req.user!.id) {
        return res.status(400).json({
          success: false,
          message: 'Não pode enviar mensagens para si mesmo',
        });
      }

      // Encontrar ou criar conversa
      let conversation = await prisma.conversation.findFirst({
        where: {
          AND: [
            { participant1Id: req.user!.id },
            { participant2Id: recipientId },
          ],
        },
      });

      if (!conversation) {
        conversation = await prisma.conversation.findFirst({
          where: {
            AND: [
              { participant1Id: recipientId },
              { participant2Id: req.user!.id },
            ],
          },
        });
      }

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: {
            participant1Id: req.user!.id,
            participant2Id: recipientId,
          },
        });
      }

      // Criar mensagem
      const message = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: req.user!.id,
          content,
          messageType,
          imageUrl,
          fileUrl,
        },
      });

      // Atualizar última mensagem da conversa
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: new Date(),
        },
      });

      // Emitir evento Socket.io (será implementado no servidor)
      req.app.get('io')?.to(conversation.id).emit('new-message', {
        messageId: message.id,
        conversationId: conversation.id,
        senderId: req.user!.id,
        content,
        messageType,
        createdAt: message.createdAt,
      });

      res.status(201).json({
        success: true,
        message: 'Mensagem enviada com sucesso',
        data: { message },
      });
    } catch (error: any) {
      console.error('Erro ao enviar mensagem:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao enviar mensagem',
        error: error.message,
      });
    }
  }
);

export default router;
