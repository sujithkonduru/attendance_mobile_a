import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import Toast from 'react-native-toast-message';
import { api } from '@/api/axios'; 
import { useAuthStore } from '@/store/authStore';

// Define the shape based on your Firebase payload
interface ApprovalRequest {
  attendanceId: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;

  In_Time?: string;
  In_Time_reason?: string;
  In_time_outside?: boolean;
  In_time_approved?: boolean;

  Out_time?: string;
  Out_time_reason?: string;
  Out_time_outside?: boolean;
  Out_time_approved?: boolean;

  date: string;
}

export default function ApprovalsScreen() {
  const { user } = useAuthStore(); // Get the logged-in Head's ID
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch pending requests from backend
  const fetchRequests = async () => {
    try {
      // Assuming you pass the head's ID, or your backend pulls it from the JWT
      const response = await api.get('/fill/outsideRequest', {
        params: {
          headId: user?.id,
        },
      });
      if (response.data.success) {
        setRequests(response.data.requests);
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: 'Error fetching requests' });
      console.error(error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user?.id) fetchRequests();
  }, [user?.id]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRequests();
  };

  const handleAction = async (notificationId: string, attendanceId: string, action: 'approve' | 'reject') => {
    try {
      const response = await api.post('/fill/action-approval', { 
        notificationId, 
        attendanceId, 
        action,
        headId: user?.id 
      });

      if (response.data.success) {
        // Remove the processed request from the UI
        setRequests(prev => prev.filter(req => req.attendanceId !== notificationId));
        Toast.show({ 
          type: action === 'approve' ? 'success' : 'info', 
          text1: `Request ${action.toUpperCase()}D` 
        });
      }
    } catch (error: any) {
      Toast.show({ 
        type: 'error', 
        text1: 'Action Failed', 
        text2: error.response?.data?.message || 'Could not process request.' 
      });
    }
  };

  const renderRequestCard = ({ item }: { item: ApprovalRequest }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.empName}>{item.employeeName}</Text>
          <Text style={styles.departmentText}>{item.employeeEmail}</Text>
        </View>
        <View style={[styles.badge, item.In_time_outside ? styles.badgeIn : styles.badgeOut]}>
          <Text style={[styles.badgeText, item.In_time_outside ? styles.badgeTextIn : styles.badgeTextOut]}>
            {item.In_time_outside ? 'CHECK IN' : 'CHECK OUT'}
          </Text>
        </View>
      </View>

      <View style={styles.reasonContainer}>
        <Text style={styles.reasonLabel}>Provided Reason:</Text>
        <Text style={styles.reasonText}>
  "{item.In_Time_reason || item.Out_time_reason}"
</Text>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity 
          style={[styles.actionBtn, styles.rejectBtn]} 
          onPress={() => handleAction(item.attendanceId, item.attendanceId, 'reject')}
        >
          <Text style={styles.rejectBtnText}>Reject</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionBtn, styles.approveBtn]} 
          onPress={() => handleAction(item.attendanceId, item.attendanceId, 'approve')}
        >
          <Text style={styles.approveBtnText}>Approve</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Pending Approvals</Text>
      
      {isLoading ? (
        <ActivityIndicator size="large" color="#3b82f6" style={{ marginTop: 40 }} />
      ) : requests.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>You're all caught up!</Text>
          <Text style={styles.emptyStateSub}>No pending requests to review.</Text>
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={item => item.attendanceId}
          renderItem={renderRequestCard}
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
      <Toast />
    </View>
  );
}

// ... Keep the exact same styles object from the previous message here ...
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 24, paddingTop: 60 },
  pageTitle: { fontSize: 28, fontWeight: '700', color: '#0f172a', marginBottom: 24 },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  empName: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  departmentText: { fontSize: 14, color: '#64748b', marginTop: 4 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  badgeIn: { backgroundColor: '#dcfce7' },
  badgeOut: { backgroundColor: '#fee2e2' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  badgeTextIn: { color: '#166534' },
  badgeTextOut: { color: '#991b1b' },
  reasonContainer: { marginBottom: 20, backgroundColor: '#f8fafc', padding: 16, borderRadius: 12 },
  reasonLabel: { fontSize: 13, fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', marginBottom: 6 },
  reasonText: { fontSize: 15, color: '#334155', fontStyle: 'italic', lineHeight: 22 },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rejectBtn: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0' },
  approveBtn: { backgroundColor: '#3b82f6' },
  rejectBtnText: { color: '#64748b', fontSize: 15, fontWeight: '600' },
  approveBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyStateText: { fontSize: 20, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  emptyStateSub: { fontSize: 15, color: '#64748b' }
});