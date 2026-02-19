import { useEffect } from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { Card, Avatar, IntentBadge, Button } from '@/components/ui';
import { usePresenceStore, useVenueStore } from '@/stores';
import type { Presence, User } from '@/types';

function ProfileCard({ presence }: { presence: Presence & { user: User } }) {
  const { user } = presence;

  return (
    <Card 
      onPress={() => router.push(`/user/${user.id}`)}
      className="mb-3"
    >
      <View className="flex-row">
        <Avatar source={user.photo_url} name={user.alias} size="lg" />
        
        <View className="flex-1 ml-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-text font-semibold text-lg">{user.alias}</Text>
            <IntentBadge intent={presence.intent} size="sm" />
          </View>
          
          {user.bio && (
            <Text className="text-text-secondary mt-1" numberOfLines={2}>
              {user.bio}
            </Text>
          )}

          {presence.wing_mode && (
            <View className="flex-row items-center mt-2">
              <FontAwesome name="star" size={12} color="#F59E0B" />
              <Text className="text-warning text-sm ml-1">Wing mode</Text>
            </View>
          )}
        </View>
      </View>
    </Card>
  );
}

export default function RadarScreen() {
  const { currentVenue } = useVenueStore();
  const { nearbyUsers, isLoading, isVisible, fetchNearbyUsers } = usePresenceStore();

  useEffect(() => {
    if (currentVenue && isVisible) {
      fetchNearbyUsers(currentVenue.id);
    }
  }, [currentVenue, isVisible]);

  const handleRefresh = () => {
    if (currentVenue) {
      fetchNearbyUsers(currentVenue.id);
    }
  };

  if (!isVisible) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <FontAwesome name="wifi" size={48} color="#737373" />
          <Text className="text-text text-xl font-semibold mt-4">Go live to see who's here</Text>
          <Text className="text-text-secondary text-center mt-2">
            You need to be visible to see other people at this venue
          </Text>
          <Button 
            onPress={() => router.push('/(main)')} 
            className="mt-6"
          >
            Go to Home
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-4 py-4 border-b border-surface">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-text text-2xl font-bold">Nearby</Text>
            {currentVenue && (
              <View className="flex-row items-center mt-1">
                <FontAwesome name="map-marker" size={12} color="#8B5CF6" />
                <Text className="text-text-secondary ml-1">{currentVenue.name}</Text>
              </View>
            )}
          </View>
          <View className="bg-primary/20 px-3 py-1 rounded-full">
            <Text className="text-primary font-medium">
              {nearbyUsers.length} {nearbyUsers.length === 1 ? 'person' : 'people'}
            </Text>
          </View>
        </View>
      </View>

      {/* User List */}
      <FlatList
        data={nearbyUsers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ProfileCard presence={item} />}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor="#8B5CF6"
          />
        }
        ListEmptyComponent={
          <View className="items-center py-12">
            <FontAwesome name="users" size={48} color="#737373" />
            <Text className="text-text-secondary mt-4 text-center">
              No one else here yet.{'\n'}Be the first to connect!
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
