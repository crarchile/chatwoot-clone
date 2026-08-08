import { useState, useEffect } from 'react'
import { contactsApi, instancesApi } from '@/lib/api'
import { Contact } from '@/types'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { toast } from 'sonner'
import { Search, User, Phone } from 'lucide-react'

function Contacts() {
  const [selectedInstanceId, setSelectedInstanceId] = useState('')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadInstances()
  }, [])

  useEffect(() => {
    if (selectedInstanceId) {
      loadContacts()
    }
  }, [selectedInstanceId])

  const loadInstances = async () => {
    try {
      const response = await instancesApi.getAll()
      const instancesData = response.data || []
      if (instancesData.length > 0) {
        setSelectedInstanceId(instancesData[0].id)
      }
    } catch (error) {
      toast.error('Error al cargar instancias')
    }
  }

  const loadContacts = async () => {
    if (!selectedInstanceId) return
    setLoading(true)
    try {
      const response = await contactsApi.getAll(selectedInstanceId, searchQuery || undefined)
      setContacts(response.data || [])
    } catch (error) {
      console.error('Error cargando contactos:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (searchQuery) {
      loadContacts()
    }
  }, [searchQuery])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Contactos</h1>
        <p className="text-muted-foreground">
          Gestiona los contactos de tus instancias de WhatsApp
        </p>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar contactos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : contacts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <User className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay contactos</h3>
            <p className="text-sm text-muted-foreground">
              Los contactos aparecerán aquí cuando tus instancias reciban mensajes
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {contacts.map((contact) => (
            <Card key={contact.id}>
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback name={contact.pushName} />
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{contact.pushName}</h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {contact.remoteJid}
                    </p>
                    {contact.phoneNumber && (
                      <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {contact.phoneNumber}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default Contacts
