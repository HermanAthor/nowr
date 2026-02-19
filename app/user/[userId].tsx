import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { Avatar, Button, Card, IntentBadge } from '@/components/ui';
import { supabase, Tables } from '@/services/supabase';
import { useChatStore } from '@/stores';
import type { User, Presence } from '@/types';

export default function UserProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [presence, setPresence] = useState<Presence | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { openChat } = useChatStore();

  useEffect(() => {
    fetchUserData();
  }, [userId]);

  const fetchUserData = async () => {
    if (!userId) return;
    
    setIsLoading(true);
    try {
      // Fetch user profile
      const { data: userData } = await supabase
        .from(Tables.USERS)
        .select('*')
        .eq('id', userId)
        .single();

      if (userData) {
        setUser(userData as User);
      }

      // Fetch current presence
      const { data: presenceData } = await supabase
        .from(Tables.PRESENCE)
        .select('*')
        .eq('user_id', userId)
        .eq('is_visible', true)
        .single();

      if (presenceData) {
        setPresence(presenceData as Presence);
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChat = async () => {
    if (!userId) return;
    const chat = await openChat(userId);
    if (chat) {
      router.push(`/chat/${userId}`);
    }
  };

  const handleWave = () => {
    // TODO: Implement wave functionality
    Alert.alert('Wave sent! 👋', `${user?.alias} will be notified.`);
  };

  const handleBlock = () => {
    Alert.alert(
      'Block User',
      `Are you sure you want to block ${user?.alias}? They won't be able to see you or message you.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Block', 
          style: 'destructive',
          onPress: () => {
            // TODO: Implement block functionality
            router.back();
          }
        },
      ]
    );
  };

  const handleReport = () => {
    Alert.alert(
      'Report User',
      'Why are you reporting this user?',
      [
        { text: 'Inappropriate behavior', onPress: () => {} },
        { text: 'Harassment', onPress: () => {} },
        { text: 'Fake profile', onPress: () => {} },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <Text className="text-text-secondary">Loading...</Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <Text className="text-text-secondary">User not found</Text>
        <Button variant="ghost" onPress={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1">
        {/* Back button */}
        <View className="px-4 pt-2">
          <Button variant="ghost" onPress={() => router.back()}>
            <FontAwesome name="arrow-left" size={18} color="#A3A3A3" />
            <Text className="text-text-secondary ml-2">Back</Text>
          </Button>
        </View>

        {/* Profile Header */}
        <View className="items-center pt-4 pb-8 px-4">
          <Avatar source={user.photo_url} name={user.alias} size="xl" />
          <Text className="text-text text-3xl font-bold mt-4">{user.alias}</Text>
          
          {presence && (
            <View className="mt-2">
              <IntentBadge intent={presence.intent} size="lg" />
            </View>
          )}

          {presence?.wing_mode && (
            <View className="flex-row items-center mt-2">
              <FontAwesome name="star" size={14} color="#F59E0B" />
              <Text className="text-warning ml-1">Looking for a wing-person</Text>
            </View>
          )}
        </View>

        {/* Bio / Icebreaker */}
        {user.bio && (
          <Card className="mx-4 mb-6">
            <Text className="text-text-secondary text-sm uppercase tracking-wide mb-2">
              Icebreaker
            </Text>
            <Text className="text-text text-lg">{user.bio}</Text>
          </Card>
        )}

        {/* Action Buttons */}
        <View className="px-4 gap-3">
          <Button onPress={handleChat} size="lg" fullWidth>
            <FontAwesome name="comment" size={18} color="#fff" />
            <Text className="text-white font-semibold ml-2">Start Chat</Text>
          </Button>

          <Button variant="secondary" onPress={handleWave} size="lg" fullWidth>
            <Text className="text-primary font-semibold">👋 Send Wave</Text>
          </Button>
        </View>

        {/* Safety Options */}
        <View className="px-4 mt-8">
          <Text className="text-text-muted text-sm uppercase tracking-wide mb-3">
            Safety
          </Text>
          
          <View className="flex-row gap-3">
            <Button 
              variant="ghost" 
              onPress={handleBlock}
              className="flex-1"
            >
              <FontAwesome name="ban" size={16} color="#737373" />
              <Text className="text-text-muted ml-2">Block</Text>
            </Button>
            
            <Button 
              variant="ghost" 
              onPress={handleReport}
              className="flex-1"
            >
              <FontAwesome name="flag" size={16} color="#737373" />
              <Text className="text-text-muted ml-2">Report</Text>
            </Button>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
