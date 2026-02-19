import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignIn, useSignUp, useOAuth } from '@clerk/clerk-expo';
import { FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { startOAuthFlow: startGoogleOAuth } = useOAuth({ strategy: 'oauth_google' });
  const { startOAuthFlow: startAppleOAuth } = useOAuth({ strategy: 'oauth_apple' });
  
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pendingVerification, setPendingVerification] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showEmailInput, setShowEmailInput] = useState(false);

  const handleEmailAuth = async () => {
    if (!signInLoaded || !signUpLoaded) return;
    
    if (!showEmailInput) {
      setShowEmailInput(true);
      return;
    }
    
    setError(null);
    setIsLoading(true);

    try {
      if (!email) {
        setError('Please enter your email');
        setIsLoading(false);
        return;
      }

      if (isSignUp) {
        await signUp.create({ emailAddress: email });
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setPendingVerification(true);
      } else {
        const { supportedFirstFactors } = await signIn.create({ identifier: email });
        const emailFactor = supportedFirstFactors?.find(
          (factor) => factor.strategy === 'email_code'
        );
        if (emailFactor && 'emailAddressId' in emailFactor) {
          await signIn.prepareFirstFactor({
            strategy: 'email_code',
            emailAddressId: emailFactor.emailAddressId,
          });
          setPendingVerification(true);
        }
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!signInLoaded || !signUpLoaded) return;
    setError(null);
    setIsLoading(true);

    try {
      if (isSignUp) {
        const result = await signUp.attemptEmailAddressVerification({ code });
        if (result.status === 'complete') {
          await setSignUpActive({ session: result.createdSessionId });
        }
      } else {
        const result = await signIn.attemptFirstFactor({ strategy: 'email_code', code });
        if (result.status === 'complete') {
          await setSignInActive({ session: result.createdSessionId });
        }
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.message || 'Invalid code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setError(null);
    setIsLoading(true);
    
    try {
      const startOAuth = provider === 'google' ? startGoogleOAuth : startAppleOAuth;
      const { createdSessionId, setActive } = await startOAuth({
        redirectUrl: Linking.createURL('/(auth)/login', { scheme: 'nowrapp' }),
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      }
    } catch (err: any) {
      setError('OAuth sign in failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Verification screen
  if (pendingVerification) {
    return (
      <LinearGradient colors={['#0F0F0F', '#1a1025', '#0F0F0F']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardView}
          >
            <View style={styles.content}>
              <Pressable 
                onPress={() => {
                  setPendingVerification(false);
                  setCode('');
                  setError(null);
                }}
                style={styles.backButton}
              >
                <FontAwesome name="arrow-left" size={16} color="#A3A3A3" />
                <Text style={styles.backText}>Back</Text>
              </Pressable>

              <View style={styles.verifyHeader}>
                <Text style={styles.verifyTitle}>Check your email</Text>
                <Text style={styles.verifySubtitle}>
                  We sent a verification code to{"\n"}
                  <Text style={styles.emailHighlight}>{email}</Text>
                </Text>
              </View>

              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="Enter 6-digit code"
                placeholderTextColor="#737373"
                keyboardType="number-pad"
                autoFocus
                style={styles.codeInput}
              />

              {error && <Text style={styles.errorText}>{error}</Text>}

              <Pressable onPress={handleVerifyCode} disabled={isLoading}>
                <LinearGradient
                  colors={['#8B5CF6', '#A855F7', '#D946EF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientButton}
                >
                  <Text style={styles.gradientButtonText}>
                    {isLoading ? 'Verifying...' : 'Verify Code'}
                  </Text>
                </LinearGradient>
              </Pressable>

              <Pressable onPress={handleEmailAuth} style={styles.resendButton}>
                <Text style={styles.resendText}>
                  Didn't receive a code? <Text style={styles.linkText}>Resend</Text>
                </Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#0F0F0F', '#1a1025', '#0F0F0F']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <View style={styles.content}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.logo}>nowr</Text>
              <Text style={styles.tagline}>
                <Text style={styles.taglineLight}>Connect </Text>
                <Text style={styles.taglineBold}>instantly</Text>
              </Text>
              <Text style={styles.subtitle}>
                Meet people at bars, clubs, and venues.{"\n"}Right here, right now.
              </Text>
            </View>

            {/* Buttons */}
            <View style={styles.buttonSection}>
              {/* Email Input (shown when expanded) */}
              {showEmailInput && (
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email"
                  placeholderTextColor="#737373"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoFocus
                  style={styles.emailInput}
                />
              )}

              {/* Email Button */}
              <Pressable onPress={handleEmailAuth} disabled={isLoading}>
                <LinearGradient
                  colors={['#8B5CF6', '#A855F7', '#D946EF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientButton}
                >
                  <Text style={styles.gradientButtonText}>
                    {isLoading ? 'Loading...' : (showEmailInput ? 'Continue' : 'Log in with Email')}
                  </Text>
                </LinearGradient>
              </Pressable>

              {/* Divider */}
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or continue with</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* OAuth Buttons */}
              <Pressable 
                onPress={() => handleOAuth('google')} 
                style={styles.oauthButton}
                disabled={isLoading}
              >
                <FontAwesome name="google" size={18} color="#FFFFFF" />
                <Text style={styles.oauthButtonText}>Continue with Google</Text>
              </Pressable>

              <Pressable 
                onPress={() => handleOAuth('apple')} 
                style={styles.oauthButton}
                disabled={isLoading}
              >
                <FontAwesome name="apple" size={20} color="#FFFFFF" />
                <Text style={styles.oauthButtonText}>Continue with Apple</Text>
              </Pressable>

              {error && <Text style={styles.errorText}>{error}</Text>}

              {/* Toggle */}
              <Pressable onPress={() => setIsSignUp(!isSignUp)} style={styles.toggleButton}>
                <Text style={styles.toggleText}>
                  {isSignUp ? "Already have an account? " : "Don't have an account? "}
                  <Text style={styles.linkText}>{isSignUp ? 'Sign in' : 'Sign up'}</Text>
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'flex-end',
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    fontSize: 56,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 16,
  },
  tagline: {
    fontSize: 28,
    textAlign: 'center',
    marginBottom: 8,
  },
  taglineLight: {
    color: '#FFFFFF',
    fontWeight: '300',
  },
  taglineBold: {
    color: '#8B5CF6',
    fontWeight: '700',
    fontStyle: 'italic',
  },
  subtitle: {
    color: '#A3A3A3',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  buttonSection: {
    gap: 12,
  },
  emailInput: {
    backgroundColor: '#1F1F1F',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  gradientButton: {
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
  },
  gradientButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#2A2A2A',
  },
  dividerText: {
    color: '#737373',
    fontSize: 13,
    marginHorizontal: 16,
  },
  oauthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: '#1F1F1F',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  oauthButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
  },
  errorText: {
    color: '#EF4444',
    textAlign: 'center',
    marginTop: 8,
  },
  toggleButton: {
    marginTop: 16,
    paddingVertical: 8,
  },
  toggleText: {
    color: '#A3A3A3',
    textAlign: 'center',
    fontSize: 15,
  },
  linkText: {
    color: '#8B5CF6',
    fontWeight: '600',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  backText: {
    color: '#A3A3A3',
    marginLeft: 8,
    fontSize: 15,
  },
  verifyHeader: {
    marginBottom: 24,
  },
  verifyTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  verifySubtitle: {
    color: '#A3A3A3',
    fontSize: 15,
    lineHeight: 22,
  },
  emailHighlight: {
    color: '#8B5CF6',
  },
  codeInput: {
    backgroundColor: '#1F1F1F',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 24,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2A2A2A',
    marginBottom: 16,
    textAlign: 'center',
    letterSpacing: 8,
  },
  resendButton: {
    marginTop: 16,
    paddingVertical: 8,
  },
  resendText: {
    color: '#A3A3A3',
    textAlign: 'center',
    fontSize: 15,
  },
});
