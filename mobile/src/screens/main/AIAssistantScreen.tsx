import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft, Send, Mic, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Button } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '../../services/supabase';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
  gradients,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { AIMessage } from '../../types';

export function AIAssistantScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const darkMode = useAppStore((state) => state.darkMode);
  const { moodLogs, currentWellness } = useAppStore();
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: '1',
      text: "Hi! I'm the Campaura assistant. I can help with campus life, finding resources, or just talking through how you're feeling. What's on your mind?",
      sender: 'ai',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const handleSend = async () => {
    if (!inputText.trim() || loading) return;

    const userMessage: AIMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: 'user',
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setLoading(true);

    try {
      // Get user's session token for authentication
      const { data: { session } } = await supabase.auth.getSession();
      
      // Use session token if available, otherwise use anon key
      const authToken = session?.access_token || SUPABASE_ANON_KEY;
      
      console.log('Calling AI with URL:', `${SUPABASE_URL}/functions/v1/ai-chat`);
      console.log('Auth token exists:', !!authToken);
      
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/ai-chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`,
            'apikey': SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            message: inputText.trim(),
            sessionId,
            context: {
              recentMoodLogs: moodLogs.slice(0, 5),
              wellnessMetrics: currentWellness,
              userName: user?.name,
            },
          }),
        }
      );

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('AI Function error:', errorText);
        throw new Error(`AI request failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();

      if (data.sessionId) {
        setSessionId(data.sessionId);
      }

      const aiMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        text: data.message || "I'm sorry, I couldn't process that. Can you try again?",
        sender: 'ai',
        timestamp: new Date().toISOString(),
        buttons: data.suggestions,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('AI error:', error);
      
      // Fallback response when AI service is unavailable
      const fallbackMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        text: "I'm having trouble connecting right now, but I'm here for you. In the meantime, would you like to try one of these calming activities?",
        sender: 'ai',
        timestamp: new Date().toISOString(),
        buttons: [
          { label: '🌬️ Breathing Exercise', action: 'breathing-activity' },
          { label: '🎨 Soothing Colors', action: 'soothing-colors' },
          { label: '🏫 Campus Resources', action: 'campus-map' },
        ],
      };
      setMessages((prev) => [...prev, fallbackMessage]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleButtonPress = (action: string) => {
    const screenMap: Record<string, keyof RootStackParamList> = {
      'breathing-activity': 'BreathingActivity',
      'soothing-colors': 'SoothingColors',
      'focus-sort': 'FocusSort',
      'mindful-taps': 'MindfulTaps',
      'study-buddies': 'StudyBuddies',
      'campus-map': 'CampusMap',
      'resources': 'CampusMap',
      'unwind': 'MainTabs',
    };
    const screen = screenMap[action] || 'MainTabs';
    navigation.navigate(screen as any);
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <LinearGradient colors={accentGradient} style={styles.headerIcon}>
              <Sparkles size={16} color={colors.white} />
            </LinearGradient>
            <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
              AI Assistant
            </Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
          keyboardVerticalOffset={10}
        >
          {/* Messages */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((message) => (
              <View
                key={message.id}
                style={[
                  styles.messageBubble,
                  message.sender === 'user'
                    ? styles.userBubble
                    : styles.aiBubble,
                  {
                    backgroundColor:
                      message.sender === 'user'
                        ? theme.text.accent
                        : theme.background.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    {
                      color:
                        message.sender === 'user'
                          ? colors.white
                          : theme.text.primary,
                    },
                  ]}
                >
                  {message.text}
                </Text>
                
                {message.buttons && (
                  <View style={styles.buttonsContainer}>
                    {message.buttons.map((button, index) => (
                      <TouchableOpacity
                        key={index}
                        onPress={() => handleButtonPress(button.action)}
                        style={[styles.actionButton, { backgroundColor: theme.background.card }]}
                      >
                        <Text style={[styles.actionButtonText, { color: theme.text.accent }]}>
                          {button.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ))}
            
            {loading && (
              <View style={[styles.messageBubble, styles.aiBubble, { backgroundColor: theme.background.card }]}>
                <Text style={[styles.messageText, { color: theme.text.secondary }]}>
                  Thinking...
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Input */}
          <View style={[styles.inputContainer, { backgroundColor: theme.background.card }]}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type your message..."
              placeholderTextColor={theme.input.placeholder}
              style={[styles.input, { color: theme.text.primary }]}
              multiline
              maxLength={500}
            />
            <TouchableOpacity style={styles.micButton}>
              <Mic size={20} color={theme.text.muted} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim() || loading}
              style={[
                styles.sendButton,
                { opacity: !inputText.trim() || loading ? 0.5 : 1 },
              ]}
            >
              <LinearGradient colors={accentGradient} style={styles.sendButtonGradient}>
                <Send size={18} color={colors.white} />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  keyboardView: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: spacing.xl,
    paddingTop: 0,
    gap: spacing.md,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: spacing.md,
    borderRadius: borderRadius.xl,
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: borderRadius.sm,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: borderRadius.sm,
  },
  messageText: {
    fontSize: fontSize.base,
    lineHeight: 22,
  },
  buttonsContainer: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  actionButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
  actionButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    margin: spacing.md,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: fontSize.base,
    maxHeight: 100,
    paddingVertical: spacing.sm,
  },
  micButton: {
    padding: spacing.sm,
  },
  sendButton: {},
  sendButtonGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AIAssistantScreen;
