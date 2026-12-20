import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Flashcard } from './src/types';
import { loadCards, saveCards } from './src/storage';

const C = {
  bg: '#101116',
  surface: '#1C1D27',
  surface2: '#242532',
  purple: '#8B5CF6',
  purpleLight: '#C4B5FD',
  white: '#F5F3FA',
  muted: '#A5A3B5',
  line: '#343545',
  danger: '#F87171',
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  compact?: boolean;
};

function AppButton({ title, onPress, secondary, danger, disabled, compact }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        secondary && styles.buttonSecondary,
        danger && styles.buttonDanger,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText, danger && styles.dangerText]}>
        {title}
      </Text>
    </Pressable>
  );
}

type EditorProps = {
  visible: boolean;
  initial?: Flashcard;
  onClose: () => void;
  onSave: (question: string, answer: string, topic: string, options: string[], correctOption: number) => void;
};

function CardEditor({ visible, initial, onClose, onSave }: EditorProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [topic, setTopic] = useState('General');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctOption, setCorrectOption] = useState(0);

  useEffect(() => {
    if (visible) {
      setQuestion(initial?.question ?? '');
      setAnswer(initial?.answer ?? '');
      setTopic(initial?.topic ?? 'General');
      setOptions(initial?.options?.length === 4 ? initial.options : ['', '', '', '']);
      setCorrectOption(initial?.correctOption ?? 0);
    }
  }, [visible, initial]);

  const submit = () => {
    if (!question.trim() || !answer.trim() || !topic.trim() || options.some((item) => !item.trim())) {
      Alert.alert('Missing information', 'Please complete the topic, question, all four choices and the explanation.');
      return;
    }
    onSave(question.trim(), answer.trim(), topic.trim(), options.map((item) => item.trim()), correctOption);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalSafe}>
        <KeyboardAvoidingView style={styles.modalContent} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.eyebrow}>{initial ? 'UPDATE YOUR DECK' : 'GROW YOUR DECK'}</Text>
                <Text style={styles.modalTitle}>{initial ? 'Edit flashcard' : 'New flashcard'}</Text>
              </View>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close editor">
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>
            <Text style={styles.fieldLabel}>TOPIC</Text>
            <TextInput value={topic} onChangeText={setTopic} placeholder="e.g. Science, History, Programming" placeholderTextColor="#777589" style={styles.input} />
            <Text style={styles.fieldLabel}>QUESTION</Text>
            <TextInput value={question} onChangeText={setQuestion} placeholder="Enter your question..." placeholderTextColor="#777589" multiline style={[styles.input, styles.questionInput]} textAlignVertical="top" />
            <Text style={styles.fieldLabel}>ANSWER CHOICES · TAP THE LETTER OF THE CORRECT ONE</Text>
            {options.map((option, i) => (
              <View key={i} style={styles.optionEditorRow}>
                <Pressable onPress={() => setCorrectOption(i)} style={[styles.correctPicker, correctOption === i && styles.correctPickerActive]}>
                  <Text style={[styles.correctPickerText, correctOption === i && styles.correctPickerTextActive]}>{correctOption === i ? '✓' : String.fromCharCode(65 + i)}</Text>
                </Pressable>
                <TextInput value={option} onChangeText={(value) => setOptions((old) => old.map((item, pos) => pos === i ? value : item))} placeholder={`Choice ${String.fromCharCode(65 + i)}`} placeholderTextColor="#777589" style={[styles.input, styles.optionInput]} />
              </View>
            ))}
            <Text style={styles.fieldLabel}>CORRECT ANSWER EXPLANATION</Text>
            <TextInput value={answer} onChangeText={setAnswer} placeholder="Explain why this answer is correct..." placeholderTextColor="#777589" multiline style={[styles.input, styles.answerInput]} textAlignVertical="top" />
            <View style={styles.editorActions}>
              <AppButton title="Cancel" secondary onPress={onClose} />
              <AppButton title="Save flashcard" onPress={submit} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export default function App() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState('All');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checkedAnswer, setCheckedAnswer] = useState(false);
  const [screen, setScreen] = useState<'study' | 'manage'>('study');
  const [loading, setLoading] = useState(true);
  const [editorVisible, setEditorVisible] = useState(false);
  const [editing, setEditing] = useState<Flashcard | undefined>();

  useEffect(() => {
    let active = true;
    loadCards()
      .then((items) => {
        if (active) setCards(items);
      })
      .catch(() => Alert.alert('Storage issue', 'Your flashcards could not be loaded.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loading) {
      saveCards(cards).catch(() => Alert.alert('Save failed', 'Your latest changes could not be saved.'));
    }
  }, [cards, loading]);

  const topics = ['All', ...Array.from(new Set(cards.map((card) => card.topic || 'General'))).sort()];
  const studyCards = selectedTopic === 'All' ? cards : cards.filter((card) => (card.topic || 'General') === selectedTopic);
  const current = studyCards[index];
  const progress = studyCards.length ? `${index + 1} / ${studyCards.length}` : '0 / 0';
  const progressPercent = studyCards.length ? ((index + 1) / studyCards.length) * 100 : 0;

  const openNew = () => {
    setEditing(undefined);
    setEditorVisible(true);
  };

  const openEdit = (card: Flashcard) => {
    setEditing(card);
    setEditorVisible(true);
  };

  const saveEditor = (question: string, answer: string, topic: string, options: string[], correctOption: number) => {
    if (editing) {
      setCards((old) => old.map((card) => card.id === editing.id ? { ...card, question, answer, topic, options, correctOption } : card));
    } else {
      setCards((old) => [...old, { id: makeId(), question, answer, topic, options, correctOption }]);
      setSelectedTopic('All');
      setIndex(cards.length);
    }
    setRevealed(false);
    setSelectedOption(null);
    setCheckedAnswer(false);
    setEditorVisible(false);
  };

  const deleteCard = (card: Flashcard) => {
    Alert.alert('Delete flashcard?', 'This card will be permanently removed from this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const position = cards.findIndex((item) => item.id === card.id);
          setCards((old) => old.filter((item) => item.id !== card.id));
          setIndex((old) => position < old ? old - 1 : Math.max(0, Math.min(old, cards.length - 2)));
          setRevealed(false);
          if (position === index) setRevealed(false);
        },
      },
    ]);
  };

  const move = (direction: -1 | 1) => {
    if (!studyCards.length) return;
    setIndex((old) => (old + direction + studyCards.length) % studyCards.length);
    setRevealed(false);
    setSelectedOption(null);
    setCheckedAnswer(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loading}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />
        <ActivityIndicator color={C.purpleLight} size="large" />
        <Text style={styles.loadingText}>Preparing your deck...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <View style={styles.app}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View>
            <View>
              <Text style={styles.brand}>SableDeck</Text>
              <Text style={styles.tagline}>FOCUS. LEARN. REMEMBER.</Text>
            </View>
          </View>
          <View style={styles.headerPill}><View style={styles.liveDot} /><Text style={styles.headerPillText}>YOUR SPACE</Text></View>
        </View>

        <View style={styles.tabs}>
          <Pressable onPress={() => setScreen('study')} style={[styles.tab, screen === 'study' && styles.activeTab]}>
            <Text style={[styles.tabText, screen === 'study' && styles.activeTabText]}>Study</Text>
          </Pressable>
          <Pressable onPress={() => setScreen('manage')} style={[styles.tab, screen === 'manage' && styles.activeTab]}>
            <Text style={[styles.tabText, screen === 'manage' && styles.activeTabText]}>Manage cards</Text>
          </Pressable>
        </View>

        {screen === 'study' ? (
          <ScrollView contentContainerStyle={styles.studyContent} showsVerticalScrollIndicator={false}>
            <View style={styles.sectionTop}>
              <View>
                <Text style={styles.eyebrow}>YOUR LEARNING SESSION</Text>
                <Text style={styles.heading}>Keep your momentum.</Text>
                <Text style={styles.subheading}>One card at a time. Make it count.</Text>
              </View>
              <View style={styles.countBadge}><Text style={styles.countText}>{progress}</Text></View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topicStrip} contentContainerStyle={styles.topicStripContent}>
              {topics.map((topic) => (
                <Pressable key={topic} onPress={() => { setSelectedTopic(topic); setIndex(0); setSelectedOption(null); setCheckedAnswer(false); setRevealed(false); }} style={[styles.topicChip, selectedTopic === topic && styles.topicChipActive]}>
                  <Text style={[styles.topicChipText, selectedTopic === topic && styles.topicChipTextActive]}>{topic}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progressPercent}%` }]} /></View>
              <Text style={styles.progressCaption}>{studyCards.length ? `${Math.round(progressPercent)}% through ${selectedTopic === 'All' ? 'this deck' : selectedTopic}` : 'Add cards or choose another topic'}</Text>
            </View>

            <View style={styles.cardShell}>
              <View style={styles.cardTopline}>
                <Text style={styles.cardLabel}>{checkedAnswer ? 'ANSWER RESULT' : revealed ? 'THE ANSWER' : 'QUESTION'}</Text>
                <Text style={styles.cardNumber}>CARD {studyCards.length ? String(index + 1).padStart(2, '0') : '--'}</Text>
              </View>
              {current ? (
                <>
                  <View style={styles.cardBody}>
                    <Text style={styles.topicLabel}>{current.topic || 'General'}</Text>
                    <View style={styles.cardOrb}><Text style={styles.cardOrbText}>{checkedAnswer || revealed ? '✦' : '?'}</Text></View>
                    <Text style={styles.cardPrompt}>{current.question}</Text>
                    {current.options?.length === 4 ? (
                      <View style={styles.choicesWrap}>
                        {current.options.map((option, optionIndex) => {
                          const isCorrect = optionIndex === (current.correctOption ?? 0);
                          const isSelected = selectedOption === optionIndex;
                          return (
                            <Pressable key={optionIndex} disabled={checkedAnswer} onPress={() => setSelectedOption(optionIndex)} style={[styles.choiceButton, isSelected && styles.choiceSelected, checkedAnswer && isCorrect && styles.choiceCorrect, checkedAnswer && isSelected && !isCorrect && styles.choiceWrong]}>
                              <Text style={[styles.choiceLetter, isSelected && styles.choiceLetterSelected, checkedAnswer && isCorrect && styles.choiceLetterSelected]}>{String.fromCharCode(65 + optionIndex)}</Text>
                              <Text style={styles.choiceText}>{option}</Text>
                              {checkedAnswer && isCorrect ? <Text style={styles.choiceMark}>✓</Text> : null}
                            </Pressable>
                          );
                        })}
                        {checkedAnswer ? (
                          <View style={styles.resultPanel}>
                            <Text style={styles.resultTitle}>{selectedOption === (current.correctOption ?? 0) ? 'Correct answer!' : 'Not quite — here is the correct answer.'}</Text>
                            <Text style={styles.resultAnswer}>{current.options[current.correctOption ?? 0]}</Text>
                            <Text style={styles.resultExplanation}>{current.answer}</Text>
                          </View>
                        ) : (
                          <AppButton title="Check answer" onPress={() => { if (selectedOption === null) { Alert.alert('Choose an answer', 'Select an option before checking.'); return; } setCheckedAnswer(true); }} disabled={selectedOption === null} />
                        )}
                      </View>
                    ) : (
                      <>
                        <Text style={styles.cardHint}>{revealed ? current.answer : 'Think it through before revealing.'}</Text>
                        <AppButton title={revealed ? 'Hide answer' : 'Show answer'} onPress={() => setRevealed((value) => !value)} />
                      </>
                    )}
                  </View>
                </>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyIcon}>✧</Text>
                  <Text style={styles.emptyTitle}>Your deck is waiting.</Text>
                  <Text style={styles.emptyCopy}>Create your first flashcard and start building your knowledge.</Text>
                  <AppButton title="Create first card" onPress={openNew} />
                </View>
              )}
              <View style={styles.cardFooter}>
                <Text style={styles.cardFooterText}>SABLEDECK  /  PERSONAL DECK</Text>
                <Text style={styles.sparkle}>✧</Text>
              </View>
            </View>

            <View style={styles.navigation}>
              <AppButton title="← Previous" secondary onPress={() => move(-1)} disabled={studyCards.length < 2} />
              <AppButton title="Next →" onPress={() => move(1)} disabled={studyCards.length < 2} />
            </View>

            <Pressable onPress={() => setScreen('manage')} style={styles.manageLink}>
              <Text style={styles.manageLinkText}>Manage your flashcards  <Text style={styles.arrow}>↗</Text></Text>
            </Pressable>
          </ScrollView>
        ) : (
          <View style={styles.manageContent}>
            <View style={styles.sectionTop}>
              <View>
                <Text style={styles.eyebrow}>YOUR COLLECTION</Text>
                <Text style={styles.heading}>Manage cards.</Text>
                <Text style={styles.subheading}>{cards.length} {cards.length === 1 ? 'card' : 'cards'} saved on this device.</Text>
              </View>
              <AppButton title="+ Add" onPress={openNew} compact />
            </View>
            {cards.length === 0 ? (
              <View style={styles.manageEmpty}>
                <Text style={styles.emptyIcon}>✧</Text>
                <Text style={styles.emptyTitle}>Nothing here yet</Text>
                <Text style={styles.emptyCopy}>Add a question and answer to create your first card.</Text>
              </View>
            ) : (
              <FlatList
                data={cards}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item, index: cardIndex }) => (
                  <View style={styles.listCard}>
                    <View style={styles.listNumber}><Text style={styles.listNumberText}>{String(cardIndex + 1).padStart(2, '0')}</Text></View>
                    <View style={styles.listMain}>
                      <Text style={styles.listTopic}>{item.topic || "General"}</Text><Text style={styles.listQuestion} numberOfLines={2}>{item.question}</Text>
                      <Text style={styles.listAnswer} numberOfLines={1}>{item.answer}</Text>
                      <View style={styles.listActions}>
                        <Pressable onPress={() => openEdit(item)}><Text style={styles.editAction}>Edit</Text></Pressable>
                        <Text style={styles.actionDivider}>·</Text>
                        <Pressable onPress={() => deleteCard(item)}><Text style={styles.deleteAction}>Delete</Text></Pressable>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => { setSelectedTopic('All'); setIndex(cardIndex); setRevealed(false); setSelectedOption(null); setCheckedAnswer(false); setScreen('study'); }}
                      style={styles.studyThis}
                    >
                      <Text style={styles.studyThisText}>↗</Text>
                    </Pressable>
                  </View>
                )}
              />
            )}
          </View>
        )}

        <View style={styles.bottomBar}>
          <Text style={styles.bottomBrand}>SABLEDECK</Text>
          <Text style={styles.bottomNote}>Your knowledge, in your hands.</Text>
          <View style={styles.bottomGlow} />
        </View>

        <CardEditor
          visible={editorVisible}
          initial={editing}
          onClose={() => setEditorVisible(false)}
          onSave={saveEditor}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topicStrip: { marginTop: 18, maxHeight: 42 },
  topicStripContent: { gap: 8, paddingRight: 8 },
  topicChip: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  topicChipActive: { backgroundColor: '#34264F', borderColor: '#7651B8' },
  topicChipText: { color: C.muted, fontSize: 11, fontWeight: '700' },
  topicChipTextActive: { color: C.purpleLight },
  topicLabel: { color: C.purpleLight, fontSize: 10, fontWeight: '800', letterSpacing: 1.4, marginBottom: 13, textTransform: 'uppercase' },
  choicesWrap: { width: '100%', gap: 9, marginTop: 18 },
  choiceButton: { minHeight: 48, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 9, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10 },
  choiceSelected: { borderColor: C.purple, backgroundColor: '#302344' },
  choiceCorrect: { borderColor: '#34D399', backgroundColor: '#15352E' },
  choiceWrong: { borderColor: '#F87171', backgroundColor: '#3A202A' },
  choiceLetter: { width: 25, height: 25, borderRadius: 8, textAlign: 'center', textAlignVertical: 'center', overflow: 'hidden', backgroundColor: '#373344', color: C.purpleLight, fontSize: 11, fontWeight: '800', paddingTop: 5 },
  choiceLetterSelected: { backgroundColor: C.purple, color: '#FFFFFF' },
  choiceText: { flex: 1, color: C.white, fontSize: 12, lineHeight: 17 },
  choiceMark: { color: '#6EE7B7', fontSize: 17, fontWeight: '800' },
  resultPanel: { backgroundColor: '#252136', borderWidth: 1, borderColor: '#59417D', borderRadius: 12, padding: 13, marginTop: 4 },
  resultTitle: { color: C.purpleLight, fontSize: 12, fontWeight: '800' },
  resultAnswer: { color: C.white, fontSize: 14, fontWeight: '800', marginTop: 7 },
  resultExplanation: { color: C.muted, fontSize: 11, lineHeight: 17, marginTop: 6 },
  optionEditorRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 9 },
  correctPicker: { width: 34, height: 42, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  correctPickerActive: { borderColor: C.purple, backgroundColor: '#34264F' },
  correctPickerText: { color: C.muted, fontWeight: '800' },
  correctPickerTextActive: { color: C.purpleLight },
  optionInput: { flex: 1, minHeight: 42, paddingVertical: 9 },
  listTopic: { color: C.purpleLight, fontSize: 9, fontWeight: '800', letterSpacing: 1, marginBottom: 4, textTransform: 'uppercase' },

  safe: { flex: 1, backgroundColor: C.bg },
  app: { flex: 1, backgroundColor: C.bg },
  loading: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 14 },
  loadingText: { color: C.muted, fontSize: 13 },
  header: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  brandMark: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#2D2149', borderWidth: 1, borderColor: '#7651B8', alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: C.purpleLight, fontSize: 23, fontWeight: '800' },
  brand: { color: C.white, fontSize: 20, fontWeight: '800', letterSpacing: 0.2 },
  tagline: { color: C.muted, fontSize: 8, letterSpacing: 1.7, marginTop: 3, fontWeight: '700' },
  headerPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.surface, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: C.line },
  liveDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: '#A78BFA' },
  headerPillText: { color: C.purpleLight, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  tabs: { flexDirection: 'row', marginHorizontal: 22, padding: 4, borderRadius: 13, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  activeTab: { backgroundColor: '#34264F' },
  tabText: { color: C.muted, fontWeight: '600', fontSize: 12 },
  activeTabText: { color: C.purpleLight },
  studyContent: { paddingHorizontal: 22, paddingTop: 27, paddingBottom: 26 },
  sectionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  eyebrow: { color: C.purpleLight, fontSize: 9, letterSpacing: 1.8, fontWeight: '800', marginBottom: 8 },
  heading: { color: C.white, fontSize: 23, fontWeight: '800', letterSpacing: -0.5 },
  subheading: { color: C.muted, fontSize: 12, marginTop: 6 },
  countBadge: { borderRadius: 11, borderWidth: 1, borderColor: '#59417D', backgroundColor: '#251D36', paddingHorizontal: 11, paddingVertical: 8 },
  countText: { color: C.purpleLight, fontWeight: '800', fontSize: 12 },
  progressWrap: { marginTop: 22, marginBottom: 19 },
  progressTrack: { height: 5, backgroundColor: '#2B2B38', borderRadius: 6, overflow: 'hidden' },
  progressFill: { height: 5, backgroundColor: C.purple, borderRadius: 6 },
  progressCaption: { color: C.muted, fontSize: 10, marginTop: 8 },
  cardShell: { backgroundColor: C.surface, borderRadius: 23, borderWidth: 1, borderColor: '#393448', padding: 19, minHeight: 330, shadowColor: C.purple, shadowOpacity: 0.13, shadowRadius: 22, shadowOffset: { width: 0, height: 9 }, elevation: 5 },
  cardTopline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { color: C.purpleLight, fontSize: 9, fontWeight: '800', letterSpacing: 1.7 },
  cardNumber: { color: '#777589', fontSize: 9, letterSpacing: 1.1, fontWeight: '700' },
  cardBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 28 },
  cardOrb: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#33244F', borderWidth: 1, borderColor: '#7352A9', alignItems: 'center', justifyContent: 'center', marginBottom: 23 },
  cardOrbText: { color: C.purpleLight, fontSize: 23, fontWeight: '700' },
  cardPrompt: { color: C.white, fontSize: 21, lineHeight: 29, fontWeight: '700', textAlign: 'center' },
  cardHint: { color: C.muted, fontSize: 11, marginTop: 13, textAlign: 'center', lineHeight: 17 },
  cardFooter: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 13, marginTop: 17, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardFooterText: { color: '#777589', fontSize: 8, letterSpacing: 1.4, fontWeight: '700' },
  sparkle: { color: C.purpleLight, fontSize: 17 },
  button: { minHeight: 46, paddingHorizontal: 18, borderRadius: 12, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center', flex: 1 },
  buttonCompact: { minHeight: 40, flex: 0, paddingHorizontal: 16 },
  buttonSecondary: { backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line },
  buttonDanger: { backgroundColor: '#351F2A', borderWidth: 1, borderColor: '#713445' },
  buttonDisabled: { opacity: 0.35 },
  buttonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  secondaryText: { color: C.white },
  dangerText: { color: '#FCA5A5' },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  navigation: { flexDirection: 'row', gap: 11, marginTop: 16 },
  manageLink: { alignSelf: 'center', paddingVertical: 20 },
  manageLinkText: { color: C.purpleLight, fontSize: 11, fontWeight: '700' },
  arrow: { color: '#A78BFA' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 35 },
  emptyIcon: { color: C.purpleLight, fontSize: 38, marginBottom: 12 },
  emptyTitle: { color: C.white, fontSize: 19, fontWeight: '800', textAlign: 'center' },
  emptyCopy: { color: C.muted, fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 8, marginBottom: 20, maxWidth: 260 },
  manageContent: { flex: 1, paddingHorizontal: 22, paddingTop: 27 },
  listContent: { paddingTop: 21, paddingBottom: 22, gap: 11 },
  listCard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 15, padding: 13, flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  listNumber: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#302344', alignItems: 'center', justifyContent: 'center' },
  listNumberText: { color: C.purpleLight, fontSize: 10, fontWeight: '800' },
  listMain: { flex: 1 },
  listQuestion: { color: C.white, fontWeight: '700', fontSize: 13, lineHeight: 19 },
  listAnswer: { color: C.muted, fontSize: 11, marginTop: 5 },
  listActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  editAction: { color: C.purpleLight, fontSize: 11, fontWeight: '700' },
  deleteAction: { color: C.danger, fontSize: 11, fontWeight: '700' },
  actionDivider: { color: '#6D6A7B' },
  studyThis: { width: 29, height: 29, borderRadius: 9, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  studyThisText: { color: C.purpleLight, fontSize: 16 },
  manageEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  bottomBar: { borderTopWidth: 1, borderTopColor: '#272733', minHeight: 49, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  bottomBrand: { color: '#777589', fontSize: 8, fontWeight: '800', letterSpacing: 1.7 },
  bottomNote: { color: '#777589', fontSize: 9 },
  bottomGlow: { position: 'absolute', width: 90, height: 2, backgroundColor: C.purple, opacity: 0.35, top: 0, left: '40%' },
  modalSafe: { flex: 1, backgroundColor: C.bg },
  modalContent: { flex: 1, padding: 23 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 30 },
  modalTitle: { color: C.white, fontSize: 24, fontWeight: '800' },
  closeText: { color: C.muted, fontSize: 23, padding: 5 },
  fieldLabel: { color: C.purpleLight, fontSize: 9, letterSpacing: 1.5, fontWeight: '800', marginBottom: 9, marginTop: 7 },
  input: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 14, color: C.white, fontSize: 14, lineHeight: 21 },
  questionInput: { minHeight: 105, marginBottom: 20 },
  answerInput: { minHeight: 145 },
  editorActions: { flexDirection: 'row', gap: 11, marginTop: 25 },
});
