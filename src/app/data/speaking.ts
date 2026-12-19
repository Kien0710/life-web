// Nội dung tự soạn cho chủ đề "mô tả tính cách" (A2), không sao chép từ nguồn nào.

export interface ShadowSentence {
  id: string;
  en: string;
  vi: string;
}

export interface ReflexQuestion {
  id: string;
  en: string;
  vi: string;
  sample: string;
}

export const SHADOW_SENTENCES: ShadowSentence[] = [
  { id: 's1', en: 'He is very friendly. He always says hello to everyone.', vi: 'Anh ấy rất thân thiện. Anh ấy luôn chào mọi người.' },
  { id: 's2', en: 'She is a bit shy at first, but she is very funny.', vi: 'Lúc đầu cô ấy hơi nhút nhát, nhưng cô ấy rất hài hước.' },
  { id: 's3', en: 'My best friend is kind and honest.', vi: 'Bạn thân của tôi tốt bụng và thật thà.' },
  { id: 's4', en: 'I think I am a patient person.', vi: 'Tôi nghĩ mình là người kiên nhẫn.' },
  { id: 's5', en: 'My brother is hard-working. He gets up early every day.', vi: 'Anh trai tôi rất chăm chỉ. Ngày nào anh ấy cũng dậy sớm.' },
  { id: 's6', en: 'I am easygoing. I do not get stressed easily.', vi: 'Tôi dễ tính. Tôi không dễ bị căng thẳng.' },
  { id: 's7', en: 'He can be lazy sometimes, but he is a good friend.', vi: 'Đôi khi anh ấy lười, nhưng anh ấy là người bạn tốt.' },
  { id: 's8', en: 'My teacher is funny and very helpful.', vi: 'Giáo viên của tôi hài hước và rất hay giúp đỡ.' },
  { id: 's9', en: 'I like people who are honest and kind.', vi: 'Tôi thích những người thật thà và tốt bụng.' },
  { id: 's10', en: 'She is talkative. She can talk for hours on the phone.', vi: 'Cô ấy hay nói. Cô ấy có thể nói chuyện điện thoại hàng giờ.' },
];

export const REFLEX_QUESTIONS: ReflexQuestion[] = [
  {
    id: 'q1',
    en: 'What is your best friend like?',
    vi: 'Bạn thân của bạn là người như thế nào?',
    sample: 'My best friend is very kind and funny. She always helps me when I have problems.',
  },
  {
    id: 'q2',
    en: 'Are you a shy person?',
    vi: 'Bạn có phải người nhút nhát không?',
    sample: "Not really. I'm a bit shy at first, but I'm very friendly with my close friends.",
  },
  {
    id: 'q3',
    en: 'What kind of person do you like?',
    vi: 'Bạn thích kiểu người như thế nào?',
    sample: 'I like people who are honest and easygoing. I think kindness is very important.',
  },
  {
    id: 'q4',
    en: 'Who is the funniest person in your family?',
    vi: 'Ai là người hài hước nhất trong gia đình bạn?',
    sample: 'My younger brother is the funniest person in my family. He always makes us laugh.',
  },
];