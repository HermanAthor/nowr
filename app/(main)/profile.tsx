import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { useClerk } from '@clerk/clerk-expo';
import { Avatar, Button, Card } from '@/components/ui';
import { useAuthStore, usePresenceStore } from '@/stores';

export default function ProfileScreen() {
  const { user } = useAuthStore();
  const { signOut } = useClerk();
  const { isVisible, wingMode, toggleWingMode } = usePresenceStore();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1 px-4">
        {/* Header */}
        <View className="items-center pt-6 pb-8">
          <Avatar source={user?.photo_url} name={user?.alias} size="xl" />
          <Text className="text-text text-2xl font-bold mt-4">{user?.alias}</Text>
          {user?.bio && (
            <Text className="text-text-secondary mt-1 text-center px-8">
              {user.bio}
            </Text>
          )}
        </View>

        {/* Status */}
        <Card className="mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <View className={`w-3 h-3 rounded-full mr-2 ${isVisible ? 'bg-success' : 'bg-text-muted'}`} />
              <Text className="text-text font-medium">
                {isVisible ? 'Visible' : 'Offline'}
              </Text>
            </View>
            <Text className="text-text-secondary">
              {isVisible ? 'Others can see you' : 'Others cannot see you'}
            </Text>
          </View>
        </Card>

        {/* Wing Mode Toggle */}
        <Card className="mb-4">
          <Pressable 
            onPress={toggleWingMode}
            className="flex-row items-center justify-between"
          >
            <View className="flex-row items-center">
              <FontAwesome name="star" size={20} color="#F59E0B" />
              <View className="ml-3">
                <Text className="text-text font-medium">Wing-Person Mode</Text>
                <Text className="text-text-muted text-sm">Help others approach people</Text>
              </View>
            </View>
            <View className={`w-12 h-7 rounded-full p-1 ${wingMode ? 'bg-primary' : 'bg-surface'}`}>
              <View className={`w-5 h-5 rounded-full bg-white ${wingMode ? 'ml-auto' : ''}`} />
            </View>
          </Pressable>
        </Card>

        {/* Settings */}
        <Text className="text-text-muted text-sm uppercase tracking-wide mb-2 mt-6">
          Settings
        </Text>

        <Card className="mb-4">
          <Pressable className="flex-row items-center justify-between py-2">
            <View className="flex-row items-center">
              <FontAwesome name="pencil" size={18} color="#A3A3A3" />
              <Text className="text-text ml-3">Edit Profile</Text>
            </View>
            <FontAwesome name="chevron-right" size={14} color="#737373" />
          </Pressable>

          <View className="h-px bg-surface my-3" />

          <Pressable className="flex-row items-center justify-between py-2">
            <View className="flex-row items-center">
              <FontAwesome name="bell" size={18} color="#A3A3A3" />
              <Text className="text-text ml-3">Notifications</Text>
            </View>
            <FontAwesome name="chevron-right" size={14} color="#737373" />
          </Pressable>

          <View className="h-px bg-surface my-3" />

          <Pressable className="flex-row items-center justify-between py-2">
            <View className="flex-row items-center">
              <FontAwesome name="shield" size={18} color="#A3A3A3" />
              <Text className="text-text ml-3">Privacy & Safety</Text>
            </View>
            <FontAwesome name="chevron-right" size={14} color="#737373" />
          </Pressable>
        </Card>

        {/* Sign Out */}
        <Button 
          variant="ghost" 
          onPress={handleSignOut}
          fullWidth
          className="mt-4"
        >
          <Text className="text-error">Sign Out</Text>
        </Button>

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
