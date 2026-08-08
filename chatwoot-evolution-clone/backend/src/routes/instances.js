import express from 'express';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { instances, instanceKeys } from '../utils/data-store.js';

const router = express.Router();

router.get('/', (req, res) => {
  const instanceList = Array.from(instances.values()).map(inst => ({
    id: inst.id,
    name: inst.name,
    status: inst.status,
    phoneNumber: inst.phoneNumber,
    profileName: inst.profileName,
    profilePicture: inst.profilePicture,
    createdAt: inst.createdAt,
    connectedAt: inst.connectedAt
  }));
  
  res.json(instanceList);
});

router.post('/', async (req, res) => {
  try {
    const { name, evolutionApiKey } = req.body;
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = evolutionApiKey || process.env.EVOLUTION_API_KEY;
    
    const response = await axios.post(
      `${evolutionUrl}/instance/create`,
      {
        instanceName: name,
        qrcode: true,
        integration: 'WHATSAPP-BAILEYS'
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'apikey': apiKey
        }
      }
    );
    
    const instanceData = response.data;
    const instanceId = uuidv4();
    
    const instance = {
      id: instanceId,
      name,
      evolutionInstanceName: instanceData.instance?.instanceName || name,
      status: instanceData.instance?.status || 'created',
      phoneNumber: null,
      profileName: null,
      profilePicture: null,
      qrcode: instanceData.qrcode?.base64 || instanceData.qrcode || null,
      qrcodeUrl: instanceData.qrcode?.code || null,
      createdAt: new Date().toISOString(),
      connectedAt: null,
      evolutionApiKey: apiKey
    };
    
    instances.set(instanceId, instance);
    instanceKeys.set(name, instanceId);
    
    res.status(201).json({
      id: instance.id,
      name: instance.name,
      status: instance.status,
      qrcode: instance.qrcode,
      qrcodeUrl: instance.qrcodeUrl,
      createdAt: instance.createdAt
    });
  } catch (error) {
    console.error('Error creando instancia:', error.message);
    if (error.response) {
      return res.status(error.response.status || 500).json({
        error: 'Error al crear instancia en Evolution API',
        details: error.response.data
      });
    }
    res.status(500).json({ error: 'Error al crear instancia', details: error.message });
  }
});

router.get('/:id/connect', async (req, res) => {
  try {
    const { id } = req.params;
    const instance = instances.get(id);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    const response = await axios.post(
      `${evolutionUrl}/instance/connect/${instance.evolutionInstanceName}`,
      {},
      {
        headers: {
          'Content-Type': 'application/json',
          'apikey': apiKey
        }
      }
    );
    
    instance.status = 'connecting';
    instance.qrcode = response.data?.qrcode?.base64 || instance.qrcode;
    instance.qrcodeUrl = response.data?.qrcode?.code || instance.qrcodeUrl;
    
    res.json({
      status: instance.status,
      qrcode: instance.qrcode,
      qrcodeUrl: instance.qrcodeUrl
    });
  } catch (error) {
    console.error('Error conectando instancia:', error.message);
    if (error.response) {
      return res.status(error.response.status || 500).json({
        error: 'Error al conectar instancia',
        details: error.response.data
      });
    }
    res.status(500).json({ error: 'Error al conectar instancia', details: error.message });
  }
});

router.get('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const instance = instances.get(id);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    const response = await axios.get(
      `${evolutionUrl}/instance/connectionState/${instance.evolutionInstanceName}`,
      {
        headers: {
          'apikey': apiKey
        }
      }
    );
    
    const state = response.data?.instance?.state || response.data?.state || 'unknown';
    
    if (state === 'open' && instance.status !== 'connected') {
      instance.status = 'connected';
      instance.connectedAt = new Date().toISOString();
    }
    
    res.json({
      status: instance.status,
      state: state,
      phoneNumber: instance.phoneNumber,
      profileName: instance.profileName,
      profilePicture: instance.profilePicture
    });
  } catch (error) {
    console.error('Error obteniendo estado:', error.message);
    const instance = instances.get(req.params.id);
    res.json({
      status: instance?.status || 'unknown',
      state: 'error',
      phoneNumber: instance?.phoneNumber,
      profileName: instance?.profileName,
      profilePicture: instance?.profilePicture
    });
  }
});

router.post('/:id/disconnect', async (req, res) => {
  try {
    const { id } = req.params;
    const instance = instances.get(id);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    await axios.post(
      `${evolutionUrl}/instance/logout/${instance.evolutionInstanceName}`,
      {},
      {
        headers: {
          'Content-Type': 'application/json',
          'apikey': apiKey
        }
      }
    );
    
    instance.status = 'disconnected';
    instance.phoneNumber = null;
    instance.profileName = null;
    instance.profilePicture = null;
    instance.qrcode = null;
    instance.qrcodeUrl = null;
    instance.connectedAt = null;
    
    res.json({ status: 'disconnected', message: 'Instancia desconectada exitosamente' });
  } catch (error) {
    console.error('Error desconectando instancia:', error.message);
    res.status(500).json({ error: 'Error al desconectar instancia' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const instance = instances.get(id);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const apiKey = instance.evolutionApiKey;
    
    try {
      await axios.delete(
        `${evolutionUrl}/instance/delete/${instance.evolutionInstanceName}`,
        {
          headers: {
            'apikey': apiKey
          }
        }
      );
    } catch (e) {
      console.warn('No se pudo eliminar en Evolution API, eliminando localmente');
    }
    
    instanceKeys.delete(instance.evolutionInstanceName);
    instances.delete(id);
    
    res.json({ message: 'Instancia eliminada exitosamente' });
  } catch (error) {
    console.error('Error eliminando instancia:', error.message);
    res.status(500).json({ error: 'Error al eliminar instancia' });
  }
});

router.get('/:id/qrcode', async (req, res) => {
  try {
    const { id } = req.params;
    const instance = instances.get(id);
    
    if (!instance) {
      return res.status(404).json({ error: 'Instancia no encontrada' });
    }
    
    res.json({
      qrcode: instance.qrcode,
      qrcodeUrl: instance.qrcodeUrl,
      status: instance.status
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener QR code' });
  }
});

export default router;
