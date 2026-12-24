import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft, Send, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground } from '../../components';
import { supabase } from '../../api/supabase';
import {
  fontSize,
  fontWeight,
  spacing,
  borderRadius,
  colors,
} from '../../constants';
import type { RootStackParamList } from '../../navigation/types';
import { AIMessage } from '../../types';
import { useTheme } from '../../hooks/useTheme';

interface AssistantReply {
  message: string;
  crisis?: boolean;
  remaining?: number;
  suggestions?: { label: string; action: string }[];
}

interface AssistantError {
  error?: string;
  code?: string;
}

class AssistantRequestError extends Error {
  constructor(message = 'The assistant is unavailable right now.', public code?: string) {
    super(message);
  }
}

export function AIAssistantScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const theme = useTheme();
  const accentGradient = theme.gradient.accent;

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

  useEffect(() => {
    let active = true;
    supabase
      .from('ai_chat_sessions')
      .select('id, messages')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data || !Array.isArray(data.messages) || data.messages.length === 0) return;
        setSessionId(data.id);
        setMessages(data.messages as unknown as AIMessage[]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (messages.length <= 1) return;
    const payload = messages;
    const timer = setTimeout(() => {
      if (sessionId) {
        void supabase.from('ai_chat_sessions').update({ messages: payload as unknown as never }).eq('id', sessionId);
        return;
      }
      void supabase
        .from('ai_chat_sessions')
        .insert({ messages: payload as unknown as never })
        .select('id')
        .single()
        .then(({ data }) => {
          if (data) setSessionId(data.id);
        });
    }, 500);
    return () => clearTimeout(timer);
  }, [messages, sessionId]);

  const handleSend = async () => {
    if (!inputText.trim() || loading) return;

    const userMessage: AIMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: 'user',
      timestamp: new Date().toISOString(),
    };

    // The first message is the local greeting, not part of the conversation.
    const history = messages.slice(1).map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke<AssistantReply>('ai-chat', {
        body: { message: userMessage.text, history },
      });

      if (error) {
        const reply =
          error instanceof FunctionsHttpError
            ? ((await error.context.json().catch(() => null)) as AssistantError | null)
            : null;
        throw new AssistantRequestError(reply?.error, reply?.code);
      }
      if (!data?.message) throw new AssistantRequestError();

      const aiMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        text: data.message,
        sender: 'ai',
        timestamp: new Date().toISOString(),
        buttons: data.suggestions,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      const limitReached = error instanceof AssistantRequestError && error.code === 'daily_limit';
      const fallbackMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        text: limitReached
          ? `${error.message} In the meantime, these might help:`
          : "I'm having trouble connecting right now. If you need to talk to someone now, call or text 988. Or try one of these:",
        sender: 'ai',
        timestamp: new Date().toISOString(),
        buttons: [
          { label: 'Breathing Exercise', action: 'breathing-activity' },
          { label: 'Campus Resources', action: 'resources' },
          { label: 'Call 988', action: 'call-988' },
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
    switch (action) {
      case 'call-988':
        Linking.openURL('tel:988');
        return;
      case 'text-988':
        Linking.openURL('sms:988');
        return;
      case 'breathing-activity':
        navigation.navigate('BreathingActivity');
        return;
      case 'soothing-colors':
        navigation.navigate('SoothingColors');
        return;
      case 'focus-sort':
        navigation.navigate('FocusSort');
        return;
      case 'mindful-taps':
        navigation.navigate('MindfulTaps');
        return;
      case 'groups':
        navigation.navigate('MainTabs', { screen: 'Community' });
        return;
      case 'resources':
        navigation.navigate('MainTabs', { screen: 'Resources' });
        return;
      default:
        navigation.navigate('MainTabs');
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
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
                      <TouchableOpacity accessibilityRole="button"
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
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim() || loading}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              accessibilityState={{ disabled: !inputText.trim() || loading }}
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
