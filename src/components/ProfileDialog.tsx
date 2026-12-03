import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  User,
  Mail,
  Shield,
  Edit,
  Save,
  Loader2,
} from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { apiFetch } from '@/lib/auth';
import { TANKS_BASE_URL } from '@/helper/base_url';

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface UserProfile {
  id: string;
  fullname: string;
  email: string;
  role: string;
  is_verified: boolean;
}

const ProfileDialog = ({ open, onOpenChange }: ProfileDialogProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');

  // ── Fetch /users/me when dialog opens ─────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    const fetchMe = async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`${TANKS_BASE_URL}/users/me`);
        if (!res.ok) throw new Error('Failed to fetch profile');
        const data: UserProfile = await res.json();
        setProfile(data);
        setEditName(data.fullname);
      } catch (err) {
        console.error('Failed to fetch profile:', err);
        toast({
          title: 'Error',
          description: 'Could not load profile. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchMe();
  }, [open]);

  // ── Save updated fullname via PATCH /users/{id} ────────────────────────────
  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const res = await apiFetch(`${TANKS_BASE_URL}/users/me`, {
        method: 'PATCH',
        body: JSON.stringify({ fullname: editName }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Update failed');
      }
      setProfile(prev => prev ? { ...prev, fullname: editName } : prev);
      setIsEditing(false);
      toast({
        title: 'Profile Updated',
        description: 'Your name has been saved successfully.',
      });
    } catch (err: any) {
      toast({
        title: 'Update Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditName(profile?.fullname || '');
    setIsEditing(false);
  };

  // ── Avatar initials ────────────────────────────────────────────────────────
  const getInitials = (name: string) =>
    name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  // ── Role display ───────────────────────────────────────────────────────────
  const getRoleLabel = (role: string) =>
    role.charAt(0).toUpperCase() + role.slice(1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <User className="h-5 w-5" />
            <span>User Profile</span>
          </DialogTitle>
          <DialogDescription>
            Your account information and settings
          </DialogDescription>
        </DialogHeader>

        {/* ── Loading state ── */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* ── Loaded state ── */}
        {!loading && profile && (
          <div className="space-y-4">

            {/* Profile Header Card */}
            <Card className="glass">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-5">
                  <Avatar className="h-16 w-16 shrink-0">
                    <AvatarFallback className="app-section-title bg-gradient-primary text-primary-foreground">
                      {getInitials(profile.fullname)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <h3 className="app-section-title font-semibold truncate">{profile.fullname}</h3>
                    <p className="app-body-text text-muted-foreground capitalize">{getRoleLabel(profile.role)}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Badge className={profile.is_verified ? 'bg-success text-success-foreground' : 'bg-warning text-warning-foreground'}>
                        {profile.is_verified ? 'Verified' : 'Unverified'}
                      </Badge>
                      <Badge variant="outline" className="capitalize">
                        {profile.role}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Personal Information Card */}
            <Card className="glass">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="app-card-title">Personal Information</CardTitle>
                {!isEditing ? (
                  <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
                    <Edit className="h-3.5 w-3.5 mr-1.5" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={handleCancel} disabled={saving}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={saving}>
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Save
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-4">

                {/* Full Name */}
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full Name</Label>
                  {isEditing ? (
                    <Input
                      id="name"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Your full name"
                    />
                  ) : (
                    <div className="flex items-center space-x-2 p-2.5 bg-muted/20 rounded-md">
                      <User className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="app-body-text">{profile.fullname}</span>
                    </div>
                  )}
                </div>

                {/* Email — always read-only (managed by Supabase) */}
                <div className="space-y-1.5">
                  <Label htmlFor="email">
                    Email Address
                    <span className="ml-2 app-metadata-text text-muted-foreground font-normal">(cannot be changed here)</span>
                  </Label>
                  <div className="flex items-center space-x-2 p-2.5 bg-muted/10 rounded-md opacity-70">
                    <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="app-body-text">{profile.email}</span>
                  </div>
                </div>

              </CardContent>
            </Card>

            {/* Account Info Card */}
            <Card className="glass">
              <CardHeader className="pb-3">
                <CardTitle className="app-card-title">Account Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">

                <div className="flex items-center justify-between app-body-text">
                  <span className="text-muted-foreground">User ID</span>
                  <span className="font-mono app-metadata-text bg-muted/30 px-2 py-0.5 rounded truncate max-w-[200px]">
                    {profile.id}
                  </span>
                </div>

                <Separator />

                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                  <span className="app-body-text font-medium">Access Level</span>
                  <Badge variant="secondary" className="ml-auto capitalize">
                    {profile.role === 'admin' ? 'Full Access' : 'Operator Access'}
                  </Badge>
                </div>

              </CardContent>
            </Card>

            {/* Footer Buttons */}
            <div className="flex justify-between pt-1">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => toast({ title: 'Coming Soon', description: 'Password change will be available soon.' })}
              >
                Change Password
              </Button>
            </div>

          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ProfileDialog;