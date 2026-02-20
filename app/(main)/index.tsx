import { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { Button, Card, IntentBadge } from '@/components/ui';
import { LocationPermission } from '@/components/LocationPermission';
import { VenuePicker } from '@/components/VenuePicker';
import { useLocation } from '@/hooks/useLocation';
import { useAuthStore, useVenueStore, usePresenceStore } from '@/stores';
import type { Intent, Venue } from '@/types';

const INTENTS: { value: Intent; icon: string; label: string; description: string }[] = [
  { value: 'chat', icon: 'comment', label: 'Chat', description: 'Just looking to talk' },
  { value: 'drink', icon: 'glass', label: 'Grab a drink', description: 'Share a round' },
  { value: 'hangout', icon: 'users', label: 'Hang together', description: 'Spend the night out' },
  { value: 'wingperson', icon: 'star', label: 'Wing-person', description: 'Help each other out' },
];

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { currentVenue, nearbyVenues, detectedVenue, isLoading: venuesLoading, fetchNearbyVenues, setCurrentVenue } = useVenueStore();
  const { isVisible, intent, goLive, goOffline } = usePresenceStore();
  const { location, permissionStatus, isLoading: locationLoading, isRequestingPermission, error: locationError, requestPermission, refreshLocation } = useLocation();
  
  const [selectedIntent, setSelectedIntent] = useState<Intent | null>(null);
  const [showIntentSelector, setShowIntentSelector] = useState(false);
  const [showVenuePicker, setShowVenuePicker] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isGoingLive, setIsGoingLive] = useState(false);
  const [goLiveError, setGoLiveError] = useState<string | null>(null);

  // Fetch nearby venues when location is available
  useEffect(() => {
    if (location && permissionStatus === 'granted') {
      fetchNearbyVenues(location);
    }
  }, [location, permissionStatus]);

  // Handle pull-to-refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    const newLocation = await refreshLocation();
    if (newLocation) {
      await fetchNearbyVenues(newLocation);
    }
    setIsRefreshing(false);
  };

  // Show location permission screen if needed
  if (permissionStatus !== 'granted') {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <LocationPermission
          status={permissionStatus}
          isRequesting={isRequestingPermission}
          onRequestPermission={requestPermission}
          error={locationError}
        />
      </SafeAreaView>
    );
  }

  // Show loading while getting initial location
  if (locationLoading && !location) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#8B5CF6" />
        <Text className="text-text-secondary mt-4">Finding your location...</Text>
      </SafeAreaView>
    );
  }

  const handleGoLive = async () => {
    if (!currentVenue || !selectedIntent) return;
    
    setIsGoingLive(true);
    setGoLiveError(null);
    
    const result = await goLive(currentVenue, selectedIntent);
    
    setIsGoingLive(false);
    
    if (result.error) {
      setGoLiveError(result.error.message);
    } else {
      setShowIntentSelector(false);
      setSelectedIntent(null);
      router.push('/(main)/radar');
    }
  };

  const handleGoOffline = async () => {
    await goOffline();
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView 
        className="flex-1 px-4"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#8B5CF6"
          />
        }
      >
        {/* Header */}
        <View className="pt-4 pb-6">
          <Text className="text-3xl font-bold text-text">
            Hey, {user?.alias || 'there'} 👋
          </Text>
          <Text className="text-text-secondary mt-1">
            {isVisible ? "You're visible nearby" : 'Ready to connect?'}
          </Text>
        </View>

        {/* Current Status Card */}
        {isVisible && currentVenue ? (
          <Card className="mb-6">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <View className="w-3 h-3 rounded-full bg-success mr-2" />
                <Text className="text-text font-semibold">You're live</Text>
              </View>
              {intent && <IntentBadge intent={intent} size="sm" />}
            </View>
            
            <View className="flex-row items-center mb-4">
              <FontAwesome name="map-marker" size={16} color="#8B5CF6" />
              <Text className="text-text ml-2">{currentVenue.name}</Text>
            </View>

            <Button variant="secondary" onPress={handleGoOffline} fullWidth>
              Go Offline
            </Button>
          </Card>
        ) : (
          <>
            {/* Venue Selection */}
            {currentVenue ? (
              <Card className="mb-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1">
                    <FontAwesome name="map-marker" size={20} color="#8B5CF6" />
                    <View className="ml-3 flex-1">
                      <Text className="text-text font-semibold">{currentVenue.name}</Text>
                      <Text className="text-text-muted text-sm">
                        {currentVenue.active_count || 0} people active
                      </Text>
                    </View>
                  </View>
                  <Pressable onPress={() => setShowVenuePicker(true)}>
                    <Text className="text-primary">Change</Text>
                  </Pressable>
                </View>
              </Card>
            ) : (
              <Card className="mb-4">
                <Pressable onPress={() => setShowVenuePicker(true)} className="items-center py-4">
                  {venuesLoading ? (
                    <>
                      <ActivityIndicator size="small" color="#8B5CF6" />
                      <Text className="text-text-secondary mt-2">Finding nearby venues...</Text>
                    </>
                  ) : nearbyVenues.length > 0 ? (
                    <>
                      <FontAwesome name="map-marker" size={32} color="#8B5CF6" />
                      <Text className="text-text mt-2">Select a venue</Text>
                      <Text className="text-text-muted text-sm">
                        {nearbyVenues.length} venues found nearby
                      </Text>
                    </>
                  ) : (
                    <>
                      <FontAwesome name="map-marker" size={32} color="#737373" />
                      <Text className="text-text-secondary mt-2">No venues nearby</Text>
                      <Text className="text-text-muted text-sm">
                        Search for a venue manually
                      </Text>
                    </>
                  )}
                  <Text className="text-primary text-sm mt-2">Tap to select</Text>
                </Pressable>
              </Card>
            )}

            {/* Go Live Button */}
            {!showIntentSelector ? (
              <Button 
                onPress={() => setShowIntentSelector(true)} 
                size="lg" 
                fullWidth
                disabled={!currentVenue}
              >
                I'm Here Now
              </Button>
            ) : (
              <Card className="mt-4">
                <Text className="text-text font-semibold mb-4">What's your vibe?</Text>
                
                <View className="gap-3">
                  {INTENTS.map((item) => (
                    <Pressable
                      key={item.value}
                      onPress={() => setSelectedIntent(item.value)}
                      className={`
                        flex-row items-center p-4 rounded-xl
                        ${selectedIntent === item.value ? 'bg-primary/20 border border-primary' : 'bg-surface'}
                      `}
                    >
                      <FontAwesome 
                        name={item.icon as any} 
                        size={20} 
                        color={selectedIntent === item.value ? '#8B5CF6' : '#737373'} 
                      />
                      <View className="ml-3 flex-1">
                        <Text className={`font-medium ${selectedIntent === item.value ? 'text-primary' : 'text-text'}`}>
                          {item.label}
                        </Text>
                        <Text className="text-text-muted text-sm">{item.description}</Text>
                      </View>
                      {selectedIntent === item.value && (
                        <FontAwesome name="check-circle" size={20} color="#8B5CF6" />
                      )}
                    </Pressable>
                  ))}
                </View>

                {goLiveError && (
                  <Text className="text-error text-center mt-4">{goLiveError}</Text>
                )}

                <View className="flex-row gap-3 mt-6">
                  <Button 
                    variant="ghost" 
                    onPress={() => {
                      setShowIntentSelector(false);
                      setGoLiveError(null);
                    }}
                    className="flex-1"
                    disabled={isGoingLive}
                  >
                    Cancel
                  </Button>
                  <Button 
                    onPress={handleGoLive}
                    disabled={!selectedIntent || isGoingLive}
                    loading={isGoingLive}
                    className="flex-1"
                  >
                    Go Live
                  </Button>
                </View>
              </Card>
            )}

            {/* Browse Mode */}
            <Pressable 
              onPress={() => router.push('/(main)/browse')}
              className="mt-6 py-4"
            >
              <Text className="text-text-secondary text-center">
                Just browsing? <Text className="text-primary">See who's out</Text>
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      {/* Venue Picker Modal */}
      <VenuePicker
        visible={showVenuePicker}
        onClose={() => setShowVenuePicker(false)}
        onSelect={(venue) => {
          setCurrentVenue(venue);
          setShowVenuePicker(false);
        }}
        nearbyVenues={nearbyVenues}
        currentLocation={location}
      />
    </SafeAreaView>
  );
}
