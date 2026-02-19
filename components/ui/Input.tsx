import { TextInput, View, Text } from 'react-native';
import { forwardRef, useState } from 'react';

interface InputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  secureTextEntry?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad' | 'number-pad';
  autoFocus?: boolean;
}

export const Input = forwardRef<TextInput, InputProps>(
  (
    {
      value,
      onChangeText,
      placeholder,
      label,
      error,
      secureTextEntry,
      multiline,
      numberOfLines = 1,
      maxLength,
      autoCapitalize = 'none',
      keyboardType = 'default',
      autoFocus = false,
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
      <View className="w-full">
        {label && (
          <Text className="text-text-secondary text-sm mb-2 ml-1">{label}</Text>
        )}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#737373"
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          numberOfLines={numberOfLines}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          autoFocus={autoFocus}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className={`
            bg-surface rounded-xl px-4 py-3
            text-text text-base
            ${isFocused ? 'border-2 border-primary' : 'border border-surface-light'}
            ${error ? 'border-error' : ''}
            ${multiline ? 'min-h-[100px] text-top' : ''}
          `}
          style={{ textAlignVertical: multiline ? 'top' : 'center' }}
        />
        {error && (
          <Text className="text-error text-sm mt-1 ml-1">{error}</Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';
