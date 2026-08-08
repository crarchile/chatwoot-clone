import { useState, useEffect } from 'react'
import { instancesApi } from '@/lib/api'
import { Instance } from '@/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { formatRelativeTime } from '@/lib/utils'
import {
  MessageCircle,
  Plus,
  Trash2,
  Power,
  PowerOff,
  QrCode,
  RefreshCw,
  Smartphone,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react'

const CreateInstanceDialog = ({ onCreated }: { onCreated: () => void }) => {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [evolutionApiKey, setEvolutionApiKey] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      await instancesApi.create(name, evolutionApiKey || undefined)
      toast.success('Instancia creada exitosamente')
      setOpen(false)
      setName('')
      setEvolutionApiKey('')
      onCreated()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Error al crear instancia')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nueva Instancia
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear nueva instancia</DialogTitle>
          <DialogDescription>
            Crea una nueva instancia de WhatsApp para comenzar a recibir mensajes
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre de la instancia</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mi negocio"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key de Evolution (opcional)</Label>
            <Input
              id="apiKey"
              value={evolutionApiKey}
              onChange={(e) => setEvolutionApiKey(e.target.value)}
              placeholder="Dejar vacío para usar la del sistema"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creando...' : 'Crear instancia'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const QrCodeDialog = ({ instance }: { instance: Instance }) => {
  const [qrCode, setQrCode] = useState<string | null>(instance.qrcode)
  const [loading, setLoading] = useState(false)

  const loadQrCode = async () => {
    setLoading(true)
    try {
      const response = await instancesApi.getQrcode(instance.id)
      if (response.data) {
        setQrCode(response.data.qrcode)
      }
    } catch (error) {
      toast.error('Error al cargar QR code')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (instance.status === 'connecting') {
      loadQrCode()
    }
  }, [instance.status])

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <QrCode className="mr-2 h-4 w-4" />
          QR Code
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Escanear QR Code</DialogTitle>
          <DialogDescription>
            Abre WhatsApp, ve a Dispositivos vinculados y escanea el código
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-6">
          {qrCode ? (
            <img
              src={`data:image/png;base64,${qrCode}`}
              alt="QR Code"
              className="w-64 h-64 rounded-lg border"
            />
          ) : (
            <div className="w-64 h-64 flex items-center justify-center border rounded-lg bg-muted">
              <p className="text-sm text-muted-foreground">QR Code no disponible</p>
            </div>
          )}
          {instance.status === 'connecting' && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={loadQrCode}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Instances() {
  const [instances, setInstances] = useState<Instance[]>([])
  const [loading, setLoading] = useState(true)

  const loadInstances = async () => {
    setLoading(true)
    try {
      const response = await instancesApi.getAll()
      setInstances(response.data || [])
    } catch (error) {
      toast.error('Error al cargar instancias')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInstances()
    const interval = setInterval(loadInstances, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleConnect = async (id: string) => {
    try {
      await instancesApi.connect(id)
      toast.success('Solicitando conexión...')
      loadInstances()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Error al conectar')
    }
  }

  const handleDisconnect = async (id: string) => {
    try {
      await instancesApi.disconnect(id)
      toast.success('Instancia desconectada')
      loadInstances()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Error al desconectar')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta instancia? Esta acción no se puede deshacer.')) {
      return
    }
    try {
      await instancesApi.delete(id)
      toast.success('Instancia eliminada')
      loadInstances()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Error al eliminar')
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'connecting':
        return <Clock className="h-4 w-4 text-yellow-500 animate-pulse" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <Smartphone className="h-4 w-4 text-muted-foreground" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Instancias de WhatsApp</h1>
          <p className="text-muted-foreground">
            Gestiona tus instancias de WhatsApp conectadas a Evolution API
          </p>
        </div>
        <CreateInstanceDialog onCreated={loadInstances} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : instances.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <MessageCircle className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay instancias</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Crea tu primera instancia para comenzar a usar WhatsApp
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {instances.map((instance) => (
            <Card key={instance.id} className="relative">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback name={instance.name} />
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{instance.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {instance.phoneNumber || 'Sin número asociado'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {getStatusIcon(instance.status)}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Estado:</span>
                  <Badge variant={instance.status === 'connected' ? 'default' : 'secondary'}>
                    {instance.status === 'connected' ? 'Conectada' :
                     instance.status === 'connecting' ? 'Conectando' :
                     instance.status === 'created' ? 'Creada' : 'Desconectada'}
                  </Badge>
                </div>

                {instance.profileName && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Perfil:</span>
                    <span className="font-medium">{instance.profileName}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Creada:</span>
                  <span>{formatRelativeTime(new Date(instance.createdAt).getTime())}</span>
                </div>

                <Separator />

                <div className="flex flex-wrap gap-2">
                  {instance.status !== 'connected' && instance.status !== 'connecting' && (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleConnect(instance.id)}
                      className="flex-1"
                    >
                      <Power className="mr-2 h-4 w-4" />
                      Conectar
                    </Button>
                  )}
                  {instance.status === 'connected' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDisconnect(instance.id)}
                      className="flex-1"
                    >
                      <PowerOff className="mr-2 h-4 w-4" />
                      Desconectar
                    </Button>
                  )}
                  {instance.status === 'connecting' && (
                    <QrCodeDialog instance={instance} />
                  )}
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(instance.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default Instances
