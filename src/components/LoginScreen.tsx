import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/enhanced-card";
import { Button } from "@/components/ui/enhanced-button";
import { Input } from "@/components/ui/enhanced-input";
import { Eye, EyeOff, Lock, User, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface LoginScreenProps {
  onLogin: () => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimeLeft, setLockTimeLeft] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const { toast } = useToast();

  const CORRECT_USERNAME = "sk moen gg";
  const CORRECT_PASSWORD = "cpa team work";
  const MAX_ATTEMPTS = 3;
  const LOCK_DURATION = 30; // 30 seconds

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isLocked && lockTimeLeft > 0) {
      timer = setTimeout(() => {
        setLockTimeLeft(lockTimeLeft - 1);
      }, 1000);
    } else if (lockTimeLeft === 0 && isLocked) {
      setIsLocked(false);
      setAttempts(0);
      toast({
        title: "Access Restored",
        description: "You can now try logging in again.",
        className: "bg-success text-white",
      });
    }
    return () => clearTimeout(timer);
  }, [isLocked, lockTimeLeft, toast]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLocked) {
      toast({
        title: "Account Locked",
        description: `Please wait ${lockTimeLeft} seconds before trying again.`,
        variant: "destructive",
      });
      return;
    }

    if (username.toLowerCase() === CORRECT_USERNAME.toLowerCase() && password === CORRECT_PASSWORD) {
      toast({
        title: "Login Successful",
        description: "Welcome to the IP Lookup Tool!",
        className: "bg-success text-white",
      });
      onLogin();
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      
      // Trigger shake animation
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);

      if (newAttempts >= MAX_ATTEMPTS) {
        setIsLocked(true);
        setLockTimeLeft(LOCK_DURATION);
        toast({
          title: "Account Locked",
          description: `Too many failed attempts. Locked for ${LOCK_DURATION} seconds.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Invalid Credentials",
          description: `Incorrect username or password. ${MAX_ATTEMPTS - newAttempts} attempts remaining.`,
          variant: "destructive",
        });
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-secondary/20 animate-pulse-glow" />
      
      <Card 
        variant="premium" 
        className={`w-full max-w-md animate-fade-in ${isShaking ? "animate-shake" : ""}`}
      >
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center glow-primary">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary-glow to-accent bg-clip-text text-transparent">
              Secure Access
            </CardTitle>
            <CardDescription className="text-muted-foreground mt-2">
              Professional IP Lookup & Analysis Tool
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Username Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  variant="glass"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10"
                  disabled={isLocked}
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  variant="glass"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  disabled={isLocked}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-premium"
                  disabled={isLocked}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Login Status */}
            {isLocked && (
              <div className="text-center p-3 bg-destructive/20 rounded-lg border border-destructive/30">
                <p className="text-sm text-destructive font-medium">
                  Account locked for {lockTimeLeft} seconds
                </p>
              </div>
            )}

            {attempts > 0 && !isLocked && (
              <div className="text-center p-3 bg-warning/20 rounded-lg border border-warning/30">
                <p className="text-sm text-warning font-medium">
                  {MAX_ATTEMPTS - attempts} attempts remaining
                </p>
              </div>
            )}

            {/* Login Button */}
            <Button
              variant="hero"
              size="xl"
              type="submit"
              className="w-full"
              disabled={isLocked || !username || !password}
            >
              {isLocked ? `Locked (${lockTimeLeft}s)` : "Secure Login"}
            </Button>
          </form>

          <div className="text-center text-xs text-muted-foreground">
            <p>Authorized personnel only</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
