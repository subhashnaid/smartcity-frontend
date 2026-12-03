import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { 
  Settings as SettingsIcon, 
  Bell, 
  Shield, 
  Database, 
  Wifi, 
  Monitor,
  Save,
  RefreshCcw,
  AlertTriangle
} from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';

const Settings = () => {
  const [settings, setSettings] = useState({
    // General Settings
    cityName: 'Smart City Metro',
    timezone: 'Asia/Kolkata',
    dataRetention: '12',
    autoBackup: true,
    
    // Notification Settings
    emailNotifications: true,
    smsAlerts: true,
    pushNotifications: true,
    criticalAlerts: true,
    maintenanceReminders: true,
    
    // System Settings
    dataRefreshRate: '30',
    loraFrequency: '868',
    maxDevicesPerGateway: '100',
    networkTimeout: '60',
    
    // Security Settings
    sessionTimeout: '8',
    twoFactorAuth: false,
    apiKeyExpiry: '90',
    loginAttempts: '5'
  });

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = () => {
    // Simulate saving settings
    toast({
      title: "Settings Saved",
      description: "Your configuration has been updated successfully.",
    });
  };

  const handleReset = () => {
    // Reset to defaults
    toast({
      title: "Settings Reset",
      description: "All settings have been reset to default values.",
    });
  };

  const handleTestConnection = () => {
    toast({
      title: "Connection Test",
      description: "Testing LoRa network connectivity...",
    });
    
    setTimeout(() => {
      toast({
        title: "Connection Successful",
        description: "All gateways are responding normally.",
      });
    }, 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader 
        title="System Settings"
        titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-bold"
        subtitle="Configure your Smart City dashboard and IoT infrastructure"
      />

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-[rgba(8,183,194,0.08)] dark:bg-slate-900/60 border border-[rgba(8,166,195,0.2)] dark:border-white/10 rounded-xl p-1">
          <TabsTrigger value="general" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#08B7C2] data-[state=active]:to-[#0E7390] data-[state=active]:text-white data-[state=active]:shadow-[0_2px_10px_rgba(8,183,194,0.3)] rounded-lg font-medium transition-all">General</TabsTrigger>
          <TabsTrigger value="notifications" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#08B7C2] data-[state=active]:to-[#0E7390] data-[state=active]:text-white data-[state=active]:shadow-[0_2px_10px_rgba(8,183,194,0.3)] rounded-lg font-medium transition-all">Notifications</TabsTrigger>
          <TabsTrigger value="system" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#08B7C2] data-[state=active]:to-[#0E7390] data-[state=active]:text-white data-[state=active]:shadow-[0_2px_10px_rgba(8,183,194,0.3)] rounded-lg font-medium transition-all">System</TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#08B7C2] data-[state=active]:to-[#0E7390] data-[state=active]:text-white data-[state=active]:shadow-[0_2px_10px_rgba(8,183,194,0.3)] rounded-lg font-medium transition-all">Security</TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card className="border border-[rgba(8,166,195,0.2)] dark:border-white/10 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-[#08B7C2] rounded-[14px] bg-white/95 dark:bg-card/95 backdrop-blur-md shadow-[0_4px_16px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:border-t-[#0BB8A1] hover:shadow-[0_8px_24px_-2px_rgba(8,183,194,0.16)] transition-all">
            <CardHeader>
              <CardTitle className="relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] flex items-center space-x-2 before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
                <SettingsIcon className="h-5 w-5 text-[#08B7C2]" />
                <span>General Configuration</span>
              </CardTitle>
              <CardDescription>
                Basic system configuration and regional settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="cityName">City Name</Label>
                  <Input
                    id="cityName"
                    value={settings.cityName}
                    onChange={(e) => handleSettingChange('cityName', e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={settings.timezone} onValueChange={(value) => handleSettingChange('timezone', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">Eastern Time</SelectItem>
                      <SelectItem value="Europe/London">GMT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="dataRetention">Data Retention (months)</Label>
                  <Select value={settings.dataRetention} onValueChange={(value) => handleSettingChange('dataRetention', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">3 months</SelectItem>
                      <SelectItem value="6">6 months</SelectItem>
                      <SelectItem value="12">12 months</SelectItem>
                      <SelectItem value="24">24 months</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="autoBackup">Automatic Backup</Label>
                    <p className="app-body-text text-muted-foreground">
                      Enable daily system backups
                    </p>
                  </div>
                  <Switch
                    id="autoBackup"
                    checked={settings.autoBackup}
                    onCheckedChange={(checked) => handleSettingChange('autoBackup', checked)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notification Settings */}
        <TabsContent value="notifications">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="app-section-title flex items-center space-x-2">
                <Bell className="h-5 w-5" />
                <span>Notification Preferences</span>
              </CardTitle>
              <CardDescription>
                Configure how you receive alerts and notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Notifications</Label>
                    <p className="app-body-text text-muted-foreground">
                      Receive system alerts via email
                    </p>
                  </div>
                  <Switch
                    checked={settings.emailNotifications}
                    onCheckedChange={(checked) => handleSettingChange('emailNotifications', checked)}
                  />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>SMS Alerts</Label>
                    <p className="app-body-text text-muted-foreground">
                      Critical alerts via SMS
                    </p>
                  </div>
                  <Switch
                    checked={settings.smsAlerts}
                    onCheckedChange={(checked) => handleSettingChange('smsAlerts', checked)}
                  />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Push Notifications</Label>
                    <p className="app-body-text text-muted-foreground">
                      Browser push notifications
                    </p>
                  </div>
                  <Switch
                    checked={settings.pushNotifications}
                    onCheckedChange={(checked) => handleSettingChange('pushNotifications', checked)}
                  />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="flex items-center space-x-2">
                      <span>Critical Alerts</span>
                      <Badge variant="destructive" className="app-metadata-text">High Priority</Badge>
                    </Label>
                    <p className="app-body-text text-muted-foreground">
                      Immediate notifications for critical issues
                    </p>
                  </div>
                  <Switch
                    checked={settings.criticalAlerts}
                    onCheckedChange={(checked) => handleSettingChange('criticalAlerts', checked)}
                  />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Maintenance Reminders</Label>
                    <p className="app-body-text text-muted-foreground">
                      Scheduled maintenance notifications
                    </p>
                  </div>
                  <Switch
                    checked={settings.maintenanceReminders}
                    onCheckedChange={(checked) => handleSettingChange('maintenanceReminders', checked)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* System Settings */}
        <TabsContent value="system">
          <div className="space-y-6">
            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Database className="h-5 w-5" />
                  <span>Data Collection Settings</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dataRefreshRate">Data Refresh Rate (seconds)</Label>
                    <Select value={settings.dataRefreshRate} onValueChange={(value) => handleSettingChange('dataRefreshRate', value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10 seconds</SelectItem>
                        <SelectItem value="30">30 seconds</SelectItem>
                        <SelectItem value="60">1 minute</SelectItem>
                        <SelectItem value="300">5 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="networkTimeout">Network Timeout (seconds)</Label>
                    <Input
                      id="networkTimeout"
                      type="number"
                      value={settings.networkTimeout}
                      onChange={(e) => handleSettingChange('networkTimeout', e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Wifi className="h-5 w-5" />
                  <span>LoRa Network Configuration</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="loraFrequency">LoRa Frequency (MHz)</Label>
                    <Select value={settings.loraFrequency} onValueChange={(value) => handleSettingChange('loraFrequency', value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="433">433 MHz</SelectItem>
                        <SelectItem value="868">868 MHz (EU)</SelectItem>
                        <SelectItem value="915">915 MHz (US)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="maxDevices">Max Devices per Gateway</Label>
                    <Input
                      id="maxDevices"
                      type="number"
                      value={settings.maxDevicesPerGateway}
                      onChange={(e) => handleSettingChange('maxDevicesPerGateway', e.target.value)}
                    />
                  </div>
                </div>
                
                <Button onClick={handleTestConnection} variant="outline" className="w-full">
                  <Wifi className="mr-2 h-4 w-4" />
                  Test Network Connection
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5" />
                <span>Security Configuration</span>
              </CardTitle>
              <CardDescription>
                Manage security settings and access controls
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="sessionTimeout">Session Timeout (hours)</Label>
                  <Select value={settings.sessionTimeout} onValueChange={(value) => handleSettingChange('sessionTimeout', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 hour</SelectItem>
                      <SelectItem value="4">4 hours</SelectItem>
                      <SelectItem value="8">8 hours</SelectItem>
                      <SelectItem value="24">24 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="loginAttempts">Max Login Attempts</Label>
                  <Input
                    id="loginAttempts"
                    type="number"
                    value={settings.loginAttempts}
                    onChange={(e) => handleSettingChange('loginAttempts', e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="apiKeyExpiry">API Key Expiry (days)</Label>
                  <Input
                    id="apiKeyExpiry"
                    type="number"
                    value={settings.apiKeyExpiry}
                    onChange={(e) => handleSettingChange('apiKeyExpiry', e.target.value)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="flex items-center space-x-2">
                      <span>Two-Factor Authentication</span>
                      <Badge className="app-metadata-text">Recommended</Badge>
                    </Label>
                    <p className="app-body-text text-muted-foreground">
                      Enhanced account security
                    </p>
                  </div>
                  <Switch
                    checked={settings.twoFactorAuth}
                    onCheckedChange={(checked) => handleSettingChange('twoFactorAuth', checked)}
                  />
                </div>
              </div>
              
              <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                  <div>
                    <h4 className="font-medium text-warning">Security Notice</h4>
                    <p className="app-body-text text-muted-foreground mt-1">
                      Enabling two-factor authentication is highly recommended for production environments.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Action Buttons */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={handleReset}>
          <RefreshCcw className="mr-2 h-4 w-4" />
          Reset to Defaults
        </Button>
        
        <Button onClick={handleSave} className="bg-gradient-primary">
          <Save className="mr-2 h-4 w-4" />
          Save Configuration
        </Button>
      </div>
    </div>
  );
};

export default Settings;