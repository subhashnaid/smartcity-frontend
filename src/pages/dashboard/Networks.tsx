import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
} from 'recharts';
import {
  Plus, Trash2, Settings, ShieldCheck, ArrowLeft, Check, X,
  Wifi, WifiOff, HelpCircle, RefreshCw, Ban, KeyRound, Copy, FileText, Move,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getUser, getNetworks, getNetworksWithPagination, createNetwork, deleteNetwork,
  getNetwork, getNetworkGateways, deleteGateway, transferGateways,
  updateNetworkName, updateNetworkLocation, updateNetworkVisibility,
  createGateway, getGateway, getGatewayAntennas, getRegions,
  updateGatewayRegion, updateGatewayIgnoreData, updateGatewayTxGain,
  getCaCertificate, getGatewayCertificate, getGatewayPkiInfo,
  generateGatewayCertificate, revokeGatewayCertificate
} from '@/lib/api/networksApi';
import { CreateNetworkDialog, CreateGatewayDialog, NetworkFormData, GatewayFormData } from '@/components/NetworkFormDialog';

// ─────────────────────────────────────────────────────────────────────────────
// Types — LORIOT's network/gateway responses are passed through from the
// backend largely as-is, and their exact field names haven't been verified
// against a live response yet, so these are intentionally loose ([key: string]: any)
// and read defensively via `pick()` below. Adjust the candidate key lists once
// real responses are confirmed.
// ─────────────────────────────────────────────────────────────────────────────

interface LoriotNetwork {
  [key: string]: any;
}

interface LoriotGateway {
  [key: string]: any;
}

/** Returns the first defined, non-null value among the given keys of obj. */
function pick(obj: any, ...keys: string[]): any {
  if (!obj) return undefined;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) return obj[key];
  }
  return undefined;
}

// hexId (e.g. "A0000163") is what LORIOT's REST paths actually expect — _id
// is a separate decimal numeric ID that 400s if used in a /network/{id} URL.
const getNetworkId = (network: LoriotNetwork): string => pick(network, 'hexId', '_id', 'id', 'networkId') ?? '';
const getNetworkName = (network: LoriotNetwork): string => pick(network, 'name', 'title') ?? getNetworkId(network);
const getGatewayEui = (gateway: LoriotGateway): string => pick(gateway, '_id', 'GWEUI', 'gweui', 'EUI', 'eui') ?? '';
const getGatewayTitle = (gateway: LoriotGateway): string => pick(gateway, 'title', 'name') ?? getGatewayEui(gateway);

const isOnlineStatus = (status: any): boolean => typeof status === 'string' && /^(on|online|connected)$/i.test(status);
const isOfflineStatus = (status: any): boolean => typeof status === 'string' && /^(off|offline|disconnected)$/i.test(status);

// ─────────────────────────────────────────────────────────────────────────────
// Small shared bits
// ─────────────────────────────────────────────────────────────────────────────

const RawResponseDetails = ({ data }: { data: any }) => (
  <details className="mt-4 app-metadata-text group">
    <summary className="cursor-pointer text-muted-foreground hover:text-foreground select-none">
      View raw API response
    </summary>
    <div className="mt-2 overflow-hidden rounded-md bg-muted">
      <pre className="p-3 overflow-x-auto max-h-64 font-mono">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  </details>
);

const CopyButton = ({ text }: { text: string }) => (
  <Button
    type="button"
    size="icon"
    variant="ghost"
    className="h-6 w-6"
    onClick={() => {
      navigator.clipboard.writeText(text);
      toast.success('Copied to clipboard.');
    }}
  >
    <Copy className="h-3 w-3" />
  </Button>
);

type View = 'list' | 'network' | 'gateway' | 'certificates';

const Networks = () => {
  const [view, setView] = useState<View>('list');

  // --- Organization info (account-wide, not per-network — fetched once) ---
  const [orgInfo, setOrgInfo] = useState<{ organizationUuid?: string; organizationName?: string } | null>(null);

  useEffect(() => {
    const fetchOrgInfo = async () => {
      try {
        const res = await getUser();
        if (res.ok) setOrgInfo(await res.json());
      } catch {
        // best-effort — org name/UUID just won't show if this fails
      }
    };
    fetchOrgInfo();
  }, []);

  // --- List view ---
  const [networks, setNetworks] = useState<LoriotNetwork[]>([]);
  const [networksLoading, setNetworksLoading] = useState(true);
  const [networksError, setNetworksError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const fetchNetworks = useCallback(async () => {
    setNetworksLoading(true);
    setNetworksError(null);
    try {
      const res = await getNetworks();
      if (!res.ok) throw new Error('Failed to load networks.');
      const data = await res.json();
      setNetworks(Array.isArray(data) ? data : (data?.networks ?? []));
    } catch (e: any) {
      const errMsg = e.message || 'Failed to load networks.';
      setNetworksError(errMsg);
      toast.error(errMsg);
      setNetworks([]);
    } finally {
      setNetworksLoading(false);
    }
  }, []);

  useEffect(() => { fetchNetworks(); }, [fetchNetworks]);

  const handleCreateNetwork = async (data: NetworkFormData) => {
    try {
      const res = await createNetwork(data);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to create network.');
      toast.success(`Network "${data.name}" created.`);
      fetchNetworks();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const toggleSelected = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    const ids = Array.from(selectedIds);
    let succeeded = 0;
    for (const id of ids) {
      try {
        const res = await deleteNetwork(id);
        if (res.ok || res.status === 204) succeeded++;
      } catch {
        // continue deleting the rest
      }
    }
    if (succeeded > 0) toast.success(`Deleted ${succeeded} of ${ids.length} network(s).`);
    if (succeeded < ids.length) toast.error(`Failed to delete ${ids.length - succeeded} network(s).`);
    setSelectedIds(new Set());
    fetchNetworks();
  };

  // --- Network detail view ---
  const [selectedNetworkId, setSelectedNetworkId] = useState<string | null>(null);
  const [networkDetail, setNetworkDetail] = useState<LoriotNetwork | null>(null);
  const [networkDetailLoading, setNetworkDetailLoading] = useState(false);
  const [networkGateways, setNetworkGateways] = useState<LoriotGateway[]>([]);
  const [networkGatewaysLoading, setNetworkGatewaysLoading] = useState(false);
  const [editField, setEditField] = useState<'name' | 'location' | 'visibility' | null>(null);
  const [selectedGatewayEuis, setSelectedGatewayEuis] = useState<Set<string>>(new Set());
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);

  // `silent` skips the loading flags — used to re-sync after an action
  // (edit name/location/visibility, add/delete/transfer gateway) without
  // blanking the whole view out to skeletons; current data stays on screen
  // until the fresh data arrives.
  const fetchNetworkDetail = useCallback(async (networkId: string, options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setNetworkDetailLoading(true);
      setNetworkGatewaysLoading(true);
    }
    try {
      const [detailRes, gatewaysRes] = await Promise.all([
        getNetwork(networkId),
        getNetworkGateways(networkId),
      ]);
      if (detailRes.ok) setNetworkDetail(await detailRes.json());
      else setNetworkDetail(null);
      if (gatewaysRes.ok) {
        const data = await gatewaysRes.json();
        setNetworkGateways(Array.isArray(data) ? data : (data?.gateways ?? []));
      } else {
        setNetworkGateways([]);
      }
    } catch (e: any) {
      toast.error('Failed to load network details.');
    } finally {
      if (!options?.silent) {
        setNetworkDetailLoading(false);
        setNetworkGatewaysLoading(false);
      }
    }
  }, []);

  const openNetwork = (networkId: string) => {
    setSelectedNetworkId(networkId);
    setView('network');
    setSelectedGatewayEuis(new Set());
    fetchNetworkDetail(networkId);
  };

  const toggleGatewaySelected = (eui: string) => {
    setSelectedGatewayEuis(prev => {
      const next = new Set(prev);
      if (next.has(eui)) next.delete(eui); else next.add(eui);
      return next;
    });
  };

  const handleDeleteSelectedGateways = async () => {
    const euis = Array.from(selectedGatewayEuis);
    let succeeded = 0;
    for (const eui of euis) {
      try {
        const res = await deleteGateway(eui);
        if (res.ok || res.status === 204) succeeded++;
      } catch {
        // continue deleting the rest
      }
    }
    if (succeeded > 0) toast.success(`Deleted ${succeeded} of ${euis.length} gateway(s).`);
    if (succeeded < euis.length) toast.error(`Failed to delete ${euis.length - succeeded} gateway(s).`);
    setSelectedGatewayEuis(new Set());
    if (selectedNetworkId) fetchNetworkDetail(selectedNetworkId, { silent: true });
  };

  const handleTransferGateways = async (destinationNwkHexId: string) => {
    if (!selectedNetworkId || selectedGatewayEuis.size === 0) return;
    try {
      const res = await transferGateways(selectedNetworkId, Array.from(selectedGatewayEuis), destinationNwkHexId);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to transfer gateway(s).');
      toast.success(`Transferred ${selectedGatewayEuis.size} gateway(s) to ${destinationNwkHexId}.`);
      setTransferDialogOpen(false);
      setSelectedGatewayEuis(new Set());
      fetchNetworkDetail(selectedNetworkId, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleEditName = async (name: string) => {
    if (!selectedNetworkId) return;
    try {
      const res = await updateNetworkName(selectedNetworkId, name);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to update network name.');
      toast.success('Network name updated.');
      setEditField(null);
      fetchNetworkDetail(selectedNetworkId, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleEditLocation = async (address: string, city: string, country: string, zip: string) => {
    if (!selectedNetworkId) return;
    try {
      const res = await updateNetworkLocation(selectedNetworkId, address, city, country, zip);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to update network location.');
      toast.success('Network location updated.');
      setEditField(null);
      fetchNetworkDetail(selectedNetworkId, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleEditVisibility = async (visibility: string) => {
    if (!selectedNetworkId) return;
    try {
      const res = await updateNetworkVisibility(selectedNetworkId, visibility);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to update network visibility.');
      toast.success('Network visibility updated.');
      setEditField(null);
      fetchNetworkDetail(selectedNetworkId, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleCreateGateway = async (data: GatewayFormData) => {
    if (!selectedNetworkId) return;
    try {
      const res = await createGateway(selectedNetworkId, data);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to add gateway.');
      toast.success(`Gateway "${data.title}" added.`);
      fetchNetworkDetail(selectedNetworkId, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const gatewayStatusCounts = networkGateways.reduce(
    (acc, gw) => {
      const status = pick(gw, 'status', 'state');
      if (isOnlineStatus(status)) acc.online++;
      else if (isOfflineStatus(status)) acc.offline++;
      else acc.neverSeen++;
      return acc;
    },
    { online: 0, offline: 0, neverSeen: 0 }
  );
  const gatewayStatusData = [
    { name: 'Online', value: gatewayStatusCounts.online, color: '#22c55e' },
    { name: 'Offline', value: gatewayStatusCounts.offline, color: '#0f172a' },
    { name: 'Never seen', value: gatewayStatusCounts.neverSeen, color: '#94a3b8' },
  ];

  // --- Gateway detail view ---
  const [selectedGatewayEui, setSelectedGatewayEui] = useState<string | null>(null);
  const [gatewayDetail, setGatewayDetail] = useState<LoriotGateway | null>(null);
  const [gatewayDetailLoading, setGatewayDetailLoading] = useState(false);
  const [gatewayAntennas, setGatewayAntennas] = useState<any[]>([]);

  // `silent` skips the loading flag — used to re-sync gatewayDetail after an
  // action (toggle, region update) without blanking the whole view out to a
  // skeleton; the current data stays on screen until the fresh data arrives.
  const fetchGatewayDetail = useCallback(async (gatewayEui: string, options?: { silent?: boolean }) => {
    if (!options?.silent) setGatewayDetailLoading(true);
    try {
      const [detailRes, antennasRes] = await Promise.all([
        getGateway(gatewayEui),
        getGatewayAntennas(gatewayEui),
      ]);
      if (detailRes.ok) setGatewayDetail(await detailRes.json());
      else setGatewayDetail(null);
      if (antennasRes.ok) {
        const data = await antennasRes.json();
        setGatewayAntennas(Array.isArray(data) ? data : (data?.antennas ?? []));
      } else {
        setGatewayAntennas([]);
      }
    } catch (e: any) {
      toast.error('Failed to load gateway details.');
    } finally {
      if (!options?.silent) setGatewayDetailLoading(false);
    }
  }, []);

  const openGateway = (gatewayEui: string) => {
    setSelectedGatewayEui(gatewayEui);
    setView('gateway');
    fetchGatewayDetail(gatewayEui);
  };

  const handleRemoveGateway = async () => {
    if (!selectedGatewayEui) return;
    try {
      const res = await deleteGateway(selectedGatewayEui);
      if (!res.ok && res.status !== 204) {
        const result = await res.json();
        throw new Error(result.detail || 'Failed to remove gateway.');
      }
      toast.success('Gateway removed.');
      setView('network');
      if (selectedNetworkId) fetchNetworkDetail(selectedNetworkId, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const [regionOptions, setRegionOptions] = useState<string[]>([]);
  const [editingRegion, setEditingRegion] = useState(false);
  const [regionValue, setRegionValue] = useState('');

  const startEditRegion = async () => {
    setEditingRegion(true);
    setRegionValue(pick(gatewayDetail, 'region') ?? '');
    if (regionOptions.length === 0) {
      try {
        const res = await getRegions();
        if (res.ok) setRegionOptions(await res.json());
      } catch {
        // best-effort
      }
    }
  };

  const handleUpdateRegion = async () => {
    if (!selectedGatewayEui || !regionValue) return;
    try {
      const res = await updateGatewayRegion(selectedGatewayEui, regionValue);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to update region.');
      toast.success('Gateway region updated.');
      setEditingRegion(false);
      fetchGatewayDetail(selectedGatewayEui, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const [updatingIgnoreData, setUpdatingIgnoreData] = useState(false);

  const handleToggleIgnoreData = async (ignore: boolean) => {
    if (!selectedGatewayEui) return;
    setUpdatingIgnoreData(true);
    try {
      const res = await updateGatewayIgnoreData(selectedGatewayEui, ignore);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to update ignore-data setting.');
      toast.success(ignore ? 'Gateway data will now be ignored.' : 'Gateway data will no longer be ignored.');
      fetchGatewayDetail(selectedGatewayEui, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUpdatingIgnoreData(false);
    }
  };

  // 0 dB down to -30 dB, matching LORIOT's own Tx gain range for this dropdown.
  const TX_GAIN_OPTIONS = Array.from({ length: 31 }, (_, i) => -i);
  const [editingAntennaId, setEditingAntennaId] = useState<number | null>(null);
  const [txGainValue, setTxGainValue] = useState(0);
  const [updatingTxGain, setUpdatingTxGain] = useState(false);

  const startEditTxGain = (antennaId: number, currentTxGain: number) => {
    setEditingAntennaId(antennaId);
    setTxGainValue(currentTxGain ?? 0);
  };

  const handleUpdateTxGain = async () => {
    if (!selectedGatewayEui || editingAntennaId === null) return;
    setUpdatingTxGain(true);
    try {
      const res = await updateGatewayTxGain(selectedGatewayEui, editingAntennaId, txGainValue);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to update Tx gain.');
      toast.success('Tx gain updated.');
      setEditingAntennaId(null);
      fetchGatewayDetail(selectedGatewayEui, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUpdatingTxGain(false);
    }
  };

  // --- Certificates view ---
  const [caCertificate, setCaCertificate] = useState<any>(null);
  const [gatewayCertificate, setGatewayCertificate] = useState<any>(null);
  const [gatewayCertificateExists, setGatewayCertificateExists] = useState(false);
  const [gatewayPkiInfo, setGatewayPkiInfo] = useState<any>(null);
  const [certificatesLoading, setCertificatesLoading] = useState(false);
  const [certificateWorking, setCertificateWorking] = useState(false);
  const [generatedCertModal, setGeneratedCertModal] = useState<any>(null);

  // `silent` mirrors fetchGatewayDetail/fetchNetworkDetail — used to re-sync
  // after generate/revoke without blanking the view to a skeleton.
  const fetchCertificates = useCallback(async (gatewayEui: string, options?: { silent?: boolean }) => {
    if (!options?.silent) setCertificatesLoading(true);
    try {
      const [caRes, gwCertRes, pkiInfoRes] = await Promise.all([
        getCaCertificate(),
        getGatewayCertificate(gatewayEui),
        getGatewayPkiInfo(gatewayEui),
      ]);

      setCaCertificate(caRes.ok ? await caRes.json() : null);

      // LORIOT returns 200 with an empty object ({}) when no certificate has
      // been generated yet — not an error status — so "exists" has to be
      // decided from the parsed body, not res.ok.
      const gwCertData = gwCertRes.ok ? await gwCertRes.json() : null;
      const certExists = !!gwCertData && !!pick(gwCertData, 'certificate');
      setGatewayCertificate(certExists ? gwCertData : null);
      setGatewayCertificateExists(certExists);

      setGatewayPkiInfo(certExists && pkiInfoRes.ok ? await pkiInfoRes.json() : null);
    } catch (e: any) {
      toast.error('Failed to load certificates.');
    } finally {
      if (!options?.silent) setCertificatesLoading(false);
    }
  }, []);

  const openCertificates = () => {
    if (!selectedGatewayEui) return;
    setView('certificates');
    fetchCertificates(selectedGatewayEui);
  };

  const handleGenerateCertificate = async () => {
    if (!selectedGatewayEui) return;
    setCertificateWorking(true);
    try {
      const res = await generateGatewayCertificate(selectedGatewayEui);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to generate certificate.');
      // Generation returns certificate + clientKey (private key) + info
      // together, one time only — later GETs only ever return {certificate}.
      toast.success('New TLS certificate generated.');
      setGeneratedCertModal(result);
      fetchCertificates(selectedGatewayEui, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setCertificateWorking(false);
    }
  };

  const handleRevokeCertificate = async () => {
    if (!selectedGatewayEui) return;
    setCertificateWorking(true);
    try {
      const res = await revokeGatewayCertificate(selectedGatewayEui);
      if (!res.ok && res.status !== 204) {
        const result = await res.json();
        throw new Error(result.detail || 'Failed to revoke certificate.');
      }
      toast.success('Certificate revoked.');
      fetchCertificates(selectedGatewayEui, { silent: true });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setCertificateWorking(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────
  // Render
  // ───────────────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div className="space-y-2">
          <h1 className="app-page-title font-extrabold text-[#0E7390] dark:text-[#38bdf8] text-2xl tracking-tight">Networks</h1>
          <p className="text-muted-foreground">LORIOT LoRaWAN network and gateway management</p>
        </div>
      </div>

      {view === 'list' && (
        <Card className="border border-[rgba(8,166,195,0.2)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-[14px] bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] shadow-[0_4px_16px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80 hover:shadow-[0_8px_24px_-2px_rgba(8,183,194,0.16)] transition-all">
          <CardHeader>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
              <div>
                <CardTitle className="relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">LoRaWAN Networks</CardTitle>
                <CardDescription className="app-body-text text-muted-foreground">Every network registered under your LORIOT account.</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedIds.size > 0 && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm" className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                        <Trash2 className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Delete ({selectedIds.size})
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {selectedIds.size} network(s)?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently deletes the selected network(s) and everything registered under them. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteSelected}>Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
                <CreateNetworkDialog
                  onSubmit={handleCreateNetwork}
                  trigger={<Button size="sm" className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0"><Plus className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Create New Network</Button>}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {networksLoading ? (
              <SkeletonLoader variant="table" rows={4} columns={8} />
            ) : networksError ? (
              <ErrorState
                title="Failed to Load Networks"
                message={networksError}
                onRetry={fetchNetworks}
              />
            ) : networks.length === 0 ? (
              <EmptyState
                icon={Wifi}
                title="No Networks Found"
                description="No LoRaWAN networks are currently configured on your LORIOT cluster."
                action={
                  <CreateNetworkDialog
                    onSubmit={handleCreateNetwork}
                    trigger={
                      <Button className="bg-[#0E7390] hover:bg-[#0c627b] text-white">
                        <Plus className="h-4 w-4 mr-1.5" /> Create New Network
                      </Button>
                    }
                  />
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>Network ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Gateways</TableHead>
                    <TableHead>Visibility</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>ZIP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {networks.map((network) => {
                    const id = getNetworkId(network);
                    const gateways = pick(network, 'gateways', 'gatewaysCount');
                    const gatewayCount = Array.isArray(gateways) ? gateways.length : (typeof gateways === 'number' ? gateways : '—');
                    return (
                      <TableRow key={id}>
                        <TableCell>
                          <Checkbox checked={selectedIds.has(id)} onCheckedChange={() => toggleSelected(id)} />
                        </TableCell>
                        <TableCell className="font-mono app-body-text">{id}</TableCell>
                        <TableCell>
                          <button
                            className="text-primary hover:underline font-medium"
                            onClick={() => openNetwork(id)}
                          >
                            {getNetworkName(network)}
                          </button>
                        </TableCell>
                        <TableCell>{gatewayCount}</TableCell>
                        <TableCell className="capitalize">{pick(network, 'visibility') ?? '—'}</TableCell>
                        <TableCell>{pick(network, 'country') ?? '—'}</TableCell>
                        <TableCell>{pick(network, 'city') ?? '—'}</TableCell>
                        <TableCell>{pick(network, 'zip') ?? '—'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {view === 'network' && (
        <div className="space-y-4 -mt-2">
          <Button variant="ghost" size="sm" onClick={() => setView('list')} className="-ml-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Networks
          </Button>

          <Card>
            <CardHeader>
              <CardTitle>{networkDetailLoading ? <Skeleton className="h-6 w-48" /> : getNetworkName(networkDetail ?? {})}</CardTitle>
              <br />
              <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Network ID</p>
              <CardDescription className="font-mono">{selectedNetworkId}</CardDescription>
            </CardHeader>
            <CardContent>
              {networkDetailLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (
                <div className="flex flex-col lg:flex-row gap-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 flex-1">
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Address</p>
                      <p className="app-body-text mt-0.5">{pick(networkDetail, 'address') ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">City</p>
                      <p className="app-body-text mt-0.5">{pick(networkDetail, 'city') ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Country</p>
                      <p className="app-body-text mt-0.5">{pick(networkDetail, 'country') ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">ZIP Code</p>
                      <p className="app-body-text mt-0.5">{pick(networkDetail, 'zip') ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Visibility</p>
                      <p className="app-body-text mt-0.5 capitalize">{pick(networkDetail, 'visibility') ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Creation Date</p>
                      <p className="app-body-text mt-0.5">
                        {pick(networkDetail, 'createdAt') ? new Date(pick(networkDetail, 'createdAt')).toLocaleString() : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Organization Name</p>
                      <p className="app-body-text mt-0.5">{orgInfo?.organizationName ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Network Organization UUID</p>
                      <p className="app-body-text mt-0.5 font-mono truncate">{orgInfo?.organizationUuid ?? '—'}</p>
                    </div>
                  </div>

                  <div className="w-full lg:w-64 shrink-0">
                    <div className="h-[160px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={gatewayStatusData}
                            cx="50%" cy="50%"
                            innerRadius="55%" outerRadius="85%"
                            paddingAngle={2}
                            dataKey="value"
                          >
                            {gatewayStatusData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                          </Pie>
                          <RechartsTooltip />
                          <Legend verticalAlign="bottom" height={24} iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-start mt-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm"><Settings className="h-4 w-4 mr-1" /> Configure</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => setEditField('name')}>Edit Name</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setEditField('location')}>Edit Location</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setEditField('visibility')}>Edit Visibility</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {networkDetail && <RawResponseDetails data={networkDetail} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
                <div>
                  <CardTitle className="app-section-title text-foreground">Gateways registered</CardTitle>
                  <CardDescription className="app-body-text text-muted-foreground">Gateways connected to this network.</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedGatewayEuis.size > 0 ? (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setTransferDialogOpen(true)} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                        <Move className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Transfer Gateway
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm" className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                            <Trash2 className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Delete Gateway
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete {selectedGatewayEuis.size} gateway(s)?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This permanently removes the selected gateway(s) from LORIOT. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteSelectedGateways}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  ) : (
                    <CreateGatewayDialog
                      onSubmit={handleCreateGateway}
                      trigger={<Button size="sm" className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0"><Plus className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Add New Gateway</Button>}
                    />
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {networkGatewaysLoading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : networkGateways.length === 0 ? (
                <p className="app-body-text text-muted-foreground py-8 text-center">No gateways registered to this network yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <Checkbox
                            checked={networkGateways.length > 0 && selectedGatewayEuis.size === networkGateways.length}
                            onCheckedChange={(checked) => {
                              setSelectedGatewayEuis(checked ? new Set(networkGateways.map(getGatewayEui)) : new Set());
                            }}
                          />
                        </TableHead>
                        <TableHead>Name</TableHead>
                      <TableHead>GWEUI</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Version</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {networkGateways.map((gw) => {
                      const eui = getGatewayEui(gw);
                      const status = pick(gw, 'status', 'state');
                      return (
                        <TableRow key={eui}>
                          <TableCell>
                            <Checkbox checked={selectedGatewayEuis.has(eui)} onCheckedChange={() => toggleGatewaySelected(eui)} />
                          </TableCell>
                          <TableCell>
                            <button className="text-primary hover:underline font-medium" onClick={() => openGateway(eui)}>
                              {getGatewayTitle(gw)}
                            </button>
                          </TableCell>
                          <TableCell className="font-mono app-body-text">{eui}</TableCell>
                          <TableCell>{pick(gw, 'model', 'base') ?? '—'}</TableCell>
                          <TableCell>{pick(gw, 'version') ?? '—'}</TableCell>
                          <TableCell>
                            {isOnlineStatus(status) ? (
                              <Badge className="bg-metrics-online text-success-foreground"><Wifi className="h-3 w-3 mr-1" /> Online</Badge>
                            ) : isOfflineStatus(status) ? (
                              <Badge variant="destructive"><WifiOff className="h-3 w-3 mr-1" /> Offline</Badge>
                            ) : (
                              <Badge variant="secondary"><HelpCircle className="h-3 w-3 mr-1" /> Never seen</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              )}
            </CardContent>
          </Card>

          {/* --- Configure edit dialogs (controlled externally so DropdownMenuItem can open them cleanly) --- */}
          <EditNetworkNameDialog
            open={editField === 'name'}
            onOpenChange={(o) => !o && setEditField(null)}
            initialName={getNetworkName(networkDetail ?? {})}
            onSubmit={handleEditName}
          />
          <EditNetworkLocationDialog
            open={editField === 'location'}
            onOpenChange={(o) => !o && setEditField(null)}
            initialLocation={networkDetail ?? {}}
            onSubmit={handleEditLocation}
          />
          <EditNetworkVisibilityDialog
            open={editField === 'visibility'}
            onOpenChange={(o) => !o && setEditField(null)}
            initialVisibility={pick(networkDetail, 'visibility') ?? 'private'}
            onSubmit={handleEditVisibility}
          />
          <TransferGatewayDialog
            open={transferDialogOpen}
            onOpenChange={setTransferDialogOpen}
            currentNetworkId={selectedNetworkId ?? ''}
            currentNetworkName={getNetworkName(networkDetail ?? {})}
            selectedGateways={networkGateways.filter(gw => selectedGatewayEuis.has(getGatewayEui(gw)))}
            onSubmit={handleTransferGateways}
          />
        </div>
      )}

      {view === 'gateway' && (
        <div className="space-y-4 -mt-2">
          <Button variant="ghost" size="sm" onClick={() => setView('network')} className="-ml-2">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Network
          </Button>

          {gatewayDetailLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1 min-w-0">
                <CardHeader>
                  <CardTitle className="app-card-title">{getGatewayTitle(gatewayDetail ?? {})}</CardTitle>
                  <CardDescription className="font-mono app-metadata-text">{selectedGatewayEui}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(() => {
                    const status = pick(gatewayDetail, 'status', 'state');
                    return isOnlineStatus(status) ? (
                      <Badge className="bg-metrics-online text-success-foreground"><Wifi className="h-3 w-3 mr-1" /> Connected</Badge>
                    ) : (
                      <Badge variant="destructive"><WifiOff className="h-3 w-3 mr-1" /> Disconnected</Badge>
                    );
                  })()}

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="w-full"><Trash2 className="h-4 w-4 mr-1" /> Remove</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove this gateway?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently removes '{getGatewayTitle(gatewayDetail ?? {})}' from LORIOT. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRemoveGateway}>Remove</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <Button variant="outline" className="w-full" onClick={openCertificates}>
                    <ShieldCheck className="h-4 w-4 mr-1" /> Certificates
                  </Button>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2 min-w-0">
                <CardHeader>
                  <CardTitle className="app-card-title">Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-4">
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">EUI</p>
                      <p className="app-body-text mt-0.5 font-mono break-all">{selectedGatewayEui}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Base</p>
                      <p className="app-body-text mt-0.5">{pick(gatewayDetail, 'base') ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Last Data</p>
                      <p className="app-body-text mt-0.5">{pick(gatewayDetail, 'lastData', 'last_data') ?? '—'}</p>
                    </div>
                    <div>
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Last Connect</p>
                      <p className="app-body-text mt-0.5">{pick(gatewayDetail, 'lastConnect', 'last_connect') ?? '—'}</p>
                    </div>
                  </div>

                  <div>
                    <p className="app-metadata-text font-semibold text-muted-foreground uppercase mb-2">Region</p>
                    {editingRegion ? (
                      <div className="flex items-center gap-2">
                        <Select value={regionValue} onValueChange={setRegionValue}>
                          <SelectTrigger className="w-32 h-9 font-sans app-body-text">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {!regionOptions.includes(regionValue) && regionValue && (
                              <SelectItem value={regionValue}>{regionValue}</SelectItem>
                            )}
                            {regionOptions.map((r) => (
                              <SelectItem key={r} value={r}>{r}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button size="sm" onClick={handleUpdateRegion}>Save</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingRegion(false)}>Cancel</Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="app-body-text">{pick(gatewayDetail, 'region') ?? '—'}</span>
                        <Button size="sm" variant="ghost" onClick={startEditRegion}>Edit</Button>
                      </div>
                    )}
                  </div>

                  <div className="border-t pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="app-body-text font-medium">Ignore Data</p>
                        <p className="app-metadata-text text-muted-foreground">When on, LORIOT accepts this gateway's uplinks without processing them.</p>
                      </div>
                      <Switch
                        checked={!!pick(gatewayDetail, 'ignore', 'ignoreData', 'ignore_data')}
                        disabled={updatingIgnoreData}
                        onCheckedChange={handleToggleIgnoreData}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="app-body-text font-medium">Community Access</p>
                        <p className="app-metadata-text text-muted-foreground">Not yet wired to a backend endpoint — read-only.</p>
                      </div>
                      <Switch checked={!!pick(gatewayDetail, 'communityAccess', 'community_access')} disabled />
                    </div>
                  </div>

                  {gatewayAntennas.length > 0 && (
                    <div className="border-t pt-4">
                      <p className="app-metadata-text font-semibold text-muted-foreground uppercase mb-2">Antennas</p>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                          <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Tx Gain</TableHead>
                            <TableHead>Radiobands</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {gatewayAntennas.map((ant, idx) => {
                            const antennaId = pick(ant, 'id') ?? idx;
                            return (
                              <TableRow key={idx}>
                                <TableCell>{antennaId}</TableCell>
                                <TableCell>
                                  {editingAntennaId === antennaId ? (
                                    <div className="flex items-center gap-1.5">
                                      <Select
                                        value={String(txGainValue)}
                                        onValueChange={(val) => setTxGainValue(Number(val))}
                                      >
                                        <SelectTrigger className="w-24 h-8 app-body-text">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {TX_GAIN_OPTIONS.map((db) => (
                                            <SelectItem key={db} value={String(db)}>{db} dB</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <Button
                                        size="icon" variant="ghost" className="h-7 w-7 text-success"
                                        onClick={handleUpdateTxGain} disabled={updatingTxGain}
                                      >
                                        <Check className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        size="icon" variant="ghost" className="h-7 w-7 text-destructive"
                                        onClick={() => setEditingAntennaId(null)} disabled={updatingTxGain}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <span>{pick(ant, 'txgain') ?? '—'} dB</span>
                                      <button
                                        type="button"
                                        className="text-primary hover:underline app-metadata-text"
                                        onClick={() => startEditTxGain(antennaId, pick(ant, 'txgain') ?? 0)}
                                      >
                                        Change TX
                                      </button>
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell>{(pick(ant, 'radiobands') ?? []).join(', ') || '—'}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                      </div>
                    </div>
                  )}

                  {gatewayDetail && <RawResponseDetails data={gatewayDetail} />}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {view === 'certificates' && (
        <div className="space-y-4 -mt-2">
          <Button variant="ghost" size="sm" onClick={() => setView('gateway')} className="-ml-2">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Gateway
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <Card className="lg:col-span-1 min-w-0">
              <CardHeader>
                <CardTitle className="app-card-title">LNS Certificates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="app-metadata-text uppercase text-muted-foreground">Network Server Address</Label>
                  <div className="flex items-center justify-between mt-1 border rounded-md px-3 py-2">
                    <span className="app-body-text truncate">{pick(caCertificate, 'network_server_address') ?? '—'}</span>
                    {pick(caCertificate, 'network_server_address') && <CopyButton text={pick(caCertificate, 'network_server_address')} />}
                  </div>
                </div>
                <div>
                  <Label className="app-metadata-text uppercase text-muted-foreground">Network Server Port</Label>
                  <div className="flex items-center justify-between mt-1 border rounded-md px-3 py-2">
                    <span className="app-body-text">{pick(caCertificate, 'network_server_port') ?? '—'}</span>
                    {pick(caCertificate, 'network_server_port') != null && <CopyButton text={String(pick(caCertificate, 'network_server_port'))} />}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="lg:col-span-3 space-y-6 min-w-0">
              <Card>
                <CardHeader>
                  <CardTitle className="app-card-title flex items-center gap-2"><FileText className="h-4 w-4" /> TLS CA Certificate</CardTitle>
                  <CardDescription>Shared root certificate — verifies the LORIOT network server's identity.</CardDescription>
                </CardHeader>
                <CardContent>
                  {certificatesLoading ? (
                    <Skeleton className="h-20 w-full" />
                  ) : caCertificate ? (
                    <div className="flex items-start justify-between gap-4">
                      <pre className="app-metadata-text font-mono bg-muted p-3 rounded-md overflow-x-auto min-w-0 flex-1 max-h-40 overflow-y-auto">
                        {pick(caCertificate, 'certificate', 'cert') ?? JSON.stringify(caCertificate)}
                      </pre>
                      <CopyButton text={pick(caCertificate, 'certificate', 'cert') ?? JSON.stringify(caCertificate)} />
                    </div>
                  ) : (
                    <p className="app-body-text text-muted-foreground">Could not load the CA certificate.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="app-card-title flex items-center gap-2"><KeyRound className="h-4 w-4" /> TLS Certificate</CardTitle>
                  <CardDescription>This gateway's own mTLS client certificate.</CardDescription>
                </CardHeader>
                <CardContent>
                  {certificatesLoading ? (
                    <Skeleton className="h-20 w-full" />
                  ) : gatewayCertificateExists && gatewayCertificate ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 app-body-text">
                        <div>
                          <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Common Name</p>
                          <p className="mt-0.5 font-mono app-metadata-text truncate">{pick(gatewayPkiInfo, 'commonName') ?? '—'}</p>
                        </div>
                        <div>
                          <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Expiration Date</p>
                          <p className="mt-0.5">
                            {pick(gatewayPkiInfo, 'validity')?.end
                              ? new Date(pick(gatewayPkiInfo, 'validity').end).toLocaleString()
                              : '—'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start justify-between gap-4">
                        <pre className="app-metadata-text font-mono bg-muted p-3 rounded-md overflow-x-auto min-w-0 flex-1 max-h-40 overflow-y-auto">
                          {pick(gatewayCertificate, 'certificate', 'cert') ?? JSON.stringify(gatewayCertificate)}
                        </pre>
                        <CopyButton text={pick(gatewayCertificate, 'certificate', 'cert') ?? JSON.stringify(gatewayCertificate)} />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button variant="destructive" size="sm" className="w-full sm:w-auto" onClick={handleRevokeCertificate} disabled={certificateWorking}>
                          <Ban className="h-4 w-4 mr-1" /> {certificateWorking ? 'Working...' : 'Revoke TLS Certificate'}
                        </Button>
                        <Button size="sm" className="w-full sm:w-auto" onClick={handleGenerateCertificate} disabled={certificateWorking}>
                          <RefreshCw className="h-4 w-4 mr-1" /> {certificateWorking ? 'Working...' : 'Renew TLS Certificate'}
                        </Button>
                      </div>
                      {gatewayPkiInfo && <RawResponseDetails data={gatewayPkiInfo} />}
                    </div>
                  ) : (
                    <div className="text-center py-6 space-y-3">
                      <p className="app-body-text text-muted-foreground">No TLS Certificate created yet</p>
                      <Button onClick={handleGenerateCertificate} disabled={certificateWorking}>
                        {certificateWorking ? 'Generating...' : 'Generate TLS Certificate'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* --- New certificate modal (shows the one-time private key right after generation) --- */}
      <Dialog open={!!generatedCertModal} onOpenChange={(o) => !o && setGeneratedCertModal(null)}>
        <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New TLS certificate created</DialogTitle>
            <DialogDescription>Copy the private key now — it will not be shown again once you close this dialog.</DialogDescription>
          </DialogHeader>
          {generatedCertModal && (
            <div className="space-y-4 min-w-0">
              <div className="grid grid-cols-2 gap-4 app-body-text">
                <div className="min-w-0">
                  <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Common Name</p>
                  <p className="mt-0.5 font-mono app-metadata-text truncate">{pick(generatedCertModal, 'info')?.commonName ?? '—'}</p>
                </div>
                <div className="min-w-0">
                  <p className="app-metadata-text font-semibold text-muted-foreground uppercase">Expiration Date</p>
                  <p className="mt-0.5">
                    {pick(generatedCertModal, 'info')?.validity?.end
                      ? new Date(pick(generatedCertModal, 'info').validity.end).toLocaleString()
                      : '—'}
                  </p>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="app-metadata-text uppercase text-muted-foreground">TLS Certificate</Label>
                  <CopyButton text={pick(generatedCertModal, 'certificate', 'cert') ?? ''} />
                </div>
                <pre className="app-metadata-text font-mono bg-muted p-3 rounded-md overflow-x-auto max-h-40 overflow-y-auto">
                  {pick(generatedCertModal, 'certificate', 'cert') ?? '—'}
                </pre>
              </div>
              {pick(generatedCertModal, 'clientKey', 'privateKey', 'private_key') && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="app-metadata-text uppercase text-muted-foreground">TLS Private Key</Label>
                    <CopyButton text={pick(generatedCertModal, 'clientKey', 'privateKey', 'private_key')} />
                  </div>
                  <pre className="app-metadata-text font-mono bg-muted p-3 rounded-md overflow-x-auto max-h-40 overflow-y-auto">
                    {pick(generatedCertModal, 'clientKey', 'privateKey', 'private_key')}
                  </pre>
                </div>
              )}
              <p className="app-metadata-text text-muted-foreground">TLS Private Key will disappear once you close this dialog.</p>
              <RawResponseDetails data={generatedCertModal} />
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setGeneratedCertModal(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Configure edit dialogs — controlled externally (open/onOpenChange) since
// they're triggered from DropdownMenuItem clicks, not a DialogTrigger.
// ─────────────────────────────────────────────────────────────────────────────

function EditNetworkNameDialog({
  open, onOpenChange, initialName, onSubmit,
}: { open: boolean; onOpenChange: (open: boolean) => void; initialName: string; onSubmit: (name: string) => Promise<void> | void }) {
  const [name, setName] = useState(initialName);
  useEffect(() => { if (open) setName(initialName); }, [open, initialName]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try { await onSubmit(name); } finally { setSubmitting(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader><DialogTitle>Edit Network Name</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid gap-2">
            <Label htmlFor="edit-name">Name</Label>
            <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditNetworkLocationDialog({
  open, onOpenChange, initialLocation, onSubmit,
}: {
  open: boolean; onOpenChange: (open: boolean) => void;
  initialLocation: { address?: string; city?: string; country?: string; zip?: string };
  onSubmit: (address: string, city: string, country: string, zip: string) => Promise<void> | void;
}) {
  const [form, setForm] = useState({ address: '', city: '', country: '', zip: '' });
  useEffect(() => {
    if (open) {
      setForm({
        address: initialLocation.address ?? '',
        city: initialLocation.city ?? '',
        country: initialLocation.country ?? '',
        zip: initialLocation.zip ?? '',
      });
    }
  }, [open, initialLocation]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try { await onSubmit(form.address, form.city, form.country, form.zip); } finally { setSubmitting(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader><DialogTitle>Edit Network Location</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid gap-2">
            <Label htmlFor="edit-address">Address</Label>
            <Input id="edit-address" value={form.address} onChange={(e) => setForm(p => ({ ...p, address: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-city">City</Label>
              <Input id="edit-city" value={form.city} onChange={(e) => setForm(p => ({ ...p, city: e.target.value }))} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-country">Country Code</Label>
              <Input id="edit-country" value={form.country} onChange={(e) => setForm(p => ({ ...p, country: e.target.value }))} maxLength={2} className="uppercase" required />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="edit-zip">ZIP Code</Label>
            <Input id="edit-zip" value={form.zip} onChange={(e) => setForm(p => ({ ...p, zip: e.target.value }))} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditNetworkVisibilityDialog({
  open, onOpenChange, initialVisibility, onSubmit,
}: { open: boolean; onOpenChange: (open: boolean) => void; initialVisibility: string; onSubmit: (visibility: string) => Promise<void> | void }) {
  const [visibility, setVisibility] = useState(initialVisibility);
  useEffect(() => { if (open) setVisibility(initialVisibility); }, [open, initialVisibility]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try { await onSubmit(visibility); } finally { setSubmitting(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader><DialogTitle>Edit Network Visibility</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid gap-2">
            <Label htmlFor="edit-visibility">Visibility</Label>
            <Select value={visibility} onValueChange={setVisibility}>
              <SelectTrigger id="edit-visibility" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="public">Public</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TransferGatewayDialog({
  open, onOpenChange, currentNetworkId, currentNetworkName, selectedGateways, onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentNetworkId: string;
  currentNetworkName: string;
  selectedGateways: LoriotGateway[];
  onSubmit: (destinationHexId: string) => Promise<void> | void;
}) {
  const [networks, setNetworks] = useState<LoriotNetwork[]>([]);
  const [loading, setLoading] = useState(false);
  const [destinationId, setDestinationId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDestinationId(null);
    const fetchNetworks = async () => {
      setLoading(true);
      try {
        const res = await getNetworksWithPagination(100);
        if (!res.ok) throw new Error('Failed to load networks.');
        const data = await res.json();
        const list: LoriotNetwork[] = Array.isArray(data) ? data : (data?.networks ?? []);
        setNetworks(list.filter(n => getNetworkId(n) !== currentNetworkId));
      } catch (e: any) {
        toast.error(e.message || 'Failed to load destination networks.');
        setNetworks([]);
      } finally {
        setLoading(false);
      }
    };
    fetchNetworks();
  }, [open, currentNetworkId]);

  const handleSubmit = async () => {
    if (!destinationId) return;
    setSubmitting(true);
    try { await onSubmit(destinationId); } finally { setSubmitting(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select the destination network</DialogTitle>
          <DialogDescription>
            Select the network where you want to transfer your gateway(s) from "{currentNetworkName}".
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {loading ? (
            <Skeleton className="h-12 w-full" />
          ) : networks.length === 0 ? (
            <p className="app-body-text text-muted-foreground py-4">No other networks available to transfer to.</p>
          ) : (
            networks.map((network) => {
              const id = getNetworkId(network);
              const gateways = pick(network, 'gateways', 'gatewaysCount');
              const gatewayCount = Array.isArray(gateways) ? gateways.length : (typeof gateways === 'number' ? gateways : 0);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDestinationId(id)}
                  className={`w-full text-left border rounded-md p-3 flex items-center justify-between transition-colors ${destinationId === id ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}
                >
                  <div>
                    <p className="app-body-text font-medium">{getNetworkName(network)}</p>
                    <p className="app-metadata-text text-muted-foreground">{gatewayCount} Gateways</p>
                  </div>
                  <span className="app-metadata-text font-mono text-muted-foreground">{id}</span>
                </button>
              );
            })
          )}
        </div>

        <div className="border-t pt-4">
          <p className="app-body-text font-medium mb-2">
            Review the gateway(s) selected for transfer from "{currentNetworkName}"
          </p>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Gateway EUI</TableHead>
                <TableHead>Model</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {selectedGateways.map((gw) => {
                const eui = getGatewayEui(gw);
                return (
                  <TableRow key={eui}>
                    <TableCell>{getGatewayTitle(gw)}</TableCell>
                    <TableCell className="font-mono app-body-text">{eui}</TableCell>
                    <TableCell>{pick(gw, 'model', 'base') ?? '—'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
          <p className="app-metadata-text text-muted-foreground mt-2">
            Showing selected gateway(s) 1 to {selectedGateways.length} of {selectedGateways.length}
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button type="button" onClick={handleSubmit} disabled={!destinationId || submitting}>
            {submitting ? 'Transferring...' : 'Transfer Gateway'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default Networks;
