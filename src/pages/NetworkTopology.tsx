// NEXUS NIDS - Network Topology Page

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  type NodeTypes,
  type EdgeTypes,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  Wifi,
  Server,
  Database,
  Globe,
  Shield,
  Monitor,
  AlertTriangle,
  Search,
  ZoomIn,
  ZoomOut,
  Maximize,
  RotateCcw,
  X,
  Activity,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Tooltip, TooltipTrigger, TooltipContent } from '../components/ui/Tooltip';
import { formatNumber, formatRelativeTime, getSeverityColor } from '../utils';
import type { NetworkNode, NodeType, Severity, NodeStatus } from '../types';
import {
  MOCK_TOPOLOGY,
  MOCK_NETWORK_EVENTS,
  DEMO_MODE_LABEL,
} from '../constants';
import { useToastHelpers } from '../hooks/useToast';

// Custom Node Components
function NetworkNodeComponent({ data, selected }: { data: NetworkNode; selected?: boolean }) {
  const statusColors = {
    normal: 'nexus-low',
    warning: 'nexus-high',
    suspicious: 'nexus-critical',
    critical: 'nexus-critical',
  };

  const typeIcons: Record<NodeType, React.ReactNode> = {
    gateway: <Wifi className="w-5 h-5" />,
    router: <Globe className="w-5 h-5" />,
    firewall: <Shield className="w-5 h-5" />,
    server: <Server className="w-5 h-5" />,
    database: <Database className="w-5 h-5" />,
    dns: <Globe className="w-5 h-5" />,
    workstation: <Monitor className="w-5 h-5" />,
    suspicious: <AlertTriangle className="w-5 h-5" />,
  };

  const statusColor = statusColors[data.status as keyof typeof statusColors] || 'nexus-low';
  const Icon = typeIcons[data.type];

  return (
    <div
      className={cn(
        'relative min-w-[180px] p-3 rounded-lg border-2 transition-all duration-200 cursor-pointer',
        'bg-nexus-card border-nexus-border',
        selected && 'border-nexus-primary shadow-lg shadow-nexus-primary/20',
        'hover:shadow-nexus-elevated'
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn('p-2 rounded-lg flex-shrink-0', `bg-${statusColor}/15`, `text-${statusColor}`)}>
          {Icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-nexus-textPrimary truncate">{data.label}</h4>
            <Badge variant="status" status={data.status} className="text-[10px] px-1.5 py-0.5">
              {data.status}
            </Badge>
          </div>
          <p className="text-xs text-nexus-textMuted font-mono truncate">{data.ip}</p>
          <p className="text-xs text-nexus-textMuted truncate">{data.hostname}</p>
          <div className="flex items-center gap-3 mt-2 text-[10px] text-nexus-textMuted">
            <span className="flex items-center gap-1">
              <Activity className="w-3 h-3" />
              {formatNumber(data.trafficVolume)}/s
            </span>
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              {data.threatCount} threats
            </span>
          </div>
        </div>
      </div>
      {/* Connection handles */}
      <Handle type="target" position={Position.Left} className="w-2 h-2 bg-nexus-border rounded-full -left-1" />
      <Handle type="source" position={Position.Right} className="w-2 h-2 bg-nexus-border rounded-full -right-1" />
      <Handle type="target" position={Position.Top} className="w-2 h-2 bg-nexus-border rounded-full -top-1" />
      <Handle type="source" position={Position.Bottom} className="w-2 h-2 bg-nexus-border rounded-full -bottom-1" />
      {/* Pulse for suspicious/critical */}
      {(data.status === 'suspicious' || data.status === 'critical') && (
        <motion.div
          className="absolute inset-0 rounded-lg border-2"
          style={{ borderColor: getSeverityColor(data.status as Severity) }}
          animate={{ boxShadow: ['0 0 0 0', '0 0 20px 5px', '0 0 0 0'] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
    </div>
  );
}

// Custom Edge Component
function NetworkEdgeComponent({ sourceX, sourceY, targetX, targetY, data }: { sourceX: number; sourceY: number; targetX: number; targetY: number; data?: { isSuspicious: boolean; protocol: string; trafficVolume: number } }) {
  const isSuspicious = data?.isSuspicious;
  const strokeColor = isSuspicious ? '#EF4444' : '#1E2A40';
  const strokeWidth = isSuspicious ? 2.5 : 1.5;
  const strokeDasharray = isSuspicious ? '5 5' : '0';

  const path = `M${sourceX} ${sourceY} L${targetX} ${targetY}`;

  return (
    <g>
      <path
        d={path}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        fill="none"
        style={{ filter: isSuspicious ? 'drop-shadow(0 0 4px #EF4444)' : 'none' }}
      />
      {isSuspicious && (
        <motion.circle
          cx={(sourceX + targetX) / 2}
          cy={(sourceY + targetY) / 2}
          r={4}
          fill="#EF4444"
          animate={{ r: [4, 8, 4], opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
    </g>
  );
}

const nodeTypes: NodeTypes = {
  network: NetworkNodeComponent,
};

const edgeTypes: EdgeTypes = {
  network: NetworkEdgeComponent,
};

export function NetworkTopology() {
  const { info } = useToastHelpers();
  const [nodes, setNodes, onNodesChange] = useNodesState(MOCK_TOPOLOGY.nodes.map(n => ({
    id: n.id,
    type: 'network',
    position: n.position || { x: 0, y: 0 },
    data: n,
  })));
  const [edges, setEdges, onEdgesChange] = useEdgesState(MOCK_TOPOLOGY.edges.map(e => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'network',
    data: { isSuspicious: e.isSuspicious, protocol: e.protocol, trafficVolume: e.trafficVolume },
    style: { strokeWidth: e.isSuspicious ? 2.5 : 1.5 },
    markerEnd: { type: MarkerType.ArrowClosed, color: e.isSuspicious ? '#EF4444' : '#1E2A40' },
  })));
  const [selectedNode, setSelectedNode] = React.useState<NetworkNode | null>(null);
  const [selectedEdge, setSelectedEdge] = React.useState<any>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState('');
  const [showSuspicious, setShowSuspicious] = React.useState(false);
  const [detailsType, setDetailsType] = React.useState<'node' | 'edge'>('node');

  const onConnect = (params: any) => {
    setEdges(eds => addEdge({ ...params, type: 'network', data: { isSuspicious: false } }, eds));
  };

  const onNodeClick = (_: React.MouseEvent, node: any) => {
    setSelectedNode(node.data);
    setSelectedEdge(null);
    setDetailsType('node');
  };

  const onEdgeClick = (_: React.MouseEvent, edge: any) => {
    setSelectedEdge(edge.data);
    setSelectedNode(null);
    setDetailsType('edge');
  };

  const onPaneClick = () => {
    setSelectedNode(null);
    setSelectedEdge(null);
  };

  const filteredNodes = nodes.filter(node => {
    const data = node.data;
    if (searchQuery && !data.label.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !data.ip.includes(searchQuery) && !data.hostname.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (typeFilter && data.type !== typeFilter) return false;
    if (showSuspicious && data.status === 'normal') return false;
    return true;
  });

  const nodeTypesList = [...new Set(nodes.map(n => n.data.type))];

  const handleFitView = () => {
    // fitView will be called via ref
  };

  const handleResetLayout = () => {
    // Reset to initial positions
    setNodes(MOCK_TOPOLOGY.nodes.map(n => ({
      id: n.id,
      type: 'network',
      position: n.position || { x: 0, y: 0 },
      data: n,
    })));
    info('Layout Reset', 'Network topology layout has been reset');
  };

  // Nodes directly connected to the selected node via topology edges
  const connectedNodes = React.useMemo(() => {
    if (!selectedNode) return [];
    const connectedIds = new Set<string>();
    MOCK_TOPOLOGY.edges.forEach(edge => {
      if (edge.source === selectedNode.id) connectedIds.add(edge.target);
      if (edge.target === selectedNode.id) connectedIds.add(edge.source);
    });
    return MOCK_TOPOLOGY.nodes.filter(n => connectedIds.has(n.id));
  }, [selectedNode]);

  // Security events involving the selected node's IP address
  const securityEvents = React.useMemo(() => {
    if (!selectedNode) return [];
    const relevantEvents = MOCK_NETWORK_EVENTS.filter(
      evt => evt.sourceIp === selectedNode.ip || evt.destinationIp === selectedNode.ip
    );
    return relevantEvents.slice(0, 6);
  }, [selectedNode]);

  const getNodeStatusColor = (status: NodeStatus) => {
    const colors: Record<NodeStatus, string> = {
      normal: '#75A88A',   // --color-ok
      warning: '#C99B59',  // --color-warning
      suspicious: '#C46A6A', // --color-critical
      critical: '#C46A6A',  // --color-critical
    };
    return colors[status] || '#7392AE'; // --color-primary
  };

  return (
    <div className="h-[calc(100vh-140px)] min-h-[600px] flex flex-col">
      {/* Toolbar */}
      <Card className="h-auto">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <span className="demo-badge">{DEMO_MODE_LABEL}</span>
              <div className="relative flex-1 sm:flex-none">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-textMuted" />
                <Input
                  placeholder="Search hosts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-full sm:w-[180px]"
                />
              </div>
              <Select
                options={[
                  { value: '', label: 'All Types' },
                  ...nodeTypesList.map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) })),
                ]}
                value={typeFilter}
                onValueChange={setTypeFilter}
                placeholder="Filter by Type"
                className="w-full sm:w-[150px]"
              />
              <label className="flex items-center gap-2 text-sm text-nexus-textSecondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showSuspicious}
                  onChange={(e) => setShowSuspicious(e.target.checked)}
                  className="w-4 h-4 rounded border-nexus-border text-nexus-primary focus:ring-nexus-primary"
                />
                <span className="whitespace-nowrap">Suspicious Only</span>
              </label>
            </div>
            <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={handleFitView} aria-label="Fit View">
                    <Maximize className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Fit View</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={handleResetLayout} aria-label="Reset Layout">
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset Layout</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" aria-label="Zoom In">
                    <ZoomIn className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom In</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" aria-label="Zoom Out">
                    <ZoomOut className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom Out</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Topology View */}
      <div className="flex-1 relative">
        <ReactFlow
          nodes={filteredNodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onEdgeClick={onEdgeClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView={true}
          attributionPosition="bottom-left"
          className="bg-nexus-bg"
        >
          <Background color="#1E2A40" gap={20} />
          <Controls position="bottom-right" />
          <MiniMap
            nodeColor={(node) => {
              const statusColors: Record<string, string> = {
                normal: '#22C55E',
                warning: '#F97316',
                suspicious: '#EF4444',
                critical: '#EF4444',
              };
              return statusColors[node.data?.status || ''] || '#3B82F6';
            }}
            maskColor="rgba(8, 13, 24, 0.8)"
          />
        </ReactFlow>
      </div>

      {/* Details Panel */}
      <AnimatePresence>
        {(selectedNode || selectedEdge) && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            transition={{ duration: 0.2 }}
            className="fixed right-0 bottom-16 top-16 z-40 w-[350px] bg-nexus-card border-l border-nexus-border shadow-nexus-elevated overflow-y-auto"
          >
            <div className="p-4 border-b border-nexus-border flex items-center justify-between">
              <h3 className="font-semibold text-nexus-textPrimary">
                {detailsType === 'node' ? 'Host Details' : 'Connection Details'}
              </h3>
              <Button variant="ghost" size="sm" onClick={() => { setSelectedNode(null); setSelectedEdge(null); }}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-4 space-y-4 max-h-[calc(100%-80px)] overflow-y-auto">
              {detailsType === 'node' && selectedNode && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-nexus-elevated/30 rounded-lg">
                    <div className="p-2 rounded-lg bg-nexus-primary/15 text-nexus-primary">
                      {selectedNode.type === 'gateway' && <Wifi className="w-5 h-5" />}
                      {selectedNode.type === 'router' && <Globe className="w-5 h-5" />}
                      {selectedNode.type === 'firewall' && <Shield className="w-5 h-5" />}
                      {selectedNode.type === 'server' && <Server className="w-5 h-5" />}
                      {selectedNode.type === 'database' && <Database className="w-5 h-5" />}
                      {selectedNode.type === 'dns' && <Globe className="w-5 h-5" />}
                      {selectedNode.type === 'workstation' && <Monitor className="w-5 h-5" />}
                      {selectedNode.type === 'suspicious' && <AlertTriangle className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="font-semibold text-nexus-textPrimary">{selectedNode.label}</h4>
                      <Badge variant="status" status={selectedNode.status}>{selectedNode.status}</Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'IP Address', value: selectedNode.ip },
                      { label: 'Hostname', value: selectedNode.hostname },
                      { label: 'Device Type', value: selectedNode.type },
                      { label: 'Status', value: selectedNode.status },
                      { label: 'Traffic Volume', value: `${formatNumber(selectedNode.trafficVolume)}/s` },
                      { label: 'Threat Count', value: selectedNode.threatCount.toString() },
                      { label: 'Last Activity', value: formatRelativeTime(selectedNode.lastActivity) },
                    ].map((item, i) => (
                      <div key={i} className="p-2 bg-nexus-elevated/30 rounded">
                        <p className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-wider">{item.label}</p>
                        <p className="text-sm font-mono text-nexus-textPrimary truncate">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 min-w-0">
                    <div className="border-t border-nexus-border/50 pt-3">
                      <h4 className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-wider mb-3">Connected Nodes</h4>
                      <div className="space-y-2 min-w-0">
                        {connectedNodes.length > 0 ? (
                          connectedNodes.map((conn, i) => (
                            <div key={i} className="flex items-center justify-between p-2 bg-nexus-elevated/30 rounded min-w-0">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: getNodeStatusColor(conn.status) }} />
                                <span className="text-xs font-medium text-nexus-textPrimary truncate">{conn.label}</span>
                              </div>
                              <Badge variant="status" status={conn.status} className="text-[10px] min-w-[48px] text-center">{conn.status}</Badge>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-nexus-textMuted text-center py-2">No directly connected nodes</p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-nexus-border/50 pt-3">
                      <h4 className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-wider mb-3">Security Events</h4>
                      <div className="space-y-2 min-w-0">
                        {securityEvents.length > 0 ? (
                          securityEvents.map((evt, i) => (
                            <div key={i} className="flex items-start gap-2 p-2 bg-nexus-elevated/30 rounded min-w-0">
                              <span className="text-xs font-mono text-nexus-textMuted w-16">{formatRelativeTime(evt.timestamp)}</span>
                              <div className="min-w-0">
                                <p className="text-xs text-nexus-textSecondary truncate">{evt.description}</p>
                                <Badge variant="severity" severity={evt.severity} className="text-[10px] mt-0.5">{evt.severity}</Badge>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-nexus-textMuted text-center py-2">No recent security events</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 border-t border-nexus-border/50 pt-3 flex items-center justify-between min-w-0">
                      <Button variant="outline" size="sm" onClick={() => { setSelectedNode(null); setSelectedEdge(null); }}>
                        <X className="w-3 h-3 flex-shrink-0" />
                        Close Details
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {detailsType === 'edge' && selectedEdge && (
                <div className="space-y-4">
                  <div className="p-3 bg-nexus-elevated/30 rounded-lg">
                    <h4 className="font-semibold text-nexus-textPrimary mb-2">Connection Details</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Protocol', value: selectedEdge.protocol },
                        { label: 'Traffic Volume', value: `${formatNumber(selectedEdge.trafficVolume)}/s` },
                        { label: 'Status', value: selectedEdge.isSuspicious ? 'Suspicious' : 'Normal' },
                      ].map((item, i) => (
                        <div key={i} className="p-2 bg-nexus-elevated/30 rounded">
                          <p className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-wider">{item.label}</p>
                          <p className="text-sm font-mono text-nexus-textPrimary">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legend */}
      <Card className="absolute bottom-4 right-4 z-10 w-[200px]">
        <CardContent className="p-3">
          <h4 className="text-xs font-semibold text-nexus-textMuted uppercase tracking-wider mb-2">Legend</h4>
          <div className="space-y-1.5 text-xs">
            {[
              { label: 'Normal', color: '#22C55E' },
              { label: 'Warning', color: '#F97316' },
              { label: 'Suspicious', color: '#EF4444' },
              { label: 'Critical', color: '#EF4444' },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-nexus-textSecondary">{item.label}</span>
              </div>
            ))}
            <div className="border-t border-nexus-border pt-2 mt-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-1 rounded" style={{ background: 'linear-gradient(90deg, #1E2A40 50%, #EF4444 50%)', backgroundSize: '10px 2px' }} />
                <span className="text-nexus-textSecondary">Suspicious Connection</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}