import React, { useState, useRef, useEffect } from 'react';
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
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { ArrowLeft, Send, Users } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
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
import { GroupChat } from '../../types';

type GroupChatRouteProp = RouteProp<RootStackParamList, 'GroupChat'>;

// Sample messages
const SAMPLE_MESSAGES: (GroupChat & { userName: string })[] = [
  {
    id: '1',
    group_id: '1',
    user_id: 'other1',
    userName: 'Sarah M.',
    message: 'Hey everyone! Anyone studying for the midterm tomorrow?',
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: '2',
    group_id: '1',
    user_id: 'other2',
    userName: 'John D.',
    message: 'Yes! I was thinking of going to the library around 6pm. Want to join?',
    created_at: new Date(Date.now() - 3500000).toISOString(),
  },
  {
    id: '3',
    group_id: '1',
    user_id: 'other1',
    userName: 'Sarah M.',
    message: "That works for me! Room 204 has good tables. I'll save us spots.",
    created_at: new Date(Date.now() - 3400000).toISOString(),
  },
  {
    id: '4',
    group_id: '1',
    user_id: 'other3',
    userName: 'Mike T.',
    message: "Count me in! I'll bring snacks 🍪",
    created_at: new Date(Date.now() - 3300000).toISOString(),
  },
];

export function GroupChatScreen() {
  const navigation = useNavigation();
  const route = useRoute<GroupChatRouteProp>();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  const { groupId, groupName } = route.params;
  const [messages, setMessages] = useState(SAMPLE_MESSAGES);
  const [inputText, setInputText] = useState('');

  useEffect(() => {
    // Subscribe to real-time messages
    const subscription = supabase
      .channel(`group-${groupId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'group_chats',
        filter: `group_id=eq.${groupId}`,
      }, (payload) => {
        // Add new message to the list
        console.log('New message:', payload);
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [groupId]);

  const handleSend = async () => {
    if (!inputText.trim() || !user) return;

    const newMessage = {
      id: Date.now().toString(),
      group_id: groupId,
      user_id: user.id,
      userName: user.name,
      message: inputText.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages([...messages, newMessage]);
    setInputText('');

    // Save to database
    try {
      await supabase.from('group_chats').insert({
        group_id: groupId,
        user_id: user.id,
        message: inputText.trim(),
      });
    } catch (error) {
      console.error('Error sending message:', error);
    }

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.background.card }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
              {groupName}
            </Text>
            <View style={styles.memberCount}>
              <Users size={14} color={theme.text.secondary} />
              <Text style={[styles.memberText, { color: theme.text.secondary }]}>
                48 members
              </Text>
            </View>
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
            {messages.map((message) => {
              const isOwnMessage = message.user_id === user?.id;
              
              return (
                <View
                  key={message.id}
                  style={[
                    styles.messageWrapper,
                    isOwnMessage ? styles.ownMessageWrapper : styles.otherMessageWrapper,
                  ]}
                >
                  {!isOwnMessage && (
                    <Text style={[styles.senderName, { color: theme.text.accent }]}>
                      {message.userName}
                    </Text>
                  )}
                  <View
                    style={[
                      styles.messageBubble,
                      isOwnMessage ? styles.ownBubble : styles.otherBubble,
                      {
                        backgroundColor: isOwnMessage
                          ? theme.text.accent
                          : theme.background.card,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.messageText,
                        { color: isOwnMessage ? colors.white : theme.text.primary },
                      ]}
                    >
                      {message.message}
                    </Text>
                    <Text
                      style={[
                        styles.messageTime,
                        { color: isOwnMessage ? 'rgba(255,255,255,0.7)' : theme.text.muted },
                      ]}
                    >
                      {formatTime(message.created_at)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Input */}
          <View style={[styles.inputContainer, { backgroundColor: theme.background.card }]}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type a message..."
              placeholderTextColor={theme.input.placeholder}
              style={[styles.input, { color: theme.text.primary }]}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim()}
              style={[styles.sendButton, { opacity: inputText.trim() ? 1 : 0.5 }]}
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
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  headerInfo: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  memberCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  memberText: {
    fontSize: fontSize.xs,
  },
  keyboardView: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  messageWrapper: {
    maxWidth: '80%',
  },
  ownMessageWrapper: {
    alignSelf: 'flex-end',
  },
  otherMessageWrapper: {
    alignSelf: 'flex-start',
  },
  senderName: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
    marginLeft: spacing.sm,
  },
  messageBubble: {
    padding: spacing.md,
    borderRadius: borderRadius.xl,
  },
  ownBubble: {
    borderBottomRightRadius: borderRadius.sm,
  },
  otherBubble: {
    borderBottomLeftRadius: borderRadius.sm,
  },
  messageText: {
    fontSize: fontSize.base,
    lineHeight: 22,
  },
  messageTime: {
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
    alignSelf: 'flex-end',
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

export default GroupChatScreen;
