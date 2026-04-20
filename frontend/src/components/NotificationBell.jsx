import { useState, useEffect, useRef } from 'react';
import { Bell, X, Check, CheckCheck, Trash2, RefreshCw, Truck, Package, CreditCard, Search, ArrowRightLeft, Mail } from 'lucide-react';
import { notificationAPI } from '../api/axios';

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const dropdownRef = useRef(null);
  const pollingIntervalRef = useRef(null);

  useEffect(() => {
    // Fetch once on mount
    fetchNotifications();
    
    // Poll every 5 minutes only when tab is visible
    const startPolling = () => {
      if (pollingIntervalRef.current) return;
      pollingIntervalRef.current = setInterval(() => {
        if (document.visibilityState === 'visible') {
          fetchUnreadCount();
        }
      }, 300000); // 5 minutes instead of 30 seconds
    };

    const stopPolling = () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startPolling();
      } else {
        stopPolling();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (document.visibilityState === 'visible') startPolling();

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response = await notificationAPI.getNotifications({ limit: 15 });
      setNotifications(response.data?.notifications || []);
      setUnreadCount(response.data?.unreadCount || 0);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await notificationAPI.getUnreadCount();
      setUnreadCount(response.data?.unreadCount || 0);
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
    }
  };

  const handleMarkAsRead = async (notificationId, e) => {
    e?.stopPropagation();
    try {
      await notificationAPI.markAsRead(notificationId);
      setNotifications(prev =>
        prev.map(n => n._id === notificationId ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleDelete = async (notificationId, e) => {
    e.stopPropagation();
    try {
      // Update unread count if deleted notification was unread
      const deletedNotif = notifications.find(n => n._id === notificationId);
      await notificationAPI.deleteNotification(notificationId);
      setNotifications(prev => prev.filter(n => n._id !== notificationId));
      if (deletedNotif && !deletedNotif.isRead) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric'
      }).format(date);
    } catch (e) {
      return '';
    }
  };

  const getNotificationIcon = (type) => {
    const iconProps = { size: 18 };
    switch (type) {
      case 'TRANSPORT_ACCEPTED':
        return <Truck {...iconProps} className="text-blue-500" />;
      case 'PRODUCT_DELIVERED':
        return <Package {...iconProps} className="text-green-500" />;
      case 'PRODUCT_PICKED_UP':
        return <Check {...iconProps} className="text-emerald-500" />;
      case 'PAYMENT_RECEIVED':
        return <CreditCard {...iconProps} className="text-purple-500" />;
      case 'QUALITY_CHECK':
        return <Search {...iconProps} className="text-orange-500" />;
      case 'OWNERSHIP_TRANSFERRED':
        return <ArrowRightLeft {...iconProps} className="text-indigo-500" />;
      default:
        return <Mail {...iconProps} className="text-gray-500" />;
    }
  };

  const getNotificationBgColor = (type, isRead) => {
    if (isRead) return '';
    switch (type) {
      case 'TRANSPORT_ACCEPTED':
        return 'notification-bg-blue';
      case 'PRODUCT_DELIVERED':
        return 'notification-bg-green';
      case 'PAYMENT_RECEIVED':
        return 'notification-bg-purple';
      default:
        return 'notification-bg-gray';
    }
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => {
          setShowDropdown(!showDropdown);
          if (!showDropdown) fetchNotifications();
        }}
        className="notification-bell-btn"
        title="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <div className="notification-dropdown">
          {/* Header */}
          <div className="notification-header">
            <div className="notification-header-left">
              <Bell size={18} className="text-primary" />
              <h4>Notifications</h4>
              {unreadCount > 0 && (
                <span className="notification-count-badge">{unreadCount}</span>
              )}
            </div>
            <div className="notification-header-actions">
              <button
                onClick={handleRefresh}
                className="notification-action-btn"
                title="Refresh"
                disabled={refreshing}
              >
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="notification-action-btn"
                  title="Mark all as read"
                >
                  <CheckCheck size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Notification List */}
          <div className="notification-list">
            {loading ? (
              <div className="notification-empty">
                <div className="loading-spinner"></div>
                <p>Loading notifications...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <div className="notification-empty-icon">
                  <Bell size={40} />
                </div>
                <h5>No notifications</h5>
                <p>You're all caught up!</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-item ${!notification.isRead ? 'unread' : ''} ${getNotificationBgColor(notification.type, notification.isRead)}`}
                >
                  {/* Icon */}
                  <div className="notification-icon">
                    {getNotificationIcon(notification.type)}
                  </div>
                  
                  {/* Content */}
                  <div className="notification-content">
                    <div className="notification-title-row">
                      <span className={`notification-title ${!notification.isRead ? 'font-semibold' : ''}`}>
                        {notification.title}
                      </span>
                      {!notification.isRead && (
                        <span className="notification-unread-dot"></span>
                      )}
                    </div>
                    <p className="notification-message">
                      {notification.message}
                    </p>
                    <div className="notification-meta">
                      <span className="notification-time">
                        {formatDate(notification.createdAt)}
                      </span>
                      {notification.fromUser?.name && (
                        <>
                          <span className="notification-separator">•</span>
                          <span className="notification-from">
                            {notification.fromUser.name}
                          </span>
                        </>
                      )}
                      {notification.productName && (
                        <>
                          <span className="notification-separator">•</span>
                          <span className="notification-product">
                            {notification.productName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="notification-actions">
                    {!notification.isRead && (
                      <button
                        onClick={(e) => handleMarkAsRead(notification._id, e)}
                        className="notification-item-btn mark-read"
                        title="Mark as read"
                      >
                        <Check size={14} />
                      </button>
                    )}
                    <button
                      onClick={(e) => handleDelete(notification._id, e)}
                      className="notification-item-btn delete"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="notification-footer">
              <span className="notification-footer-text">
                Showing {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Styles */}
      <style>{`
        .notification-bell-container {
          position: relative;
        }

        .notification-bell-btn {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          border: 1px solid #e2e8f0;
          color: #475569;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .notification-bell-btn:hover {
          background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .notification-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          min-width: 20px;
          height: 20px;
          padding: 0 6px;
          border-radius: 10px;
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(239, 68, 68, 0.4);
          animation: notif-pulse 2s infinite;
        }

        @keyframes notif-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }

        .notification-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          width: 400px;
          max-width: calc(100vw - 32px);
          background: white;
          border-radius: 16px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.05);
          z-index: 1000;
          overflow: hidden;
          animation: notif-slideDown 0.2s ease;
        }

        @keyframes notif-slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .notification-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          border-bottom: 1px solid #e2e8f0;
        }

        .notification-header-left {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .notification-header-left h4 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #1e293b;
        }

        .notification-count-badge {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          color: white;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 12px;
        }

        .notification-header-actions {
          display: flex;
          gap: 8px;
        }

        .notification-action-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: none;
          background: white;
          color: #64748b;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .notification-action-btn:hover {
          background: #e2e8f0;
          color: #3b82f6;
        }

        .notification-action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .notification-list {
          max-height: 420px;
          overflow-y: auto;
        }

        .notification-list::-webkit-scrollbar {
          width: 6px;
        }

        .notification-list::-webkit-scrollbar-track {
          background: #f1f5f9;
        }

        .notification-list::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }

        .notification-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 48px 24px;
          text-align: center;
        }

        .notification-empty-icon {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #94a3b8;
          margin-bottom: 16px;
        }

        .notification-empty h5 {
          margin: 0 0 4px 0;
          font-size: 16px;
          font-weight: 600;
          color: #475569;
        }

        .notification-empty p {
          margin: 0;
          font-size: 14px;
          color: #94a3b8;
        }

        .notification-item {
          display: flex;
          gap: 12px;
          padding: 14px 16px;
          border-bottom: 1px solid #f1f5f9;
          transition: all 0.2s ease;
          cursor: pointer;
          background: white;
        }

        .notification-item:hover {
          background: #f8fafc !important;
        }

        .notification-item.unread {
          border-left: 3px solid #3b82f6;
        }

        .notification-bg-blue {
          background: #eff6ff !important;
        }

        .notification-bg-green {
          background: #f0fdf4 !important;
        }

        .notification-bg-purple {
          background: #faf5ff !important;
        }

        .notification-bg-gray {
          background: #f8fafc !important;
        }

        .notification-icon {
          flex-shrink: 0;
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: white;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
          border: 1px solid #f1f5f9;
        }

        .notification-content {
          flex: 1;
          min-width: 0;
        }

        .notification-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 4px;
        }

        .notification-title {
          font-size: 14px;
          color: #1e293b;
        }

        .notification-title.font-semibold {
          font-weight: 600;
        }

        .notification-unread-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #3b82f6;
          flex-shrink: 0;
          animation: notif-pulse 2s infinite;
        }

        .notification-message {
          margin: 0 0 6px 0;
          font-size: 13px;
          color: #64748b;
          line-height: 1.5;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .notification-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          font-size: 12px;
          color: #94a3b8;
        }

        .notification-separator {
          color: #cbd5e1;
        }

        .notification-from {
          color: #64748b;
        }

        .notification-product {
          color: #3b82f6;
          font-weight: 500;
        }

        .notification-actions {
          display: flex;
          flex-direction: column;
          gap: 4px;
          opacity: 0;
          transition: opacity 0.2s ease;
        }

        .notification-item:hover .notification-actions {
          opacity: 1;
        }

        .notification-item-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .notification-item-btn.mark-read {
          background: #dcfce7;
          color: #16a34a;
        }

        .notification-item-btn.mark-read:hover {
          background: #bbf7d0;
          transform: scale(1.05);
        }

        .notification-item-btn.delete {
          background: #fee2e2;
          color: #dc2626;
        }

        .notification-item-btn.delete:hover {
          background: #fecaca;
          transform: scale(1.05);
        }

        .notification-footer {
          padding: 12px 16px;
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          border-top: 1px solid #e2e8f0;
          text-align: center;
        }

        .notification-footer-text {
          font-size: 12px;
          color: #94a3b8;
        }

        /* Animation for loading spinner */
        .animate-spin {
          animation: notif-spin 1s linear infinite;
        }

        @keyframes notif-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Mobile responsiveness */
        @media (max-width: 640px) {
          .notification-dropdown {
            width: calc(100vw - 16px);
            right: -8px;
          }
          
          .notification-item {
            padding: 12px;
          }
          
          .notification-icon {
            width: 36px;
            height: 36px;
          }
        }
      `}</style>
    </div>
  );
};

export default NotificationBell;
