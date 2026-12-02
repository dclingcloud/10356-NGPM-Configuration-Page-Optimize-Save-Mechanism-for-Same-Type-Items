export type TabKey = 'basic' | 'advanced' | 'optimization';

export type DetailSubTab = 'host' | 'ip_session' | 'net_session';

export interface DetailSubConfig {
  precision: string;
  minuteUpdateInterval: string;
  secondUpdateInterval: string;
}

export interface BasicConfig {
  probeName: string;
  probeIp: string;
  interfaceRealtimePrecision: string;
  linkLayerRealtimePrecision: string;
  networkLayerRealtimePrecision: string;
  appKpiPrecision: string;
  dataDeduplication: string;
  ipFragmentReassembly: string;
  packetDedupBuffer: string;
  vlan100msPrecision: string;
}

export interface AdvancedConfig {
  tapTimestampParse: string;
  secondLevelSwitches: {
    interface1: boolean;
    preCalc: boolean;
    postCalc: boolean;
    replay: boolean;
    interface5: boolean;
    interface6: boolean;
    interface7: boolean;
    interface8: boolean;
  };
  detailConfigs: Record<DetailSubTab, DetailSubConfig>;
}

export interface OptimizationConfig {
  pcapCacheFileSize: string;
  pcapEditable: boolean;
  clickhouseMaxMemory: string;
  ruleBalance: '开启' | '关闭';
  portReuseDetection: '开启' | '关闭';
  pcapCompressionAlgo: string;
  maxConcurrentSessions: string;
}

export interface ProbeFullConfig {
  basic: BasicConfig;
  advanced: AdvancedConfig;
  optimization: OptimizationConfig;
}

export interface ProbeRow {
  id: number;
  name: string;
  ip: string;
  type: 'datacenter' | 'cloud';
  version: string;
  syncStatus: 'synced' | 'pending' | 'none';
  taskStatus: 'running' | 'stopped' | 'none';
  lastSyncTime: string;
  config: ProbeFullConfig;
}

export interface FieldChangeRecord {
  tab: TabKey;
  fieldKey: string;
  fieldLabel: string;
  oldValue: string;
  newValue: string;
}
