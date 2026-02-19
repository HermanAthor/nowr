import { useState } from 'react';
import { View, Text, TextInput, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { Button, Card, Avatar } from '@/components/ui';
import { useVenueStore, useChatStore, useAuthStore } from '@/stores';

const MEET_SPOTS = [
  { id: 'bar', label: 'At the bar', icon: 'glass' },
  { id: 'entrance', label: 'Near the entrance', icon: 'sign-in' },
  { id: 'outside', label: 'Outside', icon: 'building' },
  { id: 'other', label: 'Other spot...', icon: 'map-marker' },
];

export default function MeetupScreen() {
  const { meetupId } = useLocalSearchParams<{ meetupId: string }>();
  const [selectedSpot, setSelectedSpot] = useState<string | null>(null);
  const [customSpot, setCustomSpot] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);
  
  const { currentVenue } = useVenueStore();
  const { activeChat } = useChatStore();
  const { user } = useAuthStore();

  const handleConfirm = () => {
    if (!selectedSpot) {
      Alert.alert('Select a spot', 'Please choose where you want to meet.');
      return;
    }
    setIsConfirmed(true);
  };

  const handleShareWithContact = async () => {
    const meetSpot = selectedSpot === 'other' ? customSpot : MEET_SPOTS.find(s => s.id === selectedSpot)?.label;
    
    try {
      await Share.share({
        message: `I'm meeting someone at ${currentVenue?.name || 'a venue'}. Meet spot: ${meetSpot}. I'll check in with you soon! 🙂`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Meetup',
      'Are you sure you want to cancel this meetup?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, cancel', 
          style: 'destructive',
          onPress: () => router.back(),
        },
      ]
    );
  };

  if (isConfirmed) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-20 h-20 rounded-full bg-success/20 items-center justify-center mb-6">
            <FontAwesome name="check" size={40} color="#22C55E" />
          </View>
          
          <Text className="text-text text-2xl font-bold text-center mb-2">
            Meetup Confirmed! 🎉
          </Text>
          
          <Text className="text-text-secondary text-center mb-8">
            Head to the meet spot and look for each other.{'\n'}Stay safe and have fun!
          </Text>

          <Card className="w-full mb-6">
            <View className="flex-row items-center mb-3">
              <FontAwesome name="map-marker" size={18} color="#8B5CF6" />
              <Text className="text-text font-medium ml-2">{currentVenue?.name || 'Venue'}</Text>
            </View>
            <View className="flex-row items-center">
              <FontAwesome name="location-arrow" size={16} color="#A3A3A3" />
              <Text className="text-text-secondary ml-2">
                {selectedSpot === 'other' ? customSpot : MEET_SPOTS.find(s => s.id === selectedSpot)?.label}
              </Text>
            </View>
          </Card>

          <Button 
            variant="secondary" 
            onPress={handleShareWithContact} 
            fullWidth
            className="mb-3"
          >
            <FontAwesome name="share" size={16} color="#8B5CF6" />
            <Text className="text-primary font-semibold ml-2">Share with trusted contact</Text>
          </Button>

          <Button variant="ghost" onPress={() => router.back()} fullWidth>
            Back to Chat
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-4">
        {/* Header */}
        <View className="flex-row items-center py-4">
          <Button variant="ghost" onPress={() => router.back()}>
            <FontAwesome name="arrow-left" size={18} color="#A3A3A3" />
          </Button>
          <Text className="text-text text-xl font-bold ml-2">Confirm Meetup</Text>
        </View>

        {/* Venue Info */}
        <Card className="mb-6">
          <View className="flex-row items-center">
            <View className="w-12 h-12 rounded-xl bg-primary/20 items-center justify-center">
              <FontAwesome name="map-marker" size={20} color="#8B5CF6" />
            </View>
            <View className="ml-4">
              <Text className="text-text font-semibold">{currentVenue?.name || 'Current Venue'}</Text>
              <Text className="text-text-muted text-sm">{currentVenue?.address || 'Address'}</Text>
            </View>
          </View>
        </Card>

        {/* Meet Spot Selection */}
        <Text className="text-text font-semibold mb-3">Where should you meet?</Text>
        
        <View className="gap-3 mb-6">
          {MEET_SPOTS.map((spot) => (
            <Card
              key={spot.id}
              onPress={() => setSelectedSpot(spot.id)}
              className={selectedSpot === spot.id ? 'border border-primary' : ''}
            >
              <View className="flex-row items-center">
                <FontAwesome 
                  name={spot.icon as any} 
                  size={18} 
                  color={selectedSpot === spot.id ? '#8B5CF6' : '#737373'} 
                />
                <Text className={`ml-3 ${selectedSpot === spot.id ? 'text-primary' : 'text-text'}`}>
                  {spot.label}
                </Text>
                {selectedSpot === spot.id && (
                  <FontAwesome name="check-circle" size={18} color="#8B5CF6" className="ml-auto" />
                )}
              </View>
            </Card>
          ))}
        </View>

        {/* Custom spot input */}
        {selectedSpot === 'other' && (
          <TextInput
            value={customSpot}
            onChangeText={setCustomSpot}
            placeholder="Describe the meeting spot..."
            placeholderTextColor="#737373"
            className="bg-surface rounded-xl px-4 py-3 text-text mb-6"
          />
        )}

        {/* Safety Notice */}
        <Card className="mb-6 bg-warning/10">
          <View className="flex-row">
            <FontAwesome name="exclamation-triangle" size={18} color="#F59E0B" />
            <View className="ml-3 flex-1">
              <Text className="text-warning font-medium">Stay safe</Text>
              <Text className="text-text-secondary text-sm mt-1">
                Meet in a public area of the venue. Share your location with a trusted contact if you feel more comfortable.
              </Text>
            </View>
          </View>
        </Card>

        <View className="flex-1" />

        {/* Action Buttons */}
        <View className="gap-3 mb-4">
          <Button onPress={handleConfirm} size="lg" fullWidth>
            Confirm Meetup
          </Button>
          <Button variant="ghost" onPress={handleCancel}>
            Cancel
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
