import { useEffect } from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { Card, Badge } from '@/components/ui';
import { useVenueStore } from '@/stores';
import type { Venue } from '@/types';

function VenueCard({ venue }: { venue: Venue }) {
  return (
    <Card className="mb-3">
      <View className="flex-row items-center">
        <View className="w-12 h-12 rounded-xl bg-primary/20 items-center justify-center">
          <FontAwesome name="building" size={20} color="#8B5CF6" />
        </View>
        
        <View className="flex-1 ml-4">
          <Text className="text-text font-semibold text-lg">{venue.name}</Text>
          <Text className="text-text-muted text-sm" numberOfLines={1}>
            {venue.address}
          </Text>
        </View>

        <View className="items-end">
          {(venue.active_count || 0) > 0 ? (
            <View className="flex-row items-center">
              <View className="w-2 h-2 rounded-full bg-success mr-1.5" />
              <Text className="text-success font-medium">
                {venue.active_count} active
              </Text>
            </View>
          ) : (
            <Text className="text-text-muted">No one yet</Text>
          )}
        </View>
      </View>
    </Card>
  );
}

export default function BrowseScreen() {
  const { nearbyVenues, isLoading, fetchNearbyVenues } = useVenueStore();

  // TODO: Get actual user location
  useEffect(() => {
    // Mock coordinates for now
    fetchNearbyVenues({ latitude: 40.7128, longitude: -74.006 });
  }, []);

  const handleRefresh = () => {
    fetchNearbyVenues({ latitude: 40.7128, longitude: -74.006 });
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-4 py-4 border-b border-surface">
        <Text className="text-text text-2xl font-bold">Browse Venues</Text>
        <Text className="text-text-secondary mt-1">
          See who's out without being visible
        </Text>
      </View>

      {/* Venue List */}
      <FlatList
        data={nearbyVenues}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <VenueCard venue={item} />}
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
            <FontAwesome name="search" size={48} color="#737373" />
            <Text className="text-text-secondary mt-4 text-center">
              No venues found nearby.{'\n'}Try a different location.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
