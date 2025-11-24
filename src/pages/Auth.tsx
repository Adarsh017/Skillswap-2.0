import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { AppRole, GenderType } from '@/types';
import logo from '@/assets/skillswap-logo.png';
import { Loader2 } from 'lucide-react';

export default function Auth() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);

  // Signup form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState<GenderType>('prefer_not_to_say');
  const [role, setRole] = useState<AppRole>('student');
  
  // Teacher fields
  const [skills, setSkills] = useState<string>('');
  const [chargePerHour, setChargePerHour] = useState('');
  const [teacherOccupation, setTeacherOccupation] = useState('');
  
  // Student fields
  const [interests, setInterests] = useState<string>('');
  const [studentOccupation, setStudentOccupation] = useState('');

  const ensurePostAuthSetup = async (userId: string) => {
    // Ensure role exists (ignore if already set)
    await supabase
      .from('user_roles')
      .upsert({ user_id: userId, role }, { onConflict: 'user_id,role', ignoreDuplicates: true });

    // Insert teacher details if applicable (id unique per user)
    if (role === 'teacher' || role === 'both') {
      const skillsArray = skills.split(',').map(s => s.trim()).filter(Boolean);
      await supabase
        .from('teacher_details')
        .upsert(
          {
            user_id: userId,
            skills: skillsArray,
            charge_per_hour: chargePerHour ? parseFloat(chargePerHour) : null,
            occupation: teacherOccupation || null,
          },
          { onConflict: 'user_id' }
        );
    }

    // Insert student details if applicable (id unique per user)
    if (role === 'student' || role === 'both') {
      const interestsArray = interests.split(',').map(i => i.trim()).filter(Boolean);
      await supabase
        .from('student_details')
        .upsert(
          {
            user_id: userId,
            interests: interestsArray,
            occupation: studentOccupation || null,
          },
          { onConflict: 'user_id' }
        );
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        const msg = error.message?.toLowerCase() ?? "";
        if (msg.includes("failed to fetch") || msg.includes("network")) {
          throw new Error(
            "Cannot reach Supabase. Check your internet connection and verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.",
          );
        }
        throw error;
      }

      toast({
        title: 'Welcome back!',
        description: 'You have successfully logged in.',
      });
      // Ensure profile scaffolding exists now that we have a session
      if (data.user) {
        await ensurePostAuthSetup(data.user.id);
      }
      navigate('/home');
    } catch (error) {
      const err = error as { message?: string };
      toast({
        title: 'Login failed',
        description: err.message ?? 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: 'Passwords do not match',
        description: 'Please make sure your passwords match.',
        variant: 'destructive',
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: 'Password too short',
        description: 'Password must be at least 6 characters long.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            gender,
          },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (authError) throw authError;

      if (authData.session?.user) {
        // Session exists (email confirmation disabled); safe to write user-owned rows
        await ensurePostAuthSetup(authData.session.user.id);
        toast({ title: 'Account created successfully!', description: 'Welcome to SkillSwap!' });
        navigate('/home');
      } else {
        // Email confirmation is enabled: no session yet; skip DB writes to avoid RLS
        toast({
          title: 'Check your email',
          description: 'We sent a confirmation link. Verify to finish signup, then log in.',
        });
      }
    } catch (error) {
      const err = error as { message?: string };
      toast({
        title: 'Signup failed',
        description: err.message ?? 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-primary flex items-center justify-center p-4">
      <Card className="w-full max-w-md glassmorphism shadow-elegant p-8">
        <div className="flex flex-col items-center mb-8">
          <img src={logo} alt="SkillSwap Logo" className="h-20 w-20 mb-4" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            SkillSwap
          </h1>
          <p className="text-muted-foreground text-center mt-2">
            Learn. Teach. Grow Together.
          </p>
        </div>

        <Tabs value={isLogin ? 'login' : 'signup'} onValueChange={(v) => setIsLogin(v === 'login')}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your.email@example.com"
                />
              </div>
              <div>
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Login
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <Label htmlFor="signup-name">Full Name</Label>
                <Input
                  id="signup-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="John Doe"
                />
              </div>
              <div>
                <Label htmlFor="signup-email">Email</Label>
                <Input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your.email@example.com"
                />
              </div>
              <div>
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  minLength={6}
                />
              </div>
              <div>
                <Label htmlFor="confirm-password">Confirm Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                />
              </div>
              <div>
                <Label htmlFor="gender">Gender</Label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderType)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <Label htmlFor="role">I want to</Label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as AppRole)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="student">Learn (Student)</option>
                  <option value="teacher">Teach (Teacher)</option>
                  <option value="both">Both</option>
                </select>
              </div>

              {(role === 'teacher' || role === 'both') && (
                <>
                  <div>
                    <Label htmlFor="skills">Skills (comma-separated)</Label>
                    <Input
                      id="skills"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="JavaScript, Python, Design"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="charge">Charge per Hour ($)</Label>
                    <Input
                      id="charge"
                      type="number"
                      step="0.01"
                      value={chargePerHour}
                      onChange={(e) => setChargePerHour(e.target.value)}
                      placeholder="25.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="teacher-occupation">Current Occupation</Label>
                    <Input
                      id="teacher-occupation"
                      value={teacherOccupation}
                      onChange={(e) => setTeacherOccupation(e.target.value)}
                      placeholder="Software Engineer"
                    />
                  </div>
                </>
              )}

              {(role === 'student' || role === 'both') && (
                <>
                  <div>
                    <Label htmlFor="interests">Interests (comma-separated)</Label>
                    <Input
                      id="interests"
                      value={interests}
                      onChange={(e) => setInterests(e.target.value)}
                      placeholder="Web Development, AI, Music"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="student-occupation">Current Occupation</Label>
                    <Input
                      id="student-occupation"
                      value={studentOccupation}
                      onChange={(e) => setStudentOccupation(e.target.value)}
                      placeholder="College Student"
                    />
                  </div>
                </>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Account
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}