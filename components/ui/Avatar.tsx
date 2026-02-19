import { View, Image, Text } from 'react-native';

interface AvatarProps {
  source?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeConfig = {
  sm: { container: 'w-8 h-8', text: 'text-sm' },
  md: { container: 'w-12 h-12', text: 'text-lg' },
  lg: { container: 'w-16 h-16', text: 'text-xl' },
  xl: { container: 'w-24 h-24', text: 'text-3xl' },
};

export function Avatar({ source, name, size = 'md' }: AvatarProps) {
  const sizes = sizeConfig[size];
  const initial = name?.charAt(0).toUpperCase() || '?';

  if (source) {
    return (
      <Image
        source={{ uri: source }}
        className={`${sizes.container} rounded-full bg-surface`}
      />
    );
  }

  return (
    <View className={`${sizes.container} rounded-full bg-primary/30 items-center justify-center`}>
      <Text className={`${sizes.text} font-bold text-primary-light`}>{initial}</Text>
    </View>
  );
}
