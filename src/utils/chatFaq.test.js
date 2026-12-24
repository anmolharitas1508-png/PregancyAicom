import {getChatReply, getChatTopic} from './chatFaq';

describe('getChatTopic', () => {
  test.each([
    ['What foods are good during pregnancy?', 'nutrition'],
    ['When should I take folic acid?', 'nutrition'],
    ['Which foods should I avoid?', 'foodsToAvoid'],
    ['Can I eat papaya?', 'foodsToAvoid'],
    ['How much coffee is ok?', 'caffeine'],
    ['Is mild back pain normal in pregnancy?', 'backPain'],
    ['kamar dard ho raha hai', 'backPain'],
    ['How can I sleep better while pregnant?', 'sleep'],
    ['subah ulti hoti hai', 'nausea'],
    ['bahut acidity ho rahi hai', 'heartburn'],
    ['Is yoga safe?', 'exercise'],
    ['baby kicks kam lag rahe hain', 'movement'],
    ['When is the anomaly scan?', 'scans'],
    ['Can I take paracetamol?', 'medicine'],
    ['How is my baby developing this week?', 'babyWeek'],
    ['week 20', 'babyWeek'],
    ['hello', 'greeting'],
    ['thank you', 'thanks'],
    ['asdfgh', null],
  ])('%s → %s', (question, topic) => {
    expect(getChatTopic(question)).toBe(topic);
  });
});

describe('getChatReply', () => {
  test('different questions get different answers', () => {
    const questions = [
      'What foods are good during pregnancy?',
      'Is mild back pain normal in pregnancy?',
      'How can I sleep better while pregnant?',
      'How is my baby developing this week?',
    ];
    const replies = questions.map(question =>
      getChatReply({question, language: 'en', week: 15}),
    );
    expect(new Set(replies).size).toBe(questions.length);
  });

  test('baby development uses the current week', () => {
    expect(
      getChatReply({question: 'How is my baby this week?', week: 15}),
    ).toMatch(/^Week 15 \(Second trimester\)/);
  });

  test('a week in the question wins over the current week', () => {
    expect(
      getChatReply({question: 'baby in week 8', week: 15}),
    ).toMatch(/^Week 8 .*[\s\S]*Size: about the size of a black bean/);
  });

  test('replies in Hinglish when Hindi is selected', () => {
    expect(
      getChatReply({question: 'kamar dard', language: 'hi'}),
    ).toMatch(/Halka kamar dard/);
  });

  test('without a due date, asks the user to add one', () => {
    expect(
      getChatReply({question: 'How is my baby developing?', week: null}),
    ).toMatch(/due date/);
  });
});
