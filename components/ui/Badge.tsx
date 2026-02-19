import { View, Text } from 'react-native';

type BadgeVariant = 'default' | 'primary' | 'accent' | 'success' | 'warning';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string }> = {
  default: {
    bg: 'bg-surface-light',
    text: 'text-text-secondary',
  },
  primary: {
    bg: 'bg-primary/20',
    text: 'text-primary-light',
  },
  accent: {
    bg: 'bg-accent/20',
    text: 'text-accent-light',
  },
  success: {
    bg: 'bg-success/20',
    text: 'text-success',
  },
  warning: {
    bg: 'bg-warning/20',
    text: 'text-warning',
  },
};

export function Badge({ children, variant = 'default', size = 'md' }: BadgeProps) {
  const style = variantStyles[variant];
  const sizeClass = size === 'sm' ? 'px-2 py-0.5' : 'px-3 py-1';
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <View className={`rounded-full ${sizeClass} ${style.bg}`}>
      <Text className={`${textSize} font-medium ${style.text}`}>{children}</Text>
    </View>
  );
}
