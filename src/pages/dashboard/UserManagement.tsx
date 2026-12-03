import React, { useState, useEffect } from 'react';
import { Users, Plus, Search, Filter, Edit, Trash2, Shield, Mail, Phone, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import PageHeader from '@/components/PageHeader';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'operator' | 'supervisor' | 'analyst';
  status: 'active' | 'inactive' | 'pending';
  department: string;
  location: string;
  lastLogin: string;
  permissions: string[];
  avatar?: string;
  joinedDate: string;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    // Initialize users data
    const mockUsers: User[] = [
      {
        id: 'U001',
        name: 'Sarah Johnson',
        email: 'sarah.johnson@smartcity.gov',
        phone: '+1-555-0123',
        role: 'admin',
        status: 'active',
        department: 'IT Administration',
        location: 'Main Office',
        lastLogin: '2024-01-23 09:30',
        permissions: ['system_admin', 'user_management', 'device_config', 'analytics_full'],
        joinedDate: '2023-03-15'
      },
      {
        id: 'U002',
        name: 'Michael Chen',
        email: 'michael.chen@smartcity.gov',
        phone: '+1-555-0124',
        role: 'supervisor',
        status: 'active',
        department: 'Water Management',
        location: 'Sector A Control Center',
        lastLogin: '2024-01-23 08:45',
        permissions: ['water_systems', 'device_monitor', 'alerts_manage'],
        joinedDate: '2023-06-20'
      },
      {
        id: 'U003',
        name: 'Emily Rodriguez',
        email: 'emily.rodriguez@smartcity.gov',
        phone: '+1-555-0125',
        role: 'operator',
        status: 'active',
        department: 'Waste Management',
        location: 'Central Depot',
        lastLogin: '2024-01-22 16:20',
        permissions: ['bin_systems', 'collection_routes', 'device_monitor'],
        joinedDate: '2023-08-10'
      },
      {
        id: 'U004',
        name: 'David Park',
        email: 'david.park@smartcity.gov',
        phone: '+1-555-0126',
        role: 'analyst',
        status: 'active',
        department: 'Data Analytics',
        location: 'Analytics Center',
        lastLogin: '2024-01-23 10:15',
        permissions: ['analytics_view', 'reports_generate', 'data_export'],
        joinedDate: '2023-11-05'
      },
      {
        id: 'U005',
        name: 'Lisa Thompson',
        email: 'lisa.thompson@smartcity.gov',
        phone: '+1-555-0127',
        role: 'operator',
        status: 'inactive',
        department: 'Parking Management',
        location: 'Downtown Control',
        lastLogin: '2024-01-18 14:30',
        permissions: ['parking_systems', 'device_monitor'],
        joinedDate: '2023-09-22'
      },
      {
        id: 'U006',
        name: 'James Wilson',
        email: 'james.wilson@smartcity.gov',
        phone: '+1-555-0128',
        role: 'supervisor',
        status: 'pending',
        department: 'Drainage Systems',
        location: 'Field Operations',
        lastLogin: 'Never',
        permissions: ['drainage_systems', 'device_monitor', 'maintenance_schedule'],
        joinedDate: '2024-01-20'
      }
    ];

    setUsers(mockUsers);
  }, []);

  const filteredUsers = users.filter(user => {
    const matchesSearch =
      user.name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      user.department.toLowerCase().includes(search.toLowerCase());

    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-rose-50 text-rose-700 dark:bg-[rgba(248,113,113,0.12)] dark:text-[#FDA4AF] border border-rose-300 dark:border-rose-400/30';
      case 'supervisor': return 'bg-[rgba(8,183,194,0.15)] text-[#08b7c2] border border-[rgba(8,183,194,0.25)]';
      case 'operator': return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25';
      case 'analyst': return 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-[rgba(8,183,194,0.12)] text-[#0E7390] dark:text-[#2DD4BF] border border-[rgba(8,166,195,0.25)]';
      case 'inactive': return 'bg-rose-50 text-rose-700 dark:bg-[rgba(248,113,113,0.12)] dark:text-[#FDA4AF] border border-rose-300 dark:border-rose-400/30';
      case 'pending': return 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const roleStats = [
    { role: 'admin', count: users.filter(u => u.role === 'admin').length },
    { role: 'supervisor', count: users.filter(u => u.role === 'supervisor').length },
    { role: 'operator', count: users.filter(u => u.role === 'operator').length },
    { role: 'analyst', count: users.filter(u => u.role === 'analyst').length }
  ];

  const statusStats = [
    { status: 'active', count: users.filter(u => u.status === 'active').length },
    { status: 'inactive', count: users.filter(u => u.status === 'inactive').length },
    { status: 'pending', count: users.filter(u => u.status === 'pending').length }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-start">
        <PageHeader
          title="User Management"
          titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-bold"
          subtitle="Manage system users, roles, and permissions"
        />
        <Button className="flex items-center gap-2 bg-gradient-to-r from-[#10B981] to-[#08B7C2] text-white hover:brightness-105 shadow-[0_3px_12px_rgba(8,183,194,0.3)]">
          <Plus className="h-4 w-4" />
          Add New User
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="app-card-title text-muted-foreground">Total Users</p>
                <p className="app-kpi-value">{users.length}</p>
              </div>
              <Users className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="app-card-title text-muted-foreground">Active Users</p>
                <p className="app-kpi-value">
                  {statusStats.find(s => s.status === 'active')?.count}
                </p>
              </div>
              <Shield className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="app-card-title text-muted-foreground">Pending Approval</p>
                <p className="app-kpi-value">
                  {statusStats.find(s => s.status === 'pending')?.count}
                </p>
              </div>
              <Mail className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="app-card-title text-muted-foreground">Departments</p>
                <p className="app-kpi-value">
                  {new Set(users.map(u => u.department)).size}
                </p>
              </div>
              <MapPin className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="supervisor">Supervisor</SelectItem>
            <SelectItem value="operator">Operator</SelectItem>
            <SelectItem value="analyst">Analyst</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="users" className="space-y-6">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          {/* Users Table */}
          <Card>
            <CardHeader>
              <CardTitle className="app-section-title">User Directory</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Login</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage src={user.avatar} />
                              <AvatarFallback>
                                {user.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{user.name}</div>
                              <div className="app-body-text text-muted-foreground">{user.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getRoleColor(user.role)}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{user.department}</div>
                            <div className="app-body-text text-muted-foreground">{user.location}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(user.status)}>
                            {user.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="app-body-text">{user.lastLogin}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" className="text-rose-600 dark:text-[#FDA4AF]">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="space-y-6">
          {/* Role Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {roleStats.map((stat) => (
              <Card key={stat.role}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="app-body-text text-muted-foreground capitalize">{stat.role}</p>
                      <p className="app-kpi-value text-primary">{stat.count}</p>
                    </div>
                    <Shield className="h-8 w-8 text-primary" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Permissions Matrix */}
          <Card>
            <CardHeader>
              <CardTitle className="app-section-title">Role Permissions Matrix</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Permission</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Supervisor</TableHead>
                      <TableHead>Operator</TableHead>
                      <TableHead>Analyst</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      'System Administration',
                      'User Management',
                      'Device Configuration',
                      'Analytics Access',
                      'Alert Management',
                      'Data Export',
                      'Report Generation',
                      'Maintenance Scheduling'
                    ].map((permission) => (
                      <TableRow key={permission}>
                        <TableCell className="font-medium">{permission}</TableCell>
                        <TableCell>✅</TableCell>
                        <TableCell>{permission.includes('System') || permission.includes('User') ? '❌' : '✅'}</TableCell>
                        <TableCell>{permission.includes('System') || permission.includes('User') || permission.includes('Analytics') ? '❌' : '✅'}</TableCell>
                        <TableCell>{permission.includes('Analytics') || permission.includes('Data') || permission.includes('Report') ? '✅' : '❌'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-6">
          {/* Activity Log */}
          <Card>
            <CardHeader>
              <CardTitle className="app-section-title">Recent User Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { user: 'Sarah Johnson', action: 'Updated system configuration', time: '2 minutes ago', type: 'config' },
                  { user: 'Michael Chen', action: 'Acknowledged water tank alert', time: '15 minutes ago', type: 'alert' },
                  { user: 'Emily Rodriguez', action: 'Generated collection report', time: '1 hour ago', type: 'report' },
                  { user: 'David Park', action: 'Exported analytics data', time: '2 hours ago', type: 'export' },
                  { user: 'James Wilson', action: 'Account created (pending approval)', time: '3 hours ago', type: 'account' }
                ].map((activity, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 rounded-lg border border-border">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      {activity.type === 'config' && <Shield className="h-4 w-4 text-primary" />}
                      {activity.type === 'alert' && <Mail className="h-4 w-4 text-primary" />}
                      {activity.type === 'report' && <Users className="h-4 w-4 text-primary" />}
                      {activity.type === 'export' && <Phone className="h-4 w-4 text-primary" />}
                      {activity.type === 'account' && <Plus className="h-4 w-4 text-primary" />}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">{activity.action}</div>
                      <div className="app-body-text text-muted-foreground">by {activity.user}</div>
                    </div>
                    <div className="app-body-text text-muted-foreground">{activity.time}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default UserManagement;