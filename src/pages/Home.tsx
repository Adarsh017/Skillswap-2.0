import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, LogOut, Bell, MessageSquare, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import logo from '@/assets/skillswap-logo.png';
import { useToast } from '@/hooks/use-toast';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
  user_roles?: { role: string }[];
  teacher_details?: {
    skills: string[];
    charge_per_hour?: number;
    occupation?: string;
    rating: number;
  };
  student_details?: {
    interests: string[];
    occupation?: string;
  };
}

export default function Home() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'teacher' | 'student'>('all');

  const fetchUsers = useCallback(async () => {
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select(`
          *,
          user_roles!user_roles_user_id_fkey(role),
          teacher_details(*),
          student_details(*)
        `)
        .neq('id', user?.id);

      if (error) throw error;

      setUsers((profiles ?? []) as unknown as UserProfile[]);
    } catch (error) {
      const err = error as { message?: string };
      toast({
        title: 'Error loading users',
        description: err.message ?? 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast, user?.id]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSendRequest = async (toUserId: string) => {
    try {
      const { error } = await supabase
        .from('connection_requests')
        .insert({
          from_user_id: user?.id,
          to_user_id: toUserId,
          role_requested: 'both',
          message: 'I would like to connect with you!',
        });

      if (error) throw error;

      // Create notification
      await supabase
        .from('notifications')
        .insert({
          user_id: toUserId,
          type: 'connection_request',
          title: 'New Connection Request',
          message: 'Someone wants to connect with you!',
        });

      toast({
        title: 'Request sent!',
        description: 'Your connection request has been sent.',
      });
    } catch (error) {
      const err = error as { message?: string };
      toast({
        title: 'Error sending request',
        description: err.message ?? 'Unknown error',
        variant: 'destructive',
      });
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.teacher_details?.skills?.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
      u.student_details?.interests?.some(i => i.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesRole =
      filterRole === 'all' ||
      u.user_roles?.some((r) => r.role === filterRole || r.role === 'both');

    return matchesSearch && matchesRole;
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-subtle">
      {/* Header */}
      <header className="glassmorphism sticky top-0 z-50 border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="SkillSwap" className="h-10 w-10" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              SkillSwap
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/notifications')}>
              <Bell className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
              <Calendar className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => navigate('/messages')}>
              <MessageSquare className="h-5 w-5" />
            </Button>
            <Button variant="outline" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Search and Filter */}
        <div className="mb-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search by name, skills, or interests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              variant={filterRole === 'all' ? 'default' : 'outline'}
              onClick={() => setFilterRole('all')}
            >
              All
            </Button>
            <Button
              variant={filterRole === 'teacher' ? 'default' : 'outline'}
              onClick={() => setFilterRole('teacher')}
            >
              Teachers
            </Button>
            <Button
              variant={filterRole === 'student' ? 'default' : 'outline'}
              onClick={() => setFilterRole('student')}
            >
              Students
            </Button>
          </div>
        </div>

        {/* User Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.map((profile) => (
            <Card key={profile.id} className="glassmorphism p-6 shadow-elegant hover:shadow-glow transition-all">
              <div className="flex flex-col h-full">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold">{profile.name}</h3>
                    <p className="text-sm text-muted-foreground">{profile.email}</p>
                  </div>
                  <div className="flex gap-1">
                    {profile.user_roles?.map((roleInfo, index) => (
                      <Badge key={`${roleInfo.role}-${index}`} variant="secondary">
                        {roleInfo.role}
                      </Badge>
                    ))}
                  </div>
                </div>

                {profile.teacher_details && (
                  <div className="mb-4">
                    <h4 className="font-semibold text-sm mb-2">Teaching Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {profile.teacher_details.skills.map((skill, i) => (
                        <Badge key={i} className="bg-primary/10 text-primary">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                    {profile.teacher_details.charge_per_hour && (
                      <p className="text-sm text-muted-foreground mt-2">
                        ${profile.teacher_details.charge_per_hour}/hour
                      </p>
                    )}
                  </div>
                )}

                {profile.student_details && (
                  <div className="mb-4">
                    <h4 className="font-semibold text-sm mb-2">Learning Interests</h4>
                    <div className="flex flex-wrap gap-2">
                      {profile.student_details.interests.map((interest, i) => (
                        <Badge key={i} className="bg-accent/10 text-accent">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-4 flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => handleSendRequest(profile.id)}
                  >
                    Connect
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/profile/${profile.id}`)}
                  >
                    View Profile
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {filteredUsers.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No users found matching your criteria.</p>
          </div>
        )}
      </main>
    </div>
  );
}