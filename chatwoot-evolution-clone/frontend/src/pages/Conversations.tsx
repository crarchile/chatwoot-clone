import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { conversationsApi, instancesApi, contactsApi } from '@/lib/api'
import { Conversation, Message, Contact } from '@/types'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { formatTime, cn } from '@/lib/utils'
import { Send, Search, MessageCircle } from 'lucide-react'

function Conversations() {
  const [searchParams] = useSearchParams()
  const initialInstanceId = searchParams.get('instance') || ''
  const initialChatId = searchParams.get('chat') || ''

  const [selectedInstanceId, setSelectedInstanceId] = useState(initialInstanceId)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [activeTab, setActiveTab] = useState('conversations')

  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selectedInstanceId) {
      loadInstances()
    }
  }, [])

  useEffect(() => {
    if (selectedInstanceId) {
      loadConversations()
      loadContacts()
    }
  }, [selectedInstanceId])

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.remoteJid)
    }
  }, [selectedConversation])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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

  const loadConversations = async () => {
    if (!selectedInstanceId) return
    setLoading(true)
    try {
      const response = await conversationsApi.getAll(selectedInstanceId)
      setConversations(response.data || [])
      
      if (initialChatId && response.data) {
        const found = response.data.find(c => c.remoteJid === initialChatId)
        if (found) {
          setSelectedConversation(found)
        }
      }
    } catch (error) {
      console.error('Error cargando conversaciones:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMessages = async (remoteJid: string) => {
    if (!selectedInstanceId) return
    try {
      const response = await conversationsApi.getMessages(selectedInstanceId, remoteJid)
      setMessages(response.data || [])
    } catch (error) {
      console.error('Error cargando mensajes:', error)
    }
  }

  const loadContacts = async () => {
    if (!selectedInstanceId) return
    try {
      const response = await contactsApi.getAll(selectedInstanceId, searchQuery || undefined)
      setContacts(response.data || [])
    } catch (error) {
      console.error('Error cargando contactos:', error)
    }
  }

  useEffect(() => {
    if (activeTab === 'contacts') {
      loadContacts()
    }
  }, [activeTab, searchQuery])

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !selectedInstanceId) return
    
    setSending(true)
    try {
      const response = await conversationsApi.sendMessage(
        selectedInstanceId,
        selectedConversation.remoteJid,
        newMessage.trim()
      )
      if (response.data) {
        setMessages(prev => [...prev, response.data!])
        setNewMessage('')
        loadConversations()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Error al enviar mensaje')
    } finally {
      setSending(false)
    }
  }

  const startChat = (contact: Contact) => {
    const existing = conversations.find(c => c.remoteJid === contact.remoteJid)
    if (existing) {
      setSelectedConversation(existing)
    } else {
      setSelectedConversation({
        id: contact.remoteJid,
        remoteJid: contact.remoteJid,
        pushName: contact.pushName,
        profilePicture: contact.profilePicture,
        lastMessage: '',
        lastMessageTime: Date.now(),
        unreadCount: 0,
        status: 'opened',
        instanceId: contact.instanceId,
      })
    }
    setActiveTab('conversations')
  }

  const filteredConversations = conversations.filter(c =>
    c.pushName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredContacts = contacts.filter(c =>
    c.pushName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex h-[calc(100vh-8rem)]">
      <div className="w-80 border-r flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold mb-3">Conversaciones</h2>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="mx-4 mt-2">
            <TabsTrigger value="conversations" className="flex-1">
              Chats
            </TabsTrigger>
            <TabsTrigger value="contacts" className="flex-1">
              Contactos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="conversations" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <p className="text-sm text-muted-foreground">
                    No hay conversaciones
                  </p>
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {filteredConversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv)}
                      className={cn(
                        "w-full flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors text-left",
                        selectedConversation?.id === conv.id && 'bg-accent'
                      )}
                    >
                      <Avatar>
                        <AvatarFallback name={conv.pushName} />
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm truncate">{conv.pushName}</p>
                          <span className="text-xs text-muted-foreground">
                            {formatTime(conv.lastMessageTime)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {conv.lastMessage || 'Sin mensajes'}
                        </p>
                      </div>
                      {conv.unreadCount > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="contacts" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full">
              {filteredContacts.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <p className="text-sm text-muted-foreground">
                    No hay contactos
                  </p>
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {filteredContacts.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => startChat(contact)}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors text-left"
                    >
                      <Avatar>
                        <AvatarFallback name={contact.pushName} />
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{contact.pushName}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {contact.phoneNumber || contact.remoteJid}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            <div className="p-4 border-b flex items-center gap-3">
              <Avatar>
                <AvatarFallback name={selectedConversation.pushName} />
              </Avatar>
              <div>
                <h3 className="font-medium">{selectedConversation.pushName}</h3>
                <p className="text-sm text-muted-foreground">
                  {selectedConversation.remoteJid}
                </p>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex',
                      msg.fromMe ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[70%] rounded-lg px-4 py-2 text-sm',
                        msg.fromMe
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      )}
                    >
                      <p>{msg.message}</p>
                      <p
                        className={cn(
                          'text-xs mt-1',
                          msg.fromMe ? 'text-primary-foreground/70' : 'text-muted-foreground'
                        )}
                      >
                        {formatTime(msg.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            <div className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Escribe un mensaje..."
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                  disabled={sending}
                />
                <Button
                  onClick={sendMessage}
                  disabled={sending || !newMessage.trim()}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-2 text-sm text-muted-foreground">
                Selecciona una conversación para ver los mensajes
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Conversations
