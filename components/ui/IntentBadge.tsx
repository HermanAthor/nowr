import { View, Text } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import type { Intent } from '@/types';

interface IntentBadgeProps {
  intent: Intent;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const intentConfig: Record<Intent, { icon: string; label: string; color: string; bg: string }> = {
  chat: {
    icon: 'comment',
    label: 'Chat',
    color: '#8B5CF6',
    bg: 'bg-primary/20',
  },
  drink: {
    icon: 'glass',
    label: 'Grab a drink',
    color: '#F472B6',
    bg: 'bg-accent/20',
  },
  hangout: {
    icon: 'users',
    label: 'Hang together',
    color: '#22C55E',
    bg: 'bg-success/20',
  },
  wingperson: {
    icon: 'star',
    label: 'Wing-person',
    color: '#F59E0B',
    bg: 'bg-warning/20',
  },
};

const sizeConfig = {
  sm: { icon: 12, padding: 'px-2 py-1', text: 'text-xs' },
  md: { icon: 14, padding: 'px-3 py-1.5', text: 'text-sm' },
  lg: { icon: 16, padding: 'px-4 py-2', text: 'text-base' },
};

export function IntentBadge({ intent, size = 'md', showLabel = true }: IntentBadgeProps) {
  const config = intentConfig[intent];
  const sizes = sizeConfig[size];

  return (
    <View className={`flex-row items-center rounded-full ${config.bg} ${sizes.padding}`}>
      <FontAwesome name={config.icon as any} size={sizes.icon} color={config.color} />
      {showLabel && (
        <Text className={`ml-1.5 font-medium ${sizes.text}`} style={{ color: config.color }}>
          {config.label}
        </Text>
      )}
    </View>
  );
}
