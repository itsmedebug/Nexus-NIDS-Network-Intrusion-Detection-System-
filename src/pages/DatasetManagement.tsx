// NEXUS NIDS - Dataset Management Page

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  FileText,
  Search,
  Download,
  Trash2,
  Eye,
  RefreshCw,
  CheckCircle,
  Clock,
  Database,
  ExternalLink,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { DataTable, createColumnHelper } from '../components/ui/Table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/Dialog';
import { Progress } from '../components/ui/Progress';
import { formatNumber, formatBytes, formatRelativeTime } from '../utils';
import type { Dataset, DatasetPreview } from '../types';
import {
  MOCK_DATASETS,
  DEMO_MODE_LABEL,
} from '../constants';
import { useToastHelpers } from '../hooks/useToast';

const columnHelper = createColumnHelper<Dataset>();

export function DatasetManagement() {
  const { success, error, info } = useToastHelpers();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [selectedDataset, setSelectedDataset] = React.useState<Dataset | null>(null);
  const [showPreview, setShowPreview] = React.useState(false);
  const [showUpload, setShowUpload] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadStatus, setUploadStatus] = React.useState<'idle' | 'uploading' | 'validating' | 'complete' | 'error'>('idle');
  const [uploadError, setUploadError] = React.useState('');
  const [previewData, setPreviewData] = React.useState<DatasetPreview | null>(null);

  // Mock dataset previews
  const mockPreviews: Record<string, DatasetPreview> = {
    'ds-001': {
      columns: ['Flow ID', 'Source IP', 'Destination IP', 'Source Port', 'Destination Port', 'Protocol', 'Timestamp', 'Flow Duration', 'Total Fwd Packets', 'Total Backward Packets', 'Total Length of Fwd Packets', 'Total Length of Bwd Packets', 'Fwd Packet Length Max', 'Fwd Packet Length Min', 'Fwd Packet Length Mean', 'Fwd Packet Length Std', 'Bwd Packet Length Max', 'Bwd Packet Length Min', 'Bwd Packet Length Mean', 'Bwd Packet Length Std', 'Flow Bytes/s', 'Flow Packets/s', 'Flow IAT Mean', 'Flow IAT Std', 'Flow IAT Max', 'Flow IAT Min', 'Fwd IAT Total', 'Fwd IAT Mean', 'Fwd IAT Std', 'Fwd IAT Max', 'Fwd IAT Min', 'Bwd IAT Total', 'Bwd IAT Mean', 'Bwd IAT Std', 'Bwd IAT Max', 'Bwd IAT Min', 'Fwd PSH Flags', 'Bwd PSH Flags', 'Fwd URG Flags', 'Bwd URG Flags', 'Fwd Header Length', 'Bwd Header Length', 'Min Packet Length', 'Max Packet Length', 'Packet Length Mean', 'Packet Length Std', 'Packet Length Variance', 'FIN Flag Count', 'SYN Flag Count', 'RST Flag Count', 'PSH Flag Count', 'ACK Flag Count', 'URG Flag Count', 'CWE Flag Count', 'ECE Flag Count', 'Down/Up Ratio', 'Average Packet Size', 'Avg Fwd Segment Size', 'Avg Bwd Segment Size', 'Fwd Avg Bytes/Bulk', 'Fwd Avg Packets/Bulk', 'Fwd Avg Bulk Rate', 'Bwd Avg Bytes/Bulk', 'Bwd Avg Packets/Bulk', 'Bwd Avg Bulk Rate', 'Subflow Fwd Packets', 'Subflow Fwd Bytes', 'Subflow Bwd Packets', 'Subflow Bwd Bytes', 'Init Fwd Win Byts', 'Init Bwd Win Byts', 'Fwd Act Data Pkts', 'Fwd Seg Size Min', 'Active Mean', 'Active Std', 'Active Max', 'Active Min', 'Idle Mean', 'Idle Std', 'Idle Max', 'Idle Min', 'Label'],
      sampleRows: Array.from({ length: 5 }, (_, i) => ({
        'Flow ID': `flow-${i + 1}`,
        'Source IP': `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        'Destination IP': `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        'Source Port': Math.floor(Math.random() * 65535),
        'Destination Port': [80, 443, 22, 3389][Math.floor(Math.random() * 4)],
        'Protocol': ['TCP', 'UDP'][Math.floor(Math.random() * 2)],
        'Timestamp': new Date(Date.now() - Math.random() * 86400000).toISOString(),
        'Flow Duration': Math.floor(Math.random() * 300000),
        'Total Fwd Packets': Math.floor(Math.random() * 1000),
        'Total Backward Packets': Math.floor(Math.random() * 1000),
        'Total Length of Fwd Packets': Math.floor(Math.random() * 100000),
        'Total Length of Bwd Packets': Math.floor(Math.random() * 100000),
        'Label': ['Benign', 'DoS', 'DDoS', 'PortScan', 'BruteForce'][Math.floor(Math.random() * 5)],
      })),
      rowCount: 2830743,
      missingValues: { 'Fwd Header Length': 12, 'Bwd Header Length': 8 },
      featureSummary: {
        'Flow Duration': { type: 'numeric', min: 0, max: 300000, mean: 45230, std: 67890 },
        'Total Fwd Packets': { type: 'numeric', min: 0, max: 5000, mean: 125, std: 340 },
        'Protocol': { type: 'categorical', uniqueCount: 3 },
        'Label': { type: 'categorical', uniqueCount: 15 },
      },
    },
    'ds-002': {
      columns: ['Flow ID', 'Source IP', 'Destination IP', 'Source Port', 'Destination Port', 'Protocol', 'Timestamp', 'Flow Duration', 'Total Fwd Packets', 'Total Backward Packets', 'Label'],
      sampleRows: Array.from({ length: 5 }, (_, i) => ({
        'Flow ID': `flow-${i + 1}`,
        'Source IP': `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        'Destination IP': `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        'Source Port': Math.floor(Math.random() * 65535),
        'Destination Port': [80, 443, 22, 3389][Math.floor(Math.random() * 4)],
        'Protocol': ['TCP', 'UDP'][Math.floor(Math.random() * 2)],
        'Timestamp': new Date(Date.now() - Math.random() * 86400000).toISOString(),
        'Flow Duration': Math.floor(Math.random() * 300000),
        'Total Fwd Packets': Math.floor(Math.random() * 1000),
        'Total Backward Packets': Math.floor(Math.random() * 1000),
        'Label': ['Benign', 'PortScan', 'DDoS'][Math.floor(Math.random() * 3)],
      })),
      rowCount: 170342,
      missingValues: {},
      featureSummary: {
        'Flow Duration': { type: 'numeric', min: 0, max: 150000, mean: 23450, std: 34560 },
        'Total Fwd Packets': { type: 'numeric', min: 0, max: 2000, mean: 89, std: 234 },
        'Protocol': { type: 'categorical', uniqueCount: 2 },
        'Label': { type: 'categorical', uniqueCount: 8 },
      },
    },
  };

  const handleFileUpload = (file: File) => {
    setUploadStatus('uploading');
    setUploadProgress(0);
    setUploadError('');

    // Simulate upload progress
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(interval);
          setUploadStatus('validating');
          setTimeout(() => {
            // Simulate validation
            const isValid = file.name.endsWith('.csv') && file.size < 5 * 1024 * 1024 * 1024;
            if (isValid) {
              setUploadStatus('complete');
              setUploadProgress(100);
              success('Upload Complete', `${file.name} uploaded and validated successfully`);
              setTimeout(() => {
                setShowUpload(false);
                setUploadStatus('idle');
                setUploadProgress(0);
              }, 2000);
            } else {
              setUploadStatus('error');
              setUploadError('Invalid file format or size. Please upload a CSV file under 5GB.');
              error('Upload Failed', 'Invalid file format or size');
            }
          }, 1500);
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 200);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handlePreview = (dataset: Dataset) => {
    setSelectedDataset(dataset);
    setPreviewData(mockPreviews[dataset.id] || null);
    setShowPreview(true);
  };

  const handleValidate = (dataset: Dataset) => {
    info('Validation Started', `Validating ${dataset.name}...`);
    setTimeout(() => {
      success('Validation Complete', `${dataset.name} passed all validation checks`);
    }, 2000);
  };

  const handleDownload = (dataset: Dataset) => {
    info('Download Started', `Downloading ${dataset.fileName}...`);
  };

  const handleRemove = (dataset: Dataset) => {
    if (confirm(`Are you sure you want to remove ${dataset.name}? This action cannot be undone.`)) {
      success('Dataset Removed', `${dataset.name} has been removed`);
    }
  };

  const filteredDatasets = MOCK_DATASETS.filter(dataset => {
    if (searchQuery && !dataset.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !dataset.fileName.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (statusFilter && dataset.validationStatus !== statusFilter) return false;
    return true;
  });

  const stats = {
    totalDatasets: MOCK_DATASETS.length,
    totalRecords: MOCK_DATASETS.reduce((sum, d) => sum + d.rowCount, 0),
    totalFeatures: MOCK_DATASETS.reduce((sum, d) => sum + d.featureCount, 0),
    lastUploaded: MOCK_DATASETS[MOCK_DATASETS.length - 1]?.uploadDate,
  };

  // Table columns
  const datasetColumns = [
    columnHelper.accessor('name', {
      id: 'name',
      header: 'Dataset Name',
      cell: (info) => (
        <div>
          <p className="font-medium text-nexus-textPrimary">{info.getValue()}</p>
          <p className="text-xs text-nexus-textMuted">{info.row.fileName}</p>
        </div>
      ),
    }),
    columnHelper.accessor('fileSize', {
      id: 'fileSize',
      header: 'File Size',
      cell: (info) => formatBytes(info.getValue()),
    }),
    columnHelper.accessor('rowCount', {
      id: 'rowCount',
      header: 'Rows',
      cell: (info) => formatNumber(info.getValue()),
    }),
    columnHelper.accessor('featureCount', {
      id: 'featureCount',
      header: 'Features',
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor('uploadDate', {
      id: 'uploadDate',
      header: 'Upload Date',
      cell: (info) => formatRelativeTime(info.getValue()),
    }),
    columnHelper.accessor('validationStatus', {
      id: 'validationStatus',
      header: 'Status',
      cell: ({ getValue }) => <Badge variant="status" status={getValue()}>{getValue()}</Badge>,
    }),
    columnHelper.display('actions', ({ row }) => (
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handlePreview(row); }} aria-label="Preview">
          <Eye className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleValidate(row); }} aria-label="Validate">
          <CheckCircle className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleDownload(row); }} aria-label="Download">
          <Download className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleRemove(row); }} aria-label="Remove" className="text-nexus-critical hover:text-nexus-critical">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    ), { id: 'actions', header: 'Actions' }),
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dataset Management</h1>
          <p className="page-subtitle mt-1">Manage and validate training datasets for AI threat detection models</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="demo-badge">{DEMO_MODE_LABEL}</span>
          <Button variant="primary" onClick={() => setShowUpload(true)}>
            <Upload className="w-4 h-4" />
            Upload Dataset
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="metric-card">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-nexus-textSecondary">Total Datasets</p>
                  <p className="mt-2 text-2xl font-bold text-nexus-textPrimary">{stats.totalDatasets}</p>
                </div>
                <div className="p-2 rounded-lg bg-nexus-primary/15 text-nexus-primary">
                  <Database className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="metric-card">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-nexus-textSecondary">Total Records</p>
                  <p className="mt-2 text-2xl font-bold text-nexus-textPrimary">{formatNumber(stats.totalRecords)}</p>
                </div>
                <div className="p-2 rounded-lg bg-nexus-cyan/15 text-nexus-cyan">
                  <FileText className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="metric-card">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-nexus-textSecondary">Total Features</p>
                  <p className="mt-2 text-2xl font-bold text-nexus-textPrimary">{stats.totalFeatures}</p>
                </div>
                <div className="p-2 rounded-lg bg-nexus-purple/15 text-nexus-purple">
                  <ExternalLink className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="metric-card">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-nexus-textSecondary">Last Upload</p>
                  <p className="mt-2 text-sm font-medium text-nexus-textPrimary">
                    {stats.lastUploaded ? formatRelativeTime(stats.lastUploaded) : 'Never'}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-nexus-high/15 text-nexus-high">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Upload Area */}
      <Card className="border-nexus-primary/30">
        <CardContent className="p-6">
          <div className="text-center">
            <Upload className="w-12 h-12 text-nexus-primary/50 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-nexus-textPrimary mb-2">Drag & Drop CSV File</h3>
            <p className="text-nexus-textSecondary mb-4 max-w-2xl mx-auto">
              Upload network flow datasets in CSV format. Supported formats: CICIDS2017, CICIDS2018, custom captures.
              Maximum file size: 5GB. Required columns: Flow ID, Source IP, Destination IP, Source Port, Destination Port, Protocol, Timestamp, Label.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <label className="btn-primary cursor-pointer">
                <input type="file" accept=".csv" onChange={handleFileSelect} className="sr-only" />
                <span>Browse Files</span>
              </label>
              <span className="text-sm text-nexus-textMuted">or drag and drop</span>
            </div>
            <div className="mt-4 text-xs text-nexus-textMuted space-y-1">
              <p>Expected format: CSV with header row</p>
              <p>Required columns: Flow ID, Source IP, Destination IP, Source Port, Destination Port, Protocol, Timestamp, Label</p>
              <p>Optional: 70+ network flow features for ML training</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Upload Progress Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Dataset</DialogTitle>
            <DialogDescription>Drag and drop or select a CSV file to upload</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div
              className={cn(
                'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
                uploadStatus === 'uploading' ? 'border-nexus-primary bg-nexus-primary/5' : 'border-nexus-border hover:border-nexus-primary/50'
              )}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <Upload className="w-10 h-10 text-nexus-textMuted mx-auto mb-2" />
              <p className="text-nexus-textSecondary">Drop CSV file here or click to browse</p>
              <p className="text-xs text-nexus-textMuted mt-1">Maximum 5GB • CSV format only</p>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="sr-only"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="btn-secondary mt-4 inline-flex">
                <Upload className="w-4 h-4" />
                Browse
              </label>
            </div>

            {uploadStatus !== 'idle' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-nexus-textSecondary">Upload Progress</span>
                  <span className="text-nexus-textPrimary font-mono">{Math.round(uploadProgress)}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
                <p className="text-xs text-nexus-textMuted text-center">
                  {uploadStatus === 'uploading' && 'Uploading file...'}
                  {uploadStatus === 'validating' && 'Validating dataset structure...'}
                  {uploadStatus === 'complete' && 'Upload complete!'}
                  {uploadStatus === 'error' && uploadError}
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dataset Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between py-4">
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-nexus-primary" />
              Datasets
            </CardTitle>
            <div className="flex items-center gap-2">
              <Select
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'Valid', label: 'Valid' },
                  { value: 'Invalid', label: 'Invalid' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Processing', label: 'Processing' },
                ]}
                value={statusFilter}
                onValueChange={setStatusFilter}
                placeholder="Filter by Status"
                className="w-[160px]"
              />
              <Button variant="ghost" size="sm" onClick={() => { info('Refreshing', 'Dataset list refreshed'); }}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search */}
            <div className="p-4 border-b border-nexus-border bg-nexus-elevated/30">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-textMuted" />
                <Input
                  placeholder="Search datasets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <DataTable
              columns={datasetColumns}
              data={filteredDatasets}
              searchable={false}
              pagination={true}
              pageSize={10}
              selectable={false}
              emptyMessage="No datasets found"
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Dataset Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedDataset?.name}</DialogTitle>
            <DialogDescription>{selectedDataset?.fileName} • {formatNumber(selectedDataset?.rowCount || 0)} rows • {selectedDataset?.featureCount} features</DialogDescription>
          </DialogHeader>
          {previewData && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              {/* Dataset Info */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-nexus-elevated/30 rounded-lg">
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Total Rows</p>
                  <p className="text-lg font-bold text-nexus-textPrimary">{formatNumber(previewData.rowCount)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Columns</p>
                  <p className="text-lg font-bold text-nexus-textPrimary">{previewData.columns.length}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Missing Values</p>
                  <p className="text-lg font-bold text-nexus-textPrimary">{Object.values(previewData.missingValues).reduce((a, b) => a + b, 0)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Numeric Features</p>
                  <p className="text-lg font-bold text-nexus-textPrimary">
                    {Object.values(previewData.featureSummary).filter(f => f.type === 'numeric').length}
                  </p>
                </div>
              </div>

              {/* Columns List */}
              <div>
                <h4 className="text-sm font-medium text-nexus-textPrimary mb-2">Columns ({previewData.columns.length})</h4>
                <div className="flex flex-wrap gap-2">
                  {previewData.columns.map((col, i) => (
                    <span
                      key={col}
                      className={cn(
                        'px-2 py-1 rounded text-xs font-mono border',
                        i < 5 ? 'bg-nexus-primary/15 border-nexus-primary/30 text-nexus-primary' : 'bg-nexus-elevated border-nexus-border text-nexus-textSecondary'
                      )}
                      title={col}
                    >
                      {col}
                    </span>
                  ))}
                  {previewData.columns.length > 5 && (
                    <span className="px-2 py-1 rounded text-xs font-mono bg-nexus-textMuted/10 border-nexus-border text-nexus-textMuted">
                      +{previewData.columns.length - 5} more
                    </span>
                  )}
                </div>
              </div>

              {/* Sample Data */}
              <div>
                <h4 className="text-sm font-medium text-nexus-textPrimary mb-2">Sample Records</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        {previewData.columns.slice(0, 8).map(col => (
                          <th key={col} className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">
                            {col}
                          </th>
                        ))}
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">...</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.sampleRows.map((row, rowIndex) => (
                        <tr key={rowIndex} className="border-b border-nexus-border/50">
                          {previewData.columns.slice(0, 8).map(col => (
                            <td key={col} className="px-3 py-2 text-nexus-textSecondary font-mono text-xs truncate max-w-[150px]">
                              {String(row[col] || '')}
                            </td>
                          ))}
                          <td className="px-3 py-2 text-nexus-textMuted">...</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Feature Summary */}
              <div>
                <h4 className="text-sm font-medium text-nexus-textPrimary mb-2">Feature Summary</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">Feature</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">Type</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">Unique</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">Min</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">Max</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">Mean</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border">Std</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(previewData.featureSummary).slice(0, 10).map(([feature, summary]) => (
                        <tr key={feature} className="border-b border-nexus-border/50">
                          <td className="px-3 py-2 text-nexus-textPrimary font-mono text-xs">{feature}</td>
                          <td className="px-3 py-2 text-nexus-textSecondary">{summary.type}</td>
                          <td className="px-3 py-2 text-nexus-textSecondary">{summary.uniqueCount || 'N/A'}</td>
                          <td className="px-3 py-2 text-nexus-textSecondary">{summary.min !== undefined ? summary.min : 'N/A'}</td>
                          <td className="px-3 py-2 text-nexus-textSecondary">{summary.max !== undefined ? summary.max : 'N/A'}</td>
                          <td className="px-3 py-2 text-nexus-textSecondary">{summary.mean !== undefined ? summary.mean.toFixed(2) : 'N/A'}</td>
                          <td className="px-3 py-2 text-nexus-textSecondary">{summary.std !== undefined ? summary.std.toFixed(2) : 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Missing Values */}
              {Object.keys(previewData.missingValues).length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-nexus-textPrimary mb-2">Missing Values</h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(previewData.missingValues).map(([col, count]) => (
                      <Badge key={col} variant="status" status="Invalid" className="gap-1">
                        {col}: {count}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}