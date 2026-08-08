import express from 'express';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { instances, conversations } from '../utils/data-store.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { instanceId } = req.query;
    const instance = instances.get(instanceId);
    
    if (!instance) {
      return res.json([]);
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    try {
      const response = await axios.get(
        `${evolutionUrl}/chat/findChats/${instance.evolutionInstanceName}`,
        {
          headers: {
            'apikey': apiKey
          }
        }
      );
      
      const chats = response.data || [];
      res.json(chats.map(chat => ({
        id: chat.id || chat.remoteJid,
        remoteJid: chat.remoteJid,
        pushName: chat.pushName || chat.contact?.name || 'Desconocido',
        profilePicture: chat.profilePictureUrl || chat.contact?.profilePictureUrl || null,
        lastMessage: chat.lastMessage?.message || '',
        lastMessageTime: chat.lastMessage?.timestamp || chat.timestamp || Date.now(),
        unreadCount: chat.unreadCount || 0,
        status: chat.status || 'opened',
        instanceId: instanceId
      })));
    } catch (error) {
      const localConversations = Array.from(conversations.values())
        .filter(c => c.instanceId === instanceId)
        .map(c => ({
          id: c.id,
          remoteJid: c.remoteJid,
          pushName: c.pushName,
          profilePicture: c.profilePicture,
          lastMessage: c.lastMessage,
          lastMessageTime: c.lastMessageTime,
          unreadCount: c.unreadCount || 0,
          status: c.status || 'opened',
          instanceId: c.instanceId
        }));
      res.json(localConversations);
    }
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener conversaciones' });
  }
});

router.post('/:instanceId/messages', async (req, res) => {
  try {
    const { instanceId } = req.params;
    const { to, message, quotedMessage } = req.body;
    
    const instance = instances.get(instanceId);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    const response = await axios.post(
      `${evolutionUrl}/message/sendText/${instance.evolutionInstanceName}`,
      {
        number: to,
        text: message,
        quoted: quotedMessage
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'apikey': apiKey
        }
      }
    );
    
    const messageData = {
      id: response.data?.key?.id || uuidv4(),
      remoteJid: to,
      fromMe: true,
      message: message,
      timestamp: Date.now(),
      status: 'sent'
    };
    
    const convKey = `${instanceId}:${to}`;
    if (!conversations.has(convKey)) {
      conversations.set(convKey, {
        id: convKey,
        instanceId,
        remoteJid: to,
        pushName: to,
        messages: [],
        createdAt: new Date().toISOString()
      });
    }
    const conv = conversations.get(convKey);
    conv.messages.push(messageData);
    conv.lastMessage = message;
    conv.lastMessageTime = messageData.timestamp;
    
    res.json({
      id: messageData.id,
      remoteJid: to,
      message: message,
      timestamp: messageData.timestamp,
      status: 'sent'
    });
  } catch (error) {
    console.error('Error enviando mensaje:', error.message);
    if (error.response) {
      return res.status(error.response.status || 500).json({
        error: 'Error al enviar mensaje',
        details: error.response.data
      });
    }
    res.status(500).json({ error: 'Error al enviar mensaje', details: error.message });
  }
});

router.get('/:instanceId/:remoteJid/messages', async (req, res) => {
  try {
    const { instanceId, remoteJid } = req.params;
    
    const instance = instances.get(instanceId);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    try {
      const response = await axios.get(
        `${evolutionUrl}/message/fetchMessages/${instance.evolutionInstanceName}`,
        {
          params: {
            remoteJid: remoteJid,
            limit: 100
          },
          headers: {
            'apikey': apiKey
          }
        }
      );
      
      const messages = (response.data || []).map(msg => ({
        id: msg.key?.id || uuidv4(),
        remoteJid: msg.key?.remoteJid || remoteJid,
        fromMe: msg.key?.fromMe || false,
        message: msg.message?.conversation || msg.message?.extendedTextMessage?.text || '[Medio]',
        timestamp: msg.messageTimestamp || Date.now(),
        status: msg.status || 'received'
      }));
      
      res.json(messages);
    } catch (error) {
      const convKey = `${instanceId}:${remoteJid}`;
      const conv = conversations.get(convKey);
      res.json(conv?.messages || []);
    }
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener mensajes' });
  }
});

router.post('/:instanceId/mark-read', async (req, res) => {
  try {
    const { instanceId } = req.params;
    const { remoteJid } = req.body;
    
    const instance = instances.get(instanceId);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    await axios.post(
      `${evolutionUrl}/chat/markAsUnread/${instance.evolutionInstanceName}`,
      {
        remoteJid: remoteJid,
        read: true
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'apikey': apiKey
        }
      }
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Error al marcar como leído' });
  }
});

export default router;
