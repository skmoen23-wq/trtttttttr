import { useState, useEffect } from "react";
import LoginScreen from "@/components/LoginScreen";
import IPLookupTool from "@/components/IPLookupTool";

const Index = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check for saved authentication state
  useEffect(() => {
    const savedAuth = localStorage.getItem("ip_tool_auth");
    if (savedAuth === "true") {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
    localStorage.setItem("ip_tool_auth", "true");
  };

  if (!isAuthenticated) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return <IPLookupTool />;
};

export default Index;
