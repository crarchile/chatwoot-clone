import express from 'express';
import axios from 'axios';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { instanceId, search } = req.query;
    const instance = instances.get(instanceId);
    
    if (!instance) {
      return res.json([]);
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    try {
      const params = { instanceId: instance.evolutionInstanceName };
      if (search) params.search = search;
      
      const response = await axios.get(
        `${evolutionUrl}/contact/findContacts`,
        {
          params,
          headers: {
            'apikey': apiKey
          }
        }
      );
      
      const contactsList = response.data || [];
      res.json(contactsList.map(contact => ({
        id: contact.id || contact.remoteJid,
        remoteJid: contact.remoteJid || contact.id,
        pushName: contact.pushName || contact.name || 'Desconocido',
        profilePicture: contact.profilePictureUrl || null,
        phoneNumber: contact.phone || null,
        instanceId
      })));
    } catch (error) {
      res.json([]);
    }
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener contactos' });
  }
});

router.get('/:remoteJid', async (req, res) => {
  try {
    const { instanceId } = req.query;
    const { remoteJid } = req.params;
    const instance = instances.get(instanceId);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    try {
      const response = await axios.get(
        `${evolutionUrl}/contact/findContact/${instance.evolutionInstanceName}`,
        {
          params: { remoteJid },
          headers: {
            'apikey': apiKey
          }
        }
      );
      
      res.json({
        id: response.data?.id || remoteJid,
        remoteJid,
        pushName: response.data?.pushName || response.data?.name || 'Desconocido',
        profilePicture: response.data?.profilePictureUrl || null,
        phoneNumber: response.data?.phone || null,
        instanceId
      });
    } catch (error) {
      res.status(404).json({ error: 'Contacto no encontrado' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener contacto' });
  }
});

export default router;
