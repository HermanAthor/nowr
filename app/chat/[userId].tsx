import { useEffect, useState, useRef } from 'react';
import { View, Text, FlatList, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { Avatar, Button } from '@/components/ui';
import { useChatStore, useAuthStore } from '@/stores';
import { supabase, Tables } from '@/services/supabase';
import type { User, Message } from '@/types';

const ICEBREAKERS = [
  "What brings you here tonight? 🎉",
  "First time at this place? 🍸",
  "Having a good night so far? ✨",
  "What's your go-to drink? 🥃",
];

function MessageBubble({ message, isOwn, otherUser }: { message: Message; isOwn: boolean; otherUser: User | null }) {
  return (
    <View className={`flex-row mb-3 ${isOwn ? 'justify-end' : 'justify-start'}`}>
      {!isOwn && (
        <Avatar source={otherUser?.photo_url} name={otherUser?.alias} size="sm" />
      )}
      <View 
        className={`
          max-w-[75%] px-4 py-3 rounded-2xl
          ${isOwn ? 'bg-primary rounded-br-sm' : 'bg-surface rounded-bl-sm ml-2'}
        `}
      >
        <Text className={isOwn ? 'text-white' : 'text-text'}>{message.content}</Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const [message, setMessage] = useState('');
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const flatListRef = useRef<FlatList>(null);
  
  const { user: currentUser } = useAuthStore();
  const { messages, activeChat, openChat, sendMessage, isLoading } = useChatStore();

  useEffect(() => {
    if (userId) {
      initChat();
    }
  }, [userId]);

  const initChat = async () => {
    if (!userId) return;
    
    // Open or create chat
    await openChat(userId);
    
    // Fetch other user's info
    const { data } = await supabase
      .from(Tables.USERS)
      .select('*')
      .eq('id', userId)
      .single();
    
    if (data) {
      setOtherUser(data as User);
    }
  };

  const handleSend = async () => {
    if (!message.trim()) return;
    
    await sendMessage(message.trim());
    setMessage('');
    
    // Scroll to bottom
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleIcebreaker = (text: string) => {
    setMessage(text);
  };

  const handleMeetHere = () => {
    if (!activeChat) return;
    router.push(`/meetup/${activeChat.id}`);
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View className="flex-row items-center px-4 py-3 border-b border-surface">
          <Pressable onPress={() => router.back()} className="mr-3">
            <FontAwesome name="arrow-left" size={20} color="#A3A3A3" />
          </Pressable>
          
          <Pressable 
            onPress={() => router.push(`/user/${userId}`)}
            className="flex-row items-center flex-1"
          >
            <Avatar source={otherUser?.photo_url} name={otherUser?.alias} size="md" />
            <View className="ml-3">
              <Text className="text-text font-semibold text-lg">{otherUser?.alias || 'Loading...'}</Text>
              <Text className="text-text-muted text-sm">Tap to view profile</Text>
            </View>
          </Pressable>

          <Button variant="secondary" size="sm" onPress={handleMeetHere}>
            Meet Here
          </Button>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MessageBubble 
              message={item} 
              isOwn={item.sender_id === currentUser?.id}
              otherUser={otherUser}
            />
          )}
          contentContainerStyle={{ padding: 16 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View className="items-center py-8">
              <Text className="text-text-secondary mb-4">Start the conversation!</Text>
              
              {/* Icebreaker suggestions */}
              <View className="gap-2 w-full">
                {ICEBREAKERS.map((text, index) => (
                  <Pressable
                    key={index}
                    onPress={() => handleIcebreaker(text)}
                    className="bg-surface px-4 py-3 rounded-xl"
                  >
                    <Text className="text-text-secondary">{text}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          }
        />

        {/* Input */}
        <View className="flex-row items-end px-4 py-3 border-t border-surface">
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Type a message..."
            placeholderTextColor="#737373"
            multiline
            maxLength={500}
            className="flex-1 bg-surface rounded-2xl px-4 py-3 text-text mr-3 max-h-24"
          />
          <Pressable 
            onPress={handleSend}
            disabled={!message.trim()}
            className={`
              w-12 h-12 rounded-full items-center justify-center
              ${message.trim() ? 'bg-primary' : 'bg-surface'}
            `}
          >
            <FontAwesome 
              name="send" 
              size={18} 
              color={message.trim() ? '#fff' : '#737373'} 
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
