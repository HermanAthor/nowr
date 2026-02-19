import { View, Pressable } from 'react-native';
import { forwardRef } from 'react';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'default' | 'elevated';
  className?: string;
}

export const Card = forwardRef<View, CardProps>(
  ({ children, onPress, variant = 'default', className = '' }, ref) => {
    const baseStyles = `
      rounded-2xl p-4
      ${variant === 'default' ? 'bg-background-card' : 'bg-background-elevated'}
    `;

    if (onPress) {
      return (
        <Pressable
          ref={ref}
          onPress={onPress}
          className={`${baseStyles} active:opacity-80 ${className}`}
        >
          {children}
        </Pressable>
      );
    }

    return (
      <View ref={ref} className={`${baseStyles} ${className}`}>
        {children}
      </View>
    );
  }
);

Card.displayName = 'Card';
