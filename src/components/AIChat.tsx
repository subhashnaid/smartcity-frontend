import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, Send, X, Minimize2, MessageCircle, BotMessageSquareIcon } from 'lucide-react';
interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

const AIChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hello! I\'m your Smart City AI assistant. I can help you with device monitoring, analytics, alerts, and system management. How can I assist you today?',
      sender: 'ai',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputMessage,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);

    // Simulate AI response
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: getAIResponse(inputMessage),
        sender: 'ai',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiResponse]);
    }, 1000);

    setInputMessage('');
  };

  const getAIResponse = (userInput: string): string => {
    const input = userInput.toLowerCase();
    
    if (input.includes('alert') || input.includes('notification')) {
      return 'I can see you have 3 active alerts: 1 critical water level in Tank C (23% remaining), 1 drainage blockage in Zone B, and 1 parking zone at full capacity. Would you like me to provide detailed information about any of these?';
    }
    
    if (input.includes('water') || input.includes('tank')) {
      return 'Your water tank system shows: Tank A at 85%, Tank B at 67%, Tank C at 23% (critical), and Tank D at 92%. Tank C needs immediate attention. Shall I generate a maintenance report?';
    }
    
    if (input.includes('parking')) {
      return 'Current parking status: Zone A has 61 spots available, Zone B is nearly full with only 15 spots, Zone C has 66 spots available, and Zone D is completely full. Peak hours are typically 9AM-5PM for business districts.';
    }
    
    if (input.includes('drainage')) {
      return 'Drainage monitoring shows 1 blocked drain in the business district. Flow rates are normal in other areas. The blocked drain was last cleared 3 days ago and may need maintenance.';
    }
    
    if (input.includes('bin') || input.includes('waste')) {
      return 'Smart bin status: 2 bins are full and scheduled for collection, 3 bins are at half capacity, and 8 bins have normal fill levels. Collection routes are optimized for maximum efficiency.';
    }
    
    if (input.includes('analytics') || input.includes('report')) {
      return 'I can generate analytics for device performance, usage patterns, efficiency metrics, and predictive maintenance schedules. Which specific analytics would you like me to create?';
    }
    
    if (input.includes('help') || input.includes('what can you do')) {
      return 'I can help with: 🔹 Real-time device monitoring 🔹 Alert management 🔹 Analytics and reporting 🔹 System troubleshooting 🔹 Maintenance scheduling 🔹 Data insights 🔹 Performance optimization. Just ask me about any Smart City system!';
    }

    return 'I understand you\'re asking about the Smart City system. I can provide information about water tanks, parking zones, drainage monitoring, smart bins, alerts, and analytics. Could you be more specific about what you\'d like to know?';
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-16 w-16 rounded-full bg-gradient-primary hover:bg-gradient-primary/90 shadow-lg glow-primary z-50 p-0 flex items-center justify-center"
      >
        <BotMessageSquareIcon  className="!h-7 !w-7" />
      </Button>
    );
  }

  return (
    <Card className={`fixed bottom-6 right-6 w-80 glass shadow-xl z-50 transition-all duration-300 ${
      isMinimized ? 'h-14' : 'h-96'
    }`}>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2 app-body-text">
            <div className="w-8 h-8 bg-gradient-primary rounded-full flex items-center justify-center">
              <BotMessageSquareIcon  className="w-5 h-5 text-white" />
            </div>
            <span>Smart City AI</span>
          </CardTitle>
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMinimized(!isMinimized)}
              className="h-6 w-6"
            >
              <Minimize2 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              className="h-6 w-6"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {!isMinimized && (
        <>
          <CardContent className="p-4 pt-0 h-64">
            <ScrollArea className="h-full pr-4">
              <div className="space-y-3">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-lg text-sm ${
                        message.sender === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      {message.text}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>

          <div className="p-4 pt-0">
            <div className="flex space-x-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about your Smart City..."
                className="flex-1"
              />
              <Button onClick={handleSendMessage} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
};

export default AIChat;