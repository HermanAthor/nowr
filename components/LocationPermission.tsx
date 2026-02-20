import { View, Text, Linking, Platform } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { Button } from '@/components/ui';
import type { LocationPermissionStatus } from '@/hooks/useLocation';

interface LocationPermissionProps {
  status: LocationPermissionStatus;
  isRequesting: boolean;
  onRequestPermission: () => void;
  error?: string | null;
}

export function LocationPermission({
  status,
  isRequesting,
  onRequestPermission,
  error,
}: LocationPermissionProps) {
  const openSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };

  // Permission denied - need to go to settings
  if (status === 'denied') {
    return (
      <View className="flex-1 items-center justify-center px-8">
        <View className="w-20 h-20 rounded-full bg-error/20 items-center justify-center mb-6">
          <FontAwesome name="location-arrow" size={36} color="#EF4444" />
        </View>
        
        <Text className="text-text text-2xl font-bold text-center mb-3">
          Location Access Needed
        </Text>
        
        <Text className="text-text-secondary text-center mb-6">
          Nowr needs your location to find nearby venues and connect you with people around you.
          {'\n\n'}
          Please enable location access in your device settings.
        </Text>

        <Button onPress={openSettings} fullWidth>
          Open Settings
        </Button>
        
        <Text className="text-text-muted text-xs text-center mt-4">
          We only use approximate location and never share your exact position.
        </Text>
      </View>
    );
  }

  // Undetermined - show request permission UI
  return (
    <View className="flex-1 items-center justify-center px-8">
      <View className="w-20 h-20 rounded-full bg-primary/20 items-center justify-center mb-6">
        <FontAwesome name="map-marker" size={36} color="#8B5CF6" />
      </View>
      
      <Text className="text-text text-2xl font-bold text-center mb-3">
        Find People Nearby
      </Text>
      
      <Text className="text-text-secondary text-center mb-8">
        Allow Nowr to access your location to discover venues and connect with people around you.
      </Text>

      <View className="w-full gap-4 mb-8">
        <FeatureItem 
          icon="users" 
          text="See who's at venues near you" 
        />
        <FeatureItem 
          icon="map-marker" 
          text="Find bars, clubs, and pubs nearby" 
        />
        <FeatureItem 
          icon="shield" 
          text="Only venue-level location shared" 
        />
      </View>

      {error && (
        <Text className="text-error text-center mb-4">{error}</Text>
      )}

      <Button 
        onPress={onRequestPermission} 
        loading={isRequesting}
        fullWidth
        size="lg"
      >
        Enable Location
      </Button>
      
      <Text className="text-text-muted text-xs text-center mt-4 px-4">
        Your exact location is never shared with other users.
        {'\n'}We only show which venue you're at.
      </Text>
    </View>
  );
}

function FeatureItem({ icon, text }: { icon: string; text: string }) {
  return (
    <View className="flex-row items-center">
      <View className="w-10 h-10 rounded-full bg-surface items-center justify-center mr-3">
        <FontAwesome name={icon as any} size={16} color="#8B5CF6" />
      </View>
      <Text className="text-text flex-1">{text}</Text>
    </View>
  );
}
