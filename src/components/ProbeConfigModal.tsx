import React, { useState, useMemo } from 'react';
import {
  X,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Pencil,
  Zap,
} from 'lucide-react';
import {
  BasicConfig,
  AdvancedConfig,
  OptimizationConfig,
  ProbeFullConfig,
  TabKey,
  DetailSubTab,
  FieldChangeRecord,
} from '../types';

interface ProbeConfigModalProps {
  isOpen: boolean;
  probeName: string;
  initialConfig: ProbeFullConfig;
  onClose: () => void;
  onSave: (newConfig: ProbeFullConfig, changes: FieldChangeRecord[]) => void;
}

const TAB_LABELS: Record<TabKey, string> = {
  basic: '基础配置',
  advanced: '高级配置',
  optimization: '优化配置',
};

const SECOND_LEVEL_SWITCH_LABELS: Record<
  keyof AdvancedConfig['secondLevelSwitches'],
  string
> = {
  interface1: '接口1',
  preCalc: '前置计算',
  postCalc: '后置计算',
  replay: 'Replay',
  interface5: '接口5',
  interface6: '接口6',
  interface7: '接口7',
  interface8: '接口8',
};

const DETAIL_SUB_TAB_LABELS: Record<DetailSubTab, string> = {
  host: '主机',
  ip_session: 'IP会话',
  net_session: '网络会话',
};

function cloneConfig(cfg: ProbeFullConfig): ProbeFullConfig {
  return JSON.parse(JSON.stringify(cfg));
}

export const ProbeConfigModal: React.FC<ProbeConfigModalProps> = ({
  isOpen,
  initialConfig,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('basic');
  const [draft, setDraft] = useState<ProbeFullConfig>(() =>
    cloneConfig(initialConfig)
  );
  const [baseline, setBaseline] = useState<ProbeFullConfig>(() =>
    cloneConfig(initialConfig)
  );

  // Track which tabs the user has visited/switched away from after modifying them
  const [switchedFromModifiedTabs, setSwitchedFromModifiedTabs] = useState<
    Record<TabKey, boolean>
  >({
    basic: false,
    advanced: false,
    optimization: false,
  });

  // Track toast notice when switching tabs if the previous tab had modified fields
  const [switchNotice, setSwitchNotice] = useState<{
    fromTab: TabKey;
    count: number;
    fields: string[];
  } | null>(null);

  // Collapsible panels in Advanced Config
  const [secondLevelOpen, setSecondLevelOpen] = useState(true);
  const [detailConfigOpen, setDetailConfigOpen] = useState(true);
  const [activeDetailSubTab, setActiveDetailSubTab] =
    useState<DetailSubTab>('host');

  // Re-sync if initialConfig reference changes
  React.useEffect(() => {
    setDraft(cloneConfig(initialConfig));
    setBaseline(cloneConfig(initialConfig));
    setSwitchedFromModifiedTabs({
      basic: false,
      advanced: false,
      optimization: false,
    });
    setSwitchNotice(null);
  }, [initialConfig]);

  // Compute detailed field-level changes per tab
  const changesByTab = useMemo(() => {
    const basicChanges: FieldChangeRecord[] = [];
    const advancedChanges: FieldChangeRecord[] = [];
    const optimizationChanges: FieldChangeRecord[] = [];

    // 1. Basic Config diff
    const basicFieldLabels: Record<keyof BasicConfig, string> = {
      probeName: '探针名称',
      probeIp: '探针IP',
      interfaceRealtimePrecision: '接口实时精度',
      linkLayerRealtimePrecision: '链路层实时精度',
      networkLayerRealtimePrecision: '网络层实时精度',
      appKpiPrecision: '应用KPI精度',
      dataDeduplication: '数据去重',
      ipFragmentReassembly: 'IP分片重组',
      packetDedupBuffer: '数据包去重buffer',
      vlan100msPrecision: 'VLAN百毫秒精度',
    };

    (Object.keys(basicFieldLabels) as Array<keyof BasicConfig>).forEach(
      (key) => {
        const oldVal = baseline.basic[key] || '未设置';
        const newVal = draft.basic[key] || '未设置';
        if (baseline.basic[key] !== draft.basic[key]) {
          basicChanges.push({
            tab: 'basic',
            fieldKey: `basic.${key}`,
            fieldLabel: basicFieldLabels[key],
            oldValue: oldVal,
            newValue: newVal,
          });
        }
      }
    );

    // 2. Advanced Config diff
    if (
      baseline.advanced.tapTimestampParse !== draft.advanced.tapTimestampParse
    ) {
      advancedChanges.push({
        tab: 'advanced',
        fieldKey: 'advanced.tapTimestampParse',
        fieldLabel: 'TAP时间戳解析',
        oldValue: baseline.advanced.tapTimestampParse,
        newValue: draft.advanced.tapTimestampParse,
      });
    }

    (
      Object.keys(SECOND_LEVEL_SWITCH_LABELS) as Array<
        keyof AdvancedConfig['secondLevelSwitches']
      >
    ).forEach((swKey) => {
      const oldVal = baseline.advanced.secondLevelSwitches[swKey];
      const newVal = draft.advanced.secondLevelSwitches[swKey];
      if (oldVal !== newVal) {
        advancedChanges.push({
          tab: 'advanced',
          fieldKey: `advanced.secondLevelSwitches.${swKey}`,
          fieldLabel: `基础秒级-${SECOND_LEVEL_SWITCH_LABELS[swKey]}`,
          oldValue: oldVal ? '开启' : '关闭',
          newValue: newVal ? '开启' : '关闭',
        });
      }
    });

    (['host', 'ip_session', 'net_session'] as DetailSubTab[]).forEach(
      (subKey) => {
        const subLabel = DETAIL_SUB_TAB_LABELS[subKey];
        const bSub = baseline.advanced.detailConfigs[subKey];
        const dSub = draft.advanced.detailConfigs[subKey];

        if (bSub.precision !== dSub.precision) {
          advancedChanges.push({
            tab: 'advanced',
            fieldKey: `advanced.detailConfigs.${subKey}.precision`,
            fieldLabel: `详单配置(${subLabel})-数据精度`,
            oldValue: bSub.precision,
            newValue: dSub.precision,
          });
        }
        if (bSub.minuteUpdateInterval !== dSub.minuteUpdateInterval) {
          advancedChanges.push({
            tab: 'advanced',
            fieldKey: `advanced.detailConfigs.${subKey}.minuteUpdateInterval`,
            fieldLabel: `详单配置(${subLabel})-分钟数据更新间隔`,
            oldValue: `${bSub.minuteUpdateInterval}秒`,
            newValue: `${dSub.minuteUpdateInterval}秒`,
          });
        }
        if (bSub.secondUpdateInterval !== dSub.secondUpdateInterval) {
          advancedChanges.push({
            tab: 'advanced',
            fieldKey: `advanced.detailConfigs.${subKey}.secondUpdateInterval`,
            fieldLabel: `详单配置(${subLabel})-秒级数据更新间隔`,
            oldValue: `${bSub.secondUpdateInterval}秒`,
            newValue: `${dSub.secondUpdateInterval}秒`,
          });
        }
      }
    );

    // 3. Optimization Config diff
    const optLabels: Array<{
      key: Exclude<keyof OptimizationConfig, 'pcapEditable'>;
      label: string;
      unit?: string;
    }> = [
      { key: 'pcapCacheFileSize', label: 'PCAP缓存文件大小', unit: 'MB' },
      { key: 'clickhouseMaxMemory', label: 'ClickHouse最大内存', unit: 'GB' },
      { key: 'ruleBalance', label: '规则平衡' },
      { key: 'portReuseDetection', label: '端口复用检测' },
      { key: 'pcapCompressionAlgo', label: 'PCAP压缩算法' },
      { key: 'maxConcurrentSessions', label: '最大并发会话数' },
    ];

    optLabels.forEach(({ key, label, unit }) => {
      const oldRaw = baseline.optimization[key];
      const newRaw = draft.optimization[key];
      if (oldRaw !== newRaw) {
        optimizationChanges.push({
          tab: 'optimization',
          fieldKey: `optimization.${key}`,
          fieldLabel: label,
          oldValue: oldRaw ? `${oldRaw}${unit || ''}` : '未设置',
          newValue: newRaw ? `${newRaw}${unit || ''}` : '未设置',
        });
      }
    });

    return {
      basic: basicChanges,
      advanced: advancedChanges,
      optimization: optimizationChanges,
    };
  }, [baseline, draft]);

  const allChanges = useMemo(
    () => [
      ...changesByTab.basic,
      ...changesByTab.advanced,
      ...changesByTab.optimization,
    ],
    [changesByTab]
  );

  if (!isOpen) return null;

  const isFieldModified = (fieldKey: string) =>
    allChanges.some((c) => c.fieldKey === fieldKey);

  // Handle tab switch: detect if current tab has modified content and flag it
  const handleTabSwitch = (nextTab: TabKey) => {
    if (nextTab === activeTab) return;

    const currentTabChanges = changesByTab[activeTab];
    if (currentTabChanges.length > 0) {
      setSwitchedFromModifiedTabs((prev) => ({
        ...prev,
        [activeTab]: true,
      }));
      setSwitchNotice({
        fromTab: activeTab,
        count: currentTabChanges.length,
        fields: currentTabChanges.map((c) => c.fieldLabel),
      });
    } else {
      setSwitchedFromModifiedTabs((prev) => ({
        ...prev,
        [activeTab]: false,
      }));
      // Check if any OTHER non-target tab still has modifications
      const otherModifiedTab = (
        ['basic', 'advanced', 'optimization'] as TabKey[]
      ).find((t) => t !== nextTab && changesByTab[t].length > 0);
      if (otherModifiedTab) {
        setSwitchNotice({
          fromTab: otherModifiedTab,
          count: changesByTab[otherModifiedTab].length,
          fields: changesByTab[otherModifiedTab].map((c) => c.fieldLabel),
        });
      } else {
        setSwitchNotice(null);
      }
    }

    setActiveTab(nextTab);
  };

  // Reset a single tab's changes back to baseline
  const handleResetTab = (tab: TabKey, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDraft((prev) => ({
      ...prev,
      [tab]: JSON.parse(JSON.stringify(baseline[tab])),
    }));
    setSwitchedFromModifiedTabs((prev) => ({
      ...prev,
      [tab]: false,
    }));
    if (switchNotice?.fromTab === tab) {
      setSwitchNotice(null);
    }
  };

  // All switch toggle in Advanced Config
  const allSecondLevelKeys = Object.keys(
    SECOND_LEVEL_SWITCH_LABELS
  ) as Array<keyof AdvancedConfig['secondLevelSwitches']>;

  const isAllSecondLevelChecked = allSecondLevelKeys.every(
    (k) => draft.advanced.secondLevelSwitches[k]
  );

  const handleToggleAllSecondLevel = () => {
    const nextVal = !isAllSecondLevelChecked;
    const updated = { ...draft.advanced.secondLevelSwitches };
    allSecondLevelKeys.forEach((k) => {
      updated[k] = nextVal;
    });
    setDraft((prev) => ({
      ...prev,
      advanced: {
        ...prev.advanced,
        secondLevelSwitches: updated,
      },
    }));
  };

  const handleSave = () => {
    onSave(draft, allChanges);
  };

  // Helper to render form field label with optional orange dot indicator when modified
  const renderFieldLabel = (
    label: string,
    fieldKey: string,
    hasHelp?: boolean,
    helpText?: string
  ) => {
    const modified = isFieldModified(fieldKey);
    return (
      <div className="w-[155px] shrink-0 flex items-center text-[13px] text-[#333333] select-none pr-3">
        <span className="truncate">{label}</span>
        {hasHelp && (
          <span
            className="ml-1 text-[#909399] hover:text-[#1890ff] cursor-help inline-flex items-center"
            title={helpText || `${label}说明信息`}
          >
            <HelpCircle className="w-3.5 h-3.5 fill-[#909399] text-white" />
          </span>
        )}
        {modified && (
          <span
            className="ml-1.5 w-1.5 h-1.5 rounded-full bg-[#fa8c16] shrink-0"
            title="该配置项已修改"
          />
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
      <div
        className="bg-white rounded-[4px] shadow-2xl w-[880px] max-w-[95vw] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        style={{ height: '720px', maxHeight: '92vh' }}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <div className="flex items-center">
            <h2 className="text-[15px] font-medium text-[#303133]">探针配置</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#909399] hover:text-[#303133] transition-colors p-1 rounded hover:bg-gray-100"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Tabs Bar */}
        <div className="px-6">
          <div className="flex items-center border-b border-[#e4e7ed] space-x-8 relative">
            {(['basic', 'advanced', 'optimization'] as TabKey[]).map((tab) => {
              const isActive = activeTab === tab;
              const tabChanges = changesByTab[tab];
              const hasChanges = tabChanges.length > 0;
              const showOrangeDot =
                hasChanges && (!isActive || switchedFromModifiedTabs[tab]);

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleTabSwitch(tab)}
                  className={`group relative py-3 text-[14px] font-medium transition-colors flex items-center space-x-1.5 cursor-pointer ${
                    isActive
                      ? 'text-[#1890ff]'
                      : 'text-[#303133] hover:text-[#1890ff]'
                  }`}
                >
                  <span>{TAB_LABELS[tab]}</span>

                  {/* Orange Dot Modification Indicator on Tab */}
                  {showOrangeDot && (
                    <span
                      className="w-2 h-2 rounded-full bg-[#fa8c16] shrink-0"
                      title={`${TAB_LABELS[tab]}有配置项已修改`}
                    />
                  )}

                  {/* Active bottom blue bar */}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1890ff]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Body Content */}
        <div className="flex-1 overflow-y-auto px-8 py-5">
          {/* ================= TAB 1: 基础配置 ================= */}
          {activeTab === 'basic' && (
            <div className="space-y-3.5 max-w-[760px]">
              {/* 探针名称 */}
              <div className="flex items-center">
                {renderFieldLabel('探针名称', 'basic.probeName')}
                <div className="flex-1">
                  <input
                    type="text"
                    value={draft.basic.probeName}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: { ...prev.basic, probeName: e.target.value },
                      }))
                    }
                    className={`w-full h-[32px] px-3 text-[13px] text-[#606266] rounded-[3px] border outline-none transition-colors ${
                      isFieldModified('basic.probeName')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  />
                </div>
              </div>

              {/* 探针IP */}
              <div className="flex items-center">
                {renderFieldLabel('探针IP', 'basic.probeIp')}
                <div className="flex-1">
                  <input
                    type="text"
                    value={draft.basic.probeIp}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: { ...prev.basic, probeIp: e.target.value },
                      }))
                    }
                    className={`w-full h-[32px] px-3 text-[13px] text-[#606266] rounded-[3px] border outline-none transition-colors ${
                      isFieldModified('basic.probeIp')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  />
                </div>
              </div>

              {/* 接口实时精度 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  '接口实时精度',
                  'basic.interfaceRealtimePrecision',
                  true,
                  '配置接口流量与性能指标的实时采集时间粒度'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.basic.interfaceRealtimePrecision}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          interfaceRealtimePrecision: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      isFieldModified('basic.interfaceRealtimePrecision')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="秒">秒</option>
                    <option value="分钟">分钟</option>
                    <option value="百毫秒">百毫秒</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 链路层实时精度 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  '链路层实时精度',
                  'basic.linkLayerRealtimePrecision',
                  true,
                  '配置MAC及VLAN链路层指标的实时统计粒度'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.basic.linkLayerRealtimePrecision}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          linkLayerRealtimePrecision: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      isFieldModified('basic.linkLayerRealtimePrecision')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="秒">秒</option>
                    <option value="分钟">分钟</option>
                    <option value="关闭">关闭</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 网络层实时精度 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  '网络层实时精度',
                  'basic.networkLayerRealtimePrecision',
                  true,
                  '配置IP网络层会话与主机指标的实时聚合粒度'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.basic.networkLayerRealtimePrecision}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          networkLayerRealtimePrecision: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      isFieldModified('basic.networkLayerRealtimePrecision')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="分钟">分钟</option>
                    <option value="秒">秒</option>
                    <option value="关闭">关闭</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 应用KPI精度 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  '应用KPI精度',
                  'basic.appKpiPrecision',
                  true,
                  '配置应用层交易与服务KPI指标的计算周期'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.basic.appKpiPrecision}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          appKpiPrecision: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      isFieldModified('basic.appKpiPrecision')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="分钟">分钟</option>
                    <option value="秒">秒</option>
                    <option value="5分钟">5分钟</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 数据去重 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  '数据去重',
                  'basic.dataDeduplication',
                  true,
                  '开启后将对镜像流量中的重复报文进行过滤去重'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.basic.dataDeduplication}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          dataDeduplication: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      draft.basic.dataDeduplication
                        ? 'text-[#606266]'
                        : 'text-[#c0c4cc]'
                    } ${
                      isFieldModified('basic.dataDeduplication')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="">请选择</option>
                    <option value="开启">开启</option>
                    <option value="关闭">关闭</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* IP分片重组 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  'IP分片重组',
                  'basic.ipFragmentReassembly',
                  true,
                  '开启后将对分片IP数据包进行重组还原'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.basic.ipFragmentReassembly}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          ipFragmentReassembly: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      draft.basic.ipFragmentReassembly
                        ? 'text-[#606266]'
                        : 'text-[#c0c4cc]'
                    } ${
                      isFieldModified('basic.ipFragmentReassembly')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="">请选择</option>
                    <option value="开启">开启</option>
                    <option value="关闭">关闭</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 数据包去重buffer */}
              <div className="flex items-center">
                {renderFieldLabel(
                  '数据包去重buffer',
                  'basic.packetDedupBuffer',
                  true,
                  '去重滑动窗口缓存大小（范围 16 - 1024）'
                )}
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="请输入"
                    value={draft.basic.packetDedupBuffer}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          packetDedupBuffer: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 text-[13px] text-[#606266] placeholder:text-[#c0c4cc] rounded-[3px] border outline-none transition-colors ${
                      isFieldModified('basic.packetDedupBuffer')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  />
                </div>
              </div>

              {/* VLAN百毫秒精度 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  'VLAN百毫秒精度',
                  'basic.vlan100msPrecision'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.basic.vlan100msPrecision}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        basic: {
                          ...prev.basic,
                          vlan100msPrecision: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      isFieldModified('basic.vlan100msPrecision')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="开启">开启</option>
                    <option value="关闭">关闭</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: 高级配置 ================= */}
          {activeTab === 'advanced' && (
            <div className="space-y-5 max-w-[780px]">
              {/* TAP时间戳解析 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  'TAP时间戳解析',
                  'advanced.tapTimestampParse'
                )}
                <div className="flex-1 relative">
                  <select
                    value={draft.advanced.tapTimestampParse}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        advanced: {
                          ...prev.advanced,
                          tapTimestampParse: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                      isFieldModified('advanced.tapTimestampParse')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  >
                    <option value="关闭">关闭</option>
                    <option value="开启 (cPacket)">开启 (cPacket)</option>
                    <option value="开启 (Gigamon)">开启 (Gigamon)</option>
                    <option value="开启 (Ixia)">开启 (Ixia)</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 基础秒级配置（原流量精分秒级） */}
              <div>
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center text-[13px] text-[#606266]">
                    <span>基础秒级配置（原流量精分秒级）</span>
                    <span
                      className="ml-1 text-[#909399] cursor-help"
                      title="开启指定接口的秒级流量精细化统计分析"
                    >
                      <HelpCircle className="w-3.5 h-3.5 fill-[#909399] text-white" />
                    </span>
                  </div>
                  <div className="flex-1 mx-3 border-t border-dashed border-[#dcdfe6]" />
                  <button
                    type="button"
                    onClick={() => setSecondLevelOpen(!secondLevelOpen)}
                    className="flex items-center text-[13px] text-[#1890ff] hover:text-[#40a9ff] cursor-pointer select-none"
                  >
                    <span>{secondLevelOpen ? '收起' : '展开'}</span>
                    {secondLevelOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 ml-1" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 ml-1" />
                    )}
                  </button>
                </div>

                {secondLevelOpen && (
                  <div className="pt-3 pl-0 space-y-3.5">
                    {/* 全选 Switch */}
                    <div className="flex items-center space-x-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isAllSecondLevelChecked}
                        onClick={handleToggleAllSecondLevel}
                        className={`relative inline-flex h-[20px] w-[40px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                          isAllSecondLevelChecked
                            ? 'bg-[#1890ff]'
                            : 'bg-[#dcdfe6]'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-[16px] w-[16px] transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                            isAllSecondLevelChecked
                              ? 'translate-x-[20px]'
                              : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <span className="text-[13px] text-[#303133]">全选</span>
                    </div>

                    {/* 2-Column Switch Grid */}
                    <div className="grid grid-cols-2 gap-y-3.5 gap-x-16">
                      {(
                        [
                          ['interface1', 'preCalc'],
                          ['postCalc', 'replay'],
                          ['interface5', 'interface6'],
                          ['interface7', 'interface8'],
                        ] as Array<
                          [
                            keyof AdvancedConfig['secondLevelSwitches'],
                            keyof AdvancedConfig['secondLevelSwitches']
                          ]
                        >
                      ).map(([leftKey, rightKey]) => (
                        <React.Fragment key={leftKey}>
                          {[leftKey, rightKey].map((swKey) => {
                            const checked =
                              draft.advanced.secondLevelSwitches[swKey];
                            const fieldKey = `advanced.secondLevelSwitches.${swKey}`;
                            const modified = isFieldModified(fieldKey);

                            return (
                              <div
                                key={swKey}
                                className="flex items-center space-x-3"
                              >
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={checked}
                                  onClick={() =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      advanced: {
                                        ...prev.advanced,
                                        secondLevelSwitches: {
                                          ...prev.advanced.secondLevelSwitches,
                                          [swKey]: !checked,
                                        },
                                      },
                                    }))
                                  }
                                  className={`relative inline-flex h-[20px] w-[40px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                                    checked ? 'bg-[#1890ff]' : 'bg-[#dcdfe6]'
                                  }`}
                                >
                                  <span
                                    className={`pointer-events-none inline-block h-[16px] w-[16px] transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                                      checked
                                        ? 'translate-x-[20px]'
                                        : 'translate-x-0'
                                    }`}
                                  />
                                </button>
                                <span className="text-[13px] text-[#303133] flex items-center">
                                  {SECOND_LEVEL_SWITCH_LABELS[swKey]}
                                  {modified && (
                                    <span
                                      className="ml-2 w-1.5 h-1.5 rounded-full bg-[#fa8c16]"
                                      title="该配置项已修改"
                                    />
                                  )}
                                </span>
                              </div>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 详单配置 */}
              <div className="pt-2">
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center text-[13px] text-[#606266]">
                    <span>详单配置</span>
                  </div>
                  <div className="flex-1 mx-3 border-t border-dashed border-[#dcdfe6]" />
                  <button
                    type="button"
                    onClick={() => setDetailConfigOpen(!detailConfigOpen)}
                    className="flex items-center text-[13px] text-[#1890ff] hover:text-[#40a9ff] cursor-pointer select-none"
                  >
                    <span>{detailConfigOpen ? '收起' : '展开'}</span>
                    {detailConfigOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 ml-1" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 ml-1" />
                    )}
                  </button>
                </div>

                {detailConfigOpen && (
                  <div className="pt-3 space-y-4">
                    {/* Sub-tabs: 主机 / IP会话 / 网络会话 */}
                    <div className="inline-flex rounded-[3px] overflow-hidden border border-[#dcdfe6]">
                      {(
                        ['host', 'ip_session', 'net_session'] as DetailSubTab[]
                      ).map((subKey, idx) => {
                        const isSubActive = activeDetailSubTab === subKey;
                        const subModified =
                          isFieldModified(
                            `advanced.detailConfigs.${subKey}.precision`
                          ) ||
                          isFieldModified(
                            `advanced.detailConfigs.${subKey}.minuteUpdateInterval`
                          ) ||
                          isFieldModified(
                            `advanced.detailConfigs.${subKey}.secondUpdateInterval`
                          );

                        return (
                          <button
                            key={subKey}
                            type="button"
                            onClick={() => setActiveDetailSubTab(subKey)}
                            className={`px-4 py-1.5 text-[13px] transition-colors flex items-center space-x-1.5 cursor-pointer ${
                              idx > 0 ? 'border-l border-[#dcdfe6]' : ''
                            } ${
                              isSubActive
                                ? 'bg-white text-[#1890ff] border border-[#1890ff] -m-[1px] z-10 font-medium'
                                : 'bg-white text-[#606266] hover:text-[#1890ff]'
                            }`}
                          >
                            <span>{DETAIL_SUB_TAB_LABELS[subKey]}</span>
                            {subModified && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#fa8c16]"
                                title="该子项有修改"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Detail Sub-Tab Fields */}
                    <div className="space-y-3.5">
                      {/* 数据精度 */}
                      <div className="flex items-center">
                        {renderFieldLabel(
                          '数据精度',
                          `advanced.detailConfigs.${activeDetailSubTab}.precision`,
                          true,
                          '详单数据存储与统计的时间颗粒度'
                        )}
                        <div className="flex-1 relative">
                          <select
                            value={
                              draft.advanced.detailConfigs[activeDetailSubTab]
                                .precision
                            }
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                advanced: {
                                  ...prev.advanced,
                                  detailConfigs: {
                                    ...prev.advanced.detailConfigs,
                                    [activeDetailSubTab]: {
                                      ...prev.advanced.detailConfigs[
                                        activeDetailSubTab
                                      ],
                                      precision: e.target.value,
                                    },
                                  },
                                },
                              }))
                            }
                            className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                              isFieldModified(
                                `advanced.detailConfigs.${activeDetailSubTab}.precision`
                              )
                                ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                                : 'border-[#dcdfe6] focus:border-[#1890ff]'
                            }`}
                          >
                            <option value="秒">秒</option>
                            <option value="分钟">分钟</option>
                            <option value="5分钟">5分钟</option>
                          </select>
                          <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      {/* 分钟数据更新间隔 */}
                      <div className="flex items-center">
                        {renderFieldLabel(
                          '分钟数据更新间隔',
                          `advanced.detailConfigs.${activeDetailSubTab}.minuteUpdateInterval`
                        )}
                        <div className="flex-1 relative">
                          <input
                            type="text"
                            value={
                              draft.advanced.detailConfigs[activeDetailSubTab]
                                .minuteUpdateInterval
                            }
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                advanced: {
                                  ...prev.advanced,
                                  detailConfigs: {
                                    ...prev.advanced.detailConfigs,
                                    [activeDetailSubTab]: {
                                      ...prev.advanced.detailConfigs[
                                        activeDetailSubTab
                                      ],
                                      minuteUpdateInterval: e.target.value,
                                    },
                                  },
                                },
                              }))
                            }
                            className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border outline-none transition-colors ${
                              isFieldModified(
                                `advanced.detailConfigs.${activeDetailSubTab}.minuteUpdateInterval`
                              )
                                ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                                : 'border-[#dcdfe6] focus:border-[#1890ff]'
                            }`}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-[#606266]">
                            秒
                          </span>
                        </div>
                      </div>

                      {/* 秒级数据更新间隔 */}
                      <div className="flex items-center">
                        {renderFieldLabel(
                          '秒级数据更新间隔',
                          `advanced.detailConfigs.${activeDetailSubTab}.secondUpdateInterval`
                        )}
                        <div className="flex-1 relative">
                          <input
                            type="text"
                            value={
                              draft.advanced.detailConfigs[activeDetailSubTab]
                                .secondUpdateInterval
                            }
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                advanced: {
                                  ...prev.advanced,
                                  detailConfigs: {
                                    ...prev.advanced.detailConfigs,
                                    [activeDetailSubTab]: {
                                      ...prev.advanced.detailConfigs[
                                        activeDetailSubTab
                                      ],
                                      secondUpdateInterval: e.target.value,
                                    },
                                  },
                                },
                              }))
                            }
                            className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border outline-none transition-colors ${
                              isFieldModified(
                                `advanced.detailConfigs.${activeDetailSubTab}.secondUpdateInterval`
                              )
                                ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                                : 'border-[#dcdfe6] focus:border-[#1890ff]'
                            }`}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-[#606266]">
                            秒
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= TAB 3: 优化配置 ================= */}
          {activeTab === 'optimization' && (
            <div className="space-y-4 max-w-[600px] pt-1">
              {/* PCAP缓存文件大小 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  'PCAP缓存文件大小',
                  'optimization.pcapCacheFileSize'
                )}
                <div className="flex items-center space-x-2">
                  <div className="relative w-[225px]">
                    <input
                      type="text"
                      disabled={!draft.optimization.pcapEditable}
                      value={draft.optimization.pcapCacheFileSize}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          optimization: {
                            ...prev.optimization,
                            pcapCacheFileSize: e.target.value,
                          },
                        }))
                      }
                      className={`w-full h-[32px] px-3 pr-10 text-[13px] rounded-[3px] border outline-none transition-colors ${
                        !draft.optimization.pcapEditable
                          ? 'bg-[#f5f7fa] text-[#c0c4cc] border-[#e4e7ed] cursor-not-allowed'
                          : isFieldModified('optimization.pcapCacheFileSize')
                          ? 'bg-[#fffbe6]/30 text-[#606266] border-[#faad14] focus:border-[#1890ff]'
                          : 'bg-white text-[#606266] border-[#dcdfe6] focus:border-[#1890ff]'
                      }`}
                    />
                    <span
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-[13px] ${
                        !draft.optimization.pcapEditable
                          ? 'text-[#909399]'
                          : 'text-[#606266]'
                      }`}
                    >
                      MB
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        optimization: {
                          ...prev.optimization,
                          pcapEditable: !prev.optimization.pcapEditable,
                        },
                      }))
                    }
                    className={`p-1.5 rounded hover:bg-gray-100 transition-colors cursor-pointer ${
                      draft.optimization.pcapEditable
                        ? 'text-[#1890ff]'
                        : 'text-[#909399]'
                    }`}
                    title={
                      draft.optimization.pcapEditable
                        ? '锁定PCAP缓存文件大小'
                        : '点击解锁编辑PCAP缓存文件大小'
                    }
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* ClickHouse最大内存 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  'ClickHouse最大内存',
                  'optimization.clickhouseMaxMemory'
                )}
                <div className="flex items-center space-x-2">
                  <div className="relative w-[225px]">
                    <input
                      type="text"
                      value={draft.optimization.clickhouseMaxMemory}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          optimization: {
                            ...prev.optimization,
                            clickhouseMaxMemory: e.target.value,
                          },
                        }))
                      }
                      className={`w-full h-[32px] px-3 pr-10 text-[13px] text-[#606266] rounded-[3px] border outline-none transition-colors ${
                        isFieldModified('optimization.clickhouseMaxMemory')
                          ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                          : 'border-[#dcdfe6] focus:border-[#1890ff]'
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-[#909399]">
                      GB
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        optimization: {
                          ...prev.optimization,
                          clickhouseMaxMemory:
                            prev.optimization.clickhouseMaxMemory === '64'
                              ? '60'
                              : '64',
                        },
                      }))
                    }
                    className="h-[32px] px-2.5 inline-flex items-center space-x-1 rounded-[3px] border border-[#1890ff] text-[#1890ff] hover:bg-[#e6f7ff] text-[12px] transition-colors cursor-pointer"
                    title="填入系统硬件检测推荐值 (64 GB)"
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-[#1890ff] text-white inline-flex items-center justify-center">
                      <Zap className="w-2.5 h-2.5 fill-current" />
                    </span>
                    <span>推荐值</span>
                  </button>
                </div>
              </div>

              {/* 规则平衡 */}
              <div className="flex items-center h-[32px]">
                {renderFieldLabel('规则平衡', 'optimization.ruleBalance')}
                <div className="flex items-center space-x-6">
                  {(['开启', '关闭'] as const).map((opt) => {
                    const checked = draft.optimization.ruleBalance === opt;
                    return (
                      <label
                        key={opt}
                        className="inline-flex items-center space-x-2 cursor-pointer select-none text-[13px]"
                      >
                        <input
                          type="radio"
                          name="ruleBalance"
                          checked={checked}
                          onChange={() =>
                            setDraft((prev) => ({
                              ...prev,
                              optimization: {
                                ...prev.optimization,
                                ruleBalance: opt,
                              },
                            }))
                          }
                          className="sr-only"
                        />
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${
                            checked
                              ? 'border-[#1890ff]'
                              : 'border-[#dcdfe6] hover:border-[#1890ff]'
                          }`}
                        >
                          {checked && (
                            <span className="w-2 h-2 rounded-full bg-[#1890ff]" />
                          )}
                        </span>
                        <span
                          className={
                            checked ? 'text-[#1890ff]' : 'text-[#606266]'
                          }
                        >
                          {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 端口复用检测 */}
              <div className="flex items-center h-[32px]">
                {renderFieldLabel(
                  '端口复用检测',
                  'optimization.portReuseDetection'
                )}
                <div className="flex items-center space-x-6">
                  {(['开启', '关闭'] as const).map((opt) => {
                    const checked =
                      draft.optimization.portReuseDetection === opt;
                    return (
                      <label
                        key={opt}
                        className="inline-flex items-center space-x-2 cursor-pointer select-none text-[13px]"
                      >
                        <input
                          type="radio"
                          name="portReuseDetection"
                          checked={checked}
                          onChange={() =>
                            setDraft((prev) => ({
                              ...prev,
                              optimization: {
                                ...prev.optimization,
                                portReuseDetection: opt,
                              },
                            }))
                          }
                          className="sr-only"
                        />
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${
                            checked
                              ? 'border-[#1890ff]'
                              : 'border-[#dcdfe6] hover:border-[#1890ff]'
                          }`}
                        >
                          {checked && (
                            <span className="w-2 h-2 rounded-full bg-[#1890ff]" />
                          )}
                        </span>
                        <span
                          className={
                            checked ? 'text-[#1890ff]' : 'text-[#606266]'
                          }
                        >
                          {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* PCAP压缩算法 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  'PCAP压缩算法',
                  'optimization.pcapCompressionAlgo'
                )}
                <div className="flex items-center space-x-2">
                  <div className="relative w-[225px]">
                    <select
                      value={draft.optimization.pcapCompressionAlgo}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          optimization: {
                            ...prev.optimization,
                            pcapCompressionAlgo: e.target.value,
                          },
                        }))
                      }
                      className={`w-full h-[32px] px-3 pr-8 text-[13px] text-[#606266] rounded-[3px] border appearance-none outline-none bg-white transition-colors ${
                        isFieldModified('optimization.pcapCompressionAlgo')
                          ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                          : 'border-[#dcdfe6] focus:border-[#1890ff]'
                      }`}
                    >
                      <option value="快速压缩">快速压缩</option>
                      <option value="标准压缩 (ZSTD)">标准压缩 (ZSTD)</option>
                      <option value="高压缩比 (GZIP)">高压缩比 (GZIP)</option>
                      <option value="不压缩">不压缩</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#c0c4cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <span
                    className="text-[#909399] cursor-help"
                    title="快速压缩兼顾CPU性能开销与磁盘空间占用"
                  >
                    <HelpCircle className="w-3.5 h-3.5 fill-[#909399] text-white" />
                  </span>
                </div>
              </div>

              {/* 最大并发会话数 */}
              <div className="flex items-center">
                {renderFieldLabel(
                  '最大并发会话数',
                  'optimization.maxConcurrentSessions'
                )}
                <div className="w-[225px]">
                  <input
                    type="text"
                    placeholder="请输入"
                    value={draft.optimization.maxConcurrentSessions}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        optimization: {
                          ...prev.optimization,
                          maxConcurrentSessions: e.target.value,
                        },
                      }))
                    }
                    className={`w-full h-[32px] px-3 text-[13px] text-[#606266] placeholder:text-[#c0c4cc] rounded-[3px] border outline-none transition-colors ${
                      isFieldModified('optimization.maxConcurrentSessions')
                        ? 'border-[#faad14] bg-[#fffbe6]/30 focus:border-[#1890ff]'
                        : 'border-[#dcdfe6] focus:border-[#1890ff]'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer: 取消 & 保存 (modified from 确定 to 保存 per user instructions) */}
        <div className="px-6 py-4 flex items-center justify-center space-x-3 border-t border-transparent">
          <button
            type="button"
            onClick={onClose}
            className="min-w-[68px] h-[32px] px-4 rounded-[3px] bg-[#f0f2f5] hover:bg-[#e4e7ed] text-[#606266] text-[13px] transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-w-[68px] h-[32px] px-4 rounded-[3px] bg-[#1890ff] hover:bg-[#40a9ff] active:bg-[#096dd9] text-white text-[13px] font-medium transition-colors cursor-pointer inline-flex items-center justify-center shadow-xs"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
};
