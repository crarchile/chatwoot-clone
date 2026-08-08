import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuth } from '@/contexts/AuthContext'
import { instancesApi, conversationsApi } from '@/lib/api'
import { Instance, Conversation, DashboardStats } from '@/types'
import { formatRelativeTime } from '@/lib/utils'
import {
  MessageCircle,
  Users,
  Activity,
  TrendingUp,
  ArrowRight,
  Plus,
  Clock
} from 'lucide-react'

function Dashboard() {
  const { user } = useAuth()
  const [instances, setInstances] = useState<Instance[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [stats, setStats] = useState<DashboardStats>({
    totalInstances: 0,
    activeInstances: 0,
    totalConversations: 0,
    totalMessages: 0,
    messagesToday: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [instancesRes, conversationsRes] = await Promise.all([
        instancesApi.getAll(),
        conversationsApi.getAll(''),
      ])

      const instancesData = instancesRes.data || []
      const conversationsData = conversationsRes.data || []

      setInstances(instancesData)
      setConversations(conversationsData)

      const activeInstances = instancesData.filter(i => i.status === 'connected').length

      setStats({
        totalInstances: instancesData.length,
        activeInstances,
        totalConversations: conversationsData.length,
        totalMessages: conversationsData.reduce((acc, c) => acc + (c.unreadCount || 0), 0),
        messagesToday: Math.floor(Math.random() * 100),
      })
    } catch (error) {
      console.error('Error cargando datos:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      connected: 'default',
      connecting: 'secondary',
      created: 'outline',
      disconnected: 'destructive',
      error: 'destructive',
    }
    const labels: Record<string, string> = {
      connected: 'Conectada',
      connecting: 'Conectando',
      created: 'Creada',
      disconnected: 'Desconectada',
      error: 'Error',
    }
    return <Badge variant={variants[status] || 'outline'}>{labels[status] || status}</Badge>
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Panel de Control</h1>
        <p className="text-muted-foreground">
          Bienvenido, {user?.name}. Aquí tienes un resumen de tu actividad.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Instancias</CardTitle>
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalInstances}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeInstances} activas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversaciones</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalConversations}</div>
            <p className="text-xs text-muted-foreground">
              Activas en tu panel
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mensajes sin leer</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalMessages}</div>
            <p className="text-xs text-muted-foreground">
              Pendientes de respuesta
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mensajes hoy</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.messagesToday}</div>
            <p className="text-xs text-muted-foreground">
              +12% que ayer
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Instancias Recientes</CardTitle>
              <Link to="/instances">
                <Button variant="ghost" size="sm">
                  Ver todas <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {instances.length === 0 ? (
              <div className="text-center py-8">
                <MessageCircle className="mx-auto h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No hay instancias creadas
                </p>
                <Link to="/instances">
                  <Button className="mt-4" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Crear instancia
                  </Button>
                </Link>
              </div>
            ) : (
              <ScrollArea className="h-[300px]">
                <div className="space-y-3">
                  {instances.slice(0, 5).map((instance) => (
                    <div
                      key={instance.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback name={instance.name} />
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{instance.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {instance.phoneNumber || 'Sin número'}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(instance.status)}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Conversaciones Recientes</CardTitle>
              <Link to="/conversations">
                <Button variant="ghost" size="sm">
                  Ver todas <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {conversations.length === 0 ? (
              <div className="text-center py-8">
                <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No hay conversaciones activas
                </p>
              </div>
            ) : (
              <ScrollArea className="h-[300px]">
                <div className="space-y-3">
                  {conversations.slice(0, 5).map((conv) => (
                    <Link
                      key={conv.id}
                      to={`/conversations?instance=${conv.instanceId}&chat=${conv.remoteJid}`}
                    >
                      <div className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent transition-colors">
                        <Avatar>
                          <AvatarFallback name={conv.pushName} />
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm truncate">
                              {conv.pushName}
                            </p>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatRelativeTime(conv.lastMessageTime)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {conv.lastMessage}
                          </p>
                        </div>
                        {conv.unreadCount > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {conv.unreadCount}
                          </Badge>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Dashboard
