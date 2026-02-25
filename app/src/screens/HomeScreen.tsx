import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useAuthStore, useUsersStore } from '../stores';
import { CallService } from '../services/CallService';

export function HomeScreen() {
  const { username } = useAuthStore();
  const { onlineUsers } = useUsersStore();

  const otherUsers = onlineUsers.filter((u) => u !== username);

  const handleCall = (target: string) => {
    CallService.getInstance().startCall(target);
  };

  const handleLogout = () => {
    CallService.getInstance().disconnect();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {username}</Text>
          <Text style={styles.onlineCount}>
            {otherUsers.length} user{otherUsers.length !== 1 ? 's' : ''} online
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {otherUsers.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No other users online</Text>
          <Text style={styles.emptySubtext}>
            Ask someone to join with a different username
          </Text>
        </View>
      ) : (
        <FlatList
          data={otherUsers}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.userItem}
              onPress={() => handleCall(item)}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item[0].toUpperCase()}
                </Text>
              </View>
              <Text style={styles.userName}>{item}</Text>
              <Text style={styles.callIcon}>📞</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#16213e',
    borderBottomWidth: 1,
    borderBottomColor: '#0f3460',
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  onlineCount: {
    fontSize: 14,
    color: '#aaa',
    marginTop: 4,
  },
  logoutButton: {
    backgroundColor: '#e94560',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutText: {
    color: '#fff',
    fontWeight: '600',
  },
  list: {
    padding: 16,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  userName: {
    flex: 1,
    fontSize: 18,
    color: '#fff',
  },
  callIcon: {
    fontSize: 22,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#aaa',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});
