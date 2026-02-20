import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  FlatList,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { Card } from '@/components/ui';
import { searchVenuesByText, upsertVenue, getVenueActiveCount } from '@/services/places';
import type { Venue, Coordinates } from '@/types';

interface VenuePickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (venue: Venue) => void;
  nearbyVenues: Venue[];
  currentLocation: Coordinates | null;
}

export function VenuePicker({
  visible,
  onClose,
  onSelect,
  nearbyVenues,
  currentLocation,
}: VenuePickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Venue[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setSearchQuery('');
      setSearchResults([]);
      setShowSearch(false);
    }
  }, [visible]);

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchVenuesByText(searchQuery, currentLocation || undefined);
        setSearchResults(results);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, currentLocation]);

  const handleSelectVenue = useCallback(async (venue: Venue) => {
    // If venue doesn't have an ID, it needs to be saved first
    if (!venue.id) {
      const saved = await upsertVenue(venue);
      if (saved) {
        const activeCount = await getVenueActiveCount(saved.id);
        onSelect({ ...saved, active_count: activeCount });
      }
    } else {
      onSelect(venue);
    }
    onClose();
  }, [onSelect, onClose]);

  const displayVenues = searchQuery.trim() ? searchResults : nearbyVenues;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-background">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-surface">
            <Text className="text-text text-xl font-bold">Select Venue</Text>
            <Pressable onPress={onClose} className="p-2">
              <FontAwesome name="times" size={24} color="#A3A3A3" />
            </Pressable>
          </View>

          {/* Search Bar */}
          <View className="px-4 py-3">
            <View className="flex-row items-center bg-surface rounded-xl px-4">
              <FontAwesome name="search" size={16} color="#737373" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search for a venue..."
                placeholderTextColor="#737373"
                className="flex-1 py-3 px-3 text-text"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {isSearching && (
                <ActivityIndicator size="small" color="#8B5CF6" />
              )}
              {searchQuery && !isSearching && (
                <Pressable onPress={() => setSearchQuery('')}>
                  <FontAwesome name="times-circle" size={18} color="#737373" />
                </Pressable>
              )}
            </View>
          </View>

          {/* Section Header */}
          <View className="px-4 py-2">
            <Text className="text-text-secondary text-sm font-medium uppercase">
              {searchQuery.trim() ? 'Search Results' : 'Nearby Venues'}
            </Text>
          </View>

          {/* Venue List */}
          <FlatList
            data={displayVenues}
            keyExtractor={(item) => item.place_id || item.id}
            renderItem={({ item }) => (
              <VenueItem venue={item} onPress={() => handleSelectVenue(item)} />
            )}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
            ListEmptyComponent={
              <View className="items-center py-12">
                {isSearching ? (
                  <>
                    <ActivityIndicator size="large" color="#8B5CF6" />
                    <Text className="text-text-secondary mt-4">Searching...</Text>
                  </>
                ) : searchQuery.trim() ? (
                  <>
                    <FontAwesome name="search" size={48} color="#737373" />
                    <Text className="text-text-secondary mt-4 text-center">
                      No venues found for "{searchQuery}"
                    </Text>
                    <Text className="text-text-muted text-sm mt-1">
                      Try a different search term
                    </Text>
                  </>
                ) : (
                  <>
                    <FontAwesome name="map-marker" size={48} color="#737373" />
                    <Text className="text-text-secondary mt-4 text-center">
                      No nearby venues found
                    </Text>
                    <Text className="text-text-muted text-sm mt-1">
                      Try searching for a specific venue
                    </Text>
                  </>
                )}
              </View>
            }
            ItemSeparatorComponent={() => <View className="h-3" />}
          />

          {/* Manual Entry Option */}
          <View className="px-4 py-4 border-t border-surface">
            <Text className="text-text-muted text-sm text-center">
              Can't find your venue? Make sure you're at a bar, pub, or club.
            </Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

// Individual venue item component
function VenueItem({ venue, onPress }: { venue: Venue; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className="bg-surface-light rounded-xl p-4 active:opacity-80"
    >
      <View className="flex-row items-start">
        <View className="w-10 h-10 rounded-full bg-primary/20 items-center justify-center mr-3">
          <FontAwesome name="map-marker" size={18} color="#8B5CF6" />
        </View>
        
        <View className="flex-1">
          <Text className="text-text font-semibold text-base" numberOfLines={1}>
            {venue.name}
          </Text>
          <Text className="text-text-muted text-sm mt-0.5" numberOfLines={2}>
            {venue.address}
          </Text>
          
          {venue.active_count !== undefined && venue.active_count > 0 && (
            <View className="flex-row items-center mt-2">
              <View className="w-2 h-2 rounded-full bg-success mr-1.5" />
              <Text className="text-success text-sm">
                {venue.active_count} {venue.active_count === 1 ? 'person' : 'people'} active
              </Text>
            </View>
          )}
        </View>

        <FontAwesome name="chevron-right" size={14} color="#737373" />
      </View>
    </Pressable>
  );
}
