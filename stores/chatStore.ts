import { create } from 'zustand';
import { supabase, Tables, Channels } from '@/services/supabase';
import type { Chat, Message, User } from '@/types';
import { RealtimeChannel } from '@supabase/supabase-js';

interface ChatState {
  chats: Chat[];
  activeChat: Chat | null;
  messages: Message[];
  isLoading: boolean;
  channel: RealtimeChannel | null;
  
  // Actions
  fetchChats: () => Promise<void>;
  openChat: (otherUserId: string) => Promise<Chat | null>;
  setActiveChat: (chat: Chat | null) => void;
  fetchMessages: (chatId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<{ error: Error | null }>;
  subscribeToChat: (chatId: string) => void;
  unsubscribe: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chats: [],
  activeChat: null,
  messages: [],
  isLoading: false,
  channel: null,

  fetchChats: async () => {
    set({ isLoading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from(Tables.CHATS)
        .select(`
          *,
          user1:users!chats_user1_id_fkey(*),
          user2:users!chats_user2_id_fkey(*)
        `)
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform to include other_user
      const chats = (data || []).map((chat) => ({
        ...chat,
        other_user: chat.user1_id === user.id ? chat.user2 : chat.user1,
      })) as Chat[];

      set({ chats });
    } catch (error) {
      console.error('Error fetching chats:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  openChat: async (otherUserId) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      // Check for existing chat
      const { data: existingChat } = await supabase
        .from(Tables.CHATS)
        .select('*')
        .or(`and(user1_id.eq.${user.id},user2_id.eq.${otherUserId}),and(user1_id.eq.${otherUserId},user2_id.eq.${user.id})`)
        .single();

      if (existingChat) {
        set({ activeChat: existingChat as Chat });
        get().subscribeToChat(existingChat.id);
        return existingChat as Chat;
      }

      // Create new chat
      const { data: newChat, error } = await supabase
        .from(Tables.CHATS)
        .insert({
          user1_id: user.id,
          user2_id: otherUserId,
        })
        .select()
        .single();

      if (error) throw error;
      
      set({ activeChat: newChat as Chat });
      get().subscribeToChat(newChat.id);
      return newChat as Chat;
    } catch (error) {
      console.error('Error opening chat:', error);
      return null;
    }
  },

  setActiveChat: (chat) => {
    set({ activeChat: chat, messages: [] });
    if (chat) {
      get().subscribeToChat(chat.id);
      get().fetchMessages(chat.id);
    } else {
      get().unsubscribe();
    }
  },

  fetchMessages: async (chatId) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from(Tables.MESSAGES)
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      set({ messages: (data || []) as Message[] });
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  sendMessage: async (content) => {
    const { activeChat } = get();
    if (!activeChat) return { error: new Error('No active chat') };

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from(Tables.MESSAGES)
        .insert({
          chat_id: activeChat.id,
          sender_id: user.id,
          content,
        });

      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },

  subscribeToChat: (chatId) => {
    get().unsubscribe();

    const channel = supabase
      .channel(Channels.chat(chatId))
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: Tables.MESSAGES,
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          set((state) => ({
            messages: [...state.messages, newMessage],
          }));
        }
      )
      .subscribe();

    set({ channel });
  },

  unsubscribe: () => {
    const { channel } = get();
    if (channel) {
      supabase.removeChannel(channel);
      set({ channel: null });
    }
  },
}));
