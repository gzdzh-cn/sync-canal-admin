/**
 * 配置管理页面
 */
import React, { useEffect, useState } from 'react';
import {
  Card,
  InputNumber,
  Switch,
  Input,
  Button,
  MessagePlugin,
  Divider,
} from 'tdesign-react';
import { SaveIcon, RefreshIcon } from 'tdesign-icons-react';
import * as monitorApi from '../../../services/monitor';
import type { MonitorConfig } from '../../../types/monitor';
import './index.less';

// 默认配置
const DEFAULT_CONFIG: MonitorConfig = {
  enabled: true,
  historyDays: 30,
  collectPeriod: 10,
  maxEvents: 10000,
  maxErrors: 1000,
  clickhouse: {
    host: '127.0.0.1',
    port: 8124,
    database: 'sync_monitor',
  },
};

const Config: React.FC = () => {
  const [config, setConfig] = useState<MonitorConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 加载配置
  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await monitorApi.getConfig();
      if (res.data) {
        setConfig({
          enabled: res.data.enabled ?? DEFAULT_CONFIG.enabled,
          historyDays: res.data.historyDays ?? DEFAULT_CONFIG.historyDays,
          collectPeriod: res.data.collectPeriod ?? DEFAULT_CONFIG.collectPeriod,
          maxEvents: res.data.maxEvents ?? DEFAULT_CONFIG.maxEvents,
          maxErrors: res.data.maxErrors ?? DEFAULT_CONFIG.maxErrors,
          clickhouse: {
            host: res.data.clickhouse?.host ?? DEFAULT_CONFIG.clickhouse!.host,
            port: res.data.clickhouse?.port ?? DEFAULT_CONFIG.clickhouse!.port,
            database: res.data.clickhouse?.database ?? DEFAULT_CONFIG.clickhouse!.database,
          },
        });
      }
    } catch (error) {
      MessagePlugin.error('加载配置失败');
      console.error('Failed to fetch config:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  // 保存配置
  const handleSave = async () => {
    if (!config) return;
    try {
      setSaving(true);
      const res = await monitorApi.updateConfig(config);
      if (res.data?.success) {
        MessagePlugin.success('保存成功');
        await fetchConfig();
      } else {
        MessagePlugin.error('保存失败');
      }
    } catch (error) {
      MessagePlugin.error('保存失败');
      console.error('Failed to save config:', error);
    } finally {
      setSaving(false);
    }
  };

  // 重置为默认值
  const handleReset = () => {
    setConfig({ ...DEFAULT_CONFIG });
    MessagePlugin.success('已重置为默认值');
  };

  if (loading || !config) {
    return (
      <div className="monitor-config">
        <Card title="监控配置" className="config-card">
          <div style={{ padding: 40, textAlign: 'center' }}>加载中...</div>
        </Card>
      </div>
    );
  }

  return (
    <div className="monitor-config">
      <Card title="监控配置" className="config-card">
        {/* 基础配置 */}
        <div className="config-section">
          <h4>基础配置</h4>
          <div className="form-row">
            <label className="form-label">启用监控</label>
            <Switch
              value={config.enabled}
              onChange={(val: boolean) => setConfig({ ...config, enabled: val })}
            />
          </div>
          <div className="form-row">
            <label className="form-label">历史保留天数</label>
            <InputNumber
              value={config.historyDays}
              onChange={(val: number) => setConfig({ ...config, historyDays: val })}
              min={1}
              max={365}
              theme="column"
              style={{ width: 200 }}
            />
          </div>
          <div className="form-row">
            <label className="form-label">采集周期(秒)</label>
            <InputNumber
              value={config.collectPeriod}
              onChange={(val: number) => setConfig({ ...config, collectPeriod: val })}
              min={1}
              max={60}
              theme="column"
              style={{ width: 200 }}
            />
          </div>
          <div className="form-row">
            <label className="form-label">最大事件数</label>
            <InputNumber
              value={config.maxEvents}
              onChange={(val: number) => setConfig({ ...config, maxEvents: val })}
              min={100}
              max={100000}
              theme="column"
              style={{ width: 200 }}
            />
          </div>
          <div className="form-row">
            <label className="form-label">最大错误数</label>
            <InputNumber
              value={config.maxErrors}
              onChange={(val: number) => setConfig({ ...config, maxErrors: val })}
              min={10}
              max={10000}
              theme="column"
              style={{ width: 200 }}
            />
          </div>
        </div>

        <Divider />

        {/* ClickHouse 配置 */}
        <div className="config-section">
          <h4>ClickHouse 配置</h4>
          <div className="form-row">
            <label className="form-label">主机</label>
            <Input
              value={config.clickhouse?.host}
              onChange={(val: string) =>
                setConfig({
                  ...config,
                  clickhouse: { ...config.clickhouse!, host: val },
                })
              }
              placeholder="127.0.0.1"
              style={{ width: 300 }}
            />
          </div>
          <div className="form-row">
            <label className="form-label">端口</label>
            <InputNumber
              value={config.clickhouse?.port}
              onChange={(val: number) =>
                setConfig({
                  ...config,
                  clickhouse: { ...config.clickhouse!, port: val },
                })
              }
              min={1}
              max={65535}
              theme="column"
              style={{ width: 200 }}
            />
          </div>
          <div className="form-row">
            <label className="form-label">数据库</label>
            <Input
              value={config.clickhouse?.database}
              onChange={(val: string) =>
                setConfig({
                  ...config,
                  clickhouse: { ...config.clickhouse!, database: val },
                })
              }
              placeholder="sync_monitor"
              style={{ width: 300 }}
            />
          </div>
        </div>

        <div className="config-actions">
          <Button theme="primary" onClick={handleSave} loading={saving}>
            <SaveIcon /> 保存配置
          </Button>
          <Button variant="outline" onClick={handleReset}>
            <RefreshIcon /> 重置默认
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Config;
