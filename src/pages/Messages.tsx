import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MessageCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

interface Conversation {
  userId: string;
  userName: string;
  userAvatar: string | null;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export default function Messages() {
  const { user } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    if (!userId) return;

    try {
      // Get all messages involving the user
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*')
        .or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by conversation partner
      const conversationMap = new Map<string, Conversation>();

      for (const msg of messages || []) {
        const partnerId = msg.from_user_id === userId ? msg.to_user_id : msg.from_user_id;
        
        if (!conversationMap.has(partnerId)) {
          // Fetch partner profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('name, avatar_url')
            .eq('id', partnerId)
            .single();

          // Count unread messages from this partner
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('from_user_id', partnerId)
            .eq('to_user_id', userId)
            .eq('read', false);

          conversationMap.set(partnerId, {
            userId: partnerId,
            userName: profile?.name || 'Unknown',
            userAvatar: profile?.avatar_url || null,
            lastMessage: msg.content,
            lastMessageTime: msg.created_at,
            unreadCount: count || 0
          });
        }
      }

      setConversations(Array.from(conversationMap.values()));
    } catch (error) {
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const subscribeToMessages = useCallback(() => {
    const channel = supabase
      .channel('messages-list-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages'
        },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchConversations]);

  useEffect(() => {
    if (!userId) return;
    fetchConversations();
    const unsubscribe = subscribeToMessages();
    return () => {
      unsubscribe?.();
    };
  }, [userId, fetchConversations, subscribeToMessages]);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) {
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20 p-4">
      <div className="container mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate('/home')}>
            <X className="h-5 w-5" />
          </Button>
          <MessageCircle className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Messages</h1>
        </div>

        <div className="space-y-2">
          {conversations.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">
              <MessageCircle className="mx-auto mb-4 h-12 w-12 opacity-50" />
              <p>No conversations yet</p>
              <p className="mt-2 text-sm">Connect with teachers or students to start chatting!</p>
            </Card>
          ) : (
            conversations.map((conversation) => (
              <Card
                key={conversation.userId}
                className="cursor-pointer p-4 transition-all hover:shadow-lg"
                onClick={() => navigate(`/chat/${conversation.userId}`)}
              >
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={conversation.userAvatar || undefined} />
                    <AvatarFallback>{conversation.userName[0]}</AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{conversation.userName}</h3>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(conversation.lastMessageTime)}
                      </span>
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {conversation.lastMessage}
                    </p>
                  </div>
                  
                  {conversation.unreadCount > 0 && (
                    <Badge variant="default" className="ml-auto">
                      {conversation.unreadCount}
                    </Badge>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
