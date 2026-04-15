/**
 * 状态卡片组件
 */
import React from 'react';
import { Card, Tooltip } from 'tdesign-react';
import {
  CheckCircleIcon,
  CloseCircleIcon,
  SyncIcon,
  TimeIcon,
  ErrorCircleIcon,
  ChartLineDataIcon,
} from 'tdesign-icons-react';
import './index.less';

interface StatusCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  status?: 'success' | 'error' | 'warning' | 'default';
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
  suffix?: string;
  loading?: boolean;
}

const StatusCard: React.FC<StatusCardProps> = ({
  title,
  value,
  icon,
  status = 'default',
  trend,
  trendValue,
  suffix,
  loading,
}) => {
  const getStatusColor = () => {
    switch (status) {
      case 'success':
        return 'var(--td-success-color)';
      case 'error':
        return 'var(--td-error-color)';
      case 'warning':
        return 'var(--td-warning-color)';
      default:
        return 'var(--td-brand-color)';
    }
  };

  const getTrendIcon = () => {
    if (!trend) return null;
    switch (trend) {
      case 'up':
        return <span style={{ color: 'var(--td-success-color)' }}>↑</span>;
      case 'down':
        return <span style={{ color: 'var(--td-error-color)' }}>↓</span>;
      default:
        return <span style={{ color: 'var(--td-text-color-secondary)' }}>→</span>;
    }
  };

  return (
    <Card
      className="status-card"
      bordered
      loading={loading}
    >
      <div className="status-card-content">
        <div className="status-card-header">
          <span className="status-card-title">{title}</span>
          {icon && (
            <div className="status-card-icon" style={{ color: getStatusColor() }}>
              {icon}
            </div>
          )}
        </div>
        <div className="status-card-value">
          <span className="value">{value}</span>
          {suffix && <span className="suffix">{suffix}</span>}
        </div>
        {(trend || trendValue) && (
          <div className="status-card-trend">
            {getTrendIcon()}
            {trendValue && <span className="trend-value">{trendValue}</span>}
          </div>
        )}
      </div>
    </Card>
  );
};

export default StatusCard;
