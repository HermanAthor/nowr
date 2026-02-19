import { Pressable, Text, ActivityIndicator, View } from 'react-native';
import { forwardRef } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

const variantStyles: Record<ButtonVariant, { base: string; pressed: string; text: string }> = {
  primary: {
    base: 'bg-primary',
    pressed: 'bg-primary-dark',
    text: 'text-white font-semibold',
  },
  secondary: {
    base: 'bg-surface border border-primary/30',
    pressed: 'bg-surface-light',
    text: 'text-primary font-semibold',
  },
  ghost: {
    base: 'bg-transparent',
    pressed: 'bg-surface',
    text: 'text-text-secondary',
  },
  danger: {
    base: 'bg-error',
    pressed: 'bg-error/80',
    text: 'text-white font-semibold',
  },
};

const sizeStyles: Record<ButtonSize, { button: string; text: string }> = {
  sm: {
    button: 'px-3 py-2 rounded-lg',
    text: 'text-sm',
  },
  md: {
    button: 'px-5 py-3 rounded-xl',
    text: 'text-base',
  },
  lg: {
    button: 'px-6 py-4 rounded-xl',
    text: 'text-lg',
  },
};

export const Button = forwardRef<View, ButtonProps>(
  (
    {
      onPress,
      variant = 'primary',
      size = 'md',
      disabled = false,
      loading = false,
      children,
      fullWidth = false,
      icon,
      className = '',
    },
    ref
  ) => {
    const variantStyle = variantStyles[variant];
    const sizeStyle = sizeStyles[size];

    return (
      <Pressable
        ref={ref}
        onPress={onPress}
        disabled={disabled || loading}
        className={`
          flex-row items-center justify-center
          ${sizeStyle.button}
          ${variantStyle.base}
          ${fullWidth ? 'w-full' : ''}
          ${disabled ? 'opacity-50' : ''}
          ${className}
        `}
        style={({ pressed }) => ({
          backgroundColor: pressed ? undefined : undefined,
        })}
      >
        {loading ? (
          <ActivityIndicator color={variant === 'primary' ? '#fff' : '#8B5CF6'} />
        ) : (
          <>
            {icon && <View className="mr-2">{icon}</View>}
            <Text className={`${variantStyle.text} ${sizeStyle.text}`}>
              {children}
            </Text>
          </>
        )}
      </Pressable>
    );
  }
);

Button.displayName = 'Button';
