import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/enhanced-card";
import { Button } from "@/components/ui/enhanced-button";
import { Input } from "@/components/ui/enhanced-input";
import { 
  Search, 
  Copy, 
  MapPin, 
  Globe, 
  Server, 
  Shield, 
  CheckCircle,
  AlertCircle,
  Loader2,
  Eye
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import techBackground from "@/assets/tech-background.jpg";

interface IPResult {
  ip: string;
  isp: string;
  country: string;
  region: string;
  city: string;
  zip: string;
  timezone: string;
  as: string;
  lat: number;
  lon: number;
  ipType: string;
  threatLevel: string;
  fullAddress?: string;
}

export default function IPLookupTool() {
  const [ipAddress, setIpAddress] = useState("");
  const [result, setResult] = useState<IPResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isShaking, setIsShaking] = useState(false);
  const { toast } = useToast();

  const validateIP = (ip: string): boolean => {
    // IPv4 validation
    const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    // IPv6 validation (simplified)
    const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/;
    
    return ipv4Regex.test(ip) || ipv6Regex.test(ip);
  };

  const getIPType = (ip: string): string => {
    return ip.includes(":") ? "IPv6" : "IPv4";
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: `${label} copied to clipboard`,
        className: "bg-success text-white",
      });
    } catch (err) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const fetchFullAddress = async (lat: number, lon: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://geocode.maps.co/reverse?lat=${lat}&lon=${lon}&format=json`
      );
      const data = await response.json();
      return data.display_name || "Address not available";
    } catch (error) {
      return "Address lookup failed";
    }
  };

  const lookupIP = async () => {
    if (!ipAddress.trim()) {
      setError("Please enter an IP address");
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      return;
    }

    if (!validateIP(ipAddress.trim())) {
      setError("Please enter a valid IPv4 or IPv6 address");
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      return;
    }

    setLoading(true);
    setError("");
    
    // Check cache first
    const cacheKey = `ip_lookup_${ipAddress.trim()}`;
    const cached = localStorage.getItem(cacheKey);
    
    if (cached) {
      try {
        const cachedResult = JSON.parse(cached);
        if (Date.now() - cachedResult.timestamp < 300000) { // 5 minutes cache
          setResult(cachedResult.data);
          setLoading(false);
          toast({
            title: "Results Loaded",
            description: "Retrieved from cache for faster performance",
            className: "bg-success text-white",
          });
          return;
        }
      } catch (e) {
        localStorage.removeItem(cacheKey);
      }
    }

    try {
      // Primary API - Using HTTPS and handling CORS
      let response;
      let data;
      
      try {
        // First try ipapi.co (more reliable CORS support)
        response = await fetch(`https://ipapi.co/${ipAddress.trim()}/json/`);
        data = await response.json();
        
        if (data.error) {
          throw new Error('ipapi.co failed');
        }

        // Convert ipapi.co format to consistent format
        data = {
          query: data.ip,
          isp: data.org || 'Unknown ISP',
          country: data.country_name || 'Unknown',
          regionName: data.region || 'Unknown',
          city: data.city || 'Unknown',
          zip: data.postal || 'Unknown',
          timezone: data.timezone || 'Unknown',
          as: data.asn || 'Unknown AS',
          lat: data.latitude || 0,
          lon: data.longitude || 0,
        };
      } catch (error) {
        // Fallback to alternative API
        try {
          response = await fetch(`https://api.ipify.org?format=json`);
          const ipData = await response.json();
          
          // Use a different service for geolocation
          response = await fetch(`https://freeipapi.com/api/json/${ipAddress.trim()}`);
          data = await response.json();
          
          // Convert freeipapi format
          data = {
            query: ipAddress.trim(),
            isp: data.isp || 'Unknown ISP',
            country: data.countryName || 'Unknown',
            regionName: data.regionName || 'Unknown',
            city: data.cityName || 'Unknown',
            zip: data.zipCode || 'Unknown',
            timezone: data.timeZone || 'Unknown',
            as: data.as || 'Unknown AS',
            lat: data.latitude || 0,
            lon: data.longitude || 0,
          };
        } catch (fallbackError) {
          throw new Error('All APIs failed');
        }
      }

      // Get full address
      const fullAddress = await fetchFullAddress(data.lat, data.lon);

      const ipResult: IPResult = {
        ip: data.query || ipAddress.trim(),
        isp: data.isp || 'Unknown ISP',
        country: data.country || 'Unknown',
        region: data.regionName || data.region || 'Unknown',
        city: data.city || 'Unknown',
        zip: data.zip || 'Unknown',
        timezone: data.timezone || 'Unknown',
        as: data.as || 'Unknown',
        lat: data.lat || 0,
        lon: data.lon || 0,
        ipType: getIPType(ipAddress.trim()),
        threatLevel: 'Low', // Default as requested
        fullAddress,
      };

      setResult(ipResult);
      
      // Cache the result
      localStorage.setItem(cacheKey, JSON.stringify({
        data: ipResult,
        timestamp: Date.now()
      }));

      toast({
        title: "Lookup Complete",
        description: "IP information retrieved successfully",
        className: "bg-success text-white",
      });

    } catch (error) {
      setError("Failed to lookup IP address. Both APIs are currently unavailable.");
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      
      toast({
        title: "Lookup Failed",
        description: "Unable to retrieve IP information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      lookupIP();
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${techBackground})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-background/95 via-background/90 to-background/95" />
      
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-primary-glow via-accent to-primary bg-clip-text text-transparent mb-4">
            Professional IP Lookup Tool
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Advanced geolocation and network analysis with enterprise-grade accuracy and security
          </p>
        </div>

        {/* Search Section */}
        <Card variant="premium" className={`max-w-2xl mx-auto mb-8 animate-fade-in ${isShaking ? "animate-shake" : ""}`}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-6 h-6 text-primary" />
              IP Address Lookup
            </CardTitle>
            <CardDescription>
              Enter any IPv4 or IPv6 address to analyze location, ISP, and network information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <div className="flex-1">
                <Input
                  variant="glass"
                  placeholder="Enter IP address (e.g., 8.8.8.8 or 2001:4860:4860::8888)"
                  value={ipAddress}
                  onChange={(e) => setIpAddress(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={loading}
                  className="text-lg"
                />
              </div>
              <Button
                variant="premium"
                size="lg"
                onClick={lookupIP}
                disabled={loading}
                className="px-8"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Eye className="w-5 h-5 mr-2" />
                    Lookup
                  </>
                )}
              </Button>
            </div>
            
            {error && (
              <div className="flex items-center gap-2 p-4 bg-destructive/20 border border-destructive/30 rounded-lg">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <span className="text-destructive font-medium">{error}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results Section */}
        {result && (
          <div className="space-y-6 animate-fade-in">
            {/* Main IP Information */}
            <Card variant="premium" className="max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-6 h-6 text-primary" />
                  IP Analysis Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    { label: "IP Address", value: result.ip, icon: Globe },
                    { label: "ISP", value: result.isp, icon: Server },
                    { label: "Country", value: result.country, icon: MapPin },
                    { label: "Region", value: result.region, icon: MapPin },
                    { label: "City", value: result.city, icon: MapPin },
                    { label: "ZIP Code", value: result.zip, icon: MapPin },
                    { label: "Timezone", value: result.timezone, icon: Globe },
                    { label: "AS Number", value: result.as, icon: Server },
                    { label: "Location", value: `${result.city}, ${result.region}, ${result.country} (${result.lat}, ${result.lon})`, icon: MapPin },
                    { label: "IP Type", value: result.ipType, icon: Globe },
                    { label: "Threat Level", value: result.threatLevel, icon: Shield },
                  ].map(({ label, value, icon: Icon }) => (
                    <div key={label} className="glass-card p-4 rounded-lg transition-premium hover:shadow-glow">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Icon className="w-5 h-5 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">{label}</p>
                            <p className="font-semibold text-foreground">{value}</p>
                          </div>
                        </div>
                        <Button
                          variant="copy"
                          size="sm"
                          onClick={() => copyToClipboard(value, label)}
                          className="ml-2"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Full Address Section */}
            {result.fullAddress && (
              <Card variant="glass" className="max-w-4xl mx-auto">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-6 h-6 text-primary" />
                    Full Address Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="glass-card p-4 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Complete Address</p>
                        <p className="text-foreground leading-relaxed">{result.fullAddress}</p>
                      </div>
                      <Button
                        variant="copy"
                        size="sm"
                        onClick={() => copyToClipboard(result.fullAddress!, "Full Address")}
                        className="ml-4 shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Footer */}
        <footer className="mt-16 text-center space-y-4 animate-fade-in">
          <div className="glass-card p-6 rounded-xl max-w-4xl mx-auto">
            <div className="space-y-3">
              <h3 className="text-2xl font-bold bg-gradient-to-r from-primary-glow to-accent bg-clip-text text-transparent">
                Cpa Team Work | Sk. Moen
              </h3>
              <p className="text-muted-foreground italic">
                Advanced IP geolocation and network information with professional-grade accuracy
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-muted-foreground">
                <span>© 2025 IP Lookup Tool | All rights reserved</span>
                <span className="hidden sm:inline">•</span>
                <a 
                  href="https://wa.me/+8801816885870" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:text-primary-glow transition-premium font-medium"
                >
                  Contact: +8801816885870
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}