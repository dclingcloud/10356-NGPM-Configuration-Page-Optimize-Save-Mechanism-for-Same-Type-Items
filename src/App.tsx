/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Search,
  Maximize,
  User,
  Settings,
  Compass,
  BarChart2,
  Cloud,
  Share2,
  Bell,
  Monitor,
  LayoutGrid,
  ArrowLeftRight,
  TrendingUp,
  Code2,
  Activity,
  Video,
  Shield,
  Scale,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Pencil,
  Trash2,
  Server,
  Pause,
  Play,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { INITIAL_PROBES } from './mockData';
import { ProbeRow, ProbeFullConfig, FieldChangeRecord } from './types';
import { ProbeConfigModal } from './components/ProbeConfigModal';

const PRIMARY_NAV = [
  { id: 'search', label: '智搜', icon: Compass },
  { id: 'trace', label: '智溯', icon: BarChart2 },
  { id: 'cloud', label: '逸云', icon: Cloud },
  { id: 'topo', label: '拓扑', icon: Share2 },
  { id: 'alarm', label: '告警', icon: Bell },
  { id: 'monitor', label: '监控', icon: Monitor },
  { id: 'screen', label: '大屏', icon: LayoutGrid },
  { id: 'trade', label: '交易', icon: ArrowLeftRight },
  { id: 'sec', label: '证券', icon: TrendingUp },
  { id: 'decode', label: '解码', icon: Code2 },
  { id: 'config', label: '配置', icon: SlidersHorizontal, active: true },
  { id: 'netflow', label: 'NetFlow', icon: Activity },
  { id: 'av', label: '音视频', icon: Video },
  { id: 'fw', label: '防火墙', icon: Shield },
  { id: 'load', label: '负载', icon: Scale },
];

const SECONDARY_MENU = [
  {
    group: '管理',
    items: [
      { id: 'probe_mgmt', label: '探针管理', active: true },
      { id: 'iface_mgmt', label: '接口管理' },
      { id: 'probe_health', label: '探针健康' },
      { id: 'probe_inspect', label: '探针巡检' },
    ],
  },
  {
    group: '配置',
    items: [
      { id: 'app_cfg', label: '应用配置' },
      { id: 'vlink_cfg', label: '虚链路配置' },
      { id: 'agroup_cfg', label: '分析组配置' },
      { id: 'pcap_cfg', label: '载包配置' },
      { id: 'local_net_cfg', label: '本地网络配置' },
    ],
  },
  {
    group: '转发',
    items: [{ id: 'data_fwd', label: '数据转发' }],
  },
  {
    group: '数据',
    items: [
      { id: 'replay_analysis', label: '回放分析' },
      { id: 'rt_baseline', label: '实时基线' },
      { id: 'smart_baseline', label: '智能基线' },
    ],
  },
  {
    group: '用户',
    items: [
      { id: 'perm_group', label: '权限组配置' },
      { id: 'user_cfg', label: '用户配置' },
      { id: 'sec_policy', label: '安全策略' },
      { id: 'login_mgmt', label: '登录用户管理' },
      { id: 'third_auth', label: '第三方验证配置' },
    ],
  },
  {
    group: '系统',
    items: [
      { id: 'integration', label: '集成' },
      { id: 'sys_cfg', label: '系统配置' },
      { id: 'cron_task', label: '定时任务' },
    ],
  },
];

export default function App() {
  const [probes, setProbes] = useState<ProbeRow[]>(INITIAL_PROBES);
  const [selectedProbeId, setSelectedProbeId] = useState<number | null>(1);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeSubPageTab, setActiveSubPageTab] = useState<'probe' | 'version'>(
    'probe'
  );
  const [saveToast, setSaveToast] = useState<{
    probeName: string;
    changeCount: number;
    details: FieldChangeRecord[];
  } | null>(null);

  const activeProbe =
    probes.find((p) => p.id === selectedProbeId) || probes[0];

  const handleOpenConfig = (probeId: number) => {
    setSelectedProbeId(probeId);
    setIsModalOpen(true);
  };

  const handleSaveConfig = (
    newConfig: ProbeFullConfig,
    changes: FieldChangeRecord[]
  ) => {
    setProbes((prev) =>
      prev.map((p) => {
        if (p.id !== activeProbe.id) return p;
        return {
          ...p,
          name: newConfig.basic.probeName || p.name,
          ip: newConfig.basic.probeIp || p.ip,
          syncStatus: changes.length > 0 ? 'pending' : p.syncStatus,
          config: newConfig,
        };
      })
    );
    setIsModalOpen(false);
    setSaveToast({
      probeName: newConfig.basic.probeName,
      changeCount: changes.length,
      details: changes,
    });
  };

  const filteredProbes = probes.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.ip.includes(searchQuery)
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#e9edf2] font-sans select-none">
      {/* Top Black Header Bar */}
      <header className="h-[36px] bg-[#0b0c10] text-white flex items-center justify-between px-3 shrink-0 z-20">
        <div className="flex items-center space-x-2">
          <span className="font-bold tracking-wider text-[17px] text-[#d9d9d9] font-mono">
            NGPM
          </span>
        </div>
        <div className="flex items-center space-x-4 text-[#a6adb4] text-[13px]">
          <button
            type="button"
            className="hover:text-white transition-colors cursor-pointer"
            title="全局搜索"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="hover:text-white transition-colors cursor-pointer"
            title="全屏切换"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
          <div className="flex items-center space-x-1.5 hover:text-white cursor-pointer">
            <User className="w-3.5 h-3.5" />
            <span className="text-[12px]">admin</span>
          </div>
        </div>
      </header>

      {/* Main Content Area below Top Bar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Leftmost Dark Primary Navigation Rail */}
        <aside className="w-[54px] bg-[#0d1017] text-[#8c95a6] flex flex-col items-center py-1 shrink-0 justify-between z-10">
          <div className="w-full flex flex-col items-center space-y-0.5 overflow-y-auto no-scrollbar">
            {PRIMARY_NAV.map((item) => {
              const IconComponent = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`w-full py-1.5 flex flex-col items-center justify-center transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#1890ff] text-white'
                      : 'hover:text-white hover:bg-white/5'
                  }`}
                >
                  <IconComponent className="w-4 h-4 mb-0.5 stroke-[1.75]" />
                  <span className="text-[11px] leading-tight scale-95">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="pt-1 pb-1 text-[#6c7587] hover:text-white cursor-pointer">
            <ChevronLeft className="w-3.5 h-3.5" />
          </div>
        </aside>

        {/* Right Side: Breadcrumb + Secondary Sidebar + Workspace */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Breadcrumb Bar */}
          <div className="h-[42px] bg-[#e9edf2] px-4 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-full bg-[#3b4e6d] text-white flex items-center justify-center shadow-xs">
                <Settings className="w-3.5 h-3.5" />
              </div>
              <span className="text-[16px] font-bold text-[#303133]">配置</span>
              <span className="text-[#909399] text-[13px]">/</span>
              <span className="text-[#1890ff] text-[13px]">管理</span>
              <span className="text-[#909399] text-[13px]">/</span>
              <span className="text-[#1890ff] text-[13px] font-medium">
                探针管理
              </span>
            </div>

            {/* Quick Re-open Modal CTA when closed */}
            {!isModalOpen && (
              <button
                type="button"
                onClick={() => handleOpenConfig(activeProbe.id)}
                className="px-3 py-1 rounded-[3px] bg-[#1890ff] hover:bg-[#40a9ff] text-white text-[12px] font-medium shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>打开「{activeProbe.name}」探针配置弹窗</span>
              </button>
            )}
          </div>

          {/* Save Confirmation Notification Banner */}
          {saveToast && (
            <div className="mx-4 mb-2 px-4 py-2.5 bg-[#f6ffed] border border-[#b7eb8f] rounded-[4px] flex items-center justify-between text-[13px] text-[#389e0d] shadow-xs">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#52c41a] shrink-0" />
                <span>
                  探针 <strong>{saveToast.probeName}</strong> 配置已保存！
                  {saveToast.changeCount > 0 ? (
                    <>
                      共更新 <strong>{saveToast.changeCount}</strong> 项配置（
                      {saveToast.details
                        .slice(0, 4)
                        .map(
                          (d) =>
                            `${d.fieldLabel}: ${d.oldValue} → ${d.newValue}`
                        )
                        .join('；')}
                      {saveToast.details.length > 4 ? ' 等' : ''}）。
                    </>
                  ) : (
                    '未检测到配置项变动。'
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSaveToast(null)}
                className="text-[12px] text-[#389e0d] hover:underline ml-4 cursor-pointer"
              >
                知道了
              </button>
            </div>
          )}

          {/* Secondary Menu + Main Table Card */}
          <div className="flex-1 flex px-3 pb-3 space-x-3 overflow-hidden">
            {/* Secondary White/Gray Sidebar */}
            <div className="w-[180px] bg-white rounded-[4px] shadow-xs border border-[#e4e7ed] overflow-y-auto py-2 shrink-0">
              {SECONDARY_MENU.map((section) => (
                <div key={section.group} className="mb-2">
                  <div className="px-3.5 py-1.5 flex items-center justify-between text-[12px] font-bold text-[#303133]">
                    <span>{section.group}</span>
                    <ChevronUp className="w-3 h-3 text-[#606266]" />
                  </div>
                  <div className="space-y-0.5">
                    {section.items.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => {
                          if (sub.id === 'probe_mgmt') {
                            setIsModalOpen(true);
                          }
                        }}
                        className={`px-4 py-1.5 text-[12px] flex items-center justify-between cursor-pointer transition-colors ${
                          sub.active
                            ? 'bg-[#bae7ff] text-[#1890ff] border-r-[3px] border-[#1890ff] font-medium'
                            : 'text-[#606266] hover:bg-[#f5f7fa] hover:text-[#1890ff]'
                        }`}
                      >
                        <span>{sub.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Right Workspace Panel */}
            <div className="flex-1 bg-white rounded-[4px] shadow-xs border border-[#e4e7ed] flex flex-col justify-between p-4 overflow-hidden">
              <div className="space-y-4 overflow-y-auto">
                {/* Top Sub-tabs: 探针管理 / 版本信息 */}
                <div className="inline-flex rounded-[3px] border border-[#dcdfe6] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setActiveSubPageTab('probe')}
                    className={`px-4 py-1.5 text-[13px] cursor-pointer transition-colors ${
                      activeSubPageTab === 'probe'
                        ? 'border border-[#1890ff] text-[#1890ff] bg-white font-medium'
                        : 'text-[#606266] bg-white hover:text-[#1890ff]'
                    }`}
                  >
                    探针管理
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubPageTab('version')}
                    className={`px-4 py-1.5 text-[13px] border-l border-[#dcdfe6] cursor-pointer transition-colors ${
                      activeSubPageTab === 'version'
                        ? 'border border-[#1890ff] text-[#1890ff] bg-white font-medium'
                        : 'text-[#606266] bg-white hover:text-[#1890ff]'
                    }`}
                  >
                    版本信息
                  </button>
                </div>

                {/* Section 1: 中控 */}
                <div className="space-y-2">
                  <h3 className="text-[13px] font-bold text-[#303133]">中控</h3>
                  <div className="border-t border-b border-[#ebeef5]">
                    <table className="w-full text-left border-collapse text-[12px]">
                      <thead>
                        <tr className="bg-[#f5f7fa] text-[#606266] border-b border-[#ebeef5] h-[34px]">
                          <th className="px-4 font-normal w-20">序号</th>
                          <th className="px-4 font-normal">中控IP地址</th>
                          <th className="px-4 font-normal">版本</th>
                          <th className="px-4 font-normal">最近更新时间</th>
                          <th className="px-4 font-normal text-center w-28">
                            操作
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="h-[36px] text-[#606266] hover:bg-[#f5f7fa]">
                          <td className="px-4">1</td>
                          <td className="px-4">172.17.3.2</td>
                          <td className="px-4">V6.4.2.108</td>
                          <td className="px-4">2026-12-02 15:54:51</td>
                          <td className="px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenConfig(1)}
                              className="text-[#606266] hover:text-[#1890ff] p-1 cursor-pointer"
                              title="配置中控探针"
                            >
                              <Server className="w-3.5 h-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 2: 探针 */}
                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-bold text-[#303133]">
                      探针
                    </h3>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleOpenConfig(activeProbe.id)}
                        className="h-[28px] px-3 rounded-[3px] bg-[#1890ff] hover:bg-[#40a9ff] text-white text-[12px] cursor-pointer transition-colors"
                      >
                        新增探针
                      </button>
                      <button
                        type="button"
                        className="h-[28px] px-3 rounded-[3px] border border-[#dcdfe6] bg-[#f5f7fa] hover:bg-[#e4e7ed] text-[#606266] text-[12px] cursor-pointer transition-colors"
                      >
                        批量同步
                      </button>
                      <button
                        type="button"
                        className="h-[28px] px-3 rounded-[3px] border border-[#dcdfe6] bg-[#f5f7fa] hover:bg-[#e4e7ed] text-[#606266] text-[12px] cursor-pointer transition-colors"
                      >
                        批量删除
                      </button>
                      <div className="relative w-[210px]">
                        <Search className="w-3.5 h-3.5 text-[#c0c4cc] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="搜索探针名称或IP，回车查询"
                          className="w-full h-[28px] pl-8 pr-2.5 text-[12px] border border-[#dcdfe6] rounded-[3px] outline-none focus:border-[#1890ff] text-[#606266] placeholder:text-[#c0c4cc]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Probes Table */}
                  <div className="border-t border-b border-[#ebeef5]">
                    <table className="w-full text-left border-collapse text-[12px]">
                      <thead>
                        <tr className="bg-[#f5f7fa] text-[#606266] border-b border-[#ebeef5] h-[34px]">
                          <th className="px-3 w-10">
                            <input
                              type="checkbox"
                              className="rounded border-[#dcdfe6]"
                            />
                          </th>
                          <th className="px-3 font-normal w-16">序号</th>
                          <th className="px-3 font-normal">探针名称</th>
                          <th className="px-3 font-normal">探针IP地址</th>
                          <th className="px-3 font-normal">版本</th>
                          <th className="px-3 font-normal text-center">同步</th>
                          <th className="px-3 font-normal text-center">
                            分析任务
                          </th>
                          <th className="px-3 font-normal text-center w-36">
                            操作
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ebeef5]">
                        {filteredProbes.map((probe, index) => (
                          <tr
                            key={probe.id}
                            className="h-[38px] text-[#606266] hover:bg-[#f5f7fa] transition-colors"
                          >
                            <td className="px-3">
                              <input
                                type="checkbox"
                                className="rounded border-[#dcdfe6]"
                              />
                            </td>
                            <td className="px-3">{index + 1}</td>
                            <td className="px-3">
                              <div className="flex items-center space-x-2">
                                {probe.type === 'datacenter' ? (
                                  <span className="w-4 h-4 rounded-xs bg-[#1890ff] text-white inline-flex items-center justify-center text-[10px] font-bold">
                                    D
                                  </span>
                                ) : (
                                  <Cloud className="w-4 h-4 text-[#1890ff] fill-[#1890ff]" />
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenConfig(probe.id)}
                                  className="text-[#303133] hover:text-[#1890ff] font-medium cursor-pointer"
                                >
                                  {probe.name}
                                </button>
                              </div>
                            </td>
                            <td className="px-3">{probe.ip}</td>
                            <td className="px-3">{probe.version}</td>
                            <td className="px-3 text-center">
                              {probe.syncStatus === 'synced' && (
                                <button
                                  type="button"
                                  className="px-2.5 py-0.5 rounded-[3px] border border-[#1890ff] text-[#1890ff] text-[12px] hover:bg-[#e6f7ff]"
                                >
                                  同步
                                </button>
                              )}
                              {probe.syncStatus === 'pending' && (
                                <button
                                  type="button"
                                  className="relative px-2.5 py-0.5 rounded-[3px] border border-[#dcdfe6] text-[#909399] text-[12px]"
                                >
                                  同步
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#f5222d] absolute -top-0.5 -right-0.5" />
                                </button>
                              )}
                            </td>
                            <td className="px-3 text-center">
                              {probe.taskStatus === 'running' && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-[3px] bg-[#198754] text-white text-[12px]">
                                  <Pause className="w-3 h-3 fill-current" />
                                  <span>运行中</span>
                                </span>
                              )}
                              {probe.taskStatus === 'stopped' && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-[3px] bg-[#f8b4b4] text-white text-[12px]">
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>已停止</span>
                                </span>
                              )}
                              {probe.taskStatus === 'none' && (
                                <span className="text-[#909399]">-</span>
                              )}
                            </td>
                            <td className="px-3 text-center">
                              <div className="inline-flex items-center space-x-2.5 text-[#606266]">
                                <button
                                  type="button"
                                  onClick={() => handleOpenConfig(probe.id)}
                                  className="hover:text-[#1890ff] cursor-pointer"
                                  title="编辑探针配置"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  className="hover:text-[#f5222d] cursor-pointer"
                                  title="删除探针"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenConfig(probe.id)}
                                  className="hover:text-[#1890ff] cursor-pointer"
                                  title="终端状态"
                                >
                                  <Server className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenConfig(probe.id)}
                                  className="hover:text-[#1890ff] cursor-pointer"
                                  title="探针配置"
                                >
                                  <Settings className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Pagination Footer */}
              <div className="pt-3 flex items-center justify-between text-[12px] text-[#606266]">
                <div>
                  本页记录从 1到{filteredProbes.length},总数{' '}
                  <strong className="font-bold text-[#303133]">
                    {filteredProbes.length}
                  </strong>
                  条
                </div>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <select className="h-[26px] pl-2.5 pr-6 border border-[#dcdfe6] rounded-[3px] text-[12px] appearance-none bg-white outline-none">
                      <option>100条/页</option>
                      <option>50条/页</option>
                      <option>20条/页</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#c0c4cc] absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <button
                    type="button"
                    className="w-[26px] h-[26px] rounded-[3px] bg-[#f4f4f5] text-[#c0c4cc] flex items-center justify-center"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    className="w-[26px] h-[26px] rounded-[3px] bg-[#1890ff] text-white flex items-center justify-center font-medium"
                  >
                    1
                  </button>
                  <button
                    type="button"
                    className="w-[26px] h-[26px] rounded-[3px] bg-[#f4f4f5] text-[#c0c4cc] flex items-center justify-center"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <span>前往</span>
                  <input
                    type="text"
                    defaultValue="1"
                    className="w-[36px] h-[26px] text-center border border-[#dcdfe6] rounded-[3px] outline-none"
                  />
                  <span>页</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Probe Configuration Modal */}
      <ProbeConfigModal
        isOpen={isModalOpen}
        probeName={activeProbe.name}
        initialConfig={activeProbe.config}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveConfig}
      />
    </div>
  );
}
