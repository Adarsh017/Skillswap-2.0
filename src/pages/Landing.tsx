import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import logo from '@/assets/skillswap-logo.png';
import { BookOpen, Users, Zap, ArrowRight } from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen gradient-primary">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="flex flex-col items-center text-center space-y-8">
          <img src={logo} alt="SkillSwap Logo" className="h-32 w-32 animate-fade-in shadow-glow" />
          
          <h1 className="text-6xl font-bold text-white animate-fade-in">
            SkillSwap
          </h1>
          
          <p className="text-2xl text-white/90 max-w-2xl animate-fade-in">
            Learn. Teach. Grow Together.
          </p>
          
          <p className="text-lg text-white/80 max-w-3xl animate-fade-in">
            Connect with passionate teachers and eager learners. Share your expertise,
            discover new skills, and build meaningful connections in our global learning community.
          </p>

          <div className="flex gap-4 mt-8 animate-fade-in">
            <Button
              size="lg"
              onClick={() => navigate('/auth')}
              className="text-lg px-8 shadow-elegant hover:shadow-glow transition-all"
            >
              Get Started
              <ArrowRight className="ml-2" />
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-32">
          <div className="glassmorphism p-8 rounded-2xl shadow-elegant hover:shadow-glow transition-all animate-fade-in">
            <BookOpen className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-2xl font-bold text-foreground mb-3">Learn Anything</h3>
            <p className="text-muted-foreground">
              Find expert teachers for any skill you want to master. From programming to
              painting, we've got you covered.
            </p>
          </div>

          <div className="glassmorphism p-8 rounded-2xl shadow-elegant hover:shadow-glow transition-all animate-fade-in">
            <Users className="h-12 w-12 text-accent mb-4" />
            <h3 className="text-2xl font-bold text-foreground mb-3">Teach & Earn</h3>
            <p className="text-muted-foreground">
              Share your knowledge and earn while helping others grow. Set your own rates
              and schedule.
            </p>
          </div>

          <div className="glassmorphism p-8 rounded-2xl shadow-elegant hover:shadow-glow transition-all animate-fade-in">
            <Zap className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-2xl font-bold text-foreground mb-3">Real-Time Connection</h3>
            <p className="text-muted-foreground">
              Chat instantly, schedule classes, and get notifications. Everything you need
              in one place.
            </p>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-32 text-center animate-fade-in">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Start Your Journey?
          </h2>
          <p className="text-xl text-white/80 mb-8">
            Join thousands of learners and teachers already on SkillSwap
          </p>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => navigate('/auth')}
            className="text-lg px-8 shadow-elegant"
          >
            Join Now - It's Free!
          </Button>
        </div>
      </div>
    </div>
  );
}