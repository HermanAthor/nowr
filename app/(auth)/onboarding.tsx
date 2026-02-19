import { useState } from 'react';
import { 
  View, 
  Text, 
  Image, 
  Pressable, 
  KeyboardAvoidingView, 
  Platform, 
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { FontAwesome } from '@expo/vector-icons';
import { useUser } from '@clerk/clerk-expo';
import { Button, Input, Avatar } from '@/components/ui';
import { useAuthStore } from '@/stores';

export default function OnboardingScreen() {
  const { user: clerkUser } = useUser();
  const [alias, setAlias] = useState('');
  const [bio, setBio] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const { createUserProfile, updateUserProfile } = useAuthStore();

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!alias.trim()) {
        setError('Please enter a name or alias');
        return;
      }
      setError(null);
      setStep(2);
    }
  };

  const handleComplete = async () => {
    if (!clerkUser) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      // First create the user profile in Supabase
      const createResult = await createUserProfile(clerkUser.id, alias.trim());
      
      if (createResult.error) {
        throw createResult.error;
      }
      
      // Then update with additional info if provided
      if (bio.trim() || photoUri) {
        await updateUserProfile({
          bio: bio.trim() || null,
          photo_url: photoUri, // In production, upload to storage first
        });
      }
      
      router.replace('/(main)');
    } catch (err: any) {
      setError(err.message || 'Failed to create profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View className="flex-1 px-6 pt-8">
            {/* Progress indicator */}
            <View className="flex-row gap-2 mb-8">
              <View className={`flex-1 h-1 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-surface'}`} />
              <View className={`flex-1 h-1 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-surface'}`} />
            </View>

            {step === 1 ? (
              <View className="flex-1">
                <ScrollView 
                  className="flex-1" 
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text className="text-3xl font-bold text-text mb-2">What should we call you?</Text>
                  <Text className="text-text-secondary mb-8">
                    You can use a nickname or alias. Your real name isn't required.
                  </Text>

                  {/* Photo picker */}
                  <View className="items-center mb-8">
                    <Pressable onPress={pickImage} className="relative">
                      {photoUri ? (
                        <Image 
                          source={{ uri: photoUri }} 
                          className="w-28 h-28 rounded-full"
                        />
                      ) : (
                        <View className="w-28 h-28 rounded-full bg-surface items-center justify-center">
                          <FontAwesome name="camera" size={32} color="#737373" />
                        </View>
                      )}
                      <View className="absolute bottom-0 right-0 bg-primary rounded-full p-2">
                        <FontAwesome name="plus" size={12} color="#fff" />
                      </View>
                    </Pressable>
                    <Text className="text-text-muted text-sm mt-2">Add a photo</Text>
                  </View>

                  <Input
                    value={alias}
                    onChangeText={setAlias}
                    placeholder="Your name or alias"
                    maxLength={20}
                    autoFocus
                  />

                  {error && (
                    <Text className="text-error text-center mt-4">{error}</Text>
                  )}
                </ScrollView>
                
                {/* Fixed buttons at bottom */}
                <View className="pb-4 pt-2">
                  <Button onPress={handleNext} fullWidth size="lg">
                    Continue
                  </Button>
                </View>
              </View>
            ) : (
              <View className="flex-1">
                <ScrollView 
                  className="flex-1" 
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text className="text-3xl font-bold text-text mb-2">Add an icebreaker</Text>
                  <Text className="text-text-secondary mb-8">
                    Give people something to talk about. Keep it fun and casual.
                  </Text>

                  <Input
                    value={bio}
                    onChangeText={setBio}
                    placeholder="e.g., Ask me about the best cocktails here..."
                    multiline
                    numberOfLines={3}
                    maxLength={100}
                  />
                  
                  <Text className="text-text-muted text-sm mt-2 ml-1">
                    {bio.length}/100 characters
                  </Text>

                  {error && (
                    <Text className="text-error text-center mt-4">{error}</Text>
                  )}
                </ScrollView>
                
                {/* Fixed buttons at bottom */}
                <View className="gap-3 pb-4 pt-2">
                  <Button onPress={handleComplete} loading={isLoading} fullWidth size="lg">
                    Get Started
                  </Button>
                  <Button variant="ghost" onPress={handleComplete}>
                    Skip for now
                  </Button>
                </View>
              </View>
            )}
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
