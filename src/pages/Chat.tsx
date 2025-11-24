import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MessageCircle, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useNavigate, useParams } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface Message {
  id: string;
  content: string;
  from_user_id: string;
  to_user_id: string;
  created_at: string;
  read: boolean;
}

interface ChatUser {
  id: string;
  name: string;
  avatar_url: string | null;
  email: string;
}

export default function Chat() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { userId } = useParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatUser, setChatUser] = useState<ChatUser | null>(null);
  const [loading, setLoading] = useState(true);

  const markMessagesAsRead = useCallback(async () => {
    if (!user || !userId) return;

    await supabase
      .from('messages')
      .update({ read: true })
      .eq('to_user_id', user.id)
      .eq('from_user_id', userId)
      .eq('read', false);
  }, [user, userId]);

  const fetchChatUser = useCallback(async () => {
    if (!userId) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, avatar_url, email')
      .eq('id', userId)
      .single();

    if (error) {
      toast.error('Failed to load chat user');
      navigate('/home');
    } else {
      setChatUser(data);
    }
  }, [navigate, userId]);

  const fetchMessages = useCallback(async () => {
    if (!user || !userId) return;

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(from_user_id.eq.${user.id},to_user_id.eq.${userId}),and(from_user_id.eq.${userId},to_user_id.eq.${user.id})`)
      .order('created_at', { ascending: true });

    if (error) {
      toast.error('Failed to load messages');
    } else {
      setMessages(data || []);
      markMessagesAsRead();
    }
    setLoading(false);
  }, [markMessagesAsRead, user, userId]);

  const subscribeToMessages = useCallback(() => {
    const channel = supabase
      .channel('messages-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages'
        },
        (payload) => {
          const newMsg = payload.new as Message;
          if (
            (newMsg.from_user_id === userId && newMsg.to_user_id === user?.id) ||
            (newMsg.from_user_id === user?.id && newMsg.to_user_id === userId)
          ) {
            setMessages((prev) => [...prev, newMsg]);
            if (newMsg.from_user_id === userId) {
              markMessagesAsRead();
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [markMessagesAsRead, user?.id, userId]);

  useEffect(() => {
    if (!user || !userId) return;
    fetchChatUser();
    fetchMessages();
    const unsubscribe = subscribeToMessages();
    return () => {
      unsubscribe?.();
    };
  }, [user, userId, fetchChatUser, fetchMessages, subscribeToMessages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !userId) return;

    const roomId = [user.id, userId].sort().join('-');

    const { error } = await supabase.from('messages').insert({
      from_user_id: user.id,
      to_user_id: userId,
      content: newMessage,
      room_id: roomId
    });

    if (error) {
      toast.error('Failed to send message');
    } else {
      setNewMessage('');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!chatUser) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20">
      <div className="border-b bg-background/80 p-4 backdrop-blur-sm">
        <div className="container mx-auto flex max-w-4xl items-center gap-3">
          <Button variant="ghost" onClick={() => navigate('/home')}>
            <X className="h-5 w-5" />
          </Button>
          <Avatar>
            <AvatarImage src={chatUser.avatar_url || undefined} />
            <AvatarFallback>{chatUser.name[0]}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold">{chatUser.name}</h2>
            <p className="text-xs text-muted-foreground">{chatUser.email}</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto flex max-w-4xl flex-1 flex-col p-4">
        <div className="mb-4 flex-1 space-y-4 overflow-y-auto">
          {messages.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">
              <MessageCircle className="mx-auto mb-4 h-12 w-12 opacity-50" />
              <p>No messages yet. Start the conversation!</p>
            </Card>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.from_user_id === user?.id ? 'justify-end' : 'justify-start'
                }`}
              >
                <Card
                  className={`max-w-[70%] p-3 ${
                    message.from_user_id === user?.id
                      ? 'bg-primary text-primary-foreground'
                      : ''
                  }`}
                >
                  <p className="text-sm">{message.content}</p>
                  <p className="mt-1 text-xs opacity-70">
                    {new Date(message.created_at).toLocaleTimeString()}
                  </p>
                </Card>
              </div>
            ))
          )}
        </div>

        <form onSubmit={sendMessage} className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button type="submit" disabled={!newMessage.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
