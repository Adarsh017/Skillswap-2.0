import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Calendar as CalendarIcon, Clock, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface ScheduledClass {
  id: string;
  scheduled_at: string;
  duration_minutes: number;
  skill: string;
  status: string;
  teacher_id: string;
  student_id: string;
  meeting_link?: string;
  notes?: string;
  teacher?: {
    name: string;
    email: string;
  };
  student?: {
    name: string;
    email: string;
  };
}

export default function Dashboard() {
  const { user } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ScheduledClass[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClasses = useCallback(async () => {
    if (!userId) return;

    const { data, error } = await supabase
      .from('scheduled_classes')
      .select(`
        *,
        teacher:profiles!scheduled_classes_teacher_id_fkey(name, email),
        student:profiles!scheduled_classes_student_id_fkey(name, email)
      `)
      .or(`teacher_id.eq.${userId},student_id.eq.${userId}`)
      .order('scheduled_at', { ascending: true });

    if (error) {
      toast.error('Failed to load classes');
    } else {
      setClasses((data as ScheduledClass[]) || []);
    }
    setLoading(false);
  }, [userId]);

  const subscribeToClasses = useCallback(() => {
    const channel = supabase
      .channel('classes-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'scheduled_classes'
        },
        () => {
          fetchClasses();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchClasses]);

  useEffect(() => {
    if (!userId) return;
    fetchClasses();
    const unsubscribe = subscribeToClasses();
    return () => {
      unsubscribe?.();
    };
  }, [userId, fetchClasses, subscribeToClasses]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'completed':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'cancelled':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      default:
        return 'bg-muted';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const upcomingClasses = classes.filter((c) => {
    const classDate = new Date(c.scheduled_at);
    return classDate > new Date() && c.status === 'scheduled';
  });

  const pastClasses = classes.filter((c) => {
    const classDate = new Date(c.scheduled_at);
    return classDate <= new Date() || c.status !== 'scheduled';
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20 p-4">
      <div className="container mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => navigate('/home')}>
              <X className="h-5 w-5" />
            </Button>
            <CalendarIcon className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">My Schedule</h1>
          </div>
        </div>

        {/* Upcoming Classes */}
        <div className="mb-8">
          <h2 className="mb-4 text-2xl font-semibold">Upcoming Classes</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {upcomingClasses.length === 0 ? (
              <Card className="col-span-2 p-8 text-center text-muted-foreground">
                <CalendarIcon className="mx-auto mb-4 h-12 w-12 opacity-50" />
                <p>No upcoming classes scheduled</p>
              </Card>
            ) : (
              upcomingClasses.map((classItem) => (
                <Card key={classItem.id} className="p-4 shadow-lg transition-all hover:shadow-xl">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="mb-2 flex items-center gap-2">
                        <h3 className="text-lg font-semibold">{classItem.skill}</h3>
                        <Badge className={getStatusColor(classItem.status)}>
                          {classItem.status}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4" />
                          <span>{formatDate(classItem.scheduled_at)}</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          <span>{classItem.duration_minutes} minutes</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <span>
                            {classItem.teacher_id === user?.id
                              ? `Student: ${classItem.student?.name}`
                              : `Teacher: ${classItem.teacher?.name}`}
                          </span>
                        </div>
                      </div>

                      {classItem.meeting_link && (
                        <Button
                          className="mt-4"
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(classItem.meeting_link, '_blank')}
                        >
                          Join Meeting
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Past Classes */}
        {pastClasses.length > 0 && (
          <div>
            <h2 className="mb-4 text-2xl font-semibold">Past Classes</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {pastClasses.map((classItem) => (
                <Card key={classItem.id} className="p-4 opacity-70">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="mb-2 flex items-center gap-2">
                        <h3 className="text-lg font-semibold">{classItem.skill}</h3>
                        <Badge className={getStatusColor(classItem.status)}>
                          {classItem.status}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4" />
                          <span>{formatDate(classItem.scheduled_at)}</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <span>
                            {classItem.teacher_id === user?.id
                              ? `Student: ${classItem.student?.name}`
                              : `Teacher: ${classItem.teacher?.name}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
